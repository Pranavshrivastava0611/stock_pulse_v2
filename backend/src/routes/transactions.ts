import { Router, Request, Response } from 'express';
import { getSupabase } from '../config/db';
import { authMiddleware } from '../middleware/auth';
import { executeFIFOSell, isFIFOError, LotInput } from '../services/fifo';
import { getSubscriptionManager } from '../websocket/subscriptionManager';

const router = Router();

// All transaction routes require auth
router.use(authMiddleware);

/**
 * POST /transactions
 * Record a BUY or SELL transaction.
 *
 * BUY: creates a new open lot.
 * SELL: runs the FIFO engine, consumes lots oldest-first, records realized P&L.
 */
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { symbol, type, quantity, price, date } = req.body;

    // Validate inputs
    if (!symbol || !type || !quantity || !price) {
      res.status(400).json({ error: 'Symbol, type, quantity, and price are required.' });
      return;
    }

    const normalizedSymbol = symbol.toUpperCase().trim();
    const txType = type.toUpperCase() as 'BUY' | 'SELL';

    if (txType !== 'BUY' && txType !== 'SELL') {
      res.status(400).json({ error: 'Type must be BUY or SELL.' });
      return;
    }

    if (quantity <= 0) {
      res.status(400).json({ error: 'Quantity must be greater than zero.' });
      return;
    }

    if (price < 0) {
      res.status(400).json({ error: 'Price cannot be negative.' });
      return;
    }

    const supabase = getSupabase();
    const timestamp = date ? new Date(date).toISOString() : new Date().toISOString();

    if (txType === 'BUY') {
      // Create a new open lot
      const { data: lot, error: lotError } = await supabase
        .from('lots')
        .insert({
          user_id: userId,
          symbol: normalizedSymbol,
          quantity,
          buy_price: price,
          buy_date: timestamp,
          is_open: true,
        })
        .select()
        .single();

      if (lotError || !lot) {
        console.error('[tx] Lot insert error:', lotError);
        res.status(500).json({ error: 'Failed to create lot.' });
        return;
      }

      // Record the transaction
      const { data: tx, error: txError } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          symbol: normalizedSymbol,
          type: 'BUY',
          quantity,
          price,
          timestamp,
        })
        .select()
        .single();

      if (txError) {
        console.error('[tx] Transaction insert error:', txError);
        res.status(500).json({ error: 'Failed to record transaction.' });
        return;
      }

      // Notify subscription manager that a new symbol may need price tracking
      try {
        const subManager = getSubscriptionManager();
        subManager.ensureSymbolTracked(normalizedSymbol);
      } catch (_) {
        // WebSocket may not be initialized yet — non-fatal
      }

      res.status(201).json({
        transaction: tx,
        lot,
        message: `Bought ${quantity} shares of ${normalizedSymbol} at ${price}`,
      });
      return;
    }

    // SELL — run FIFO engine
    // Fetch open lots for this user+symbol, sorted oldest first
    const { data: openLots, error: lotsError } = await supabase
      .from('lots')
      .select('*')
      .eq('user_id', userId)
      .eq('symbol', normalizedSymbol)
      .eq('is_open', true)
      .order('buy_date', { ascending: true });

    if (lotsError) {
      console.error('[tx] Fetch lots error:', lotsError);
      res.status(500).json({ error: 'Failed to fetch open lots.' });
      return;
    }

    if (!openLots || openLots.length === 0) {
      res.status(400).json({
        error: `No open lots found for ${normalizedSymbol}. Cannot sell shares you do not own.`,
      });
      return;
    }

    // Convert to FIFO engine input format
    const lotInputs: LotInput[] = openLots.map((lot) => ({
      id: lot.id,
      quantity: Number(lot.quantity),
      buyPrice: Number(lot.buy_price),
      buyDate: new Date(lot.buy_date),
    }));

    // Execute FIFO sell
    const result = executeFIFOSell(lotInputs, quantity, price);

    if (isFIFOError(result)) {
      res.status(400).json({
        error: result.error,
        availableQuantity: result.availableQuantity,
        requestedQuantity: result.requestedQuantity,
      });
      return;
    }

    // Apply lot updates to database
    for (const update of result.updatedLots) {
      if (update.isClosed) {
        // Fully consumed — close the lot
        await supabase
          .from('lots')
          .update({ quantity: 0, is_open: false })
          .eq('id', update.id);
      } else if (update.remainingQuantity < Number(openLots.find((l) => l.id === update.id)?.quantity)) {
        // Partially consumed — reduce quantity
        await supabase
          .from('lots')
          .update({ quantity: update.remainingQuantity })
          .eq('id', update.id);
      }
    }

    // Record the SELL transaction with realized P&L and consumed lots
    const consumedLotsData = result.consumedLots.map((cl) => ({
      lot_id: cl.lotId,
      quantity_consumed: cl.quantityConsumed,
      cost_basis: cl.costBasis,
    }));

    const { data: tx, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        symbol: normalizedSymbol,
        type: 'SELL',
        quantity,
        price,
        timestamp,
        realized_pnl: result.realizedPnL,
        consumed_lots: consumedLotsData,
      })
      .select()
      .single();

    if (txError) {
      console.error('[tx] SELL transaction insert error:', txError);
      res.status(500).json({ error: 'Failed to record sell transaction.' });
      return;
    }

    // Check if user still holds this symbol — if not, the subscription
    // manager may unsubscribe from the price feed
    const { data: remainingLots } = await supabase
      .from('lots')
      .select('id')
      .eq('user_id', userId)
      .eq('symbol', normalizedSymbol)
      .eq('is_open', true)
      .limit(1);

    if (!remainingLots || remainingLots.length === 0) {
      try {
        const subManager = getSubscriptionManager();
        subManager.checkSymbolStillNeeded(normalizedSymbol);
      } catch (_) {
        // Non-fatal
      }
    }

    res.status(201).json({
      transaction: tx,
      realizedPnL: result.realizedPnL,
      consumedLots: result.consumedLots,
      message: `Sold ${quantity} shares of ${normalizedSymbol} at ${price}. Realized P&L: ${result.realizedPnL.toFixed(2)}`,
    });
  } catch (err) {
    console.error('[tx] Transaction error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * GET /transactions/:symbol
 * Full lot and transaction history for a symbol.
 */
router.get('/:symbol', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const symbol = req.params.symbol.toUpperCase().trim();

    const supabase = getSupabase();

    // Get all lots (open and closed) for this symbol
    const { data: lots, error: lotsError } = await supabase
      .from('lots')
      .select('*')
      .eq('user_id', userId)
      .eq('symbol', symbol)
      .order('buy_date', { ascending: true });

    if (lotsError) {
      console.error('[tx] Fetch lots error:', lotsError);
      res.status(500).json({ error: 'Failed to fetch lots.' });
      return;
    }

    // Get all transactions for this symbol
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .eq('symbol', symbol)
      .order('timestamp', { ascending: false });

    if (txError) {
      console.error('[tx] Fetch transactions error:', txError);
      res.status(500).json({ error: 'Failed to fetch transactions.' });
      return;
    }

    const openLots = (lots || []).filter((l) => l.is_open);
    const closedLots = (lots || []).filter((l) => !l.is_open);

    res.json({
      symbol,
      openLots,
      closedLots,
      transactions: transactions || [],
    });
  } catch (err) {
    console.error('[tx] Get transactions error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
