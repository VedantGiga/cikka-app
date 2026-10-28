import Constants from 'expo-constants';
import { Platform } from 'react-native';

let activeBaseUrl: string | null = null;
let userToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  userToken = token;
};

/**
 * Extracts host IP/name from a hostUri string (e.g. "192.168.1.5:8081" -> "192.168.1.5")
 */
const extractHost = (str?: string | null): string | null => {
  if (!str) return null;
  const clean = str.replace(/^(exp|exps|http|https):\/\//, '').replace(/\/.*$/, '');
  const host = clean.split(':')[0];
  return host || null;
};

/**
 * Computes the default dynamic base URL depending on runtime environment:
 * - Development (__DEV__): localhost:4000/api (or dynamic Metro host IP for physical devices)
 * - Production (built): https://api.cikka.club/api
 */
export const getDefaultBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  if (__DEV__) {
    // 1. Web browser
    if (Platform.OS === 'web') {
      return 'http://localhost:4000/api';
    }

    // 2. Physical device or simulator connected to Metro bundler
    const hostUri =
      Constants.expoConfig?.hostUri ||
      Constants.linkingUri ||
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any).manifest?.debuggerHost ||
      (Constants as any).experienceUrl;

    const host = extractHost(hostUri);
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:4000/api`;
    }

    // 3. Android Emulator loopback
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:4000/api';
    }

    // 4. Default localhost (iOS simulator, desktop)
    return 'http://localhost:4000/api';
  }

  // Production / Build mode
  return 'https://api.cikka.club/api';
};

export const getActiveBaseUrl = (): string => activeBaseUrl || getDefaultBaseUrl();

export const getCandidateBaseUrls = (): string[] => {
  const isDev = __DEV__;
  const candidates: string[] = [];

  if (isDev) {
    // ── DEVELOPMENT MODE ──
    // In dev, dynamically prioritize localhost:4000 and the Metro host machine IP

    // 1. Explicit local override if provided
    if (process.env.EXPO_PUBLIC_API_URL) {
      candidates.push(process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, ''));
    }

    // 2. Active working URL from this session
    if (activeBaseUrl) {
      candidates.push(activeBaseUrl);
    }

    // 3. Metro host from Expo Constants (enables physical devices on Wi-Fi / USB to reach dev computer)
    const hostUri =
      Constants.expoConfig?.hostUri ||
      Constants.linkingUri ||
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

        const hostWithoutPort = cleanHost.split(':')[0];
        if (!isTunnel && hostWithoutPort && hostWithoutPort !== 'localhost' && hostWithoutPort !== '127.0.0.1') {
          candidates.push(`http://${hostWithoutPort}:4000/api`);
        }
        if (isTunnel) {
          candidates.push(`https://${cleanHost}/api`);
        }
      }
    }

    // 4. Web browser
    if (Platform.OS === 'web') {
      candidates.push('http://localhost:4000/api');
      candidates.push('http://127.0.0.1:4000/api');
      if (typeof window !== 'undefined' && window.location?.hostname) {
        candidates.push(`http://${window.location.hostname}:4000/api`);
      }
    }

    // 5. Local LAN IP (enables physical devices on Wi-Fi to reach host PC backend directly)
    candidates.push('http://192.168.31.141:4000/api');

    // 6. Android Emulator loopback
    if (Platform.OS === 'android') {
      candidates.push('http://10.0.2.2:4000/api');
    }

    // 7. Localhost (iOS Simulator, Android adb reverse, or Web)
    candidates.push('http://localhost:4000/api');
    candidates.push('http://127.0.0.1:4000/api');

    // 7. Cloud fallback in development if local backend is unreachable
    candidates.push('https://api.cikka.club/api');
  } else {
    // ── PRODUCTION / BUILD MODE ──
    // When the app is built, always use api.cikka.club (or EXPO_PUBLIC_API_URL if configured)
    if (process.env.EXPO_PUBLIC_API_URL) {
      candidates.push(process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, ''));
    }
    candidates.push('https://api.cikka.club/api');

    if (activeBaseUrl) {
      candidates.push(activeBaseUrl);
    }
  }

  return Array.from(new Set(candidates));
};

export const apiRequest = async <T = any>(path: string, options: RequestInit = {}): Promise<T> => {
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
      }, 3500);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // If 5xx or 404 proxy or server error, try next candidate baseUrl
        if ([500, 502, 503, 504, 404].includes(response.status)) {
          console.warn(`[API Client] Endpoint ${url} returned ${response.status}. Trying next candidate...`);
          continue;
        }
        const errorData = await response.json().catch(() => ({}));
        const errMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
        console.warn(`[API Client] Response error from ${baseUrl}:`, errMessage);
        activeBaseUrl = baseUrl;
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

  // If all failed, provide a clear, helpful error message distinguishing dev vs production
  const isDev = __DEV__;
  const failureMessage = isDev
    ? `Unable to connect to local Cikka backend (tried localhost:4000). Please ensure your backend is running ('npm run backend').`
    : `Unable to connect to Cikka API at https://api.cikka.club. Please check your internet connection.`;

  if (
    lastError?.name === 'AbortError' ||
    lastError?.message?.includes('aborted') ||
    lastError?.message?.includes('Failed to fetch') ||
    lastError?.message?.includes('Network request failed')
  ) {
    throw new Error(failureMessage);
  }

  throw lastError || new Error(failureMessage);
};
