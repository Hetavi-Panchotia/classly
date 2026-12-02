import React, { useState, useContext } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { AppInput } from '../components/inputs/AppInput';
import { AppButton } from '../components/buttons/AppButton';
import { AuthContext } from '../context/AuthContext';
import { colors, spacing, typography } from '../theme';

export const LoginScreen = ({ navigation }) => {
  const { signIn, loading } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing fields', 'Please enter both email and password');
      return;
    }
    try {
      setSubmitting(true);
      await signIn(email, password);
      // On success navigation will be handled by auth state change (e.g., splash) or you can redirect here
    } catch (e) {
      console.warn(e);
      Alert.alert('Login failed', e.response?.data?.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  const goToRegister = () => {
    navigation.navigate('Register');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.form}>
        <AppInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />
        <AppInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          style={styles.input}
        />
        <AppButton
          label={submitting ? 'Logging in…' : 'Login'}
          onPress={handleLogin}
          disabled={submitting || loading}
          variant="primary"
          style={styles.button}
        />
        <AppButton
          label="Create account"
          onPress={goToRegister}
          variant="secondary"
          style={styles.linkButton}
        />
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  form: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  input: {
    marginBottom: spacing.md,
  },
  button: {
    marginTop: spacing.md,
  },
  linkButton: {
    marginTop: spacing.sm,
  },
});

export default LoginScreen;

