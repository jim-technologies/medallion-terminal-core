import { describe, expect, it } from 'vitest'
import {
  cumulativeDepth,
  mirrorOutcomeOrderBook,
  normalizeOrderBook,
  simulateOrderBookSweep,
} from '../widgets/orderBookShape'

describe('order book projections', () => {
  it('normalizes, aggregates, and sorts object and tuple levels', () => {
    expect(normalizeOrderBook({
      bids: [[99, 2], { price: 100, size: 1 }, { price: 99, quantity: 3 }],
      asks: [{ price: 102, size: 4 }, [101, 2]],
    })).toMatchObject({
      bids: [{ price: 100, size: 1 }, { price: 99, size: 5 }],
      asks: [{ price: 101, size: 2 }, { price: 102, size: 4 }],
    })
  })

  it('preserves single-venue backwards compatibility without attaching empty venue metadata', () => {
    const book = normalizeOrderBook({
      venue: 'Binance',
      bids: [{ price: 100, size: 2 }],
      asks: [{ price: 101, size: 3 }],
    })
    expect(book).toEqual({
      venue: 'Binance',
      bids: [{ price: 100, size: 2 }],
      asks: [{ price: 101, size: 3 }],
    })
    expect(book?.bids[0]?.venues).toBeUndefined()
    expect(book?.venues).toBeUndefined()
  })

  it('normalizes multi-venue level slices, merges duplicate prices, and preserves canonical metadata', () => {
    const book = normalizeOrderBook({
      venues: ['binance', 'okx', 'binance', 'coinbase'],
      outcomeSide: 'yes',
      viewMode: 'split',
      priceUnit: 'quote',
      bids: [
        {
          price: 94275,
          size: 3,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 2, colorToken: '--mtc-warning' },
            { venueId: 'okx', venueLabel: 'OKX', size: 1, colorToken: '--mtc-ok' },
          ],
        },
        {
          price: 94275,
          venues: [
            { venueId: 'binance', size: 1.5 },
            { venueId: 'coinbase', venueLabel: 'Coinbase', size: 0.5, colorToken: '--mtc-accent-strong' },
          ],
        },
      ],
      asks: [
        {
          price: 94285,
          size: 4,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 2.5, colorToken: '--mtc-warning' },
            { venueId: 'okx', venueLabel: 'OKX', size: 1.5, colorToken: '--mtc-ok' },
          ],
        },
      ],
    })

    expect(book).toEqual({
      venues: ['binance', 'okx', 'coinbase'],
      outcomeSide: 'yes',
      viewMode: 'split',
      priceUnit: 'quote',
      bids: [
        {
          price: 94275,
          size: 5,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 3.5, colorToken: '--mtc-warning' },
            { venueId: 'okx', venueLabel: 'OKX', size: 1, colorToken: '--mtc-ok' },
            { venueId: 'coinbase', venueLabel: 'Coinbase', size: 0.5, colorToken: '--mtc-accent-strong' },
          ],
        },
      ],
      asks: [
        {
          price: 94285,
          size: 4,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 2.5, colorToken: '--mtc-warning' },
            { venueId: 'okx', venueLabel: 'OKX', size: 1.5, colorToken: '--mtc-ok' },
          ],
        },
      ],
    })
  })

  it('builds outward cumulative depth while preserving ascending plot prices', () => {
    const book = normalizeOrderBook({
      bids: [{ price: 100, size: 1 }, { price: 99, size: 2 }],
      asks: [{ price: 101, size: 4 }, { price: 102, size: 8 }],
    })
    expect(book).not.toBeNull()
    expect(cumulativeDepth(book!)).toEqual([
      { price: 99, side: 'bid', cumulative: 3 },
      { price: 100, side: 'bid', cumulative: 1 },
      { price: 101, side: 'ask', cumulative: 4 },
      { price: 102, side: 'ask', cumulative: 12 },
    ])
  })

  it('supports quote-notional depth and level caps', () => {
    const book = normalizeOrderBook({
      bids: [{ price: 10, size: 2 }, { price: 9, size: 100 }],
      asks: [{ price: 11, size: 3 }, { price: 12, size: 100 }],
    })
    expect(cumulativeDepth(book!, 1, 'notional')).toEqual([
      { price: 10, side: 'bid', cumulative: 20 },
      { price: 11, side: 'ask', cumulative: 33 },
    ])
  })

  it('mirrors prediction-market YES/NO books cleanly via p\' = 100 - p and round-trips as an involution', () => {
    const yesBook = normalizeOrderBook({
      venues: ['polymarket', 'kalshi'],
      outcomeSide: 'yes',
      viewMode: 'split',
      priceUnit: 'cents',
      mid: 63.1,
      spread: 2,
      bids: [
        {
          price: 62.1,
          size: 1000,
          venues: [
            { venueId: 'polymarket', venueLabel: 'Polymarket', size: 600, colorToken: '--mtc-accent' },
            { venueId: 'kalshi', venueLabel: 'Kalshi', size: 400, colorToken: '--mtc-ok' },
          ],
        },
        { price: 60.5, size: 2000, venues: [{ venueId: 'kalshi', venueLabel: 'Kalshi', size: 2000 }] },
      ],
      asks: [
        { price: 64.1, size: 1500, venues: [{ venueId: 'polymarket', venueLabel: 'Polymarket', size: 1500 }] },
        { price: 66.0, size: 2500, venues: [{ venueId: 'kalshi', venueLabel: 'Kalshi', size: 2500 }] },
      ],
    })!

    const noBook = mirrorOutcomeOrderBook(yesBook, 'no')
    expect(noBook.outcomeSide).toBe('no')
    expect(noBook.mid).toBe(36.9)
    expect(noBook.spread).toBe(2)
    expect(noBook.bids).toEqual([
      { price: 35.9, size: 1500, venues: [{ venueId: 'polymarket', venueLabel: 'Polymarket', size: 1500 }] },
      { price: 34.0, size: 2500, venues: [{ venueId: 'kalshi', venueLabel: 'Kalshi', size: 2500 }] },
    ])
    expect(noBook.asks).toEqual([
      {
        price: 37.9,
        size: 1000,
        venues: [
          { venueId: 'polymarket', venueLabel: 'Polymarket', size: 600, colorToken: '--mtc-accent' },
          { venueId: 'kalshi', venueLabel: 'Kalshi', size: 400, colorToken: '--mtc-ok' },
        ],
      },
      { price: 39.5, size: 2000, venues: [{ venueId: 'kalshi', venueLabel: 'Kalshi', size: 2000 }] },
    ])

    // Calling mirror for the same side is a no-op clone; mirroring back to 'yes' restores exact prices.
    expect(mirrorOutcomeOrderBook(noBook, 'no')).toEqual(noBook)
    expect(mirrorOutcomeOrderBook(noBook, 'yes')).toEqual(yesBook)
  })

  it('simulates multi-venue buy and sell sweeps with VWAP, slippage bps, notional, and pro-rata venue splits', () => {
    const book = normalizeOrderBook({
      mid: 100,
      priceUnit: 'quote',
      bids: [
        {
          price: 99.5,
          size: 4,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 3 },
            { venueId: 'okx', venueLabel: 'OKX', size: 1 },
          ],
        },
        {
          price: 99.0,
          size: 6,
          venues: [{ venueId: 'coinbase', venueLabel: 'Coinbase', size: 6 }],
        },
      ],
      asks: [
        {
          price: 100.5,
          size: 4,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 3 },
            { venueId: 'okx', venueLabel: 'OKX', size: 1 },
          ],
        },
        {
          price: 101.0,
          size: 6,
          venues: [
            { venueId: 'binance', venueLabel: 'Binance', size: 2 },
            { venueId: 'coinbase', venueLabel: 'Coinbase', size: 4 },
          ],
        },
      ],
    })!

    const buySweep = simulateOrderBookSweep(book, 'buy', 7)
    // 4 @ 100.5 (402) + 3 @ 101.0 (303) = 705 -> VWAP = 705 / 7 = 100.7142857...
    expect(buySweep.filledSize).toBe(7)
    expect(buySweep.unfilledSize).toBe(0)
    expect(buySweep.notional).toBeCloseTo(705, 6)
    expect(buySweep.vwap).toBeCloseTo(705 / 7, 6)
    expect(buySweep.worstPrice).toBe(101.0)
    expect(buySweep.slippageBps).toBeCloseTo(((705 / 7 - 100) / 100) * 10000, 6)
    expect(buySweep.levelsConsumed).toBe(2)
    // Level 2 takes 3 of 6 (50%): binance gets 3 + 1 = 4, coinbase gets 2, okx gets 1
    expect(buySweep.venueSplits.map(s => [s.venueId, s.filledSize])).toEqual([
      ['binance', 4],
      ['coinbase', 2],
      ['okx', 1],
    ])
    expect(buySweep.venueSplits[0]!.sharePct).toBeCloseTo((4 / 7) * 100, 6)

    // Partial fill on sell side
    const sellPartial = simulateOrderBookSweep(book, 'sell', 15)
    expect(sellPartial.filledSize).toBe(10)
    expect(sellPartial.unfilledSize).toBe(5)
    expect(sellPartial.notional).toBeCloseTo(4 * 99.5 + 6 * 99.0, 6)
    expect(sellPartial.slippageBps).toBeGreaterThan(0)
  })

  it('computes cents-unit prediction sweep notional in dollars while keeping VWAP in cents', () => {
    const pmBook = normalizeOrderBook({
      priceUnit: 'cents',
      mid: 60,
      bids: [{ price: 59, size: 1000, venues: [{ venueId: 'polymarket', size: 1000 }] }],
      asks: [
        { price: 61, size: 1000, venues: [{ venueId: 'polymarket', size: 1000 }] },
        { price: 63, size: 1000, venues: [{ venueId: 'kalshi', size: 1000 }] },
      ],
    })!

    const res = simulateOrderBookSweep(pmBook, 'buy', 1500)
    // 1000 @ 61c ($610) + 500 @ 63c ($315) = $925 notional, VWAP = 61.6667c
    expect(res.filledSize).toBe(1500)
    expect(res.notional).toBeCloseTo(925, 6)
    expect(res.vwap).toBeCloseTo((925 / 1500) * 100, 6)
    expect(res.slippageBps).toBeCloseTo(((res.vwap - 60) / 60) * 10000, 6)
  })
})
