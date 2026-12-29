// Styles
import './index.css'

// Application UI toolkit
export * from './foundations'
export * from './components'
export * from './workbench'
export * from './objects'
export * from './files'

// Core
export { Dashboard } from './core/Dashboard'
export type { DashboardProps, DashboardTemplateTrust, DashboardTheme } from './core/Dashboard'
export { MultiDashboard, useTabFromUrl } from './core/MultiDashboard'
export { DashboardContext, useDashboard } from './core/DashboardContext'
export {
  AssetOpenProvider,
  useAssetOpen,
  assetMimeMatches,
  assetKindMatches,
  assetApplicationSupports,
  normalizeAssetOpenResolution,
  defaultAssetOpenDecision,
} from './core/AssetOpen'
export type {
  AssetOpenIntent,
  AssetReference,
  AssetOpenRequest,
  AssetApplication,
  AssetOpenResolution,
  ResolveAssetIntent,
  AssetOpenFallbacks,
  AssetAppRendererProps,
  AssetAppRenderer,
  AssetRendererRegistry,
  AssetApplicationFrameProps,
  AssetApplicationFrame,
  AssetOpenPreferenceSelection,
  AssetOpenPreferenceChange,
  SaveAssetOpenPreference,
  AssetOpenErrorHandler,
  AssetOpenContextValue,
  AssetOpenProviderProps,
  AssetOpenDecision,
} from './core/AssetOpen'
export {
  createWidgetRegistry,
  getWidget,
  registerWidget,
  BUILTIN_KEYS,
} from './core/WidgetRegistry'
export type {
  CreateWidgetRegistryOptions,
  WidgetComponent,
  WidgetRegistry,
} from './core/WidgetRegistry'
export type { TerminalIntent, TerminalIntentHandler } from './core/TerminalIntent'
export { ErrorBoundary } from './core/ErrorBoundary'
export type { PaletteSuggest, PaletteSuggestion } from './core/CommandPalette'
export { ShortcutsOverlay } from './core/ShortcutsOverlay'
export { saveView, loadView, listViews, deleteView } from './core/savedViews'
export {
  resolveSource,
  interpolate,
  buildGenerateUrl,
  buildGenerateRequest,
  buildSubmitActionUrl,
  buildActionRequest,
  buildWatchActionUrl,
  buildActionWatchRequest,
  newClientRequestId,
} from './core/resolveSource'
export { applyActions } from './core/applyActions'
export { readCtxFromUrl, writeCtxToUrl } from './core/urlState'
export { getNested } from './core/getNested'
export { evaluateAlert, canParsePredicate } from './core/alerts'
export { validateTemplate, BUILTIN_COMPONENTS } from './core/validateTemplate'
export type {
  ValidateTemplateOptions,
  ValidationIssue,
  ValidationSeverity,
} from './core/validateTemplate'
export {
  validateTemplateTrust,
  DEFAULT_UNTRUSTED_TEMPLATE_POLICY,
  DEFAULT_SENSITIVE_TEMPLATE_HEADERS,
  DEFAULT_IFRAME_SANDBOX,
  DEFAULT_IFRAME_SANDBOX_DISALLOWED_TOKENS,
} from './core/templateSecurity'
export type {
  TemplateTrustPolicy,
  TemplateSecurityIssue,
  TemplateSecuritySeverity,
  IframeSandboxPolicy,
} from './core/templateSecurity'
export { buildSnapshot, isStaticTemplate, widgetSnapshotKey } from './core/snapshot'

