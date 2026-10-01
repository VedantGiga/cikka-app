import { API_BASE_URL } from '../config/api.config';

export interface HubbleSSOParams {
  userId?: string;
  phone?: string;
  name?: string;
  email?: string;
}

export interface HubbleSSOResponseData {
  success: boolean;
  token: string;
  embedUrl: string;
  clientId: string;
  expiresInSeconds: number;
}

let cachedSSOResponse: { data: HubbleSSOResponseData; timestamp: number } | null = null;

export class HubbleAppService {
  /**
   * Fetch Hubble SSO Token and Embed URL from Cikka Backend with fast caching
   */
  static async fetchSSOToken(params?: HubbleSSOParams, forceRefresh = true): Promise<HubbleSSOResponseData> {
    const now = Date.now();
    if (!forceRefresh && cachedSSOResponse && (now - cachedSSOResponse.timestamp < 10000)) {
      console.log('[HubbleAppService] Returning cached SSO session URL');
      return cachedSSOResponse.data;
    }

    const webOrigin = typeof window !== 'undefined' && window.location?.origin ? `${window.location.origin}/api` : null;
    const candidateBaseUrls = Array.from(new Set([
      'http://localhost:4000/api',
      'http://127.0.0.1:4000/api',
      webOrigin,
      API_BASE_URL,
      'http://10.21.45.144:4000/api',
      'http://10.0.2.2:4000/api',
    ].filter(Boolean) as string[]));

    let lastError: any = null;

    for (const baseUrl of candidateBaseUrls) {
      try {
        const endpoint = `${baseUrl}/hubble/sso-token`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(params || {}),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const json = await response.json();

        if (json.success && json.data?.embedUrl) {
          console.log(`[HubbleAppService] Successfully fetched SSO Token from: ${endpoint}`);
          cachedSSOResponse = { data: json.data, timestamp: now };
          return json.data;
        } else {
          lastError = new Error(json.error || 'Invalid backend response structure');
        }
      } catch (error: any) {
        lastError = error;
      }
    }

    console.error('[HubbleAppService] All backend SSO endpoints failed. Last error:', lastError?.message);
    throw lastError || new Error('Unable to connect to Cikka backend for Hubble SSO token.');
  }
}

