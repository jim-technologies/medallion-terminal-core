# Application UI Toolkit

Medallion Terminal Core is one package with two complementary layers:

1. The existing proto-driven `Dashboard`, widget registry, data-source,
   action, export, and embed SDK.
2. A shared React foundation for building data-dense host applications without
   requiring `Dashboard`.

The toolkit is in the same package so a workbench, embedded dashboard, and
custom application share one visual and interaction contract. It is a
rendering toolkit, not an application runtime. Authentication,
authorization, tenant policy, storage, indexing, link resolution, ontology
semantics, routing, and application sandboxing remain outside this repository.

## Setup

Import the package styles once in the host:

```tsx
import 'medallion-terminal-core/styles'
```

Use `DesignSystemProvider` when composing controls without `Dashboard`:

```tsx
import {
  DesignSystemProvider,
  Button,
  FormField,
  Input,
} from 'medallion-terminal-core/toolkit'

<DesignSystemProvider theme="dark" density="standard">
  <FormField label="Name">
    <Input value={name} onChange={onNameChange} />
  </FormField>
  <Button intent="primary" variant="solid">Save</Button>
</DesignSystemProvider>
```

The provider emits deterministic class names and data attributes. It does not
read browser preferences during render, so server markup and the first client
render agree. `Dashboard` uses the same `.mtc-root` contract and applies its
persisted personal preferences only after hydration.

Portalled layers (menus, trays, toasts, hover cards) must not render into a
bare `document.body`, where they lose the scope's tokens and fonts. Render them
into `usePortalContainer()`, a body-level element that carries the nearest
scope's theme and density:

```tsx
const container = usePortalContainer()
return container ? createPortal(<Tray />, container) : null
```

## Foundations

### Themes

`PresentationTheme` supports:

- `dark`: slate neutrals with one azure accent; the default.
- `light`: the same roles on a cool white canvas.
- `operator`: the slate one step darker with a softened citrine accent.
- `high-contrast`: black canvas, stronger boundaries, text hierarchy, and
  focus treatment.

Themes are scoped to `.mtc-root`; no toolkit stylesheet targets `html`, `body`,
or a host application root. Multiple themes may coexist on one page.

### Density

`Density` is `compact | standard | comfortable`, and `standard` is the
default everywhere (28 px controls, 32 px rows; compact is 24/28 px,
comfortable 32/40 px). Density adjusts control height, row height, gaps, and
padding without changing semantic color or typography.
Components inherit density and selected controls also accept a local
`density` override.

### Public token groups

The original variables remain supported. Descriptive aliases are additive:

| Role | Existing token | Descriptive alias |
|---|---|---|
| Canvas | `--mtc-bg` | `--mtc-background` |
| Surface | `--mtc-surface` | `--mtc-background-surface` |
| Raised surface | `--mtc-surface-raised` | `--mtc-background-surface-raised` |
| Quiet surface | `--mtc-panel` | `--mtc-background-subtle` |
| Foreground | `--mtc-fg` | `--mtc-foreground` |
| Muted foreground | `--mtc-muted` | `--mtc-foreground-muted` |
| Border | `--mtc-border` | `--mtc-border-color` |
| Focus | `--mtc-focus` | `--mtc-focus-ring` |
| Accent | `--mtc-accent` | `--mtc-intent-accent` |
| Success | `--mtc-ok` | `--mtc-intent-success` |
| Warning | `--mtc-warning` | `--mtc-intent-warning` |
| Danger | `--mtc-danger` | `--mtc-intent-danger` |
| Information | `--mtc-info` | `--mtc-intent-info` |

Roles added by tokens v2 (no descriptive alias):

| Role | Tokens |
|---|---|
| Control boundary (inputs, checkboxes) | `--mtc-border-control` |
| Selected row or navigation item | `--mtc-selection`, `--mtc-selection-hover` |
| Link text | `--mtc-link` |
| Text on a solid accent fill | `--mtc-on-accent` |
| Text on a black scrim over media (light in every theme) | `--mtc-on-scrim` |
| Status tints | `--mtc-ok-bg`, `--mtc-warning-bg`, `--mtc-danger-bg`, `--mtc-info-bg` |
| Graph edges | `--mtc-graph-edge`, `--mtc-graph-edge-active` |
| Object type identity | `--mtc-type-{azure,cyan,teal,green,lime,olive,amber,orange,red,rose,magenta,violet}-{fg,bg}` |

Additional public groups:

- Typography: `--mtc-font-sans|mono`, `--mtc-font-size-xs|sm|md|lg|xl|2xl|3xl`
  (11/12/13/14/16/20/24 px), matching `--mtc-line-height-*`,
  `--mtc-font-weight-normal|medium|semibold`, and the unitless
  `--mtc-line-height-tight|normal`.
- Spacing: `--mtc-space-0` through `--mtc-space-16` (4 px grid).
- Radius: `--mtc-radius-xs|sm|md|lg|round` (2/3/4/6 px); `--mtc-radius` is
  the medium radius.
