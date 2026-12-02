import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, fontFamilies, radius, spacing } from '../../theme';

export const Badge = ({
  label,
  status = 'default', // 'pending' | 'completed' | 'overdue' | 'present' | 'absent' | 'high' | 'medium' | 'low' | 'default'
  size = 'medium',    // 'small' | 'medium'
  style,
  textStyle,
}) => {
  const getBadgeColors = () => {
    switch (status.toLowerCase()) {
      case 'completed':
      case 'present':
        return {
          bg: '#EAF8F1',
          text: colors.success,
          dot: colors.success,
        };
      case 'pending':
      case 'upcoming':
      case 'medium':
        return {
          bg: '#FFF8EC',
          text: colors.warning,
          dot: colors.warning,
        };
      case 'overdue':
      case 'absent':
      case 'high':
        return {
          bg: '#FDF1F2',
          text: colors.error,
          dot: colors.error,
        };
      case 'low':
      case 'info':
        return {
          bg: '#EEF5FD',
          text: colors.info,
          dot: colors.info,
        };
      case 'primary':
      case 'active':
        return {
          bg: colors.lavenderPale,
          text: colors.primaryDark,
          dot: colors.primary,
        };
      case 'default':
      default:
        return {
          bg: colors.lavenderTint,
          text: colors.textSecondary,
          dot: colors.textMuted,
        };
    }
  };

  const badgeColors = getBadgeColors();

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: badgeColors.bg },
        size === 'small' && styles.badgeSmall,
        style,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: badgeColors.dot }]} />
      <Text
        style={[
          styles.text,
          { color: badgeColors.text },
          size === 'small' && styles.textSmall,
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeSmall: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs + 1,
  },
  text: {
    ...typography.caption,
    fontFamily: fontFamilies.bold,
  },
  textSmall: {
    ...typography.metadata,
    fontFamily: fontFamilies.bold,
  },
});

export default Badge;

