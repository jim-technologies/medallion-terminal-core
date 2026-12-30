/**
 * A small, bounded syntax highlighter for the source formats a data platform
 * shows most. It works one line at a time with sticky regular expressions
 * (no backtracking across lines, no state), produces plain text runs for
 * React to render as text nodes, and leaves lines longer than
 * `MAX_HIGHLIGHT_LINE` unhighlighted. Anything it does not recognise stays
 * plain.
 */

/** A token's role; each maps to a `--mtc-code-*` colour. */
export type CodeTokenKind = 'key' | 'string' | 'number' | 'literal' | 'keyword' | 'comment' | 'plain'

export interface CodeToken {
  kind: CodeTokenKind
  text: string
}

/** Languages with highlighting. */
export type CodeLanguage =
  | 'json'
  | 'yaml'
  | 'toml'
  | 'ini'
  | 'sql'
  | 'rust'
  | 'python'
  | 'starlark'
  | 'go'
  | 'typescript'
  | 'javascript'
  | 'proto'
  | 'shell'
  | 'makefile'
  | 'dockerfile'
  | 'markdown'
  | 'css'
  | 'markup'
  | 'nix'
  | 'hcl'

/** Lines longer than this render plain. */
export const MAX_HIGHLIGHT_LINE = 2_000

const ALIASES: Record<string, CodeLanguage> = {
  json: 'json', jsonc: 'json', json5: 'json', geojson: 'json', jsonl: 'json', ndjson: 'json',
  prettierrc: 'json', eslintrc: 'json', babelrc: 'json', stylelintrc: 'json', 'flake.lock': 'json',
  yaml: 'yaml', yml: 'yaml', yamllint: 'yaml', 'buf.lock': 'yaml',
  toml: 'toml', 'cargo.lock': 'toml', 'uv.lock': 'toml',
  ini: 'ini', cfg: 'ini', conf: 'ini', config: 'ini', properties: 'ini', dotenv: 'ini', env: 'ini',
  ignore: 'ini', gitignore: 'ini', bazelignore: 'ini', dockerignore: 'ini', prettierignore: 'ini',
  eslintignore: 'ini', helmignore: 'ini', npmignore: 'ini', git: 'ini', gitattributes: 'ini',
  bazelrc: 'ini', bazel: 'ini', flake8: 'ini', editorconfig: 'ini', gitmodules: 'ini', npmrc: 'ini',
  sql: 'sql', postgresql: 'sql', postgres: 'sql', mysql: 'sql', sqlite: 'sql', duckdb: 'sql', clickhouse: 'sql',
  rust: 'rust', rs: 'rust',
  python: 'python', py: 'python', pyi: 'python',
  starlark: 'starlark', bzl: 'starlark', bzlmod: 'starlark', star: 'starlark', build: 'starlark', workspace: 'starlark',
  go: 'go', golang: 'go', 'go.mod': 'go', 'go.work': 'go',
  typescript: 'typescript', ts: 'typescript', tsx: 'typescript', mts: 'typescript', cts: 'typescript',
  javascript: 'javascript', js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
  'protocol buffers': 'proto', protobuf: 'proto', proto: 'proto',
  shell: 'shell', sh: 'shell', bash: 'shell', zsh: 'shell', fish: 'shell',
  bashrc: 'shell', zshrc: 'shell', profile: 'shell', envrc: 'shell',
  makefile: 'makefile', mk: 'makefile', gnumakefile: 'makefile',
  dockerfile: 'dockerfile', containerfile: 'dockerfile',
  markdown: 'markdown', md: 'markdown', mdx: 'markdown',
  css: 'css', scss: 'css', sass: 'css', less: 'css',
  html: 'markup', htm: 'markup', xml: 'markup', plist: 'markup', svg: 'markup',
  nix: 'nix',
  hcl: 'hcl', terraform: 'hcl', tf: 'hcl', tfvars: 'hcl',
}

/** The highlighter for a language name or file extension, if there is one. */
export function codeLanguage(name?: string): CodeLanguage | null {
  if (!name) return null
  return ALIASES[name.trim().toLowerCase().replace(/^\./, '')] ?? null
}

