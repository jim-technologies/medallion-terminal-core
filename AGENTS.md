# Medallion Terminal Core

## What This Is

Proto-driven React framework for building composable, multi-domain operating
intelligence and data-platform dashboards. Implement one ConnectRPC service
(`TerminalService`) and get a business workspace with operator-grade depth.

This repo is the **frontend framework only**. No backend (a reference Node implementation lives in `examples/backend/server.mjs`). Pure React + TypeScript.

## How It Works

1. A backend implements `TerminalService` (proto in `proto/medallion/terminal/v1/`):
   - `Get` / `Stream` — return one of the canonical payload shapes
   - `ListSources` — declare the catalog
   - `SubmitAction` / `WatchAction` — write side with idempotency + lifecycle
   - `Generate` — AI-generated dashboards (optional)
2. The dashboard loads a JSON template that wires widgets to source IDs (or arbitrary URLs, or inline data).
3. The framework renders. Cross-widget context (`ctx`) flows through `${ctx.<key>}` substitution.

Core principle: **convention over configuration**. A widget knows how to render its data shape — authors don't configure axes, colors, formatters unless they want to override.

## Template JSON

```jsonc
{
  "title": "${ctx.symbol} desk",
  "columns": 12,
  "context": { "values": { "symbol": "BTC", "range": "1d" } },
  "shortcuts": [
    { "key": "1", "ctx": { "symbol": "BTC" } },
    { "key": "2", "ctx": { "symbol": "ETH" } }
  ],
  "widgets": [
    {
      "id": "px",
      "component": "candlestick",
      "span": 8,
      "title": "${ctx.symbol}/USD",
      "source": {
        "source_id": "btc_candles",
        "params": { "range": "${ctx.range}" },
        "stream": true,
        "staleAfterMs": 10000
      },
      "alert": {
        "when": "bars.0.close > 70000 && bars.0.volume > 1e6",
        "message": "${ctx.symbol} ripping",
        "severity": "warn"
      }
    }
  ]
}
```

Key fields:
- `component`: built-in widget name (see registry below) or a custom name from `registerWidget`.
- `span`: 1..12 grid columns (tablet clamps to 6, mobile to full-width).
- `source.source_id`: pull from `TerminalService.Get`/`Stream`. Preferred.
- `source.url`: arbitrary URL (escape hatch / federation).
- `source.inline`: bake data into the template (demos, AI-generated dashboards).
- `source.stream`: `true` = SSE (url mode) or Connect server-streaming (source_id mode); `"connect"` = manually-encoded Connect stream over an arbitrary URL.
- `source.refreshIntervalMs`: polling interval for non-streaming sources.
- `source.throttleMs`: trailing-edge throttle for tick-firehose streams.
- `source.staleAfterMs`: flag the widget as stale when no update has arrived in N ms.
- `source.params`: passed as `TerminalService.params` for source_id mode, or as query string for url mode. Values get `${ctx.x}` substitution.
- `alert.when`: client-side predicate. Format: `<term> [&& <term> | || <term> ...]` where each term is `<path> <op> <literal>` and `op ∈ > >= < <= == !=`. `&&` binds tighter than `||`. Edge-triggered (fires once on false→true).
- `refresh_policy`: `"global"` (default) | `"self"` | `"manual"`. Controls whether the widget responds to pulse-driven refresh (`r` key, toolbar Refresh, sibling `requestRefresh`). Streaming and `refreshIntervalMs` polling are unaffected — only pulses are gated. Use `"manual"` for widgets whose local state (video preview, in-flight form) should never be torn down by a global Refresh.

## Built-in widgets

Charts: `timeseries`, `candlestick`, `area_chart`, `bar_chart`, `scatter`, `histogram`, `boxplot`, `radar`, `sparkline`, `volume_profile`, `treemap`, `heatmap`, `depth_chart`, `geo_map`.

Tabular / metric: `table`, `metric`, `gauge`, `distribution`, `stat_strip`, `paired_grid`, `orderbook`.

