/**
 * The file preview policy shared by every product (the same allowlist and
 * limits as the Terminal's Common Files viewer): a conservative set of
 * formats, bounded reads, raster images and PDFs admitted only when their
 * bytes carry the right signature, and nothing interpreted as HTML, SVG or
 * XML. Pure functions; FilePreview renders the result.
 */

/** How a file is previewed. */
export type FilePreviewKind =
  | 'image'
  | 'pdf'
  | 'video'
  | 'audio'
  | 'csv'
  | 'tsv'
  | 'json'
  | 'markdown'
  | 'code'
  | 'text'
  | 'unsupported'

/** Raster formats a preview may show, each checked by signature. */
export type RasterKind = 'png' | 'jpeg' | 'gif' | 'webp' | 'avif'

/** Byte and size limits; every read is bounded by them. */
export interface PreviewLimits {
  /** Text, code, JSON and Markdown: bytes read (a Range request). */
  textBytes: number
  /** CSV and TSV: bytes read before parsing. */
  delimitedBytes: number
  /** Raster images: maximum bytes buffered as a Blob before direct preview. */
  imageBytes: number
  /** PDFs: maximum bytes buffered as a Blob before direct preview. */
  pdfBytes: number
  /** Delimited rows kept. */
  rows: number
  /** Delimited columns kept. */
  columns: number
  /** Characters kept per delimited cell. */
  cellCharacters: number
}

// Decimal megabytes, so the limits read as round numbers in the UI's SI
// byte formatting ("over the 50 MB preview limit").
export const DEFAULT_PREVIEW_LIMITS: PreviewLimits = {
  textBytes: 1_000_000,
  delimitedBytes: 2_000_000,
  imageBytes: 20_000_000,
  pdfBytes: 50_000_000,
  rows: 1_000,
  columns: 100,
  cellCharacters: 20_000,
}

const RASTER: Record<string, RasterKind> = {
  png: 'png',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  gif: 'gif',
  webp: 'webp',
  avif: 'avif',
}
const VIDEO = new Set(['mp4', 'm4v', 'webm', 'mov'])
const AUDIO = new Set(['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac'])
const TEXT = new Set([
  'txt', 'log', 'text', 'sum', 'lock', 'mod', 'work',
  'bazelversion', 'nvmrc', 'python-version', 'node-version', 'tool-versions',
  'browserslistrc', 'mailmap',
])
const MARKDOWN = new Set(['md', 'markdown'])

/** Exact lowercase basenames shown as code. */
const BASENAME_LANGUAGES: Record<string, string> = {
  build: 'Starlark',
  workspace: 'Starlark',
  gnumakefile: 'Makefile',
  justfile: 'Just',
  procfile: 'Procfile',
  vagrantfile: 'Ruby',
  gemfile: 'Ruby',
  rakefile: 'Ruby',
  brewfile: 'Ruby',
  'cmakelists.txt': 'CMake',
  'go.mod': 'Go',
  'go.work': 'Go',
  'cargo.lock': 'TOML',
  'uv.lock': 'TOML',
  'buf.lock': 'YAML',
  'flake.lock': 'JSON',
  '.bashrc': 'Shell',
  '.zshrc': 'Shell',
  '.profile': 'Shell',
  '.envrc': 'Shell',
}

/** Exact lowercase extensionless basenames shown as plain text. */
const BASENAME_TEXT = new Set([
  'license', 'notice', 'authors', 'codeowners', 'changelog', 'readme', 'copying', 'owners', 'version',
])

/** Extensions known to hold binary data; never probed as UTF-8 text fallback. */
const BINARY_EXTENSIONS = new Set(
  'zip tar gz tgz zst bz2 xz 7z rar wasm parquet binpb age gpg sqlite sqlite3 db exe dll so dylib bin jar war class pyc pyo o a obj lib ttf otf woff woff2 eot ico icns dmg iso img deb rpm msi pkg apk mkv heic heif avi doc docx xls xlsx ppt pptx avro orc arrow onnx safetensors gguf h5 p12 pfx der'
    .split(' '),
)

