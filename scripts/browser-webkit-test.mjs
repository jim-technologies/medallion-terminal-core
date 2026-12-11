import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync, readdirSync, readlinkSync, statSync, watch } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { webkit } from '@playwright/test'

const [checkout, mode] = process.argv.slice(2)
const { default: config } = await import(pathToFileURL(join(checkout, 'playwright.config.ts')).href)
const project = config.projects.find(project => project.name === 'webkit')
const launch = project.use.launchOptions ?? config.use.launchOptions

assert.equal(readFileSync('/var/tmp/marker', 'utf8'), 'caller marker\n')
if (mode.startsWith('refuse')) {
  const expected = mode === 'refuse-mount'
    ? /headed WebKitGTK could not mount private scratch at \/var\/tmp/
    : /headed WebKitGTK requires a private \/var\/tmp mount namespace/
  await assert.rejects(async () => {
    const browser = await webkit.launch({ ...launch, headless: false })
    await browser.close()
  }, expected)
} else {
  const html = '<video preload="auto" muted src="/clip.webm"></video>'
  const clip = readFileSync(new URL('../public/media-fixtures/clip.webm', import.meta.url))
  const server = createServer((request, response) => {
    if (request.url === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html' }).end(html)
      return
    }
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '')
    const start = Number(range?.[1] ?? 0)
    const end = Math.min(Number(range?.[2] || clip.length - 1), clip.length - 1)
    const headers = { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 }
    if (range) headers['Content-Range'] = `bytes ${start}-${end}/${clip.length}`
    response.writeHead(range ? 206 : 200, headers).end(clip.subarray(start, end + 1))
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const outside = new Set()
  const inside = new Set()
  const outerEntries = readdirSync('/var/tmp')
  const outerWatch = watch('/var/tmp', (_, file) => outside.add(file))
  let browser
  let browserServer
  let mediaWatch
  let playback = 0
  let playbackError
  try {
    if (mode === 'headless') {
      mediaWatch = watch(process.env.WPE_SHELL_MEDIA_DISK_CACHE_PATH, (_, file) => inside.add(file))
      browser = await webkit.launch({ ...launch, headless: true })
    } else {
      browserServer = await webkit.launchServer({ ...launch, headless: false, host: '127.0.0.1' })
      const browserScratch = `/proc/${browserServer.process().pid}/root/var/tmp`
      const outer = statSync('/var/tmp')
      const inner = statSync(browserScratch)
      assert.notDeepEqual([inner.dev, inner.ino], [outer.dev, outer.ino])
      assert.equal(inner.mode & 0o777, 0o700)
      if (mode === 'headed-cache') {
        assert.match(launch.env.MEDALLION_WEBKIT_EXECUTABLE, /^\/var\/tmp\/browser-cache\//)
        assert.deepEqual(readdirSync(browserScratch), outerEntries)
        for (const file of ['marker', '.checkout/nested/file']) {
          const original = statSync(join('/var/tmp', file))
          const preserved = statSync(join(browserScratch, file))
          assert.deepEqual([preserved.dev, preserved.ino], [original.dev, original.ino])
        }
        assert.equal(readFileSync(join(browserScratch, 'checkout link/file'), 'utf8'), 'checkout file\n')
        assert.equal(readlinkSync(join(browserScratch, '.dangling')), 'missing target\n')
      }
      mediaWatch = watch(browserScratch, (_, file) => inside.add(file))
      browser = await webkit.connect(browserServer.wsEndpoint())
    }
    const page = await browser.newPage()
    await page.goto(`http://127.0.0.1:${server.address().port}/`)
    await page.locator('video').click()
    await page.locator('video').evaluate(video => { void video.play() })
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0.5, null, { timeout: 8000 })
    playback = await page.locator('video').evaluate(video => video.currentTime)
  } catch (error) {
    playbackError = error
  } finally {
    await browser?.close()
    await browserServer?.close()
    server.close()
    outerWatch.close()
    mediaWatch?.close()
  }
  console.log(`WebKit ${mode} advanced to ${playback.toFixed(2)}s. Outer writes ${JSON.stringify([...outside])}. Media scratch writes ${JSON.stringify([...inside])}.`)
  assert.deepEqual([...outside], [], 'browser wrote to the outer /var/tmp')
  assert.deepEqual(readdirSync('/var/tmp'), outerEntries)
  if (playbackError) throw playbackError
  assert.ok([...inside].some(file => file?.startsWith('WebKit-Media-')), 'no WebKit media spool observed in phase scratch')
}
