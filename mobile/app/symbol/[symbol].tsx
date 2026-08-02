import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTransactions } from '../../src/hooks/useTransactions';
import { usePortfolioStore } from '../../src/store/portfolioStore';
import { SplitFlapPrice } from '../../src/components/SplitFlapPrice';
import { colors } from '../../src/theme/colors';
import { fonts, fontWeights } from '../../src/theme/typography';
import { formatCurrency, formatPercent, getPnLGlyph } from '../../src/utils/formatCurrency';
import { formatDate } from '../../src/utils/formatDate';

export default function SymbolDetailScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const normalizedSymbol = (symbol || '').toUpperCase();

  const { data, isLoading } = useTransactions(normalizedSymbol);
  const livePriceEntry = usePortfolioStore((state) => state.livePrices[normalizedSymbol]);

  const openLots = data?.openLots || [];
  const transactions = data?.transactions || [];
  const currentPrice = livePriceEntry?.price ?? null;

  const formattedPrice = currentPrice !== null ? currentPrice.toFixed(2) : null;

  return (
    <SafeAreaView style={styles.container}>
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.text.primary} size="small" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header Banner */}
          <Animated.View
            entering={FadeInDown.delay(100).springify().damping(15)}
            style={styles.headerCard}
          >
            <View style={styles.headerGlowLine} />
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.symbolLabel}>TICKER SYMBOL</Text>
                <Text style={styles.symbolTitle}>{normalizedSymbol}</Text>
              </View>
              <View style={styles.priceContainer}>
                <Text style={styles.priceLabel}>LIVE PRICE (INR)</Text>
                <View style={styles.priceFlapWrapper}>
                  {formattedPrice !== null ? (
                    <SplitFlapPrice
                      value={formattedPrice}
                      size={22}
                      textColor={colors.secondary}
                      backgroundColor="#11131C"
                    />
                  ) : (
                    <Text style={styles.priceValuePlaceholder}>₹ --.--</Text>
                  )}
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Open Lots Section */}
          <Animated.View
            entering={FadeInDown.delay(200).springify().damping(15)}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>OPEN BUY LOTS ({openLots.length})</Text>
            {openLots.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No currently open buy lots for {normalizedSymbol}.</Text>
              </View>
            ) : (
              <View style={styles.tableCard}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.colHeader, { flex: 1.2 }]}>BUY DATE</Text>
                  <Text style={[styles.colHeader, { flex: 0.8, textAlign: 'right' }]}>QTY</Text>
                  <Text style={[styles.colHeader, { flex: 1.2, textAlign: 'right' }]}>BUY PRICE</Text>
                  <Text style={[styles.colHeader, { flex: 1.4, textAlign: 'right' }]}>UNREALIZED P&L</Text>
                </View>

                {openLots.map((lot: any, idx: number) => {
                  const buyPrice = Number(lot.buy_price);
                  const qty = Number(lot.quantity);
                  const unrealizedPnL = currentPrice !== null ? (currentPrice - buyPrice) * qty : 0;
                  const glyph = getPnLGlyph(unrealizedPnL);
                  const isGain = unrealizedPnL > 0;
                  const pnlWeight = isGain ? fontWeights.gain : fontWeights.loss;
                  const pnlColor = isGain ? colors.up : unrealizedPnL < 0 ? colors.down : colors.text.secondary;

                  return (
                    <View
                      key={lot.id}
                      style={[
                        styles.tableRow,
                        idx === openLots.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <Text style={[styles.cellText, { flex: 1.2 }]}>{formatDate(lot.buy_date)}</Text>
                      <Text style={[styles.cellMono, { flex: 0.8, textAlign: 'right' }]}>{qty}</Text>
                      <Text style={[styles.cellMono, { flex: 1.2, textAlign: 'right' }]}>
                        {formatCurrency(buyPrice)}
                      </Text>
                      <Text
                        style={[
                          styles.cellMono,
                          { flex: 1.4, textAlign: 'right', fontWeight: pnlWeight, color: pnlColor },
                        ]}
                      >
                        {glyph} {formatCurrency(unrealizedPnL)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </Animated.View>

          {/* Closed Lots / History Section */}
          <Animated.View
            entering={FadeInDown.delay(300).springify().damping(15)}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>TRANSACTION AUDIT LOG</Text>
            {transactions.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No past transaction history found.</Text>
              </View>
            ) : (
              <View style={styles.tableCard}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.colHeader, { flex: 1.2 }]}>DATE</Text>
                  <Text style={[styles.colHeader, { flex: 0.8 }]}>TYPE</Text>
                  <Text style={[styles.colHeader, { flex: 0.8, textAlign: 'right' }]}>QTY</Text>
                  <Text style={[styles.colHeader, { flex: 1.2, textAlign: 'right' }]}>PRICE</Text>
                  <Text style={[styles.colHeader, { flex: 1.4, textAlign: 'right' }]}>REALIZED P&L</Text>
                </View>

                {transactions.map((tx: any, idx: number) => {
                  const realizedPnL = tx.realized_pnl !== null ? Number(tx.realized_pnl) : null;
                  const isGain = realizedPnL !== null && realizedPnL > 0;
                  const glyph = realizedPnL !== null ? getPnLGlyph(realizedPnL) : '';
                  const pnlWeight = isGain ? fontWeights.gain : fontWeights.loss;
                  const pnlColor = isGain ? colors.up : (realizedPnL !== null && realizedPnL < 0) ? colors.down : colors.text.secondary;

                  return (
                    <View
                      key={tx.id}
                      style={[
                        styles.tableRow,
                        idx === transactions.length - 1 && { borderBottomWidth: 0 },
                      ]}
                    >
                      <Text style={[styles.cellText, { flex: 1.2 }]}>{formatDate(tx.timestamp)}</Text>
                      <Text
                        style={[
                          styles.cellText,
                          {
                            flex: 0.8,
                            fontFamily: fonts.monoMedium,
                            color: tx.type === 'BUY' ? colors.secondary : colors.primary,
                          },
                        ]}
                      >
                        {tx.type}
                      </Text>
                      <Text style={[styles.cellMono, { flex: 0.8, textAlign: 'right' }]}>
                        {Number(tx.quantity)}
                      </Text>
                      <Text style={[styles.cellMono, { flex: 1.2, textAlign: 'right' }]}>
                        {formatCurrency(Number(tx.price))}
                      </Text>
                      <Text
                        style={[
                          styles.cellMono,
                          { flex: 1.4, textAlign: 'right', fontWeight: pnlWeight, color: pnlColor },
                        ]}
                      >
                        {realizedPnL !== null ? `${glyph} ${formatCurrency(realizedPnL)}` : '—'}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </Animated.View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingVertical: 16,
    paddingBottom: 40,
    gap: 20,
  },
  headerCard: {
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 18,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  headerGlowLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.primary,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  symbolLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.text.secondary,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  symbolTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 26,
    color: colors.text.primary,
    letterSpacing: 1,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.text.secondary,
    letterSpacing: 1,
    marginBottom: 4,
  },
  priceFlapWrapper: {
    height: 28,
    justifyContent: 'center',
  },
  priceValuePlaceholder: {
    fontFamily: fonts.monoMedium,
    fontSize: 18,
    color: colors.text.muted,
  },
  section: {
    marginHorizontal: 16,
  },
  sectionTitle: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.text.secondary,
    letterSpacing: 1.2,
    marginBottom: 10,
    marginLeft: 4,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  emptyText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.muted,
  },
  tableCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  colHeader: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.text.secondary,
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    alignItems: 'center',
  },
  cellText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.text.primary,
  },
  cellMono: {
    fontFamily: fonts.mono,
    fontSize: 12,
  },
});
