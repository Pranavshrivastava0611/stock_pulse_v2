/**
 * Format numbers as Indian Rupee (₹) currency with fixed decimals.
 */
export function formatCurrency(amount: number | null | undefined, decimals = 2): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '₹ --.--';
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  const formatted = absAmount.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return isNegative ? `-₹${formatted}` : `₹${formatted}`;
}

/**
 * Format percentage with sign and fixed 2 decimals.
 */
export function formatPercent(percent: number | null | undefined): string {
  if (percent === null || percent === undefined || isNaN(percent)) {
    return '--.--%';
  }
  const prefix = percent > 0 ? '+' : '';
  return `${prefix}${percent.toFixed(2)}%`;
}

/**
 * Direction glyph: ▲ for gain/positive, ▼ for loss/negative, space for flat.
 */
export function getPnLGlyph(amount: number): string {
  if (amount > 0) return '▲';
  if (amount < 0) return '▼';
  return ' ';
}