// Widgets
export { Timeseries } from './widgets/Timeseries'
export { Candlestick } from './widgets/Candlestick'
export { DataTable } from './widgets/DataTable'
export { Metric } from './widgets/Metric'
export { Text } from './widgets/Text'
export { Conversation } from './widgets/Conversation'
export type { ConversationMode, ConversationOptions } from './widgets/ConversationImpl'
export { Prompt } from './widgets/Prompt'
export { Gauge } from './widgets/Gauge'
export { Distribution } from './widgets/Distribution'
export { Heatmap } from './widgets/Heatmap'
export { Events } from './widgets/Events'
export { Catalog } from './widgets/Catalog'
export { AssetCatalog } from './widgets/AssetCatalog'
export { ObjectView } from './widgets/ObjectView'
export { CodeBrowser } from './widgets/CodeBrowser'
export { RecordGrid } from './widgets/RecordGrid'
export { RecordBoard } from './widgets/RecordBoard'
export { RecordCalendar } from './widgets/RecordCalendar'
export { RecordForm } from './widgets/RecordForm'
export { ActionForm } from './widgets/ActionForm'
export { OrderBook } from './widgets/OrderBook'
export { DepthChart } from './widgets/DepthChart'
export { PairedGrid } from './widgets/PairedGrid'
export { Trade } from './widgets/Trade'
export { Ticker } from './widgets/Ticker'
export { VolumeProfile } from './widgets/VolumeProfile'
export { StatStrip } from './widgets/StatStrip'
export { BarChart } from './widgets/BarChart'
export { Scatter } from './widgets/Scatter'
export { Clock } from './widgets/Clock'
export { Treemap } from './widgets/Treemap'
export { Image } from './widgets/Image'
export { Iframe } from './widgets/Iframe'
export { Histogram } from './widgets/Histogram'
export { Section } from './widgets/Section'
export { AreaChart } from './widgets/AreaChart'
export { Slider } from './widgets/Slider'
export { Select } from './widgets/Select'
export { Boxplot } from './widgets/Boxplot'
export { Radar } from './widgets/Radar'
export { Dag } from './widgets/Dag'
export { GeoMap } from './widgets/GeoMap'
export type { GeoMapOptions } from './widgets/GeoMap'
export { MediaGallery } from './widgets/MediaGallery'
export { MultiSelect } from './widgets/MultiSelect'
export { Json } from './widgets/Json'
export { Sparkline } from './widgets/Sparkline'
export { ActionLog } from './widgets/ActionLog'
export { AlertLog } from './widgets/AlertLog'
export { Tape } from './widgets/Tape'
export { FileBrowser } from './widgets/FileBrowser'
export type { FileBrowserExtensions, FileBrowserProps } from './widgets/FileBrowser'
export {
  fileEntryIdentity,
  isFolder as isFileBrowserContainer,
  isNativePreviewKind,
  previewKind as filePreviewKind,
} from './widgets/fileBrowserHelpers'
export type { FileBrowserEntry, PreviewKind as FilePreviewKind } from './widgets/fileBrowserHelpers'
export {
  normalizeAssetCatalog,
  normalizeObject,
  normalizeGraph,
  normalizeRepository,
} from './widgets/platformShapes'
export {
  normalizeRecordSet,
  applyRecordView,
  findRecordView,
  initialRecordValues,
  changedRecordValues,
  isRecordFieldEditable,
  recordChoiceColor,
  recordMatchesFilter,
  recordDateKey,
  recordTitle,
  recordValueLabel,
} from './widgets/recordShapes'
export type {
  RecordSetData,
  RecordFieldData,
  RecordFieldType,
  RecordChoiceData,
  WorkRecordData,
  RecordViewData,
  RecordViewType,
  RecordSortData,
  RecordFilterData,
  RecordCapabilitiesData,
} from './widgets/recordShapes'
export {
  normalizeActionForm,
  initialActionValues,
  validateActionValues,
  actionParams,
} from './widgets/actionFormShape'
export type {
  ActionFormData,
  ActionField,
  ActionFieldType,
  ActionChoice,
} from './widgets/actionFormShape'
export {
  normalizeOrderBook,
  cumulativeDepth,
  mirrorOutcomeOrderBook,
  simulateOrderBookSweep,
} from './widgets/orderBookShape'
export type {
  OrderBookData,
  OrderLevelData,
  OrderLevelVenueSlice,
  OrderBookOutcomeSide,
  OrderBookViewMode,
  OrderBookPriceUnit,
  OrderBookSweepVenueSplit,
  OrderBookSweepResult,
  DepthPoint,
} from './widgets/orderBookShape'
export {
  normalizeGeoData,
  geoBounds,
  geoFeatureContext,
  geoFeatureLabel,
} from './widgets/geoShape'
export type {
  GeoPosition,
  GeoGeometry,
  GeoFeatureData,
  GeoFeatureCollection,
  GeoBounds,
} from './widgets/geoShape'
// Keep the public preset literals and resolver together. The full provider
// contract and trusted archive bindings stay outside this package.
export {
  BASEMAP_PRESETS,
  BASEMAP_PRESET_IDS,
  isBasemapPresetId,
  normalizeBasemap,
  basemapNetworkUrls,
  basemapStyle,
} from './maps/basemaps'
export type {
  BasemapPresetDefinition,
  BasemapPresetId,
  PresetBasemapConfig,
  StyleBasemapConfig,
  RasterBasemapConfig,
  BasemapConfig,
  NormalizedAnalyticalBasemap,
  NormalizedStyleBasemap,
  NormalizedRasterBasemap,
  NormalizedBasemap,
  MapLibreBasemapStyle,
} from './maps/basemaps'
export {
  normalizeMediaLibrary,
  sortMediaItems,
  filterMediaItems,
  groupMediaItems,
  safeMediaUrl,
  formatMediaDuration,
  formatMediaDate,
} from './widgets/mediaShape'
export type {
  MediaKind,
  MediaGroupMode,
  MediaItemData,
  MediaCollectionData,
  MediaLibraryData,
  MediaFilter,
  MediaGroup,
} from './widgets/mediaShape'
export type {
  ConversationMessageKind,
  ConversationParticipantData,
  ConversationAttachmentData,
  ConversationReactionData,
  ConversationMessageData,
  ConversationData,
} from './widgets/conversationShape'
export type {
  AssetCatalogData,
  AssetCatalogItem,
  ObjectData,
  ObjectProperty,
  ObjectLink,
  ObjectAction,
  GraphData,
  GraphNodeData,
  GraphEdgeData,
  RepositoryData,
  RepositoryEntryData,
  RepositoryEntryKind,
  RepositoryFileData,
} from './widgets/platformShapes'
export { WidgetShell } from './core/WidgetShell'
export { Placeholder } from './core/Placeholder'
export { WidgetSkeleton, Empty } from './core/WidgetStates'
export { SEMANTIC, PALETTE, resolveColor } from './widgets/colors'
export { abbreviateAxis, formatCompact, formatStat, formatTimestamp, formatPercent, formatCurrency, formatBps } from './widgets/format'
export { HoverContext, HoverProvider, useHover } from './core/HoverContext'
export { NowContext, NowProvider, useNow } from './core/NowContext'

