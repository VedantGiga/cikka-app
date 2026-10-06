import { Platform } from 'react-native';
import Constants from 'expo-constants';

export const getBackendHost = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  // Web environment
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/api`;
    }
    return 'http://localhost:4000/api';
  }

  // Metro host from Expo Constants (Expo Cloud Tunnel, LAN Wi-Fi, or Emulators)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).experienceUrl;

  if (hostUri && typeof hostUri === 'string') {
    const cleanHost = hostUri.replace(/^(exp|exps|http|https):\/\//, '').replace(/\/.*$/, '');
    if (cleanHost) {
      const isTunnel =
        cleanHost.includes('.exp.direct') ||
        cleanHost.includes('.ngrok') ||
        cleanHost.includes('.dev') ||
        cleanHost.includes('.direct') ||
        cleanHost.includes('localtunnel') ||
        cleanHost.includes('trycloudflare.com');
      const protocol = isTunnel ? 'https' : 'http';
      return `${protocol}://${cleanHost}/api`;
    }
  }

  // Direct LAN Wi-Fi IP to Metro proxy port 8081 (or port 4000)
  return 'http://192.168.31.141:8081/api';
};

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'http://192.168.31.141:4000/api';