const words = (list: string) => new Set(list.split(' '))

const SQL_KEYWORDS = words('select from where and or not in is as on join left right inner outer full cross group by order having limit offset union all distinct insert into values update set delete create table view index drop alter with case when then else end between like ilike exists asc desc returning primary key references default over partition window cast interval')
const LITERALS = words('true false null')
const PY_LITERALS = words('True False None')
const PY_KEYWORDS = words('and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try type while with yield')
const STARLARK_KEYWORDS = words('and def elif else for if in lambda load not or pass return')
const RUST_KEYWORDS = words('as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while')
const GO_KEYWORDS = words('break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var')
const GO_LITERALS = words('true false nil iota')
const JS_KEYWORDS = words('async await break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield')
const TS_KEYWORDS = words(`${[...JS_KEYWORDS].join(' ')} abstract as declare enum implements interface keyof namespace override private protected public readonly satisfies type`)
const JS_LITERALS = words('true false null undefined NaN Infinity')
const PROTO_KEYWORDS = words('edition enum extend extensions import map max message oneof option optional package public repeated required reserved returns rpc service stream syntax to weak')
const SHELL_KEYWORDS = words('break case continue do done elif else esac exit export fi for function if in local readonly return select set source then trap unset until while')
const MAKE_KEYWORDS = words('define else endef endif export ifdef ifeq ifndef ifneq include override unexport vpath')
const DOCKER_KEYWORDS = words('add arg cmd copy entrypoint env expose from healthcheck label maintainer onbuild run shell stopsignal user volume workdir as')
const NIX_KEYWORDS = words('assert builtins else if import in inherit let or rec then with')
const HCL_KEYWORDS = words('count data dynamic for for_each if in locals module output provider required_providers resource terraform variable')

