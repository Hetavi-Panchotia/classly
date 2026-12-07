import React, { useContext, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import { AuthStack } from './AuthStack';
import { MainDrawer } from './MainDrawer';
import { AuthContext } from '../context/AuthContext';

const Stack = createNativeStackNavigator();

export const RootNavigator = () => {
  const { isAuthenticated, biometricLocked, loading } = useContext(AuthContext);
  const [splashFinished, setSplashFinished] = useState(false);

  const showSplash = loading || !splashFinished || (isAuthenticated && biometricLocked);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {showSplash ? (
        <Stack.Screen name="Splash">
          {(props) => (
            <SplashScreen
              {...props}
              onFinish={() => setSplashFinished(true)}
            />
          )}
        </Stack.Screen>
      ) : isAuthenticated ? (
        <Stack.Screen name="Main" component={MainDrawer} />
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
