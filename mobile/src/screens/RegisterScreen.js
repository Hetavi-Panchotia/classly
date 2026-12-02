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
import { colors, spacing, typography, radius, fontFamilies } from '../theme';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

export const RegisterScreen = ({ navigation }) => {
  const { signUp, loading } = useContext(AuthContext);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (apiError) setApiError('');
  };

  const validate = () => {
    const errors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.fullName = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    } else if (trimmedName.length > 80) {
      errors.fullName = 'Full name cannot exceed 80 characters.';
    }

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

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegister = async () => {
    setApiError('');
    if (!validate()) return;

    try {
      setSubmitting(true);
      await signUp(fullName, email, password, confirmPassword);
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoToLogin = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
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
            {/* Top Back & Title */}
            <View style={styles.headerBlock}>
              <Pressable
                onPress={handleGoToLogin}
                hitSlop={12}
                style={styles.backChip}
                disabled={submitting}
              >
                <Ionicons name="arrow-back" size={18} color={colors.textPrimary} />
                <Text style={styles.backText}>Back to Sign In</Text>
              </Pressable>

              <Text style={styles.title}>Create account</Text>
              <Text style={styles.subtitle}>
                Organize your classes, track deadlines, and monitor attendance in one place.
              </Text>
            </View>

            {/* Registration Form Card */}
            <AppCard style={styles.formCard} padding="lg">
              {apiError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle-outline" size={18} color={colors.error} />
                  <Text style={styles.errorBannerText}>{apiError}</Text>
                </View>
              ) : null}

              <AppInput
                label="Full Name"
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  clearFieldError('fullName');
                }}
                placeholder="Alex Morgan"
                autoCapitalize="words"
                returnKeyType="next"
                error={fieldErrors.fullName}
                leftIcon={<Ionicons name="person-outline" size={19} color={colors.textSecondary} />}
              />

              <AppInput
                label="Email Address"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  clearFieldError('email');
                }}
                placeholder="alex@university.edu"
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
                onChangeText={(text) => {
                  setPassword(text);
                  clearFieldError('password');
                }}
                placeholder="Minimum 6 characters"
                secureTextEntry
                returnKeyType="next"
                error={fieldErrors.password}
                leftIcon={
                  <Ionicons name="lock-closed-outline" size={19} color={colors.textSecondary} />
                }
              />

              <AppInput
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  clearFieldError('confirmPassword');
                }}
                placeholder="Re-enter your password"
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleRegister}
                error={fieldErrors.confirmPassword}
                leftIcon={
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={19}
                    color={colors.textSecondary}
                  />
                }
                style={styles.lastInput}
              />

              <AppButton
                title="Create Account"
                onPress={handleRegister}
                loading={submitting}
                disabled={submitting || loading}
                icon={<Ionicons name="checkmark-circle-outline" size={18} color={colors.white} />}
                iconPosition="right"
                style={styles.submitButton}
              />
            </AppCard>

            {/* Footer Link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <Pressable onPress={handleGoToLogin} hitSlop={10} disabled={submitting}>
                <Text style={styles.footerLink}>Sign in</Text>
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
    paddingVertical: spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  headerBlock: {
    marginBottom: spacing.lg,
  },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.lavenderPale,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    marginBottom: spacing.base,
  },
  backText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primaryDark,
    marginLeft: spacing.xs + 2,
  },
  title: {
    ...typography.screenTitle,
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

export default RegisterScreen;