/** Source files shown as code, with the language named in the view. */
const CODE_LANGUAGES: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', cts: 'TypeScript',
  js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  py: 'Python', pyi: 'Python', go: 'Go', rs: 'Rust', java: 'Java', kt: 'Kotlin', kts: 'Kotlin', scala: 'Scala',
  c: 'C', h: 'C', cc: 'C++', cpp: 'C++', cxx: 'C++', hpp: 'C++', hh: 'C++', cs: 'C#', swift: 'Swift',
  rb: 'Ruby', php: 'PHP', lua: 'Lua', r: 'R', sh: 'Shell', bash: 'Shell', zsh: 'Shell', fish: 'Shell',
  ps1: 'PowerShell', bat: 'Batch', cmd: 'Batch',
  sql: 'SQL', proto: 'Protocol Buffers', graphql: 'GraphQL', gql: 'GraphQL',
  yaml: 'YAML', yml: 'YAML', yamllint: 'YAML',
  toml: 'TOML', ini: 'INI', cfg: 'INI', flake8: 'INI', editorconfig: 'INI', gitmodules: 'INI', npmrc: 'INI',
  conf: 'Config', properties: 'Properties',
  env: 'Dotenv', dotenv: 'Dotenv',
  xml: 'XML', plist: 'XML', svg: 'SVG', html: 'HTML', htm: 'HTML', css: 'CSS', scss: 'SCSS', sass: 'Sass', less: 'LESS',
  tf: 'Terraform', tfvars: 'Terraform', hcl: 'HCL',
  jsonc: 'JSON', json5: 'JSON', prettierrc: 'JSON', eslintrc: 'JSON', babelrc: 'JSON', stylelintrc: 'JSON',
  ndjson: 'NDJSON', jsonl: 'NDJSON',
  bzl: 'Starlark', bazel: 'Starlark', bzlmod: 'Starlark', star: 'Starlark',
  bazelrc: 'Bazel',
  bazelignore: 'Ignore', gitignore: 'Ignore', dockerignore: 'Ignore',
  prettierignore: 'Ignore', eslintignore: 'Ignore', helmignore: 'Ignore', npmignore: 'Ignore',
  gitattributes: 'Git',
  dockerfile: 'Dockerfile', containerfile: 'Dockerfile',
  makefile: 'Makefile', mk: 'Makefile', gradle: 'Groovy', cmake: 'CMake',
  just: 'Just', nix: 'Nix', diff: 'Diff', patch: 'Diff',
  mdx: 'Markdown', rst: 'reStructuredText', adoc: 'AsciiDoc', tex: 'LaTeX',
  zig: 'Zig', ex: 'Elixir', exs: 'Elixir', erl: 'Erlang', hs: 'Haskell', ml: 'OCaml',
  dart: 'Dart', vue: 'Vue', svelte: 'Svelte', astro: 'Astro',
  cue: 'CUE', rego: 'Rego',
}

const hasOwn = (record: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(record, key)

/** The extension (lower case), dotfile name without its leading dot, or basename. */
export function extensionOf(name: string): string {
  const base = name.split('/').pop()?.toLowerCase() ?? ''
  const dot = base.lastIndexOf('.')
  if (dot < 0) return base
  return base.slice(dot + 1)
}

/** True when `name` has a file extension known to be a binary format. */
export function isKnownBinaryExtension(name: string): boolean {
  const base = name.split('/').pop()?.toLowerCase() ?? ''
  const dot = base.lastIndexOf('.')
  return dot > 0 && BINARY_EXTENSIONS.has(base.slice(dot + 1))
}

/**
 * GitHub-style UTF-8 text sniff: rejects NUL bytes, invalid UTF-8 sequences
 * (tolerating a cut trailing sequence when `truncated` is true), and buffers
 * with a high share of non-whitespace control bytes.
 */
export function isProbablyUtf8Text(bytes: Uint8Array, truncated = false): boolean {
  if (bytes.length === 0) return true
  let control = 0
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index]!
    if (byte === 0) return false
    if ((byte < 0x20 && byte !== 0x08 && byte !== 0x09 && byte !== 0x0a && byte !== 0x0c && byte !== 0x0d) || byte === 0x7f) {
      control += 1
    }
  }
  if (control / bytes.length > 0.05) return false
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: truncated })
    return true
  } catch {
    return false
  }
}

/** What a file previews as, and its code language when it is source. */
export interface PreviewPlan {
  kind: FilePreviewKind
  raster?: RasterKind
  language?: string
}

/**
 * Picks the preview from the file name first. The declared content type is
 * consulted only for files without an extension, so `report.unknown`
 * labelled `text/plain` is not treated as text. HTML, SVG and XML are
 * shown as source, never rendered.
 */
