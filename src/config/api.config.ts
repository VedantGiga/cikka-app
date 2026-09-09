import { Platform } from 'react-native';

const getBackendHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  // For Android emulator vs physical device vs iOS simulator
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000/api';
  }
  return 'http://192.168.31.141:4000/api';
};

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'http://localhost:4000/api';

