export interface OrderLevelVenueSlice {
    venueId: string;
    venueLabel?: string;
    size: number;
    colorToken?: string;
}
export interface OrderLevelData {
    price: number;
    size: number;
    venues?: OrderLevelVenueSlice[];
}
export type OrderBookOutcomeSide = 'yes' | 'no';
export type OrderBookViewMode = 'ladder' | 'split' | 'depth';
export type OrderBookPriceUnit = 'quote' | 'cents';
export interface OrderBookData {
    bids: OrderLevelData[];
    asks: OrderLevelData[];
    mid?: number;
    spread?: number;
    venue?: string;
    venues?: string[];
    outcomeSide?: OrderBookOutcomeSide;
    viewMode?: OrderBookViewMode;
    priceUnit?: OrderBookPriceUnit;
}
export interface DepthPoint {
    price: number;
    side: 'bid' | 'ask';
    cumulative: number;
}
export interface OrderBookSweepVenueSplit {
    venueId: string;
    venueLabel?: string;
    colorToken?: string;
    filledSize: number;
    notional: number;
    vwap: number;
    sharePct: number;
}
export interface OrderBookSweepResult {
    side: 'buy' | 'sell';
    targetSize: number;
    filledSize: number;
    unfilledSize: number;
    vwap: number;
    worstPrice: number;
    referenceMid: number;
    slippageBps: number;
    notional: number;
    levelsConsumed: number;
    venueSplits: OrderBookSweepVenueSplit[];
}
export declare function normalizeOrderBook(data: unknown): OrderBookData | null;
export declare function cumulativeDepth(book: OrderBookData, maxLevels?: number, mode?: 'size' | 'notional'): DepthPoint[];
export declare function mirrorOutcomeOrderBook(book: OrderBookData, side: OrderBookOutcomeSide): OrderBookData;
export declare function simulateOrderBookSweep(book: OrderBookData, side: 'buy' | 'sell', targetSize: number): OrderBookSweepResult;