- Elevation: `--mtc-elevation-0|1|2|3` (none, sticky headers, menus and
  popovers, dialogs). `--mtc-shadow` and `--mtc-shadow-raised` alias levels 1
  and 2; `--mtc-highlight` is retained as `transparent`.
- Motion: `--mtc-duration-instant|fast|normal|slow` and
  `--mtc-easing-standard`.
- Density: `--mtc-control-height-*`, `--mtc-row-height`,
  `--mtc-density-padding-*`, and `--mtc-density-gap`.

Hosts may override tokens beneath their own `.mtc-root`. Reduced-motion media
preferences set toolkit transition durations to zero and constrain animation
without changing host-global behavior.

### Locale and messages

Every toolkit string a component shows by default (loading and error copy,
retry, close, expand and collapse labels, the combobox placeholder) comes from
a keyed catalog. `DesignSystemProvider` takes the locale, an optional time
zone for dates, and per-key overrides; nested scopes and Dashboards inherit
what they do not set:

```tsx
<DesignSystemProvider locale="zh-CN" timeZone="Asia/Shanghai"
  messages={{ 'state.loading': '正在加载工作区' }}>
  …
</DesignSystemProvider>
```

- The built-in catalog is `EN_MESSAGES`. Simplified Chinese ships as its own
  entry, `ZH_CN_MESSAGES` from `medallion-terminal-core/messages-zh`, passed
  as `messages` so an English-only product never bundles it. `MessageKey`
  types the keys; overrides are `Partial<MessageCatalog>`. A nested scope
  inherits its parent's catalog.
- `useMessage()` returns `t(key, values)` for host components that want the
  same strings; placeholders are `{name}`.
- A component prop (`retryLabel`, `placeholder`, `label`) still wins over the
  catalog.
- `lang` is set on the provider root only when `locale` is passed, so
  existing server markup is unchanged.

