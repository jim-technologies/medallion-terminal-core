import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREVIEW_LIMITS,
  contentRangeTotal,
  decodeText,
  extensionOf,
  hasPdfSignature,
  hasRasterSignature,
  isKnownBinaryExtension,
  isProbablyUtf8Text,
  parseDelimited,
  planPreview,
  readBounded,
} from '../files/previewPolicy'

const bytes = (...values: number[]) => Uint8Array.from(values)

describe('planPreview', () => {
  it('trusts the extension first and never renders markup', () => {
    expect(planPreview('chart.PNG')).toEqual({ kind: 'image', raster: 'png' })
    expect(planPreview('scan.pdf', 'text/html')).toEqual({ kind: 'pdf' })
    expect(planPreview('page.html')).toEqual({ kind: 'code', language: 'HTML' })
    expect(planPreview('logo.svg', 'image/svg+xml')).toEqual({ kind: 'code', language: 'SVG' })
    expect(planPreview('feed.xml')).toEqual({ kind: 'code', language: 'XML' })
    expect(planPreview('report.unknown', 'text/plain')).toEqual({ kind: 'unsupported' })
    expect(planPreview('installer.exe')).toEqual({ kind: 'unsupported' })
    expect(planPreview('orders.tsv')).toEqual({ kind: 'tsv' })
    expect(planPreview('README.md')).toEqual({ kind: 'markdown' })
    expect(planPreview('clip.webm')).toEqual({ kind: 'video' })
  })

  it('reads the declared type only for files without an extension', () => {
    expect(planPreview('Dockerfile')).toEqual({ kind: 'code', language: 'Dockerfile' })
    expect(planPreview('blob-1234', 'image/jpeg; charset=binary')).toEqual({ kind: 'image', raster: 'jpeg' })
    expect(planPreview('blob-1234', 'image/svg+xml')).toEqual({ kind: 'unsupported' })
    expect(planPreview('blob-1234')).toEqual({ kind: 'unsupported' })
    expect(extensionOf('dir/archive.tar.gz')).toBe('gz')
  })

  it('normalises dotfile names without leading dots and recognises developer dotfiles and build files', () => {
    expect(extensionOf('.gitignore')).toBe('gitignore')
    expect(extensionOf('.bazelignore')).toBe('bazelignore')
    expect(extensionOf('.bazelrc')).toBe('bazelrc')
    expect(extensionOf('.bazelversion')).toBe('bazelversion')
    expect(extensionOf('.golangci.yaml')).toBe('yaml')
    expect(extensionOf('.')).toBe('')
    expect(extensionOf('..')).toBe('')
    expect(extensionOf('trailing.')).toBe('')

    expect(planPreview('.bazelignore')).toEqual({ kind: 'code', language: 'Ignore' })
    expect(planPreview('.bazelrc')).toEqual({ kind: 'code', language: 'Bazel' })
    expect(planPreview('.bazelrc.local')).toEqual({ kind: 'code', language: 'Bazel' })
    expect(planPreview('.bazelversion')).toEqual({ kind: 'text' })
    expect(planPreview('.gitignore')).toEqual({ kind: 'code', language: 'Ignore' })
    expect(planPreview('.gitattributes')).toEqual({ kind: 'code', language: 'Git' })
    expect(planPreview('.gitmodules')).toEqual({ kind: 'code', language: 'INI' })
    expect(planPreview('.dockerignore')).toEqual({ kind: 'code', language: 'Ignore' })
    expect(planPreview('.env')).toEqual({ kind: 'code', language: 'Dotenv' })
    expect(planPreview('.env.example')).toEqual({ kind: 'code', language: 'Dotenv' })
    expect(planPreview('.env.local')).toEqual({ kind: 'code', language: 'Dotenv' })
    expect(planPreview('.npmrc')).toEqual({ kind: 'code', language: 'INI' })
    expect(planPreview('.nvmrc')).toEqual({ kind: 'text' })
    expect(planPreview('.python-version')).toEqual({ kind: 'text' })
    expect(planPreview('.node-version')).toEqual({ kind: 'text' })
    expect(planPreview('.tool-versions')).toEqual({ kind: 'text' })
    expect(planPreview('.flake8')).toEqual({ kind: 'code', language: 'INI' })
    expect(planPreview('.yamllint')).toEqual({ kind: 'code', language: 'YAML' })
    expect(planPreview('.yamllint.yaml')).toEqual({ kind: 'code', language: 'YAML' })
    expect(planPreview('.yamllint.local')).toEqual({ kind: 'code', language: 'YAML' })
    expect(planPreview('.golangci.yaml')).toEqual({ kind: 'code', language: 'YAML' })
    expect(planPreview('.prettierrc')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('.prettierrc.json')).toEqual({ kind: 'json', language: 'JSON' })
    expect(planPreview('.prettierrc.local')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('.eslintrc')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('.eslintrc.cjs')).toEqual({ kind: 'code', language: 'JavaScript' })
    expect(planPreview('.eslintrc.local')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('.editorconfig')).toEqual({ kind: 'code', language: 'INI' })
    expect(planPreview('.bashrc')).toEqual({ kind: 'code', language: 'Shell' })
    expect(planPreview('.envrc')).toEqual({ kind: 'code', language: 'Shell' })

    expect(planPreview('BUILD')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('BUILD.bazel')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('MODULE.bazel')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('WORKSPACE')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('WORKSPACE.bazel')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('WORKSPACE.bzlmod')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('tools/bazel/data.bzl')).toEqual({ kind: 'code', language: 'Starlark' })
    expect(planPreview('Dockerfile.protected')).toEqual({ kind: 'code', language: 'Dockerfile' })
    expect(planPreview('deploy/api.Dockerfile')).toEqual({ kind: 'code', language: 'Dockerfile' })
    expect(planPreview('Containerfile')).toEqual({ kind: 'code', language: 'Dockerfile' })
    expect(planPreview('Containerfile.dev')).toEqual({ kind: 'code', language: 'Dockerfile' })
    expect(planPreview('Makefile')).toEqual({ kind: 'code', language: 'Makefile' })
    expect(planPreview('Makefile.local')).toEqual({ kind: 'code', language: 'Makefile' })
    expect(planPreview('GNUmakefile')).toEqual({ kind: 'code', language: 'Makefile' })
    expect(planPreview('make/k8s.mk')).toEqual({ kind: 'code', language: 'Makefile' })
    expect(planPreview('Justfile')).toEqual({ kind: 'code', language: 'Just' })
    expect(planPreview('Procfile')).toEqual({ kind: 'code', language: 'Procfile' })
    expect(planPreview('Vagrantfile')).toEqual({ kind: 'code', language: 'Ruby' })
    expect(planPreview('Gemfile')).toEqual({ kind: 'code', language: 'Ruby' })
    expect(planPreview('Rakefile')).toEqual({ kind: 'code', language: 'Ruby' })
    expect(planPreview('Brewfile')).toEqual({ kind: 'code', language: 'Ruby' })
    expect(planPreview('CMakeLists.txt')).toEqual({ kind: 'code', language: 'CMake' })
    expect(planPreview('build.gradle')).toEqual({ kind: 'code', language: 'Groovy' })
    expect(planPreview('FindFoo.cmake')).toEqual({ kind: 'code', language: 'CMake' })
    expect(planPreview('flake.nix')).toEqual({ kind: 'code', language: 'Nix' })
    expect(planPreview('flake.lock')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('go.mod')).toEqual({ kind: 'code', language: 'Go' })
    expect(planPreview('go.work')).toEqual({ kind: 'code', language: 'Go' })
    expect(planPreview('go.sum')).toEqual({ kind: 'text' })
    expect(planPreview('atlas.sum')).toEqual({ kind: 'text' })
    expect(planPreview('Cargo.lock')).toEqual({ kind: 'code', language: 'TOML' })
    expect(planPreview('uv.lock')).toEqual({ kind: 'code', language: 'TOML' })
    expect(planPreview('buf.lock')).toEqual({ kind: 'code', language: 'YAML' })
    expect(planPreview('yarn.lock')).toEqual({ kind: 'text' })
    expect(planPreview('LICENSE')).toEqual({ kind: 'text' })
    expect(planPreview('LICENSE.MIT')).toEqual({ kind: 'text' })
    expect(planPreview('LICENSE-APACHE')).toEqual({ kind: 'text' })
    expect(planPreview('LICENSE.md')).toEqual({ kind: 'markdown' })
    expect(planPreview('NOTICE')).toEqual({ kind: 'text' })
    expect(planPreview('AUTHORS')).toEqual({ kind: 'text' })
    expect(planPreview('CODEOWNERS')).toEqual({ kind: 'text' })
    expect(planPreview('CHANGELOG')).toEqual({ kind: 'text' })
    expect(planPreview('README')).toEqual({ kind: 'text' })
    expect(planPreview('changes.diff')).toEqual({ kind: 'code', language: 'Diff' })
    expect(planPreview('fix.patch')).toEqual({ kind: 'code', language: 'Diff' })
    expect(planPreview('tsconfig.jsonc')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('settings.json5')).toEqual({ kind: 'code', language: 'JSON' })
    expect(planPreview('events.jsonl')).toEqual({ kind: 'code', language: 'NDJSON' })
    expect(planPreview('events.ndjson')).toEqual({ kind: 'code', language: 'NDJSON' })
    expect(planPreview('guide.mdx')).toEqual({ kind: 'code', language: 'Markdown' })
    expect(planPreview('index.rst')).toEqual({ kind: 'code', language: 'reStructuredText' })
    expect(planPreview('manual.adoc')).toEqual({ kind: 'code', language: 'AsciiDoc' })
    expect(planPreview('paper.tex')).toEqual({ kind: 'code', language: 'LaTeX' })
    expect(planPreview('app.properties')).toEqual({ kind: 'code', language: 'Properties' })
    expect(planPreview('sample.dotenv')).toEqual({ kind: 'code', language: 'Dotenv' })
    expect(planPreview('deploy.ps1')).toEqual({ kind: 'code', language: 'PowerShell' })
    expect(planPreview('setup.bat')).toEqual({ kind: 'code', language: 'Batch' })
    expect(planPreview('run.cmd')).toEqual({ kind: 'code', language: 'Batch' })
    expect(planPreview('worker.erl')).toEqual({ kind: 'code', language: 'Erlang' })
    expect(planPreview('Main.hs')).toEqual({ kind: 'code', language: 'Haskell' })
    expect(planPreview('parser.ml')).toEqual({ kind: 'code', language: 'OCaml' })
    expect(planPreview('page.astro')).toEqual({ kind: 'code', language: 'Astro' })
    expect(planPreview('theme.sass')).toEqual({ kind: 'code', language: 'Sass' })
    expect(planPreview('Info.plist')).toEqual({ kind: 'code', language: 'XML' })
  })

  it('never promotes dotfiles or known binary suffixes to raster or text', () => {
    expect(planPreview('.png')).toEqual({ kind: 'unsupported' })
    expect(planPreview('Dockerfile.zip')).toEqual({ kind: 'unsupported' })
    expect(planPreview('.env.age')).toEqual({ kind: 'unsupported' })
    expect(planPreview('archive.zip')).toEqual({ kind: 'unsupported' })
    expect(planPreview('payload.bin')).toEqual({ kind: 'unsupported' })
    expect(planPreview('dataset.parquet')).toEqual({ kind: 'unsupported' })
    expect(planPreview('descriptor.binpb')).toEqual({ kind: 'unsupported' })
    expect(planPreview('cpu.profile')).toEqual({ kind: 'unsupported' })
    expect(planPreview('__proto__')).toEqual({ kind: 'unsupported' })
  })
})