Platform: `asset_catalog` (governed asset discovery), `object_view` (semantic
object properties, links, and actions), `code_browser` (repository/ref tree and
source viewer), `geo_map` (MapLibre point/line/polygon operations map), plus
`dag` with the canonical `GraphPayload` for lineage. `media_gallery` provides
capture timelines, collections, filtering, metadata, and native photo/video
viewing over `MediaPayload`.

Records: `record_grid` (typed rows, saved grid/list views, inline edits),
`record_board` (grouped workflow lanes), `record_calendar` (date projection),
and `record_form` (context-driven create/edit/detail). All consume the same
domain-neutral `RecordSetPayload`.

Live feeds: `events`, `text` (news/articles, supports image_url +
flash-on-new-item), `conversation` (channel, direct-message, support, and
human/AI transcripts), `ticker` (auto-scrolling marquee), `tape`
(time-and-sales / append-only event stream with ring buffer), `action_log`
(order blotter), `alert_log` (alert feed).

Write surfaces: `trade` (compact order ticket), `action_form` (schema-driven
generic actions, approvals, administration, and advanced order attributes),
`prompt` (AI prompt — calls Generate), `file_browser` (object-store file pane
— breadcrumb nav, drag-drop upload via SubmitAction, click-to-download or
inline preview). Both `trade` and `action_form` call SubmitAction and watch via
WatchAction.

The file_browser previews video/audio inline via native
`<video src=options.media_url_template>` (default
`/media?namespace={namespace}&path={path}`). Seek on long files requires the
backend to honor HTTP `Range:` and respond `206 Partial Content`. The reference
backend implements this end-to-end. MP4 uploads should be encoded with
`-movflags +faststart` (moov atom at the front) so players can seek before
downloading the whole file.

