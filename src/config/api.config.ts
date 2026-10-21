import { Platform } from 'react-native';
import Constants from 'expo-constants';

export const getBackendHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  if (__DEV__) {
    if (Platform.OS === 'web') {
      return 'http://localhost:4000/api';
    }
    return 'http://172.20.10.4:4000/api';
  }

  return 'https://api.cikka.club/api';
};

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'http://localhost:4000/api';


