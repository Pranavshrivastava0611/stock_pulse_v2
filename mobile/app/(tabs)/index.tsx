import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { usePortfolio } from '../../src/hooks/usePortfolio';
import { useWebSocket } from '../../src/hooks/useWebSocket';
import { usePortfolioStore } from '../../src/store/portfolioStore';
import { useAuthStore } from '../../src/store/authStore';
import { HoldingRow } from '../../src/components/HoldingRow';
import { SplitFlapPrice } from '../../src/components/SplitFlapPrice';
import { colors } from '../../src/theme/colors';
import { fonts, fontWeights } from '../../src/theme/typography';
import { formatCurrency, formatPercent, getPnLGlyph } from '../../src/utils/formatCurrency';

export default function PortfolioHomeScreen() {
  const router = useRouter();
  const { isConnected } = useWebSocket();
  const { isLoading, refetch, isRefetching } = usePortfolio();

  const holdings = usePortfolioStore((state) => state.holdings);
  const totalValue = usePortfolioStore((state) => state.totalValue);
  const totalUnrealizedPnL = usePortfolioStore((state) => state.totalUnrealizedPnL);
  const totalUnrealizedPnLPercent = usePortfolioStore((state) => state.totalUnrealizedPnLPercent);
  const logout = useAuthStore((state) => state.logout);

  const formattedTotalValue = totalValue ? Math.round(totalValue).toString() : '0';

  const isGain = totalUnrealizedPnL > 0;
  const glyph = getPnLGlyph(totalUnrealizedPnL);
  const pnlWeight = isGain ? fontWeights.gain : fontWeights.loss;

  // Live Pulse animations
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.6);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withTiming(2.5, { duration: 1600 }),
      -1,
      false
    );
    pulseOpacity.value = withRepeat(
      withTiming(0, { duration: 1600 }),
      -1,
      false
    );
  }, []);

  const pulsingRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  return (
    <SafeAreaView style={styles.container}>
      {/* Signature Inverted Departure Board Header */}
      <View style={styles.signatureHeader}>
        <View style={styles.headerTopRow}>
          <Text style={styles.headerLabel}>PORTFOLIO VALUE (INR)</Text>
          <View style={styles.connectionStatus}>
            <View style={styles.statusDotContainer}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isConnected ? colors.up : colors.text.muted },
                ]}
              />
              {isConnected && (
                <Animated.View
                  style={[
                    styles.pulsingRing,
                    { backgroundColor: colors.up },
                    pulsingRingStyle,
                  ]}
                />
              )}
            </View>
            <Text style={styles.statusText}>{isConnected ? 'LIVE' : 'OFFLINE'}</Text>
          </View>
        </View>

        <View style={styles.tickerContainer}>
          <Text style={styles.currencySymbol}>₹</Text>
          <SplitFlapPrice
            value={formattedTotalValue}
            size={34}
            textColor={colors.secondary}
            backgroundColor="#11131C"
          />
        </View>

        <View style={styles.pnlHeaderRow}>
          <Text style={[styles.headerPnlText, { fontWeight: pnlWeight, color: isGain ? colors.up : totalUnrealizedPnL < 0 ? colors.down : colors.text.primary }]}>
            UNREALIZED P&L: {glyph} {formatCurrency(totalUnrealizedPnL)} ({formatPercent(totalUnrealizedPnLPercent)})
          </Text>
          <TouchableOpacity onPress={logout} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.logoutText}>EXIT</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Holdings List */}
      <FlatList
        data={holdings}
        keyExtractor={(item) => item.symbol}
        renderItem={({ item, index }) => (
          <HoldingRow
            holding={item}
            index={index}
            onPress={() => router.push(`/symbol/${item.symbol}`)}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.text.primary}
          />
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                No stock holdings found in your ledger.
              </Text>
              <Text style={styles.emptySubtext}>
                Tap 'ADD TX' below to record a buy transaction and initialize your FIFO lot tracking.
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={[
          styles.listContent,
          holdings.length === 0 ? styles.emptyListContent : null,
        ]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  signatureHeader: {
    backgroundColor: colors.headerBackground,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.text.secondary,
    letterSpacing: 1.5,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDotContainer: {
    width: 8,
    height: 8,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    zIndex: 2,
  },
  pulsingRing: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    zIndex: 1,
  },
  statusText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.text.primary,
    letterSpacing: 1,
  },
  tickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
  },
  currencySymbol: {
    fontFamily: fonts.monoBold,
    fontSize: 32,
    color: colors.text.primary,
    marginRight: 6,
  },
  pnlHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  headerPnlText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text.primary,
  },
  logoutText: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    color: colors.text.secondary,
    letterSpacing: 1,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: fonts.sansMedium,
    fontSize: 15,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  listContent: {
    paddingVertical: 12,
    paddingBottom: 110, // Extra padding to clear the custom floating bottom tab bar
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 110,
  },
});
