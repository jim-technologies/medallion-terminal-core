export interface OrderLevelVenueSlice {
  venueId: string
  venueLabel?: string
  size: number
  colorToken?: string
}

export interface OrderLevelData {
  price: number
  size: number
  venues?: OrderLevelVenueSlice[]
}

export type OrderBookOutcomeSide = 'yes' | 'no'
export type OrderBookViewMode = 'ladder' | 'split' | 'depth'
export type OrderBookPriceUnit = 'quote' | 'cents'

export interface OrderBookData {
  bids: OrderLevelData[]
  asks: OrderLevelData[]
  mid?: number
  spread?: number
  venue?: string
  venues?: string[]
  outcomeSide?: OrderBookOutcomeSide
  viewMode?: OrderBookViewMode
  priceUnit?: OrderBookPriceUnit
}

export interface DepthPoint {
  price: number
  side: 'bid' | 'ask'
  cumulative: number
}

export interface OrderBookSweepVenueSplit {
  venueId: string
  venueLabel?: string
  colorToken?: string
  filledSize: number
  notional: number
  vwap: number
  sharePct: number
}

export interface OrderBookSweepResult {
  side: 'buy' | 'sell'
  targetSize: number
  filledSize: number
  unfilledSize: number
  vwap: number
  worstPrice: number
  referenceMid: number
  slippageBps: number
  notional: number
  levelsConsumed: number
  venueSplits: OrderBookSweepVenueSplit[]
}

// One normalizer shared by the ladder and cumulative-depth projections.
// Canonical payloads use {price, size}; [price, size] tuples are accepted as
// a practical adapter for exchange APIs. Duplicate price levels are folded so
// both projections always agree on cumulative liquidity, preserving per-venue
// slices when multi-venue books are provided.
export function normalizeOrderBook(data: unknown): OrderBookData | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const value = data as Record<string, unknown>
  const bids = parseLevels(value.bids, 'bid')
  const asks = parseLevels(value.asks, 'ask')
  if (bids.length === 0 && asks.length === 0) return null

  const mid = finiteNumber(value.mid)
  const spread = finiteNumber(value.spread)
  const explicitVenues = parseVenueIds(value.venues)
  const derivedVenues = explicitVenues ?? collectLevelVenueIds(bids, asks)
  const outcomeSide = parseOutcomeSide(value.outcomeSide)
  const viewMode = parseViewMode(value.viewMode)
  const priceUnit = parsePriceUnit(value.priceUnit)

  return {
    bids,
    asks,
    ...(mid !== undefined && { mid }),
    ...(spread !== undefined && { spread }),
    ...(typeof value.venue === 'string' && value.venue !== '' && { venue: value.venue }),
    ...(derivedVenues !== undefined && { venues: derivedVenues }),
    ...(outcomeSide !== undefined && { outcomeSide }),
    ...(viewMode !== undefined && { viewMode }),
    ...(priceUnit !== undefined && { priceUnit }),
  }
}

export function cumulativeDepth(
  book: OrderBookData,
  maxLevels = 100,
  mode: 'size' | 'notional' = 'size',
): DepthPoint[] {
  const cap = Number.isFinite(maxLevels)
    ? Math.max(1, Math.floor(maxLevels))
    : 100

  let bidTotal = 0
  const bidsNearToFar = book.bids.slice(0, cap).map(level => {
    bidTotal += depthValue(level, mode)
    return { price: level.price, side: 'bid' as const, cumulative: bidTotal }
  })

  let askTotal = 0
  const asks = book.asks.slice(0, cap).map(level => {
    askTotal += depthValue(level, mode)
    return { price: level.price, side: 'ask' as const, cumulative: askTotal }
  })

  // Plot prices left→right. Bids are stored best→worse, so reverse only the
  // output ordering; cumulative values remain measured outward from mid.
  return [...bidsNearToFar.reverse(), ...asks]
}

