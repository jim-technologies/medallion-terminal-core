import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const launcher = resolve(process.argv[2] ?? 'scripts/browser-phase')
const fixture = mkdtempSync(join(tmpdir(), 'browser-phase-signals.'))
const shim = join(fixture, 'bin')
mkdirSync(shim)
writeFileSync(join(shim, 'setpriv'), '#!/bin/sh\nexit 1\n', { mode: 0o700 })

// Record readiness only after the grandchild installs its signal handlers.
const producer = `
  const { spawn } = require('node:child_process')
  const { writeFileSync } = require('node:fs')
  const [ready, ignore, detach] = process.argv.slice(1)
  const grandchild = spawn(process.execPath, ['-e', \`
    const { readlinkSync, renameSync, writeFileSync } = require('node:fs')
    const [ready, ignore] = process.argv.slice(1)
    for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => {
      writeFileSync(ready + '.grandchild-signal', signal)
      if (ignore !== 'yes') process.exit(0)
    })
    writeFileSync(process.env.TMPDIR + '/media/sample', 'synthetic media', { mode: 0o644 })
    writeFileSync(ready + '.tmp', JSON.stringify({ scratch: process.env.TMPDIR, pid: process.ppid,
      grandchild: process.pid, namespace: readlinkSync('/proc/self/ns/pid') }))
    renameSync(ready + '.tmp', ready)
    setInterval(() => {}, 1000)
  \`, ready, ignore], { stdio: 'inherit', detached: detach === 'yes' })
  let stopped = false
  let signalled = false
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => {
    writeFileSync(ready + '.signal', signal)
    signalled = true
    if (stopped) process.exit(0)
  })
  grandchild.on('exit', () => {
    stopped = true
    if (signalled) process.exit(0)
  })
  setInterval(() => {}, 1000)
`

const namespaceAvailable = spawnSync('unshare', ['-rn', '--', 'ip', 'link', 'set', 'lo', 'up']).status === 0
const probeMount = join(fixture, 'mount-probe')
mkdirSync(probeMount)
const tmpfsAvailable = spawnSync('setpriv', ['--pdeathsig', 'KILL', 'unshare', '-rmpf', '--kill-child', '--mount-proc', '--', 'mount', '-t', 'tmpfs', 'tmpfs', probeMount]).status === 0
let failures = 0
let count = 0
const namespace = readlinkSync('/proc/self/ns/pid')
function kill(pid, signal) {
  try { process.kill(pid, signal) } catch (error) { if (error.code !== 'ESRCH') throw error }
}
async function within(promise, ms, message) {
  const timer = new AbortController()
  try {
    return await Promise.race([promise, delay(ms, null, { signal: timer.signal }).then(() => assert.fail(message))])
  } finally {
    timer.abort()
  }
}

async function check(mode, signal, { ignore = false, disk = false } = {}) {
  const label = `${mode} ${signal}${ignore ? ' with resistant child' : ''}${disk ? ' with on-disk scratch' : ''}`
  const env = { ...process.env, TMPDIR: fixture, MEDALLION_TEST_BROWSER_NETNS: mode }
  if (disk) env.PATH = `${shim}:${env.PATH}`
  const ready = join(fixture, `ready-${++count}`)
  const detach = signal === 'SIGKILL' && !disk ? 'yes' : 'no'
  const running = spawn(launcher, [process.execPath, '-e', producer, ready, ignore ? 'yes' : 'no', detach], { env, detached: true })
  const closed = once(running, 'close')
  let stderr = ''
  running.stderr.on('data', chunk => { stderr += chunk })
  running.stdout.resume()
  let sample
  let phaseMonitor
  try {
    for (let tries = 0; !existsSync(ready) && tries < 200; tries++) await delay(20)
    sample = JSON.parse(readFileSync(ready, 'utf8'))
    const { scratch, pid } = sample
    // Save the outer monitor PID so a failed containment check can clean up.
    phaseMonitor = Number(readFileSync(`/proc/${running.pid}/task/${running.pid}/children`, 'utf8').trim())
    assert.equal(statSync(scratch).mode & 0o777, 0o700)
    if (mode === 'auto') assert.match(stderr, /loopback namespace/)
    if (signal === 'SIGKILL') {
      const privateMedia = join(scratch, 'media/sample')
      running.kill(signal)
      if (disk) {
        // The command is still alive when the new launcher sweeps. A
        // descriptor inherited by that command would keep the lock held.
        await once(running, 'exit')
        assert.ok(existsSync(privateMedia), 'fallback sample should await the next launch')
        execFileSync(launcher, ['true'], { env })
        assert.ok(!existsSync(scratch), 'command retained the dead launcher’s lock')
        kill(-pid, 'SIGKILL')
        kill(-running.pid, 'SIGKILL')
      } else {
        assert.deepEqual(readdirSync(scratch).filter(file => file !== '.owner.lock'), [],
          'caller must not see media under the tmpfs mount point')
        execFileSync(launcher, ['true'], { env })
        assert.ok(!existsSync(scratch), 'next launch left stale scratch behind')
      }
      assert.deepEqual(await within(closed, 3000, 'command survived launcher SIGKILL'), [null, 'SIGKILL'])
    } else {
      running.kill(signal)
      const status = { SIGTERM: 143, SIGINT: 130, SIGHUP: 129 }[signal]
      assert.deepEqual(await within(closed, 3000, 'launcher or command survived the cancellation grace'), [status, null])
      assert.equal(readFileSync(`${ready}.signal`, 'utf8'), signal)
      assert.equal(readFileSync(`${ready}.grandchild-signal`, 'utf8'), signal)
      assert.ok(!existsSync(scratch), 'scratch survived cancellation')
    }
    console.log(`PASS ${label}`)
  } catch (error) {
    failures++
    console.error(`FAIL ${label}: ${error.message}\n${stderr.trim()}`)
  } finally {
    if (running.exitCode === null && running.signalCode === null) running.kill('SIGKILL')
    if (phaseMonitor) kill(-phaseMonitor, 'SIGKILL')
    if (sample?.namespace === namespace) kill(sample.grandchild, 'SIGKILL')
    kill(-running.pid, 'SIGKILL')
    await within(closed, 3000, 'test could not reap its fixture')
  }
}

