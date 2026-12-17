import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = 'cikka.deviceId.v1';
let cached: string | null = null;

const generate = (): string => {
  const rand = () => Math.random().toString(36).slice(2, 12);
  return `dev_${Date.now().toString(36)}_${rand()}${rand()}`;
};

/** Stable per-install id (generated once, persisted). Sent as `X-Device-Id` on signup/referral calls. */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  try {
    const stored = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (stored) {
      cached = stored;
      return stored;
    }
  } catch {
    // fall through and generate
  }
  const fresh = generate();
  cached = fresh;
  try {
    await AsyncStorage.setItem(DEVICE_ID_KEY, fresh);
  } catch {
    // keep the in-memory id for this session
  }
  return fresh;
}

export async function deviceIdHeaders(): Promise<Record<string, string>> {
  return { 'X-Device-Id': await getDeviceId() };
}
