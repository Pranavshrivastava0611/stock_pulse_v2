import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { formatCurrency } from '../utils/formatCurrency';

interface AllocationItem {
  symbol: string;
  value: number;
  percentage: number;
  quantity: number;
}

interface AllocationChartProps {
  allocation: AllocationItem[];
}

// Premium color palette for allocation chart slices matching active theme
const COLOR_PALETTE = [
  '#4F46E5', // Electric Indigo
  '#06B6D4', // Neon Cyan
  '#10B981', // Emerald Green
  '#EC4899', // Hot Pink
  '#F59E0B', // Amber Orange
  '#818CF8', // Subtle Light Indigo
];

export const AllocationChart: React.FC<AllocationChartProps> = ({ allocation }) => {
  if (!allocation || allocation.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No portfolio allocation data available.</Text>
      </View>
    );
  }

  const screenWidth = Dimensions.get('window').width - 64; // Adjust width for container padding

  const chartData = allocation.map((item, index) => ({
    name: item.symbol,
    population: item.value,
    color: COLOR_PALETTE[index % COLOR_PALETTE.length],
    legendFontColor: colors.text.secondary,
    legendFontSize: 11,
  }));

  const chartConfig = {
    backgroundGradientFrom: colors.background,
    backgroundGradientTo: colors.background,
    color: (opacity = 1) => `rgba(244, 244, 242, ${opacity})`,
  };

  return (
    <View style={styles.container}>
      <PieChart
        data={chartData}
        width={screenWidth}
        height={180}
        chartConfig={chartConfig}
        accessor="population"
        backgroundColor="transparent"
        paddingLeft="0"
        absolute={false}
      />

      <View style={styles.legendContainer}>
        {allocation.map((item, index) => (
          <View key={item.symbol} style={styles.legendRow}>
            <View style={styles.symbolGroup}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: COLOR_PALETTE[index % COLOR_PALETTE.length] },
                ]}
              />
              <Text style={styles.symbolText}>{item.symbol}</Text>
            </View>

            <View style={styles.valGroup}>
              <Text style={styles.valText}>{formatCurrency(item.value)}</Text>
              <Text style={styles.pctText}>{item.percentage.toFixed(1)}%</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 12,
  },
  emptyContainer: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.text.muted,
  },
  legendContainer: {
    width: '100%',
    marginTop: 16,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  symbolGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  symbolText: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.text.primary,
  },
  valGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  valText: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.text.primary,
    marginRight: 12,
  },
  pctText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text.secondary,
    width: 45,
    textAlign: 'right',
  },
});
