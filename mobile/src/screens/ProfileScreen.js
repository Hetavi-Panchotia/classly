import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  Modal,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import { useQueryClient } from '@tanstack/react-query';

import api, { getApiErrorMessage } from '../api/axios';
import { AuthContext } from '../context/AuthContext';
import { Header } from '../components/navigation/Header';
import { AppCard } from '../components/cards/AppCard';
import { AppButton } from '../components/buttons/AppButton';
import { AppInput } from '../components/inputs/AppInput';
import { Badge } from '../components/common/Badge';
import { colors, spacing, typography, radius, shadows, fontFamilies } from '../theme';

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatJoinDate = (value) => {
  if (!value) return 'Member';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Member';
  return `Joined ${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
};

export const ProfileScreen = () => {
  const queryClient = useQueryClient();
  const {
    user,
    signOut,
    refreshUser,
    updateUser,
    biometricEnabled,
    setBiometricPreference,
  } = useContext(AuthContext);

  const [refreshing, setRefreshing] = useState(false);
  const [updatingPhoto, setUpdatingPhoto] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [fullNameInput, setFullNameInput] = useState(user?.fullName || '');
  const [nameError, setNameError] = useState('');
  const [saveApiError, setSaveApiError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const [biometricSupported, setBiometricSupported] = useState(true);
  const [biometricEnrolled, setBiometricEnrolled] = useState(true);
  const [biometricLabel, setBiometricLabel] = useState('Biometric Unlock');
  const [togglingBiometric, setTogglingBiometric] = useState(false);

  useEffect(() => {
    let mounted = true;
    const checkBiometrics = async () => {
      try {
        const [hasHardware, isEnrolled, types] = await Promise.all([
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
          LocalAuthentication.supportedAuthenticationTypesAsync(),
        ]);

        if (!mounted) return;
        setBiometricSupported(hasHardware);
        setBiometricEnrolled(isEnrolled);

        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricLabel(Platform.OS === 'ios' ? 'Face ID Unlock' : 'Face Unlock');
        } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometricLabel(Platform.OS === 'ios' ? 'Touch ID Unlock' : 'Fingerprint Unlock');
        } else {
          setBiometricLabel('Biometric Unlock');
        }
      } catch {
        if (mounted) {
          setBiometricSupported(false);
          setBiometricEnrolled(false);
        }
      }
    };

    checkBiometrics();
    return () => {
      mounted = false;
    };
  }, []);

  const showFeedback = (msg) => {
    setFeedbackBanner(msg);
    setTimeout(() => {
      setFeedbackBanner((current) => (current === msg ? '' : current));
    }, 3200);
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await refreshUser();
    } catch (err) {
      Alert.alert('Refresh Failed', getApiErrorMessage(err, 'Could not refresh profile.'));
    } finally {
      setRefreshing(false);
    }
  };

  const persistProfileChanges = async (payload, successMsg) => {
    const res = await api.put('/api/users/profile', payload);
    const updated = res?.data?.data?.user;
    if (updated) {
      updateUser(updated);
    }
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    if (successMsg) showFeedback(successMsg);
  };

  const applyPickedAsset = async (result) => {
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }
    const asset = result.assets[0];
    const imageValue = asset.base64
      ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
      : asset.uri;

    try {
      setUpdatingPhoto(true);
      await persistProfileChanges({ profileImage: imageValue }, 'Profile photo updated');
    } catch (err) {
      Alert.alert('Upload Failed', getApiErrorMessage(err, 'Could not update profile photo.'));
    } finally {
      setUpdatingPhoto(false);
    }
  };

  const handlePickFromLibrary = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow photo library access in settings to choose a profile picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });
      await applyPickedAsset(result);
    } catch (err) {
      Alert.alert('Photo Picker Error', err?.message || 'Unable to open photo library.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Camera Permission Required',
          'Please allow camera access in settings to take a profile photo.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });
      await applyPickedAsset(result);
    } catch (err) {
      Alert.alert('Camera Error', err?.message || 'Unable to launch camera.');
    }
  };

  const handleRemovePhoto = async () => {
    try {
      setUpdatingPhoto(true);
      await persistProfileChanges({ profileImage: '' }, 'Profile photo removed');
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not remove profile photo.'));
    } finally {
      setUpdatingPhoto(false);
    }
  };

  const openPhotoOptions = () => {
    const options = [
      { text: 'Take Photo', onPress: handleTakePhoto },
      { text: 'Choose from Library', onPress: handlePickFromLibrary },
    ];
    if (user?.profileImage) {
      options.push({
        text: 'Remove Photo',
        style: 'destructive',
        onPress: handleRemovePhoto,
      });
    }
    options.push({ text: 'Cancel', style: 'cancel' });

    Alert.alert('Profile Photo', 'Update how your avatar appears across Classly.', options);
  };

  const openEditModal = () => {
    setFullNameInput(user?.fullName || '');
    setNameError('');
    setSaveApiError('');
    setEditVisible(true);
  };

  const handleSaveName = async () => {
    setSaveApiError('');
    const trimmed = fullNameInput.trim();
    if (!trimmed) {
      setNameError('Full name is required.');
      return;
    }
    if (trimmed.length < 2) {
      setNameError('Full name must be at least 2 characters.');
      return;
    }
    if (trimmed.length > 80) {
      setNameError('Full name cannot exceed 80 characters.');
      return;
    }

    try {
      setSavingProfile(true);
      await persistProfileChanges({ fullName: trimmed }, 'Profile updated');
      setEditVisible(false);
    } catch (err) {
      setSaveApiError(getApiErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleBiometric = async (nextValue) => {
    try {
      setTogglingBiometric(true);
      const changed = await setBiometricPreference(nextValue);
      if (changed) {
        showFeedback(
          nextValue ? `${biometricLabel} enabled` : `${biometricLabel} disabled`
        );
      }
    } catch (err) {
      Alert.alert(
        'Biometrics Unavailable',
        err?.message || 'Unable to configure biometric unlock on this device.'
      );
    } finally {
      setTogglingBiometric(false);
    }
  };

  const handleConfirmLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to sign out of Classly?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try {
            setSigningOut(true);
            await signOut();
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header
        title="Profile"
        subtitle="Account & security"
        rightAction={
          <AppButton
            title="Edit"
            size="small"
            variant="secondary"
            onPress={openEditModal}
            icon={<Ionicons name="create-outline" size={15} color={colors.primaryDark} />}
          />
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {feedbackBanner ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={styles.successBannerText}>{feedbackBanner}</Text>
          </View>
        ) : null}

        {/* Identity Hero Card */}
        <AppCard padding="lg" style={styles.heroCard}>
          <View style={styles.avatarContainer}>
            <Pressable onPress={openPhotoOptions} disabled={updatingPhoto}>
              {user?.profileImage ? (
                <Image source={{ uri: user.profileImage }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitials}>{getInitials(user?.fullName)}</Text>
                </View>
              )}
              <View style={styles.cameraFab}>
                <Ionicons
                  name={updatingPhoto ? 'hourglass-outline' : 'camera'}
                  size={16}
                  color={colors.white}
                />
              </View>
            </Pressable>
          </View>

          <Text style={styles.fullName}>{user?.fullName || 'Student'}</Text>
          <Text style={styles.emailText}>{user?.email || 'No email available'}</Text>
          <Badge
            label={formatJoinDate(user?.createdAt)}
            status="primary"
            style={styles.memberBadge}
          />

          <View style={styles.photoActionRow}>
            <AppButton
              title="Photo Library"
              variant="secondary"
              size="small"
              onPress={handlePickFromLibrary}
              disabled={updatingPhoto}
              icon={<Ionicons name="images-outline" size={15} color={colors.primaryDark} />}
              style={styles.photoBtn}
            />
            <AppButton
              title="Take Photo"
              variant="outlined"
              size="small"
              onPress={handleTakePhoto}
              disabled={updatingPhoto}
              icon={<Ionicons name="camera-outline" size={15} color={colors.primary} />}
              style={styles.photoBtn}
            />
          </View>
        </AppCard>

        {/* Account Information */}
        <Text style={styles.sectionTitle}>Account Details</Text>
        <AppCard padding="base" style={styles.sectionCard}>
          <Pressable onPress={openEditModal} style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <View style={styles.infoIcon}>
                <Ionicons name="person-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.infoCopy}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoValue}>{user?.fullName || 'Not set'}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.rowDivider} />

          <View style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <View style={styles.infoIcon}>
                <Ionicons name="mail-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.infoCopy}>
                <Text style={styles.infoLabel}>Registered Email</Text>
                <Text style={styles.infoValue}>{user?.email || 'Not set'}</Text>
              </View>
            </View>
            <Badge label="Verified" status="present" size="small" />
          </View>
        </AppCard>

        {/* Security & Preferences */}
        <Text style={styles.sectionTitle}>Security</Text>
        <AppCard padding="base" style={styles.sectionCard}>
          <View style={styles.securityRow}>
            <View style={styles.infoLeft}>
              <View style={styles.infoIcon}>
                <Ionicons name="finger-print-outline" size={19} color={colors.primary} />
              </View>
              <View style={styles.infoCopy}>
                <Text style={styles.infoValue}>{biometricLabel}</Text>
                <Text style={styles.securitySubtitle}>
                  {!biometricSupported
                    ? 'Biometric hardware not detected on this device'
                    : !biometricEnrolled
                      ? 'Set up Face ID or Fingerprint in device settings first'
                      : 'Require biometric verification when opening Classly'}
                </Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleToggleBiometric}
              disabled={!biometricSupported || !biometricEnrolled || togglingBiometric}
              trackColor={{ false: colors.disabled, true: colors.lavenderSoft }}
              thumbColor={biometricEnabled ? colors.primary : colors.surface}
            />
          </View>
        </AppCard>

        {/* Sign Out */}
        <AppButton
          title="Sign Out"
          variant="danger"
          onPress={handleConfirmLogout}
          loading={signingOut}
          icon={<Ionicons name="log-out-outline" size={18} color={colors.white} />}
          style={styles.logoutButton}
        />

        <Text style={styles.versionNote}>Classly · Lavender Luxe · v1.0.0</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editVisible}
        transparent
        animationType="slide"
        onRequestClose={() => !savingProfile && setEditVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.editSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <Pressable
                onPress={() => !savingProfile && setEditVisible(false)}
                hitSlop={10}
              >
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            {saveApiError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={17} color={colors.error} />
                <Text style={styles.errorBannerText}>{saveApiError}</Text>
              </View>
            ) : null}

            <AppInput
              label="Full Name"
              value={fullNameInput}
              onChangeText={(text) => {
                setFullNameInput(text);
                if (nameError) setNameError('');
              }}
              placeholder="Enter your full name"
              autoCapitalize="words"
              error={nameError}
              leftIcon={<Ionicons name="person-outline" size={18} color={colors.textSecondary} />}
            />

            <AppInput
              label="Email Address"
              value={user?.email || ''}
              editable={false}
              leftIcon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
            />

            <View style={styles.modalButtons}>
              <AppButton
                title="Cancel"
                variant="outlined"
                onPress={() => setEditVisible(false)}
                disabled={savingProfile}
                style={styles.modalBtnHalf}
              />
              <AppButton
                title="Save Changes"
                onPress={handleSaveName}
                loading={savingProfile}
                disabled={savingProfile}
                style={styles.modalBtnHalf}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  heroCard: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarContainer: {
    marginBottom: spacing.md,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: colors.lavenderPale,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.lavenderPale,
    borderWidth: 3,
    borderColor: colors.lavenderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    ...typography.heroHeading,
    color: colors.primaryDark,
  },
  cameraFab: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    borderWidth: 2.5,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.button,
  },
  fullName: {
    ...typography.sectionHeading,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emailText: {
    ...typography.regularBody,
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  memberBadge: {
    alignSelf: 'center',
    marginTop: spacing.sm + 2,
  },
  photoActionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.base,
    width: '100%',
  },
  photoBtn: {
    flex: 1,
  },
  sectionTitle: {
    ...typography.cardHeading,
    color: colors.textPrimary,
    marginBottom: spacing.sm + 2,
  },
  sectionCard: {
    marginBottom: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.input,
    backgroundColor: colors.lavenderTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  infoCopy: {
    flex: 1,
  },
  infoLabel: {
    ...typography.metadata,
    color: colors.textSecondary,
    marginBottom: 1,
  },
  infoValue: {
    ...typography.mediumBody,
    fontFamily: fontFamilies.semiBold,
    color: colors.textPrimary,
  },
  securitySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  logoutButton: {
    marginTop: spacing.xs,
    marginBottom: spacing.base,
  },
  versionNote: {
    ...typography.metadata,
    color: colors.textMuted,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  editSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.modal,
    borderTopRightRadius: radius.modal,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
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
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  modalTitle: {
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
  modalButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalBtnHalf: {
    flex: 1,
  },
});

export default ProfileScreen;