Formatting uses the platform `Intl` APIs with an explicit locale, so server
and client agree when the host passes the same values (`useLocale()` returns
the scope's `locale` and `timeZone`):

| Function | Output (`en`) |
|---|---|
| `formatNumber(1234567.8, { locale })` | `1,234,567.8` |
| `formatBytes(2_300_000, { locale })` | `2.3 MB` (SI units, one decimal) |
| `formatDateTime(value, { locale, timeZone })` | `Oct 18, 2026, 3:04 PM` |
| `formatRelativeTime(value, { locale, now })` | `5 minutes ago`, `in 3 days` |
| `formatDuration(ms, { locale })` | `30 seconds`, `2 minutes` (rounded up) |

Unparseable dates are returned as written, never as "Invalid Date".

### Intents and sizes

Interactive and status components use the shared `Intent` union:
`neutral | primary | success | warning | danger | info`.

Controls use `ComponentSize`: `small | medium | large`. Intent communicates
meaning; it must not be used as ambient decoration, and status text always
retains a label, icon, or structural cue in addition to color.

## Component catalog

### Controls

- `Icon` (`ICON_NAMES` lists the set), `TypeGlyph` (with `TYPE_COLORS` and
  `typeColorFor`), `Button` (`href` renders a link that looks like the
  button, for Download and Open in a new tab), `IconButton`, `ButtonGroup`
- `Input`, `TextArea`, `Select` (a native select in the input's frame, for
  a short fixed choice), `FormField`
- `Checkbox`, `Radio`, `Switch`, `Combobox`
- `Tag`, `Badge`, `Callout` (a tag or badge never grows past its
  container: a label that does not fit ends in an ellipsis, and a badge's
  dot and a tag's remove button keep their size)
- `Tooltip`, `Popover` (`triggerVariant` and `triggerSize` draw its built-in
  trigger as a `Button`)
- `Menu`, `ContextMenu` (`MenuItem.checked` makes an item one choice of a
  set, a `menuitemradio` with the check drawn by the menu)
- `Dialog`, `Drawer`
- `Tabs`, `Breadcrumbs`

Controls are controlled where application state matters. Native form elements
are used where they provide the strongest semantics. `Combobox` supports
filtering plus arrow, Home/End, Enter, Tab, and Escape handling.

Dialogs and drawers trap focus while open, close with Escape when dismissible,
and restore the previously focused element. Menus use roving focus. Tooltips
are associated with their focusable trigger through `aria-describedby`.
Popover and menu document listeners exist only while their layer is open.

### Display primitives

- `StatusBadge`: status dot plus label (`tone`: `ok`, `warning`,
  `danger`, `info`, `neutral`).
- `Kbd`: a keyboard key or shortcut hint.
- `Avatar`: initials (or an image) for a person or service; `initialsOf`
  derives the initials.
- `Skeleton`: a line, block, circle or paragraph placeholder.
- `CopyButton`: copies a value; inject `clipboard` in tests.
- `MetaRow`: a wrapping row of muted metadata items.
- `Text`: body text in the type scale (`tone="muted"`, `size="sm"` for a
  note); `VisuallyHidden`: content for assistive technology only.
- `Panel`: titled, bordered content frame with header actions and footer.
- `HoverCard`: a non-modal preview on hover and focus, portalled into the
  scope so it keeps the theme and escapes clipping ancestors.

### Navigation, search and notifications

- `NavRail`: the shell's navigation rail (`NavRailSection`s of
  `NavRailItem`s with an icon or type glyph and a count), `activeId` for
  `aria-current`, a collapse toggle (`onCollapsedChange`), links with an
  optional `onNavigate`; `variant="embedded"` fills a host sidebar or drawer.
- `PageHeader`: breadcrumbs, title (or custom heading children such as an
  `ObjectHeader`), description, actions and a `tabs` slot; `sticky`.
- `SearchField`: a search landmark with scope `tokens` (removable, Backspace
  removes the last), clear, Enter to submit, and a `shortcut` key (`/`)
  that focuses it from anywhere outside another input.
- `CommandPalette`: the global palette. The host searches and returns
  `CommandGroup`s; the palette is a modal combobox with grouped options,
  arrow-key highlight, Enter to choose (or `onSubmit` the query when
  `autoHighlight` is off and nothing is highlighted), Escape to close, and
  Ctrl/⌘ K to toggle (`hotkey`). The Dashboard's palette is built on it.
- `Toaster` (controlled), `ToastProvider` and `useToast()` (a queue):
  notifications with an intent, description, one action and a duration
  (0 keeps it), announced politely (`danger` assertively), pausing while
  hovered or focused, portalled into the scope. The Dashboard's toasts use
  it.
- `Pagination`: numbered (`page`, `pageCount`, `onPageChange`) or cursor
  (`hasPrevious`, `hasNext`, `onPrevious`, `onNext`) paging with a summary.
- `StatTile`: a headline number with unit, `delta`, status, description,
  icon and an optional link.

### Files

- `FilePreview`: one file (`name`, `url`, optional `contentType` and
  `sizeBytes`) previewed under the shared policy (`planPreview`,
  `DEFAULT_PREVIEW_LIMITS`): text, code, JSON and Markdown read at most
  1 MB with a Range request and a bounded read; CSV and TSV at most
  1,000 rows × 100 columns into a `DataGrid`; PNG, JPEG, GIF, WebP, AVIF and PDF
  shown only when their bytes carry the right signature. Images under 20 MB
  and PDFs under 50 MB use a bounded blob; larger files use their original
  URL after a 16-byte signature probe and a safe response content type.
  Audio and video play natively after a browser capability check; HTML,
  SVG and XML show as source; anything else offers `onDownload`. Set
  `allowTextFallback` for repository or code viewers to perform a bounded
  Range read on unrecognised non-binary files and render them in `CodeView`
  when `isProbablyUtf8Text` confirms valid UTF-8 text. Pass the
  product's `fetch` (for example a `createProductFetch`) so reads carry
  request ids and typed errors. The file's bytes stay on the origin that
  serves `url`. `markdown={{ resolveHref, resolveImage }}` rewrites
  repository-relative links and images before rendering; `renderMarkdown`
  takes the same options for Markdown rendered outside a preview.
  Pass the host's `session` port to renew an expired media request silently.
  A media error first probes a one-byte Range: a 401 can renew once and reload
  while preserving playback position and paused/playing intent; a successful
  probe identifies a browser playback failure and offers Download. Other HTTP
  failures remain transport errors. The kit names no authentication endpoint.
- `CodeView`: read-only source with line numbers, wrap, copy, highlighted
  lines and a bounded line count (5,000).

### Object components

The product UI plans call some of these by their role: the object header
is `ObjectHeader`, the linked-objects panel is `LinkPanel`, the activity
timeline is `ActivityFeed variant="timeline"`, the facet rail is
`FacetList` and the resource table is `DataGrid`; one component serves each
role.

The object anatomy: an object has a type (`ObjectTypeRef`: label, icon,
colour slot, with `typePresentation` resolving the fallbacks) and is
referenced by an `ObjectRef` (id, title, type, `href`).

- `PropertyValue`: one value rendered by its kind (`string`, `id`, `code`,
  `number`, `integer`, `currency`, `percent`, `bytes` (`48.2 kB`), `date`,
  `datetime`, `boolean`, `enum`, `list`, `object`, `link`, `url`, `email`);
  `context="grid"` keeps
  one compact line. `formatPropertyText`, `propertySortKey` and
  `compareSortKeys` give the same value as text and as a sort key.
- `PropertyPanel`: grouped `PropertyDefinition`s in a `Panel` with a
  filter and an "n of m" count.
- `ObjectHeader`: glyph, type eyebrow, monospace id with copy, title, status,
  metadata and actions; `compact` for inspectors and hover cards.
- `ObjectChip`: an inline object reference (link, button or text), with an
  optional `hoverCard`.
- `ObjectPage`: the object anatomy as a page: breadcrumbs, the
  `ObjectHeader` and `ObjectPageTab` sections (controlled or not) whose
  panels compose the components above.
- `FacetList`: the explorer's facet rail (`FacetGroup`s of `FacetOption`s
  with counts; `single` groups are radio buttons with type glyphs, `multi`
  groups checkboxes; "Show more"; `onClear`).
