import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

interface SplitFlapDigitProps {
  char: string;
  size?: number;
  textColor?: string;
  backgroundColor?: string;
}

export const SplitFlapDigit: React.FC<SplitFlapDigitProps> = ({
  char,
  size = 28,
  textColor = colors.text.primary,
  backgroundColor = '#181817',
}) => {
  const [prevChar, setPrevChar] = useState(char);
  const [currentChar, setCurrentChar] = useState(char);

  const flipAnimation = useSharedValue(0);

  useEffect(() => {
    if (char !== currentChar) {
      setPrevChar(currentChar);
      setCurrentChar(char);
      flipAnimation.value = 0;
      flipAnimation.value = withTiming(1, {
        duration: 250,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      });
    }
  }, [char]);

  // Top flap flip down (0 to -90 deg)
  const topAnimatedStyle = useAnimatedStyle(() => {
    const rotateValue = flipAnimation.value * -90;
    return {
      transform: [
        { perspective: 400 },
        { rotateX: `${rotateValue}deg` },
      ],
      opacity: flipAnimation.value > 0.5 ? 0 : 1,
    };
  });

  // Bottom flap flip down (90 to 0 deg)
  const bottomAnimatedStyle = useAnimatedStyle(() => {
    const rotateValue = (1 - flipAnimation.value) * 90;
    return {
      transform: [
        { perspective: 400 },
        { rotateX: `${rotateValue}deg` },
      ],
      opacity: flipAnimation.value <= 0.5 ? 0 : 1,
    };
  });

  const width = Math.round(size * 0.72);
  const height = size;
  const halfHeight = Math.round(height / 2);
  const fontSize = Math.round(size * 0.75);

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      {/* Background Static Top (new char) */}
      <View style={[styles.half, styles.topHalf, { height: halfHeight }]}>
        <Text style={[styles.text, { fontSize, color: textColor, top: 0 }]}>
          {currentChar}
        </Text>
      </View>

      {/* Background Static Bottom (old char) */}
      <View style={[styles.half, styles.bottomHalf, { height: halfHeight, top: halfHeight }]}>
        <Text style={[styles.text, { fontSize, color: textColor, top: -halfHeight }]}>
          {prevChar}
        </Text>
      </View>

      {/* Animated Top Flap (old char flipping away) */}
      <Animated.View
        style={[
          styles.half,
          styles.topHalf,
          { height: halfHeight },
          topAnimatedStyle,
        ]}
      >
        <Text style={[styles.text, { fontSize, color: textColor, top: 0 }]}>
          {prevChar}
        </Text>
      </Animated.View>

      {/* Animated Bottom Flap (new char flipping into view) */}
      <Animated.View
        style={[
          styles.half,
          styles.bottomHalf,
          { height: halfHeight, top: halfHeight },
          bottomAnimatedStyle,
        ]}
      >
        <Text style={[styles.text, { fontSize, color: textColor, top: -halfHeight }]}>
          {currentChar}
        </Text>
      </Animated.View>

      {/* Horizontal split-flap line divider */}
      <View style={[styles.divider, { top: halfHeight - 0.5 }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 2,
    overflow: 'hidden',
    marginHorizontal: 1,
    borderWidth: 0.5,
    borderColor: '#262624',
    position: 'relative',
  },
  half: {
    width: '100%',
    position: 'absolute',
    left: 0,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  topHalf: {
    top: 0,
  },
  bottomHalf: {
    bottom: 0,
  },
  text: {
    fontFamily: fonts.monoMedium,
    textAlign: 'center',
    position: 'absolute',
  },
  divider: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#0A0A0A',
    zIndex: 10,
  },
});
