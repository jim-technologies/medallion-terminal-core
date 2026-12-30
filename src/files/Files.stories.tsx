import type { Meta, StoryObj } from '@storybook/react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { StoryFrame } from '../../.storybook/StoryFrame'
import { CodeView, FilePreview } from '.'
import { TYPESCRIPT, fakeFileFetch } from './fileStories.fixture'
import { LargePreviewsFixture, MediaPlaybackFixture } from './mediaStories.fixture'

const meta = {
  title: 'Toolkit/Files',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, context) => (
      <StoryFrame
        eyebrow="Toolkit · Files"
        title={context.name}
        description="Bounded, safe previews: text read at most 1 MB, CSV at most 1,000 × 100 into a windowed grid, images and PDFs only with a valid signature, HTML and SVG never rendered, Markdown sanitised."
      >
        <Story />
      </StoryFrame>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj

export const CsvTable: Story = {
  name: 'CSV preview',
  render: () => <FilePreview file={{ name: 'orders.csv', url: '/files/orders.csv' }} fetch={fakeFileFetch} height={360} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const grid = await canvas.findByRole('grid', { name: 'orders.csv' })
    await expect(grid).toHaveAttribute('aria-rowcount', '1001')
    await expect(canvas.getByText('Showing 1,000 of 1,200 rows and 5 of 5 columns.')).toBeVisible()
    await expect(within(grid).getByRole('columnheader', { name: 'customer' })).toBeVisible()
  },
}

export const MarkdownDocument: Story = {
  name: 'Markdown preview',
  render: () => <FilePreview file={{ name: 'review.md', url: '/files/review.md' }} fetch={fakeFileFetch} height={420} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('heading', { name: 'Quarterly operating review' })).toBeVisible()
    await expect(canvasElement.querySelector('.mtc-markdown script')).toBeNull()
    await expect(canvas.getByRole('link', { name: 'link' })).toHaveAttribute('href', 'https://example.com/report')
    await expect(canvas.getByRole('table')).toBeVisible()
  },
}

const downloaded = fn()

const signatureFileFetch: typeof globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (url.endsWith('/contract-scan.pdf')) {
    const bytes = new TextEncoder().encode('<html><h1>Source document</h1></html>')
    return new Response(bytes.slice(0, 16), {
      status: 206,
      headers: { 'content-type': 'application/pdf', 'content-range': 'bytes 0-15/80000000' },
    })
  }
  return fakeFileFetch(input, init)
}

export const SignatureChecks: Story = {
  name: 'Images and signature checks',
  render: () => (
    <div className="grid gap-4 md:grid-cols-2">
      <FilePreview file={{ name: 'chart.png', url: '/files/chart.png' }} fetch={fakeFileFetch} />
      <FilePreview file={{ name: 'renamed.png', url: '/files/renamed.png' }} fetch={fakeFileFetch} onDownload={() => downloaded('renamed.png')} />
      <FilePreview file={{ name: 'contract-scan.pdf', url: '/files/contract-scan.pdf', sizeBytes: 80_000_000 }} fetch={signatureFileFetch} onDownload={() => downloaded('contract-scan.pdf')} />
      <FilePreview file={{ name: 'installer.exe', url: '/files/installer.exe' }} fetch={fakeFileFetch} onDownload={() => downloaded('installer.exe')} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByRole('img', { name: 'chart.png' })).toHaveAttribute('src', expect.stringMatching(/^blob:/))
    await waitFor(() => expect(canvas.getAllByText('Preview blocked')).toHaveLength(2))
    await expect(canvas.getByText('Not a valid PNG.')).toBeVisible()
    await expect(canvas.getByText('Not a valid PDF.')).toBeVisible()
    await expect(canvas.getByText('No preview for this file type')).toBeVisible()
    await userEvent.click(canvas.getAllByRole('button', { name: 'Download' })[0]!)
    await expect(downloaded).toHaveBeenCalledWith('renamed.png')
  },
}

export const MediaPlayback: Story = {
  name: 'Media playback and host renewal',
  render: () => <MediaPlaybackFixture />,
}

export const LargePreviews: Story = {
  name: 'Large raster and PDF signature checks',
  render: () => <LargePreviewsFixture />,
}

