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
  const isTunnel = hostUri.includes('.dev') || hostUri.includes('.direct') || hostUri.includes('exp.direct');
  if (isTunnel) {
    // Expo tunnel only proxies Metro bundler port 8081, not backend port 4000
    return null;
  }
  const host = hostUri.split(':')[0];
  return `http://${host}:4000/api`;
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

  // 3. For Web, prioritize same-origin proxy (Metro) or local port 4000
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.origin) {
      candidates.push(`${window.location.origin}/api`);
    }
    candidates.push('http://localhost:4000/api');
  }

  // 4. Direct Wi-Fi LAN IP to port 4000
  candidates.push('http://10.21.45.144:4000/api');
  candidates.push('http://127.0.0.1:4000/api');

  // 4. Metro Reverse Proxy (LAN Wi-Fi or Emulators)
  const metroUrl = getMetroApiUrl();
  if (metroUrl) {
    candidates.push(metroUrl);
  }

  // 5. Dynamically detected IP from Expo host
  const hostUri = Constants.expoConfig?.hostUri;
  const experienceUrl = (Constants as any).experienceUrl;
  const debuggerHost =
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  const detectedIp = extractIp(hostUri) || extractIp(experienceUrl) || extractIp(debuggerHost);
  if (detectedIp && detectedIp !== '127.0.0.1') {
    candidates.push(`http://${detectedIp}:4000/api`);
  }

  // 6. Localhost and emulator fallbacks
  if (Platform.OS === 'android') {
    candidates.push('http://10.0.2.2:4000/api');
  }
  candidates.push('http://localhost:4000/api');

  return Array.from(new Set(candidates));
};

export const apiRequest = async (path: string, options: RequestInit = {}) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
    'ngrok-skip-browser-warning': 'true',
    ...(userToken ? { Authorization: `Bearer ${userToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const candidates = getCandidateBaseUrls();
  let lastError: any = null;

  for (const baseUrl of candidates) {
    try {
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      const url = `${baseUrl}${cleanPath}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        try {
          controller.abort(new Error('Request timed out.'));
        } catch (_) {
          controller.abort();
        }
      }, 5000);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // If 502 / 503 / 504 / 404 proxy error, try next candidate baseUrl
        if ([502, 503, 504, 404].includes(response.status)) {
          console.warn(`[API Client] Endpoint ${url} returned ${response.status}. Trying next candidate...`);
          continue;
        }
        const errorData = await response.json().catch(() => ({}));
        const errMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
        console.warn(`[API Client] Response error from ${baseUrl}:`, errMessage);
        throw new Error(errMessage);
      }

      const data = await response.json();
      activeBaseUrl = baseUrl;
      return data;
    } catch (err: any) {
      lastError = err;
      if (
        err.message &&
        !err.message.includes('Network request failed') &&
        !err.message.includes('aborted') &&
        !err.message.includes('Failed to fetch') &&
        !err.message.includes('502') &&
        !err.message.includes('503') &&
        !err.message.includes('504') &&
        err.name !== 'AbortError'
      ) {
        throw err;
      }
      console.warn(`[API Client] Network failure with ${baseUrl}${path}: ${err.message}. Trying next candidate...`);
    }
  }

  // If all failed, provide a clear, helpful error message
  if (
    lastError?.name === 'AbortError' ||
    lastError?.message?.includes('aborted') ||
    lastError?.message?.includes('Failed to fetch') ||
    lastError?.message?.includes('Network request failed')
  ) {
    throw new Error('Backend server is not running on port 4000. Please run "npm run dev" inside cikka-backend.');
  }

  throw (
    lastError ||
    new Error('Unable to reach backend at port 4000. Please ensure "npm run dev" is running in cikka-backend.')
  );
};
