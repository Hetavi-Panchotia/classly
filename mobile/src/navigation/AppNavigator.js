import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { RootNavigator } from './RootNavigator';
import { colors } from '../theme';

const ClasslyNavigationTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
    notification: colors.primary,
  },
};

export const AppNavigator = () => (
  <NavigationContainer theme={ClasslyNavigationTheme}>
    <RootNavigator />
  </NavigationContainer>
);

export default AppNavigator;
