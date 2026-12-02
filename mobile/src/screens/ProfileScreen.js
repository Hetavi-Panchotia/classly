import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme';
import Header from '../components/navigation/Header';

export const ProfileScreen = () => {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header title="Profile" subtitle="Account & preferences" />
      <View style={styles.container}>
        <Text style={styles.text}>Profile screen pending reconstruction.</Text>
      </View>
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
    padding: spacing.base,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    ...typography.regularBody,
    color: colors.textSecondary,
  },
});

export default ProfileScreen;