- `ActivityFeed`: `ActivityItem`s (actor, verb, object, summary, time,
  tone) as a feed with avatars and relative times, or as a `timeline`
  with toned dots and absolute times for run and event histories.

- `LinkPanel`: an object's `LinkGroup`s (relation, direction, target type,
  count, the first `LinkItem`s with their detail, and a "View all" link or
  handler).
- `LinkGraph`: the same groups drawn as a one-hop ego graph around the
  object, capped at `maxNodes` (40) with "+N" nodes; nodes are links (Tab
  or the arrow keys move between them, Enter opens one).
- `SchemaGraph`: object types (`SchemaGraphType`, with a count and page)
  and link types (`SchemaGraphRelation`) on the layered layout the `dag`
  widget uses; `onSelect` receives the chosen type.

Both graphs are plain SVG with no dependency: drag the background to pan,
zoom with the buttons (or Ctrl/⌘ and the wheel), reset to the fitted view.
Geometry scales and text does not: labels keep their type size (never under
11 px) at every scale, are truncated to the room they have, and are hidden
when zoomed out to an overview (the names stay in each node's accessible
name). A graph larger than its frame opens with the selected type (or the
centre object) in view, and a `SchemaGraph` edge that skips ranks runs
through the gaps between the nodes it passes, never through one.

`PropertyList` renders its values through `PropertyValue` as well, and its
items accept `kind` and `format`.

### Workbench

- `AppSurface`: neutral application canvas.
- `Toolbar`: labeled, overflow-safe application actions.
- `Sidebar`: routing-agnostic explorer/navigation pane.
- `SplitPane`: pointer and keyboard resizing with narrow-screen stacking.
- `Inspector`: arbitrary selection details.
- `PropertyList`: safe presentation of arbitrary values.
- `DataGrid`: the toolkit's one table (it is also the "resource table" the
  product UIs list files, records and trees in). A WAI-ARIA grid with a
  single tab stop and roving cell focus: arrows, Home/End (Ctrl for the
  corners), PageUp/PageDown, Enter to activate a row (or follow its link),
  Space to select, Shift+arrows and Shift+click for ranges, Ctrl+A,
  the Menu key or Shift+F10 for `contextActions`, F2 for `onCellEdit`.
  Columns (`DataGridColumn`) sort (client, or `sortMode="server"`), resize
  by drag or Alt+arrows, pin to the start and render typed values through
  `PropertyValue` unless they supply `cell`. A column without a `width` is
  sized to its content (its header and the rows in view, up to 360 px) and
  fitted to the grid: spare width goes to the `grow` column. When the grid
  is too narrow, its text columns (plain text, ids and code, links to URLs
  and email, and custom `cell` content unless the column declares a
  `kind`) give way, the primary column last and none below its `minWidth`
  (72 px, 96 for the primary column), but only if that makes every column
  fit. When even those minimums leave the grid too wide, every column
  keeps its content width and the grid scrolls sideways, with pinned
  columns in place. Columns of numbers, dates, Yes/No and chips (the
  `enum`, `list` and `link` kinds) never give way. What is still narrower
  than its content (a text column that gave way, a set or resized `width`,
  content past 360 px) is shortened like this:
  - typed values end in an ellipsis, chip and badge labels included;
  - custom content sits in a one-line box that ends inline content (text,
    chips) in an ellipsis; a block or flex layout inside the box is cut
    without one unless it truncates its own label (`min-width: 0` and
    `text-overflow: ellipsis`);
  - a list shows its first items (two in a grid) and a "+N" chip whose
    title names the rest; those items are not part of the cell's text.

  A cell cut short gives a pointer its text as the cell's title and shows
  its content unclipped over the cell on keyboard focus (Escape hides it).
  The cell's accessible name is its text: the whole value, except for the
  items behind a "+N". `editingCell` names the cell whose editor is open;
  the column's `cell` renders it with `editing: true`. With the default
  `layout: "inline"` it replaces the cell's content, outside the one-line
  box: lay one-line controls and their actions out in
  `.mtc-data-grid-editor`, where the first control takes the row's height
  less 4 px and focus rings are drawn inside each control. An editor taller
  than a row (a list box, a text area) takes `layout: "overlay"`: the cell
  keeps its value and the editor opens in a dialog anchored over the cell,
  at least 320 px wide, inside the window and portalled into the scope,
  with `.mtc-data-grid-editor` stacking the field over
  `.mtc-data-grid-editor-actions`; Tab stays inside it, and Escape or a
  press outside it calls `onEditCancel`. Either way the editor's controls
  hold the tab stop and their own keys (Escape on one that does not handle
  it calls `onEditCancel` too), and focus returns to the cell when the
  editor closes. `rowHref` puts one link per row on
  the primary column; `onNavigate` routes a plain click. Rows have one
  fixed height, so above 200 rows (`virtualize="auto"`) only the rows in
  view render: ten thousand rows stay under 1,500 DOM nodes.
  `onEndReached` fires once per page as the last rows scroll into a bounded
  viewport, including filling an underfilled viewport. Give the grid an
  explicit height, a bounded parent, or a CSS `max-height` cap on its root.
  Content-sized grids without a cap do not request pages automatically.
  Requests are deduplicated by `scrollKey`, `pagingKey` and loaded row count.
  `scrollKey` names the listing and resets its position. Optional `pagingKey`
  names a first-page or dataset generation using `Object.is` identity: for
  example, pass a cached first-page response object. A fresh first page can
  then retry pagination at the same row count without resetting scroll or
  column preferences. Keep that identity stable across appended pages and
  errors; merged rows, loading flags and error objects would re-arm requests
  without a new first page.
  A grid that owns vertical scrolling contains wheel motion at its edges.
  A content-sized grid lets vertical wheel and trackpad motion reach the
  page, even when its columns scroll horizontally.
  `stateKey` opts a logical grid into remembering resized column widths for
  this browser tab. Give different grids different keys; a grid without one
  keeps its widths only while mounted. Stored widths load after hydration.
  Pointer resizing belongs to the pointer that started it. A cancelled gesture
  restores its starting width without saving; unmounting or changing `stateKey`
  retires the gesture, so later pointer events cannot save stale widths.
  Pointer and keyboard resizing share width limits; dragging measures its starting
  width once and saves only on completion.
  Pass `totalRows` when known.
  `loading` shows skeleton rows or a
  loading-more row; `empty` replaces the default empty state; `rowProps`
  adds stable `data-*` hooks.