// BI export / embedding surface
export {
  exportView,
  downloadView,
  viewRowCount,
  exportFilename,
} from './export/exportView'
export type { ExportableView, ExportFormat, FlatTable, Cell } from './export/exportView'
export { flatten } from './export/flatten'
export {
  toCsv,
  toJson,
  toNdjson,
  toParquet,
  csvEscape,
  serializeText,
  MIME,
  EXTENSION,
} from './export/serializers'
export { ExportMenu } from './export/ExportMenu'
export type { ExportMenuProps } from './export/ExportMenu'
export { EmbedView } from './embed/EmbedView'
export type { EmbedViewProps } from './embed/EmbedView'
export { parseEmbedConfig, buildEmbedUrl } from './embed/embedConfig'
export type { EmbedConfig, EmbedTheme } from './embed/embedConfig'
export {
  buildBiDescriptor,
  descriptorToJson,
  connectionFields,
} from './bi/connector'
export type {
  BiConnectorDescriptor,
  BiTable,
  BiColumn,
  BiParam,
  BiProtocol,
  BiColumnType,
  BiShape,
  SourceLike,
  BuildDescriptorOptions,
} from './bi/connector'

// Typed transport failures
export {
  SourceError,
  describeSourceError,
  isSourceError,
  parseRetryAfter,
  responseRequestId,
  sourceErrorFromResponse,
  sourceErrorKindForCode,
  sourceErrorKindForStatus,
  toSourceError,
} from './core/sourceError'
export type { SourceErrorInit, SourceErrorKind } from './core/sourceError'

// Hooks
export { useDataSource } from './hooks/useDataSource'
export { useBreakpoint } from './hooks/useBreakpoint'
export { useAnimatedNumber } from './hooks/useAnimatedNumber'
export {
  useWatchAction,
  isTerminalStatus,
  isNonTerminalStatus,
  type ActionUpdate,
} from './hooks/useWatchAction'
export { useSubmitAction } from './hooks/useSubmitAction'
export type { SubmitActionInput, SubmitActionReply } from './hooks/useSubmitAction'

// Types
export type { Template, Context, WidgetConfig, WidgetAlert, TemplateShortcut, DataSource, WidgetProps } from './types/template'
export type { DataSourceState } from './hooks/useDataSource'
export type { WidgetAction, DispatchOptions, DashboardContextValue, DashboardEvent, EmitEvent, ActionLogEntry, AlertLogEntry } from './core/DashboardContext'
export type { Breakpoint } from './hooks/useBreakpoint'

// Proto-derived JSON types — for backend implementers.
// Friendlier hand-rolled types above are the framework's primary API;
// these are the exact wire shapes for backends that want them.
export type * from './proto'
