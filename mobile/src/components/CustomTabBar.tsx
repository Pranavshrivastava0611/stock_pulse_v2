import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { Feather } from '@expo/vector-icons';

export const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const insets = useSafeAreaInsets();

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

  return (
    <View
      style={[
        styles.outerContainer,
        {
          paddingBottom: insets.bottom || 8,
          height: 60 + (insets.bottom || 8),
        },
      ]}
    >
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

        const activeColor = colors.text.primary; // Classy white active state
        const inactiveColor = colors.text.muted;   // Muted grey inactive state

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
              size={19}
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
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginBottom: 4,
  },
  label: {
    fontSize: 9,
    letterSpacing: 1.2,
  },
});

export default CustomTabBar;