export const SourceAndText: Story = {
  name: 'Code, JSON and bounded text',
  render: () => (
    <div className="grid gap-4">
      <FilePreview file={{ name: 'customers.tsx', url: '/files/customers.tsx' }} fetch={fakeFileFetch} height={200} />
      <FilePreview file={{ name: 'config.json', url: '/files/config.json' }} fetch={fakeFileFetch} height={180} />
      <FilePreview file={{ name: 'server.log', url: '/files/server.log' }} fetch={fakeFileFetch} height={160} limits={{ textBytes: 2_000 }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByLabelText('customers.tsx')).toBeVisible()
    await expect(canvas.getByText('TypeScript')).toBeVisible()
    // JSON is highlighted: the line reads the same, its key and number are
    // tokens.
    const line = await canvas.findByText((_, element) => element?.classList.contains('mtc-code-line') === true && element.textContent === '  "horizon_days": 90,')
    await expect(line).toBeVisible()
    await expect(line.querySelector('[data-token="key"]')).toHaveTextContent('"horizon_days"')
    await expect(line.querySelector('[data-token="number"]')).toHaveTextContent('90')
    // A reduced limit keeps the story small; the default is 1 MB.
    await expect(await canvas.findByText(/^Showing the first 2 kB of [\d.]+ kB\.$/)).toBeVisible()
  },
}

const SQL = `-- Renewals due this quarter
SELECT c.name, c.segment, SUM(o.amount) AS booked
FROM customers AS c
JOIN orders o ON o.customer_id = c."id"
WHERE o.status = 'open' AND o.amount > 1000.50 AND c.churned IS NOT NULL
GROUP BY c.name, c.segment
ORDER BY booked DESC
LIMIT 20;`

const YAML = `# Pipeline settings
name: nightly-ingest
schedule: "0 4 * * *"
retries: 3
enabled: true
owner: ~
targets:
  - warehouse: lake
    tables: [orders, customers]`

// Recognized code and config languages are tokenized synchronously line by line;
// unknown languages stay plain text.
export const CodeViewHighlighting: Story = {
  name: 'CodeView highlighting',
  render: () => (
    <div className="grid gap-4">
      <CodeView code={SQL} label="queries/renewals.sql" language="SQL" copyable={false} />
      <CodeView code={YAML} label="pipelines/nightly.yaml" language="YAML" copyable={false} />
      <CodeView
        code={'pub async fn check(limit: usize) -> bool {\n  // Bounded highlight\n  limit <= 2000\n}'}
        label="src/lib.rs"
        language="Rust"
        copyable={false}
      />
      <CodeView
        code={'@dataclass\ndef load_batch(limit: int = 250) -> bool:\n    return True # ready'}
        label="etl/loader.py"
        language="Python"
        copyable={false}
      />
      <CodeView
        code={'func Serve(port int) error {\n  const ok = true // ready\n  return nil\n}'}
        label="cmd/server.go"
        language="Go"
        copyable={false}
      />
      <CodeView
        code={'export const maxLines: number = 2000; // cap\nconst ok = true;'}
        label="src/policy.ts"
        language="TypeScript"
        copyable={false}
      />
      <CodeView
        code={'load("//tools:defs.bzl", "pkg_test")\npkg_test(name = "smoke", size = "small") # bzl'}
        label="BUILD.bazel"
        language="Starlark"
        copyable={false}
      />
      <CodeView
        code={'[server]\nport = 8080 # HTTP port\ntls = true'}
        label="config/app.toml"
        language="TOML"
        copyable={false}
      />
      <CodeView
        code={'#!/usr/bin/env bash\nexport PORT=8080\necho "listening" # ok'}
        label="scripts/start.sh"
        language="Shell"
        copyable={false}
      />
      <CodeView
        code={'FROM gcr.io/distroless/base-debian13:nonroot\nUSER 65532:65532'}
        label="Dockerfile"
        language="Dockerfile"
        copyable={false}
      />
      <CodeView
        code={'.badge { color: #38bdf8; border-width: 1px !important; }'}
        label="styles/theme.css"
        language="CSS"
        copyable={false}
      />
      <CodeView
        code={'<meta charset="utf-8" /> <!-- &amp; -->'}
        label="public/index.html"
        language="HTML"
        copyable={false}
      />
      <CodeView
        code={'resource "aws_s3_bucket" "lake" {\n  force_destroy = false # safe\n}'}
        label="infra/main.tf"
        language="Terraform"
        copyable={false}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const sql = canvas.getByLabelText('queries/renewals.sql')
    await expect(sql.querySelector('[data-token="comment"]')).toHaveTextContent('-- Renewals due this quarter')
    await expect([...sql.querySelectorAll('[data-token="keyword"]')].map(token => token.textContent)).toContain('SELECT')
    await expect(sql.querySelector('[data-token="string"]')).toHaveTextContent("'open'")
    const yaml = canvas.getByLabelText('pipelines/nightly.yaml')
    await expect([...yaml.querySelectorAll('[data-token="key"]')].map(token => token.textContent)).toEqual(['name', 'schedule', 'retries', 'enabled', 'owner', 'targets', 'warehouse', 'tables'])
    await expect(yaml.querySelector('[data-token="number"]')).toHaveTextContent('3')
  },
}

