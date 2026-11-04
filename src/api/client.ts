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
    if (activeBaseUrl) {
      return activeBaseUrl;
    }

    if (Platform.OS === 'web') {
      return 'http://localhost:4000/api';
    }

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

    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:4000/api';
    }

    return 'http://localhost:4000/api';
  }

  return 'https://api.cikka.club/api';
};

export const getActiveBaseUrl = (): string => activeBaseUrl || getDefaultBaseUrl();

export const getCandidateBaseUrls = (): string[] => {
  const isDev = __DEV__;
  const candidates: string[] = [];

  // Prioritize active working URL immediately if already discovered
  if (activeBaseUrl) {
    candidates.push(activeBaseUrl);
  }

  if (process.env.EXPO_PUBLIC_API_URL) {
    candidates.push(process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, ''));
  }

  if (isDev) {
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

    if (Platform.OS === 'web') {
      candidates.push('http://localhost:4000/api');
      candidates.push('http://127.0.0.1:4000/api');
      if (typeof window !== 'undefined' && window.location?.hostname) {
        candidates.push(`http://${window.location.hostname}:4000/api`);
      }
    }

    // Android Emulator loopback
    if (Platform.OS === 'android') {
      candidates.push('http://10.0.2.2:4000/api');
    }

    // Localhost
    candidates.push('http://localhost:4000/api');
    candidates.push('http://127.0.0.1:4000/api');

    // Cloud fallback in development if local backend is unreachable
    candidates.push('https://api.cikka.club/api');
  } else {
    candidates.push('https://api.cikka.club/api');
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

      // Local private IP candidates get a fast timeout (1500ms) so app doesn't hang if local backend is down
      const isLocalhost = baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1') || baseUrl.includes('10.0.2.2') || baseUrl.includes('192.168.');
      const timeoutMs = isLocalhost ? 1500 : 4000;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        try {
          controller.abort(new Error('Request timed out.'));
        } catch (_) {
          controller.abort();
        }
      }, timeoutMs);

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // If 5xx or 404, try next candidate baseUrl
        if ([500, 502, 503, 504, 404].includes(response.status)) {
          continue;
        }
        const errorData = await response.json().catch(() => ({}));
        const errMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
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
    }
  }

  const isDev = __DEV__;
  const failureMessage = isDev
    ? `Unable to connect to Cikka backend. Please ensure your backend is running ('npm run backend').`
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
