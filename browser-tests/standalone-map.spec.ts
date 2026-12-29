import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, sep } from 'node:path'
import { expect, test } from '@playwright/test'

const worker = '/assets/maplibre-gl-worker.mjs'
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')

test.describe.configure({ mode: 'default' })
test.use({
  launchOptions: {
    // ANGLE takes the XCB path whenever DISPLAY is set and fails without a
    // usable X server. The reference frames come from headless SwiftShader.
    env: { ...process.env, LD_AUDIT: undefined, DISPLAY: undefined, WAYLAND_DISPLAY: undefined },
    args: [
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-quic',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    ],
  },
})

test.beforeAll(() => {
  // The standalone browser CI slice starts without the checks job's app build.
  if (!existsSync('dist-app')) {
    test.setTimeout(120_000)
    execFileSync('pnpm', ['build'], { stdio: 'inherit' })
  }
})

test('the app ships the pinned MapLibre worker', () => {
  const pinned = readFileSync('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs')
  expect(digest(pinned)).toBe('1c69066368331aae63967ed24a9affcf962cf55fcc6d8f532a8b040f736dbcfa')
  expect(readFileSync(join('dist-app', worker)).equals(pinned)).toBe(true)
})

const types: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.woff2': 'font/woff2',
}

// The same loopback server is Chromium's proxy. It never forwards requests,
// including HTTPS tunnels, or supplies a fallback for missing build output.
async function serveApp() {
  const failures: string[] = []
  const served = new Set<string>()
  const root = realpathSync('dist-app')
  const server = createServer((request, response) => {
    const url = new URL(request.url!, origin)
    const path = url.pathname
    const file = join(root, path)
    if (url.origin === origin && request.headers.host === url.host &&
        (path === '/embed.html' || /^\/assets\/[\w.-]+\.(js|mjs|css|woff2)$/.test(path)) &&
        existsSync(file) && realpathSync(file).startsWith(root + sep) && statSync(file).isFile()) {
      served.add(path)
      response.writeHead(200, { 'Content-Type': types[extname(file)] }).end(readFileSync(file))
    } else {
      failures.push(`404 ${url.href}`)
      response.writeHead(404).end()
    }
  })
  server.on('connect', (request, socket) => {
    failures.push(`404 CONNECT ${request.url}`)
    socket.end('HTTP/1.1 404 Not Found\r\n\r\n')
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return { server, origin, failures, served }
}

for (const basemap of [undefined, 'analytical']) {
  test(`the offline embed renders and zooms with basemap ${basemap ?? 'omitted'}`, async ({ browser }) => {
    const { origin, server, failures, served } = await serveApp()
    try {
      const context = await browser.newContext({
        proxy: { server: origin }, serviceWorkers: 'block', viewport: { width: 960, height: 680 },
      })
      try {
        context.on('requestfailed', request => failures.push(`Failed request: ${request.url()}`))
        const page = await context.newPage()
        page.on('pageerror', error => failures.push(error.message))
        const template = {
          widgets: [{
            id: 'grid', component: 'geo_map', span: 12, height: 440,
            source: { inline: [{ lat: 8, lon: 35 }, { lat: 40, lon: -72 }] },
            options: { fit: false, basemap },
          }],
        }
        const query = new URLSearchParams({
          template: 'data:application/json;base64,' + Buffer.from(JSON.stringify(template)).toString('base64'),
        })
        await page.goto(`${origin}/embed.html?${query}`)
        const map = page.getByRole('region', { name: 'Geospatial map' })
        const canvas = map.locator('canvas')
        await expect(canvas).toBeVisible()
        await expect(map.getByText('Loading map…')).toBeHidden({ timeout: 12_000 })
        expect(failures).toEqual([])
        expect(served).toContain(worker)
        await expect(map.getByText('2 features')).toBeVisible()
        // A button hover alone changes the screenshot. After a deliberate
        // Playwright, Chromium, SwiftShader, font or style bump, rerun this spec
        // headless with the pinned browser and DISPLAY stripped at launch.
        // Review the initial and zoomed frames, then copy the polled digests.
        const frame = async () => digest(await canvas.screenshot())
        await expect.poll(frame, { timeout: 10_000 }).toBe(
          '469ae97706fbb91ccea25d874983da801eed9407f1bcb7f0dcf47a5e358b974a',
        )
        await map.getByRole('button', { name: 'Zoom in', exact: true }).click()
        await expect.poll(frame, { timeout: 10_000 }).toBe(
          'a5435c4f6dfc72251f9e39f72c0002293497d76f5275d433a9eb421834edae95',
        )
        await expect(map).not.toContainText(/failed to load/i)
      } finally {
        await context.close()
      }
    } finally {
      server.close()
    }
    expect(failures).toEqual([])
  })
}
