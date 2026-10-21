import Constants from 'expo-constants';
import { Platform } from 'react-native';

let activeBaseUrl: string | null = null;
let userToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  userToken = token;
};

export const getActiveBaseUrl = () => activeBaseUrl;

const extractIp = (str?: string | null): string | null => {
  if (!str) return null;
  const match = str.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
  return match ? match[1] : null;
};

export const getCandidateBaseUrls = (): string[] => {
  const isDev = __DEV__;
  const candidates: string[] = [];

  if (isDev) {
    // ── DEVELOPMENT MODE ──
    // Prioritize localhost 4000 and local machine IP addresses

    // 1. Explicit local override if provided and not explicitly pointing to cloud
    if (process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes('cikka.club')) {
      const explicitUrl = process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
      if (Platform.OS === 'web' || !explicitUrl.includes('localhost')) {
        candidates.push(explicitUrl);
      }
    }

    // 2. Active working URL from this session
    if (activeBaseUrl) {
      candidates.push(activeBaseUrl);
    }

    // 3. Web browser: localhost:4000
    if (Platform.OS === 'web') {
      candidates.push('http://localhost:4000/api');
      candidates.push('http://127.0.0.1:4000/api');
      candidates.push('http://172.20.10.4:4000/api');
      if (typeof window !== 'undefined' && window.location?.origin) {
        candidates.push(`${window.location.origin}/api`);
      }
    } else {
      // 3b. Mobile device (Expo Go / Physical Device on LAN Wi-Fi)
      candidates.push('http://172.20.10.4:4000/api');
    }

    // 4. Metro host from Expo Constants (extract host from debuggerHost / hostUri)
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

        // Direct backend on host machine (for LAN / USB devices)
        const hostWithoutPort = cleanHost.split(':')[0];
        if (!isTunnel && hostWithoutPort) {
          candidates.push(`http://${hostWithoutPort}:4000/api`);
        }

        const protocol = isTunnel ? 'https' : 'http';
        candidates.push(`${protocol}://${cleanHost}/api`);
      }
    }

    // 5. Detected IP from host string if IPv4
    const detectedIp = extractIp(hostUri);
    if (detectedIp && detectedIp !== '127.0.0.1') {
      candidates.push(`http://${detectedIp}:4000/api`);
    }

    // 6. Current local development Wi-Fi IP (host machine running backend)
    candidates.push('http://172.20.10.4:4000/api');
    candidates.push('http://192.168.31.141:4000/api');
    candidates.push('http://10.212.39.142:4000/api');

    // 7. Android Emulator loopback
    if (Platform.OS === 'android') {
      candidates.push('http://10.0.2.2:4000/api');
    }

    // 8. Localhost fallbacks (iOS Simulator, Web, Mac/Windows native)
    candidates.push('http://localhost:4000/api');
    candidates.push('http://127.0.0.1:4000/api');

    // 9. Cloud fallback if local server is unreachable
    candidates.push('https://api.cikka.club/api');
  } else {
    // ── PRODUCTION / BUILD MODE ──
    // When the app is built, always use api.cikka.club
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

  // If all failed, provide a clear, helpful error message
  if (
    lastError?.name === 'AbortError' ||
    lastError?.message?.includes('aborted') ||
    lastError?.message?.includes('Failed to fetch') ||
    lastError?.message?.includes('Network request failed')
  ) {
    throw new Error('Unable to connect to Cikka API at https://api.cikka.club. Please check your internet connection.');
  }

  throw (
    lastError ||
    new Error('Unable to connect to Cikka API at https://api.cikka.club. Please check your internet connection.')
  );
};
