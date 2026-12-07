import React, { useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/navigation/Header';
import { AppCard } from '../components/cards/AppCard';
import { AppButton } from '../components/buttons/AppButton';
import { Badge } from '../components/common/Badge';
import {
  FocusTimerContext,
  FOCUS_MODES,
  MODE_LIST,
} from '../context/FocusTimerContext';
import { colors, spacing, typography, radius, fontFamilies } from '../theme';

const RING_SIZE = 228;
const RING_STROKE = 10;

const STATUS_BADGE_MAP = {
  Ready: 'primary',
  Running: 'active',
  Paused: 'pending',
  Completed: 'completed',
};

const formatTime = (ms) => {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const CircularProgressRing = ({ progress, children }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const totalDeg = clamped * 360;
  const rightDeg = -135 + Math.min(totalDeg, 180);
  const leftDeg = totalDeg > 180 ? -135 + (totalDeg - 180) : -135;

  return (
    <View style={styles.ringWrapper}>
      {/* Neutral Background Track */}
      <View style={styles.ringTrack} />

      {/* Right Half (0° to 180°) */}
      <View style={styles.halfRightContainer}>
        <View
          style={[
            styles.halfCircleRight,
            { transform: [{ rotate: `${rightDeg}deg` }] },
          ]}
        />
      </View>

      {/* Left Half (180° to 360°) */}
      <View style={styles.halfLeftContainer}>
        <View
          style={[
            styles.halfCircleLeft,
            { transform: [{ rotate: `${leftDeg}deg` }] },
          ]}
        />
      </View>

      {/* Inner White Surface */}
      <View style={styles.ringInner}>{children}</View>
    </View>
  );
};

export const FocusTimerScreen = () => {
  const navigation = useNavigation();
  const {
    mode,
    status,
    remainingMs,
    totalDurationMs,
    dailySummary,
    completionNotice,
    selectMode,
    startOrResume,
    pause,
    reset,
    dismissCompletionNotice,
  } = useContext(FocusTimerContext);

  const currentMode = FOCUS_MODES[mode] || FOCUS_MODES.focus;
  const progress = totalDurationMs > 0 ? remainingMs / totalDurationMs : 0;
  const isAtFullDuration =
    status === 'Ready' && Math.abs(remainingMs - totalDurationMs) < 500;

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs');
    }
  };

  const handleModePress = async (nextModeKey) => {
    if (nextModeKey === mode) return;
    const switched = await selectMode(nextModeKey);
    if (!switched) {
      Alert.alert(
        'Timer is Running',
        'Please pause or reset your active timer before switching modes.'
      );
    }
  };

  const primaryLabel =
    status === 'Running'
      ? 'Pause'
      : status === 'Paused'
        ? 'Resume'
        : status === 'Completed'
          ? 'Start Again'
          : 'Start';

  const primaryIcon =
    status === 'Running' ? 'pause-outline' : 'play-outline';

  const handlePrimaryPress = () => {
    if (status === 'Running') {
      pause();
    } else {
      startOrResume();
    }
  };

  const formatTotalMinutes = (minutes) => {
    if (minutes < 60) return `${minutes} min`;
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Focus Timer"
        subtitle="Make time for what matters."
        showBack
        onBack={handleBack}
        rightAction={
          <Pressable
            onPress={() => navigation.openDrawer?.()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Open navigation drawer"
            style={styles.drawerBtn}
          >
            <Ionicons name="menu-outline" size={22} color={colors.textPrimary} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Completion Banner */}
        {completionNotice ? (
          <View style={styles.completionBanner}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <View style={styles.completionCopy}>
              <Text style={styles.completionTitle}>{completionNotice.title}</Text>
              <Text style={styles.completionText}>{completionNotice.message}</Text>
            </View>
            <Pressable
              onPress={dismissCompletionNotice}
              hitSlop={8}
              accessibilityLabel="Dismiss completion message"
            >
              <Ionicons name="close" size={18} color={colors.success} />
            </Pressable>
          </View>
        ) : null}

        {/* Mode Selector */}
        <View style={styles.modeSegmentedControl}>
          {MODE_LIST.map((item) => {
            const active = item.key === mode;
            return (
              <Pressable
                key={item.key}
                onPress={() => handleModePress(item.key)}
                accessibilityRole="button"
                accessibilityLabel={`${item.label} mode, ${item.minutes} minutes`}
                style={[styles.modePill, active && styles.modePillActive]}
              >
                <Text style={[styles.modePillText, active && styles.modePillTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Main Timer Display Card */}
        <AppCard padding="lg" style={styles.timerCard}>
          <CircularProgressRing progress={progress}>
            <Text style={styles.timerModeTag}>{currentMode.label}</Text>
            <Text
              style={styles.timerDigits}
              accessibilityLabel={`Remaining time ${formatTime(remainingMs)}`}
            >
              {formatTime(remainingMs)}
            </Text>
            <Text style={styles.timerDurationHint}>{currentMode.minutes} min session</Text>
          </CircularProgressRing>

          <View style={styles.controlsRow}>
            <AppButton
              title={primaryLabel}
              onPress={handlePrimaryPress}
              icon={<Ionicons name={primaryIcon} size={18} color={colors.white} />}
              style={styles.primaryControlBtn}
            />
            <AppButton
              title="Reset"
              variant="outlined"
              onPress={reset}
              disabled={isAtFullDuration}
              icon={
                <Ionicons
                  name="refresh-outline"
                  size={18}
                  color={isAtFullDuration ? colors.textSecondary : colors.primary}
                />
              }
              style={styles.resetControlBtn}
            />
          </View>
        </AppCard>

        {/* Session Information */}
        <AppCard padding="base" style={styles.infoCard}>
          <View style={styles.infoTopRow}>
            <View>
              <Text style={styles.sectionHeading}>Session Info</Text>
              <Text style={styles.infoModeLabel}>{currentMode.label} Mode</Text>
            </View>
            <Badge
              label={status}
              status={STATUS_BADGE_MAP[status] || 'default'}
            />
          </View>

          <View style={styles.encouragementBox}>
            <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
            <Text style={styles.encouragementText}>{currentMode.message}</Text>
          </View>
        </AppCard>

        {/* Today's Focus Summary */}
        <AppCard padding="base" style={styles.summaryCard}>
          <Text style={styles.sectionHeading}>Today's Focus</Text>
          <View style={styles.summaryStatsRow}>
            <View style={styles.summaryStatBox}>
              <Text style={styles.summaryStatNumber}>
                {dailySummary.completedSessions}
              </Text>
              <Text style={styles.summaryStatLabel}>Completed Sessions</Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryStatBox}>
              <Text style={styles.summaryStatNumber}>
                {formatTotalMinutes(dailySummary.totalFocusMinutes)}
              </Text>
              <Text style={styles.summaryStatLabel}>Total Focus Time</Text>
            </View>
          </View>
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
};

const HALF_SIZE = RING_SIZE / 2;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  drawerBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.xxl,
  },
  completionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF8F1',
    borderWidth: 1,
    borderColor: '#C5EBD7',
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  completionCopy: {
    flex: 1,
  },
  completionTitle: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.success,
  },
  completionText: {
    ...typography.caption,
    color: colors.textPrimary,
    marginTop: 1,
  },
  modeSegmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: spacing.xs,
    marginBottom: spacing.base,
  },
  modePill: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modePillActive: {
    backgroundColor: colors.primary,
  },
  modePillText: {
    ...typography.caption,
    fontFamily: fontFamilies.medium,
    color: colors.textSecondary,
  },
  modePillTextActive: {
    fontFamily: fontFamilies.semiBold,
    color: colors.white,
  },
  timerCard: {
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  ringWrapper: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
  },
  ringTrack: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: HALF_SIZE,
    borderWidth: RING_STROKE,
    borderColor: colors.lavenderPale,
  },
  halfRightContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: HALF_SIZE,
    height: RING_SIZE,
    overflow: 'hidden',
  },
  halfCircleRight: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: HALF_SIZE,
    borderWidth: RING_STROKE,
    borderColor: colors.primary,
    borderLeftColor: 'transparent',
    borderBottomColor: 'transparent',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  halfLeftContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: HALF_SIZE,
    height: RING_SIZE,
    overflow: 'hidden',
  },
  halfCircleLeft: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: HALF_SIZE,
    borderWidth: RING_STROKE,
    borderColor: colors.primary,
    borderRightColor: 'transparent',
    borderTopColor: 'transparent',
    position: 'absolute',
    left: 0,
    top: 0,
  },
  ringInner: {
    width: RING_SIZE - RING_STROKE * 2 - 8,
    height: RING_SIZE - RING_STROKE * 2 - 8,
    borderRadius: (RING_SIZE - RING_STROKE * 2 - 8) / 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerModeTag: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  timerDigits: {
    fontFamily: fontFamilies.extraBold,
    fontSize: 44,
    lineHeight: 52,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  timerDurationHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  primaryControlBtn: {
    flex: 1.4,
  },
  resetControlBtn: {
    flex: 1,
  },
  infoCard: {
    marginBottom: spacing.base,
  },
  infoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionHeading: {
    ...typography.cardHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  infoModeLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  encouragementBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderTint,
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  encouragementText: {
    ...typography.regularBody,
    color: colors.textPrimary,
    flex: 1,
  },
  summaryCard: {
    marginBottom: spacing.base,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  summaryStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  summaryStatNumber: {
    ...typography.sectionHeading,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },
  summaryStatLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
});

export default FocusTimerScreen;
