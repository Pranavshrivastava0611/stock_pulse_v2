/**
 * StockPulse Theme — Typography
 * Two typefaces only:
 * - IBMPlexMono: tabular/monospaced numeral face for all numbers, prices, quantities, dates, and P&L figures
 * - Inter: clean grotesk for labels and UI chrome
 */
export const fonts = {
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoBold: 'IBMPlexMono_700Bold',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
};

export const fontSizes = {
  xs: 11,
  sm: 13,
  base: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
  ticker: 34,
};

export const fontWeights = {
  gain: '500' as const, // Medium weight for positive P&L / gains
  loss: '400' as const, // Regular weight for negative P&L / losses
};
