import React, { useState } from 'react';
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
import { useAddTransaction } from '../../src/hooks/useTransactions';
import { colors } from '../../src/theme/colors';
import { fonts } from '../../src/theme/typography';

interface ClassyInputProps extends TextInputProps {
  label: string;
}

const ClassyInput: React.FC<ClassyInputProps> = ({ label, ...props }) => {
  const [isFocused, setIsFocused] = useState(false);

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
      <View
        style={[
          styles.inputContainer,
          {
            borderColor: isFocused ? colors.primary : colors.divider,
            backgroundColor: isFocused ? 'rgba(79, 70, 229, 0.03)' : colors.inputBackground,
          },
        ]}
      >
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
      </View>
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
          {/* Flat Segmented BUY / SELL Selector Toggle */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                type === 'BUY' && styles.toggleBtnActive,
              ]}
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
              style={[
                styles.toggleBtn,
                type === 'SELL' && styles.toggleBtnActive,
              ]}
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

          {/* Form Fields */}
          <View style={styles.formGroup}>
            <ClassyInput
              label="STOCK SYMBOL"
              value={symbol}
              onChangeText={(val) => setSymbol(val.toUpperCase())}
              placeholder="e.g. AAPL, RELIANCE"
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <ClassyInput
              label="QUANTITY"
              value={quantity}
              onChangeText={setQuantity}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            <ClassyInput
              label="PRICE PER SHARE (INR)"
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={addTxMutation.isPending}
              activeOpacity={0.8}
            >
              {addTxMutation.isPending ? (
                <ActivityIndicator color={colors.buttonText} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>
                  RECORD {type} TRANSACTION
                </Text>
              )}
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
    paddingBottom: 24, // Tab bar is inline, so standard padding is fine
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: 8,
    height: 48,
    marginBottom: 20,
    overflow: 'hidden',
    padding: 3,
  },
  toggleBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: colors.text.primary,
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
    borderRadius: 8,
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
    borderRadius: 8,
    borderWidth: 1,
  },
  input: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.text.primary,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  submitBtn: {
    backgroundColor: colors.buttonBackground,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 12,
  },
  submitBtnText: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    color: colors.buttonText,
    letterSpacing: 1,
  },
});
