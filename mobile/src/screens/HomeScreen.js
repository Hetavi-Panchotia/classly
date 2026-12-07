import React, { useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useDashboard } from '../hooks/useDashboard';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/axios';
import { AppCard } from '../components/cards/AppCard';
import { AppButton } from '../components/buttons/AppButton';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { colors, spacing, typography, radius, shadows, fontFamilies } from '../theme';

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatDueDate = (dateValue) => {
  if (!dateValue) return 'No due date';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const getAttendanceTone = (percentage) => {
  if (percentage >= 75) return colors.success;
  if (percentage >= 60) return colors.warning;
  return colors.error;
};

export const HomeScreen = () => {
  const navigation = useNavigation();
  const { user: authUser } = useContext(AuthContext);
  const { data, isLoading, isRefetching, isError, error, refetch } = useDashboard();

  const renderSkeleton = () => (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, marginRight: spacing.md }}>
            <LoadingSkeleton width={130} height={14} style={{ marginBottom: spacing.sm }} />
            <LoadingSkeleton width="80%" height={28} style={{ marginBottom: spacing.xs }} />
            <LoadingSkeleton width="90%" height={16} />
          </View>
          <LoadingSkeleton width={48} height={48} borderRadius={radius.pill} />
        </View>
        <LoadingSkeleton width="100%" height={118} borderRadius={radius.card} style={{ marginBottom: spacing.base }} />
        <View style={styles.statsGrid}>
          <LoadingSkeleton width="48%" height={92} borderRadius={radius.card} />
          <LoadingSkeleton width="48%" height={92} borderRadius={radius.card} />
          <LoadingSkeleton width="48%" height={92} borderRadius={radius.card} />
          <LoadingSkeleton width="48%" height={92} borderRadius={radius.card} />
        </View>
        <LoadingSkeleton width="100%" height={150} borderRadius={radius.card} style={{ marginTop: spacing.base }} />
      </ScrollView>
    </SafeAreaView>
  );

  if (isLoading && !data) {
    return renderSkeleton();
  }

  if (isError && !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.errorContainer}>
          <EmptyState
            icon="cloud-offline-outline"
            title="Unable to load dashboard"
            description={getApiErrorMessage(error, 'Could not fetch your academic overview.')}
            actionTitle="Try Again"
            onAction={refetch}
          />
        </View>
      </SafeAreaView>
    );
  }

  const profileUser = data?.user || authUser || {};
  const greeting = data?.greeting || {};
  const stats = data?.statistics || {};
  const upcomingAssignments = Array.isArray(data?.upcomingAssignments)
    ? data.upcomingAssignments
    : [];
  const overallAttendance = data?.attendance?.overall || {
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    percentage: stats.overallAttendancePercentage ?? 0,
  };
  const subjectAttendance = Array.isArray(data?.attendance?.subjects)
    ? data.attendance.subjects
    : [];

  const totalSubjects = stats.totalSubjects ?? 0;
  const totalAssignments = stats.totalAssignments ?? 0;
  const pendingAssignments = stats.pendingAssignments ?? 0;
  const completedAssignments = stats.completedAssignments ?? 0;
  const overdueAssignments = stats.overdueAssignments ?? 0;
  const attendancePct = stats.overallAttendancePercentage ?? overallAttendance.percentage ?? 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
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
        {/* Header Greeting & Profile Avatar */}
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => navigation.getParent()?.openDrawer?.()}
            style={styles.menuButton}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Open navigation drawer"
          >
            <Ionicons name="menu-outline" size={22} color={colors.textPrimary} />
          </Pressable>

          <View style={styles.greetingContainer}>
            <Text style={styles.dateText}>
              {greeting.date ||
                new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
            </Text>
            <Text style={styles.greetingTitle} numberOfLines={2}>
              {greeting.title || `Hello, ${profileUser.fullName?.split(' ')[0] || 'Student'}!`}
            </Text>
          </View>

          <Pressable
            onPress={() => navigation.navigate('Profile')}
            style={styles.avatarButton}
            hitSlop={8}
          >
            {profileUser.profileImage ? (
              <Image source={{ uri: profileUser.profileImage }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{getInitials(profileUser.fullName)}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Motivational Summary Card */}
        <AppCard style={styles.heroCard} padding="base">
          <View style={styles.heroTopRow}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles-outline" size={14} color={colors.primaryDark} />
              <Text style={styles.heroBadgeText}>Daily Focus</Text>
            </View>
            <Text style={styles.attendanceHighlight}>{attendancePct}% Attendance</Text>
          </View>
          <Text style={styles.heroMessage}>
            {greeting.message || 'Stay consistent with your classes and deadlines today.'}
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.max(0, attendancePct))}%`,
                  backgroundColor: getAttendanceTone(attendancePct),
                },
              ]}
            />
          </View>
        </AppCard>

        {/* Academic Statistics Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Academic Overview</Text>
        </View>

        <View style={styles.statsGrid}>
          <AppCard
            style={styles.statCard}
            padding="base"
            onPress={() => navigation.navigate('Subjects')}
          >
            <View style={[styles.statIconBox, { backgroundColor: colors.lavenderPale }]}>
              <Ionicons name="book-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.statNumber}>{totalSubjects}</Text>
            <Text style={styles.statLabel}>Total Subjects</Text>
          </AppCard>

          <AppCard
            style={styles.statCard}
            padding="base"
            onPress={() => navigation.navigate('Assignments')}
          >
            <View style={[styles.statIconBox, { backgroundColor: '#EEF5FD' }]}>
              <Ionicons name="documents-outline" size={18} color={colors.info} />
            </View>
            <Text style={styles.statNumber}>{totalAssignments}</Text>
            <Text style={styles.statLabel}>Total Assignments</Text>
          </AppCard>

          <AppCard
            style={styles.statCard}
            padding="base"
            onPress={() => navigation.navigate('Assignments')}
          >
            <View style={[styles.statIconBox, { backgroundColor: '#FFF8EC' }]}>
              <Ionicons name="time-outline" size={18} color={colors.warning} />
            </View>
            <Text style={styles.statNumber}>{pendingAssignments}</Text>
            <Text style={styles.statLabel}>
              Pending{overdueAssignments > 0 ? ` · ${overdueAssignments} overdue` : ''}
            </Text>
          </AppCard>

          <AppCard
            style={styles.statCard}
            padding="base"
            onPress={() => navigation.navigate('Assignments')}
          >
            <View style={[styles.statIconBox, { backgroundColor: '#EAF8F1' }]}>
              <Ionicons name="checkmark-done-outline" size={18} color={colors.success} />
            </View>
            <Text style={styles.statNumber}>{completedAssignments}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </AppCard>
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>
        <View style={styles.quickActionsRow}>
          <AppCard
            style={styles.quickActionCard}
            padding="sm"
            onPress={() => navigation.navigate('Subjects')}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.lavenderPale }]}>
              <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
            </View>
            <Text style={styles.quickActionLabel} numberOfLines={1}>
              Subjects
            </Text>
          </AppCard>

          <AppCard
            style={styles.quickActionCard}
            padding="sm"
            onPress={() => navigation.navigate('Assignments')}
          >
            <View style={[styles.quickIcon, { backgroundColor: '#FFF8EC' }]}>
              <Ionicons name="clipboard-outline" size={20} color={colors.warning} />
            </View>
            <Text style={styles.quickActionLabel} numberOfLines={1}>
              Tasks
            </Text>
          </AppCard>

          <AppCard
            style={styles.quickActionCard}
            padding="sm"
            onPress={() => navigation.navigate('Attendance')}
          >
            <View style={[styles.quickIcon, { backgroundColor: '#EAF8F1' }]}>
              <Ionicons name="location-outline" size={20} color={colors.success} />
            </View>
            <Text style={styles.quickActionLabel} numberOfLines={1}>
              Attendance
            </Text>
          </AppCard>
        </View>

        {/* Upcoming Assignments */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
          <Pressable onPress={() => navigation.navigate('Assignments')} hitSlop={8}>
            <Text style={styles.seeAllText}>View all</Text>
          </Pressable>
        </View>

        {upcomingAssignments.length === 0 ? (
          <AppCard padding="base" style={styles.emptyCard}>
            <EmptyState
              icon="checkmark-circle-outline"
              title="All caught up"
              description="No pending or overdue assignments right now."
              actionTitle="Manage Assignments"
              onAction={() => navigation.navigate('Assignments')}
              style={styles.compactEmpty}
            />
          </AppCard>
        ) : (
          upcomingAssignments.map((item) => {
            const subjectColor = item.subjectId?.color || colors.primary;
            const subjectLabel = item.subjectId?.subjectCode || item.subjectId?.subjectName || 'Subject';
            return (
              <AppCard
                key={item._id}
                style={styles.assignmentCard}
                padding="base"
                onPress={() => navigation.navigate('Assignments')}
              >
                <View style={styles.assignmentRow}>
                  <View style={[styles.subjectColorBar, { backgroundColor: subjectColor }]} />
                  <View style={styles.assignmentBody}>
                    <View style={styles.assignmentTop}>
                      <Text style={styles.subjectTag} numberOfLines={1}>
                        {subjectLabel}
                      </Text>
                      <Badge
                        label={item.status || 'Pending'}
                        status={(item.status || 'pending').toLowerCase()}
                        size="small"
                      />
                    </View>
                    <Text style={styles.assignmentTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <View style={styles.assignmentMetaRow}>
                      <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
                      <Text style={styles.assignmentMetaText}>
                        Due {formatDueDate(item.dueDate)}
                      </Text>
                      {item.priority ? (
                        <Text style={styles.assignmentPriority}>· {item.priority} Priority</Text>
                      ) : null}
                    </View>
                  </View>
                </View>
              </AppCard>
            );
          })
        )}

        {/* Attendance Overview */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Attendance Overview</Text>
          <Pressable onPress={() => navigation.navigate('Attendance')} hitSlop={8}>
            <Text style={styles.seeAllText}>Mark now</Text>
          </Pressable>
        </View>

        <AppCard padding="base" style={styles.attendanceSummaryCard}>
          <View style={styles.attendanceOverallRow}>
            <View>
              <Text style={styles.attendanceOverallLabel}>Overall Attendance</Text>
              <Text style={styles.attendanceSubtext}>
                {overallAttendance.presentCount} present out of {overallAttendance.totalClasses}{' '}
                classes
              </Text>
            </View>
            <Text
              style={[
                styles.attendanceBigPct,
                { color: getAttendanceTone(overallAttendance.percentage) },
              ]}
            >
              {overallAttendance.percentage}%
            </Text>
          </View>

          {subjectAttendance.length === 0 ? (
            <View style={styles.noSubjectWrap}>
              <Text style={styles.noSubjectText}>
                Add subjects and mark attendance to see subject-wise breakdowns.
              </Text>
              <AppButton
                title="Add First Subject"
                size="small"
                variant="secondary"
                onPress={() => navigation.navigate('Subjects')}
                style={styles.inlineBtn}
              />
            </View>
          ) : (
            <View style={styles.subjectAttendanceList}>
              {subjectAttendance.map((subj) => {
                const tone = getAttendanceTone(subj.percentage);
                return (
                  <View key={subj.subjectId} style={styles.subjectAttendanceItem}>
                    <View style={styles.subjectAttendanceHeader}>
                      <View style={styles.subjectTitleGroup}>
                        <View
                          style={[
                            styles.subjectDot,
                            { backgroundColor: subj.color || colors.primary },
                          ]}
                        />
                        <Text style={styles.subjectAttendanceName} numberOfLines={1}>
                          {subj.subjectCode} · {subj.subjectName}
                        </Text>
                      </View>
                      <Text style={[styles.subjectAttendancePct, { color: tone }]}>
                        {subj.percentage}%
                      </Text>
                    </View>
                    <View style={styles.miniProgressTrack}>
                      <View
                        style={[
                          styles.miniProgressFill,
                          {
                            width: `${Math.min(100, Math.max(0, subj.percentage))}%`,
                            backgroundColor: subj.color || tone,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.base,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  greetingContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  dateText: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  greetingTitle: {
    ...typography.screenTitle,
    color: colors.textPrimary,
  },
  avatarButton: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.lavenderSoft,
    overflow: 'hidden',
    ...shadows.card,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    flex: 1,
    backgroundColor: colors.lavenderPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    ...typography.cardHeading,
    color: colors.primaryDark,
  },
  heroCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.surface,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderPale,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  heroBadgeText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primaryDark,
    marginLeft: spacing.xs,
  },
  attendanceHighlight: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },
  heroMessage: {
    ...typography.mediumBody,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderTint,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
  },
  seeAllText: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  statCard: {
    width: '48.2%',
    marginBottom: spacing.md,
  },
  statIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  statNumber: {
    ...typography.largeStatistics,
    color: colors.textPrimary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  quickActionCard: {
    flex: 1,
    alignItems: 'center',
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs + 2,
    alignSelf: 'center',
  },
  quickActionLabel: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyCard: {
    marginBottom: spacing.lg,
  },
  compactEmpty: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.base,
  },
  assignmentCard: {
    marginBottom: spacing.sm + 2,
  },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  subjectColorBar: {
    width: 4,
    borderRadius: radius.pill,
    marginRight: spacing.md,
  },
  assignmentBody: {
    flex: 1,
  },
  assignmentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  subjectTag: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    flex: 1,
    marginRight: spacing.sm,
  },
  assignmentTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  assignmentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  assignmentMetaText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
  assignmentPriority: {
    ...typography.caption,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  attendanceSummaryCard: {
    marginBottom: spacing.base,
  },
  attendanceOverallRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  attendanceOverallLabel: {
    ...typography.cardHeading,
    color: colors.textPrimary,
  },
  attendanceSubtext: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  attendanceBigPct: {
    ...typography.largeStatistics,
  },
  noSubjectWrap: {
    paddingTop: spacing.md,
    alignItems: 'flex-start',
  },
  noSubjectText: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  inlineBtn: {
    alignSelf: 'flex-start',
  },
  subjectAttendanceList: {
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  subjectAttendanceItem: {
    width: '100%',
  },
  subjectAttendanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  subjectTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  subjectDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  subjectAttendanceName: {
    ...typography.mediumBody,
    color: colors.textPrimary,
    flex: 1,
  },
  subjectAttendancePct: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
  },
  miniProgressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderTint,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
});

export default HomeScreen;
