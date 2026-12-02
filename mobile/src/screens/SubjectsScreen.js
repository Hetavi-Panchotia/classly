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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '../components/navigation/Header';
import { AppButton } from '../components/buttons/AppButton';
import { AppInput } from '../components/inputs/AppInput';
import { AppCard } from '../components/cards/AppCard';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { getApiErrorMessage } from '../api/axios';
import {
  useSubjects,
  useAddSubject,
  useUpdateSubject,
  useDeleteSubject,
  useSubjectAssignments,
  useSubjectAttendance,
} from '../hooks/useSubjects';
import { colors, spacing, typography, radius, shadows, fontFamilies } from '../theme';

const SUBJECT_COLOR_SWATCHES = [
  '#6C5CE7',
  '#5545C5',
  '#4B85CF',
  '#2E9D65',
  '#D99430',
  '#D95765',
  '#8B5CF6',
  '#0D9488',
];

const formatDateShort = (value) => {
  if (!value) return 'No date';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const SubjectDetailModal = ({ subject, visible, onClose, onEdit, onDelete }) => {
  const subjectId = subject?._id;
  const {
    data: assignments = [],
    isLoading: loadingAssignments,
    isError: assignmentsError,
  } = useSubjectAssignments(visible ? subjectId : null);

  const {
    data: attendanceData,
    isLoading: loadingAttendance,
    isError: attendanceError,
  } = useSubjectAttendance(visible ? subjectId : null);

  if (!subject) return null;

  const stats = attendanceData?.stats || {
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    percentage: 0,
  };
  const recentRecords = Array.isArray(attendanceData?.records)
    ? attendanceData.records.slice(0, 5)
    : [];
  const accentColor = subject.color || colors.primary;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.detailSheet}>
          <View style={styles.sheetHandle} />

          {/* Sheet Header */}
          <View style={styles.detailHeader}>
            <View style={[styles.codeBadge, { backgroundColor: `${accentColor}1A` }]}>
              <View style={[styles.codeDot, { backgroundColor: accentColor }]} />
              <Text style={[styles.codeBadgeText, { color: accentColor }]}>
                {subject.subjectCode}
              </Text>
            </View>
            <View style={styles.detailHeaderActions}>
              <Pressable
                onPress={() => {
                  onClose();
                  onEdit(subject);
                }}
                hitSlop={10}
                style={styles.iconActionBtn}
              >
                <Ionicons name="create-outline" size={20} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => {
                  onClose();
                  onDelete(subject);
                }}
                hitSlop={10}
                style={styles.iconActionBtn}
              >
                <Ionicons name="trash-outline" size={20} color={colors.error} />
              </Pressable>
              <Pressable onPress={onClose} hitSlop={10} style={styles.iconActionBtn}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.detailScrollContent}
          >
            <Text style={styles.detailTitle}>{subject.subjectName}</Text>
            <Text style={styles.detailDescription}>
              {subject.description?.trim()
                ? subject.description
                : 'No course description added yet.'}
            </Text>

            {/* Subject Attendance Section */}
            <Text style={styles.detailSectionTitle}>Subject Attendance</Text>
            {loadingAttendance ? (
              <LoadingSkeleton width="100%" height={106} borderRadius={radius.card} />
            ) : attendanceError ? (
              <AppCard padding="base" variant="flat">
                <Text style={styles.inlineErrorText}>Could not load attendance stats.</Text>
              </AppCard>
            ) : (
              <AppCard padding="base" style={styles.detailCard}>
                <View style={styles.attendanceStatsRow}>
                  <View style={styles.attendanceStatBox}>
                    <Text style={[styles.attendanceStatValue, { color: accentColor }]}>
                      {stats.percentage}%
                    </Text>
                    <Text style={styles.attendanceStatLabel}>Overall</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.attendanceStatBox}>
                    <Text style={[styles.attendanceStatValue, { color: colors.success }]}>
                      {stats.presentCount}
                    </Text>
                    <Text style={styles.attendanceStatLabel}>Present</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.attendanceStatBox}>
                    <Text style={[styles.attendanceStatValue, { color: colors.error }]}>
                      {stats.absentCount}
                    </Text>
                    <Text style={styles.attendanceStatLabel}>Absent</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.attendanceStatBox}>
                    <Text style={styles.attendanceStatValue}>{stats.totalClasses}</Text>
                    <Text style={styles.attendanceStatLabel}>Total</Text>
                  </View>
                </View>

                {recentRecords.length > 0 ? (
                  <View style={styles.recentAttendanceWrap}>
                    <Text style={styles.recentSubheading}>Recent Sessions</Text>
                    {recentRecords.map((rec) => (
                      <View key={rec._id} style={styles.recentRecordRow}>
                        <Text style={styles.recentRecordDate}>{formatDateShort(rec.date)}</Text>
                        <Badge
                          label={rec.status}
                          status={rec.status === 'Present' ? 'present' : 'absent'}
                          size="small"
                        />
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.mutedNote}>No attendance sessions marked for this subject yet.</Text>
                )}
              </AppCard>
            )}

            {/* Subject Assignments Section */}
            <Text style={styles.detailSectionTitle}>
              Subject Assignments ({assignments.length})
            </Text>
            {loadingAssignments ? (
              <View style={{ gap: spacing.sm }}>
                <LoadingSkeleton width="100%" height={76} borderRadius={radius.card} />
                <LoadingSkeleton width="100%" height={76} borderRadius={radius.card} />
              </View>
            ) : assignmentsError ? (
              <AppCard padding="base" variant="flat">
                <Text style={styles.inlineErrorText}>Could not load subject assignments.</Text>
              </AppCard>
            ) : assignments.length === 0 ? (
              <AppCard padding="base" variant="flat">
                <Text style={styles.mutedNote}>No assignments linked to this subject yet.</Text>
              </AppCard>
            ) : (
              assignments.map((task) => (
                <AppCard key={task._id} padding="base" style={styles.subjectAssignmentCard}>
                  <View style={styles.subjectAssignmentTop}>
                    <Text style={styles.subjectAssignmentTitle} numberOfLines={1}>
                      {task.title}
                    </Text>
                    <Badge
                      label={task.status}
                      status={(task.status || 'pending').toLowerCase()}
                      size="small"
                    />
                  </View>
                  <View style={styles.subjectAssignmentMeta}>
                    <Text style={styles.mutedMeta}>Due {formatDateShort(task.dueDate)}</Text>
                    <Text style={styles.mutedMeta}>· {task.priority || 'Medium'} Priority</Text>
                  </View>
                </AppCard>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export const SubjectsScreen = () => {
  const { data: subjects = [], isLoading, isRefetching, isError, error, refetch } = useSubjects();
  const addMutation = useAddSubject();
  const updateMutation = useUpdateSubject();
  const deleteMutation = useDeleteSubject();

  const [searchQuery, setSearchQuery] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(SUBJECT_COLOR_SWATCHES[0]);
  const [formErrors, setFormErrors] = useState({});
  const [formApiError, setFormApiError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.subjectName?.toLowerCase().includes(q) ||
        s.subjectCode?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
    );
  }, [subjects, searchQuery]);

  const showFeedback = (msg) => {
    setFeedbackMessage(msg);
    setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? '' : current));
    }, 3000);
  };

  const openAdd = () => {
    setEditingSubject(null);
    setSubjectName('');
    setSubjectCode('');
    setDescription('');
    setColor(SUBJECT_COLOR_SWATCHES[0]);
    setFormErrors({});
    setFormApiError('');
    setFormVisible(true);
  };

  const openEdit = (item) => {
    setEditingSubject(item);
    setSubjectName(item.subjectName || '');
    setSubjectCode(item.subjectCode || '');
    setDescription(item.description || '');
    setColor(item.color || SUBJECT_COLOR_SWATCHES[0]);
    setFormErrors({});
    setFormApiError('');
    setFormVisible(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!subjectName.trim()) {
      errors.subjectName = 'Subject name is required.';
    } else if (subjectName.trim().length > 100) {
      errors.subjectName = 'Subject name cannot exceed 100 characters.';
    }

    if (!subjectCode.trim()) {
      errors.subjectCode = 'Subject code is required (e.g. CS101).';
    } else if (subjectCode.trim().length > 20) {
      errors.subjectCode = 'Subject code cannot exceed 20 characters.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    setFormApiError('');
    if (!validateForm()) return;

    const payload = {
      subjectName: subjectName.trim(),
      subjectCode: subjectCode.trim().toUpperCase(),
      description: description.trim(),
      color,
    };

    try {
      if (editingSubject) {
        await updateMutation.mutateAsync({ id: editingSubject._id, ...payload });
        showFeedback(`Updated ${payload.subjectCode}`);
      } else {
        await addMutation.mutateAsync(payload);
        showFeedback(`Added ${payload.subjectCode}`);
      }
      setFormVisible(false);
    } catch (err) {
      setFormApiError(getApiErrorMessage(err, 'Unable to save subject.'));
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Subject',
      `Are you sure you want to remove "${item.subjectName}" (${item.subjectCode})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMutation.mutateAsync(item._id);
              showFeedback(`Deleted ${item.subjectCode}`);
            } catch (err) {
              Alert.alert('Delete Failed', getApiErrorMessage(err, 'Could not delete subject.'));
            }
          },
        },
      ]
    );
  };

  const isSaving = addMutation.isPending || updateMutation.isPending;

  const renderSkeletonList = () => (
    <View style={styles.skeletonList}>
      {[1, 2, 3, 4].map((key) => (
        <LoadingSkeleton
          key={key}
          width="100%"
          height={108}
          borderRadius={radius.card}
          style={{ marginBottom: spacing.md }}
        />
      ))}
    </View>
  );

  const renderItem = ({ item }) => {
    const accent = item.color || colors.primary;
    return (
      <AppCard
        style={styles.card}
        padding="base"
        onPress={() => setSelectedSubject(item)}
      >
        <View style={styles.cardRow}>
          <View style={[styles.colorStripe, { backgroundColor: accent }]} />
          <View style={styles.cardMain}>
            <View style={styles.cardTopRow}>
              <View style={[styles.codeBadge, { backgroundColor: `${accent}1A` }]}>
                <View style={[styles.codeDot, { backgroundColor: accent }]} />
                <Text style={[styles.codeBadgeText, { color: accent }]}>{item.subjectCode}</Text>
              </View>
              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => openEdit(item)}
                  hitSlop={10}
                  style={styles.smallIconBtn}
                >
                  <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(item)}
                  hitSlop={10}
                  style={styles.smallIconBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                </Pressable>
              </View>
            </View>

            <Text style={styles.subjectName} numberOfLines={1}>
              {item.subjectName}
            </Text>

            {item.description ? (
              <Text style={styles.subjectDesc} numberOfLines={2}>
                {item.description}
              </Text>
            ) : (
              <Text style={styles.subjectDescMuted}>Tap to view assignments & attendance</Text>
            )}
          </View>
        </View>
      </AppCard>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Subjects"
        subtitle={`${subjects.length} ${subjects.length === 1 ? 'course' : 'courses'} enrolled`}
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

        {subjects.length > 0 ? (
          <AppInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by subject name or code..."
            leftIcon={<Ionicons name="search-outline" size={18} color={colors.textMuted} />}
            rightIcon={
              searchQuery ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null
            }
            style={styles.searchInput}
          />
        ) : null}

        {isLoading && subjects.length === 0 ? (
          renderSkeletonList()
        ) : isError && subjects.length === 0 ? (
          <View style={styles.centerState}>
            <EmptyState
              icon="cloud-offline-outline"
              title="Could not load subjects"
              description={getApiErrorMessage(error, 'Failed to retrieve your subjects.')}
              actionTitle="Retry"
              onAction={refetch}
            />
          </View>
        ) : (
          <FlatList
            data={filteredSubjects}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.list,
              filteredSubjects.length === 0 && styles.emptyListContainer,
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
                icon="book-outline"
                title={searchQuery ? 'No matching subjects' : 'No subjects yet'}
                description={
                  searchQuery
                    ? 'Try another search term or clear the filter.'
                    : 'Add your courses to track assignments and attendance.'
                }
                actionTitle={searchQuery ? 'Clear Search' : 'Add Subject'}
                onAction={searchQuery ? () => setSearchQuery('') : openAdd}
              />
            }
          />
        )}
      </View>

      {/* Add / Edit Subject Modal */}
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
                {editingSubject ? 'Edit Subject' : 'New Subject'}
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
                label="Subject Name"
                value={subjectName}
                onChangeText={(text) => {
                  setSubjectName(text);
                  if (formErrors.subjectName) {
                    setFormErrors((prev) => ({ ...prev, subjectName: undefined }));
                  }
                }}
                placeholder="e.g. Data Structures & Algorithms"
                autoCapitalize="words"
                error={formErrors.subjectName}
              />

              <AppInput
                label="Subject Code"
                value={subjectCode}
                onChangeText={(text) => {
                  setSubjectCode(text.toUpperCase());
                  if (formErrors.subjectCode) {
                    setFormErrors((prev) => ({ ...prev, subjectCode: undefined }));
                  }
                }}
                placeholder="e.g. CS201"
                autoCapitalize="characters"
                error={formErrors.subjectCode}
              />

              <AppInput
                label="Description (Optional)"
                value={description}
                onChangeText={setDescription}
                placeholder="Professor, room number, or course notes"
                autoCapitalize="sentences"
                multiline
                numberOfLines={3}
              />

              <Text style={styles.colorLabel}>Accent Color</Text>
              <View style={styles.swatchRow}>
                {SUBJECT_COLOR_SWATCHES.map((hex) => {
                  const selected = color.toLowerCase() === hex.toLowerCase();
                  return (
                    <Pressable
                      key={hex}
                      onPress={() => setColor(hex)}
                      style={[
                        styles.swatchOuter,
                        selected && { borderColor: hex, borderWidth: 2 },
                      ]}
                    >
                      <View style={[styles.swatchInner, { backgroundColor: hex }]}>
                        {selected ? (
                          <Ionicons name="checkmark" size={14} color={colors.white} />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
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
                  title={editingSubject ? 'Save Changes' : 'Create Subject'}
                  onPress={handleSave}
                  loading={isSaving}
                  disabled={isSaving}
                  style={styles.modalBtnHalf}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Subject Details Modal */}
      <SubjectDetailModal
        subject={selectedSubject}
        visible={Boolean(selectedSubject)}
        onClose={() => setSelectedSubject(null)}
        onEdit={openEdit}
        onDelete={handleDelete}
      />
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
  searchInput: {
    marginBottom: spacing.md,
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
    alignItems: 'stretch',
  },
  colorStripe: {
    width: 4,
    borderRadius: radius.pill,
    marginRight: spacing.md,
  },
  cardMain: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  codeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs + 1,
  },
  codeBadgeText: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  smallIconBtn: {
    padding: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.lavenderTint,
  },
  subjectName: {
    ...typography.cardHeading,
    color: colors.textPrimary,
    marginBottom: 3,
  },
  subjectDesc: {
    ...typography.regularBody,
    color: colors.textSecondary,
  },
  subjectDescMuted: {
    ...typography.caption,
    color: colors.textMuted,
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
    marginBottom: spacing.md,
  },
  successBannerText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.success,
    marginLeft: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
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
    maxHeight: '90%',
    ...shadows.modal,
  },
  detailSheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.modal,
    borderTopRightRadius: radius.modal,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    height: '86%',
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
  colorLabel: {
    ...typography.inputLabel,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
    marginBottom: spacing.lg,
  },
  swatchOuter: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchInner: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalBtnHalf: {
    flex: 1,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  detailHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailScrollContent: {
    paddingBottom: spacing.xl,
  },
  detailTitle: {
    ...typography.screenTitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  detailDescription: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  detailSectionTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
    marginBottom: spacing.sm + 2,
    marginTop: spacing.sm,
  },
  detailCard: {
    marginBottom: spacing.base,
  },
  attendanceStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  attendanceStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  attendanceStatValue: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
  },
  attendanceStatLabel: {
    ...typography.metadata,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  recentAttendanceWrap: {
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  recentSubheading: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  recentRecordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentRecordDate: {
    ...typography.regularBody,
    color: colors.textPrimary,
  },
  mutedNote: {
    ...typography.regularBody,
    color: colors.textSecondary,
    paddingTop: spacing.sm,
  },
  inlineErrorText: {
    ...typography.regularBody,
    color: colors.error,
  },
  subjectAssignmentCard: {
    marginBottom: spacing.sm + 2,
  },
  subjectAssignmentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  subjectAssignmentTitle: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.bold,
    color: colors.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  subjectAssignmentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  mutedMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});

export default SubjectsScreen;
