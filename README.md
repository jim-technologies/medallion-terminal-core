# Medallion Terminal Core

Proto-driven operating-intelligence and business-workspace SDK. Implement one
ConnectRPC service and get composable analytics, typed record workflows,
ontology/catalog navigation, governed actions, and data/code exploration that
can be embedded in any host app.

## Quick Start

```bash
flox activate
pnpm install
pnpm backend &        # reference TerminalService on :3001
pnpm dev              # vite on :5173
```

Open `http://localhost:5173/?template=/examples/reference-backend.json&backend=http://localhost:3001`.

You'll see live BTC spot, candles, an order book, an options chain (paired-grid), an order ticket that streams lifecycle updates via WatchAction, and news.

For the owner-focused business workspace, open
`http://localhost:5173/?template=/examples/business-operations.json`.

For the data-platform foundation demo, open
`http://localhost:5173/?template=/examples/platform-foundation.json&backend=http://localhost:3001`.

For the typed record workspace, open
`http://localhost:5173/?template=/examples/work-management.json&backend=http://localhost:3001`.

## Installing

Distribution is Git-only; nothing is published to a package registry, and
`package.json` is `private` so a stray `pnpm publish` refuses. Pin the
commit of a `vX.Y.Z` tag, never a branch tip, so an upgrade is a deliberate
edit:

```bash
pnpm add github:jim-technologies/medallion-terminal-core#<sha of a vX.Y.Z tag>
```

`dist/` and `src/gen` are committed and staleness-gated (`pnpm check:dist`,
`pnpm lint`), so installing from Git runs no build step. `make release`
prints the sha to pin. React 19 is a required peer; Recharts,
lightweight-charts, and MapLibre GL are optional renderer peers that only
the widgets using them need.

## Building applications with Terminal Core

Terminal Core is also Medallion's shared React UI and workbench toolkit. Host
applications and trusted custom surfaces can compose the same controls and
data-dense layout patterns without rendering a `Dashboard`:

```tsx
import {
  AppSurface,
  Button,
  DesignSystemProvider,
  Inspector,
  PropertyList,
  Sidebar,
  SplitPane,
  Toolbar,
  Tree,
} from 'medallion-terminal-core/toolkit'
import 'medallion-terminal-core/styles'

export function ObjectWorkbench() {
  return (
    <DesignSystemProvider theme="dark" density="compact">
      <AppSurface>
        <Toolbar label="Object actions">
          <Button intent="primary" variant="solid">New object</Button>
        </Toolbar>
        <SplitPane
          primary={<Sidebar label="Explorer">...</Sidebar>}
          secondary={(
            <Inspector label="Selection" title="Selected object">
              <PropertyList properties={{ owner: 'Jun', status: 'Active' }} />
            </Inspector>
          )}
        />
      </AppSurface>
    </DesignSystemProvider>
  )
}
```

The package includes scoped foundations, accessible application controls, and
generic workbench primitives. It does not provide application installation,
authentication, tenant policy, storage, indexing, ontology semantics, routing,
or sandboxing. Those remain host responsibilities. See [docs/TOOLKIT.md](docs/TOOLKIT.md)
for the component catalog, token contract, accessibility behavior,
composition guidance, and migration notes.

Storybook also includes a generic database explorer composition with a
connection/schema/table tree, sortable and filterable row preview, structure
and index metadata, editable query presentation, bounded paging, and row
inspection, plus a focused **View table** sample with user-controlled columns.
They consume host-provided metadata and rows; credentials, authorization, SQL
execution, cancellation, and cursor paging remain backend or trusted-host
responsibilities.

Use the narrowest public entry for each surface:

| Entry | Use it for |
|---|---|
| `medallion-terminal-core/toolkit` | Controls and workbench composition without Dashboard |
| `medallion-terminal-core/dashboard` | Dashboard, widget registry, templates, and host intents |
| `medallion-terminal-core/asset-open` | Asset resolver, renderer, and application-frame contracts |
| `medallion-terminal-core/app` | Product UIs: `ProductShell` with its session, router, telemetry and embed ports, the typed history router, `OperationsTray`, and the product transport (`createProductFetch`, `ensureOk`, `SourceError`) |
| `medallion-terminal-core` | Backward-compatible combined SDK |

Built-in widgets and host-registered `React.lazy` applications retain dynamic
import boundaries. Package checks enforce entry-size budgets and prevent
chart, map, or media runtimes from leaking into consumers that only import the
toolkit or asset-open bridge. Recharts, lightweight-charts, and MapLibre are
optional renderer peers: focused toolkit/asset-open consumers do not install
them; Dashboard hosts install the engines required by their enabled built-ins.

Dashboard hosts can receive generic object and command intents without moving
authorization into this package:

```tsx
<Dashboard
  template={template}
  onIntent={intent => hostIntentBus.publish(intent)}
/>
```

Custom widgets can remain process-global through `registerWidget()`, or be
isolated per host:

```tsx
const registry = createWidgetRegistry()
registry.register('custom_summary', CustomSummary)

<Dashboard template={template} registry={registry} />
```

## How It Works

1. Backend implements `TerminalService` (proto in `proto/medallion/terminal/v1/`):
   - `Get` / `Stream` — return one of the canonical [payload shapes](proto/medallion/terminal/v1/shapes.proto)
   - `ListSources` — declare the catalog of sources you can serve
   - `SubmitAction` / `WatchAction` — write side: orders, votes, swaps, with idempotency and lifecycle streaming
   - `Generate` — AI-generated dashboards (optional)
2. Dashboard reads a JSON template that wires widgets to those sources via `source_id`.
3. The framework renders.

`examples/backend/server.mjs` is a single-file Node reference implementation — fork it.

## Platform foundation

The framework includes domain-neutral primitives for building
ontology/catalog/data/code surfaces:

| Capability | Widget | Canonical payload |
|---|---|---|
| Governed asset discovery | `asset_catalog` | `AssetCatalogPayload` |
| Semantic object detail, links, and actions | `object_view` | `ObjectPayload` |
| Lineage and dependencies | `dag` | `GraphPayload` |
| Operational geography and territories | `geo_map` | `GeoPayload` / GeoJSON |
| Photo and video timelines / collections | `media_gallery` | `MediaPayload` |
| Channels, direct messages, and AI transcripts | `conversation` | `ConversationPayload` |
| Branch/ref-aware source browsing | `code_browser` | `RepositoryPayload` |
| Typed business records and saved views | `record_grid`, `record_board`, `record_calendar`, `record_form` | `RecordSetPayload` |
| Schema-driven governed writes | `action_form` | `SubmitAction` / `WatchAction` |
| Object-store and dataset browsing | `file_browser`, `table`, charts | `TablePayload` and existing analytical shapes |

Selections flow through `ctx`, so one asset click can retarget object detail,
lineage, repository, record, and analytical widgets together. The reference
backend implements the canonical platform and record payloads; the bundled
examples wire them into complete workspaces.

Storybook's `Clones/Spotify/Backstage` suite demonstrates how those neutral
parts compose into an internal developer portal: software catalog, entity and
plugin pages, CI/CD, API relationships, Kubernetes status, dependency
topology, self-service templates, and TechDocs. It is an example-only
presentation shell; the host still owns catalog ingestion, permissions,
indexed search, template execution, infrastructure discovery, and docs
publication.