describe('isKnownBinaryExtension', () => {
  it('recognises binary archive, object, font and data extensions only after a dot', () => {
    for (const file of [
      'archive.zip', 'bundle.tar', 'log.gz', 'dump.zst', 'a.bz2', 'a.xz', 'a.7z',
      'module.wasm', 'ticks.parquet', 'api.binpb', 'payload.age', 'app.sqlite',
      'state.db', 'installer.exe', 'lib.dll', 'libfoo.so', 'libfoo.dylib', 'raw.bin',
      'app.jar', 'Main.class', 'mod.pyc', 'main.o', 'libfoo.a', 'font.ttf', 'font.otf',
      'inter.woff', 'inter.woff2', 'favicon.ico', 'disk.dmg', 'os.iso', 'clip.mkv',
    ]) {
      expect(isKnownBinaryExtension(file), file).toBe(true)
    }
    for (const file of ['a', 'o', 'so', 'db', 'zip', '.customrc', 'report.unknown', 'BUILD.bazel', 'Dockerfile.protected']) {
      expect(isKnownBinaryExtension(file), file).toBe(false)
    }
  })
})

describe('isProbablyUtf8Text', () => {
  it('accepts empty, ASCII, control-whitespace and multi-byte UTF-8 text', () => {
    const encode = (text: string) => new TextEncoder().encode(text)
    expect(isProbablyUtf8Text(new Uint8Array(0))).toBe(true)
    expect(isProbablyUtf8Text(encode('hello world\n\tindented\r\n\f\b'))).toBe(true)
    expect(isProbablyUtf8Text(encode('\uFEFFcafé 世界 🚀\n'))).toBe(true)
    // A multi-byte character cut at the Range limit is allowed only when truncated is true.
    const utf8 = encode('café')
    expect(isProbablyUtf8Text(utf8.slice(0, utf8.length - 1), true)).toBe(true)
    expect(isProbablyUtf8Text(utf8.slice(0, utf8.length - 1), false)).toBe(false)
    // Occasional stray control byte below threshold still passes.
    const mostlyText = new Uint8Array(100).fill(0x41)
    mostlyText[50] = 0x1b
    expect(isProbablyUtf8Text(mostlyText)).toBe(true)
  })

  it('rejects NUL bytes, invalid UTF-8 sequences and control-heavy buffers', () => {
    expect(isProbablyUtf8Text(bytes(0x00))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0x68, 0x69, 0x00, 0x21))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0xff, 0xfe, 0x41))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0x80, 0x81, 0x82))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0xc0, 0xaf))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0xed, 0xa0, 0x80))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0x01, 0x02, 0x03, 0x04, 0x41, 0x42))).toBe(false)
    expect(isProbablyUtf8Text(bytes(0x7f, 0x7f, 0x41, 0x42, 0x43))).toBe(false)
  })
})

