import { Platform } from 'react-native';
import Constants from 'expo-constants';

const getBackendHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // Web environment
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      const hostname = window.location.hostname;
      return `http://${hostname}:4000/api`;
    }
    return 'http://localhost:4000/api';
  }

  // Metro Reverse Proxy: Works seamlessly on Expo Cloud Tunnel, LAN Wi-Fi, and Emulators
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const isTunnel = hostUri.includes('.dev') || hostUri.includes('.direct');
    if (isTunnel) {
      return 'http://10.21.45.144:4000/api';
    }
    const host = hostUri.split(':')[0];
    return `http://${host}:4000/api`;
  }

  // Current LAN IP for physical devices connecting directly to the computer
  return 'http://10.21.45.144:4000/api';
};

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'http://localhost:4000/api';


