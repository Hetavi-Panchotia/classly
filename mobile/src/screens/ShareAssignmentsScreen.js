import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  RefreshControl,
  Share,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

import { Header } from '../components/navigation/Header';
import { AppInput } from '../components/inputs/AppInput';
import { AppCard } from '../components/cards/AppCard';
import { AppButton } from '../components/buttons/AppButton';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/feedback/EmptyState';
import { LoadingSkeleton } from '../components/feedback/LoadingSkeleton';
import { getApiErrorMessage } from '../api/axios';
import { useAssignments } from '../hooks/useAssignments';
import { colors, spacing, typography, radius, shadows, fontFamilies } from '../theme';

const STATUS_FILTERS = ['All', 'Pending', 'Completed'];

const formatDueDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const buildShareMessage = (assignment) => {
  if (!assignment) return '';

  const lines = ['Classly — Assignment Details', ''];

  if (assignment.title) {
    lines.push(`Assignment: ${assignment.title}`);
  }

  const subjectName = assignment.subjectId?.subjectName;
  const subjectCode = assignment.subjectId?.subjectCode;
  if (subjectName) {
    lines.push(
      `Subject: ${subjectCode ? `${subjectCode} — ${subjectName}` : subjectName}`
    );
  }

  const formattedDue = formatDueDate(assignment.dueDate);
  if (formattedDue) {
    lines.push(`Due Date: ${formattedDue}`);
  }

  if (assignment.status) {
    lines.push(`Status: ${assignment.status}`);
  }

  if (assignment.description && assignment.description.trim().length > 0) {
    lines.push(`Description: ${assignment.description.trim()}`);
  }

  lines.push('', 'Shared via Classly.');
  return lines.join('\n');
};

