/**
 * FIFO Cost-Basis Engine
 *
 * Pure, unit-testable function that implements First-In-First-Out lot
 * consumption for stock sells. No database calls — takes lots as input
 * and returns the mutation instructions.
 *
 * When a user sells shares:
 * 1. Open lots for that symbol are sorted by buyDate (oldest first)
 * 2. Shares are consumed from the oldest lot first
 * 3. If a lot is partially consumed, its quantity is reduced
 * 4. If a lot is fully consumed, it is marked closed
 * 5. Realized P&L = sum of (sellPrice - lotBuyPrice) * quantityFromThatLot
 */

export interface LotInput {
  id: string;
  quantity: number;
  buyPrice: number;
  buyDate: Date;
}

export interface ConsumedLotResult {
  lotId: string;
  quantityConsumed: number;
  costBasis: number; // the buyPrice of this lot
  pnlContribution: number; // (sellPrice - costBasis) * quantityConsumed
}

export interface FIFOResult {
  consumedLots: ConsumedLotResult[];
  realizedPnL: number;
  /** Updated lots after consumption — lots with 0 remaining qty are marked closed */
  updatedLots: Array<{
    id: string;
    remainingQuantity: number;
    isClosed: boolean;
  }>;
}

export interface FIFOError {
  error: string;
  availableQuantity: number;
  requestedQuantity: number;
}

/**
 * Execute a FIFO sell against a set of open lots.
 *
 * @param openLots - Open lots for the symbol, will be sorted by buyDate internally
 * @param sellQuantity - Number of shares to sell
 * @param sellPrice - Price per share at which the sell is executed
 * @returns FIFOResult on success, FIFOError on failure
 */
export function executeFIFOSell(
  openLots: LotInput[],
  sellQuantity: number,
  sellPrice: number
): FIFOResult | FIFOError {
  // Validate inputs
  if (sellQuantity <= 0) {
    return {
      error: 'Sell quantity must be greater than zero',
      availableQuantity: 0,
      requestedQuantity: sellQuantity,
    };
  }

  if (sellPrice < 0) {
    return {
      error: 'Sell price cannot be negative',
      availableQuantity: 0,
      requestedQuantity: sellQuantity,
    };
  }

  // Sort lots by buyDate ascending (FIFO — oldest first)
  const sortedLots = [...openLots].sort(
    (a, b) => new Date(a.buyDate).getTime() - new Date(b.buyDate).getTime()
  );

  // Check total available quantity
  const totalAvailable = sortedLots.reduce((sum, lot) => sum + lot.quantity, 0);
  if (sellQuantity > totalAvailable) {
    return {
      error: `Insufficient shares. Available: ${totalAvailable}, requested: ${sellQuantity}`,
      availableQuantity: totalAvailable,
      requestedQuantity: sellQuantity,
    };
  }

  let remainingToSell = sellQuantity;
  const consumedLots: ConsumedLotResult[] = [];
  const updatedLots: FIFOResult['updatedLots'] = [];

  for (const lot of sortedLots) {
    if (remainingToSell <= 0) {
      // This lot is untouched
      updatedLots.push({
        id: lot.id,
        remainingQuantity: lot.quantity,
        isClosed: false,
      });
      continue;
    }

    const quantityToConsume = Math.min(lot.quantity, remainingToSell);
    const remaining = lot.quantity - quantityToConsume;
    const pnlContribution = (sellPrice - lot.buyPrice) * quantityToConsume;

    consumedLots.push({
      lotId: lot.id,
      quantityConsumed: quantityToConsume,
      costBasis: lot.buyPrice,
      pnlContribution,
    });

    updatedLots.push({
      id: lot.id,
      remainingQuantity: remaining,
      isClosed: remaining === 0,
    });

    remainingToSell -= quantityToConsume;
  }

  const realizedPnL = consumedLots.reduce(
    (sum, cl) => sum + cl.pnlContribution,
    0
  );

  return {
    consumedLots,
    realizedPnL,
    updatedLots,
  };
}

/**
 * Compute unrealized P&L for open lots against a live price.
 *
 * @param openLots - Currently open lots
 * @param livePrice - Current market price
 * @returns Per-lot and total unrealized P&L
 */
export function computeUnrealizedPnL(
  openLots: LotInput[],
  livePrice: number
): {
  perLot: Array<{ lotId: string; unrealizedPnL: number; quantity: number; buyPrice: number }>;
  totalUnrealizedPnL: number;
  totalQuantity: number;
  weightedAvgBuyPrice: number;
} {
  const perLot = openLots.map((lot) => ({
    lotId: lot.id,
    unrealizedPnL: (livePrice - lot.buyPrice) * lot.quantity,
    quantity: lot.quantity,
    buyPrice: lot.buyPrice,
  }));

  const totalUnrealizedPnL = perLot.reduce((sum, l) => sum + l.unrealizedPnL, 0);
  const totalQuantity = openLots.reduce((sum, l) => sum + l.quantity, 0);
  const totalCost = openLots.reduce((sum, l) => sum + l.buyPrice * l.quantity, 0);
  const weightedAvgBuyPrice = totalQuantity > 0 ? totalCost / totalQuantity : 0;

  return {
    perLot,
    totalUnrealizedPnL,
    totalQuantity,
    weightedAvgBuyPrice,
  };
}

/**
 * Type guard to check if a FIFO result is an error.
 */
export function isFIFOError(result: FIFOResult | FIFOError): result is FIFOError {
  return 'error' in result;
}