- `Tree`: stable IDs, selection, expansion, and keyboard navigation.
- `EmptyState`, `LoadingState`, `ErrorState`: shared bounded states.
  `ErrorState` also takes `error`, a typed `SourceError`, and then leads with
  product copy for its kind (for example "You don’t have access" for a 403)
  while the server's reason, Connect code and request id sit in a Details
  disclosure.
- `AccessDeniedState`, `SignedOutState`, `SessionExpiredState`,
  `NotFoundState`, `RateLimitedState` and `StaleState`: the access, session,
  availability and freshness states product UIs render in place of the scope
  that failed, so navigation and the rest of the page keep working.
  `SourceErrorState` picks the right one from a `SourceError`'s kind.

`Toolbar`, `Sidebar`, and `Inspector` do not own routing, fetching,
authentication, or permissions. `SplitPane` exposes a separator with ARIA
value metadata and supports arrows, Home, and End. `Tree` requires stable item
IDs and keeps expansion and selection controlled by the host.

Storybook includes:

- `Toolkit/Compositions/Workbenches/Object Workbench`
- `Toolkit/Compositions/Workbenches/Model Workbench`
- `Toolkit/Compositions/Workbenches/Database Explorer`
- `Toolkit/Compositions/Workbenches/View Table`

They demonstrate three-pane composition only; they contain no
application-specific, connector, credential, or SQL-execution semantics. The
database explorer composes the generic tree, panes, table presentation, tabs, inspector,
schema metadata, indexes, and query text surface around host-owned data. The
focused table viewer additionally demonstrates sorting, filtering, bounded
paging, column visibility, and row inspection without the surrounding explorer.

### Typed failures

`SourceError` (exported by every entry point) is a failed request with the
server's side of the story kept:

| Field | Meaning |
|---|---|
| `kind` | `unauthenticated`, `forbidden`, `not_found`, `rate_limited`, `unavailable`, `invalid` or `unknown` |
| `status` | HTTP status, when a response arrived |
| `code` | Connect error code in wire spelling (`permission_denied`) |
| `message` | The server's reason (`payroll:read scope required`), else `HTTP 503` |
| `requestId` | `x-request-id` / `request-id` from the response, else the id sent |
| `retryAfterMs` | `Retry-After`, as seconds or an HTTP date |

| Kind | State | Copy (en) |
|---|---|---|
| `unauthenticated` | `SessionExpiredState` (Continue renews; falls back to retry) | "Your session expired" |
| `forbidden` | `AccessDeniedState` | "You don’t have access" · the `resource`, or "Ask an owner for access." |
| `not_found` | `NotFoundState` | "Not found" · "{resource} doesn’t exist or was moved." |
| `rate_limited` | `RateLimitedState` | "Too many requests" · "Try again in 30 seconds." |
| `unavailable`, `invalid`, `unknown` | `ErrorState` with the typed error | "Service unavailable", "Request not accepted", "Unable to load" |

Every state keeps the server's reason, Connect code and request id in a
collapsed Details disclosure, takes `title`, `description` and `actions`
overrides, and renders its copy from the message catalog. `SignedOutState`
is for "no session at all"; a 401 mid-journey is `SessionExpiredState`,
which keeps the route and drafts. `StaleState` takes `lastUpdated` (and a
`now` for deterministic rendering) and has a `compact` form for showing
beside stale content rather than instead of it.

