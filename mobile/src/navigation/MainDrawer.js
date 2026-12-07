import React, { useContext } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { MainTabs } from './MainTabs';
import ShareAssignmentsScreen from '../screens/ShareAssignmentsScreen';
import FocusTimerScreen from '../screens/FocusTimerScreen';
import RewardsScreen from '../screens/RewardsScreen';
import { AuthContext } from '../context/AuthContext';
import { colors, spacing, typography, radius, fontFamilies } from '../theme';

const Drawer = createDrawerNavigator();

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const DrawerItemButton = ({ label, iconName, focused, onPress }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={({ pressed }) => [
      styles.drawerItem,
      focused && styles.drawerItemActive,
      pressed && !focused && styles.drawerItemPressed,
    ]}
  >
    <Ionicons
      name={iconName}
      size={20}
      color={focused ? colors.primary : colors.textSecondary}
      style={styles.drawerItemIcon}
    />
    <Text
      style={[
        styles.drawerItemLabel,
        focused && styles.drawerItemLabelActive,
      ]}
      numberOfLines={1}
    >
      {label}
    </Text>
  </Pressable>
);

const CustomDrawerContent = (props) => {
  const { state, navigation } = props;
  const { user } = useContext(AuthContext);
  const activeRouteName = state.routes[state.index]?.name;

  const navigateTo = (routeName) => {
    navigation.navigate(routeName);
    navigation.closeDrawer();
  };

  return (
    <SafeAreaView style={styles.drawerSafeArea} edges={['top', 'bottom']}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.drawerScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User & Brand Header */}
        <View style={styles.profileHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Ionicons name="school" size={16} color={colors.white} />
            </View>
            <Text style={styles.brandTitle}>Classly</Text>
          </View>

          <View style={styles.userCard}>
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarInitials}>{getInitials(user?.fullName)}</Text>
              </View>
            )}
            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.fullName || 'Student'}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user?.email || 'Academic Companion'}
              </Text>
            </View>
          </View>
        </View>

        {/* Primary Section */}
        <Text style={styles.sectionLabel}>Workspace</Text>
        <DrawerItemButton
          label="Dashboard & Tabs"
          iconName={activeRouteName === 'MainTabs' ? 'grid' : 'grid-outline'}
          focused={activeRouteName === 'MainTabs'}
          onPress={() => navigateTo('MainTabs')}
        />

        {/* Secondary Features Section */}
        <Text style={[styles.sectionLabel, styles.secondarySectionLabel]}>
          Tools & Features
        </Text>
        <DrawerItemButton
          label="Share Assignments"
          iconName={
            activeRouteName === 'ShareAssignments'
              ? 'share-social'
              : 'share-social-outline'
          }
          focused={activeRouteName === 'ShareAssignments'}
          onPress={() => navigateTo('ShareAssignments')}
        />
        <DrawerItemButton
          label="Focus Timer"
          iconName={activeRouteName === 'FocusTimer' ? 'timer' : 'timer-outline'}
          focused={activeRouteName === 'FocusTimer'}
          onPress={() => navigateTo('FocusTimer')}
        />
        <DrawerItemButton
          label="Points & Rewards"
          iconName={activeRouteName === 'Rewards' ? 'trophy' : 'trophy-outline'}
          focused={activeRouteName === 'Rewards'}
          onPress={() => navigateTo('Rewards')}
        />
      </DrawerContentScrollView>

      <View style={styles.drawerFooter}>
        <Text style={styles.footerText}>Classly · Your academic life, simplified.</Text>
      </View>
    </SafeAreaView>
  );
};

export const MainDrawer = () => (
  <Drawer.Navigator
    initialRouteName="MainTabs"
    backBehavior="history"
    drawerContent={(props) => <CustomDrawerContent {...props} />}
    screenOptions={{
      headerShown: false,
      drawerType: 'front',
      drawerStyle: styles.drawerContainer,
      overlayColor: colors.overlay,
      swipeEdgeWidth: 40,
    }}
  >
    <Drawer.Screen name="MainTabs" component={MainTabs} />
    <Drawer.Screen name="ShareAssignments" component={ShareAssignmentsScreen} />
    <Drawer.Screen name="FocusTimer" component={FocusTimerScreen} />
    <Drawer.Screen name="Rewards" component={RewardsScreen} />
  </Drawer.Navigator>
);

const styles = StyleSheet.create({
  drawerContainer: {
    width: 286,
    backgroundColor: colors.surface,
  },
  drawerSafeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  drawerScrollContent: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
  },
  profileHeader: {
    paddingBottom: spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.base,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  brandTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.lavenderTint,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  avatarImage: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    marginRight: spacing.md,
  },
  avatarFallback: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.lavenderPale,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarInitials: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.bold,
    color: colors.primaryDark,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.bold,
    color: colors.textPrimary,
  },
  userEmail: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 1,
  },
  sectionLabel: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  secondarySectionLabel: {
    marginTop: spacing.base,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.input,
    marginBottom: spacing.xs,
  },
  drawerItemActive: {
    backgroundColor: colors.lavenderPale,
  },
  drawerItemPressed: {
    backgroundColor: colors.lavenderTint,
  },
  drawerItemIcon: {
    marginRight: spacing.md,
  },
  drawerItemLabel: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.medium,
    color: colors.textSecondary,
    flex: 1,
  },
  drawerItemLabelActive: {
    fontFamily: fontFamilies.semiBold,
    color: colors.primary,
  },
  drawerFooter: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerText: {
    ...typography.metadata,
    color: colors.textMuted,
    textAlign: 'center',
  },
});

export default MainDrawer;
