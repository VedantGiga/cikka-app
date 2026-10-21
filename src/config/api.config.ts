import { Platform } from 'react-native';
import Constants from 'expo-constants';

export const getBackendHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  return 'https://api.cikka.club/api';
};

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'https://api.cikka.club/api';


