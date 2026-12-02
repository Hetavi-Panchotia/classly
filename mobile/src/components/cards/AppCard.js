import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Animated,
} from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';

export const AppCard = ({
  children,
  onPress,
  style,
  contentStyle,
  variant = 'elevated', // 'elevated' | 'flat' | 'outlined'
  padding = 'base',      // 'none' | 'sm' | 'base' | 'lg'
  ...rest
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!onPress) return;
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
      speed: 40,
      bounciness: 2,
    }).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 2,
    }).start();
  };

  const getPaddingStyle = () => {
    switch (padding) {
      case 'none':
        return styles.paddingNone;
      case 'sm':
        return styles.paddingSm;
      case 'lg':
        return styles.paddingLg;
      case 'base':
      default:
        return styles.paddingBase;
    }
  };

  const getVariantStyle = () => {
    switch (variant) {
      case 'flat':
        return styles.flatCard;
      case 'outlined':
        return styles.outlinedCard;
      case 'elevated':
      default:
        return styles.elevatedCard;
    }
  };

  if (onPress) {
    return (
      <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[
            styles.baseCard,
            getVariantStyle(),
            getPaddingStyle(),
            contentStyle,
          ]}
          {...rest}
        >
          {children}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <View
      style={[
        styles.baseCard,
        getVariantStyle(),
        getPaddingStyle(),
        style,
        contentStyle,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  baseCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  elevatedCard: {
    ...shadows.card,
  },
  flatCard: {
    backgroundColor: colors.lavenderTint,
    borderColor: colors.border,
  },
  outlinedCard: {
    backgroundColor: colors.surface,
    borderColor: colors.lavenderSoft,
    borderWidth: 1.5,
  },
  paddingNone: {
    padding: 0,
  },
  paddingSm: {
    padding: spacing.md,
  },
  paddingBase: {
    padding: spacing.base,
  },
  paddingLg: {
    padding: spacing.xl,
  },
});

export default AppCard;