`sourceErrorFromResponse(res)` reads a Connect JSON error body (bounded) and
headers; `toSourceError(thrown)` maps errors from generated Connect clients
(numeric or string `code`, `rawMessage`, `metadata`), timeouts and network
failures. The Connect code decides the kind before the HTTP status does.

## Page templates

`src/templates/Pages.stories.tsx` (Storybook `Templates/Pages`) composes
eight whole pages from nothing but the toolkit entry: Object explorer,
Object view, Object type, Schema graph, Files, Operations, Storage and
Connect, inside one workspace frame (top bar, `NavRail`, page, `Inspector`,
status bar; a `Drawer` and a search icon on phones). Layout glue is utility
classes on `--mtc-*` tokens; every control, list, grid, graph and state is
a toolkit component, and `pageTemplates.test.ts` fails on any other import.
They carry dark and light baselines at 1440 px and 390 px, and browser tests
cover facet filtering, the selection preview, the palette, the phone
drawers and the file preview. `DESIGN.md` lists each layout.

## Product shell (`medallion-terminal-core/app`)

Every product UI (storage, tables, git, consoles) shares one frame and one
set of ports, so pages never call `fetch`, read `window.location` or build
their own header:

```tsx
import {
  ProductShell, createHistoryRouter, createHttpSessionPort, renewViaFrame,
  createProductFetch, requestTelemetry, useRoute,
} from 'medallion-terminal-core/app'

const router = createHistoryRouter()
const session = createHttpSessionPort({
  sessionUrl: '/auth/session',
  renew: () => renewViaFrame({ url: config.renewUrl }),
})
const telemetry = { record: event => beacon('/ui/telemetry', event) }
const productFetch = createProductFetch({ onRequest: requestTelemetry(telemetry) })

<ProductShell product={{ name: 'Storage', icon: 'bucket' }} router={router}
  session={session} telemetry={telemetry} nav={nav} search={search}
  operations={uploads}>
  <Pages />
</ProductShell>
```

- **Frame.** A 44 px top bar (product, `scope` switcher, a search trigger
  opening the `CommandPalette` with Ctrl/⌘ K, `actions`, the account menu
  with Sign out), the `NavRail` (collapsible; a drawer below 768 px), the
  page, an optional `inspector` (a bottom sheet on phones), a 24 px `status`
  bar only when `status` is set, toasts (`useToast` works inside; they stack
  above the status bar and the tray) and the `OperationsTray`. The rail
  marks the item whose path best matches the location unless `activeNavId`
  is given. Rail and inspector widths are the `--mtc-rail-width` and
  `--mtc-inspector-width` tokens, shared with `Sidebar` and `Inspector`.
- **Router port.** `Router` has `location`, `navigate`, `back`,
  `subscribe` and `href`. `createHistoryRouter({ base })` uses the History
  API; `createMemoryRouter(path)` serves tests, stories and frames; a host
  framework can adapt its own router. `useRoute(routes)` matches a route
  table (`'/b/:bucket/f/*path'`) with typed params (`RouteParams`),
  `matchPath` and `buildPath` convert both ways, and `RouterLink` renders an
  anchor that routes in place on a plain click.
  History and memory routers also identify individual entries through
  `RouterLocation.entryKey`. Replacing an entry keeps its key and the
  caller's history state; pushing creates a new key. A primitive host history
  state is left untouched and uses location-based restoration instead.
  `ProductShell` remembers its main scroll owner and nested grids by entry,
  including both axes, Back/Forward and refresh. A new entry starts at the
  top, except after an in-page `#anchor` link, which keeps the browser's
  scroll. Selection-only URL updates
  should replace the entry; a grid's `scrollKey` still resets a changed
  listing. UI positions are kept in bounded session storage (50 entries,
  100 owners per entry), with no effect on backend state.

  Hosts with their own shell can use the same DOM-free scope:

  ```tsx
  const mainRef = useRef<HTMLElement>(null)
  <ScrollRestorationProvider storageKey={locationKey} href={href} mainRef={mainRef}>
    <main ref={mainRef}>...</main>
  </ScrollRestorationProvider>
  ```

  Import it from `/toolkit` or `/app`. `mainRef` accepts the host's existing
  `RefObject<HTMLElement | null>` without replacing it. Use a history-entry
  key when available, otherwise pathname plus the listing's search state;
  omit selection-only replacements from a host adapter's location key.
  Optional `href` is the entry's pathname, search and hash: a new entry that
  changes only the fragment keeps the browser's scroll, and Back returns to
  the earlier position.
  Pending restoration follows asynchronous content for up to ten seconds,
  then keeps the reachable offset. Wheel, touch, pointer or keyboard input
  cancels it immediately. Blocked or full browser storage leaves scrolling
  usable. Old package versions ignore the presentation-only stored entries,
  so rollback needs no data migration.
