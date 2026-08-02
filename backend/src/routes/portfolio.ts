import { Router, Request, Response } from 'express';
import { getSupabase } from '../config/db';
import { authMiddleware } from '../middleware/auth';
import { computeUnrealizedPnL, LotInput } from '../services/fifo';
import { getPriceCache } from '../services/priceService';

const router = Router();

router.use(authMiddleware);

export interface PortfolioHolding {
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

/**
 * GET /portfolio
 * Returns all open lots grouped by symbol, with live prices and P&L.
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const supabase = getSupabase();

    // Fetch all open lots for this user
    const { data: lots, error } = await supabase
      .from('lots')
      .select('*')
      .eq('user_id', userId)
      .eq('is_open', true)
      .order('buy_date', { ascending: true });

    if (error) {
      console.error('[portfolio] Fetch lots error:', error);
      res.status(500).json({ error: 'Failed to fetch portfolio.' });
      return;
    }

    if (!lots || lots.length === 0) {
      res.json({
        holdings: [],
        totalValue: 0,
        totalCost: 0,
        totalUnrealizedPnL: 0,
        totalUnrealizedPnLPercent: 0,
      });
      return;
    }

    // Group lots by symbol
    const symbolGroups = new Map<string, typeof lots>();
    for (const lot of lots) {
      const existing = symbolGroups.get(lot.symbol) || [];
      existing.push(lot);
      symbolGroups.set(lot.symbol, existing);
    }

    // Get cached prices
    const priceCache = getPriceCache();
    const now = Date.now();
    const STALE_THRESHOLD_MS = 60_000; // 60 seconds

    const holdings: PortfolioHolding[] = [];
    let portfolioTotalValue = 0;
    let portfolioTotalCost = 0;

    for (const [symbol, symbolLots] of symbolGroups) {
      const lotInputs: LotInput[] = symbolLots.map((l) => ({
        id: l.id,
        quantity: Number(l.quantity),
        buyPrice: Number(l.buy_price),
        buyDate: new Date(l.buy_date),
      }));

      const cachedPrice = priceCache.get(symbol);
      const currentPrice = cachedPrice?.price ?? null;
      const priceTimestamp = cachedPrice?.timestamp ?? null;
      const isStale = cachedPrice
        ? now - new Date(cachedPrice.timestamp).getTime() > STALE_THRESHOLD_MS
        : true;

      if (currentPrice !== null) {
        const pnlResult = computeUnrealizedPnL(lotInputs, currentPrice);

        const totalCost = lotInputs.reduce((sum, l) => sum + l.buyPrice * l.quantity, 0);
        const totalValue = pnlResult.totalQuantity * currentPrice;

        holdings.push({
          symbol,
          totalQuantity: pnlResult.totalQuantity,
          weightedAvgBuyPrice: pnlResult.weightedAvgBuyPrice,
          currentPrice,
          priceTimestamp,
          isStale,
          unrealizedPnL: pnlResult.totalUnrealizedPnL,
          unrealizedPnLPercent: totalCost > 0
            ? (pnlResult.totalUnrealizedPnL / totalCost) * 100
            : 0,
          totalValue,
          totalCost,
          openLotCount: symbolLots.length,
        });

        portfolioTotalValue += totalValue;
        portfolioTotalCost += totalCost;
      } else {
        // No price data — show holdings without P&L
        const totalQuantity = lotInputs.reduce((sum, l) => sum + l.quantity, 0);
        const totalCost = lotInputs.reduce((sum, l) => sum + l.buyPrice * l.quantity, 0);
        const weightedAvg = totalQuantity > 0 ? totalCost / totalQuantity : 0;

        holdings.push({
          symbol,
          totalQuantity,
          weightedAvgBuyPrice: weightedAvg,
          currentPrice: null,
          priceTimestamp: null,
          isStale: true,
          unrealizedPnL: 0,
          unrealizedPnLPercent: 0,
          totalValue: 0,
          totalCost,
          openLotCount: symbolLots.length,
        });

        portfolioTotalCost += totalCost;
      }
    }

    // Fetch total realized P&L (sum of all SELL transactions)
    const { data: sellTxs } = await supabase
      .from('transactions')
      .select('realized_pnl')
      .eq('user_id', userId)
      .eq('type', 'SELL')
      .not('realized_pnl', 'is', null);

    const totalRealizedPnL = (sellTxs || []).reduce(
      (sum, tx) => sum + Number(tx.realized_pnl || 0),
      0
    );

    const totalUnrealizedPnL = holdings.reduce((sum, h) => sum + h.unrealizedPnL, 0);

    res.json({
      holdings,
      totalValue: portfolioTotalValue,
      totalCost: portfolioTotalCost,
      totalUnrealizedPnL,
      totalUnrealizedPnLPercent:
        portfolioTotalCost > 0 ? (totalUnrealizedPnL / portfolioTotalCost) * 100 : 0,
      totalRealizedPnL,
    });
  } catch (err) {
    console.error('[portfolio] Error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
