import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/navigation/Header';
import { AppButton } from '../components/buttons/AppButton';
import { AppCard } from '../components/cards/AppCard';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { getApiErrorMessage } from '../api/axios';
import { useSubjects } from '../hooks/useSubjects';
import {
  useAttendance,
  useAttendanceSummary,
  useMarkAttendance,
} from '../hooks/useAttendance';
import { colors, spacing, typography, radius, fontFamilies } from '../theme';

const toDateKey = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const toLocalDateKey = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (d) =>
  d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const getAttendanceTone = (pct) => {
  if (pct >= 75) return colors.success;
  if (pct >= 60) return colors.warning;
  return colors.error;
};

export const AttendanceScreen = () => {
  const navigation = useNavigation();
  const { data: subjects = [] } = useSubjects();
  const {
    data: summary,
    isLoading: loadingSummary,
    isRefetching: refetchingSummary,
    isError: summaryError,
    error: summaryErrorObj,
    refetch: refetchSummary,
  } = useAttendanceSummary();

  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [historySubjectFilter, setHistorySubjectFilter] = useState('All');
  const [markDate, setMarkDate] = useState(() => new Date());
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [selectedCalendarDateKey, setSelectedCalendarDateKey] = useState(null);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [feedbackBanner, setFeedbackBanner] = useState(null);

  const {
    data: records = [],
    isLoading: loadingRecords,
    isRefetching: refetchingRecords,
    refetch: refetchRecords,
  } = useAttendance({ subjectId: historySubjectFilter });

  const markMutation = useMarkAttendance();

  useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0]._id);
    }
  }, [subjects, selectedSubjectId]);

  const onRefreshAll = () => {
    refetchSummary();
    refetchRecords();
  };

  const shiftMarkDate = (deltaDays) => {
    setMarkDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + deltaDays);
      return next;
    });
  };

  const handleMark = async (status) => {
    if (!selectedSubjectId) {
      Alert.alert('Select a Subject', 'Please add and select a subject first.');
      return;
    }

    try {
      setPendingStatus(status);
      setFeedbackBanner(null);
      const result = await markMutation.mutateAsync({
        subjectId: selectedSubjectId,
        status,
        date: markDate.toISOString(),
        captureLocation: true,
      });

      const subj = subjects.find((s) => s._id === selectedSubjectId);
      const subjLabel = subj ? subj.subjectCode : 'subject';
      const gpsNote = result.locationCaptured
        ? 'with GPS location'
        : 'without GPS (location unavailable/denied)';

      setFeedbackBanner({
        type: 'success',
        text: `Marked ${status} for ${subjLabel} (${formatDisplayDate(markDate)}) ${gpsNote}.`,
      });
    } catch (err) {
      Alert.alert(
        'Could Not Mark Attendance',
        getApiErrorMessage(err, 'Failed to record attendance.')
      );
    } finally {
      setPendingStatus(null);
    }
  };

  // Map YYYY-MM-DD -> { present: number, absent: number } for calendar dots
  const dateStatusMap = useMemo(() => {
    const map = {};
    records.forEach((rec) => {
      const key = toDateKey(rec.date);
      if (!key) return;
      if (!map[key]) map[key] = { present: 0, absent: 0 };
      if (rec.status === 'Present') map[key].present += 1;
      if (rec.status === 'Absent') map[key].absent += 1;
    });
    return map;
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (!selectedCalendarDateKey) return records;
    return records.filter((rec) => toDateKey(rec.date) === selectedCalendarDateKey);
  }, [records, selectedCalendarDateKey]);

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = new Date(year, month, 1).getDay();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) cells.push(day);
    return cells;
  }, [calendarMonth]);

  const overall = summary?.overall || {
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    percentage: 0,
  };
  const breakdown = Array.isArray(summary?.subjectBreakdown) ? summary.subjectBreakdown : [];

  const isLoadingInitial = loadingSummary && !summary;
  const isRefreshing = refetchingSummary || refetchingRecords;

  if (isLoadingInitial) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Header title="Attendance" subtitle="Track classes & presence" />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <LoadingSkeleton width="100%" height={124} borderRadius={radius.card} style={{ marginBottom: spacing.base }} />
          <LoadingSkeleton width="100%" height={200} borderRadius={radius.card} style={{ marginBottom: spacing.base }} />
          <LoadingSkeleton width="100%" height={180} borderRadius={radius.card} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (summaryError && !summary) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Header title="Attendance" subtitle="Track classes & presence" />
        <View style={styles.centerState}>
          <EmptyState
            icon="cloud-offline-outline"
            title="Could not load attendance"
            description={getApiErrorMessage(summaryErrorObj, 'Failed to fetch attendance summary.')}
            actionTitle="Retry"
            onAction={onRefreshAll}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header title="Attendance" subtitle="Track classes & presence" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefreshAll}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {feedbackBanner ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={styles.successBannerText}>{feedbackBanner.text}</Text>
          </View>
        ) : null}

        {/* Overall Attendance Summary */}
        <AppCard padding="base" style={styles.summaryCard}>
          <View style={styles.summaryTopRow}>
            <View>
              <Text style={styles.summaryLabel}>Overall Attendance</Text>
              <Text style={styles.summarySubtitle}>
                {overall.totalClasses === 0
                  ? 'No classes logged yet'
                  : `${overall.presentCount} present · ${overall.absentCount} absent`}
              </Text>
            </View>
            <Text
              style={[
                styles.overallPct,
                { color: getAttendanceTone(overall.percentage) },
              ]}
            >
              {overall.percentage}%
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.max(0, overall.percentage))}%`,
                  backgroundColor: getAttendanceTone(overall.percentage),
                },
              ]}
            />
          </View>

          <View style={styles.countsRow}>
            <View style={styles.countChip}>
              <Text style={[styles.countValue, { color: colors.success }]}>
                {overall.presentCount}
              </Text>
              <Text style={styles.countLabel}>Present</Text>
            </View>
            <View style={styles.countDivider} />
            <View style={styles.countChip}>
              <Text style={[styles.countValue, { color: colors.error }]}>
                {overall.absentCount}
              </Text>
              <Text style={styles.countLabel}>Absent</Text>
            </View>
            <View style={styles.countDivider} />
            <View style={styles.countChip}>
              <Text style={styles.countValue}>{overall.totalClasses}</Text>
              <Text style={styles.countLabel}>Total Classes</Text>
            </View>
          </View>
        </AppCard>

        {/* Mark Attendance Card */}
        <Text style={styles.sectionTitle}>Mark Attendance</Text>
        <AppCard padding="base" style={styles.markCard}>
          {subjects.length === 0 ? (
            <EmptyState
              icon="book-outline"
              title="No subjects enrolled"
              description="Create a subject first before marking class attendance."
              actionTitle="Add Subject"
              onAction={() => navigation.navigate('Subjects')}
              style={styles.compactEmpty}
            />
          ) : (
            <>
              <Text style={styles.fieldLabel}>Select Subject</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.subjectChipsRow}
              >
                {subjects.map((subj) => {
                  const active = selectedSubjectId === subj._id;
                  const accent = subj.color || colors.primary;
                  return (
                    <Pressable
                      key={subj._id}
                      onPress={() => setSelectedSubjectId(subj._id)}
                      style={[
                        styles.subjectChip,
                        active && {
                          backgroundColor: colors.lavenderPale,
                          borderColor: accent,
                        },
                      ]}
                    >
                      <View style={[styles.subjectDot, { backgroundColor: accent }]} />
                      <Text
                        style={[
                          styles.subjectChipText,
                          active && { color: colors.primaryDark, fontFamily: fontFamilies.bold },
                        ]}
                      >
                        {subj.subjectCode}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={styles.fieldLabel}>Session Date</Text>
              <View style={styles.dateStepperRow}>
                <Pressable
                  onPress={() => shiftMarkDate(-1)}
                  hitSlop={8}
                  style={styles.dateArrowBtn}
                >
                  <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
                </Pressable>
                <Pressable onPress={() => setMarkDate(new Date())} style={styles.datePill}>
                  <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                  <Text style={styles.datePillText}>{formatDisplayDate(markDate)}</Text>
                </Pressable>
                <Pressable
                  onPress={() => shiftMarkDate(1)}
                  hitSlop={8}
                  style={styles.dateArrowBtn}
                >
                  <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View style={styles.gpsHintRow}>
                <Ionicons name="location-outline" size={15} color={colors.primary} />
                <Text style={styles.gpsHintText}>
                  GPS coordinates are recorded automatically when location permission is granted.
                </Text>
              </View>

              <View style={styles.markActionsRow}>
                <AppButton
                  title="Mark Present"
                  onPress={() => handleMark('Present')}
                  loading={markMutation.isPending && pendingStatus === 'Present'}
                  disabled={markMutation.isPending}
                  icon={<Ionicons name="checkmark-circle-outline" size={18} color={colors.white} />}
                  style={[styles.markActionBtn, styles.presentBtn]}
                />
                <AppButton
                  title="Mark Absent"
                  variant="outlined"
                  onPress={() => handleMark('Absent')}
                  loading={markMutation.isPending && pendingStatus === 'Absent'}
                  disabled={markMutation.isPending}
                  icon={<Ionicons name="close-circle-outline" size={18} color={colors.error} />}
                  textStyle={{ color: colors.error }}
                  style={[styles.markActionBtn, styles.absentBtn]}
                />
              </View>
            </>
          )}
        </AppCard>

        {/* Subject-wise Breakdown */}
        {breakdown.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Subject-wise Breakdown</Text>
            <View style={styles.breakdownList}>
              {breakdown.map((item) => {
                const tone = getAttendanceTone(item.percentage);
                const isFiltered = historySubjectFilter === item.subjectId;
                return (
                  <AppCard
                    key={item.subjectId}
                    padding="base"
                    style={[
                      styles.breakdownCard,
                      isFiltered && styles.breakdownCardActive,
                    ]}
                    onPress={() =>
                      setHistorySubjectFilter((prev) =>
                        prev === item.subjectId ? 'All' : item.subjectId
                      )
                    }
                  >
                    <View style={styles.breakdownTop}>
                      <View style={styles.breakdownTitleRow}>
                        <View
                          style={[
                            styles.subjectDot,
                            { backgroundColor: item.color || colors.primary },
                          ]}
                        />
                        <Text style={styles.breakdownTitle} numberOfLines={1}>
                          {item.subjectCode} · {item.subjectName}
                        </Text>
                      </View>
                      <Text style={[styles.breakdownPct, { color: tone }]}>
                        {item.percentage}%
                      </Text>
                    </View>
                    <View style={styles.miniTrack}>
                      <View
                        style={[
                          styles.miniFill,
                          {
                            width: `${Math.min(100, Math.max(0, item.percentage))}%`,
                            backgroundColor: item.color || tone,
                          },
                        ]}
                      />
                    </View>
                    <View style={styles.breakdownMetaRow}>
                      <Text style={styles.breakdownMeta}>
                        {item.presentCount} Present · {item.absentCount} Absent · {item.totalClasses}{' '}
                        Total
                      </Text>
                      <Text style={styles.filterHint}>
                        {isFiltered ? 'Showing history' : 'Tap to filter'}
                      </Text>
                    </View>
                  </AppCard>
                );
              })}
            </View>
          </>
        ) : null}

        {/* Calendar & Date-Based History */}
        <View style={styles.historyHeaderRow}>
          <Text style={styles.sectionTitle}>Attendance Calendar</Text>
          {selectedCalendarDateKey ? (
            <Pressable onPress={() => setSelectedCalendarDateKey(null)} hitSlop={8}>
              <Text style={styles.clearDateText}>Show all dates</Text>
            </Pressable>
          ) : null}
        </View>

        <AppCard padding="base" style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <Pressable
              onPress={() =>
                setCalendarMonth(
                  new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                )
              }
              hitSlop={10}
              style={styles.monthArrow}
            >
              <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
            </Pressable>
            <Text style={styles.monthTitle}>
              {calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </Text>
            <Pressable
              onPress={() =>
                setCalendarMonth(
                  new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                )
              }
              hitSlop={10}
              style={styles.monthArrow}
            >
              <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, idx) => (
              <Text key={`${wd}-${idx}`} style={styles.weekdayLabel}>
                {wd}
              </Text>
            ))}
          </View>

          <View style={styles.dayGrid}>
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const cellDate = new Date(
                calendarMonth.getFullYear(),
                calendarMonth.getMonth(),
                day
              );
              const dateKey = toLocalDateKey(cellDate);
              const statusInfo = dateStatusMap[dateKey];
              const isSelected = selectedCalendarDateKey === dateKey;

              return (
                <Pressable
                  key={dateKey}
                  onPress={() =>
                    setSelectedCalendarDateKey((prev) => (prev === dateKey ? null : dateKey))
                  }
                  style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                >
                  <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                    {day}
                  </Text>
                  <View style={styles.dotRow}>
                    {statusInfo?.present > 0 ? (
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: isSelected ? colors.white : colors.success },
                        ]}
                      />
                    ) : null}
                    {statusInfo?.absent > 0 ? (
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: isSelected ? colors.lavenderPale : colors.error },
                        ]}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </AppCard>

        {/* Attendance History Records */}
        <View style={styles.historyHeaderRow}>
          <Text style={styles.sectionTitle}>
            History ({filteredRecords.length})
          </Text>
          {historySubjectFilter !== 'All' ? (
            <Pressable onPress={() => setHistorySubjectFilter('All')} hitSlop={8}>
              <Text style={styles.clearDateText}>All subjects</Text>
            </Pressable>
          ) : null}
        </View>

        {loadingRecords && records.length === 0 ? (
          <LoadingSkeleton width="100%" height={90} borderRadius={radius.card} />
        ) : filteredRecords.length === 0 ? (
          <AppCard padding="base">
            <EmptyState
              icon="calendar-outline"
              title="No attendance records"
              description={
                selectedCalendarDateKey
                  ? 'No classes were marked on the selected date.'
                  : 'Mark your first class attendance above to start building history.'
              }
              style={styles.compactEmpty}
            />
          </AppCard>
        ) : (
          filteredRecords.map((item) => {
            const subj = item.subjectId || {};
            const hasCoords =
              typeof item.location?.latitude === 'number' &&
              typeof item.location?.longitude === 'number';
            return (
              <AppCard key={item._id} padding="base" style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.historySubjectWrap}>
                    <View
                      style={[
                        styles.subjectDot,
                        { backgroundColor: subj.color || colors.primary },
                      ]}
                    />
                    <Text style={styles.historySubject} numberOfLines={1}>
                      {subj.subjectCode || 'SUBJ'} · {subj.subjectName || 'Subject'}
                    </Text>
                  </View>
                  <Badge
                    label={item.status}
                    status={item.status === 'Present' ? 'present' : 'absent'}
                    size="small"
                  />
                </View>

                <View style={styles.historyMeta}>
                  <View style={styles.historyMetaItem}>
                    <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.historyMetaText}>
                      {new Date(item.date).toLocaleDateString('en-US', {
                        timeZone: 'UTC',
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>

                  {hasCoords ? (
                    <View style={styles.historyMetaItem}>
                      <Ionicons name="location-outline" size={14} color={colors.primary} />
                      <Text style={styles.gpsCoordText}>
                        {item.location.latitude.toFixed(4)}, {item.location.longitude.toFixed(4)}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.noGpsText}>No GPS captured</Text>
                  )}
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
  scrollContent: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.xxl,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.base,
  },
  compactEmpty: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.base,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF8F1',
    borderWidth: 1,
    borderColor: '#C5EBD7',
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  successBannerText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.success,
    marginLeft: spacing.sm,
    flex: 1,
  },
  summaryCard: {
    marginBottom: spacing.lg,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  summaryLabel: {
    ...typography.cardHeading,
    color: colors.textPrimary,
  },
  summarySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  overallPct: {
    ...typography.largeStatistics,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderTint,
    overflow: 'hidden',
    marginBottom: spacing.base,
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  countsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  countChip: {
    flex: 1,
    alignItems: 'center',
  },
  countValue: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
  },
  countLabel: {
    ...typography.metadata,
    color: colors.textSecondary,
    marginTop: 2,
  },
  countDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.border,
  },
  sectionTitle: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  markCard: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    ...typography.inputLabel,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subjectChipsRow: {
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  subjectDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: spacing.xs + 2,
  },
  subjectChipText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  dateStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  dateArrowBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.input,
    backgroundColor: colors.lavenderTint,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePill: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lavenderTint,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs + 2,
  },
  datePillText: {
    ...typography.mediumBody,
    color: colors.textPrimary,
  },
  gpsHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderTint,
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  gpsHintText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  markActionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  markActionBtn: {
    flex: 1,
  },
  presentBtn: {},
  absentBtn: {
    borderColor: '#F3C7CD',
  },
  breakdownList: {
    gap: spacing.sm + 2,
    marginBottom: spacing.lg,
  },
  breakdownCard: {},
  breakdownCardActive: {
    borderColor: colors.primary,
    borderWidth: 1.5,
    backgroundColor: colors.lavenderTint,
  },
  breakdownTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  breakdownTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  breakdownTitle: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.bold,
    color: colors.textPrimary,
    flex: 1,
  },
  breakdownPct: {
    ...typography.cardHeading,
  },
  miniTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderTint,
    overflow: 'hidden',
    marginBottom: spacing.xs + 2,
  },
  miniFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  breakdownMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  breakdownMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  filterHint: {
    ...typography.metadata,
    color: colors.primary,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearDateText: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
    marginBottom: spacing.md,
  },
  calendarCard: {
    marginBottom: spacing.lg,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  monthArrow: {
    padding: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderTint,
  },
  monthTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekdayLabel: {
    width: '14.28%',
    textAlign: 'center',
    ...typography.metadata,
    color: colors.textMuted,
  },
  dayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  dayTextSelected: {
    color: colors.white,
    fontFamily: fontFamilies.bold,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    height: 6,
    marginTop: 2,
    alignItems: 'center',
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  historyCard: {
    marginBottom: spacing.sm + 2,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  historySubjectWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  historySubject: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.bold,
    color: colors.textPrimary,
    flex: 1,
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  historyMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  historyMetaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  gpsCoordText: {
    ...typography.metadata,
    color: colors.primaryDark,
  },
  noGpsText: {
    ...typography.metadata,
    color: colors.textMuted,
  },
});

export default AttendanceScreen;
