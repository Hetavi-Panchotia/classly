import React, { useRef } from 'react';
import {
  Text,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Pressable,
} from 'react-native';
import { colors, typography, radius, shadows, spacing } from '../../theme';

export const AppButton = ({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'outlined' | 'ghost' | 'danger'
  size = 'medium',     // 'small' | 'medium' | 'large'
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  style,
  textStyle,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 40,
      bounciness: 2,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 2,
    }).start();
  };

  const getContainerStyle = () => {
    switch (variant) {
      case 'secondary':
        return styles.secondaryContainer;
      case 'outlined':
        return styles.outlinedContainer;
      case 'ghost':
        return styles.ghostContainer;
      case 'danger':
        return styles.dangerContainer;
      case 'primary':
      default:
        return styles.primaryContainer;
    }
  };

  const getTextStyle = () => {
    switch (variant) {
      case 'secondary':
        return styles.secondaryText;
      case 'outlined':
        return styles.outlinedText;
      case 'ghost':
        return styles.ghostText;
      case 'danger':
        return styles.dangerText;
      case 'primary':
      default:
        return styles.primaryText;
    }
  };

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        style={[
          styles.baseContainer,
          getContainerStyle(),
          size === 'small' && styles.smallContainer,
          size === 'large' && styles.largeContainer,
          disabled && styles.disabledContainer,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger' ? colors.white : colors.primary}
          />
        ) : (
          <>
            {icon && iconPosition === 'left' ? <>{icon}</> : null}
            <Text
              style={[
                styles.baseText,
                getTextStyle(),
                disabled && styles.disabledText,
                icon && iconPosition === 'left' && styles.iconLeftText,
                icon && iconPosition === 'right' && styles.iconRightText,
                textStyle,
              ]}
            >
              {title}
            </Text>
            {icon && iconPosition === 'right' ? <>{icon}</> : null}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  baseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    minHeight: 50,
  },
  primaryContainer: {
    backgroundColor: colors.primary,
    ...shadows.button,
  },
  secondaryContainer: {
    backgroundColor: colors.lavenderPale,
  },
  outlinedContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.lavenderSoft,
  },
  ghostContainer: {
    backgroundColor: 'transparent',
  },
  dangerContainer: {
    backgroundColor: colors.error,
  },
  disabledContainer: {
    backgroundColor: colors.disabled,
    shadowOpacity: 0,
    elevation: 0,
  },
  smallContainer: {
    minHeight: 38,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm + 4,
  },
  largeContainer: {
    minHeight: 56,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing.xxl,
  },
  baseText: {
    ...typography.buttonLabel,
    textAlign: 'center',
  },
  primaryText: {
    color: colors.white,
  },
  secondaryText: {
    color: colors.primaryDark,
  },
  outlinedText: {
    color: colors.primary,
  },
  ghostText: {
    color: colors.primary,
  },
  dangerText: {
    color: colors.white,
  },
  disabledText: {
    color: colors.textSecondary,
  },
  iconLeftText: {
    marginLeft: spacing.sm,
  },
  iconRightText: {
    marginRight: spacing.sm,
  },
});

export default AppButton;
