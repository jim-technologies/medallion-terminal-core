import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CodeView } from '../files/CodeView'
import { MAX_HIGHLIGHT_LINE, codeLanguage, tokenizeLine, type CodeLanguage, type CodeToken } from '../files/codeTokens'
import { planPreview } from '../files/previewPolicy'
import { DesignSystemProvider } from '../foundations/DesignSystemProvider'

const kinds = (tokens: CodeToken[]) => tokens.filter(token => token.kind !== 'plain').map(token => [token.kind, token.text])

describe('code tokens', () => {
  it('names languages by name, alias or extension across previewPolicy formats', () => {
    expect(codeLanguage('JSON')).toBe('json')
    expect(codeLanguage('.yml')).toBe('yaml')
    expect(codeLanguage('PostgreSQL')).toBe('sql')
    expect(codeLanguage('TypeScript')).toBe('typescript')
    expect(codeLanguage('tsx')).toBe('typescript')
    expect(codeLanguage('JavaScript')).toBe('javascript')
    expect(codeLanguage('Rust')).toBe('rust')
    expect(codeLanguage('Python')).toBe('python')
    expect(codeLanguage('Go')).toBe('go')
    expect(codeLanguage('Protocol Buffers')).toBe('proto')
    expect(codeLanguage('Starlark')).toBe('starlark')
    expect(codeLanguage('Bazel')).toBe('ini')
    expect(codeLanguage('TOML')).toBe('toml')
    expect(codeLanguage('Shell')).toBe('shell')
    expect(codeLanguage('Makefile')).toBe('makefile')
    expect(codeLanguage('Dockerfile')).toBe('dockerfile')
    expect(codeLanguage('Markdown')).toBe('markdown')
    expect(codeLanguage('CSS')).toBe('css')
    expect(codeLanguage('HTML')).toBe('markup')
    expect(codeLanguage('XML')).toBe('markup')
    expect(codeLanguage('Nix')).toBe('nix')
    expect(codeLanguage('Terraform')).toBe('hcl')
    expect(codeLanguage('Ignore')).toBe('ini')
    expect(codeLanguage('UnknownLang')).toBeNull()
    expect(codeLanguage()).toBeNull()

    // Every primary code/json file in previewPolicy resolves to a highlighter.
    for (const file of [
      'main.rs', 'app.py', 'srv.go', 'ui.tsx', 'mod.mjs', 'api.proto',
      'BUILD.bazel', 'config.yaml', 'data.json', 'Cargo.toml', 'query.sql',
      'run.sh', 'Makefile', 'Dockerfile', 'style.css', 'page.html',
      'schema.xml', 'flake.nix', 'main.tf', '.gitignore', 'app.ini', '.env',
    ]) {
      const plan = planPreview(file)
      expect(codeLanguage(plan.language), file).not.toBeNull()
    }
  })

  it('tells JSON keys from string values and marks numbers and literals', () => {
    expect(kinds(tokenizeLine('  "horizon_days": 90, "label": "Q3 \\"plan\\"", "live": true, "note": null', 'json'))).toEqual([
      ['key', '"horizon_days"'],
      ['number', '90'],
      ['key', '"label"'],
      ['string', '"Q3 \\"plan\\""'],
      ['key', '"live"'],
      ['literal', 'true'],
      ['key', '"note"'],
      ['literal', 'null'],
    ])
  })

  it('reads YAML keys, list items, scalars and comments', () => {
    expect(kinds(tokenizeLine('  - warehouse: lake # primary', 'yaml'))).toEqual([['key', 'warehouse'], ['comment', '# primary']])
    expect(kinds(tokenizeLine('retries: 3', 'yaml'))).toEqual([['key', 'retries'], ['number', '3']])
    expect(kinds(tokenizeLine('owner: ~', 'yaml'))).toEqual([['key', 'owner'], ['literal', '~']])
    expect(kinds(tokenizeLine("schedule: '0 4 * * *'", 'yaml'))).toEqual([['key', 'schedule'], ['string', "'0 4 * * *'"]])
    // A version is not a number, and a URL's colon is not a key.
    expect(kinds(tokenizeLine('version: 1.2.3', 'yaml'))).toEqual([['key', 'version']])
    expect(kinds(tokenizeLine('url: https://example.com/a', 'yaml'))).toEqual([['key', 'url']])
  })

  it('marks SQL keywords, strings, quoted identifiers, numbers and comments', () => {
    expect(kinds(tokenizeLine(`SELECT "id", amount FROM orders WHERE status = 'it''s' AND total > 10.5 -- open`, 'sql'))).toEqual([
      ['keyword', 'SELECT'],
      ['key', '"id"'],
      ['keyword', 'FROM'],
      ['keyword', 'WHERE'],
      ['string', "'it''s'"],
      ['keyword', 'AND'],
      ['number', '10.5'],
      ['comment', '-- open'],
    ])
    expect(kinds(tokenizeLine('where col1 is null', 'sql'))).toEqual([['keyword', 'where'], ['keyword', 'is'], ['literal', 'null']])
  })

  it('tokenizes Rust, Python, Go, TypeScript, JavaScript, Protobuf, and Starlark', () => {
    expect(kinds(tokenizeLine(`#[derive(Debug)] pub async fn run(x: &'a str) -> bool { let n = 42u64; true } // ok`, 'rust'))).toEqual([
      ['key', '#[derive(Debug)]'],
      ['keyword', 'pub'],
      ['keyword', 'async'],
      ['keyword', 'fn'],
      ['keyword', 'let'],
      ['number', '42u64'],
      ['literal', 'true'],
      ['comment', '// ok'],
    ])
    expect(kinds(tokenizeLine(`@dataclass def load(n: int = 3) -> bool: return f"ok:{n}" if True else None # py`, 'python'))).toEqual([
      ['key', '@dataclass'],
      ['keyword', 'def'],
      ['number', '3'],
      ['keyword', 'return'],
      ['string', 'f"ok:{n}"'],
      ['keyword', 'if'],
      ['literal', 'True'],
      ['keyword', 'else'],
      ['literal', 'None'],
      ['comment', '# py'],
    ])
    expect(kinds(tokenizeLine(`func main() { const n = 10; return "ok", nil } // go`, 'go'))).toEqual([
      ['keyword', 'func'],
      ['keyword', 'const'],
      ['number', '10'],
      ['keyword', 'return'],
      ['string', '"ok"'],
      ['literal', 'nil'],
      ['comment', '// go'],
    ])
    expect(kinds(tokenizeLine(`export const cfg = { retries: 2, ok: true } // ts`, 'typescript'))).toEqual([
      ['keyword', 'export'],
      ['keyword', 'const'],
      ['key', 'retries'],
      ['number', '2'],
      ['key', 'ok'],
      ['literal', 'true'],
      ['comment', '// ts'],
    ])
    expect(kinds(tokenizeLine(`message Ping { repeated string tags = 1; } // proto`, 'proto'))).toEqual([
      ['keyword', 'message'],
      ['keyword', 'repeated'],
      ['number', '1'],
      ['comment', '// proto'],
    ])
    expect(kinds(tokenizeLine(`load("@rules//defs.bzl", "lib") # bazel`, 'starlark'))).toEqual([
      ['keyword', 'load'],
      ['string', '"@rules//defs.bzl"'],
      ['string', '"lib"'],
      ['comment', '# bazel'],
    ])
  })

  it('tokenizes TOML, INI/Ignore, Shell, Makefile, Dockerfile, Markdown, CSS, HTML/XML, Nix, and HCL', () => {
    expect(kinds(tokenizeLine('[package] # header', 'toml'))).toEqual([['key', '[package]'], ['comment', '# header']])
    expect(kinds(tokenizeLine('  workers = 4', 'toml'))).toEqual([['key', 'workers'], ['number', '4']])
    expect(kinds(tokenizeLine('LOG_LEVEL=info # env', 'ini'))).toEqual([['key', 'LOG_LEVEL'], ['comment', '# env']])
    expect(kinds(tokenizeLine('export PORT=8080 && if [ "$PORT" -gt 0 ]; then echo "ok"; fi', 'shell'))).toEqual([
      ['keyword', 'export'],
      ['key', 'PORT'],
      ['number', '8080'],
      ['keyword', 'if'],
      ['string', '"$PORT"'],
      ['number', '0'],
      ['keyword', 'then'],
      ['string', '"ok"'],
      ['keyword', 'fi'],
    ])
    expect(kinds(tokenizeLine('build: $(SRCS) # target', 'makefile'))).toEqual([
      ['key', 'build'],
      ['key', '$(SRCS)'],
      ['comment', '# target'],
    ])
    expect(kinds(tokenizeLine('FROM --platform=linux/amd64 debian:13 AS runtime', 'dockerfile'))).toEqual([
      ['keyword', 'FROM'],
      ['key', '--platform'],
      ['number', '13'],
      ['keyword', 'AS'],
    ])
    expect(kinds(tokenizeLine('## Notes on `CodeView`', 'markdown'))).toEqual([['keyword', '## Notes on `CodeView`']])
    expect(kinds(tokenizeLine('.mtc-code { color: #ffffff; padding: 8px; } /* css */', 'css'))).toEqual([
      ['key', '.mtc-code'],
      ['literal', '#ffffff'],
      ['number', '8px'],
      ['comment', '/* css */'],
    ])
    expect(kinds(tokenizeLine('<div class="panel">ok &amp;</div> <!-- html -->', 'markup'))).toEqual([
      ['keyword', '<div'],
      ['key', 'class'],
      ['string', '"panel"'],
      ['keyword', '>'],
      ['literal', '&amp;'],
      ['keyword', '</div>'],
      ['comment', '<!-- html -->'],
    ])
    expect(kinds(tokenizeLine('let pkgs = import <nixpkgs> { }; in true # nix', 'nix'))).toEqual([
      ['keyword', 'let'],
      ['key', 'pkgs'],
      ['keyword', 'import'],
      ['keyword', 'in'],
      ['literal', 'true'],
      ['comment', '# nix'],
    ])
    expect(kinds(tokenizeLine('resource "aws_s3_bucket" "lake" { force_destroy = false }', 'hcl'))).toEqual([
      ['keyword', 'resource'],
      ['string', '"aws_s3_bucket"'],
      ['string', '"lake"'],
      ['key', 'force_destroy'],
      ['literal', 'false'],
    ])
    expect(kinds(tokenizeLine('deps =', 'starlark'))).toEqual([['key', 'deps']])
    expect(kinds(tokenizeLine('pkgs.lib =', 'nix'))).toEqual([['key', 'pkgs.lib']])
    expect(kinds(tokenizeLine('tags =', 'hcl'))).toEqual([['key', 'tags']])
    expect(kinds(tokenizeLine('build:', 'makefile'))).toEqual([['key', 'build']])
    expect(kinds(tokenizeLine('a == b', 'starlark'))).toEqual([])
    expect(kinds(tokenizeLine('a == b', 'nix'))).toEqual([])
    expect(kinds(tokenizeLine('a == b', 'hcl'))).toEqual([])
  })

  it('keeps the text intact across all languages and leaves very long lines plain', () => {
    const samples: Array<[CodeLanguage, string]> = [
      ['json', '{"a": [1, 2, {"b": "c"}], "d": false}'],
      ['rust', 'fn main() { let x = 123abc; println!("hi"); }'],
      ['python', 'def f(x=1): return [x, None, "s"]'],
      ['go', 'func f() int { return 42 }'],
      ['typescript', 'const x: number = 1 + `hi ${y}`'],
      ['css', '.btn { margin: 0 4px; color: inherit; }'],
      ['markup', '<svg viewBox="0 0 10 10"><path d="M0 0"/></svg>'],
    ]
    for (const [lang, line] of samples) {
      expect(tokenizeLine(line, lang).map(token => token.text).join('')).toBe(line)
    }
    const long = `"k": "${'x'.repeat(MAX_HIGHLIGHT_LINE)}"`
    expect(tokenizeLine(long, 'json')).toEqual([{ kind: 'plain', text: long }])
    const start = performance.now()
    for (let i = 0; i < 50; i += 1) {
      expect(tokenizeLine('a.'.repeat(1000), 'nix')).toEqual([{ kind: 'plain', text: 'a.'.repeat(1000) }])
      expect(tokenizeLine('a-'.repeat(1000), 'hcl')).toEqual([{ kind: 'plain', text: 'a-'.repeat(1000) }])
      expect(tokenizeLine('-'.repeat(2000), 'dockerfile')).toEqual([{ kind: 'plain', text: '-'.repeat(2000) }])
    }
    expect(performance.now() - start).toBeLessThan(150)
  })

  it('renders highlighted CodeView tokens with preserved lines in dark and light themes', () => {
    for (const theme of ['dark', 'light'] as const) {
      const markup = renderToStaticMarkup(
        createElement(DesignSystemProvider, {
          theme,
          children: createElement(CodeView, {
            code: 'pub fn main() -> bool {\n  true // ok\n}',
            label: 'src/main.rs',
            language: 'Rust',
            highlightLines: [2],
          }),
        }),
      )
      expect(markup).toContain(`data-theme="${theme}"`)
      expect(markup).toContain('data-token="keyword">pub</span>')
      expect(markup).toContain('data-token="literal">true</span>')
      expect(markup).toContain('data-token="comment">// ok</span>')
      expect(markup).toContain('data-highlight="true"')
      expect(markup.match(/class="mtc-code-line"/g)).toHaveLength(3)
    }
  })
})
