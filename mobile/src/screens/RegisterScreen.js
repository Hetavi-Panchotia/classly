import React, { useState, useContext } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { AppInput } from '../components/inputs/AppInput';
import { AppButton } from '../components/buttons/AppButton';
import { AuthContext } from '../context/AuthContext';
import { colors, spacing } from '../theme';

export const RegisterScreen = ({ navigation }) => {
  const { signUp, loading } = useContext(AuthContext);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    if (!fullName || !email || !password || !confirmPassword) {
      Alert.alert('Missing fields', 'Please fill out all fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Password mismatch', 'Passwords do not match');
      return;
    }
    try {
      setSubmitting(true);
      await signUp(fullName, email, password);
      // Successful registration will auto‑login via signUp
    } catch (e) {
      console.warn(e);
      Alert.alert(
        'Registration failed',
        e.response?.data?.message || 'Please try again later',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const goToLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.form}>
        <AppInput
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="John Doe"
          style={styles.input}
        />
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
        <AppInput
          label="Confirm password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="••••••••"
          secureTextEntry
          style={styles.input}
        />
        <AppButton
          label={submitting ? 'Creating…' : 'Create account'}
          onPress={handleRegister}
          disabled={submitting || loading}
          variant="primary"
          style={styles.button}
        />
        <AppButton
          label="Back to login"
          onPress={goToLogin}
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

export default RegisterScreen;

