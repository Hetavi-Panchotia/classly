import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppInput } from '../components/inputs/AppInput';
import { AppButton } from '../components/buttons/AppButton';
import { AppCard } from '../components/cards/AppCard';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/axios';
import { colors, spacing, typography, radius, shadows, fontFamilies } from '../theme';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

export const LoginScreen = ({ navigation }) => {
  const { signIn, loading } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async () => {
    setApiError('');
    if (!validate()) return;

    try {
      setSubmitting(true);
      await signIn(email, password);
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailChange = (text) => {
    setEmail(text);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (apiError) setApiError('');
  };

  const handlePasswordChange = (text) => {
    setPassword(text);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (apiError) setApiError('');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Brand Header */}
            <View style={styles.brandHeader}>
              <View style={styles.brandRow}>
                <View style={styles.brandBadge}>
                  <Ionicons name="school" size={20} color={colors.white} />
                </View>
                <Text style={styles.brandName}>Classly</Text>
              </View>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>
                Sign in to stay on top of your subjects, deadlines, and attendance.
              </Text>
            </View>

            {/* Login Form Card */}
            <AppCard style={styles.formCard} padding="lg">
              {apiError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle-outline" size={18} color={colors.error} />
                  <Text style={styles.errorBannerText}>{apiError}</Text>
                </View>
              ) : null}

              <AppInput
                label="Email Address"
                value={email}
                onChangeText={handleEmailChange}
                placeholder="student@university.edu"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                error={fieldErrors.email}
                leftIcon={<Ionicons name="mail-outline" size={19} color={colors.textSecondary} />}
              />

              <AppInput
                label="Password"
                value={password}
                onChangeText={handlePasswordChange}
                placeholder="Enter your password"
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                error={fieldErrors.password}
                leftIcon={
                  <Ionicons name="lock-closed-outline" size={19} color={colors.textSecondary} />
                }
                style={styles.lastInput}
              />

              <AppButton
                title="Sign In"
                onPress={handleLogin}
                loading={submitting}
                disabled={submitting || loading}
                icon={<Ionicons name="arrow-forward" size={18} color={colors.white} />}
                iconPosition="right"
                style={styles.submitButton}
              />
            </AppCard>

            {/* Footer Link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>New to Classly? </Text>
              <Pressable
                onPress={() => navigation.navigate('Register')}
                hitSlop={10}
                disabled={submitting}
              >
                <Text style={styles.footerLink}>Create an account</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  brandHeader: {
    marginBottom: spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: radius.button,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
    ...shadows.button,
  },
  brandName: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
  },
  title: {
    ...typography.heroHeading,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  formCard: {
    width: '100%',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDF1F2',
    borderWidth: 1,
    borderColor: '#F6CFD4',
    borderRadius: radius.input,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.base,
  },
  errorBannerText: {
    ...typography.caption,
    color: colors.error,
    marginLeft: spacing.sm,
    flex: 1,
  },
  lastInput: {
    marginBottom: spacing.lg,
  },
  submitButton: {
    width: '100%',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    ...typography.regularBody,
    color: colors.textSecondary,
  },
  footerLink: {
    ...typography.buttonLabel,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },
});

export default LoginScreen;
