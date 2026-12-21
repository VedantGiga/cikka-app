import Constants from 'expo-constants';
import { Platform } from 'react-native';

let activeBaseUrl: string | null = null;
let userToken: string | null = null;

/**
 * Error thrown by apiRequest when the backend answered with an HTTP error.
 * `code` is the backend's machine-readable error code (e.g. 'PHONE_NOT_VERIFIED') when it sent one.
 */
export class ApiError extends Error {
  status: number;
  code?: string;
  body?: any;

  constructor(message: string, status: number, code?: string, body?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

export const isApiError = (err: unknown): err is ApiError =>
  err instanceof ApiError || (!!err && typeof err === 'object' && (err as any).name === 'ApiError');

/** Current user token, for raw fetch() calls (multipart uploads) that bypass apiRequest. */
export const getAuthToken = (): string | null => userToken;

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

export const PRODUCTION_API_URL = 'https://api.cikka.club/api';

export const isLocalBackendEnabled = (): boolean =>
  process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND === 'true' ||
  (Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    (window.location?.hostname === 'localhost' || window.location?.hostname === '127.0.0.1') &&
    process.env.EXPO_PUBLIC_USE_LOCAL_BACKEND !== 'false');

const normalizeBaseUrl = (url: string): string => {
  const trimmed = url.trim().replace(/\/+$/, '');
  // The backend serves every route under /api; a bare host like http://192.168.x.x:4000 would 404.
  return /^https?:\/\/[^/]+$/i.test(trimmed) ? `${trimmed}/api` : trimmed;
};

/**
 * Computes the default dynamic base URL depending on runtime environment:
 * - Production/default: https://api.cikka.club/api (or EXPO_PUBLIC_API_URL)
 * - Local backend override (__DEV__ && EXPO_PUBLIC_USE_LOCAL_BACKEND=true): localhost:4000/api (or dynamic Metro host IP)
 */
export const getDefaultBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);
  }

  if (__DEV__ && isLocalBackendEnabled()) {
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

  return PRODUCTION_API_URL;
};

export const getActiveBaseUrl = (): string => activeBaseUrl || getDefaultBaseUrl();

export const getCandidateBaseUrls = (): string[] => {
  const candidates: string[] = [];

  // Prioritize active working URL immediately if already discovered
  if (activeBaseUrl) {
    candidates.push(activeBaseUrl);
  }

  if (process.env.EXPO_PUBLIC_API_URL) {
    const envUrl = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);
    if (__DEV__ && Platform.OS !== 'web' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(envUrl)) {
      const hostUri =
        Constants.expoConfig?.hostUri ||
        Constants.linkingUri ||
        (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
        (Constants as any).manifest?.debuggerHost ||
        (Constants as any).experienceUrl;
      const host = extractHost(hostUri);
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        candidates.push(`http://${host}:4000/api`);
      }
    }
    candidates.push(envUrl);
  }

  if (__DEV__ && isLocalBackendEnabled()) {
    if (Platform.OS === 'web') {
      candidates.push('http://localhost:4000/api');
      candidates.push('http://127.0.0.1:4000/api');
      if (typeof window !== 'undefined' && window.location?.hostname) {
        candidates.push(`http://${window.location.hostname}:4000/api`);
      }
    }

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

    // Android Emulator loopback
    if (Platform.OS === 'android') {
      candidates.push('http://10.0.2.2:4000/api');
    }

    // Localhost
    candidates.push('http://localhost:4000/api');
    candidates.push('http://127.0.0.1:4000/api');
  } else if (candidates.length === 0) {
    candidates.push(PRODUCTION_API_URL);
  }

  const unique = Array.from(new Set(candidates));
  if (__DEV__) return unique;
  // Release builds never talk to a loopback / LAN address (a stale env value or cached URL could name one):
  // keep only public hosts and fall back to the production API.
  const publicOnly = unique.filter(
    (u) => /^https:/i.test(u) && !/^https?:\/\/(localhost|127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(u)
  );
  return publicOnly.length > 0 ? publicOnly : [PRODUCTION_API_URL];
};

export interface ApiRequestOptions extends RequestInit {
  /** Overrides the per-candidate timeout (default 1.5s local / 12s remote), e.g. for payment verification. */
  timeoutMs?: number;
  /** Pin this request to a specific API base URL without mutating global activeBaseUrl discovery. */
  baseUrlOverride?: string;
}

export const apiRequest = async <T = any>(path: string, requestOptions: ApiRequestOptions = {}): Promise<T> => {
  const { timeoutMs: timeoutOverride, baseUrlOverride, ...options } = requestOptions;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
    'ngrok-skip-browser-warning': 'true',
    ...(userToken ? { Authorization: `Bearer ${userToken}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const candidates = baseUrlOverride
    ? [normalizeBaseUrl(baseUrlOverride)]
    : getCandidateBaseUrls();
  let lastError: any = null;
  // Last coded backend error seen on a 404/5xx (those still fall through to the next candidate URL)
  let lastHttpError: ApiError | null = null;

  for (const baseUrl of candidates) {
    try {
      // Strip redundant leading /api if baseUrl already ends with /api
      let normalizedPath = path;
      if (baseUrl.endsWith('/api')) {
        if (normalizedPath.startsWith('/api/')) {
          normalizedPath = normalizedPath.slice(4);
        } else if (normalizedPath.startsWith('api/')) {
          normalizedPath = normalizedPath.slice(3);
        }
      }
      const cleanPath = normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
      const url = `${baseUrl}${cleanPath}`;

      // Local private IP candidates get a generous timeout so cold DB/API calls don't fail prematurely
      const isLocalhost = baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1') || baseUrl.includes('10.0.2.2') || baseUrl.includes('192.168.');
      const timeoutMs = timeoutOverride ?? (isLocalhost ? 8000 : 12000);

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
          // Keep a Cikka backend error body (e.g. 502 SETU_UNAVAILABLE, 404 not found) so it is not
          // lost as "unable to connect" when no other candidate URL answers.
          const retryData = await response.json().catch(() => null);
          if (
            retryData &&
            (typeof retryData.code === 'string' ||
              retryData.success === false ||
              typeof retryData.error === 'string' ||
              typeof retryData.message === 'string')
          ) {
            lastHttpError = new ApiError(
              retryData.error || retryData.message || `HTTP error! status: ${response.status}`,
              response.status,
              typeof retryData.code === 'string' ? retryData.code : undefined,
              retryData
            );
          }
          continue;
        }
        const errorData = await response.json().catch(() => ({}));
        const errMessage = errorData.error || errorData.message || `HTTP error! status: ${response.status}`;
        if (!baseUrlOverride) {
          activeBaseUrl = baseUrl;
        }
        throw new ApiError(
          errMessage,
          response.status,
          typeof errorData.code === 'string' ? errorData.code : undefined,
          errorData
        );
      }

      const data = await response.json();
      if (!baseUrlOverride) {
        activeBaseUrl = baseUrl;
      }
      return data;
    } catch (err: any) {
      if (err instanceof ApiError) {
        throw err;
      }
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

  if (lastHttpError) {
    throw lastHttpError;
  }

  const primaryCandidate = candidates[0] || PRODUCTION_API_URL;
  const targetsLocal =
    !baseUrlOverride &&
    isLocalBackendEnabled() &&
    candidates.some((u) => /:4000\b|localhost|127\.0\.0\.1|10\.0\.2\.2/.test(u));
  const failureMessage = targetsLocal
    ? `Unable to connect to Cikka backend. Please ensure your backend is running ('npm run backend').`
    : `Unable to connect to Cikka API at ${primaryCandidate}. Please check your internet connection.`;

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