Path convention used by the reference backend's file store: hive-style
`key__value/` partitions (double-underscore replacing `=`, since GitHub repo
names and most URL allowlists can't tolerate `=`). The backend auto-partitions
bare root-level API uploads by content type (`type__video/`, `type__data/`,
...); the file-browser UI asks for a destination folder, and drag-drop uploads
stay inside the folder being viewed.

Layout/input: `section`, `slider`, `select`, `multi_select`, `clock`, `dag`, `catalog`, `image`, `iframe`, `json`.

## Canonical data shapes

Proto-defined in `proto/medallion/terminal/v1/shapes.proto`. Widgets accept both the canonical shape and convenient shorthand:

- `timeseries`: `[{timestamp, value}]` or `{points}` or `{series: [{name, data}]}`. Optional `annotations` for point markers + range bands.
- `candlestick`: `{bars: [{timestamp, open, high, low, close, volume?}], annotations?}`.
- `table`: `[{col: val}]` or `{columns, rows}`.
- `metric`: `{value, delta?, unit?, label?, trend?}` (trend → inline sparkline) or a raw number.
- `gauge`: `{value, min?, max?, bands?}`.
- `heatmap`: `{rows, columns, cells: [{row, col, value, label?}], min?, max?, scale?}`.
- `events`: `{events: [{timestamp, label, status?}]}`.
- `distribution`: `{slices: [{label, value}]}`.
- `text`: `{items: [{title?, body?, source?, date?, tags?, image_url?, id?}]}`.
  `body` is sanitised Markdown; `options.markdown: false` shows it as typed.
- `conversation`: `{id, title?, viewer_id?, participants?, messages:
  [{id, timestamp?, sender_id?, kind?, body?, reply_to_id?, attachments?,
  reactions?, thread_reply_count?, status?, context?}], unread_count?,
  next_page_token?, context?}`. `options.mode` is `channel`, `direct`, or
  `assistant`; one contract covers Slack, WhatsApp, support, and ChatGPT-style
  transcript presentation.
- `orderbook`: `{bids: [{price, size}], asks: [{price, size}], mid?, spread?, venue?}`.
- `depth_chart`: the same `OrderBookPayload`, projected as cumulative liquidity.
- `paired_grid`: `{subject, dimension?, rows: [{key, left, right}], measures, key_label, left_label, right_label}` — options chains, sportsbook ladders.
- `asset_catalog`: `{items: [{id, name, kind, owner?, status?, metadata?, context?}], total?, next_page_token?}`.
- `object_view`: `{object_type, object_id, title, properties, links?, actions?}`.
- `dag`: `{nodes: [{id, label, kind?, status?, context?}], edges: [{from, to, label?}]}`.
- `code_browser`: `{repository, ref, path, refs?, entries, file?}`.
- `geo_map`: canonical `{features: [{id, label?, geometry, value?, status?,
  metadata?, context?}]}`, raw GeoJSON `FeatureCollection`, or point rows with
  `lat`/`lon`. `geometry` follows GeoJSON Point/MultiPoint/LineString/
  MultiLineString/Polygon/MultiPolygon. `options.basemap` is the single map
  provider contract: a curated preset, `{kind: "style", url}`, or generic
  `{kind: "raster", tiles}`. Omit it for the network-free analytical grid.
- `media_gallery`: `{items: [{id, title, kind, url, thumbnail_url?,
  captured_at?, created_at?, width?, height?, duration_seconds?, favorite?,
  tags?, collection_ids?, metadata?, context?}], collections?, total?,
  next_page_token?}`.
- Record widgets: `{workspace_id, table_id, primary_field, fields, records,
  views?, capabilities?}`. Formula/lookup/rollup/timestamp fields are
  backend-computed and read-only; updates/deletes carry `revision`.
- `json`: any JSON value in `DataResponse.json` (`google.protobuf.Value`,
  source shape `SHAPE_JSON`), for example the ProtoJSON of a message the
  backend decoded with its own descriptors. Rendered verbatim, never
  interpreted.

## Cross-widget interaction

Widgets retarget each other via `ctx`:

- `table`: `options.row_context: { key, field? }` — clicking a row sets `ctx[key]` to the cell value.
- `heatmap`: `options.row_context`, `options.col_context` — clicking a cell sets one or both axis ctx keys.
- `paired_grid`: `options.row_context: { key }` — clicking a row sets `ctx[key]` to the row's `key` value.
- `orderbook`: `options.price_context: { key, side_key? }` — clicking a price level sets `ctx[key]` to the price; `side_key` also sets buy/sell (bid → buy, ask → sell). Pairs with `trade` for one-click book-to-ticket.
- `depth_chart`: supports the same `options.price_context` contract as
  `orderbook`.
- `trade`: reads `ctx.price`, `ctx.side`, `ctx.symbol` and syncs them into the order form.
- `geo_map`: applies each feature's `context`; `options.feature_context`
  supplies fallback ID/label keys.
- `media_gallery`: applies each item's `context`, then defaults
  `ctx.media_id` and `ctx.media_kind`; `options.media_context` can rename
  those fallback keys.
- `conversation`: selecting a message applies conversation context followed
  by message context, then defaults `ctx.conversation_id`, `ctx.message_id`,
  and `ctx.sender_id`; `options.message_context` can rename those keys.
- `action_form`: fields may use `context_key` for safe context prefill; every
  submitted value is still validated and authorized by the backend.
- `asset_catalog`: selecting an item applies its `context` map, then defaults
  `ctx.asset_id` and `ctx.asset_kind`.
- `dag`: graph nodes can carry a `context` map; `options.node_context` supplies
  fallback ID/kind keys.
- `code_browser`: navigation writes repository/ref/path context keys so the
  backend remains authoritative for tree contents and permissions.
- Record grid/board/calendar: selecting a record writes `ctx.record_id`,
  `ctx.table_id`, and its safe `context` map. `record_form` follows that
  selection; successful mutations refresh sibling projections.

## Streaming UX

- Streaming sources show a green pulsing dot when connected, amber dot when disconnected, with a `retry Ns` countdown.
- `source.staleAfterMs` flips the timestamp badge amber and prepends `stale ·` when N ms passes without an update.
- Header `X ago` badge updates every second via a shared 1Hz `NowContext` that ref-counts subscribers.

## Static snapshots (sharing)

- Toolbar **Share** freezes the live dashboard into a self-contained static `Template`: each widget's *current on-screen* data is baked into `source.inline`, every live source dropped. Capture is the in-memory frame — **never a re-fetch** — so AI-generated analysis/metrics are not regenerated for the recipient.
- Plumbing: each grid `WidgetShell` registers a ref-backed getter (`registerWidgetData`, keyed by `widgetSnapshotKey(widget, i)`); `Dashboard.snapshot()` reads them via `buildSnapshot(template, widgets, ctx, getData, frozenAt)` (`core/snapshot.ts`). Ref registry → no re-renders, no per-tick churn.
- `onShare?(snapshot)` prop receives the frozen template (upload to bucket → mint share URL, e.g. `embed.html?template=<url>`); with no handler, Share downloads the JSON. Hidden when already frozen.
- `Template.frozenAt` (ISO-8601) marks a snapshot → viewer shows a `Snapshot · <date>` badge and hides live controls. `isStaticTemplate(template)` detects one. Binary media stays URL-referenced (never inlined).

## Keyboard

| Key | Action |
|-----|--------|
| `⌘K` / `Ctrl-K` | Open command palette (set ctx, save/load views, paletteSuggest autocomplete) |
| `j` / `↓` | Focus next widget |
| `k` / `↑` | Focus previous widget |
| `f` | Fullscreen focused widget |
| `r` | Refresh focused widget |
| `?` | Shortcuts cheat sheet (includes template.shortcuts) |
| `Esc` | Clear focus / close overlays |
| `⌘1`..`⌘9` | Multi-tab dashboards: jump to tab N |

Template-defined hotkeys (`template.shortcuts: [{ key, ctx, label? }]`) take precedence over built-in nav keys.

Cmd-K palette grammar:
- `symbol:BTC` / `symbol=BTC` — single set
- `symbol:BTC range:1d venue:binance` — multi-pair set (no spaces in values)
- `BTC` — bare value goes to the first ctx key
- `1d` (or any of `1d 5d 1m 3m 1y max`) — bare range preset
- `/save name` — save current ctx as a named view (localStorage)
- `/load name` (or `/open name`) — restore a saved view
- `/delete name` (or `/rm name`) — delete a saved view

## Consumer-side hooks

`<Dashboard>` props:
- `template: Template`
- `backendUrl?: string` — Connect/HTTP host for source_id resolution + actions
- `onEvent?: (e: DashboardEvent) => void` — alerts, widget errors, action lifecycles
- `onCtxChange?: (ctx) => void` — fires when active ctx changes
- `paletteSuggest?: (query) => Promise<PaletteSuggestion[]>` — backend-driven autocomplete
- `theme?: "dark" | "operator" | "light" | "high-contrast"` — scoped visual preset; `dark` is the default
- `onIntent?: (intent: TerminalIntent) => void` — emits generic host object/command intent without executing it
- `registry?: WidgetRegistry` — isolated widget lookup created by `createWidgetRegistry()`

`DashboardEvent` union: `alert` | `widget_error` | `action`. See `src/core/DashboardContext.tsx`.

## Architecture

```
proto/medallion/terminal/v1/
  shapes.proto           — payload shapes (Get/Stream return one of)
  template.proto         — dashboard config contract
  terminal.proto         — TerminalService RPCs + ActionRequest/Update
src/
  index.ts                — Library barrel (root entry: everything below)
  toolkit.ts              — `/toolkit` entry: foundations + components + workbench, no dashboard
  dashboard.ts            — `/dashboard` entry: Dashboard, MultiDashboard, registry, context
  asset-open.ts           — `/asset-open` entry: workspace asset-application bridge
  app.ts                  — `/app` entry: ProductShell and its ports, the router, useResource, product transport
  app/                    — ProductShell, router, session renewal, useResource cache, productFetch (request id, traceparent, header timeout, 401 hook)
  index.css               — Scoped theme tokens + shared product chrome
  foundations/            — Public tokens, presentation/density types, scoped provider
  components/             — Accessible reusable application controls
  workbench/              — Panes, toolbars, inspectors, trees, and shared states
  types/template.ts       — Hand-rolled framework types (mirror proto)
  proto.ts                — `/proto` entry: re-exports the generated JSON types below
  gen/medallion/terminal/v1/
    *_pb.ts               — protobuf-es output (`pnpm gen:proto`); committed, staleness-gated
  core/
    Dashboard.tsx         — Grid layout, toolbar, status bar, keybindings
    MultiDashboard.tsx    — Multi-tab wrapper with Cmd-1..9 hotkeys
    DashboardContext.tsx  — Context shape, default value, action/alert ring types
    NowContext.tsx        — Ref-counted 1Hz tick (only ticks when subscribed)
    HoverContext.tsx      — Cross-chart crosshair sync
    WidgetRegistry.ts     — Lazy-loaded widget map (registerWidget for custom)
    WidgetShell.tsx        — Title bar, action menu, focus, alerts and widget lifecycle
    Placeholder.tsx        — Unknown-widget fallback
    WidgetStates.tsx       — Shared empty, loading and error visuals
    CommandPalette.tsx    — Cmd-K modal + suggestions
    ShortcutsOverlay.tsx  — `?` cheat sheet
    ErrorBoundary.tsx     — Per-widget render-crash isolation
    alerts.ts             — AND/OR predicate evaluator (no eval, no parens)
    sound.ts              — WebAudio beep on warn/error alerts (opt-in)
    resolveSource.ts      — ${ctx.x} interpolation + Connect URL builders
    validateTemplate.ts   — Template authoring validator
    applyActions.ts       — Merge WidgetAction[] into widgets[]
    savedViews.ts         — localStorage-backed named ctx snapshots
    dashboardPrefs.ts     — localStorage-backed refresh/density/sound prefs; skips unchanged writes
    urlState.ts           — ctx ↔ URL query string
    connectFraming.ts     — Connect-Web envelope parser
    getNested.ts          — dot-path walker for alerts + transforms
  export/
    flatten.ts            — canonical payloads → tidy rows for BI/export
  bi/
    connector.ts          — serializable BI connector descriptor
  hooks/
    useDataSource.ts      — Inline / fetch / SSE / Connect with reconnect
    useSubmitAction.ts    — Generic idempotent submit/watch/refresh lifecycle
    useWatchAction.ts     — Subscribe to action lifecycle stream
    useBreakpoint.ts      — Mobile/tablet/desktop detection
    useAnimatedNumber.ts  — Smooth metric value transitions
  widgets/
    *.tsx                 — One file per built-in widget
    *.stories.tsx         — Storybook stories
    format.ts             — Number/time formatters (currency, percent, bps, etc)
    colors.ts             — Semantic palette + chart color rotation
    platformShapes.ts     — tolerant normalizers for platform payloads
    recordShapes.ts       — record schema normalization + saved-view helpers
    geoShape.ts           — GeoPayload / GeoJSON normalization and bounds
    mediaShape.ts         — photo/video, collection, filter, and timeline normalization
    conversationShape.ts  — participant/message/attachment normalization and selection context
    orderBookShape.ts     — shared ladder/depth normalization
    actionFormShape.ts    — generic action schema normalization + validation
public/examples/         — Bundled example templates
  business-operations.json — owner-facing finance/sales/operations workspace
  platform-foundation.json — catalog + object + lineage + repository demo
  work-management.json     — grid + board + calendar + governed record form
  media-library.json       — photo/video timeline + collections + viewer
  communications-hub.json  — channel + direct-message + AI transcript modes
examples/
  backend/server.mjs       — Reference Node TerminalService
  widgets/                 — Sample custom widget (Kelly sizing)
```

Widget chrome and shared states live in `core/`; widgets import that layer.
Only `core/WidgetRegistry.ts` loads concrete widgets, through lazy imports.

## Grid system

12-column CSS Grid. Widgets declare `span` (1-12). Desktop: full 12. Tablet (768-1023): max 6. Mobile (<768): full-width. No drag-and-drop — fixed from template, predictable.

## Extending — custom widgets

```ts
import { registerWidget } from 'medallion-terminal-core'
import type { WidgetProps } from 'medallion-terminal-core'

function MyWidget({ data, options }: WidgetProps) {
  // render
}

registerWidget('my_widget', MyWidget)
```

Use in templates: `"component": "my_widget"`. The template validator accepts custom names if passed via `validateTemplate(template, ['my_widget'])`.

## Dev commands (run inside `flox activate`)

The `make` verbs are the grammar (`docs/MAKEFILE-CONTRACT.md`); `make help-all`
lists every target.

- `make validate` — the everyday gate: the dependency-tool check
  (`scripts/check-dep-tools`, exceptions in `scripts/dep-tools-allow.tsv`) +
  frozen-lockfile install + pinned
  Chromium + public-surface guard (`scripts/public-surface-check`, exceptions
  in `.public-surface-allow`) + `VERSION` parity + lint + all test suites +
  builds + artifact checks
- `make validate-full` — the same gate with Firefox and WebKit, required for releases.
  CI schedules the full gate across parallel checks,
  Storybook, behavior-shard and performance jobs, one browser worker each, all
  but WebKit's (the hosted runner lacks its libraries; README "Production
  verification" records the gap). On Linux x86-64, Firefox, its PulseAudio
  and FFmpeg libraries and the null sink it plays into (`scripts/browser-audio`)
  come from the Flox environment
- `make test` — the unit, Storybook-in-Chromium and Playwright browser suites
  (`make test-unit`, `make test-storybook`, `make test-browser`,
  `make test-performance`); `pnpm test`
  is `make test-unit` alone
- `make validate-checks` — the guards, unit tests, builds and artifact checks;
  `make test-browser` accepts `PLAYWRIGHT_SHARD=current/total` for behavior only,
  and it and `make test-performance` accept `PLAYWRIGHT_PROJECTS=chromium,firefox`
  (any of chromium, firefox and webkit; CI leaves WebKit out).
  Both local validation gates are unsharded. `make test` runs every project
- `make fmt` — `buf format --write` (TypeScript is gated by `tsc`, not a
  rewriter)
- `make build` — standalone app + library bundle (`pnpm build`,
  `pnpm build:lib`); `make build-storybook` — the static Storybook catalog
- `make generate` — regenerate the proto-derived types in `src/gen`
- `make audit` — network-dependent, outside the gate: `pnpm audit --prod` and a
  `gitleaks` Git-history scan (`.gitleaks.toml`); `.github/workflows/audit.yml`
  runs it weekly, secretless
- `make release` — tag and push `vVERSION` (see Distribution)

The inner loop and single slices of the gate are `pnpm` scripts:

- `pnpm dev` — vite (http://localhost:5173); a framework has no `make run`
- `pnpm backend` — reference TerminalService on :3001
- `pnpm storybook` — storybook (http://localhost:6006)
- `pnpm lint` — `tsc --noEmit` + style-token ratchet + buf format/lint/build +
  regenerated proto types checked against `src/gen` + workflow syntax (`actionlint`)
- `pnpm build:lib` — library bundle (JS + CSS + .d.ts), committed under `dist/`
- `pnpm check:breaking` — `buf breaking` against the newest reachable `v*` tag
  (`scripts/check-breaking.mjs`)
- `pnpm check:conformance` — reference-clone conformance (`scripts/check-reference-conformance.mjs`)
- `pnpm check:dist` — rebuild `dist/` and fail if the committed bundle is stale
- `pnpm check:package` — published-package contract: `private` + Apache-2.0, only `dist` + `proto`,
  renderer peers optional
- `pnpm check:bundles` — per-entry gzip budgets (`scripts/check-bundle-isolation.mjs`)

## Distribution

Git-only. Consumers pin
`github:jim-technologies/medallion-terminal-core#<sha of a vX.Y.Z tag>`;
`dist/` and `src/gen` are committed and staleness-gated so an install runs
no build. `make release` (`scripts/release.mjs`) runs the contract's guards
(clean tree, `HEAD` contained in `origin/main`, the version gate in release
mode, tag `vVERSION` absent), then creates and pushes the annotated `vVERSION`
tag and exits 0 — nothing is published to a package registry (`package.json`
is `private`, so a stray `pnpm publish` refuses), and there is no `prepack`
hook because nothing packs.

## Tech stack

React 19.3 + TypeScript 7.0. Vite 8, Tailwind 4.3, Recharts 3.10,
lightweight-charts 5.2 (for `candlestick`), MapLibre GL JS 6.15 (for
`geo_map`), Vitest 5.0, Storybook 10.6, Playwright 1.64,
Protobuf + Buf 1.75, Node 24 / pnpm 12.9 (both pinned by Flox), Flox.

There is no separate JavaScript linter, on purpose: `tsc` in strict mode with
`noUnusedLocals` / `noUnusedParameters` is the TypeScript lint, the style-token
ratchet (`scripts/check-style-tokens.mjs`) is the style lint, and Buf formats
and lints the protos.

## Design principles

1. **Convention over configuration.** Strong defaults; no axis/color knobs unless the widget needs them.
2. **Template-driven.** One JSON renders the whole dashboard.
3. **Domain-agnostic core.** No "ticker"/"odds"/"patient" in widget code — only generic shapes.
   Record concepts stay at field/record/view/link/revision level; CRM,
   projects, inventory, and case names belong in host schemas and templates.
4. **Owner-first product, operator-grade detail.** Business pulse, decisions,
   customers, operations, and finance lead. Ontology, lineage, data, and code
   provide progressive detail rather than forcing technical concepts onto
   business owners.
5. **Operational calm.** Neutral surfaces carry the interface. Use scoped
   `--mtc-*` semantic/chart tokens; reserve color for selection, status, risk,
   and action. Do not hard-code production widget palettes except documented
   canvas fallbacks.
6. **Original identity.** Broad industrial-software cues are fine; copied
   logos, names, proprietary assets, and exact competitor trade dress are not.
7. **Thin and opinionated.** Drag-and-drop layout builders and other
   "for everyone" features are intentional non-goals. The core targets dense
   analytical, operational, and data-platform terminals.
8. **Backend = one ConnectRPC service.** Get/Stream/ListSources/Submit/Watch/Generate. Generated types from `proto/`.

See `docs/DESIGN.md` for theme roles, typography/density rules, the product
hierarchy, and the UI definition of done.

## Wire & Protocol Standards

- **RFC 6648 unprefixed headers:** Use unprefixed custom HTTP headers such as
  `Request-Id` and `Workspace-Id`. Do not introduce new `X-` custom headers
  (retain legacy `X-Request-Id` handling only for backward compatibility).
- **W3C Trace Context:** Propagate `traceparent` (and `tracestate` when
  present) across backend requests to correlate browser calls with server spans.
- **RFC 9110 / RFC 9111 HTTP semantics:** Honor standard status codes,
  `Retry-After`, `Range` / `206 Partial Content` for media seeking, CORS header
  exposure, and `Cache-Control` directives.
- **Standard design tokens:** Style components exclusively through scoped
  `--mtc-*` semantic, layout, typography, density, and chart tokens enforced by
  `scripts/check-style-tokens.mjs`.

## What this is NOT

- Not a backend.
- Not infinitely flexible — opinionated.
- Not a generative-UI system — AI returns template JSON, not generated React code.
- Not a drag-and-drop builder — templates are authored, not painted.

## Related context

This repo is the rendering engine. Host applications provide their own
backend service, storage, ingestion, authentication, and optional
generation layer.

For the recommended metadata/ontology/data/code backend boundaries and
production authorization invariants, see `docs/PLATFORM.md`. For product and
visual guardrails, see `docs/DESIGN.md`. For record schemas, saved views, linked
values, mutations, and extension rules, see `docs/RECORDS.md`. The toolkit
component reference is `docs/TOOLKIT.md`.
