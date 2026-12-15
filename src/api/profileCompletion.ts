import { apiRequest } from './client';

export type ProfileItemState = 'done' | 'pending' | 'action_required' | 'missing';

export interface ProfileCompletionStatus {
  items: {
    pan: { state: ProfileItemState; label: string };
    name: { state: ProfileItemState; label: string; value: string | null };
    email: { state: ProfileItemState; value: string | null };
    aadhaar: { state: ProfileItemState; value: string | null };
    address: { state: ProfileItemState; count: number };
    alternatePhone: { state: ProfileItemState; value: string | null; phone?: string | null; optional: true };
  };
  mainPhone: string | null;
  profileComplete: boolean;
  progress: { done: number; total: number };
  bonus: { cashRupees: number; ciPoints: number; credited: boolean; waitingForTraces: boolean };
  /** The boost the user is told about is always the one the backend pays. */
  boost: { multiplier: number; label: string; displayLabel?: string; granted: boolean; used: boolean };
}

const BASE = '/user/profile-completion';

const unwrap = (res: any): ProfileCompletionStatus => (res?.data ?? res) as ProfileCompletionStatus;

export async function getProfileCompletion(): Promise<ProfileCompletionStatus> {
  return unwrap(await apiRequest(BASE, { method: 'GET' }));
}

export async function saveProfileDetails(input: { email?: string; aadhaar?: string }): Promise<ProfileCompletionStatus> {
  return unwrap(await apiRequest(BASE, { method: 'PATCH', body: JSON.stringify(input) }));
}

export async function sendAlternatePhoneOtp(phone: string): Promise<{ sentTo: string | null; mock?: boolean }> {
  const res: any = await apiRequest(`${BASE}/alternate-phone/send-otp`, { method: 'POST', body: JSON.stringify({ phone }) });
  return res?.data ?? res;
}

export async function verifyAlternatePhoneOtp(phone: string, otp: string): Promise<ProfileCompletionStatus> {
  return unwrap(
    await apiRequest(`${BASE}/alternate-phone/verify`, { method: 'POST', body: JSON.stringify({ phone, otp }) })
  );
}

export async function removeAlternatePhone(): Promise<ProfileCompletionStatus> {
  return unwrap(await apiRequest(`${BASE}/alternate-phone`, { method: 'DELETE' }));
}
