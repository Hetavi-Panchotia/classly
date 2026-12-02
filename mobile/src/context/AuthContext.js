import React, { createContext, useState, useEffect, useCallback, useRef } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import api, { AUTH_TOKEN_KEY, setUnauthorizedHandler } from '../api/axios';

const BIOMETRIC_ENABLED_KEY = 'classly_biometric_enabled';

export const AuthContext = createContext({
  user: null,
  token: null,
  loading: true,
  isAuthenticated: false,
  biometricEnabled: false,
  biometricLocked: false,
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  refreshUser: async () => {},
  updateUser: () => {},
  unlockWithBiometrics: async () => false,
  setBiometricPreference: async () => false,
});

export const AuthProvider = ({ children, onSessionCleared }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLocked, setBiometricLocked] = useState(false);
  const signingOutRef = useRef(false);

  const clearSession = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    } catch {
      // Ignore secure store delete errors
    }
    setToken(null);
    setUser(null);
    setBiometricLocked(false);
    if (typeof onSessionCleared === 'function') {
      onSessionCleared();
    }
  }, [onSessionCleared]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!signingOutRef.current) {
        clearSession();
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const loadSession = useCallback(async () => {
    try {
      const [storedToken, storedBiometric] = await Promise.all([
        SecureStore.getItemAsync(AUTH_TOKEN_KEY),
        SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY),
      ]);

      const isBioEnabled = storedBiometric === 'true';
      setBiometricEnabled(isBioEnabled);

      if (storedToken) {
        setToken(storedToken);
        const res = await api.get('/api/users/profile');
        const loadedUser = res?.data?.data?.user || null;
        if (loadedUser) {
          setUser(loadedUser);
          if (isBioEnabled) {
            const hasHardware = await LocalAuthentication.hasHardwareAsync();
            const isEnrolled = await LocalAuthentication.isEnrolledAsync();
            if (hasHardware && isEnrolled) {
              setBiometricLocked(true);
            }
          }
        } else {
          await clearSession();
        }
      }
    } catch {
      await clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const signIn = async (email, password) => {
    const res = await api.post('/api/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    });
    const { token: receivedToken, user: loggedUser } = res.data.data;
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, receivedToken);
    setToken(receivedToken);
    setUser(loggedUser);
    setBiometricLocked(false);
    return loggedUser;
  };

  const signUp = async (fullName, email, password, confirmPassword) => {
    const res = await api.post('/api/auth/register', {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      ...(confirmPassword !== undefined ? { confirmPassword } : {}),
    });
    const { token: newToken, user: newUser } = res.data.data;
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setBiometricLocked(false);
    return newUser;
  };

  const signOut = async () => {
    signingOutRef.current = true;
    try {
      if (token) {
        await api.post('/api/auth/logout').catch(() => {});
      }
    } finally {
      await clearSession();
      signingOutRef.current = false;
    }
  };

  const refreshUser = useCallback(async () => {
    const res = await api.get('/api/users/profile');
    const updatedUser = res?.data?.data?.user || null;
    if (updatedUser) {
      setUser(updatedUser);
    }
    return updatedUser;
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser((prev) => (prev ? { ...prev, ...nextUser } : nextUser));
  }, []);

  const unlockWithBiometrics = useCallback(async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Classly',
        fallbackLabel: 'Use passcode',
        cancelLabel: 'Cancel',
      });
      if (result.success) {
        setBiometricLocked(false);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const setBiometricPreference = useCallback(async (enabled) => {
    if (enabled) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        throw new Error('Biometric authentication is not set up on this device.');
      }
      const verify = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Confirm biometrics to enable Classly unlock',
      });
      if (!verify.success) {
        return false;
      }
    }
    await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false');
    setBiometricEnabled(enabled);
    return true;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        biometricEnabled,
        biometricLocked,
        signIn,
        signUp,
        signOut,
        refreshUser,
        updateUser,
        unlockWithBiometrics,
        setBiometricPreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
