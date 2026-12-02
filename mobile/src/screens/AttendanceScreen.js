import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, Modal, Alert } from 'react-native';
import { AppButton } from '../components/buttons/AppButton';
import { AppCard } from '../components/cards/AppCard';
import { colors, spacing, typography } from '../theme';
import { useAttendance, useMarkAttendance } from '../hooks/useAttendance';

export const AttendanceScreen = () => {
  const { data: records, isLoading, isError, refetch } = useAttendance();
  const markMutation = useMarkAttendance();
  const [modalVisible, setModalVisible] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleMark = async () => {
    try {
      await markMutation.mutateAsync();
      setStatusMessage('Attendance marked successfully');
      refetch();
    } catch (e) {
      Alert.alert('Error', e.message ?? 'Failed to mark attendance');
    }
  };

  const renderItem = ({ item }) => (
    <AppCard style={styles.card}>
      <View style={styles.cardContent}>
        <Text style={typography.title}>Date: {new Date(item.timestamp).toLocaleString()}</Text>
        <Text style={typography.body}>Location: {item.latitude?.toFixed(4)}, {item.longitude?.toFixed(4)}</Text>
        <Text style={typography.body}>Status: {item.status ?? 'present'}</Text>
      </View>
    </AppCard>
  );

  return (
    <View style={styles.container}>
      <Text style={typography.heroHeading}>Attendance</Text>
      {isLoading && <Text>Loading…</Text>}
      {isError && <Text>Failed to load attendance records.</Text>}
      {statusMessage && <Text style={styles.success}>{statusMessage}</Text>}
      <FlatList
        data={records}
        keyExtractor={item => `${item.id}`}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshing={isLoading}
        onRefresh={refetch}
      />
      <AppButton title="Mark Attendance" onPress={handleMark} style={styles.markButton} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.base,
  },
  list: {
    paddingVertical: spacing.sm,
  },
  card: {
    marginBottom: spacing.sm,
  },
  cardContent: {
    padding: spacing.sm,
  },
  markButton: {
    marginTop: spacing.md,
  },
  success: {
    color: colors.success ?? colors.primary,
    marginVertical: spacing.xs,
    textAlign: 'center',
  },
});

