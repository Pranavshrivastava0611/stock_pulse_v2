import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { HoldingData } from '../store/portfolioStore';
import { colors } from '../theme/colors';
import { fonts, fontWeights } from '../theme/typography';
import { formatCurrency, formatPercent, getPnLGlyph } from '../utils/formatCurrency';
import { formatTime } from '../utils/formatDate';

interface HoldingRowProps {
  holding: HoldingData;
  index: number;
  onPress: () => void;
}

export const HoldingRow: React.FC<HoldingRowProps> = ({ holding, onPress }) => {
  const isGain = holding.unrealizedPnL > 0;
  const isLoss = holding.unrealizedPnL < 0;
  const glyph = getPnLGlyph(holding.unrealizedPnL);
  const pnlColor = isGain ? colors.up : isLoss ? colors.down : colors.text.secondary;
  const pnlWeight = isGain ? fontWeights.gain : fontWeights.loss;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.leftCol}>
        <Text style={styles.symbol}>{holding.symbol}</Text>
        <Text style={styles.subtext}>
          QTY {holding.totalQuantity.toLocaleString()} • AVG {formatCurrency(holding.weightedAvgBuyPrice)}
        </Text>
      </View>

      <View style={styles.rightCol}>
        <View style={styles.priceRow}>
          {holding.currentPrice !== null ? (
            <Text style={[styles.livePrice, holding.isStale && styles.stalePrice]}>
              {formatCurrency(holding.currentPrice)}
            </Text>
          ) : (
            <Text style={styles.stalePrice}>₹ --.--</Text>
          )}
        </View>

        <View style={styles.pnlRow}>
          <Text style={[styles.pnlText, { fontWeight: pnlWeight, color: pnlColor }]}>
            {glyph} {formatPercent(holding.unrealizedPnLPercent)}
          </Text>
        </View>

        {holding.isStale && holding.priceTimestamp && (
          <Text style={styles.staleTag}>as of {formatTime(holding.priceTimestamp)}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 4,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingVertical: 14,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftCol: {
    flex: 1.2,
  },
  rightCol: {
    alignItems: 'flex-end',
    flex: 1,
  },
  symbol: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 15,
    color: colors.text.primary,
    marginBottom: 4,
  },
  subtext: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text.secondary,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  livePrice: {
    fontFamily: fonts.monoMedium,
    fontSize: 14,
    color: colors.text.primary,
  },
  stalePrice: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.text.muted,
  },
  pnlRow: {
    marginTop: 2,
  },
  pnlText: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
  },
  staleTag: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text.muted,
    marginTop: 2,
  },
});
