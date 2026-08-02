import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  TextInputProps,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';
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

export default function SignupScreen() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

  const handleSignup = async () => {
    if (!email || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await api.post('/auth/signup', { email, password });
      const { token, user } = response.data;
      await setAuth(token, user);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Registration failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <View style={styles.cardContainer}>
          <View style={styles.accentGlowLine} />

          <View style={styles.headerGroup}>
            <Text style={styles.brandTitle}>CREATE ACCOUNT</Text>
            <Text style={styles.brandSubtitle}>Start tracking your portfolio with FIFO P&L accuracy</Text>
          </View>

          {errorMessage ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.formGroup}>
            <GlowingInput
              label="EMAIL ADDRESS"
              value={email}
              onChangeText={setEmail}
              placeholder="user@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <GlowingInput
              label="PASSWORD"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry
            />

            <GlowingInput
              label="CONFIRM PASSWORD"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repeat password"
              secureTextEntry
            />

            <TouchableOpacity
              onPress={handleSignup}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={loading}
              activeOpacity={1}
            >
              <Animated.View style={[styles.button, animatedButtonStyle]}>
                {loading ? (
                  <ActivityIndicator color={colors.buttonText} size="small" />
                ) : (
                  <Text style={styles.buttonText}>SIGN UP</Text>
                )}
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>Already have an account? Log in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  cardContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 24,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  accentGlowLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.primary,
  },
  headerGroup: {
    marginBottom: 24,
  },
  brandTitle: {
    fontFamily: fonts.monoBold,
    fontSize: 24,
    color: colors.text.primary,
    letterSpacing: 2,
  },
  brandSubtitle: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 6,
    lineHeight: 18,
  },
  errorContainer: {
    padding: 12,
    backgroundColor: colors.errorBackground,
    borderWidth: 1,
    borderColor: colors.divider,
    marginBottom: 20,
    borderRadius: 10,
  },
  errorText: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.primary,
  },
  formGroup: {
    gap: 14,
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
  },
  input: {
    fontFamily: fonts.mono,
    fontSize: 15,
    color: colors.text.primary,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  button: {
    backgroundColor: colors.buttonBackground,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 10,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: {
    fontFamily: fonts.monoBold,
    fontSize: 14,
    color: colors.buttonText,
    letterSpacing: 1,
  },
  linkButton: {
    alignItems: 'center',
    marginTop: 10,
  },
  linkText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.text.secondary,
  },
});
