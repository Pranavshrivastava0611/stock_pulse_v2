import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { Feather } from '@expo/vector-icons';

export const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const [containerWidth, setContainerWidth] = useState(0);

  const getTabIconAndLabel = (routeName: string) => {
    switch (routeName) {
      case 'index':
        return { icon: 'briefcase' as const, label: 'PORTFOLIO' };
      case 'summary':
        return { icon: 'pie-chart' as const, label: 'SUMMARY' };
      case 'add':
        return { icon: 'plus-circle' as const, label: 'ADD TX' };
      default:
        return { icon: 'help-circle' as const, label: 'TAB' };
    }
  };

  const totalTabs = state.routes.length;
  const paddingHorizontal = 10;
  const usableWidth = containerWidth - paddingHorizontal * 2;
  const tabWidth = usableWidth / totalTabs;

  const animatedIndicatorStyle = useAnimatedStyle(() => {
    if (containerWidth === 0) return { opacity: 0 };
    return {
      width: tabWidth,
      transform: [
        {
          translateX: withSpring(state.index * tabWidth, {
            damping: 18,
            stiffness: 130,
          }),
        },
      ],
      opacity: 1,
    };
  });

  return (
    <View
      style={styles.outerContainer}
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {containerWidth > 0 && (
        <View style={[styles.indicatorWrapper, { left: paddingHorizontal, width: usableWidth }]}>
          <Animated.View style={[styles.indicator, animatedIndicatorStyle]} />
        </View>
      )}

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const { icon, label } = getTabIconAndLabel(route.name);

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        const activeColor = colors.secondary; // Neon Cyan for active state
        const inactiveColor = colors.text.muted;

        return (
          <TouchableOpacity
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={(options as any).tabBarTestID || (options as any).tabBarButtonTestID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tabItem}
            activeOpacity={0.7}
          >
            <Feather
              name={icon}
              size={20}
              color={isFocused ? activeColor : inactiveColor}
              style={styles.icon}
            />
            <Text
              style={[
                styles.label,
                {
                  color: isFocused ? colors.text.primary : inactiveColor,
                  fontFamily: isFocused ? fonts.monoMedium : fonts.mono,
                },
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 24,
    left: '4%',
    right: '4%',
    height: 68,
    backgroundColor: 'rgba(21, 23, 34, 0.92)',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(79, 70, 229, 0.35)', // Electric Indigo semi-transparent border
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    // Native shadows
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  indicatorWrapper: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 0,
  },
  indicator: {
    height: 44,
    backgroundColor: 'rgba(79, 70, 229, 0.16)', // Subtle electric indigo glowing backdrop
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(79, 70, 229, 0.4)',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    zIndex: 1,
  },
  icon: {
    marginBottom: 4,
  },
  label: {
    fontSize: 9,
    letterSpacing: 1,
  },
});

export default CustomTabBar;
