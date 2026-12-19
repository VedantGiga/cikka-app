import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AUTH_STORAGE_KEYS } from './sessionStorage';

// SecureStore keys allow only [A-Za-z0-9._-]. Token lives in Keychain / Android Keystore.
const SECURE_KEY = 'cikka_user_token_secure';
const useSecure = Platform.OS !== 'web';

export async function getAuthToken(): Promise<string | null> {
  if (useSecure) {
    try {
      const t = await SecureStore.getItemAsync(SECURE_KEY);
      if (t) return t;
    } catch {}
  }
  // One-time migration from the old plain AsyncStorage location.
  const legacy = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.TOKEN);
  if (legacy && useSecure) {
    try {
      await SecureStore.setItemAsync(SECURE_KEY, legacy);
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN);
    } catch {}
  }
  return legacy;
}

export async function saveAuthToken(token: string): Promise<void> {
  if (useSecure) {
    try {
      await SecureStore.setItemAsync(SECURE_KEY, token);
      await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN);
      return;
    } catch {}
  }
  await AsyncStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, token);
}

export async function clearAuthToken(): Promise<void> {
  if (useSecure) {
    try { await SecureStore.deleteItemAsync(SECURE_KEY); } catch {}
  }
  try { await AsyncStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN); } catch {}
}
