import { apiRequest } from '../api/client';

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

    try {
      const json = await apiRequest('/hubble/sso-token', {
        method: 'POST',
        body: JSON.stringify(params || {}),
      });

      if (json.success && json.data?.embedUrl) {
        console.log(`[HubbleAppService] Successfully fetched SSO Token`);
        cachedSSOResponse = { data: json.data, timestamp: now };
        return json.data;
      } else {
        throw new Error(json.error || 'Invalid backend response structure');
      }
    } catch (error: any) {
      console.error('[HubbleAppService] SSO token request failed:', error?.message);
      throw error || new Error('Unable to connect to Cikka backend for Hubble SSO token.');
    }
  }
}