export const ShareAssignmentsScreen = () => {
  const navigation = useNavigation();
  const {
    data: assignments = [],
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
  } = useAssignments();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [copyBanner, setCopyBanner] = useState('');

  const filteredAssignments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return assignments.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      const titleMatch = item.title?.toLowerCase().includes(query);
      const subjectNameMatch = item.subjectId?.subjectName?.toLowerCase().includes(query);
      const subjectCodeMatch = item.subjectId?.subjectCode?.toLowerCase().includes(query);
      return Boolean(titleMatch || subjectNameMatch || subjectCodeMatch);
    });
  }, [assignments, searchQuery, statusFilter]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs');
    }
  };

  const openPreview = (assignment) => {
    setCopyBanner('');
    setSelectedAssignment(assignment);
  };

  const closePreview = () => {
    setCopyBanner('');
    setSelectedAssignment(null);
  };

  const handleNativeShare = async () => {
    if (!selectedAssignment) return;
    const message = buildShareMessage(selectedAssignment);

    try {
      setSharing(true);
      const result = await Share.share({
        title: selectedAssignment.title || 'Classly Assignment',
        message,
      });

      if (result?.action === Share.sharedAction) {
        setCopyBanner('Assignment details shared.');
      }
    } catch (err) {
      Alert.alert(
        'Share Failed',
        err?.message || 'Unable to open the share sheet on this device.'
      );
    } finally {
      setSharing(false);
    }
  };

  const handleCopyDetails = async () => {
    if (!selectedAssignment) return;
    const message = buildShareMessage(selectedAssignment);

    try {
      await Clipboard.setStringAsync(message);
      setCopyBanner('Assignment details copied to clipboard.');
    } catch (err) {
      Alert.alert('Copy Failed', err?.message || 'Unable to copy to clipboard.');
    }
  };

  const renderSkeletonList = () => (
    <View style={styles.skeletonList}>
      {[1, 2, 3, 4].map((key) => (
        <LoadingSkeleton
          key={key}
          width="100%"
          height={112}
          borderRadius={radius.card}
          style={{ marginBottom: spacing.md }}
        />
      ))}
    </View>
  );

  const renderItem = ({ item }) => {
    const subjectName = item.subjectId?.subjectName || 'Unassigned Subject';
    const subjectColor = item.subjectId?.color || colors.primary;
    const dueLabel = formatDueDate(item.dueDate);

    return (
      <AppCard
        style={styles.card}
        padding="base"
        onPress={() => openPreview(item)}
      >
        <View style={styles.cardTopRow}>
          <View style={[styles.subjectChip, { backgroundColor: `${subjectColor}1A` }]}>
            <View style={[styles.subjectDot, { backgroundColor: subjectColor }]} />
            <Text style={[styles.subjectText, { color: subjectColor }]} numberOfLines={1}>
              {subjectName}
            </Text>
          </View>

          <Badge
            label={item.status || 'Pending'}
            status={(item.status || 'pending').toLowerCase()}
            size="small"
          />
        </View>

        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.cardBottomRow}>
          <View style={styles.dueRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={styles.dueText} numberOfLines={1}>
              {dueLabel || 'No due date'}
            </Text>
          </View>

          <Pressable
            onPress={() => openPreview(item)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Share ${item.title}`}
            style={styles.shareChipButton}
          >
            <Ionicons name="share-social-outline" size={15} color={colors.primaryDark} />
            <Text style={styles.shareChipText}>Share</Text>
          </Pressable>
        </View>
      </AppCard>
    );
  };

  const hasFilters = Boolean(searchQuery.trim() || statusFilter !== 'All');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Share Assignments"
        subtitle="Choose an assignment and share its details."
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

      <View style={styles.container}>
        <AppInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by assignment title or subject..."
          leftIcon={<Ionicons name="search-outline" size={18} color={colors.textMuted} />}
          rightIcon={
            searchQuery ? (
              <Pressable
                onPress={() => setSearchQuery('')}
                hitSlop={8}
                accessibilityLabel="Clear search"
              >
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null
          }
          style={styles.searchInput}
        />

        <View style={styles.filterRow}>
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <Pressable
                key={status}
                onPress={() => setStatusFilter(status)}
                accessibilityRole="button"
                accessibilityLabel={`Filter by ${status}`}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {status}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading && assignments.length === 0 ? (
          renderSkeletonList()
        ) : isError && assignments.length === 0 ? (
          <View style={styles.centerState}>
            <EmptyState
              icon="cloud-offline-outline"
              title="Unable to load assignments"
              description={getApiErrorMessage(error, 'Could not fetch assignments to share.')}
              actionTitle="Retry"
              onAction={refetch}
            />
          </View>
        ) : (
          <FlatList
            data={filteredAssignments}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.list,
              filteredAssignments.length === 0 && styles.emptyListContainer,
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
              hasFilters && assignments.length > 0 ? (
                <EmptyState
                  icon="search-outline"
                  title="No matching assignments"
                  description="Try searching another title, subject, or clear your filter."
                  actionTitle="Clear Filters"
                  onAction={() => {
                    setSearchQuery('');
                    setStatusFilter('All');
                  }}
                />
              ) : (
                <EmptyState
                  icon="clipboard-outline"
                  title="No assignments found"
                  description="Your assignments will appear here when you add them."
                />
              )
            }
          />
        )}
      </View>

      {/* Share Preview Modal */}
      <Modal
        visible={Boolean(selectedAssignment)}
        transparent
        animationType="slide"
        onRequestClose={closePreview}
      >
        <View style={styles.modalBackdrop}>
          {selectedAssignment ? (
            <View style={styles.previewSheet}>
              <View style={styles.sheetHandle} />

              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Assignment Details</Text>
                <Pressable
                  onPress={closePreview}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Close preview"
                >
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScroll}
              >
                {copyBanner ? (
                  <View style={styles.confirmationBanner}>
                    <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                    <Text style={styles.confirmationText}>{copyBanner}</Text>
                  </View>
                ) : null}

                <AppCard padding="base" variant="flat" style={styles.detailsCard}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Assignment</Text>
                    <Text style={styles.detailTitle}>{selectedAssignment.title}</Text>
                  </View>

                  {selectedAssignment.subjectId?.subjectName ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Subject</Text>
                      <Text style={styles.detailValue}>
                        {selectedAssignment.subjectId.subjectCode
                          ? `${selectedAssignment.subjectId.subjectCode} · `
                          : ''}
                        {selectedAssignment.subjectId.subjectName}
                      </Text>
                    </View>
                  ) : null}

                  {formatDueDate(selectedAssignment.dueDate) ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Due Date</Text>
                      <Text style={styles.detailValue}>
                        {formatDueDate(selectedAssignment.dueDate)}
                      </Text>
                    </View>
                  ) : null}

                  {selectedAssignment.status ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status</Text>
                      <Badge
                        label={selectedAssignment.status}
                        status={selectedAssignment.status.toLowerCase()}
                        size="small"
                      />
                    </View>
                  ) : null}

                  {selectedAssignment.priority ? (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Priority</Text>
                      <Text style={styles.detailValue}>{selectedAssignment.priority}</Text>
                    </View>
                  ) : null}

                  {selectedAssignment.description &&
                  selectedAssignment.description.trim().length > 0 ? (
                    <View style={[styles.detailRow, { marginBottom: 0 }]}>
                      <Text style={styles.detailLabel}>Description</Text>
                      <Text style={styles.detailValue}>
                        {selectedAssignment.description.trim()}
                      </Text>
                    </View>
                  ) : null}
                </AppCard>

                <Text style={styles.previewLabel}>Message Preview</Text>
                <View style={styles.messagePreviewBox}>
                  <Text style={styles.messagePreviewText}>
                    {buildShareMessage(selectedAssignment)}
                  </Text>
                </View>

                <AppButton
                  title="Share Assignment"
                  onPress={handleNativeShare}
                  loading={sharing}
                  disabled={sharing}
                  icon={<Ionicons name="share-social-outline" size={18} color={colors.white} />}
                  style={styles.shareButton}
                />

                <AppButton
                  title="Copy Details"
                  variant="secondary"
                  onPress={handleCopyDetails}
                  icon={<Ionicons name="copy-outline" size={18} color={colors.primaryDark} />}
                />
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
  container: {
    flex: 1,
    paddingHorizontal: spacing.base,
  },
  searchInput: {
    marginBottom: spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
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
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  subjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    flexShrink: 1,
  },
  subjectDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  subjectText: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
  },
  cardTitle: {
    ...typography.cardHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dueText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.xs + 2,
  },
  shareChipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderPale,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    gap: spacing.xs + 1,
  },
  shareChipText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.primaryDark,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  previewSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.modal,
    borderTopRightRadius: radius.modal,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    maxHeight: '88%',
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
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  sheetTitle: {
    ...typography.sectionHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  sheetScroll: {
    paddingBottom: spacing.md,
  },
  confirmationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF8F1',
    borderWidth: 1,
    borderColor: '#C5EBD7',
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.base,
  },
  confirmationText: {
    ...typography.caption,
    fontFamily: fontFamilies.semiBold,
    color: colors.success,
    marginLeft: spacing.sm,
    flex: 1,
  },
  detailsCard: {
    marginBottom: spacing.base,
  },
  detailRow: {
    marginBottom: spacing.md,
  },
  detailLabel: {
    ...typography.metadata,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  detailTitle: {
    ...typography.cardHeading,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  detailValue: {
    ...typography.regularBody,
    color: colors.textPrimary,
  },
  previewLabel: {
    ...typography.inputLabel,
    color: colors.textPrimary,
    marginBottom: spacing.xs + 2,
  },
  messagePreviewBox: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  messagePreviewText: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  shareButton: {
    marginBottom: spacing.md,
  },
});

export default ShareAssignmentsScreen;