- **Session port.** `SessionPort` has `load`, `renew`, `signIn` and an
  optional `signOut`. `createHttpSessionPort` reads `/auth/session`
  (`authenticated`, `subject`, `displayName`, `workspaceId`, `expiresAt`,
  `signInUrl`, snake or camel case). `renewViaFrame` renews in a hidden
  same-site frame through the Terminal's launch URL: the product callback
  sets the fresh cookie and its `/auth/renewed` page posts
  `mtc:session-renewed` (`SESSION_RENEWED`) to the parent; no new
  credential. The shell renews a minute before `expiresAt` and after any
  401 (wire `useProductShell().session.reportUnauthenticated` to
  `createProductFetch({ onUnauthenticated })`), never polls, and runs no
  timer while the page is hidden. A failed renewal keeps the page mounted
  under a "session expired" dialog; Continue renews or leaves for sign-in
  with the current path as `return_to`. Signed-out users see
  `SignedOutState`, with Sign in only when the port has somewhere to go
  (`canSignIn`; `signIn` returns false otherwise). A session check that
  fails for any other reason (no endpoint, 5xx, network) is an `ErrorState`
  with Retry, never "signed out". Omit `session` when there is no sign-in:
  no account slot, no Sign out, no signed-out or expired states, no renewal
  timers, and a 401 renders as an error with Retry.
- **Telemetry port.** `TelemetryPort.record` receives `navigation`,
  `request` (method, path without its query, status, code, request id,
  duration; from `requestTelemetry(port)` on the product fetch) and
  `session` summaries. No bodies, no third-party collector.
- **Embed.** `mode="embed"` draws only the page for a host frame and speaks
  a versioned handshake with the allow-listed `embedOrigins` (the referrer
  must match; nothing is posted to `*`): the product posts `mtc:ready`,
  `mtc:resize` (content height), `mtc:navigated` and `mtc:session-expired`;
  the host may send `mtc:init` (theme, locale, time zone) and `mtc:navigate`
  (an app path). `createEmbedChannel` and `parseEmbedHostMessage` implement
  it.
- **`OperationsTray`**: long-running `Operation`s (uploads, ingests,
  transactions, workflow runs) with status, progress, Cancel, Retry and
  Dismiss, a summary header, polite announcements of finished work, and a
  bottom sheet on phones that starts collapsed to its summary bar (under the
  inspector sheet, above the status bar); `placement="inline"` renders it in
  a page.
- **`useResource`**: the cached read product pages build on, instead of a
  query library (no peer dependency):

  ```tsx
  const { data, error, status, validating, refresh, mutate } =
    useResource(['objects', bucket, prefix], signal =>
      productFetch(`/api/objects?${query}`, { signal }).then(ensureOk).then(r => r.json()),
      { staleTimeMs: 30_000 })
  ```

  Every component that asks for a key (a string, or parts serialised in
  order) shares its data and one request; a read nobody waits for any more
  is aborted; failures are typed `SourceError`s (render them with
  `SourceErrorState`); cached data shows at once and is revalidated in the
  background when older than `staleTimeMs` (`status` stays `success`,
  `validating` is true); `refreshIntervalMs` polls only while the page is
  visible, and stale data reloads when the page comes back
  (`revalidateOnVisible`). `mutate` sets data after a write (a response to
  an older read is then ignored), `useResourceCache().invalidate(match)`
  reloads the matching keys on screen, and `null` as the key waits. One
  cache serves the page unless `ResourceCacheProvider` scopes one
  (`createResourceCache({ maxEntries })`; unread entries beyond the bound
  are dropped oldest first). A loader that throws before returning a promise
  settles like an asynchronous failure: loading ends and `refresh` can retry.

## Host integration

### Generic intents

`Dashboard` accepts `onIntent`. Components emit:

```ts
type TerminalIntent =
  | { type: 'object.open'; objectId: string; mode?: string }
  | { type: 'object.select'; objectId: string }
  | {
      type: 'command.invoke'
      commandId: string
      objectIds?: string[]
      params?: Record<string, unknown>
    }
```

Custom widgets can call `useDashboard().emitIntent?.(intent)`. The optional
form keeps consumer-authored legacy context values compatible. Emission is a
message only; Terminal Core does not authorize, route, or execute the host
operation.

## Migration notes

### Scoped widget registries

Legacy registration remains unchanged:

```tsx
registerWidget('custom_widget', CustomWidget)
<Dashboard template={template} />
```

For isolation:

```tsx
const registry = createWidgetRegistry()
registry.register('custom_widget', CustomWidget)

<Dashboard template={template} registry={registry} />
```

Each instance has independent mutable state. Built-ins are included by default;
pass `{ includeBuiltIns: false }` only for a deliberately closed registry.
Dashboard rendering and template validation use the supplied registry.
Instance registration never mutates the process-global registry.

No migration is required for existing `registerWidget()` consumers. Adopt an
instance registry only when a host needs per-workspace or per-surface
isolation.

### Object-aware file entries

`FileBrowserEntry` remains compatible with path-only listings and adds:

```ts
interface FileBrowserEntry {
  id?: string
  kind?: string
  name?: string
  size_bytes?: number
  content_type?: string
  modified_at?: string
  path?: string
  is_container?: boolean
  capabilities?: string[]
  symlink_target_id?: string
}
```

