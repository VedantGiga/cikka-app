import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SelectedBillerItem {
  serviceId: string; // 'electricity' | 'loan-repayment' | 'insurance'
  billerId?: string;
  name: string; // e.g. "AEML SEEPZ Limited"
  shortName?: string; // e.g. "AEML SEEPZ"
  category: string; // e.g. "Electricity"
  logoUrl?: string;
  route?: string;
}

const STORAGE_KEY = '@cikka_selected_service_billers';

// Initial pre-seed (e.g. AEML SEEPZ Limited for electricity)
const DEFAULT_BILLERS: Record<string, SelectedBillerItem> = {
  electricity: {
    serviceId: 'electricity',
    billerId: 'aeml_seepz',
    name: 'AEML SEEPZ Limited',
    shortName: 'AEML SEEPZ',
    category: 'Electricity',
    route: 'electricity',
  },
};

type Listener = (billers: Record<string, SelectedBillerItem>) => void;
const listeners = new Set<Listener>();

let memoryCache: Record<string, SelectedBillerItem> | null = null;

export async function getSelectedBillers(): Promise<Record<string, SelectedBillerItem>> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      memoryCache = { ...DEFAULT_BILLERS, ...parsed };
    } else {
      memoryCache = { ...DEFAULT_BILLERS };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BILLERS)).catch(() => {});
    }
  } catch (_e) {
    memoryCache = { ...DEFAULT_BILLERS };
  }
  return memoryCache || DEFAULT_BILLERS;
}

export async function saveSelectedBiller(
  serviceId: string,
  biller: Omit<SelectedBillerItem, 'serviceId'>
): Promise<void> {
  const current = await getSelectedBillers();
  const shortName =
    biller.shortName ||
    (biller.name.length > 14
      ? biller.name.replace(/ Limited| Ltd\.?| Private| Pvt\.?/gi, '').trim()
      : biller.name);

  const updated: Record<string, SelectedBillerItem> = {
    ...current,
    [serviceId]: {
      ...biller,
      serviceId,
      shortName,
    },
  };

  memoryCache = updated;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (_e) {}

  listeners.forEach((fn) => {
    try {
      fn(updated);
    } catch (_err) {}
  });
}

export function subscribeSelectedBillers(fn: Listener): () => void {
  listeners.add(fn);
  getSelectedBillers().then(fn).catch(() => {});
  return () => {
    listeners.delete(fn);
  };
}

