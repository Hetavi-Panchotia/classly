import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Modal,
  Alert,
  Pressable,
  ScrollView,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/navigation/Header';
import { AppButton } from '../components/buttons/AppButton';
import { AppInput } from '../components/inputs/AppInput';
import { AppCard } from '../components/cards/AppCard';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { getApiErrorMessage } from '../api/axios';
import { useSubjects } from '../hooks/useSubjects';
import {
  useAssignments,
  useAddAssignment,
  useUpdateAssignment,
  useToggleAssignmentComplete,
  useDeleteAssignment,
} from '../hooks/useAssignments';
import {
  scheduleAssignmentReminder,
  cancelAssignmentReminder,
} from '../utils/notifications';
import { colors, spacing, typography, radius, shadows, fontFamilies } from '../theme';

const STATUS_FILTERS = ['All', 'Pending', 'Overdue', 'Completed'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High'];
const SORT_OPTIONS = [
  { key: 'dueAsc', label: 'Due Soonest', sortBy: 'dueDate', sortOrder: 'asc' },
  { key: 'dueDesc', label: 'Due Latest', sortBy: 'dueDate', sortOrder: 'desc' },
  { key: 'priority', label: 'Priority', sortBy: 'dueDate', sortOrder: 'asc' },
];
const TIME_PRESETS = [
  { label: '9:00 AM', hour: 9, minute: 0 },
  { label: '1:00 PM', hour: 13, minute: 0 },
  { label: '6:00 PM', hour: 18, minute: 0 },
  { label: '11:59 PM', hour: 23, minute: 59 },
];

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

const formatDateTime = (value) => {
  if (!value) return 'No due date';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const createPresetDate = (daysFromToday, hour = 18, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const CalendarDatePicker = ({ value, onChange }) => {
  const [cursorMonth, setCursorMonth] = useState(
    () => new Date(value.getFullYear(), value.getMonth(), 1)
  );

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day);
  }

  const selectDay = (day) => {
    const next = new Date(value);
    next.setFullYear(year, month, day);
    onChange(next);
  };

  const selectTime = (hour, minute) => {
    const next = new Date(value);
    next.setHours(hour, minute, 0, 0);
    onChange(next);
  };

  const isSameDay = (day) =>
    day &&
    value.getFullYear() === year &&
    value.getMonth() === month &&
    value.getDate() === day;

  return (
    <View style={styles.calendarBox}>
      {/* Quick day presets */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.quickDaysRow}
      >
        {[
          { label: 'Today', days: 0 },
          { label: 'Tomorrow', days: 1 },
          { label: '+3 Days', days: 3 },
          { label: '+1 Week', days: 7 },
        ].map((preset) => (
          <Pressable
            key={preset.label}
            onPress={() => {
              const next = createPresetDate(preset.days, value.getHours(), value.getMinutes());
              setCursorMonth(new Date(next.getFullYear(), next.getMonth(), 1));
              onChange(next);
            }}
            style={styles.quickDayChip}
          >
            <Text style={styles.quickDayText}>{preset.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Month switcher */}
      <View style={styles.monthHeader}>
        <Pressable
          onPress={() => setCursorMonth(new Date(year, month - 1, 1))}
          hitSlop={10}
          style={styles.monthNavBtn}
        >
          <Ionicons name="chevron-back" size={18} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.monthTitle}>
          {cursorMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Text>
        <Pressable
          onPress={() => setCursorMonth(new Date(year, month + 1, 1))}
          hitSlop={10}
          style={styles.monthNavBtn}
        >
          <Ionicons name="chevron-forward" size={18} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekRow}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, idx) => (
          <Text key={`${wd}-${idx}`} style={styles.weekdayLabel}>
            {wd}
          </Text>
        ))}
      </View>

      {/* Day cells */}
      <View style={styles.dayGrid}>
        {cells.map((day, index) => {
          const selected = isSameDay(day);
          return (
            <Pressable
              key={`cell-${index}`}
              disabled={!day}
              onPress={() => day && selectDay(day)}
              style={[styles.dayCell, selected && styles.dayCellSelected]}
            >
              {day ? (
                <Text style={[styles.dayCellText, selected && styles.dayCellTextSelected]}>
                  {day}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Time presets */}
      <Text style={styles.timePresetLabel}>Deadline Time</Text>
      <View style={styles.timePresetRow}>
        {TIME_PRESETS.map((preset) => {
          const active =
            value.getHours() === preset.hour && value.getMinutes() === preset.minute;
          return (
            <Pressable
              key={preset.label}
              onPress={() => selectTime(preset.hour, preset.minute)}
              style={[styles.timeChip, active && styles.timeChipActive]}
            >
              <Text style={[styles.timeChipText, active && styles.timeChipTextActive]}>
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export const AssignmentsScreen = () => {
  const navigation = useNavigation();
  const [statusFilter, setStatusFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [sortKey, setSortKey] = useState('dueAsc');

  const currentSort = useMemo(
    () => SORT_OPTIONS.find((s) => s.key === sortKey) || SORT_OPTIONS[0],
    [sortKey]
  );

  const { data: subjects = [] } = useSubjects();
  const {
    data: rawAssignments = [],
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
  } = useAssignments({
    status: statusFilter,
    subjectId: subjectFilter,
    sortBy: currentSort.sortBy,
    sortOrder: currentSort.sortOrder,
  });

  const addMutation = useAddAssignment();
  const updateMutation = useUpdateAssignment();
  const toggleMutation = useToggleAssignmentComplete();
  const deleteMutation = useDeleteAssignment();

  const [formVisible, setFormVisible] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [detailAssignment, setDetailAssignment] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [dueDate, setDueDate] = useState(() => createPresetDate(1, 18, 0));
  const [priority, setPriority] = useState('Medium');
  const [enableReminder, setEnableReminder] = useState(true);
  const [formErrors, setFormErrors] = useState({});
  const [formApiError, setFormApiError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const assignments = useMemo(() => {
    if (sortKey !== 'priority') return rawAssignments;
    return [...rawAssignments].sort((a, b) => {
      const rankDiff =
        (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
      if (rankDiff !== 0) return rankDiff;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }, [rawAssignments, sortKey]);

  const showFeedback = (msg) => {
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? '' : current));
    }, 3000);
  };

  const openAdd = () => {
    setEditingAssignment(null);
    setTitle('');
    setDescription('');
    setSelectedSubjectId(
      subjectFilter !== 'All' ? subjectFilter : subjects[0]?._id || ''
    );
    setDueDate(createPresetDate(1, 18, 0));
    setPriority('Medium');
    setEnableReminder(true);
    setFormErrors({});
    setFormApiError('');
    setFormVisible(true);
  };

  const openEdit = (item) => {
    setEditingAssignment(item);
    setTitle(item.title || '');
    setDescription(item.description || '');
    setSelectedSubjectId(item.subjectId?._id || item.subjectId || '');
    setDueDate(item.dueDate ? new Date(item.dueDate) : createPresetDate(1, 18, 0));
    setPriority(item.priority || 'Medium');
    setEnableReminder(Boolean(item.notificationId));
    setFormErrors({});
    setFormApiError('');
    setFormVisible(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!title.trim()) {
      errors.title = 'Assignment title is required.';
    } else if (title.trim().length > 150) {
      errors.title = 'Title cannot exceed 150 characters.';
    }

    if (!selectedSubjectId) {
      errors.subjectId = 'Please select a subject for this assignment.';
    }

    if (!dueDate || Number.isNaN(dueDate.getTime())) {
      errors.dueDate = 'Please select a valid due date.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    setFormApiError('');
    if (!validateForm()) return;

    const chosenSubject = subjects.find((s) => s._id === selectedSubjectId);
    let notificationId = editingAssignment?.notificationId || null;

    if (editingAssignment?.notificationId) {
      await cancelAssignmentReminder(editingAssignment.notificationId);
      notificationId = null;
    }

    if (enableReminder) {
      notificationId = await scheduleAssignmentReminder({
        title: title.trim(),
        subjectName: chosenSubject?.subjectName,
        dueDate: dueDate.toISOString(),
      });
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      subjectId: selectedSubjectId,
      dueDate: dueDate.toISOString(),
      priority,
      notificationId,
    };

    try {
      if (editingAssignment) {
        const updated = await updateMutation.mutateAsync({
          id: editingAssignment._id,
          ...payload,
        });
        if (detailAssignment?._id === editingAssignment._id) {
          setDetailAssignment(updated);
        }
        showFeedback('Assignment updated');
      } else {
        await addMutation.mutateAsync(payload);
        showFeedback('Assignment created');
      }
      setFormVisible(false);
    } catch (err) {
      setFormApiError(getApiErrorMessage(err, 'Could not save assignment.'));
    }
  };

  const handleToggleComplete = async (item) => {
    try {
      const res = await toggleMutation.mutateAsync(item._id);
      const updated = res?.assignment || res;
      const reward = res?.reward;

      if (updated?.status === 'Completed' && item.notificationId) {
        await cancelAssignmentReminder(item.notificationId);
      }
      if (detailAssignment?._id === item._id) {
        setDetailAssignment(updated);
      }

      if (updated?.status === 'Completed') {
        if (reward?.awarded && reward?.xpEarned > 0) {
          showFeedback(`+${reward.xpEarned} XP earned!`);

          if (
            Array.isArray(reward.newlyUnlockedBadges) &&
            reward.newlyUnlockedBadges.length > 0
          ) {
            const badgeNames = reward.newlyUnlockedBadges.map((b) => b.name).join(', ');
            Alert.alert(
              'Badge Unlocked!',
              `You earned +${reward.xpEarned} XP and unlocked: ${badgeNames}!`
            );
          }
        } else {
          showFeedback('Marked as completed');
        }
      } else {
        showFeedback('Assignment reopened');
      }
    } catch (err) {
      Alert.alert('Update Failed', getApiErrorMessage(err, 'Could not update status.'));
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Assignment',
      `Delete "${item.title}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await deleteMutation.mutateAsync(item._id);
              await cancelAssignmentReminder(res?.notificationId || item.notificationId);
              if (detailAssignment?._id === item._id) {
                setDetailAssignment(null);
              }
              showFeedback('Assignment deleted');
            } catch (err) {
              Alert.alert('Delete Failed', getApiErrorMessage(err, 'Could not delete assignment.'));
            }
          },
        },
      ]
    );
  };

  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((s) => s.key === sortKey);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    setSortKey(next.key);
  };

  const isSaving = addMutation.isPending || updateMutation.isPending;

  const renderSkeletonList = () => (
    <View style={styles.skeletonList}>
      {[1, 2, 3, 4].map((k) => (
        <LoadingSkeleton
          key={k}
          width="100%"
          height={116}
          borderRadius={radius.card}
          style={{ marginBottom: spacing.md }}
        />
      ))}
    </View>
  );

  const renderItem = ({ item }) => {
    const isCompleted = item.status === 'Completed';
    const subjectColor = item.subjectId?.color || colors.primary;
    const subjectLabel = item.subjectId?.subjectCode || item.subjectId?.subjectName || 'Course';

    return (
      <AppCard
        style={styles.card}
        padding="base"
        onPress={() => setDetailAssignment(item)}
      >
        <View style={styles.cardRow}>
          <Pressable
            onPress={() => handleToggleComplete(item)}
            hitSlop={10}
            style={[
              styles.checkbox,
              isCompleted && styles.checkboxChecked,
            ]}
          >
            {isCompleted ? (
              <Ionicons name="checkmark" size={15} color={colors.white} />
            ) : null}
          </Pressable>

          <View style={styles.cardBody}>
            <View style={styles.cardTopRow}>
              <View style={[styles.subjectChip, { backgroundColor: `${subjectColor}1A` }]}>
                <View style={[styles.subjectDot, { backgroundColor: subjectColor }]} />
                <Text style={[styles.subjectChipText, { color: subjectColor }]}>
                  {subjectLabel}
                </Text>
              </View>

              <View style={styles.badgesRow}>
                <Badge
                  label={item.priority || 'Medium'}
                  status={(item.priority || 'medium').toLowerCase()}
                  size="small"
                />
                <Badge
                  label={item.status || 'Pending'}
                  status={(item.status || 'pending').toLowerCase()}
                  size="small"
                />
              </View>
            </View>

            <Text
              style={[styles.cardTitle, isCompleted && styles.completedTitle]}
              numberOfLines={2}
            >
              {item.title}
            </Text>

            {item.description ? (
              <Text style={styles.cardDesc} numberOfLines={1}>
                {item.description}
              </Text>
            ) : null}

            <View style={styles.cardFooter}>
              <View style={styles.dueRow}>
                <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
                <Text style={styles.dueText}>{formatDateTime(item.dueDate)}</Text>
                {item.notificationId && !isCompleted ? (
                  <Ionicons
                    name="notifications-outline"
                    size={13}
                    color={colors.primary}
                    style={{ marginLeft: spacing.xs + 2 }}
                  />
                ) : null}
              </View>

              <View style={styles.cardActionIcons}>
                <Pressable
                  onPress={() => openEdit(item)}
                  hitSlop={8}
                  style={styles.iconBtn}
                >
                  <Ionicons name="create-outline" size={16} color={colors.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(item)}
                  hitSlop={8}
                  style={styles.iconBtn}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.error} />
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </AppCard>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Assignments"
        subtitle={`${assignments.length} ${assignments.length === 1 ? 'task' : 'tasks'} shown`}
        rightAction={
          <AppButton
            title="Add"
            size="small"
            onPress={openAdd}
            icon={<Ionicons name="add" size={16} color={colors.white} />}
          />
        }
      />

      <View style={styles.container}>
        {feedbackMessage ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={17} color={colors.success} />
            <Text style={styles.successBannerText}>{feedbackMessage}</Text>
          </View>
        ) : null}

        {/* Status Filters + Sort Toggle */}
        <View style={styles.controlsBlock}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => setStatusFilter(status)}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                >
                  <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                    {status}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.subFilterRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subjectFilterScroll}
            >
              <Pressable
                onPress={() => setSubjectFilter('All')}
                style={[
                  styles.subjectFilterChip,
                  subjectFilter === 'All' && styles.subjectFilterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.subjectFilterText,
                    subjectFilter === 'All' && styles.subjectFilterTextActive,
                  ]}
                >
                  All Subjects
                </Text>
              </Pressable>
              {subjects.map((subj) => {
                const active = subjectFilter === subj._id;
                return (
                  <Pressable
                    key={subj._id}
                    onPress={() => setSubjectFilter(subj._id)}
                    style={[
                      styles.subjectFilterChip,
                      active && styles.subjectFilterChipActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.subjectDot,
                        { backgroundColor: subj.color || colors.primary },
                      ]}
                    />
                    <Text
                      style={[
                        styles.subjectFilterText,
                        active && styles.subjectFilterTextActive,
                      ]}
                    >
                      {subj.subjectCode}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable onPress={cycleSort} style={styles.sortButton} hitSlop={6}>
              <Ionicons name="swap-vertical" size={14} color={colors.primaryDark} />
              <Text style={styles.sortButtonText}>{currentSort.label}</Text>
            </Pressable>
          </View>
        </View>

        {isLoading && assignments.length === 0 ? (
          renderSkeletonList()
        ) : isError && assignments.length === 0 ? (
          <View style={styles.centerState}>
            <EmptyState
              icon="cloud-offline-outline"
              title="Could not load assignments"
              description={getApiErrorMessage(error, 'Failed to fetch assignments.')}
              actionTitle="Retry"
              onAction={refetch}
            />
          </View>
        ) : (
          <FlatList
            data={assignments}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.list,
              assignments.length === 0 && styles.emptyListContainer,
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={refetch}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="clipboard-outline"
                title="No assignments found"
                description={
                  statusFilter !== 'All' || subjectFilter !== 'All'
                    ? 'Try switching your filters to see other tasks.'
                    : 'Create your first assignment and never miss a deadline.'
                }
                actionTitle={
                  statusFilter !== 'All' || subjectFilter !== 'All'
                    ? 'Reset Filters'
                    : 'Add Assignment'
                }
                onAction={
                  statusFilter !== 'All' || subjectFilter !== 'All'
                    ? () => {
                        setStatusFilter('All');
                        setSubjectFilter('All');
                      }
                    : openAdd
                }
              />
            }
          />
        )}
      </View>

      {/* Add / Edit Assignment Modal */}
      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={() => !isSaving && setFormVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.formSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>
                {editingAssignment ? 'Edit Assignment' : 'New Assignment'}
              </Text>
              <Pressable
                onPress={() => !isSaving && setFormVisible(false)}
                hitSlop={10}
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {formApiError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle-outline" size={17} color={colors.error} />
                  <Text style={styles.errorBannerText}>{formApiError}</Text>
                </View>
              ) : null}

              <AppInput
                label="Title"
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  if (formErrors.title) {
                    setFormErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
                placeholder="e.g. Binary Trees Lab Report"
                autoCapitalize="sentences"
                error={formErrors.title}
              />

              <AppInput
                label="Description (Optional)"
                value={description}
                onChangeText={setDescription}
                placeholder="Submission format, chapters, or notes"
                autoCapitalize="sentences"
                multiline
                numberOfLines={3}
              />

              {/* Subject Selection */}
              <Text style={styles.fieldLabel}>Subject</Text>
              {subjects.length === 0 ? (
                <View style={styles.noSubjectsCallout}>
                  <Text style={styles.noSubjectsText}>
                    You need at least one subject before adding an assignment.
                  </Text>
                  <AppButton
                    title="Go to Subjects"
                    size="small"
                    variant="secondary"
                    onPress={() => {
                      setFormVisible(false);
                      navigation.navigate('Subjects');
                    }}
                  />
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.subjectPickRow}
                >
                  {subjects.map((subj) => {
                    const selected = selectedSubjectId === subj._id;
                    const accent = subj.color || colors.primary;
                    return (
                      <Pressable
                        key={subj._id}
                        onPress={() => {
                          setSelectedSubjectId(subj._id);
                          if (formErrors.subjectId) {
                            setFormErrors((prev) => ({ ...prev, subjectId: undefined }));
                          }
                        }}
                        style={[
                          styles.subjectPickChip,
                          selected && {
                            backgroundColor: colors.lavenderPale,
                            borderColor: accent,
                          },
                        ]}
                      >
                        <View style={[styles.subjectDot, { backgroundColor: accent }]} />
                        <Text
                          style={[
                            styles.subjectPickText,
                            selected && { color: colors.primaryDark, fontFamily: fontFamilies.bold },
                          ]}
                        >
                          {subj.subjectCode} · {subj.subjectName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
              {formErrors.subjectId ? (
                <Text style={styles.fieldErrorText}>{formErrors.subjectId}</Text>
              ) : null}

              {/* Priority Selection */}
              <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>Priority</Text>
              <View style={styles.priorityRow}>
                {PRIORITY_OPTIONS.map((option) => {
                  const selected = priority === option;
                  return (
                    <Pressable
                      key={option}
                      onPress={() => setPriority(option)}
                      style={[styles.priorityPill, selected && styles.priorityPillActive]}
                    >
                      <Text
                        style={[
                          styles.priorityPillText,
                          selected && styles.priorityPillTextActive,
                        ]}
                      >
                        {option}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Due Date & Time Selection */}
              <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>
                Due Date · {formatDateTime(dueDate)}
              </Text>
              <CalendarDatePicker value={dueDate} onChange={setDueDate} />

              {/* Deadline Notification Toggle */}
              <View style={styles.reminderRow}>
                <View style={styles.reminderInfo}>
                  <Text style={styles.reminderTitle}>Deadline Reminder</Text>
                  <Text style={styles.reminderSubtitle}>
                    Notify me before this assignment is due
                  </Text>
                </View>
                <Switch
                  value={enableReminder}
                  onValueChange={setEnableReminder}
                  trackColor={{ false: colors.disabled, true: colors.lavenderSoft }}
                  thumbColor={enableReminder ? colors.primary : colors.surface}
                />
              </View>

              <View style={styles.modalButtons}>
                <AppButton
                  title="Cancel"
                  variant="outlined"
                  onPress={() => setFormVisible(false)}
                  disabled={isSaving}
                  style={styles.modalBtnHalf}
                />
                <AppButton
                  title={editingAssignment ? 'Save Changes' : 'Create Task'}
                  onPress={handleSave}
                  loading={isSaving}
                  disabled={isSaving || subjects.length === 0}
                  style={styles.modalBtnHalf}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Assignment Details Modal */}
      <Modal
        visible={Boolean(detailAssignment)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailAssignment(null)}
      >
        <View style={styles.modalBackdrop}>
          {detailAssignment ? (
            <View style={styles.detailSheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.detailTopBar}>
                <View style={styles.badgesRow}>
                  <Badge
                    label={detailAssignment.status || 'Pending'}
                    status={(detailAssignment.status || 'pending').toLowerCase()}
                  />
                  <Badge
                    label={`${detailAssignment.priority || 'Medium'} Priority`}
                    status={(detailAssignment.priority || 'medium').toLowerCase()}
                  />
                </View>
                <Pressable onPress={() => setDetailAssignment(null)} hitSlop={10}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.detailSubject}>
                  {detailAssignment.subjectId?.subjectCode} ·{' '}
                  {detailAssignment.subjectId?.subjectName || 'Subject'}
                </Text>
                <Text style={styles.detailTitle}>{detailAssignment.title}</Text>
                <Text style={styles.detailDescription}>
                  {detailAssignment.description?.trim()
                    ? detailAssignment.description
                    : 'No additional instructions provided.'}
                </Text>

                <AppCard padding="base" variant="flat" style={styles.detailMetaCard}>
                  <View style={styles.detailMetaItem}>
                    <Ionicons name="calendar-outline" size={18} color={colors.primary} />
                    <View style={styles.detailMetaCopy}>
                      <Text style={styles.detailMetaLabel}>Due Date</Text>
                      <Text style={styles.detailMetaValue}>
                        {formatDateTime(detailAssignment.dueDate)}
                      </Text>
                    </View>
                  </View>

                  {detailAssignment.completedAt ? (
                    <View style={[styles.detailMetaItem, { marginTop: spacing.md }]}>
                      <Ionicons name="checkmark-circle-outline" size={18} color={colors.success} />
                      <View style={styles.detailMetaCopy}>
                        <Text style={styles.detailMetaLabel}>Completed On</Text>
                        <Text style={styles.detailMetaValue}>
                          {formatDateTime(detailAssignment.completedAt)}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  <View style={[styles.detailMetaItem, { marginTop: spacing.md }]}>
                    <Ionicons name="notifications-outline" size={18} color={colors.primary} />
                    <View style={styles.detailMetaCopy}>
                      <Text style={styles.detailMetaLabel}>Reminder</Text>
                      <Text style={styles.detailMetaValue}>
                        {detailAssignment.notificationId
                          ? 'Local reminder scheduled'
                          : 'No reminder set'}
                      </Text>
                    </View>
                  </View>
                </AppCard>

                <AppButton
                  title={
                    detailAssignment.status === 'Completed'
                      ? 'Reopen Assignment'
                      : 'Mark as Completed'
                  }
                  onPress={() => handleToggleComplete(detailAssignment)}
                  loading={toggleMutation.isPending}
                  icon={
                    <Ionicons
                      name={
                        detailAssignment.status === 'Completed'
                          ? 'refresh-outline'
                          : 'checkmark-circle-outline'
                      }
                      size={18}
                      color={colors.white}
                    />
                  }
                  style={{ marginBottom: spacing.md }}
                />

                <View style={styles.modalButtons}>
                  <AppButton
                    title="Edit"
                    variant="secondary"
                    onPress={() => {
                      const item = detailAssignment;
                      setDetailAssignment(null);
                      openEdit(item);
                    }}
                    style={styles.modalBtnHalf}
                  />
                  <AppButton
                    title="Delete"
                    variant="danger"
                    onPress={() => handleDelete(detailAssignment)}
                    style={styles.modalBtnHalf}
                  />
                </View>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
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
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  successBannerText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.success,
    marginLeft: spacing.sm,
  },
  controlsBlock: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  filterRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  subFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  subjectFilterScroll: {
    gap: spacing.xs + 2,
    paddingRight: spacing.sm,
  },
  subjectFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderTint,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subjectFilterChipActive: {
    backgroundColor: colors.lavenderPale,
    borderColor: colors.primary,
  },
  subjectFilterText: {
    ...typography.metadata,
    fontFamily: fontFamilies.semiBold,
    color: colors.textSecondary,
  },
  subjectFilterTextActive: {
    color: colors.primaryDark,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderPale,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    gap: 4,
  },
  sortButtonText: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
    color: colors.primaryDark,
  },
  skeletonList: {
    paddingTop: spacing.xs,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
  },
  list: {
    paddingBottom: spacing.xxl,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    marginBottom: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.lavenderSoft,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  cardBody: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs + 2,
  },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  subjectDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  subjectChipText: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  completedTitle: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  cardDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  dueText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: 5,
  },
  cardActionIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  iconBtn: {
    padding: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.lavenderTint,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  formSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.modal,
    borderTopRightRadius: radius.modal,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    maxHeight: '92%',
    ...shadows.modal,
  },
  detailSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.modal,
    borderTopRightRadius: radius.modal,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    maxHeight: '84%',
    ...shadows.modal,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.disabled,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  formTitle: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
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
  fieldLabel: {
    ...typography.inputLabel,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  fieldErrorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: spacing.xs,
  },
  noSubjectsCallout: {
    backgroundColor: colors.lavenderTint,
    borderRadius: radius.input,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  noSubjectsText: {
    ...typography.regularBody,
    color: colors.textSecondary,
  },
  subjectPickRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  subjectPickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  subjectPickText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  priorityPill: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  priorityPillActive: {
    backgroundColor: colors.lavenderPale,
    borderColor: colors.primary,
  },
  priorityPillText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.textSecondary,
  },
  priorityPillTextActive: {
    color: colors.primaryDark,
    fontFamily: fontFamilies.bold,
  },
  calendarBox: {
    backgroundColor: colors.lavenderTint,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  quickDaysRow: {
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  quickDayChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  quickDayText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primaryDark,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  monthNavBtn: {
    padding: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  monthTitle: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.bold,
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
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
  },
  dayCellText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  dayCellTextSelected: {
    color: colors.white,
    fontFamily: fontFamilies.bold,
  },
  timePresetLabel: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  timePresetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  timeChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timeChipText: {
    ...typography.metadata,
    fontFamily: fontFamilies.semiBold,
    color: colors.textSecondary,
  },
  timeChipTextActive: {
    color: colors.white,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.lg,
  },
  reminderInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  reminderTitle: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  reminderSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalBtnHalf: {
    flex: 1,
  },
  detailTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  detailSubject: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.primary,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  detailTitle: {
    ...typography.screenTitle,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  detailDescription: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  detailMetaCard: {
    marginBottom: spacing.lg,
  },
  detailMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailMetaCopy: {
    marginLeft: spacing.md,
  },
  detailMetaLabel: {
    ...typography.metadata,
    color: colors.textSecondary,
  },
  detailMetaValue: {
    ...typography.mediumBody,
    color: colors.textPrimary,
  },
});

export default AssignmentsScreen;