describe('signatures', () => {
  it('admits real magic numbers only', () => {
    expect(hasRasterSignature('png', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(true)
    expect(hasRasterSignature('png', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg">'))).toBe(false)
    expect(hasRasterSignature('jpeg', bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true)
    expect(hasRasterSignature('gif', new TextEncoder().encode('GIF89a'))).toBe(true)
    expect(hasRasterSignature('gif', new TextEncoder().encode('GIF88a'))).toBe(false)
    expect(hasRasterSignature('webp', new TextEncoder().encode('RIFF\0\0\0\0WEBP'))).toBe(true)
    expect(hasPdfSignature(new TextEncoder().encode('%PDF-1.7'))).toBe(true)
    expect(hasPdfSignature(new TextEncoder().encode('<html>'))).toBe(false)
  })
})

describe('readBounded', () => {
  it('stops reading and cancels the body at the limit', async () => {
    let pulled = 0
    let cancelled = false
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1
        controller.enqueue(new Uint8Array(1000).fill(65))
        if (pulled > 100) controller.close()
      },
      cancel() {
        cancelled = true
      },
    })
    const read = await readBounded(new Response(stream), 2500)
    expect(read.bytes.length).toBe(2500)
    expect(read.truncated).toBe(true)
    expect(cancelled).toBe(true)
    expect(pulled).toBeLessThan(10)
  })

  it('reads a small body whole', async () => {
    const read = await readBounded(new Response('hello'), 100)
    expect(decodeText(read.bytes, read.truncated)).toBe('hello')
    expect(read.truncated).toBe(false)
  })

  it('drops a character cut at the limit and a byte-order mark', () => {
    const encoded = new TextEncoder().encode('﻿café')
    expect(decodeText(encoded.slice(0, encoded.length - 1), true)).toBe('caf')
    expect(decodeText(encoded, false)).toBe('café')
    expect(contentRangeTotal('bytes 0-999/5000')).toBe(5000)
    expect(contentRangeTotal(null)).toBeUndefined()
  })
})

describe('parseDelimited', () => {
  it('parses quoted fields, escaped quotes and quoted line breaks', () => {
    const table = parseDelimited('name,note\n"Acme, Inc.","said ""hi""\nthen left"\n', ',')
    expect(table.rows).toEqual([['name', 'note'], ['Acme, Inc.', 'said "hi"\nthen left']])
    expect(table.truncatedRows).toBe(false)
  })

  it('bounds rows, columns and cells', () => {
    const wide = Array.from({ length: 5 }, (_, row) => Array.from({ length: 8 }, (__, column) => `${row}-${column}`).join('\t')).join('\n')
    const table = parseDelimited(wide, '\t', { rows: 3, columns: 4, cellCharacters: 2 })
    expect(table.rows).toHaveLength(3)
    expect(table.rows[0]).toHaveLength(4)
    expect(table.rows[0]![0]).toBe('0-')
    expect(table).toMatchObject({ sourceRowCount: 5, sourceColumnCount: 8, truncatedRows: true, truncatedColumns: true, truncatedCells: true })
  })

  it('rejects malformed quoting and keeps the default limits', () => {
    expect(() => parseDelimited('a,"b\n', ',')).toThrow('not closed')
    expect(() => parseDelimited('a,b"c\n', ',')).toThrow('unquoted field')
    expect(DEFAULT_PREVIEW_LIMITS).toMatchObject({ rows: 1000, columns: 100, textBytes: 1_000_000 })
  })
})