// Exact binary prediction-market YES/NO book inversion (p' = 100 - p).
// A resting YES bid at p is economically a NO ask at 100 - p, and a resting
// YES ask at p is a NO bid at 100 - p. Spread stays invariant; mid inverts.
export function mirrorOutcomeOrderBook(
  book: OrderBookData,
  side: OrderBookOutcomeSide,
): OrderBookData {
  const currentSide: OrderBookOutcomeSide = book.outcomeSide ?? 'yes'
  if (currentSide === side) {
    return {
      ...book,
      bids: book.bids.map(cloneLevel),
      asks: book.asks.map(cloneLevel),
      ...(book.venues !== undefined && { venues: [...book.venues] }),
      outcomeSide: side,
    }
  }

  const invertedBids = book.asks
    .map(level => invertLevelPrice(level))
    .sort((a, b) => b.price - a.price)
  const invertedAsks = book.bids
    .map(level => invertLevelPrice(level))
    .sort((a, b) => a.price - b.price)

  return {
    ...book,
    bids: invertedBids,
    asks: invertedAsks,
    ...(book.mid !== undefined && { mid: invertCentsPrice(book.mid) }),
    ...(book.venues !== undefined && { venues: [...book.venues] }),
    outcomeSide: side,
  }
}

// Simulates sweeping resting liquidity across one side of a single- or
// multi-venue book, returning blended VWAP, directional slippage vs mid in
// bps, quote notional, fill completion, and pro-rata per-venue splits.
export function simulateOrderBookSweep(
  book: OrderBookData,
  side: 'buy' | 'sell',
  targetSize: number,
): OrderBookSweepResult {
  const target = Number.isFinite(targetSize) && targetSize > 0 ? targetSize : 0
  const levels = side === 'buy' ? book.asks : book.bids
  const unitFactor = book.priceUnit === 'cents' ? 0.01 : 1

  const bestBid = book.bids[0]?.price
  const bestAsk = book.asks[0]?.price
  const referenceMid =
    book.mid !== undefined && Number.isFinite(book.mid) && book.mid > 0
      ? book.mid
      : bestBid !== undefined && bestAsk !== undefined
        ? (bestBid + bestAsk) / 2
        : levels[0]?.price ?? 0

  let remaining = target
  let filledSize = 0
  let weightedPrice = 0
  let notional = 0
  let worstPrice = 0
  let levelsConsumed = 0

  interface VenueAccum {
    venueId: string
    venueLabel?: string
    colorToken?: string
    filledSize: number
    weightedPrice: number
    notional: number
  }
  const byVenue = new Map<string, VenueAccum>()

  for (const level of levels) {
    if (remaining <= 1e-12) break
    if (!Number.isFinite(level.size) || level.size <= 0) continue
    const take = Math.min(remaining, level.size)
    if (take <= 0) continue

    levelsConsumed += 1
    filledSize += take
    weightedPrice += take * level.price
    notional += take * level.price * unitFactor
    worstPrice = level.price

    if (level.venues && level.venues.length > 0) {
      const sliceSum = level.venues.reduce((sum, s) => sum + (s.size > 0 ? s.size : 0), 0)
      if (sliceSum > 0) {
        for (const slice of level.venues) {
          if (slice.size <= 0) continue
          const vTake = take * (slice.size / sliceSum)
          const existing = byVenue.get(slice.venueId)
          if (existing) {
            existing.filledSize += vTake
            existing.weightedPrice += vTake * level.price
            existing.notional += vTake * level.price * unitFactor
            if (!existing.venueLabel && slice.venueLabel) existing.venueLabel = slice.venueLabel
            if (!existing.colorToken && slice.colorToken) existing.colorToken = slice.colorToken
          } else {
            byVenue.set(slice.venueId, {
              venueId: slice.venueId,
              ...(slice.venueLabel !== undefined && { venueLabel: slice.venueLabel }),
              ...(slice.colorToken !== undefined && { colorToken: slice.colorToken }),
              filledSize: vTake,
              weightedPrice: vTake * level.price,
              notional: vTake * level.price * unitFactor,
            })
          }
        }
      }
    } else if (book.venue) {
      const existing = byVenue.get(book.venue)
      if (existing) {
        existing.filledSize += take
        existing.weightedPrice += take * level.price
        existing.notional += take * level.price * unitFactor
      } else {
        byVenue.set(book.venue, {
          venueId: book.venue,
          filledSize: take,
          weightedPrice: take * level.price,
          notional: take * level.price * unitFactor,
        })
      }
    }

    remaining -= take
  }

  const unfilledSize = remaining <= 1e-12 ? 0 : remaining
  const vwap = filledSize > 0 ? weightedPrice / filledSize : 0
  const slippageBps =
    filledSize > 0 && referenceMid > 0
      ? ((side === 'buy' ? vwap - referenceMid : referenceMid - vwap) / referenceMid) * 10000
      : 0

  const venueSplits: OrderBookSweepVenueSplit[] = Array.from(byVenue.values())
    .sort((a, b) => b.filledSize - a.filledSize)
    .map(v => ({
      venueId: v.venueId,
      ...(v.venueLabel !== undefined && { venueLabel: v.venueLabel }),
      ...(v.colorToken !== undefined && { colorToken: v.colorToken }),
      filledSize: v.filledSize,
      notional: v.notional,
      vwap: v.filledSize > 0 ? v.weightedPrice / v.filledSize : 0,
      sharePct: filledSize > 0 ? (v.filledSize / filledSize) * 100 : 0,
    }))

  return {
    side,
    targetSize: target,
    filledSize,
    unfilledSize,
    vwap,
    worstPrice,
    referenceMid,
    slippageBps,
    notional,
    levelsConsumed,
    venueSplits,
  }
}