Identity precedence is `id`, legacy `object_id`, authoritative `path`, then
derived parent path plus `name`. Semantic `kind` and informative
`content_type` take precedence over filename extensions. Extensions remain a
fallback for old entries with no semantic metadata or generic
`application/octet-stream`.

`symlink_target_id` is presentation metadata only. Terminal Core does not
resolve links. Capabilities and the unresolved target are forwarded as
first-class asset-reference fields but are not interpreted as authorization.

No migration is required for path-only backends. Add `id` when a stable host
object identity is available; keep `path` and `name` for storage navigation
and URLs.

### File browser extension points

The `file_browser` widget lists entries in a `DataGrid` and previews them
with `FilePreview`. Hosts customise it by registering a wrapper that passes
`FileBrowserExtensions`, never by rewriting its DOM:

```tsx
registry.register('file_browser', props => (
  <FileBrowser
    {...props}
    entryIcon={entry => <FileTypeIcon entry={entry} />}
    entryHref={(entry, path) => `/b/${bucket}/f/${path}`}
    selection="multi"
    onSelectionChange={entries => setSelected(entries)}
    contextActions={(entry, path) => [{ id: 'rename', label: 'Rename', onSelect: () => rename(path) }]}
    onOpen={(entry, path) => (entry.kind === 'folder' ? false : openFile(path))}
  />
))
```

- `entryIcon`: the leading icon (a folder or file glyph by default).
- `entryHref`: one link per row on the name; with `onOpen`, a plain click is
  handed to it.
- `selection`, `selectedIds`, `onSelectionChange`: none, single (default) or
  multi with ranges.
- `contextActions`: right-click, the Menu key or Shift+F10.
- `onOpen`: Enter, double-click or a plain click on the link; return `true`
  to replace the built-in behaviour (enter folders, preview or download).

Stable hooks for styling and tests are data attributes, not class names:
`data-mtc-file-browser` (with `data-mtc-path` and `data-mtc-view`) on the
root, `data-mtc-part` on `toolbar`, `list`, `gallery`, `preview` and
`upload-dialog`, and `data-mtc-entry-kind` (`folder` or `file`),
`data-mtc-entry-id` and `data-mtc-entry-path` on every row and tile. The
payload and options contracts are unchanged.

## Accessibility and validation

- Every interactive surface has a keyboard path and visible focus treatment.
- Escape closes dismissible layers.
- Dialog and drawer focus is trapped and restored.
- Disabled and loading actions cannot submit.
- Responsive panes stack on narrow viewports.
- High contrast and reduced motion are first-class scoped presentations.
- No component renders unsafe arbitrary HTML.
- Storybook play tests cover overlay focus, dismissal, menus, popovers, tabs,
  tree navigation, split-pane resizing, disabled/loading actions, themes,
  densities, host intents, and scoped registries.

Run the repository-defined full gate with:

```bash
flox activate -- make validate
```

`make test-browser` runs behavior checks against development Storybook;
`make test-performance` runs the separate, unsharded timing phase. The full
gate runs both (CI schedules behavior shards and timing independently). It
builds a fresh, isolated production catalog for the single-worker timing
phase. Only that phase disables Storybook's development React mode and
DOM-scanning debug highlighter. Hidden source maps verify the actually
loaded preview's DataGrid, production React and JSX chunks after capture.
The accessibility addon, render readiness barrier, tracing, 10,001 rows,
wheel input and 50 ms Chromium ceiling stay enabled. Vitest, visual checks
and the normal built catalog retain their development mode and highlighter.
The production catalog uses Storybook's supported
[`features.developmentModeForBuild`](https://storybook.js.org/docs/api/main-config/main-config-features#developmentmodeforbuild)
and [`features.highlight`](https://storybook.js.org/docs/api/main-config/main-config-features#highlight)
settings. This qualifies the production-built Storybook harness; it does
not qualify development Storybook at 50 ms or establish an application
speedup. No library or application option changes.

Every browser launches with `LD_AUDIT` removed from its environment. `flox
activate` sets it to Flox's loader-audit library: Firefox content processes
that inherit it intermittently die on SIGSEGV during page creation
("browserContext.newPage: Target crashed"), and a stock browser looking for a
library its host lacks would be handed the environment's Nix build, linked
against a newer glibc. Chromium and WebKit are Playwright's stock builds on the
host's libraries. On Linux x86-64, Firefox is nixpkgs' copy of Playwright's
Firefox build from the Flox environment. It loads PulseAudio's client library
and FFmpeg's H.264 and AAC decoders from the same nixpkgs revision, in
directories only Firefox's launch environment sees, and plays into a private
null sink (`scripts/browser-audio`) that Playwright starts and stops with the
phase, so audio-only media plays on hosts without a sound server. Every
project shares the global worker limit, and `PLAYWRIGHT_PROJECTS` selects
projects (public CI leaves WebKit out).

For a focused timing run, set the same phase flag explicitly:

```bash
STORYBOOK_PERFORMANCE_PHASE=1 flox activate -- pnpm exec playwright test --grep @performance --workers 1 --retries 0
```