const pidNamespace = ['-rpf', '--kill-child', '--mount-proc', '--']
const pidNamespaceAvailable = spawnSync('unshare', [...pidNamespace, 'true']).status === 0
async function checkAcrossNamespaces(replacement) {
  const label = replacement ? 'replacement PID namespace' : 'outer PID namespace'
  const env = {
    ...process.env, TMPDIR: fixture, MEDALLION_TEST_BROWSER_NETNS: 'off', PATH: `${shim}:${process.env.PATH}`,
  }
  const ready = join(fixture, `ready-${++count}`)
  const running = spawn('unshare', [...pidNamespace, 'sh', '-ec', `
    "$@" &
    launcher=$!
    read -r release
    kill -KILL "$launcher"
    wait "$launcher" || :
  `, 'pid-namespace', launcher, process.execPath, '-e', producer, ready, 'yes', 'no'], { env })
  const closed = once(running, 'close')
  running.stdout.resume()
  running.stderr.resume()
  const sweep = () => replacement
    ? execFileSync('unshare', [...pidNamespace, launcher, 'true'], { env })
    : execFileSync(launcher, ['true'], { env })
  try {
    for (let tries = 0; !existsSync(ready) && tries < 200; tries++) await delay(20)
    const { scratch, namespace: ownerNamespace } = JSON.parse(readFileSync(ready, 'utf8'))
    assert.notEqual(ownerNamespace, namespace)
    const media = join(scratch, 'media/sample')
    sweep()
    assert.equal(readFileSync(media, 'utf8'), 'synthetic media', 'sweep removed the live owner’s media')
    running.stdin.end('release\n')
    assert.deepEqual(await within(closed, 3000, 'owning PID namespace survived'), [0, null])
    assert.ok(existsSync(media), 'abandoned fallback media should await the next launch')
    sweep()
    assert.ok(!existsSync(scratch), 'sweep left scratch from a dead PID namespace')
    console.log(`PASS C1008-F3 ${label} preserves live scratch and sweeps abandoned scratch`)
  } catch (error) {
    failures++
    console.error(`FAIL C1008-F3 ${label}: ${error.message}`)
  } finally {
    if (running.exitCode === null && running.signalCode === null) running.kill('SIGKILL')
    await within(closed, 3000, 'could not reap owning PID namespace')
  }
}

try {
  for (const mode of namespaceAvailable ? ['off', 'auto'] : ['off']) {
    await check(mode, 'SIGTERM')
    await check(mode, 'SIGTERM', { ignore: true })
    if (tmpfsAvailable) await check(mode, 'SIGKILL')
  }
  await check('off', 'SIGINT')
  await check('off', 'SIGHUP')
  await check('off', 'SIGTERM', { disk: true })
  if (namespaceAvailable) await check('auto', 'SIGTERM', { disk: true })
  await check('off', 'SIGKILL', { disk: true })
  if (pidNamespaceAvailable) {
    await checkAcrossNamespaces(true)
    await checkAcrossNamespaces(false)
  } else {
    console.log('SKIP C1008-F3 cross-PID-namespace cases (namespace unavailable)')
  }
  const unfinished = join(fixture, 'browser-media.incomplete00')
  mkdirSync(unfinished, { mode: 0o700 })
  execFileSync(launcher, ['true'], { env: { ...process.env, TMPDIR: fixture, MEDALLION_TEST_BROWSER_NETNS: 'off' } })
  assert.ok(!existsSync(unfinished), 'sweep left scratch from a launcher killed during registration')
  console.log('PASS C1008-F3 sweeps scratch left before the owner file was created')
} finally {
  rmSync(fixture, { recursive: true, force: true })
}
process.exitCode = failures ? 1 : 0