function depthValue(level: OrderLevelData, mode: 'size' | 'notional'): number {
  return mode === 'notional' ? level.price * level.size : level.size
}

function cloneLevel(level: OrderLevelData): OrderLevelData {
  return {
    price: level.price,
    size: level.size,
    ...(level.venues !== undefined && {
      venues: level.venues.map(slice => ({ ...slice })),
    }),
  }
}

function invertCentsPrice(price: number): number {
  const inverted = Number((100 - price).toFixed(6))
  return inverted <= 0 ? 0 : inverted
}

function invertLevelPrice(level: OrderLevelData): OrderLevelData {
  return {
    price: invertCentsPrice(level.price),
    size: level.size,
    ...(level.venues !== undefined && {
      venues: level.venues.map(slice => ({ ...slice })),
    }),
  }
}

interface AggregatedLevel {
  size: number
  venues: Map<string, OrderLevelVenueSlice> | null
}

function parseLevels(raw: unknown, side: 'bid' | 'ask'): OrderLevelData[] {
  if (!Array.isArray(raw)) return []
  const aggregated = new Map<number, AggregatedLevel>()
  for (const entry of raw) {
    const parsed = parseLevel(entry)
    if (!parsed) continue
    const existing = aggregated.get(parsed.price)
    if (!existing) {
      let venueMap: Map<string, OrderLevelVenueSlice> | null = null
      if (parsed.venues && parsed.venues.length > 0) {
        venueMap = new Map()
        for (const slice of parsed.venues) {
          mergeVenueSlice(venueMap, slice)
        }
      }
      aggregated.set(parsed.price, { size: parsed.size, venues: venueMap })
    } else {
      existing.size += parsed.size
      if (parsed.venues && parsed.venues.length > 0) {
        if (!existing.venues) existing.venues = new Map()
        for (const slice of parsed.venues) {
          mergeVenueSlice(existing.venues, slice)
        }
      }
    }
  }
  return Array.from(aggregated, ([price, acc]): OrderLevelData => ({
    price,
    size: acc.size,
    ...(acc.venues && acc.venues.size > 0 && { venues: Array.from(acc.venues.values()) }),
  })).sort((a, b) => (side === 'bid' ? b.price - a.price : a.price - b.price))
}

