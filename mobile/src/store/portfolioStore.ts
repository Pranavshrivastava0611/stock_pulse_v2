import { create } from 'zustand';

export interface PriceTick {
  price: number;
  timestamp: string;
  stale: boolean;
}

export interface HoldingData {
  symbol: string;
  totalQuantity: number;
  weightedAvgBuyPrice: number;
  currentPrice: number | null;
  priceTimestamp: string | null;
  isStale: boolean;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  totalValue: number;
  totalCost: number;
  openLotCount: number;
}

interface PortfolioState {
  holdings: HoldingData[];
  livePrices: Record<string, PriceTick>;
  totalValue: number;
  totalCost: number;
  totalUnrealizedPnL: number;
  totalUnrealizedPnLPercent: number;
  totalRealizedPnL: number;

  setPortfolioData: (data: {
    holdings: HoldingData[];
    totalValue: number;
    totalCost: number;
    totalUnrealizedPnL: number;
    totalUnrealizedPnLPercent: number;
    totalRealizedPnL: number;
  }) => void;

  updatePriceDiff: (symbol: string, price: number, timestamp: string, stale?: boolean) => void;
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  holdings: [],
  livePrices: {},
  totalValue: 0,
  totalCost: 0,
  totalUnrealizedPnL: 0,
  totalUnrealizedPnLPercent: 0,
  totalRealizedPnL: 0,

  setPortfolioData: (data) => {
    // Populate initial prices map from rest response
    const initialPrices: Record<string, PriceTick> = {};
    for (const h of data.holdings) {
      if (h.currentPrice !== null) {
        initialPrices[h.symbol] = {
          price: h.currentPrice,
          timestamp: h.priceTimestamp || new Date().toISOString(),
          stale: h.isStale,
        };
      }
    }

    set({
      holdings: data.holdings,
      livePrices: { ...get().livePrices, ...initialPrices },
      totalValue: data.totalValue,
      totalCost: data.totalCost,
      totalUnrealizedPnL: data.totalUnrealizedPnL,
      totalUnrealizedPnLPercent: data.totalUnrealizedPnLPercent,
      totalRealizedPnL: data.totalRealizedPnL,
    });
  },

  /**
   * Client-side reactive update on receiving WebSocket price diff.
   * Updates only that symbol's price in local state and recomputes derived P&L.
   */
  updatePriceDiff: (symbol, price, timestamp, stale = false) => {
    const { holdings, livePrices } = get();

    const newPrices = {
      ...livePrices,
      [symbol]: { price, timestamp, stale },
    };

    let newTotalValue = 0;
    let newTotalCost = 0;
    let newTotalUnrealizedPnL = 0;

    const updatedHoldings = holdings.map((h) => {
      if (h.symbol !== symbol) {
        // Calculate totals using current or live price
        const currentLive = newPrices[h.symbol]?.price ?? h.currentPrice;
        const value = currentLive !== null ? h.totalQuantity * currentLive : h.totalCost;
        const pnl = currentLive !== null ? (currentLive - h.weightedAvgBuyPrice) * h.totalQuantity : h.unrealizedPnL;
        newTotalValue += value;
        newTotalCost += h.totalCost;
        newTotalUnrealizedPnL += pnl;
        return h;
      }

      // Recalculate holding P&L for updated symbol
      const newTotalValueForHolding = h.totalQuantity * price;
      const newPnL = (price - h.weightedAvgBuyPrice) * h.totalQuantity;
      const newPnLPercent = h.totalCost > 0 ? (newPnL / h.totalCost) * 100 : 0;

      newTotalValue += newTotalValueForHolding;
      newTotalCost += h.totalCost;
      newTotalUnrealizedPnL += newPnL;

      return {
        ...h,
        currentPrice: price,
        priceTimestamp: timestamp,
        isStale: stale,
        unrealizedPnL: newPnL,
        unrealizedPnLPercent: newPnLPercent,
        totalValue: newTotalValueForHolding,
      };
    });

    set({
      holdings: updatedHoldings,
      livePrices: newPrices,
      totalValue: newTotalValue,
      totalCost: newTotalCost,
      totalUnrealizedPnL: newTotalUnrealizedPnL,
      totalUnrealizedPnLPercent: newTotalCost > 0 ? (newTotalUnrealizedPnL / newTotalCost) * 100 : 0,
    });
  },
}));
