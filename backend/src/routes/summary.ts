import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { getSupabase } from '../config/db';
import { computeUnrealizedPnL, LotInput } from '../services/fifo';
import { getPriceCache } from '../services/priceService';

const router = Router();

router.use(authMiddleware);

/**
 * GET /portfolio/summary
 * Portfolio-level aggregates: total value, total P&L, allocation by symbol.
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const supabase = getSupabase();

    // Fetch all open lots
    const { data: lots, error } = await supabase
      .from('lots')
      .select('*')
      .eq('user_id', userId)
      .eq('is_open', true)
      .order('buy_date', { ascending: true });

    if (error) {
      console.error('[summary] Fetch lots error:', error);
      res.status(500).json({ error: 'Failed to fetch portfolio.' });
      return;
    }

    const priceCache = getPriceCache();

    // Group by symbol and compute allocation
    const symbolGroups = new Map<string, typeof lots>();
    for (const lot of lots || []) {
      const existing = symbolGroups.get(lot.symbol) || [];
      existing.push(lot);
      symbolGroups.set(lot.symbol, existing);
    }

    const allocation: Array<{
      symbol: string;
      value: number;
      percentage: number;
      quantity: number;
    }> = [];

    let totalValue = 0;
    let totalCost = 0;
    let totalUnrealizedPnL = 0;

    for (const [symbol, symbolLots] of symbolGroups) {
      const lotInputs: LotInput[] = symbolLots.map((l) => ({
        id: l.id,
        quantity: Number(l.quantity),
        buyPrice: Number(l.buy_price),
        buyDate: new Date(l.buy_date),
      }));

      const cachedPrice = priceCache.get(symbol);
      const currentPrice = cachedPrice?.price ?? null;
      const totalQuantity = lotInputs.reduce((sum, l) => sum + l.quantity, 0);

      if (currentPrice !== null) {
        const pnl = computeUnrealizedPnL(lotInputs, currentPrice);
        const symbolValue = totalQuantity * currentPrice;
        const symbolCost = lotInputs.reduce((sum, l) => sum + l.buyPrice * l.quantity, 0);

        allocation.push({
          symbol,
          value: symbolValue,
          percentage: 0, // computed after totals
          quantity: totalQuantity,
        });

        totalValue += symbolValue;
        totalCost += symbolCost;
        totalUnrealizedPnL += pnl.totalUnrealizedPnL;
      } else {
        const symbolCost = lotInputs.reduce((sum, l) => sum + l.buyPrice * l.quantity, 0);
        allocation.push({
          symbol,
          value: symbolCost, // use cost basis as fallback
          percentage: 0,
          quantity: totalQuantity,
        });
        totalValue += symbolCost;
        totalCost += symbolCost;
      }
    }

    // Compute percentages
    for (const item of allocation) {
      item.percentage = totalValue > 0 ? (item.value / totalValue) * 100 : 0;
    }

    // Sort allocation by value descending
    allocation.sort((a, b) => b.value - a.value);

    // Total realized P&L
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

    res.json({
      totalValue,
      totalCost,
      totalUnrealizedPnL,
      totalUnrealizedPnLPercent:
        totalCost > 0 ? (totalUnrealizedPnL / totalCost) * 100 : 0,
      totalRealizedPnL,
      allocation,
      holdingCount: symbolGroups.size,
    });
  } catch (err) {
    console.error('[summary] Error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