export function planPreview(name: string, contentType?: string): PreviewPlan {
  const base = name.split('/').pop()?.toLowerCase() ?? ''
  const dot = base.lastIndexOf('.')
  const ext = dot < 0 ? base : base.slice(dot + 1)
  if (dot > 0) {
    if (hasOwn(RASTER, ext)) return { kind: 'image', raster: RASTER[ext] }
    if (ext === 'pdf') return { kind: 'pdf' }
    if (VIDEO.has(ext)) return { kind: 'video' }
    if (AUDIO.has(ext)) return { kind: 'audio' }
    if (ext === 'csv') return { kind: 'csv' }
    if (ext === 'tsv') return { kind: 'tsv' }
    if (ext === 'json') return { kind: 'json', language: 'JSON' }
    if (MARKDOWN.has(ext)) return { kind: 'markdown' }
  }
  if (hasOwn(BASENAME_LANGUAGES, base)) return { kind: 'code', language: BASENAME_LANGUAGES[base] }
  if (BASENAME_TEXT.has(base)) return { kind: 'text' }
  if (hasOwn(CODE_LANGUAGES, ext)) return { kind: 'code', language: CODE_LANGUAGES[ext] }
  if (TEXT.has(ext)) return { kind: 'text' }
  if (!isKnownBinaryExtension(base)) {
    if (base.startsWith('.env.')) return { kind: 'code', language: 'Dotenv' }
    if (base.startsWith('.bazelrc.')) return { kind: 'code', language: 'Bazel' }
    if (base.startsWith('.yamllint.')) return { kind: 'code', language: 'YAML' }
    if (base.startsWith('.prettierrc.') || base.startsWith('.eslintrc.')) return { kind: 'code', language: 'JSON' }
    if (base.startsWith('dockerfile.') || base.startsWith('containerfile.')) return { kind: 'code', language: 'Dockerfile' }
    if (base.startsWith('makefile.')) return { kind: 'code', language: 'Makefile' }
    if (base.startsWith('license.') || base.startsWith('license-')) return { kind: 'text' }
  }
  if (base.includes('.') || !contentType) return { kind: 'unsupported' }
  const type = contentType.split(';')[0]!.trim().toLowerCase()
  if (type === 'image/png') return { kind: 'image', raster: 'png' }
  if (type === 'image/jpeg') return { kind: 'image', raster: 'jpeg' }
  if (type === 'image/gif') return { kind: 'image', raster: 'gif' }
  if (type === 'image/webp') return { kind: 'image', raster: 'webp' }
  if (type === 'image/avif') return { kind: 'image', raster: 'avif' }
  if (type === 'application/pdf') return { kind: 'pdf' }
  if (type === 'application/json') return { kind: 'json', language: 'JSON' }
  if (type === 'text/csv') return { kind: 'csv' }
  if (type === 'text/markdown') return { kind: 'markdown' }
  if (type === 'text/plain') return { kind: 'text' }
  if (type.startsWith('video/')) return { kind: 'video' }
  if (type.startsWith('audio/')) return { kind: 'audio' }
  return { kind: 'unsupported' }
}

/** `%PDF-` */
export function hasPdfSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 5
    && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d
}

/** Magic numbers of the admitted raster formats. */
export function hasRasterSignature(kind: RasterKind, bytes: Uint8Array): boolean {
  switch (kind) {
    case 'png':
      return bytes.length >= 8
        && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
        && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    case 'jpeg':
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    case 'gif':
      return bytes.length >= 6
        && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38
        && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
    case 'webp':
      return bytes.length >= 12
        && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
        && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    case 'avif': {
      if (bytes.length < 16 || String.fromCharCode(...bytes.slice(4, 8)) !== 'ftyp') return false
      const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0)
      if (size < 16) return false
      const brand = (offset: number) => ['avif', 'avis'].includes(String.fromCharCode(...bytes.slice(offset, offset + 4)))
      if (brand(8)) return true
      for (let offset = 16; offset + 4 <= Math.min(size, bytes.length); offset += 4) {
        if (brand(offset)) return true
      }
      return false
    }
  }
}

/** The bytes read and whether the body had more. */
export interface BoundedRead {
  bytes: Uint8Array<ArrayBuffer>
  truncated: boolean
}