See [docs/PLATFORM.md](docs/PLATFORM.md) for the production service boundaries,
authorization invariants, and the remaining backend responsibilities for a
complete ontology-driven stack. See [docs/RECORDS.md](docs/RECORDS.md) for the generic
record model, saved views, linked values, revision-safe mutations, and
extension rules. See [docs/DESIGN.md](docs/DESIGN.md) for the product hierarchy,
visual language, theme tokens, and UI definition of done.

## Wiring data

```jsonc
{
  "widgets": [
    // Preferred: typed via TerminalService catalog
    { "component": "candlestick", "span": 8,
      "source": { "source_id": "btc_candles",
                  "params": { "symbol": "${ctx.symbol}", "limit": "60" },
                  "stream": true } },

    // Escape hatch: arbitrary URL
    { "component": "timeseries", "span": 4,
      "source": { "url": "https://api.example.com/prices.json",
                  "refreshIntervalMs": 5000 } },

    // Inline (demos, AI-generated dashboards)
    { "component": "metric",
      "source": { "inline": { "value": 67842, "delta": 0.0036, "unit": "USD" } } }
  ]
}
```

Failed sources render as typed states, not raw status lines. `useDataSource`
returns `sourceError` (a `SourceError`: kind, HTTP status, Connect code, the
server's reason, request id and `Retry-After`) beside the older `error`
string, which is deprecated and goes in 0.7.0. A Connect error body such as
`{"code":"permission_denied","message":"payroll:read scope required"}` shows as
"You don't have access" with the reason and request id under Details, inside
the widget; the rest of the dashboard keeps working. Expose `Request-Id`
(and W3C `traceparent`, plus legacy `X-Request-Id` for backward compatibility)
through CORS (`Access-Control-Expose-Headers`) so browsers can read it.

## Untrusted Template Policy

`source_id` is the preferred integration path because the host backend
owns the catalog and authorization. URL mode, widget URL options, and
iframe/image embeds are intentionally available for trusted
operator-authored dashboards, but customer-provided templates should be
validated before rendering.

`Dashboard` treats templates as untrusted by default. It runs
`validateTemplateTrust(template, policy)` before mounting widgets and
blocks rendering when the policy reports errors. The validator does not
make authorization decisions; it gives the host a deterministic
pre-render check for URL origins, request headers, iframe sandbox tokens,
and polling limits.

```ts
import {
  Dashboard,
  validateTemplateTrust,
  DEFAULT_UNTRUSTED_TEMPLATE_POLICY,
  type TemplateTrustPolicy,
} from 'medallion-terminal-core'

const policy: TemplateTrustPolicy = {
  ...DEFAULT_UNTRUSTED_TEMPLATE_POLICY,
  allowedUrlOrigins: ['https://api.example.com'],
  allowedIframeOrigins: ['https://dashboards.example.com'],
  allowedHeaders: ['accept', 'content-type'],
  minRefreshIntervalMs: 5000,
  iframeSandbox: {
    disallowedTokens: [
      'allow-downloads',
      'allow-popups-to-escape-sandbox',
      'allow-top-navigation',
      'allow-top-navigation-by-user-activation',
    ],
    allowScriptsWithSameOrigin: false,
  },
}

render(
  <Dashboard
    template={template}
    backendUrl={api}
    templateTrustPolicy={policy}
  />,
)
```

The default untrusted policy rejects absolute URL origins unless the host
allow-lists them, rejects sensitive headers such as `Authorization` and
`Cookie`, disallows iframe sandbox escape tokens, and rejects polling
intervals below 1s. The iframe widget's default `sandbox` is the strict
empty sandbox. Trusted/operator-authored dashboards that intentionally
use arbitrary URL mode or looser iframe permissions must opt in:

```tsx
<Dashboard template={template} backendUrl={api} templateTrust="trusted" />
```

Host apps should only set `templateTrust="trusted"` for dashboards that come
from a curated/operator-owned source. User imports, customer-authored
templates, shared JSON, and AI-generated templates should stay in untrusted
mode with an explicit `templateTrustPolicy`; this SDK cannot infer ownership
or authorization from template content.

Hosts can make the untrusted policy stricter by disabling relative URLs
or by requiring all widgets to use `source_id` or `inline`.

## Widget shapes

| Component | Payload shape | Notes |
|-----------|---------------|-------|
| `timeseries` | `{ points }` or `{ series: [{ name, points }] }` | Single or multi-line |
| `candlestick` | `{ bars: [{ timestamp, open, high, low, close, volume? }], annotations? }` | OHLCV chart |
| `table` | `[{ key: val }]` or `{ columns, rows }` | Sort/page/export |
| `metric` | `{ value, delta?, unit?, trend? }` | Headline number |
| `gauge` | `{ value, min?, max?, bands? }` | Bounded scalar |
| `heatmap` | `{ rows, columns, cells }` | 2D color matrix |
| `events` | `{ events: [{ timestamp, label, status }] }` | Streamable timeline |
| `distribution` | `{ slices: [{ label, value }] }` | Pie/donut |
| `text` | `{ items: [{ title, body, ... }] }` | News, summaries; `body` is sanitised Markdown (`options.markdown: false` for raw text) |
| `conversation` | `{ id, participants?, messages: [{ id, timestamp?, sender_id?, kind?, body?, reply_to_id?, attachments?, reactions?, thread_reply_count?, status?, context? }] }` | Channel, direct-message, support, and human/AI transcripts with `channel`, `direct`, and `assistant` modes |
| `orderbook` | `{ bids, asks, mid?, spread? }` | Depth ladder |
| `depth_chart` | `{ bids, asks, mid?, spread? }` | Cumulative bid/ask liquidity; shares `OrderBookPayload` with the ladder |
| `paired_grid` | `{ subject, dimension?, measures, rows: [{ key, left, right }] }` | Options chains, sportsbook ladders, A/B percentile grids |
| `asset_catalog` | `{ items: [{ id, name, kind, owner?, status?, metadata?, context? }], total? }` | Governed asset search and cross-widget selection |
| `object_view` | `{ object_type, object_id, title, properties, links?, actions? }` | Ontology/object detail with optional policy-gated actions |
| `dag` | `{ nodes: [{ id, label, kind?, status?, context? }], edges: [{ from, to, label? }] }` | Lineage, dependencies, and workflow graphs |
| `code_browser` | `{ repository, ref, path, refs?, entries, file? }` | Repository/ref tree and source viewer |
| `record_grid` | `RecordSetPayload` | Typed rows, search, saved grid/list views, sorting, paging, selection, inline edits |
| `record_board` | `RecordSetPayload` | Saved grouped views, cards, selection, accessible lane moves and drag/drop |
| `record_calendar` | `RecordSetPayload` | Saved date views over any date/datetime field |
| `record_form` | `RecordSetPayload` | Context-driven create/edit/detail form with required-field and capability checks |
| `geo_map` | `GeoPayload`, GeoJSON, or rows with `lat`/`lon` | MapLibre point/line/polygon overlays, auto-fit, semantic status, and selection |
| `media_gallery` | `{ items: [{ id, title, kind, url, thumbnail_url?, captured_at?, duration_seconds?, collection_ids?, context? }], collections?, total? }` | Photo/video timeline, search, type/favorite/collection filters, metadata, context selection, and native keyboard-driven viewer |
| `json` | Any JSON value, as `DataResponse.json` (`google.protobuf.Value`, shape `SHAPE_JSON`) or inline | Raw inspection; rendered verbatim, never interpreted |
| `embed` | `{ url, label?, sandbox? }` | Image / iframe |
| `trade` | (form) | Calls `SubmitAction`, watches via `WatchAction` |
| `action_form` | `options.fields` or `{ fields }` | Generic typed form for approvals, admin operations, and advanced order attributes |
| `prompt` | (form) | Calls `Generate` |
| `action_log` | (none) | Live order blotter — listens to `emit({type:'action'})` |
| `alert_log` | (none) | Live alert feed — listens to `emit({type:'alert'})` |
| `tape` | `{events: [{timestamp, price?, size?, side?, label?}]}` or one event | Time-and-sales / high-frequency append-only stream |
| `file_browser` | `{entries: [{id?, kind?, name?, path?, is_container?, size_bytes?, content_type?, modified_at?, capabilities?, symlink_target_id?}]}` | Object-store front: breadcrumb navigation, drag-drop upload, double-click/keyboard activation, inline media/document preview, pagination, icons/gallery views, and workspace-scoped “Open with…”. Stable `id` is preferred when present; path-derived identity remains compatible. |

### Cursor pagination

`asset_catalog`, `media_gallery`, `conversation`, and `record_grid` share one
opaque-cursor convention. Bind `source.params.page_token` to a context key and
return `next_page_token` only when another page exists:

```jsonc
{
  "id": "assets",
  "component": "asset_catalog",
  "source": {
    "source_id": "platform_assets",
    "params": {
      "page_token": "${ctx.assets_page_token}",
      "page_size": "25"
    }
  },
  "options": { "page_token_key": "assets_page_token" }
}
```

The pager keeps only previously visited cursors in local UI state; it never
decodes a token or invents an offset. Backends should scope and sign cursors to
the source, tenant, sort, and filter set, cap `page_size`, and reject malformed
or cross-scope tokens. When a server-side filter changes, clear the associated
context token to `""`. Record grids do not apply a second client-side slice
when a continuation token is present, and conversation paging preserves each
older-history window in chronological order.

`media_gallery` is the presentation projection for photo/video products;
`file_browser` remains the storage projection. The gallery groups authorized
items by capture day or month, understands albums/collections and favorites,
lazy-loads thumbnails, opens images or native `<video>` playback, and writes
the selected `media_id` / `media_kind` (plus each item's `context`) into
dashboard context. Use `file_browser` for folder navigation and uploads, and
`action_form` for host-authorized sharing, editing, movement, deletion, and
retention workflows. Video endpoints should support HTTP `Range` and MP4
`faststart`; large originals should provide `thumbnail_url` so gallery scroll
does not download full media. Inline media URLs in untrusted templates are
checked against the template trust policy.

`conversation` is the shared transcript projection behind Slack-style
channels, WhatsApp-style direct messaging, customer-support threads, and
ChatGPT-style assistant sessions. The payload keeps product behavior generic:
participants carry identity and presence; messages can reference a parent,
attachments, reactions, delivery state, and safe context. `kind` is a
free-form backend value with renderer hints for `message`, `assistant`,
`system`, `tool`, and `event`. `options.mode` changes the presentation without
forking the protocol, while `message_context` can rename the default
`conversation_id`, `message_id`, and `sender_id` context keys. The complete
`communications-hub.json` example displays all three modes together.

The file_browser previews browser-native video and audio through a native
`<video>` / `<audio>` element pointed at `options.media_url_template` (default
`/media?namespace={namespace}&path={path}` — both placeholders URL-encoded).
For scrub to work on long files the backend **must** support HTTP `Range:` and
reply `206 Partial Content`. MP4s should be encoded with `-movflags +faststart`
so the player can read metadata before downloading the whole file. HEIC and
MKV remain discoverable semantic/media kinds, but require a registered
application or a backend-provided browser-compatible rendition; Terminal Core
does not ship a transcoder into every consumer.

Backends may still supply entries with just
`{kind, name, size_bytes?, content_type?, modified_at?}`—no opaque ID is
required. The widget computes a full path as
`currentPath + '/' + entry.name` for URLs, queue navigation, and downloads.
When available, `id` (or the legacy `object_id` alias) is preferred for React
identity and generic host intents. An authoritative `path` remains the
filesystem fallback.

### Workspace-scoped asset applications

`file_browser` and `media_gallery` can resolve an asset intent through trusted
host code before falling back to their native viewers. This is the extension
point for workspace-specific “Open with…” behavior without putting application
names, executable code, or tenant policy in template JSON:

```tsx
import { lazy } from 'react'
import { Dashboard } from 'medallion-terminal-core/dashboard'
import type { ResolveAssetIntent } from 'medallion-terminal-core/asset-open'

const WorkspaceVideoPlayer = lazy(() => import('./WorkspaceVideoPlayer'))

const resolveAssetIntent: ResolveAssetIntent = request =>
  api.resolveAssetIntent(request) // authenticated workspace/user comes from the host session

<Dashboard
  template={template}
  backendUrl={apiUrl}
  resolveAssetIntent={resolveAssetIntent}
  assetRenderers={{ workspace_video: WorkspaceVideoPlayer }}
  saveAssetOpenPreference={change => api.saveAssetOpenPreference(change)}
/>
```

Double-click uses the resolver's `preferredApplicationId`, or the existing
native preview when no preference exists. **Open with…** displays eligible
applications plus native/download fallbacks. Applications declare optional
MIME patterns (`video/mp4`, `video/*`, `*/*`), semantic object kinds
(`movie`, `database`, `ontology.object`), and intents (`view`, `play`, `edit`,
`inspect`); the frontend checks them again before display. When both
`accepts` and `acceptsKinds` are present, both must match. Asset `kind`,
`capabilities`, and unresolved `symlinkTargetId` are first-class resolver
fields; capabilities remain presentation hints, never authorization.

The resolver must be server-authoritative: derive workspace and user identity
from the authenticated session, return only installed and permitted
applications, and mint short-lived asset grants. Resolver data can only name a
renderer already present in that Dashboard's `assetRenderers` map, so it cannot
load arbitrary JavaScript. Renderer registration is Dashboard-scoped rather
than global; trusted renderers may use `React.lazy` for code splitting. Launch
context is transient—it is never written into templates or snapshots. A trusted
renderer may internally open a vetted dashboard template, but that template
remains presentation data and should still use the normal untrusted-template
policy.

The default application frame is a fullscreen dialog. A host application can
pass `assetApplicationFrame` to place the resolved renderer in its own route,
workspace pane, drawer, or portal. The frame receives the trusted renderer,
request, close action, and “Open with…” action; templates and resolver JSON
still cannot register UI code.

### File-browser pagination

For large folders, FileBrowser pages the listing through ctx — no client-side virtualisation, no all-at-once fetch. Wire `page` and `page_size` as source params (driven from ctx), and return only that page as ordinary `TablePayload.rows`:

```jsonc
{
  "component": "file_browser",
  "source": { "source_id": "files",
              "params": { "namespace": "${ctx.namespace}", "path": "${ctx.path}",
                          "page": "${ctx.page}", "page_size": "${ctx.page_size}" } },
  "options": {
    "bucket_ctx": "namespace",     // ctx key holding the top-level bucket
    "bucket_param": "namespace",   // backend parameter name
    "path_ctx": "path",
    "page_ctx": "page",            // default "page"; ctx value is decimal
    "page_size_ctx": "page_size",  // default "page_size"
    "view_mode_ctx": "view_mode"   // "icons" (default) | "gallery"
  }
}
```

The widget shows a Prev/Next pager without claiming a total page count — Next is enabled while the current page came back full (entries.length === page_size), implying there may be more; a partial page disables Next. Backends that want richer pagination (jump-to-page, total count) can compose their own pager widget above the file_browser. The default keeps the widget protocol-agnostic.

### Gallery vs. icons

A toolbar toggle switches between **Icons** (default — filename + emoji icon, zero image bytes fetched) and **Gallery** (grid of thumbnails via lazy `<img loading="lazy">`). Use Icons for thousand-file folders where you'd otherwise hammer the backend with hundreds of `/media` requests; Gallery for browsing photos. Image bytes only fetch when the cell scrolls into view; backend `Cache-Control: public, max-age=…, immutable` on `/media` for image content types is recommended.

### Keyboard nav in the preview overlay

| Key | Action |
|-----|--------|
| `→` | Next item (images + audio + video) |
| `←` | Previous item |
| `Space` | Play/pause (audio + video; no-op for images/PDFs) |
| `Esc` | Close overlay |

Toolbar prev/next + the keyboard arrows walk the same navigable queue. Audio/video also auto-advance on `ended` — separate queue (excludes images) so a music playlist ends gracefully instead of jumping to a photo.

Layout primitives: `section`, `slider`, `select`, `multi_select`, `clock`, plus chart variants (`bar_chart`, `area_chart`, `scatter`, `histogram`, `boxplot`, `radar`, `treemap`, `sparkline`, `dag`, `geo_map`, `depth_chart`, `volume_profile`).

`geo_map` uses MapLibre GL JS 6 and one provider-neutral `basemap`
contract. With no basemap configuration it renders the network-free
`analytical` coordinate grid, which is suitable for private overlays.
Curated public presets are opt-in:

| Preset | Provider | Character |
|--------|----------|-----------|
| `openfreemap-dark` | [OpenFreeMap](https://openfreemap.org/) | Professional dark |
| `openfreemap-liberty` | OpenFreeMap | Balanced general-purpose |
| `openfreemap-positron` | OpenFreeMap | Quiet light |
| `versatiles-eclipse` | [VersaTiles](https://versatiles.org/) | Professional dark |
| `versatiles-graybeard` | VersaTiles | Neutral grayscale |

```jsonc
// Swap a public preset with one template value.
{ "options": { "basemap": "openfreemap-dark" } }

// Any hosted or self-hosted MapLibre style.
{ "options": {
    "basemap": {
      "kind": "style",
      "url": "https://maps.example.com/styles/operator.json"
    }
} }

// Any XYZ/TMS raster provider; normalized to a MapLibre style internally.
{ "options": {
    "basemap": {
      "kind": "raster",
      "tiles": ["https://maps.example.com/{z}/{x}/{y}.png"],
      "attribution": "Map data © provider",
      "tile_size": 256,
      "max_zoom": 19
    }
} }
```

OpenFreeMap and VersaTiles currently provide free, no-key public services and
self-hosting paths. Their public instances are external, best-effort
dependencies rather than an SDK availability guarantee; production hosts can
swap to their own style/tile endpoints without changing `geo_map`. The legacy
`options.style_url` shorthand remains supported, but new templates should use
`basemap`.

Untrusted templates must explicitly opt into network presets:

```ts
const policy: TemplateTrustPolicy = {
  ...DEFAULT_UNTRUSTED_TEMPLATE_POLICY,
  allowedBasemapPresets: ['openfreemap-dark', 'versatiles-eclipse'],
  allowedUrlOrigins: ['https://maps.example.com'], // custom style/raster
}
```

Allowing a custom style endpoint also trusts the tile, sprite, and glyph URLs
declared by that style document; keep those styles host-controlled for
customer-authored or AI-generated templates.

Every form passes through the exported `normalizeBasemap()` function and
becomes a MapLibre style input; provider-specific branches never enter the
widget. `BASEMAP_PRESETS` exposes labels, providers, endpoints, and
self-hosting documentation for host-side pickers. The canonical `GeoPayload`
carries GeoJSON geometry in each feature, while inline and URL sources may
provide a raw GeoJSON `FeatureCollection`.

`action_form` keeps product-specific writes out of the core. Templates declare
typed fields (`text`, `long_text`, `number`, `boolean`, `select`,
`multi_select`, `date`, `datetime`, `email`, `url`, and related display
types), optional context prefill, static params, confirmation, and semantic
tone. Submission still uses the same idempotent `SubmitAction`/`WatchAction`
lifecycle as `trade`; `options.url` is the non-Connect escape hatch.

## Live data

```jsonc
"source": { "source_id": "ticks", "stream": true }                        // Connect server-streaming
"source": { "url": "https://api/sse", "stream": true }                    // SSE
"source": { "source_id": "ticks", "stream": true, "throttleMs": 100 }     // Trailing-edge throttle
"source": { "source_id": "snapshots", "refreshIntervalMs": 5000 }         // Polling
"source": { "source_id": "ticks", "stream": true, "staleAfterMs": 10000 } // Stale-warn after 10s silence
```

When a streaming source disconnects, the widget header shows an amber `retry Ns` countdown. When data hasn't updated within `staleAfterMs`, the timestamp turns amber and the badge reads `stale · Xs ago` — data is still displayed; silent freeze is worse than visible staleness.

## Static snapshots (sharing)

A live dashboard is dynamic by default. To **share** one as a frozen artifact — so AI-generated analysis and metrics aren't recomputed or regenerated for the recipient — the toolbar **Share** button captures *exactly what's on screen* and bakes each widget's current data into `source.inline`, dropping every live source. The result is a self-contained `Template` that renders offline with the same widgets, layout, and interactivity (fullscreen, hover-sync, export) — only the feed is gone. Capture is on-screen, **never a re-fetch**, so the recipient sees the precise frame you approved.

```tsx
// App-driven: store the frozen template and create a share link.
<Dashboard template={live} backendUrl={api}
  onShare={async (snapshot) => {
    const url = await saveSnapshot(snapshot)      // your storage layer
    showShareLink(url)                            // e.g. embed.html?template=<url>
  }}
/>
```

With no `onShare`, Share downloads the snapshot JSON. A frozen template carries `frozenAt`; the viewer shows a `Snapshot · <date>` badge and suppresses the live controls. Detect one with `isStaticTemplate(template)`; build one headlessly with `buildSnapshot(...)`. Binary media (image/video/PDF) stays referenced by URL, not inlined — snapshots stay small and a 2-hour video still seeks by Range.

## Actions

`SubmitAction` is the generic write surface. `WatchAction` streams lifecycle
updates back. Both carry a `client_request_id` for idempotency—the trade and
record widgets generate one per submission; backends MUST treat repeats as
the same action.

Statuses: `OK`, `REJECTED`, `FAILED`, `CANCELLED` (terminal); `ACCEPTED`, `PENDING` (non-terminal — watch for the eventual outcome).

Record create/update/delete uses the same transport, with a revision token on
updates and deletes for optimistic concurrency. Formula, lookup, rollup, and
timestamp fields stay backend-computed. See [docs/RECORDS.md](docs/RECORDS.md) for the
exact parameters and production invariants.

## Alerts

Any widget can declare a client-side alert that fires a toast when a predicate over the widget's data transitions false → true:

```jsonc
{ "component": "metric",
  "source": { "source_id": "btc_spot", "stream": true },
  "alert": { "when": "value > 70000 && volume > 1e8",
             "message": "${ctx.symbol} crossed 70k on heavy volume",
             "severity": "warn" } }
```

Predicate format: `<term> [&& <term> | || <term> ...]` where each term is `<path> <op> <literal>` (`op` ∈ `> >= < <= == !=`). `&&` binds tighter than `||`; no parens. `path` walks the widget's `data`. Edge-triggered: fires once on transition, clears when the predicate returns false. No backend rule engine required.

A toolbar **Sound** toggle plays a short WebAudio beep on `warn`/`error`
severities. It is off by default and persists in localStorage.

## Cross-widget selection

Clicking a row / cell / price level on certain widgets sets a `ctx` key, which retargets every other widget bound to it:

```jsonc
// Click a watchlist row → set ctx.symbol → all other widgets re-fetch.
{ "component": "table",
  "source": { "source_id": "watchlist" },
  "options": { "row_context": { "key": "symbol", "field": "Asset" } } }

// Click an option strike → set ctx.strike.
{ "component": "paired_grid", "options": { "row_context": { "key": "strike" } } }

// Click a price level → set ctx.price (e.g. to prefill the Trade widget).
// `side_key` also writes ctx.side ("buy" on bid click, "sell" on ask click)
// for a one-click book-to-ticket flow.
{ "component": "orderbook",
  "options": { "price_context": { "key": "price", "side_key": "side" } } }

// The cumulative projection accepts the same OrderBookPayload and context.
{ "component": "depth_chart",
  "options": { "price_context": { "key": "price", "side_key": "side" },
               "cumulative": "notional", "quote_unit": "USD" } }

// Heatmap cells map to one or both axes.
{ "component": "heatmap",
  "options": { "row_context": { "key": "asset" }, "col_context": { "key": "hour" } } }

// Every record projection writes ctx.record_id. A sibling record_form follows.
{ "component": "record_grid",
  "source": { "source_id": "business_records" },
  "options": { "record_id_key": "record_id" } }

// Map feature context retargets object/detail widgets.
{ "component": "geo_map",
  "source": { "source_id": "operational_sites" },
  "options": { "feature_context": { "key": "object_id" } } }

// Photo/video selection retargets details, actions, or analysis.
{ "component": "media_gallery",
  "source": { "source_id": "authorized_media" },
  "options": { "group_by": "day",
               "media_context": { "key": "media_id", "kind_key": "media_kind" } } }

// Conversation and message selection can retarget details, actions, or search.
{ "component": "conversation",
  "source": { "source_id": "authorized_conversation" },
  "options": { "mode": "channel",
               "message_context": {
                 "conversation_key": "conversation_id",
                 "message_key": "message_id",
                 "sender_key": "participant_id"
               } } }
```

## Keyboard

| Key | Action |
|-----|--------|
| `⌘K` / `Ctrl-K` | Command palette (set ctx, save/load views) |
| `j` / `↓` | Focus next widget |
| `k` / `↑` | Focus previous widget |
| `f` | Fullscreen focused widget |
| `r` | Refresh focused widget |
| `?` | Shortcuts cheat sheet |
| `Esc` | Clear focus / close overlays |

Widget focus is mouse-driven too — clicking a widget tile gives it the focus ring.

Templates can declare per-dashboard hotkeys for instant ctx switches:

```jsonc
{
  "shortcuts": [
    { "key": "1", "ctx": { "symbol": "BTC" }, "label": "Bitcoin" },
    { "key": "2", "ctx": { "symbol": "ETH" } },
    { "key": "3", "ctx": { "symbol": "SOL" } }
  ],
  "widgets": [/* ... */]
}
```

Pressing the key (outside an input, no modifier) merges its `ctx` into the active context. They appear in the `?` cheat sheet.

The toolbar **Refresh** button refreshes every widget at once; per-widget refresh is still available via the widget action menu or `r` on the focused widget.

A widget can opt out of pulse-driven refresh via `refresh_policy`:

```jsonc
{ "component": "file_browser",
  "refresh_policy": "manual",  // ignore global Refresh + sibling-triggered pulses
  "source": { "source_id": "files" } }
```

| `refresh_policy` | Pulse behavior |
|------------------|----------------|
| `"global"` (default) | Refresh on `*` pulses and own-id pulses |
| `"self"` | Refresh only on own-id pulses; ignore `*` Refresh |
| `"manual"` | Ignore all pulses. Only the action-menu Refresh item triggers refetch |

Streaming sources and `refreshIntervalMs` polling are unaffected — the policy gates *pulse-driven* refresh only. Use `"manual"` for widgets whose local state should survive everything short of an explicit click (video preview, in-flight forms, multi-step wizards).

## Validation

`<Dashboard>` validates the template at mount and renders a banner for unknown components, conflicting source modes, out-of-range spans, and malformed alert predicates. Errors stay pinned; warnings dismiss for the session. You can run the validator yourself:

```ts
import { validateTemplate } from 'medallion-terminal-core'
const issues = validateTemplate(template, ['my_custom_widget']) // pass custom names
```

## Telemetry

Pass `onEvent` to `<Dashboard>` for a single sink covering alerts, widget errors, and action lifecycles:

```ts
<Dashboard
  template={tpl}
  backendUrl="…"
  onEvent={e => {
    switch (e.type) {
      case 'alert':         myAnalytics.track('alert', e); break
      case 'widget_error':  errorReporter.capture(e.message, { extra: e }); break
      case 'action':        if (e.terminal) myLedger.append(e); break
    }
  }}
  onCtxChange={ctx => router.replace({ query: ctx })}
  paletteSuggest={async q => {
    const hits = await fetch(`/api/symbol-search?q=${encodeURIComponent(q)}`).then(r => r.json())
    return hits.map(h => ({
      label: h.symbol,
      hint: `${h.name} · ${h.exchange}`,
      ctx: { symbol: h.symbol },
    }))
  }}
/>
```

## BI export and embedding

The terminal exports any view's data in BI-standard formats and serves a
single widget or dashboard standalone so external BI and reporting tools
can consume it.

### Export

Every data widget's action menu (`⋮`) gains an **Export** submenu —
**CSV**, **Parquet**, **JSON**, **NDJSON**. Each widget payload is
flattened to a tidy `{ columns, rows }` table first (multi-series
time-series pivot wide by timestamp; candles, heatmap cells, order-book
levels, distribution slices, etc. all project to rows), then serialized.
Parquet uses a pure-JS writer (`hyparquet-writer`) that is lazily
imported, so it stays out of the core bundle until used.

Programmatic surface:

```ts
import { exportView, downloadView, flatten, toParquet } from 'medallion-terminal-core'

const blob = await exportView({ data, component: 'candlestick' }, 'parquet')  // → Blob
downloadView({ data, component: 'table' }, 'csv', 'positions')                 // browser save
const table = flatten(data, 'timeseries')                                      // { columns, rows }
const bytes = await toParquet(table)                                           // Uint8Array
```

Add an export button to a custom widget with `<ExportMenu view={{ data, component }} filenameBase="…" />`.

### Embed

`embed.html` is a standalone iframe target driven entirely by the query
string — the lowest common denominator every BI tool's panel/embed
supports. It renders a single widget or a whole dashboard with minimal
chrome (no toolbar / status bar).

```
embed.html?src=btc_candles&component=candlestick&backend=https://api.example.com&ctx.symbol=BTC&stream=1
embed.html?template=/examples/business-operations.json&chrome=full&theme=operator
```

| Param | Meaning |
|-------|---------|
| `src` | TerminalService source id (single-widget) |
| `component` | widget component (default `table`) |
| `url` | arbitrary data URL (single-widget escape hatch) |
| `template` | dashboard template JSON URL (full dashboard) |
| `backend` | TerminalService base URL |
| `ctx.<k>=v` | seed context values |
| `stream` / `refreshMs` | live source options |
| `chrome` | `none` (default) or `full` |
| `theme` | `dark` (default), `operator`, `light`, or `high-contrast` |

`<Dashboard chrome="minimal">` and the exported `<EmbedView>` /
`parseEmbedConfig` / `buildEmbedUrl` give the same surface in-app.

### BI-connector descriptor

`buildBiDescriptor(sources, { name, endpoint })` turns a
`ListSources` catalog into a typed, serializable `BiConnectorDescriptor`
— the client-side contract a BI connector consumes: endpoint, protocol
(`connect` or `sql`), per-table column schema (derived from each
source's canonical `Shape`), params, and the precomputed Get RPC URL.
`connectionFields(descriptor)` renders the human-pasteable settings
(endpoint, method, request body template, auth hint) for a connection
config UI.

> The actual SQL or Arrow-Flight gateway is a **separate backend**
> concern, and its database engine is that backend's choice. To reach full reporting-tool parity the backend must serve
> either (a) the ConnectRPC `TerminalService.Get` these tools call via a
> generic HTTP/JSON connector, or (b) a SQL/ODBC
> or Arrow-Flight gateway over the same datasets (`protocol: 'sql'`).
> This library defines and documents that contract and produces the
> descriptor; it does not run the gateway.

## Context and URL state

Dashboard ships a `ctx` bag (e.g. `symbol`, `range`). Widgets reference values via `${ctx.symbol}` substitution in URLs and params. Context lives in the URL (`?ctx.symbol=BTC`) so any view is shareable. Saved layouts live in localStorage; load via `/load <name>` in the command palette (`Cmd-K`).

## TypeScript types

```ts
import type { Template, DataSource, WidgetProps } from 'medallion-terminal-core'        // friendly framework types
import type { DataResponseJson, ActionUpdateJson } from 'medallion-terminal-core/proto'  // exact wire shapes (proto-derived)
```

Generate fresh proto types after editing protos: `pnpm gen:proto`. CI enforces they're up to date.

## Integration checklist

For wiring this into a real product, in order:

1. **Install + style.**
   ```ts
   import { Dashboard } from 'medallion-terminal-core'
   import 'medallion-terminal-core/styles'
   ```
   Styles are scoped under `.mtc-root`; the package does not style
   `html`, `body`, or your host app root. Dashboard renders that root
   automatically. The stylesheet also declares the vendored Inter and
   JetBrains Mono faces (SIL OFL 1.1), which load from `dist/fonts/` next to
   it, so a CSP of `font-src 'self'` is enough once your bundler emits them.

2. **Implement `TerminalService`.** `buf generate` from `proto/medallion/terminal/v1/`. Required RPCs: `Get`, `Stream`, `ListSources`, `SubmitAction`, `WatchAction`. `Generate` is optional. Wire shapes from `shapes.proto`; backends do not invent shapes. Reference: `examples/backend/server.mjs` (one file, every RPC, fork-friendly).

   For a data-platform host, map catalog/search, ontology, lineage, repository,
   storage, query, and action services behind this adapter. See
   [docs/PLATFORM.md](docs/PLATFORM.md). For CRM, project, inventory, case, or other
   record-driven hosts, implement `RecordSetPayload` plus the governed action
   conventions in [docs/RECORDS.md](docs/RECORDS.md).

3. **Connect HTTP/JSON framing.** Streaming RPCs use envelopes: `[flags(1)][length(4 BE)][payload N]`. `flags & 0x02` = trailer (end-of-stream). Trailer body is JSON `{ metadata?, error? }`; non-null `error` surfaces to the client widget.

4. **Mount `<Dashboard>`.** Pass `backendUrl` so widgets resolve `source_id`s
   through your service. Authentication and workspace-routing headers belong to
   trusted host code, never template JSON:

   ```tsx
   const backendHeaders = useMemo(() => ({
     Authorization: `Bearer ${accessToken}`,
     'Workspace-Id': workspaceId,
   }), [accessToken, workspaceId])

   <Dashboard
     template={template}
     backendUrl={apiUrl}
     backendHeaders={backendHeaders}
   />
   ```

   Product UIs also pass their transport. `createProductFetch()` from
   `medallion-terminal-core/app` correlates every backend call with a request
   id (`Request-Id`, sent as legacy `X-Request-Id` for backward compatibility)
   and a W3C `traceparent`, bounds how long a call waits for the server to
   start responding, types network failures as `SourceError`, and reports a
   401 so the host can show `SessionExpiredState` and renew the session:

   ```tsx
   const productFetch = useMemo(() => createProductFetch({
     timeoutMs: 30_000,
     onUnauthenticated: () => setSessionExpired(true),
   }), [])

   <Dashboard template={template} backendUrl={apiUrl} fetch={productFetch} />
   ```

   `timeoutMs` covers only the wait for the response headers, and it covers
   every request whose body is buffered: none, a string, `URLSearchParams`,
   an `ArrayBuffer` or a typed array. Once the headers arrive the body is
   never cut, so `Stream` sources and `WatchAction` lifecycles stay
   connected for as long as the server keeps them open. Open-ended uploads
   (a `Blob`, `File`, `FormData` or `ReadableStream` body, and any `Request`
   object with a body, whose body is always a stream) are not bounded, and
   the caller's own abort signal still ends any request. A unary call such
   as `Generate` must answer within `timeoutMs`, so size it for the slowest
   one you serve, or give that one call its own wait:
   `productFetch(url, { ...init, timeoutMs: 0 })` waits indefinitely and a
   positive value replaces the transport's, even for an upload.

   A temporary subscriber keeps the native caller/deadline composite active
   while response headers are pending. It is removed when that wait settles;
   caller cancellation of a later body read still uses the same native signal.
   This addresses observed WebKit subscriber sensitivity without assuming a
   garbage-collection cause or adding persistent caller listeners.

   It is an ordinary `fetch`, so connect-web clients take it too
   (`createConnectTransport({ baseUrl, fetch: productFetch })`). connect-web
   serialises every message, JSON or binary, to a `Uint8Array`, so its unary
   and streaming calls are bounded like any other buffered request: a hung
   backend rejects the call after `timeoutMs` with a `ConnectError` whose
   `cause` is the typed timeout, and `toSourceError(error)` returns that
   `SourceError`. A connect-web call sets its own wait with its `timeoutMs`
   call option (`client.generate(request, { timeoutMs: 120_000 })`):
   connect-web sends it as `connect-timeout-ms` and enforces it over the
   whole call, so the product fetch adds no wait of its own to that call.
   `ensureOk(response)` turns a non-2xx response into a `SourceError` for
   plain callers. A typed error keeps the request id the transport sent even
   when the server does not echo `Request-Id` (or legacy `X-Request-Id`),
   while W3C `traceparent` correlates client calls with server spans.
   `Dashboard.fetch` serves the same requests as `backendHeaders`;
   template-authored URLs keep the platform `fetch`.

   These headers cover `ListSources`, `Get`, `Stream`, `Generate`, action
   lifecycle calls, and backend-relative file operations. They are not copied
   into templates or static snapshots, and FileBrowser strips them from any
   configurable endpoint on another origin. Replace the object when
   credentials rotate. Native `<img>`, `<video>`, `<audio>`, and iframe requests cannot set
   bearer headers; serve those through same-site secure cookies or short-lived
   signed URLs instead of putting reusable credentials in query strings.

5. **Custom widgets.** Implement once, `registerWidget('your_name', YourComponent)` at app startup. Same `WidgetProps` contract as built-ins. See `examples/widgets/` for the Kelly sizing widget reading live odds off a `paired_grid` source.

6. **Action idempotency.** Frontend generates a `client_request_id` per submit. Backend MUST treat repeats as the same action (return original `ActionResponse`). Non-terminal statuses (`ACCEPTED`, `PENDING`) trigger a `WatchAction` subscription; backend MUST close the stream after the first terminal status.

7. **URL state.** Context lives in URL params (`?ctx.symbol=BTC`). Saved layouts live in localStorage. Both are out-of-band from your backend.

8. **Before non-localhost deploy.** The default reference backend is a demo:
   CORS is wide-open and authorization is disabled. A fail-closed local slice
   demonstrates the integration seams:

   ```bash
   TERMINAL_DEMO_TOKEN='replace-with-a-long-local-token' \
   TERMINAL_ALLOWED_ORIGIN='http://localhost:5173' \
   pnpm backend:secure

   # second terminal, same local-only token
   VITE_TERMINAL_DEMO_TOKEN='replace-with-a-long-local-token' pnpm dev
   ```

   The bundled app honors that Vite variable only in development and never
   reads credentials from the URL. Vite variables are visible to browser code,
   so use this solely for the local proof.

   `secure-server.mjs` adds an origin allowlist, scoped bearer authorization,
   request IDs, request-size limits, and metadata-only audit events. Its static
   token adapter is for local integration only. In a deployed host:
   - Validate short-lived credentials with your IdP, JWKS, or API gateway and
     authorize each source, row/object, field, file, stream, and action.
   - Add rate and concurrency limits at the gateway or service layer.
   - Persist idempotency and action lifecycle state; the demo action store is
     in-memory and bounded at 1024 entries.
   - Remove or gate the synthetic `__error_after` source used by tests.
   - Replace fixture files and signed media placeholders with durable,
     tenant-isolated storage and host-owned download URLs.

9. **Types.** Generated proto-derived JSON types are available at `medallion-terminal-core/proto`. Friendlier framework types (`Template`, `WidgetProps`, `DataSource`) are at the package root. Run `pnpm gen:proto` after editing protos; the lint step refuses stale generated types.

10. **Release artifacts.** This package commits `dist/` and `src/gen` so
    consumers install it straight from a Git tag with no build step (see
    [Installing](#installing)). Rebuild with `pnpm build:lib` and
    `pnpm gen:proto`; the gate runs `pnpm check:dist`
    and the generated-type check so committed artifacts cannot go stale.

## Production verification

All development and verification toolchains (Node 24.22.3, pnpm 12.9.0,
Buf 1.75.0, React 19.3, TypeScript 7.0) are pinned in
[`.flox/env/manifest.toml`](.flox/env/manifest.toml). Both validation gates
install dependencies with a frozen lockfile and use Playwright's pinned browser
builds. Releases require the full gate.

```bash
flox activate -- make fmt            # format protobuf schemas
flox activate -- make lint           # offline static lint (tsc, style tokens, buf, workflows)
flox activate -- make test           # full unit, Storybook, browser, and performance suites
flox activate -- make build          # standalone app and library bundles
flox activate -- make validate       # everyday checks with Chromium
flox activate -- make validate-full  # the same checks with Chromium, Firefox and WebKit
```

CI schedules the same gate across independent checks, Storybook, eight behavior
shards, and performance jobs. Each job uses the standard Linux runner, keeps the
30-minute limit, and owns its dependency installation through one make verb.
`make validate-checks`, `make test-storybook`, `make test-browser`, and
`make test-performance` are those slices. `make validate-full` runs their union
with WebKit locally.

Public CI runs the Chromium and Firefox projects; WebKit runs only in the local
`make validate-full`. That is a recorded coverage gap of the hosted runner, not a
pass. Playwright's WebKit build needs Ubuntu libraries that GitHub's
ubuntu-24.04 image does not ship (libevent, the GStreamer plugin sets, WOFF2,
AVIF, Manette, Hyphen and more), which only apt could add, and the gate needs no
root. nixpkgs' build of the same WebKit release, tried through Flox, fails the
media checks instead: the HEVC sample's playback check times out, playback stays
paused after two independent URL renewals, and Ogg seeks intermittently stay at
zero. Neither build is used, and no WebKit check is weakened.

On Linux x86-64 the Firefox project runs nixpkgs' copy of Playwright's own
Firefox build from the Flox environment. Firefox plays sound only through
PulseAudio, and the hosted runner has neither its client library nor a sound
server, so audio-only media failed there with `MediaError` 3
(`OnMediaSinkAudioError`). nixpkgs' Firefox loads PulseAudio's client library,
and the FFmpeg libraries it decodes H.264 and AAC with, from the same nixpkgs
revision, in directories only Firefox's launch environment can see. It plays
into a private PulseAudio null sink that Playwright starts and stops with each
browser phase (`scripts/browser-audio`). The sink listens on loopback only,
uses no sound hardware or host audio service, and keeps its state in a private
temporary directory. Firefox's PulseAudio client keeps its cookie in
`test-results/`, not in the user's home. When the browser phase falls back to
the host network, other local processes can reach the sink while the phase
runs, but cannot load modules into it or stop it. No browser inherits Flox's
loader audit (`LD_AUDIT`), so Chromium and WebKit remain Playwright's stock
builds on the host's libraries.

Browser tooling is pinned to Playwright 1.64.1. CI uses one browser worker per job,
following [Playwright’s stability guidance](https://playwright.dev/docs/ci#workers).
Set `PLAYWRIGHT_SHARD=current/total` for a focused behavior shard; invalid or
out-of-range values fail before running tests. Unset means all cases.
`PLAYWRIGHT_PROJECTS` names the browser projects to run, such as
`chromium,firefox`; unset or `all` means every project, and an unknown or
repeated name fails before running tests. Both validation gates run all shards. `make validate-full` and
`make test` explicitly run all projects, and performance is always
unsharded. CI saves the complete pnpm store from the checks job and all
three browsers from behavior shard 1, including after test failures. Exact-key
cache hits skip saves. Flox activation has its own visible step; its metadata
cache is not used as a package cache. Playwright adds GitHub annotations on
Actions; no workflow uploads test reports or artifacts.

This scheduling policy preserves case assertions and concurrency within each case;
it does not establish the cause or cure of a native browser failure.

On Linux, `scripts/browser-phase` runs Storybook's browser tests and Playwright
in a private user and network namespace when unprivileged `unshare -rn` and
`ip` are usable. It brings up only loopback, and fixture servers start inside
the same namespace as the browsers. Host interface churn cannot reach the
browser's address tracker. Dependency installation, unit tests and ordinary
builds remain on the caller's network; no root access, sudo or host network
capabilities are required.

`MEDALLION_TEST_BROWSER_NETNS=off make validate` runs the browser commands on
the host network. Other platforms and hosts without working user namespaces
also use the host network. An isolated browser failure propagates without a
host-network retry.

Each browser phase gets a mode-0700 scratch directory under `TMPDIR`. It also
holds the Linux XDG directories and headless WebKit's native media spool (WPE).
Headed Linux WebKitGTK uses a mode-0700 tmpfs for new files directly under
`/var/tmp` in its own mount namespace. It bind-mounts the caller's existing
top-level entries at their original paths and recreates symbolic links with
their original targets. It reopens its working directory through that mount
view so relative creates from `/var/tmp` land in the private tmpfs. Headed
WebKitGTK refuses to start if it cannot set up that mount. The runner and its
tools see the caller's `/var/tmp`.

When stdin is a controlling terminal, the command's process group is in the
foreground while it runs. The launcher restores the previous foreground
group on exit. Job control (Ctrl-Z) during a phase is unsupported. Use Ctrl-C.
If the launcher is killed with `SIGKILL` after terminal handoff, the invoking
shell takes the terminal back when it reaps the launcher. The launcher
forwards `TERM`, `INT` and `HUP` to the command's process group.
It allows up to two seconds for shutdown before sending `KILL`, then removes
the scratch directory and returns the signal's conventional exit status. On
Linux with the required namespace support, the phase uses a private tmpfs and
a PID namespace tied to the launcher. Killing the launcher also ends the
namespace and releases its media data. With filesystem-backed scratch, data
can remain after `SIGKILL` until the next launch with the same scratch parent.
In disk-fallback mode, killing the launcher can leave headed WebKitGTK running.
Its private tmpfs lives in the browser's mount namespace, is invisible to other
users, and is freed when the browser exits.
Each launcher exclusively locks its scratch directory's owner file. Every
launch sweeps scratch directories whose locks it can acquire, including tmpfs
mount points left by launchers in an earlier PID namespace. Round 4 never
shipped, so its scratch names need no migration.

CI runs the full gate across the parallel jobs above, with Chromium and
Firefox on the hosted runner.
It gates workflow syntax (`actionlint`), the version gate (`VERSION` against `package.json` and the changelog's first
release heading, `packageManager` against the Flox-locked pnpm, a declared
`engines.node` floor), TypeScript and proto generation, Buf lint/build and
compatibility against the newest reachable release tag, the reusable
TerminalService conformance suite, unit/integration tests, every Storybook
story in real Chromium, both application and library builds, committed
package artifacts, the static Storybook catalog, curated accessibility
checks, interaction flows, and visual snapshots. Grid scroll-ownership and
keyboard regressions additionally run in Firefox and, in the local gate, WebKit. Each visual baseline is a
pixel image (`browser-tests/__screenshots__/`, 0.3% anti-aliasing tolerance)
plus an exact accessibility-tree text snapshot (`browser-tests/__aria__/`, no
tolerance) rendered at a pinned clock, so a changed label or state fails even
when its pixels stay inside the tolerance; a themed story's dark and light
images compare the same text snapshot.

`make audit` is the network-dependent tier the gate never runs:
`pnpm audit --prod` checks the runtime dependencies this library ships inside
its consumers' bundles against the advisory database (a consumer's image scan
does not see embedded JavaScript), and `gitleaks` scans the whole Git history,
with its one reasoned exception in `.gitleaks.toml`. The weekly `audit`
workflow runs exactly `flox activate -- make audit` and, like CI, reads no
secret.

Storybook's `Examples/Production Readiness` suite adds a connected proof for
host-owned authorization, safe policy denial, failure/recovery states, opaque
cursor pagination, and an idempotent confirmed action lifecycle. Its scoped
browser fixture is documented in
[`examples/readiness/README.md`](examples/readiness/README.md); it is test
infrastructure, not a production backend.

Run the backend contract suite against any implementation independently:

```bash
node examples/conformance/terminal-service-conformance.mjs \
  https://terminal-api.example.com \
  --bearer-env TERMINAL_ACCESS_TOKEN \
  --action-id safe_conformance_action
```

Omit `--action-id` when the environment has no harmless write probe. The
read-side checks still verify the source catalog, defaults, canonical response
oneofs, stream framing, and unknown-source behavior. Use a dedicated
non-production tenant for write probes.

Accessibility is progressive and explicit: every story is rendered and
scanned in Chromium with findings reported in Storybook; the curated release
flows fail CI on every selected automated violation. Automated checks do not
replace keyboard, screen-reader, localization, data-volume, security, and
operational testing in the consuming product.

## Styling and themes

`Dashboard` defaults to a slate workspace with a single azure accent (or the
theme of an enclosing `DesignSystemProvider`) and accepts `theme="dark"`,
`theme="operator"`, `theme="light"`, or `theme="high-contrast"`:

```tsx
<Dashboard template={template} backendUrl={api} theme="dark" />
<Dashboard template={template} backendUrl={api} theme="operator" />
<Dashboard template={template} backendUrl={api} theme="light" />
<Dashboard template={template} backendUrl={api} theme="high-contrast" />
```

The bundled demo app accepts the same preset through
`?theme=dark|operator|light|high-contrast`.

Host apps can override the public variables after importing the styles:

```css
.my-shell .mtc-root {
  --mtc-accent: #0f766e;
  --mtc-font-sans: ui-sans-serif, system-ui, sans-serif;
}
```

Public variables include `--mtc-bg`, `--mtc-surface`,
`--mtc-surface-raised`, `--mtc-panel`, `--mtc-border`,
`--mtc-border-control`, `--mtc-selection`, `--mtc-fg`, `--mtc-muted`,
`--mtc-accent`, `--mtc-on-accent`, `--mtc-link`, `--mtc-danger`, `--mtc-ok`,
`--mtc-warning` (each status with `-soft` and `-bg`), the twelve
`--mtc-type-{slot}-fg|bg` identity slots, `--mtc-chart-1` through
`--mtc-chart-8`, `--mtc-font-sans`, and `--mtc-font-mono`. Descriptive aliases, spacing,
typography, radius, elevation, duration, density, and intent tokens are
documented in [docs/TOOLKIT.md](docs/TOOLKIT.md); the product usage rules and
accessibility checklist live in [docs/DESIGN.md](docs/DESIGN.md).

## Demo

Run `pnpm storybook` for local component examples.

## License

Apache-2.0 (see [LICENSE](LICENSE)). The vendored Inter and JetBrains Mono
fonts are under the SIL Open Font License 1.1 (`src/fonts/OFL-*.txt`, shipped
in `dist/fonts/`).