export const CodeViewControls: Story = {
  name: 'CodeView',
  render: () => (
    <CodeView
      code={TYPESCRIPT}
      label="src/Customers.tsx"
      language="TypeScript"
      highlightLines={[11, 12]}
      height={320}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const code = canvas.getByLabelText('src/Customers.tsx')
    await expect(canvas.getByText('18 lines')).toBeVisible()
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Wrap lines' }))
    await expect(code).toHaveAttribute('data-wrap', 'true')
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Wrap lines' }))
    await waitFor(() => expect(code).not.toHaveAttribute('data-wrap'))
  },
}

const fallbackRequested: string[] = []
const fallbackDownloaded = fn()

const trackedFallbackFetch: typeof globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const parsed = new URL(url, 'http://files.local')
  fallbackRequested.push(`${parsed.pathname}${parsed.search}`)
  return fakeFileFetch(input, init)
}

export const DotfilesAndTextFallback: Story = {
  name: 'Dotfiles and UTF-8 text fallback',
  render: () => {
    fallbackRequested.length = 0
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <FilePreview file={{ name: '.bazelignore', url: '/files/.bazelignore' }} fetch={trackedFallbackFetch} height={140} />
        <FilePreview file={{ name: 'BUILD.bazel', url: '/files/BUILD.bazel' }} fetch={trackedFallbackFetch} height={140} />
        <FilePreview file={{ name: '.customrc', url: '/files/.customrc' }} fetch={trackedFallbackFetch} allowTextFallback height={140} />
        <FilePreview file={{ name: '.customrc', url: '/files/.customrc?conservative=1' }} fetch={trackedFallbackFetch} height={140} />
        <FilePreview file={{ name: 'html.unknown', url: '/files/html.unknown' }} fetch={trackedFallbackFetch} allowTextFallback height={140} />
        <FilePreview file={{ name: '.gitkeep', url: '/files/.gitkeep' }} fetch={trackedFallbackFetch} allowTextFallback height={140} />
        <FilePreview file={{ name: 'payload.dat', url: '/files/payload.dat' }} fetch={trackedFallbackFetch} allowTextFallback onDownload={() => fallbackDownloaded('payload.dat')} height={140} />
        <FilePreview file={{ name: 'archive.zip', url: '/files/archive.zip' }} fetch={trackedFallbackFetch} allowTextFallback height={140} />
        <FilePreview file={{ name: 'dataset.parquet', url: '/files/dataset.parquet' }} fetch={trackedFallbackFetch} allowTextFallback height={140} />
        <FilePreview file={{ name: 'descriptor.binpb', url: '/files/descriptor.binpb' }} fetch={trackedFallbackFetch} allowTextFallback height={140} />
      </div>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByLabelText('.bazelignore')).toHaveTextContent('node_modules')
    await expect(await canvas.findByLabelText('BUILD.bazel')).toHaveTextContent('js_library(name = "toolkit")')
    await expect(canvas.getByText('Starlark')).toBeVisible()
    await expect(await canvas.findByLabelText('.customrc')).toHaveTextContent('café UTF-8 dotfile')
    await expect(await canvas.findByLabelText('html.unknown')).toHaveTextContent('<script>window.__previewExecuted = true</script>')
    await expect(canvasElement.querySelector('script')).toBeNull()
    await expect(await canvas.findByLabelText('.gitkeep')).toBeVisible()
    await waitFor(() => expect(canvas.getAllByText('No preview for this file type')).toHaveLength(5))
    await userEvent.click(canvas.getByRole('button', { name: 'Download' }))
    await expect(fallbackDownloaded).toHaveBeenCalledWith('payload.dat')
    expect(fallbackRequested).not.toContain('/files/.customrc?conservative=1')
    expect(fallbackRequested).not.toContain('/files/archive.zip')
    expect(fallbackRequested).not.toContain('/files/dataset.parquet')
    expect(fallbackRequested).not.toContain('/files/descriptor.binpb')
  },
}
