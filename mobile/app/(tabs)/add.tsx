import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  SafeAreaView,
  TextInputProps,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useAddTransaction } from '../../src/hooks/useTransactions';
import { colors } from '../../src/theme/colors';
import { fonts } from '../../src/theme/typography';

interface GlowingInputProps extends TextInputProps {
  label: string;
}

const GlowingInput: React.FC<GlowingInputProps> = ({ label, ...props }) => {
  const [isFocused, setIsFocused] = useState(false);
  const borderGlow = useSharedValue(0);

  useEffect(() => {
    borderGlow.value = withTiming(isFocused ? 1 : 0, { duration: 200 });
  }, [isFocused]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      borderColor: withTiming(isFocused ? colors.primary : colors.divider, {
        duration: 200,
      }),
      shadowColor: colors.primary,
      shadowOpacity: borderGlow.value * 0.35,
      shadowRadius: borderGlow.value * 8,
      shadowOffset: { width: 0, height: 0 },
      backgroundColor: withTiming(
        isFocused ? 'rgba(79, 70, 229, 0.04)' : colors.inputBackground,
        { duration: 200 }
      ),
    };
  });

  return (
    <View style={styles.inputWrapper}>
      <Text
        style={[
          styles.label,
          {
            color: isFocused ? colors.text.accent : colors.text.secondary,
          },
        ]}
      >
        {label}
      </Text>
      <Animated.View style={[styles.inputContainer, animatedStyle]}>
        <TextInput
          {...props}
          onFocus={(e) => {
            setIsFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            props.onBlur?.(e);
          }}
          style={styles.input}
          placeholderTextColor={colors.text.muted}
        />
      </Animated.View>
    </View>
  );
};

export default function AddTransactionScreen() {
  const router = useRouter();
  const addTxMutation = useAddTransaction();

  const [type, setType] = useState<'BUY' | 'SELL'>('BUY');
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Sliding toggle selector logic
  const [toggleWidth, setToggleWidth] = useState(0);
  const activePillOffset = useSharedValue(0);
  const paddingInset = 3;
  const pillWidth = (toggleWidth - paddingInset * 2) / 2;

  useEffect(() => {
    if (toggleWidth > 0) {
      activePillOffset.value = withSpring(type === 'BUY' ? 0 : pillWidth, {
        damping: 18,
        stiffness: 140,
      });
    }
  }, [type, toggleWidth, pillWidth]);

  const animatedPillStyle = useAnimatedStyle(() => {
    if (toggleWidth === 0) return { opacity: 0 };
    return {
      width: pillWidth,
      transform: [{ translateX: activePillOffset.value }],
      opacity: 1,
    };
  });

  // Tactile button animations
  const buttonScale = useSharedValue(1);
  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePressIn = () => {
    buttonScale.value = withTiming(0.96, { duration: 100 });
  };

  const handlePressOut = () => {
    buttonScale.value = withTiming(1, { duration: 100 });
  };

  const handleSubmit = async () => {
    setErrorMessage('');

    if (!symbol.trim()) {
      setErrorMessage('Please specify a stock ticker symbol.');
      return;
    }

    const parsedQty = parseFloat(quantity);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      setErrorMessage('Quantity must be a positive number greater than zero.');
      return;
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMessage('Price must be a valid non-negative number.');
      return;
    }

    try {
      await addTxMutation.mutateAsync({
        symbol: symbol.toUpperCase().trim(),
        type,
        quantity: parsedQty,
        price: parsedPrice,
      });

      // Reset form on success & navigate back
      setSymbol('');
      setQuantity('');
      setPrice('');
      router.push('/(tabs)');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to record transaction. Please try again.';
      setErrorMessage(msg);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ADD TRANSACTION</Text>
        <Text style={styles.headerSubtitle}>Record buy or sell order to update FIFO lots</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Custom Animated BUY / SELL Selector Toggle */}
          <View
            style={styles.toggleRow}
            onLayout={(e) => setToggleWidth(e.nativeEvent.layout.width)}
          >
            {toggleWidth > 0 && (
              <Animated.View style={[styles.togglePill, animatedPillStyle]} />
            )}
            <TouchableOpacity
              style={styles.toggleBtn}
              onPress={() => setType('BUY')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleText,
                  {
                    color: type === 'BUY' ? colors.background : colors.text.secondary,
                    fontFamily: type === 'BUY' ? fonts.monoBold : fonts.mono,
                  },
                ]}
              >
                BUY
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toggleBtn}
              onPress={() => setType('SELL')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleText,
                  {
                    color: type === 'SELL' ? colors.background : colors.text.secondary,
                    fontFamily: type === 'SELL' ? fonts.monoBold : fonts.mono,
                  },
                ]}
              >
                SELL
              </Text>
            </TouchableOpacity>
          </View>

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Form Fields wrapped in glowing input cards */}
          <View style={styles.formGroup}>
            <GlowingInput
              label="STOCK SYMBOL / TICKER"
              value={symbol}
              onChangeText={(val) => setSymbol(val.toUpperCase())}
              placeholder="e.g. AAPL, RELIANCE.BSE, TCS.NS"
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <GlowingInput
              label="QUANTITY (NUMBER OF SHARES)"
              value={quantity}
              onChangeText={setQuantity}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            <GlowingInput
              label="PRICE PER SHARE (INR)"
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            {/* Scale-animated submit button */}
            <TouchableOpacity
              onPress={handleSubmit}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={addTxMutation.isPending}
              activeOpacity={1}
            >
              <Animated.View style={[styles.submitBtn, animatedButtonStyle]}>
                {addTxMutation.isPending ? (
                  <ActivityIndicator color={colors.buttonText} size="small" />
                ) : (
                  <Text style={styles.submitBtnText}>
                    RECORD {type} TRANSACTION
                  </Text>
                )}
              </Animated.View>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 120, // Keep padded to clear floating custom tab bar
  },
  toggleRow: {
    flexDirection: 'row',
    position: 'relative',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.divider,
    borderRadius: 14,
    height: 52,
    marginBottom: 20,
    overflow: 'hidden',
    alignItems: 'center',
    padding: 3,
  },
  togglePill: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    backgroundColor: colors.text.primary,
    borderRadius: 10,
    shadowColor: '#FFF',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  toggleBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  toggleText: {
    fontSize: 13,
    letterSpacing: 1,
  },
  errorBanner: {
    padding: 12,
    backgroundColor: colors.errorBackground,
    borderWidth: 1,
    borderColor: colors.divider,
    marginBottom: 16,
    borderRadius: 10,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.primary,
  },
  formGroup: {
    gap: 16,
  },
  inputWrapper: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1,
    marginLeft: 4,
  },
  inputContainer: {
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  input: {
    fontFamily: fonts.mono,
    fontSize: 15,
    color: colors.text.primary,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  submitBtn: {
    backgroundColor: colors.buttonBackground,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 12,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    color: colors.buttonText,
    letterSpacing: 1,
  },
});