/**
 * Reads at most `maxBytes` of a response body, then cancels the rest. A
 * server that ignores a Range request cannot make the browser buffer the
 * whole file.
 */
export async function readBounded(response: Response, maxBytes: number): Promise<BoundedRead> {
  if (!response.body) {
    const all = new Uint8Array(await response.arrayBuffer())
    return { bytes: all.slice(0, maxBytes), truncated: all.length > maxBytes }
  }
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let length = 0
  let truncated = false
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    const room = maxBytes - length
    if (value.length > room) {
      chunks.push(value.slice(0, room))
      length += room
      truncated = true
      await reader.cancel()
      break
    }
    chunks.push(value)
    length += value.length
  }
  const bytes = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return { bytes, truncated }
}

/** Total size from a `Content-Range: bytes 0-99/5000` header, if present. */
export function contentRangeTotal(header: string | null): number | undefined {
  const match = header ? /\/(\d+)\s*$/.exec(header) : null
  return match ? Number(match[1]) : undefined
}

/** UTF-8 text from bounded bytes; a character cut at the limit is dropped. */
export function decodeText(bytes: Uint8Array, truncated: boolean): string {
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes, { stream: truncated })
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/** A bounded delimited table and what was left out. */
export interface DelimitedPreview {
  rows: string[][]
  sourceRowCount: number
  sourceColumnCount: number
  truncatedRows: boolean
  truncatedColumns: boolean
  truncatedCells: boolean
}

/**
 * A bounded RFC 4180-style parser for CSV and TSV previews: quoted fields,
 * escaped quotes and quoted line breaks, no evaluation of cell contents.
 * Malformed quoting throws.
 */
export function parseDelimited(
  source: string,
  delimiter: ',' | '\t',
  { rows: maxRows, columns: maxColumns, cellCharacters }: Pick<PreviewLimits, 'rows' | 'columns' | 'cellCharacters'> = DEFAULT_PREVIEW_LIMITS,
): DelimitedPreview {
  const input = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source
  const rows: string[][] = []
  if (!input) {
    return { rows, sourceRowCount: 0, sourceColumnCount: 0, truncatedRows: false, truncatedColumns: false, truncatedCells: false }
  }
  let row: string[] = []
  let cell = ''
  let column = 0
  let sourceRowCount = 0
  let sourceColumnCount = 0
  let inQuotes = false
  let quotedField = false
  let closedQuote = false
  let endedWithRowBreak = false
  let truncatedColumns = false
  let truncatedCells = false

  const append = (value: string) => {
    if (cell.length < cellCharacters) {
      const room = cellCharacters - cell.length
      cell += value.slice(0, room)
      if (value.length > room) truncatedCells = true
    } else if (value.length > 0) {
      truncatedCells = true
    }
  }
  const finishCell = () => {
    if (column < maxColumns) row.push(cell)
    else truncatedColumns = true
    column += 1
    cell = ''
    quotedField = false
    closedQuote = false
  }
  const finishRow = () => {
    finishCell()
    sourceRowCount += 1
    sourceColumnCount = Math.max(sourceColumnCount, column)
    if (rows.length < maxRows) rows.push(row)
    row = []
    column = 0
  }

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index]!
    endedWithRowBreak = false
    if (inQuotes) {
      if (character === '"') {
        if (input[index + 1] === '"') {
          append('"')
          index += 1
        } else {
          inQuotes = false
          closedQuote = true
        }
      } else {
        append(character)
      }
      continue
    }
    if (closedQuote && character !== delimiter && character !== '\r' && character !== '\n') {
      throw new Error('Unexpected character after a closing quote.')
    }
    if (character === '"') {
      if (cell.length > 0 || quotedField) throw new Error('Unexpected quote in an unquoted field.')
      quotedField = true
      inQuotes = true
      continue
    }
    if (character === delimiter) {
      finishCell()
      continue
    }
    if (character === '\r' || character === '\n') {
      if (character === '\r' && input[index + 1] === '\n') index += 1
      finishRow()
      endedWithRowBreak = true
      continue
    }
    append(character)
  }
  if (inQuotes) throw new Error('The final quoted field is not closed.')
  if (!endedWithRowBreak) finishRow()
  return {
    rows,
    sourceRowCount,
    sourceColumnCount,
    truncatedRows: sourceRowCount > maxRows,
    truncatedColumns: truncatedColumns || sourceColumnCount > maxColumns,
    truncatedCells,
  }
}
