import React, { useContext, useEffect } from 'react';
import { View, Image, ActivityIndicator, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, spacing } from '../theme';
import { AuthContext } from '../context/AuthContext';

export const SplashScreen = () => {
  const { loading, user } = useContext(AuthContext);
  const navigation = useNavigation();

  // Redirect once auth check finishes
  useEffect(() => {
    if (!loading) {
      navigation.replace(user ? 'Main' : 'Auth');
    }
  }, [loading, user, navigation]);

  return (
    <View style={styles.container}>
      <Image source={require('../../assets/images/splash-icon.png')} style={styles.logo} resizeMode="contain" />
      {loading && <ActivityIndicator size="large" color={colors.primary} style={styles.spinner} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  logo: {
    width: 180,
    height: 180,
  },
  spinner: {
    marginTop: spacing.md,
  },
});

export default SplashScreen;
