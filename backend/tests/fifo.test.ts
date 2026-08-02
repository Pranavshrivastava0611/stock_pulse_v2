import { describe, it, expect } from 'vitest';
import {
  executeFIFOSell,
  computeUnrealizedPnL,
  isFIFOError,
  LotInput,
} from '../src/services/fifo';

describe('FIFO Cost-Basis Engine', () => {
  it('case 1: single buy and single full sell', () => {
    const openLots: LotInput[] = [
      { id: 'lot-1', quantity: 10, buyPrice: 100, buyDate: new Date('2026-01-01') },
    ];

    const result = executeFIFOSell(openLots, 10, 150);

    expect(isFIFOError(result)).toBe(false);
    if (isFIFOError(result)) return;

    expect(result.realizedPnL).toBe(500); // (150 - 100) * 10
    expect(result.consumedLots).toHaveLength(1);
    expect(result.consumedLots[0]).toEqual({
      lotId: 'lot-1',
      quantityConsumed: 10,
      costBasis: 100,
      pnlContribution: 500,
    });
    expect(result.updatedLots[0]).toEqual({
      id: 'lot-1',
      remainingQuantity: 0,
      isClosed: true,
    });
  });

  it('case 2: partial sell from a single lot', () => {
    const openLots: LotInput[] = [
      { id: 'lot-1', quantity: 10, buyPrice: 100, buyDate: new Date('2026-01-01') },
    ];

    const result = executeFIFOSell(openLots, 4, 150);

    expect(isFIFOError(result)).toBe(false);
    if (isFIFOError(result)) return;

    expect(result.realizedPnL).toBe(200); // (150 - 100) * 4
    expect(result.consumedLots).toHaveLength(1);
    expect(result.consumedLots[0]).toEqual({
      lotId: 'lot-1',
      quantityConsumed: 4,
      costBasis: 100,
      pnlContribution: 200,
    });
    expect(result.updatedLots[0]).toEqual({
      id: 'lot-1',
      remainingQuantity: 6,
      isClosed: false,
    });
  });

  it('case 3: sell spanning multiple lots (partial consume second lot)', () => {
    const openLots: LotInput[] = [
      { id: 'lot-1', quantity: 10, buyPrice: 100, buyDate: new Date('2026-01-01') },
      { id: 'lot-2', quantity: 10, buyPrice: 200, buyDate: new Date('2026-01-02') },
    ];

    // Selling 15 shares @ 250
    // Lot 1: 10 shares @ 100 -> PnL = (250 - 100) * 10 = 1500
    // Lot 2: 5 shares @ 200  -> PnL = (250 - 200) * 5  = 250
    // Total Realized PnL = 1750
    const result = executeFIFOSell(openLots, 15, 250);

    expect(isFIFOError(result)).toBe(false);
    if (isFIFOError(result)) return;

    expect(result.realizedPnL).toBe(1750);
    expect(result.consumedLots).toHaveLength(2);
    expect(result.consumedLots[0]).toEqual({
      lotId: 'lot-1',
      quantityConsumed: 10,
      costBasis: 100,
      pnlContribution: 1500,
    });
    expect(result.consumedLots[1]).toEqual({
      lotId: 'lot-2',
      quantityConsumed: 5,
      costBasis: 200,
      pnlContribution: 250,
    });

    expect(result.updatedLots).toEqual([
      { id: 'lot-1', remainingQuantity: 0, isClosed: true },
      { id: 'lot-2', remainingQuantity: 5, isClosed: false },
    ]);
  });

  it('case 4: sell spanning three lots completely', () => {
    const openLots: LotInput[] = [
      { id: 'lot-1', quantity: 5, buyPrice: 50, buyDate: new Date('2026-01-01') },
      { id: 'lot-2', quantity: 5, buyPrice: 100, buyDate: new Date('2026-01-02') },
      { id: 'lot-3', quantity: 5, buyPrice: 150, buyDate: new Date('2026-01-03') },
    ];

    // Sell all 15 @ 200
    // Lot 1: 5 * (200 - 50) = 750
    // Lot 2: 5 * (200 - 100) = 500
    // Lot 3: 5 * (200 - 150) = 250
    // Total = 1500
    const result = executeFIFOSell(openLots, 15, 200);

    expect(isFIFOError(result)).toBe(false);
    if (isFIFOError(result)) return;

    expect(result.realizedPnL).toBe(1500);
    expect(result.updatedLots.every((l) => l.isClosed)).toBe(true);
  });

  it('case 5: insufficient shares error', () => {
    const openLots: LotInput[] = [
      { id: 'lot-1', quantity: 5, buyPrice: 100, buyDate: new Date('2026-01-01') },
    ];

    const result = executeFIFOSell(openLots, 10, 150);

    expect(isFIFOError(result)).toBe(true);
    if (!isFIFOError(result)) return;

    expect(result.availableQuantity).toBe(5);
    expect(result.requestedQuantity).toBe(10);
    expect(result.error).toContain('Insufficient shares');
  });

  it('case 6: unsorted input lots are processed in chronological FIFO order', () => {
    // Pass lots out of order by buyDate
    const openLots: LotInput[] = [
      { id: 'lot-new', quantity: 10, buyPrice: 200, buyDate: new Date('2026-01-05') },
      { id: 'lot-old', quantity: 10, buyPrice: 100, buyDate: new Date('2026-01-01') },
    ];

    const result = executeFIFOSell(openLots, 5, 250);

    expect(isFIFOError(result)).toBe(false);
    if (isFIFOError(result)) return;

    // Oldest lot should be consumed first despite array order
    expect(result.consumedLots[0].lotId).toBe('lot-old');
    expect(result.consumedLots[0].pnlContribution).toBe(750); // (250 - 100) * 5
  });

  it('computeUnrealizedPnL: correctly calculates unrealized P&L and weighted avg buy price', () => {
    const openLots: LotInput[] = [
      { id: 'lot-1', quantity: 10, buyPrice: 100, buyDate: new Date('2026-01-01') },
      { id: 'lot-2', quantity: 10, buyPrice: 200, buyDate: new Date('2026-01-02') },
    ];

    const livePrice = 175;
    const summary = computeUnrealizedPnL(openLots, livePrice);

    expect(summary.totalQuantity).toBe(20);
    expect(summary.weightedAvgBuyPrice).toBe(150); // (10*100 + 10*200) / 20
    expect(summary.totalUnrealizedPnL).toBe(500); // (175 - 150) * 20
    expect(summary.perLot[0].unrealizedPnL).toBe(750); // (175 - 100) * 10
    expect(summary.perLot[1].unrealizedPnL).toBe(-250); // (175 - 200) * 10
  });
});
