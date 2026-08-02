import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { usePortfolioSummary } from '../../src/hooks/usePortfolio';
import { AllocationChart } from '../../src/components/AllocationChart';
import { colors } from '../../src/theme/colors';
import { fonts, fontWeights } from '../../src/theme/typography';
import { formatCurrency, formatPercent, getPnLGlyph } from '../../src/utils/formatCurrency';

export default function PortfolioSummaryScreen() {
  const { data, isLoading, refetch, isRefetching } = usePortfolioSummary();

  const totalValue = data?.totalValue ?? 0;
  const totalCost = data?.totalCost ?? 0;
  const totalUnrealizedPnL = data?.totalUnrealizedPnL ?? 0;
  const totalUnrealizedPnLPercent = data?.totalUnrealizedPnLPercent ?? 0;
  const totalRealizedPnL = data?.totalRealizedPnL ?? 0;
  const allocation = data?.allocation ?? [];

  const unrealizedGain = totalUnrealizedPnL > 0;
  const unrealizedGlyph = getPnLGlyph(totalUnrealizedPnL);
  const unrealizedWeight = unrealizedGain ? fontWeights.gain : fontWeights.loss;

  const realizedGain = totalRealizedPnL > 0;
  const realizedGlyph = getPnLGlyph(totalRealizedPnL);
  const realizedWeight = realizedGain ? fontWeights.gain : fontWeights.loss;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>PORTFOLIO SUMMARY</Text>
        <Text style={styles.headerSubtitle}>Ledger overview & asset allocation</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.text.primary}
          />
        }
      >
        {/* Metric Section: Total Portfolio Value */}
        <Animated.View
          entering={FadeInDown.delay(100).springify().damping(15)}
          style={styles.mainCard}
        >
          <View style={styles.glowTopBar} />
          <Text style={styles.metricLabel}>TOTAL PORTFOLIO VALUE</Text>
          <Text style={styles.metricPrimaryValue}>{formatCurrency(totalValue)}</Text>
          <View style={styles.cardDivider} />
          <Text style={styles.metricSubtext}>TOTAL COST BASIS: {formatCurrency(totalCost)}</Text>
        </Animated.View>

        {/* Row Grid: P&L Breakdown */}
        <View style={styles.gridContainer}>
          <Animated.View
            entering={FadeInDown.delay(200).springify().damping(15)}
            style={styles.gridCellCard}
          >
            <Text style={styles.metricLabel}>UNREALIZED P&L</Text>
            <Text
              style={[
                styles.gridValue,
                {
                  fontWeight: unrealizedWeight,
                  color: unrealizedGain ? colors.up : totalUnrealizedPnL < 0 ? colors.down : colors.text.primary,
                },
              ]}
            >
              {unrealizedGlyph} {formatCurrency(totalUnrealizedPnL)}
            </Text>
            <Text style={styles.gridSubtext}>{formatPercent(totalUnrealizedPnLPercent)}</Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(300).springify().damping(15)}
            style={styles.gridCellCard}
          >
            <Text style={styles.metricLabel}>REALIZED P&L</Text>
            <Text
              style={[
                styles.gridValue,
                {
                  fontWeight: realizedWeight,
                  color: realizedGain ? colors.up : totalRealizedPnL < 0 ? colors.down : colors.text.primary,
                },
              ]}
            >
              {realizedGlyph} {formatCurrency(totalRealizedPnL)}
            </Text>
            <Text style={styles.gridSubtext}>FIFO Consumed Lots</Text>
          </Animated.View>
        </View>

        {/* Allocation Pie Chart Section */}
        <Animated.View
          entering={FadeInDown.delay(400).springify().damping(15)}
          style={styles.chartCard}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>ASSET ALLOCATION BY SYMBOL</Text>
          </View>
          <AllocationChart allocation={allocation} />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 18,
    color: colors.text.primary,
    letterSpacing: 1.5,
  },
  headerSubtitle: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 2,
  },
  scrollContent: {
    paddingVertical: 16,
    paddingBottom: 110, // Avoid bottom floating tab bar
    gap: 16,
  },
  mainCard: {
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  glowTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: colors.secondary, // Glowing Neon Cyan top edge
  },
  metricLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.text.secondary,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  metricPrimaryValue: {
    fontFamily: fonts.monoMedium,
    fontSize: 28,
    color: colors.text.primary,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 14,
  },
  metricSubtext: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text.muted,
  },
  gridContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  gridCellCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  gridValue: {
    fontFamily: fonts.monoMedium,
    fontSize: 15,
    color: colors.text.primary,
    marginTop: 4,
  },
  gridSubtext: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 6,
  },
  chartCard: {
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    paddingVertical: 18,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingBottom: 10,
  },
  sectionTitle: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.text.secondary,
    letterSpacing: 1.2,
  },
});
