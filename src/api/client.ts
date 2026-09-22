import Constants from 'expo-constants';
import { Platform } from 'react-native';

let activeBaseUrl: string | null = null;
let userToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  userToken = token;
};

const extractIp = (str?: string | null): string | null => {
  if (!str) return null;
  const match = str.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
  return match ? match[1] : null;
};

const getMetroApiUrl = (): string | null => {
  const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
  if (!hostUri) return null;
  const isTunnel = hostUri.includes('.dev') || hostUri.includes('.direct');
  const protocol = isTunnel ? 'https' : 'http';
  return `${protocol}://${hostUri}/api`;
};

export const getCandidateBaseUrls = (): string[] => {
  const candidates: string[] = [];

  // 1. Explicit environment variable if provided
  if (process.env.EXPO_PUBLIC_API_URL) {
    candidates.push(process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, ''));
  }

  // 2. Previously working URL from current session
  if (activeBaseUrl) {
    candidates.push(activeBaseUrl);
  }

  // 3. Metro Reverse Proxy (Tunnel, LAN Wi-Fi, or Emulators) - forward directly to backend 4000
  const metroUrl = getMetroApiUrl();
  if (metroUrl) {
    candidates.push(metroUrl);
  }

  // 4. Direct Wi-Fi LAN IP to port 4000
  candidates.push('http://192.168.31.141:4000/api');

  // 4. Dynamically detected IP from Expo host (if running in non-tunnel LAN mode)
  const hostUri = Constants.expoConfig?.hostUri;
  const experienceUrl = (Constants as any).experienceUrl;
  const debuggerHost =
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  const detectedIp = extractIp(hostUri) || extractIp(experienceUrl) || extractIp(debuggerHost);
  if (detectedIp && detectedIp !== '127.0.0.1') {
    candidates.push(`http://${detectedIp}:4000/api`);
  }

  // 5. Localhost and emulator fallbacks
  if (Platform.OS === 'android') {
    candidates.push('http://10.0.2.2:4000/api');
  }
  candidates.push('http://localhost:4000/api');

  return Array.from(new Set(candidates));
};

export const apiRequest = async (path: string, options: RequestInit = {}) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(userToken ? { Authorization: `Bearer ${userToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const candidates = getCandidateBaseUrls();
  let lastError: any = null;

  for (const baseUrl of candidates) {
    try {
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      const url = `${baseUrl}${cleanPath}`;
      console.log(`[API Client] Attempting request to: ${url}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
        console.warn(`[API Client] Response error from ${baseUrl}:`, errMessage);
        throw new Error(errMessage);
      }

      const data = await response.json();
      console.log(`[API Client] SUCCESS from ${baseUrl}:`, data);

      // Successfully connected to real backend! Cache this URL for subsequent requests
      activeBaseUrl = baseUrl;
      return data;
    } catch (err: any) {
      lastError = err;
      // If it's a valid HTTP response with an error message from our backend, do not retry other candidate URLs
      if (
        err.message &&
        !err.message.includes('Network request failed') &&
        !err.message.includes('aborted') &&
        !err.message.includes('Failed to fetch') &&
        err.name !== 'AbortError'
      ) {
        throw err;
      }
      console.warn(`[API Client] Network failure with ${baseUrl}${path}: ${err.message}. Trying next candidate...`);
    }
  }

  // All network attempts failed - report real error with connection guidance
  throw new Error(
    `Unable to reach Cikka backend at port 4000.\n\n` +
    `Tested endpoints:\n${candidates.map(c => `• ${c}`).join('\n')}\n\n` +
    `Please ensure your phone is connected to the same Wi-Fi network as your PC (192.168.31.141) or configure EXPO_PUBLIC_API_URL.`
  );
};