function mergeVenueSlice(
  target: Map<string, OrderLevelVenueSlice>,
  slice: OrderLevelVenueSlice,
): void {
  const existing = target.get(slice.venueId)
  if (!existing) {
    target.set(slice.venueId, { ...slice })
    return
  }
  existing.size += slice.size
  if (!existing.venueLabel && slice.venueLabel) existing.venueLabel = slice.venueLabel
  if (!existing.colorToken && slice.colorToken) existing.colorToken = slice.colorToken
}

function parseLevel(raw: unknown): OrderLevelData | null {
  let price: number
  let size: number
  let venues: OrderLevelVenueSlice[] | undefined

  if (Array.isArray(raw)) {
    price = Number(raw[0])
    size = Number(raw[1])
  } else if (raw && typeof raw === 'object') {
    const level = raw as Record<string, unknown>
    price = Number(level.price)
    venues = parseLevelVenues(level.venues)
    const rawSize = level.size ?? level.quantity ?? level.qty
    if (rawSize === undefined && venues && venues.length > 0) {
      size = venues.reduce((sum, s) => sum + s.size, 0)
    } else {
      size = Number(rawSize)
    }
    if (!venues && typeof level.venueId === 'string' && level.venueId.trim() !== '' && Number.isFinite(size) && size > 0) {
      venues = [{
        venueId: level.venueId.trim(),
        ...(typeof level.venueLabel === 'string' && level.venueLabel.trim() !== '' && { venueLabel: level.venueLabel.trim() }),
        size,
        ...(typeof level.colorToken === 'string' && level.colorToken.trim() !== '' && { colorToken: level.colorToken.trim() }),
      }]
    }
  } else {
    return null
  }
  if (!Number.isFinite(price) || !Number.isFinite(size) || price < 0 || size <= 0) return null
  return {
    price,
    size,
    ...(venues !== undefined && { venues }),
  }
}

function parseLevelVenues(raw: unknown): OrderLevelVenueSlice[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const folded = new Map<string, OrderLevelVenueSlice>()
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const slice = item as Record<string, unknown>
    const venueId = typeof slice.venueId === 'string' ? slice.venueId.trim() : ''
    const size = Number(slice.size ?? slice.quantity ?? slice.qty)
    if (venueId === '' || !Number.isFinite(size) || size <= 0) continue
    const venueLabel = typeof slice.venueLabel === 'string' && slice.venueLabel.trim() !== ''
      ? slice.venueLabel.trim()
      : undefined
    const colorToken = typeof slice.colorToken === 'string' && slice.colorToken.trim() !== ''
      ? slice.colorToken.trim()
      : undefined
    mergeVenueSlice(folded, {
      venueId,
      ...(venueLabel !== undefined && { venueLabel }),
      size,
      ...(colorToken !== undefined && { colorToken }),
    })
  }
  return folded.size > 0 ? Array.from(folded.values()) : undefined
}

function parseVenueIds(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (trimmed !== '') seen.add(trimmed)
  }
  return seen.size > 0 ? Array.from(seen) : undefined
}

function collectLevelVenueIds(bids: OrderLevelData[], asks: OrderLevelData[]): string[] | undefined {
  const seen = new Set<string>()
  for (const level of [...bids, ...asks]) {
    if (!level.venues) continue
    for (const slice of level.venues) {
      seen.add(slice.venueId)
    }
  }
  return seen.size > 0 ? Array.from(seen) : undefined
}

function parseOutcomeSide(raw: unknown): OrderBookOutcomeSide | undefined {
  return raw === 'yes' || raw === 'no' ? raw : undefined
}

function parseViewMode(raw: unknown): OrderBookViewMode | undefined {
  return raw === 'ladder' || raw === 'split' || raw === 'depth' ? raw : undefined
}

function parsePriceUnit(raw: unknown): OrderBookPriceUnit | undefined {
  return raw === 'quote' || raw === 'cents' ? raw : undefined
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}
