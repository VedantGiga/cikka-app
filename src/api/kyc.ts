import { apiRequest } from './client';

/**
 * Sends the cardholder name returned by the card's Setu bill fetch to the backend, which uses
 * it for a PAN submission that is still waiting for a name. Fire-and-forget: never throws.
 */
export function attachKycNameFromCard(customerName?: string | null): void {
  const name = String(customerName || '').trim();
  if (!name || /^cikka member$/i.test(name)) return;
  apiRequest('/kyc/attach-name', { method: 'POST', body: JSON.stringify({ name }) }).catch(() => {});
}
