import React from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useDashboard } from '../hooks/useDashboard';
import { AppCard } from '../components/cards/AppCard';
import { colors, spacing, typography } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { AppButton } from '../components/buttons/AppButton';

export const HomeScreen = () => {
  const { data, isLoading, isError } = useDashboard();
  const navigation = useNavigation();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Failed to load dashboard.</Text>
      </View>
    );
  }

  const { greeting, upcomingAssignments, attendancePercentage } = data;

  return (
    <View style={styles.container}>
      <Text style={typography.heroHeading}>{greeting}</Text>
      <AppCard style={styles.card} variant="elevated">
        <Text style={typography.sectionHeading}>Attendance</Text>
        <Text style={typography.largeBody}>Overall: {attendancePercentage}%</Text>
      </AppCard>
      <Text style={typography.sectionHeading}>Upcoming Assignments</Text>
      <FlatList
        data={upcomingAssignments}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <AppCard style={styles.card} variant="flat" padding="sm">
            <Text style={typography.regularBody}>{item.title}</Text>
            <Text style={typography.caption}>Due: {new Date(item.dueDate).toLocaleDateString()}</Text>
          </AppCard>
        )}
        ListEmptyComponent={() => (
          <Text style={typography.regularBody}>No upcoming assignments.</Text>
        )}
      />
      {/* Navigation button to Subjects tab */}
      <AppButton title="Go to Subjects" onPress={() => navigation.navigate('Subjects')} style={styles.navButton} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.base,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  card: {
    marginVertical: spacing.sm,
  },
  error: {
    color: colors.error,
    ...typography.regularBody,
  },
  navButton: {
    marginTop: spacing.md,
  },
});

export default HomeScreen;

