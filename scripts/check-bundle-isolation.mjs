import { readFile, readdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const virtualOutdir = path.join(root, '.bundle-isolation-check')
const forbiddenRuntimePackages = [
  'recharts',
  'lightweight-charts',
  'maplibre-gl',
  '@ffmpeg/ffmpeg',
  '@ffmpeg/util',
  'heic2any',
]
const forbiddenBrowserImports = [
  '@ffmpeg/ffmpeg',
  '@ffmpeg/util',
  'heic2any',
]
// The Simplified Chinese catalog is its own entry (`messages-zh`); an
// English-only consumer of the toolkit or the shell must never bundle it.
// `state.loading` in that catalog marks it.
const chineseCatalogMarker = '正在加载'

const checks = [
  {
    label: 'proto',
    entry: path.join(root, 'dist/proto.js'),
    maxStaticGzipBytes: 6 * 1024,
    requireDynamicImport: false,
  },
  {
    // 0.6.0 moved product states into the toolkit: typed SourceError, the
    // access/session/freshness states, and the en + zh-CN message catalog
    // with Intl formatters (~4.7 KiB together). 0.7.0 adds the component
    // layer (~20 KiB): object components, the windowed data grid, link
    // panels and SVG graphs, navigation, search, the palette, toasts, file
    // previews and the code view, plus (~3 KiB) content-fitted grid
    // columns, graph routing and the text floor, the JSON/YAML/SQL
    // highlighter and the grid's overlay editor. Still no chart, map, media
    // or dashboard code, and consumers tree-shake what they do not import.
    label: 'toolkit',
    entry: path.join(root, 'dist/toolkit.js'),
    // Paging generation identity and synchronous layout-probe restoration
    // add a small static cost; retain a bounded allowance for that API.
    // The value tip following its cell and fragment-aware scroll
    // restoration add about 0.13 KiB more.
    // AVIF policy and the localized, lazy file-preview loading shell add
    // about 0.3 KiB. Fetching and native playback stay behind that boundary.
    // Pointer ownership, cancellation and unmount cleanup add about 64 bytes.
    // Developer dotfiles, build/lockfile policy, binary extension guard and
    // `isProbablyUtf8Text` add about 1.12 KiB.
    // Zero-dependency CodeView syntax highlighting (17 additional languages)
    // adds about 2.16 KiB (51.31 KiB measured).
    maxStaticGzipBytes: 51.5 * 1024,
    requireDynamicImport: false,
  },
  {
    // The product shell and its ports plus the toolkit pieces the shell
    // draws (nav rail, palette, toasts, dialogs, states) and the product
    // transport. No dashboard, widget, chart, map or media code.
    label: 'app',
    entry: path.join(root, 'dist/app.js'),
    maxStaticGzipBytes: 26 * 1024,
    requireDynamicImport: false,
  },
  {
    label: 'asset-open',
    entry: path.join(root, 'dist/asset-open.js'),
    maxStaticGzipBytes: 12 * 1024,
    requireDynamicImport: false,
  },
  {
    // 140 strings and nothing else: no component reaches it, it reaches no
    // component.
    label: 'messages-zh',
    entry: path.join(root, 'dist/messages-zh.js'),
    maxStaticGzipBytes: 4 * 1024,
    requireDynamicImport: false,
  },
  {
    label: 'dashboard',
    entry: path.join(root, 'dist/dashboard.js'),
    maxStaticGzipBytes: 72 * 1024,
    requireDynamicImport: true,
  },
]

for (const check of checks) {
  const result = await build({
    absWorkingDir: root,
    entryPoints: { [check.label]: check.entry },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2020',
    splitting: true,
    minify: true,
    write: false,
    metafile: true,
    outdir: virtualOutdir,
    external: ['react', 'react-dom', 'react/jsx-runtime'],
    logLevel: 'silent',
  })

  const outputs = Object.entries(result.metafile.outputs)
  const entryOutput = outputs.find(([, metadata]) => (
    metadata.entryPoint
    && path.resolve(root, metadata.entryPoint) === check.entry
  ))
  if (!entryOutput) {
    throw new Error(`${check.label}: esbuild did not identify the entry output`)
  }

  const outputFiles = new Map(
    result.outputFiles.map(file => [path.normalize(file.path), file.contents]),
  )
  const reachable = staticOutputClosure(entryOutput[0], result.metafile.outputs)
  const decoder = new TextDecoder()
  const staticGzipBytes = [...reachable].reduce((total, outputName) => {
    const absolute = path.normalize(path.resolve(root, outputName))
    const contents = outputFiles.get(absolute)
    if (!contents) throw new Error(`${check.label}: missing output bytes for ${outputName}`)
    if (check.label !== 'messages-zh' && decoder.decode(contents).includes(chineseCatalogMarker)) {
      throw new Error(`${check.label}: static bundle reaches the Simplified Chinese catalog (${outputName})`)
    }
    if (check.label === 'toolkit') {
      const inputs = Object.keys(result.metafile.outputs[outputName].inputs)
      if (inputs.some(input => /(?:^|\/)dist\/(?:FilePreviewContent|MediaPreview|previewProbe)-/.test(input))
        || /\.canPlayType\(|Preview probe timed out/.test(decoder.decode(contents))) {
        throw new Error(`toolkit: static bundle reaches file-preview fetching or native playback (${outputName})`)
      }
    }
    return total + gzipSync(contents).byteLength
  }, 0)

  if (staticGzipBytes > check.maxStaticGzipBytes) {
    throw new Error(
      `${check.label}: static bundle is ${(staticGzipBytes / 1024).toFixed(2)} KiB gzip; `
      + `budget is ${(check.maxStaticGzipBytes / 1024).toFixed(2)} KiB`,
    )
  }

  const forbidden = new Set()
  let dynamicImports = 0
  for (const outputName of reachable) {
    const metadata = result.metafile.outputs[outputName]
    for (const imported of metadata.imports) {
      if (imported.kind === 'dynamic-import') {
        dynamicImports += 1
        continue
      }
      const packageName = forbiddenRuntimePackages.find(name => (
        imported.path === name || imported.path.startsWith(`${name}/`)
      ))
      if (packageName) forbidden.add(packageName)
    }
    for (const inputName of Object.keys(metadata.inputs)) {
      const packageName = forbiddenRuntimePackages.find(name => (
        inputName.includes(`/node_modules/${name}/`)
        || inputName.includes(`/node_modules/.pnpm/${name.replace('/', '+')}@`)
      ))
      if (packageName) forbidden.add(packageName)
    }
  }

  if (forbidden.size > 0) {
    throw new Error(
      `${check.label}: static bundle reaches optional runtime packages: `
      + [...forbidden].sort().join(', '),
    )
  }
  if (check.requireDynamicImport && dynamicImports === 0) {
    throw new Error(`${check.label}: no lazy widget boundary remains in the consumer bundle`)
  }

  console.log(
    `${check.label}: ${(staticGzipBytes / 1024).toFixed(2)} KiB static gzip; `
    + `${dynamicImports} lazy import${dynamicImports === 1 ? '' : 's'}`,
  )
}

// Catch ignored bare imports in every published chunk even when a package is
// absent from the local dependency graph. Such imports survive into browsers
// and cannot resolve without a host import map.
const distFiles = await readdir(path.join(root, 'dist'), { recursive: true })
for (const relative of distFiles.filter(file => file.endsWith('.js'))) {
  const source = await readFile(path.join(root, 'dist', relative), 'utf8')
  for (const packageName of forbiddenBrowserImports) {
    if (source.includes(`import("${packageName}")`)
      || source.includes(`import('${packageName}')`)) {
      throw new Error(
        `dist/${relative} retains a browser-unresolvable bare import for ${packageName}`,
      )
    }
  }
}

console.log('consumer bundle isolation: ok')

function staticOutputClosure(entryName, outputs) {
  const seen = new Set()
  const visit = (outputName) => {
    if (seen.has(outputName)) return
    seen.add(outputName)
    const metadata = outputs[outputName]
    if (!metadata) return
    for (const imported of metadata.imports) {
      if (imported.external || imported.kind === 'dynamic-import') continue
      // esbuild metafiles normally report generated imports relative to the
      // working directory (already an output-map key). Keep a relative-path
      // fallback for compatibility with other esbuild output modes.
      const resolved = outputs[imported.path]
        ? imported.path
        : path.posix.normalize(
            path.posix.join(path.posix.dirname(outputName), imported.path),
          )
      visit(resolved)
    }
  }
  visit(entryName)
  return seen
}