type Rule = [kind: CodeTokenKind | ((match: string, rest: string) => CodeTokenKind), pattern: RegExp]

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y
const CODE_NUMBER = /\b(?:0[xXbBoO][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)\b/y
const C_COMMENT = /\/\/.*|\/\*.*?(?:\*\/|$)/y
const HASH_COMMENT = /#.*/y
const DQ_STRING = /"(?:[^"\\]|\\.)*"?/y
const SQ_STRING = /'(?:[^'\\]|\\.)*'?/y
const BT_STRING = /`(?:[^`\\]|\\.)*`?/y
const WORD = /\b[A-Za-z_][A-Za-z0-9_]*\b/y

const wordRule = (keywords: Set<string>, literals: Set<string>, ci = false): Rule => [
  match => {
    const token = ci ? match.toLowerCase() : match
    return literals.has(token) ? 'literal' : keywords.has(token) ? 'keyword' : 'plain'
  },
  WORD,
]

const assignRule = (keywords: Set<string>, pattern: RegExp): Rule => [
  (match, rest) =>
    /^\s*=(?!=)/.test(rest)
      ? 'key'
      : LITERALS.has(match)
        ? 'literal'
        : keywords.has(match)
          ? 'keyword'
          : 'plain',
  pattern,
]

const RULES: Record<CodeLanguage, Rule[]> = {
  json: [
    // A string followed by a colon is a key.
    [(_, rest) => (/^\s*:/.test(rest) ? 'key' : 'string'), DQ_STRING],
    ['number', NUMBER],
    ['literal', /\b(?:true|false|null)\b/y],
    ['comment', /\/\/.*/y],
  ],
  yaml: [
    ['comment', HASH_COMMENT],
    // A mapping key at the start of the line (after indentation or "- ").
    ['key', /(?<=^\s*(?:-\s+)?)(?!-\s)[^\s#:'"{}[\],&*!|>][^#:]*?(?=\s*:(?:\s|$))/y],
    ['string', /"(?:[^"\\]|\\.)*"?|'(?:[^']|'')*'?/y],
    ['literal', /(?<=[\s:[,-]|^)(?:true|false|null|yes|no|on|off|~)(?=\s*(?:$|[,\]}#]))/iy],
    ['number', /(?<=[\s:[,-]|^)-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?=\s*(?:$|[,\]}#]))/y],
  ],
  toml: [
    ['comment', HASH_COMMENT],
    ['key', /\[{1,2}[^\]\n]+\]{1,2}|(?<=^\s*)(?:[A-Za-z0-9_.-]+|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')(?=\s*=)/y],
    ['string', /""".*?(?:"""|$)|'''.*?(?:'''|$)|"(?:[^"\\]|\\.)*"?|'(?:[^']|'')*'?/y],
    ['literal', /\b(?:true|false)\b/y],
    ['number', /-?\b\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?\b/y],
  ],
  ini: [
    ['comment', /[;#].*/y],
    ['key', /\[[^\]\n]+\]|(?<=^\s*)(?:export\s+)?[A-Za-z0-9_.-]+(?=\s*[=:])/y],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['literal', /\b(?:true|false|yes|no|on|off)\b/iy],
    ['number', /-?\b\d+(?:\.\d+)?\b/y],
  ],
  sql: [
    ['comment', /--.*|\/\*.*?(?:\*\/|$)/y],
    ['string', /'(?:[^']|'')*'?/y],
    ['key', /"(?:[^"]|"")*"?/y],
    ['number', /\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/y],
    wordRule(SQL_KEYWORDS, LITERALS, true),
  ],
  rust: [
    ['comment', C_COMMENT],
    ['key', /#!?\[[^\]]*\]/y],
    ['string', /b?r#*"[^"]*"#*|b?"(?:[^"\\]|\\.)*"?|b?'(?:[^'\\]|\\.)'/y],
    ['number', /\b(?:0[xXbBoO][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)(?:[iu](?:8|16|32|64|128|size)|f(?:32|64))?\b/y],
    wordRule(RUST_KEYWORDS, LITERALS),
  ],
  python: [
    ['comment', HASH_COMMENT],
    ['key', /@[A-Za-z_][A-Za-z0-9_.]*/y],
    ['string', /[fFbBrRuU]{0,2}(?:""".*?(?:"""|$)|'''.*?(?:'''|$)|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)/y],
    ['number', CODE_NUMBER],
    wordRule(PY_KEYWORDS, PY_LITERALS),
  ],
  starlark: [
    ['comment', HASH_COMMENT],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['key', /\b[A-Za-z_][A-Za-z0-9_]*(?=\s*=(?!=))/y],
    ['number', CODE_NUMBER],
    wordRule(STARLARK_KEYWORDS, PY_LITERALS),
  ],
  go: [
    ['comment', C_COMMENT],
    ['string', DQ_STRING],
    ['string', BT_STRING],
    ['string', /'(?:[^'\\]|\\.)'/y],
    ['number', CODE_NUMBER],
    wordRule(GO_KEYWORDS, GO_LITERALS),
  ],
  typescript: [
    ['comment', C_COMMENT],
    ['key', /@[A-Za-z_][A-Za-z0-9_.]*|\b[A-Za-z_$][A-Za-z0-9_$]*(?=\s*:(?!:))/y],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['string', BT_STRING],
    ['number', CODE_NUMBER],
    wordRule(TS_KEYWORDS, JS_LITERALS),
  ],
  javascript: [
    ['comment', C_COMMENT],
    ['key', /@[A-Za-z_][A-Za-z0-9_.]*|\b[A-Za-z_$][A-Za-z0-9_$]*(?=\s*:(?!:))/y],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['string', BT_STRING],
    ['number', CODE_NUMBER],
    wordRule(JS_KEYWORDS, JS_LITERALS),
  ],
  proto: [
    ['comment', C_COMMENT],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['number', CODE_NUMBER],
    wordRule(PROTO_KEYWORDS, LITERALS),
  ],
  shell: [
    ['comment', HASH_COMMENT],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['string', BT_STRING],
    ['key', /\$\{?[A-Za-z_][A-Za-z0-9_]*\}?|\b[A-Za-z_][A-Za-z0-9_]*(?==)/y],
    ['number', CODE_NUMBER],
    wordRule(SHELL_KEYWORDS, LITERALS),
  ],
  makefile: [
    ['comment', HASH_COMMENT],
    ['key', /(?<=^)\.?[A-Za-z0-9_./-]+(?=\s*:(?!=))|(?<=^\s*)[A-Za-z0-9_.-]+(?=\s*(?::=|\?=|\+=|=))|\$[({][A-Za-z0-9_.-]+[)}]/y],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    wordRule(MAKE_KEYWORDS, LITERALS),
  ],
  dockerfile: [
    ['comment', HASH_COMMENT],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['key', /--[a-z0-9]+(?:-[a-z0-9]+)*(?==|\s|$)|\b[A-Za-z_][A-Za-z0-9_]*(?==)/y],
    ['number', CODE_NUMBER],
    wordRule(DOCKER_KEYWORDS, LITERALS, true),
  ],
  markdown: [
    ['comment', /<!--.*?(?:-->|$)|(?<=^\s*)>.*/y],
    ['keyword', /(?<=^\s*)#{1,6}\s+.*/y],
    ['key', /\[[^\]]+\](?=\([^)]*\))|(?<=^\s*)(?:[-*+]|\d+\.)(?=\s)/y],
    ['string', /`[^`]*`?/y],
  ],
  css: [
    ['comment', C_COMMENT],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['literal', /#[0-9a-fA-F]{3,8}\b(?![A-Za-z0-9_-])|\b(?:inherit|initial|unset|none|auto|transparent|currentColor)\b|!important\b/y],
    ['key', /(?<=^\s*)(?:--)?[A-Za-z-][A-Za-z0-9-]*(?=\s*:)|@[a-z-]+|[.#][A-Za-z_-][A-Za-z0-9_-]*/y],
    ['number', /-?(?:\d+(?:\.\d+)?|\.\d+)(?:%|px|rem|em|vh|vw|ch|ms|s|deg|fr)?/y],
  ],
  markup: [
    ['comment', /<!--.*?(?:-->|$)/y],
    ['string', DQ_STRING],
    ['string', SQ_STRING],
    ['keyword', /<\/[A-Za-z][A-Za-z0-9:._-]*>|\/?>|<[A-Za-z][A-Za-z0-9:._-]*/y],
    [(_, rest) => (/^\s*=/.test(rest) ? 'key' : 'plain'), /[A-Za-z_:][A-Za-z0-9:._-]*/y],
    ['literal', /&(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/y],
  ],
  nix: [
    ['comment', /#.*|\/\*.*?(?:\*\/|$)/y],
    ['string', /''.*?(?:''|$)|"(?:[^"\\]|\\.)*"?/y],
    assignRule(NIX_KEYWORDS, /\b[A-Za-z_][A-Za-z0-9_.-]*/y),
    ['number', CODE_NUMBER],
  ],
  hcl: [
    ['comment', /#.*|\/\/.*|\/\*.*?(?:\*\/|$)/y],
    ['string', DQ_STRING],
    assignRule(HCL_KEYWORDS, /\b[A-Za-z_][A-Za-z0-9_-]*/y),
    ['number', CODE_NUMBER],
  ],
}

const RULE_START = /["'`#\-/;~<\[.@$*+>&!\w]/

/** One line as tokens; adjacent plain text is merged. */
export function tokenizeLine(line: string, language: CodeLanguage): CodeToken[] {
  if (line.length > MAX_HIGHLIGHT_LINE) return [{ kind: 'plain', text: line }]
  const rules = RULES[language]
  const tokens: CodeToken[] = []
  const push = (kind: CodeTokenKind, text: string) => {
    const last = tokens[tokens.length - 1]
    if (kind === 'plain' && last?.kind === 'plain') last.text += text
    else tokens.push({ kind, text })
  }
  let index = 0
  while (index < line.length) {
    let matched = false
    for (const [kind, pattern] of rules) {
      pattern.lastIndex = index
      const match = pattern.exec(line)
      if (!match || match[0].length === 0) continue
      const text = match[0]
      push(typeof kind === 'function' ? kind(text, line.slice(index + text.length)) : kind, text)
      index += text.length
      matched = true
      break
    }
    if (!matched) {
      // Copy up to the next character a rule could start on.
      const next = line.slice(index + 1).search(RULE_START)
      const end = next < 0 ? line.length : index + 1 + next
      push('plain', line.slice(index, end))
      index = end
    }
  }
  return tokens
}
