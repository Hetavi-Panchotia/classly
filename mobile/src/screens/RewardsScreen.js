import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/navigation/Header';
import { AppCard } from '../components/cards/AppCard';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { getApiErrorMessage } from '../api/axios';
import { useRewardsSummary } from '../hooks/useRewards';
import { colors, spacing, typography, radius, fontFamilies } from '../theme';

const formatActivityDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const RewardsScreen = () => {
  const navigation = useNavigation();
  const {
    data,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
  } = useRewardsSummary();

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs');
    }
  };

  const renderSkeleton = () => (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Points & Rewards"
        subtitle="Every assignment completed brings you closer to your next milestone."
        showBack
        onBack={handleBack}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <LoadingSkeleton width="100%" height={142} borderRadius={radius.card} style={{ marginBottom: spacing.base }} />
        <LoadingSkeleton width="100%" height={116} borderRadius={radius.card} style={{ marginBottom: spacing.lg }} />
        <View style={styles.badgesGrid}>
          <LoadingSkeleton width="48%" height={134} borderRadius={radius.card} />
          <LoadingSkeleton width="48%" height={134} borderRadius={radius.card} />
          <LoadingSkeleton width="48%" height={134} borderRadius={radius.card} />
          <LoadingSkeleton width="48%" height={134} borderRadius={radius.card} />
        </View>
        <LoadingSkeleton width="100%" height={140} borderRadius={radius.card} style={{ marginTop: spacing.base }} />
      </ScrollView>
    </SafeAreaView>
  );

  if (isLoading && !data) {
    return renderSkeleton();
  }

  if (isError && !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Header
          title="Points & Rewards"
          subtitle="Every assignment completed brings you closer to your next milestone."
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
        <View style={styles.centerState}>
          <EmptyState
            icon="cloud-offline-outline"
            title="Unable to load rewards"
            description={getApiErrorMessage(error, 'Could not fetch your XP summary and badges.')}
            actionTitle="Retry"
            onAction={refetch}
          />
        </View>
      </SafeAreaView>
    );
  }

  const totalXp = data?.totalXp ?? 0;
  const currentBadge = data?.currentBadge || null;
  const nextBadge = data?.nextBadge || null;
  const progress = data?.progress || {
    currentXp: totalXp,
    nextMilestoneXp: 10,
    remainingXp: Math.max(0, 10 - totalXp),
    progressPercent: 0,
    allUnlocked: false,
  };
  const badges = Array.isArray(data?.badges) ? data.badges : [];
  const recentActivity = Array.isArray(data?.recentActivity) ? data.recentActivity : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Points & Rewards"
        subtitle="Every assignment completed brings you closer to your next milestone."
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
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Main XP Hero Card */}
        <AppCard padding="lg" style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.xpTag}>
              <Ionicons name="sparkles" size={13} color={colors.primaryDark} />
              <Text style={styles.xpTagText}>Classly XP</Text>
            </View>
            <View style={styles.trophyCircle}>
              <Ionicons
                name={currentBadge ? currentBadge.icon || 'trophy-outline' : 'star-outline'}
                size={22}
                color={colors.primary}
              />
            </View>
          </View>

          <Text style={styles.xpTotalText}>{totalXp} XP</Text>
          <Text style={styles.currentBadgeTitle}>
            {currentBadge ? currentBadge.name : 'Getting Ready'}
          </Text>
          <Text style={styles.heroSubtitle}>
            {currentBadge
              ? "You're making great progress!"
              : 'Complete assignments to earn XP and unlock your first badge.'}
          </Text>
        </AppCard>

        {/* Next Badge Progress Card */}
        <AppCard padding="base" style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>
              {progress.allUnlocked ? 'All Milestones Complete' : 'Next Badge Progress'}
            </Text>
            <Text style={styles.progressPctText}>{progress.progressPercent}%</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, Math.max(0, progress.progressPercent))}%` },
              ]}
            />
          </View>

          {progress.allUnlocked ? (
            <View style={styles.allUnlockedRow}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.allUnlockedText}>
                You've unlocked every current badge!
              </Text>
            </View>
          ) : (
            <View style={styles.progressMetaRow}>
              <Text style={styles.progressMetaText}>Current: {progress.currentXp} XP</Text>
              <Text style={styles.progressMetaText}>
                Next: {nextBadge ? `${nextBadge.name} (${progress.nextMilestoneXp} XP)` : `${progress.nextMilestoneXp} XP`}
              </Text>
              <Text style={styles.remainingText}>
                {Math.max(0, progress.remainingXp)} XP left
              </Text>
            </View>
          )}
        </AppCard>

        {/* Achievement Badges */}
        <Text style={styles.sectionTitle}>Your Badges</Text>
        <View style={styles.badgesGrid}>
          {badges.map((badge) => {
            const unlocked = Boolean(badge.unlocked);
            return (
              <AppCard
                key={badge.id}
                padding="base"
                variant={unlocked ? 'elevated' : 'flat'}
                style={[styles.badgeCard, !unlocked && styles.badgeCardLocked]}
              >
                <View style={styles.badgeTopRow}>
                  <View
                    style={[
                      styles.badgeIconCircle,
                      unlocked ? styles.badgeIconUnlocked : styles.badgeIconLocked,
                    ]}
                  >
                    <Ionicons
                      name={badge.icon || 'ribbon-outline'}
                      size={20}
                      color={unlocked ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <Badge
                    label={unlocked ? 'Earned' : `${badge.requiredXp} XP`}
                    status={unlocked ? 'completed' : 'default'}
                    size="small"
                  />
                </View>

                <Text
                  style={[styles.badgeName, !unlocked && styles.badgeNameLocked]}
                  numberOfLines={2}
                >
                  {badge.name}
                </Text>
                <Text style={styles.badgeDesc} numberOfLines={2}>
                  {badge.description}
                </Text>
                <Text style={styles.badgeRequirement}>
                  Requires {badge.requiredXp} XP
                </Text>
              </AppCard>
            );
          })}
        </View>

        {/* Recent XP Activity */}
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {recentActivity.length === 0 ? (
          <AppCard padding="base" style={styles.emptyActivityCard}>
            <EmptyState
              icon="trophy-outline"
              title="No activity yet"
              description="Complete your first assignment to start earning XP."
              style={styles.compactEmpty}
            />
          </AppCard>
        ) : (
          recentActivity.map((item) => {
            const isOnTime = item.completionType === 'on-time';
            return (
              <AppCard key={item._id} padding="base" style={styles.activityCard}>
                <View style={styles.activityRow}>
                  <View
                    style={[
                      styles.activityIconCircle,
                      { backgroundColor: isOnTime ? '#EAF8F1' : '#FFF8EC' },
                    ]}
                  >
                    <Ionicons
                      name={isOnTime ? 'checkmark-circle-outline' : 'time-outline'}
                      size={18}
                      color={isOnTime ? colors.success : colors.warning}
                    />
                  </View>

                  <View style={styles.activityCopy}>
                    <Text style={styles.activityTitle} numberOfLines={1}>
                      {item.assignmentTitle}
                    </Text>
                    <Text style={styles.activityMeta} numberOfLines={1}>
                      {isOnTime ? 'On time' : 'Late'} · {formatActivityDate(item.completedAt)}
                    </Text>
                  </View>

                  <View style={styles.xpPill}>
                    <Text style={styles.xpPillText}>+{item.xpAwarded} XP</Text>
                  </View>
                </View>
              </AppCard>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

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
  centerState: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.base,
  },
  heroCard: {
    marginBottom: spacing.base,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  xpTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderPale,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    gap: spacing.xs,
  },
  xpTagText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primaryDark,
  },
  trophyCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpTotalText: {
    ...typography.heroHeading,
    fontFamily: fontFamilies.extraBold,
    color: colors.textPrimary,
  },
  currentBadgeTitle: {
    ...typography.cardHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.primary,
    marginTop: 2,
  },
  heroSubtitle: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  progressCard: {
    marginBottom: spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressTitle: {
    ...typography.cardHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  progressPctText: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderPale,
    overflow: 'hidden',
    marginBottom: spacing.sm + 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  progressMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  progressMetaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  remainingText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primaryDark,
  },
  allUnlockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  allUnlockedText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.success,
  },
  sectionTitle: {
    ...typography.sectionHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  badgeCard: {
    width: '48.2%',
    marginBottom: spacing.md,
  },
  badgeCardLocked: {
    opacity: 0.85,
  },
  badgeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  badgeIconCircle: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIconUnlocked: {
    backgroundColor: colors.lavenderPale,
  },
  badgeIconLocked: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeName: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
    marginBottom: 3,
  },
  badgeNameLocked: {
    color: colors.textSecondary,
  },
  badgeDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  badgeRequirement: {
    ...typography.metadata,
    color: colors.textMuted,
  },
  emptyActivityCard: {
    marginBottom: spacing.base,
  },
  compactEmpty: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.base,
  },
  activityCard: {
    marginBottom: spacing.sm + 2,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityIconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  activityCopy: {
    flex: 1,
    marginRight: spacing.sm,
  },
  activityTitle: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  activityMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 1,
  },
  xpPill: {
    backgroundColor: colors.lavenderPale,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
  },
  xpPillText: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.primaryDark,
  },
});

export default RewardsScreen;

