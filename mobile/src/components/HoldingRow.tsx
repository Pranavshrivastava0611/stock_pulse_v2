import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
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

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export const HoldingRow: React.FC<HoldingRowProps> = ({ holding, index, onPress }) => {
  const isGain = holding.unrealizedPnL > 0;
  const isLoss = holding.unrealizedPnL < 0;
  const glyph = getPnLGlyph(holding.unrealizedPnL);
  const pnlColor = isGain ? colors.up : isLoss ? colors.down : colors.text.secondary;
  const pnlWeight = isGain ? fontWeights.gain : fontWeights.loss;

  return (
    <AnimatedTouchableOpacity
      entering={FadeInDown.delay(index * 70).springify().damping(15)}
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.75}
    >
      {/* Left indicator bar matching P&L direction */}
      <View style={[styles.accentBar, { backgroundColor: pnlColor }]} />
      
      <View style={styles.cardContent}>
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
              {glyph} {formatCurrency(holding.unrealizedPnL)} ({formatPercent(holding.unrealizedPnLPercent)})
            </Text>
          </View>

          {holding.isStale && holding.priceTimestamp && (
            <Text style={styles.staleTag}>as of {formatTime(holding.priceTimestamp)}</Text>
          )}
        </View>
      </View>
    </AnimatedTouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 6,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.divider,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  accentBar: {
    width: 4,
    height: '100%',
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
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
    fontSize: 16,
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
    fontSize: 15,
    color: colors.text.primary,
  },
  stalePrice: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.text.muted,
  },
  pnlRow: {
    marginTop: 2,
  },
  pnlText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
  },
  staleTag: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text.muted,
    marginTop: 2,
  },
});
