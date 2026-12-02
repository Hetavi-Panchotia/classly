import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { AppButton } from '../components/buttons/AppButton';
import { AppInput } from '../components/inputs/AppInput';
import { AppCard } from '../components/cards/AppCard';
import { colors, spacing, typography } from '../theme';
import { useAssignments, useAddAssignment, useUpdateAssignment, useDeleteAssignment } from '../hooks/useAssignments';

export const AssignmentsScreen = () => {
  const { data: assignments, isLoading, isError, refetch } = useAssignments();
  const addMutation = useAddAssignment();
  const updateMutation = useUpdateAssignment();
  const deleteMutation = useDeleteAssignment();

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);

  const openAdd = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setModalVisible(true);
  };

  const handleSave = () => {
    const payload = { title, description };
    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      addMutation.mutate(payload);
    }
    setModalVisible(false);
    // let react‑query refetch via invalidation
  };

  const handleDelete = (id) => {
    deleteMutation.mutate(id);
  };

  const renderItem = ({ item }) => (
    <AppCard style={styles.card}>
      <View style={styles.cardContent}>
        <Text style={typography.title}>{item.title}</Text>
        <Text style={typography.body}>{item.description}</Text>
        <View style={styles.actions}>
          <AppButton title="Edit" size="small" onPress={() => openEdit(item)} />
          <AppButton title="Delete" size="small" variant="danger" onPress={() => handleDelete(item.id)} />
        </View>
      </View>
    </AppCard>
  );

  return (
    <View style={styles.container}>
      <Text style={typography.heroHeading}>Assignments</Text>
      {isLoading && <Text>Loading…</Text>}
      {isError && <Text>Failed to load assignments.</Text>}
      <FlatList
        data={assignments}
        keyExtractor={(item) => `${item.id}`}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshing={isLoading}
        onRefresh={refetch}
      />
      <AppButton title="Add Assignment" onPress={openAdd} style={styles.addButton} />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={typography.title}>{editingId ? 'Edit' : 'Add'} Assignment</Text>
            <AppInput placeholder="Title" value={title} onChangeText={setTitle} />
            <AppInput placeholder="Description" value={description} onChangeText={setDescription} multiline />
            <View style={styles.modalButtons}>
              <AppButton title="Cancel" variant="outlined" onPress={() => setModalVisible(false)} />
              <AppButton title="Save" onPress={handleSave} disabled={!title.trim()} />
            </View>
          </View>
        </View>
      </Modal>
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
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  addButton: {
    marginTop: spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: colors.surface,
    borderRadius: spacing.sm,
    padding: spacing.md,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
});

