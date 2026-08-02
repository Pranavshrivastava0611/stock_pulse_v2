import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SplitFlapDigit } from './SplitFlapDigit';
import { colors } from '../theme/colors';

interface SplitFlapPriceProps {
  value: string;
  size?: number;
  textColor?: string;
  backgroundColor?: string;
}

export const SplitFlapPrice: React.FC<SplitFlapPriceProps> = ({
  value,
  size = 28,
  textColor = colors.text.primary,
  backgroundColor = '#181817',
}) => {
  const characters = value.split('');

  return (
    <View style={styles.row}>
      {characters.map((char, index) => (
        <SplitFlapDigit
          key={`${index}-${char}`}
          char={char}
          size={size}
          textColor={textColor}
          backgroundColor={backgroundColor}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
