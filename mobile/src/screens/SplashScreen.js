import React, { useContext, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, radius, shadows } from '../theme';
import { AuthContext } from '../context/AuthContext';
import AppButton from '../components/buttons/AppButton';

export const SplashScreen = ({ onFinish }) => {
  const { loading, isAuthenticated, biometricLocked, unlockWithBiometrics, signOut } =
    useContext(AuthContext);
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [bioError, setBioError] = useState('');
  const autoPromptedRef = useRef(false);

  const logoScale = useRef(new Animated.Value(0.86)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(12)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateY, {
        toValue: 0,
        duration: 480,
        delay: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 480,
        delay: 140,
        useNativeDriver: true,
      }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    const timer = setTimeout(() => {
      setMinDelayDone(true);
    }, 900);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
    };
  }, [logoOpacity, logoScale, pulseAnim, textOpacity, textTranslateY]);

  useEffect(() => {
    if (!loading && minDelayDone) {
      if (isAuthenticated && biometricLocked) {
        if (!autoPromptedRef.current) {
          autoPromptedRef.current = true;
          handleBiometricUnlock();
        }
      } else if (typeof onFinish === 'function') {
        onFinish();
      }
    }
  }, [loading, minDelayDone, isAuthenticated, biometricLocked, onFinish]);

  const handleBiometricUnlock = async () => {
    setBioError('');
    setUnlocking(true);
    const success = await unlockWithBiometrics();
    setUnlocking(false);
    if (!success) {
      setBioError('Biometric verification was cancelled or failed. Try again.');
    }
  };

  const showBiometricGate = !loading && minDelayDone && isAuthenticated && biometricLocked;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.brandBlock}>
          <Animated.View
            style={[
              styles.haloRing,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <View style={styles.logoCard}>
              <Ionicons name="school" size={44} color={colors.white} />
            </View>
          </Animated.View>

          <Animated.View
            style={[
              styles.textGroup,
              {
                opacity: textOpacity,
                transform: [{ translateY: textTranslateY }],
              },
            ]}
          >
            <Text style={styles.brandTitle}>Classly</Text>
            <Text style={styles.tagline}>Your academic life, simplified.</Text>
          </Animated.View>
        </View>

        {showBiometricGate ? (
          <View style={styles.lockCard}>
            <View style={styles.lockIconWrap}>
              <Ionicons name="finger-print" size={26} color={colors.primary} />
            </View>
            <Text style={styles.lockTitle}>Session Locked</Text>
            <Text style={styles.lockSubtitle}>
              Verify your identity to access your academic dashboard.
            </Text>
            {bioError ? <Text style={styles.bioError}>{bioError}</Text> : null}
            <AppButton
              title={unlocking ? 'Verifying...' : 'Unlock with Biometrics'}
              onPress={handleBiometricUnlock}
              loading={unlocking}
              icon={<Ionicons name="lock-open-outline" size={18} color={colors.white} />}
              style={styles.unlockButton}
            />
            <AppButton
              title="Switch Account"
              variant="ghost"
              size="small"
              onPress={signOut}
              style={styles.switchButton}
            />
          </View>
        ) : (
          <View style={styles.footerLoader}>
            <Animated.View style={[styles.loaderTrack, { opacity: pulseAnim }]}>
              <View style={styles.loaderDot} />
              <View style={[styles.loaderDot, styles.loaderDotMid]} />
              <View style={styles.loaderDot} />
            </Animated.View>
            <Text style={styles.statusText}>
              {loading ? 'Restoring your workspace...' : 'Preparing Classly...'}
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.huge,
  },
  brandBlock: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  haloRing: {
    width: 124,
    height: 124,
    borderRadius: 38,
    backgroundColor: colors.lavenderPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  logoCard: {
    width: 92,
    height: 92,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.button,
  },
  textGroup: {
    alignItems: 'center',
  },
  brandTitle: {
    ...typography.heroHeading,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  footerLoader: {
    alignItems: 'center',
    paddingBottom: spacing.base,
  },
  loaderTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  loaderDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderSoft,
    marginHorizontal: 4,
  },
  loaderDotMid: {
    width: 22,
    backgroundColor: colors.primary,
  },
  statusText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  lockCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.card,
  },
  lockIconWrap: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  lockTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  lockSubtitle: {
    ...typography.regularBody,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.base,
  },
  bioError: {
    ...typography.caption,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  unlockButton: {
    width: '100%',
  },
  switchButton: {
    marginTop: spacing.sm,
  },
});

export default SplashScreen;
