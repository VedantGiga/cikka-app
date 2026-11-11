import { getDefaultBaseUrl } from '../api/client';

export const getBackendHost = (): string => getDefaultBaseUrl();

export const API_BASE_URL = getBackendHost();
export const PRODUCTION_BACKEND_URL = 'https://api.cikka.club/api';
