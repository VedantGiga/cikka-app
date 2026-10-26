import { getDefaultBaseUrl } from '../api/client';

export const getBackendHost = (): string => getDefaultBaseUrl();

export const API_BASE_URL = getBackendHost();
export const LOCAL_BACKEND_FALLBACK = 'http://localhost:4000/api';
