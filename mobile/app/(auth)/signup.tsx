import React, { useState } from 'react';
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
import { api } from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';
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

export default function SignupScreen() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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
            <ClassyInput
              label="EMAIL ADDRESS"
              value={email}
              onChangeText={setEmail}
              placeholder="user@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <ClassyInput
              label="PASSWORD"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
              secureTextEntry
            />

            <ClassyInput
              label="CONFIRM PASSWORD"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Repeat password"
              secureTextEntry
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleSignup}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={colors.buttonText} size="small" />
              ) : (
                <Text style={styles.buttonText}>SIGN UP</Text>
              )}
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
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 24,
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
    borderRadius: 8,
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
  button: {
    backgroundColor: colors.buttonBackground,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 10,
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
