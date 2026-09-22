import { Platform } from 'react-native';
import Constants from 'expo-constants';

const getBackendHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // Metro Reverse Proxy: Works seamlessly on Expo Cloud Tunnel, LAN Wi-Fi, and Emulators
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const isTunnel = hostUri.includes('.dev') || hostUri.includes('.direct');
    const protocol = isTunnel ? 'https' : 'http';
    return `${protocol}://${hostUri}/api`;
  }

  // Default LAN IP for physical devices connecting directly to the computer
  return 'http://192.168.31.141:4000/api';
};

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'http://localhost:4000/api';

