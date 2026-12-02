import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, Modal, Alert } from 'react-native';
import { AppButton } from '../components/buttons/AppButton';
import { AppInput } from '../components/inputs/AppInput';
import { AppCard } from '../components/cards/AppCard';
import { colors, spacing, typography } from '../theme';
import { useSubjects, useAddSubject, useUpdateSubject, useDeleteSubject } from '../hooks/useSubjects';

export const SubjectsScreen = () => {
  const { data: subjects, isLoading, isError, refetch } = useSubjects();
  const addMutation = useAddSubject();
  const updateMutation = useUpdateSubject();
  const deleteMutation = useDeleteSubject();

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setName(item.name);
    setModalVisible(true);
  };

  const handleSave = () => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, name });
    } else {
      addMutation.mutate({ name });
    }
    setModalVisible(false);
    // React‑Query will invalidate & refetch automatically via onSuccess
  };

  const handleDelete = (id) => {
    Alert.alert('Confirm', 'Delete this subject?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(id) },
    ]);
  };

  const renderItem = ({ item }) => (
    <AppCard style={styles.card}>
      <View style={styles.cardContent}>
        <Text style={typography.title}>{item.name}</Text>
        <View style={styles.actions}>
          <AppButton title="Edit" size="small" onPress={() => openEdit(item)} />
          <AppButton title="Delete" size="small" variant="danger" onPress={() => handleDelete(item.id)} />
        </View>
      </View>
    </AppCard>
  );

  return (
    <View style={styles.container}>
      <Text style={typography.heroHeading}>Subjects</Text>
      {isLoading && <Text>Loading…</Text>}
      {isError && <Text>Failed to load subjects.</Text>}
      <FlatList
        data={subjects}
        keyExtractor={item => `${item.id}`}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshing={isLoading}
        onRefresh={refetch}
      />
      <AppButton title="Add Subject" onPress={openAdd} style={styles.addButton} />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={typography.title}>{editingId ? 'Edit' : 'Add'} Subject</Text>
            <AppInput placeholder="Name" value={name} onChangeText={setName} />
            <View style={styles.modalButtons}>
              <AppButton title="Cancel" variant="outlined" onPress={() => setModalVisible(false)} />
              <AppButton title="Save" onPress={handleSave} disabled={!name.trim()} />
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
