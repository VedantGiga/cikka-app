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
    name: 'AEML SEEPZ Limited',
    shortName: 'AEML SEEPZ',
    category: 'Electricity',
    route: 'electricity',
  },
};

type Listener = (billers: Record<string, SelectedBillerItem>) => void;
const listeners = new Set<Listener>();

let memoryCache: Record<string, SelectedBillerItem> | null = null;

const BLOCKED_LOGO_RE = /bharat[-_ ]?connect|bharat[-_ ]?billpay|bbps|npci/i;

// Setu UI actions that were mistakenly captured as a "biller" (e.g. "Report an issue", "Fetch bill →").
const NOT_A_BILLER_RE =
  /report|issue|complaint|dispute|grievance|support|feedback|fetch\s*bill|pay\s*now|view\s*all|see\s*all|all\s*billers|^\s*(back|search|clear|cancel|close|proceed|continue|submit|pay|filter|sort|help|next|confirm|retry)\s*$/i;

function isValidBiller(b?: { name?: string } | null): boolean {
  return !!b && typeof b.name === 'string' && b.name.trim().length > 0 && !NOT_A_BILLER_RE.test(b.name);
}

function sanitizeLogoUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return BLOCKED_LOGO_RE.test(url) ? undefined : url;
}

export async function getSelectedBillers(): Promise<Record<string, SelectedBillerItem>> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const merged = { ...DEFAULT_BILLERS, ...parsed };
      let removedBogus = false;
      for (const k of Object.keys(merged)) {
        if (!isValidBiller(merged[k])) {
          if (DEFAULT_BILLERS[k]) merged[k] = DEFAULT_BILLERS[k];
          else delete merged[k];
          removedBogus = true;
          continue;
        }
        if (merged[k]?.logoUrl) {
          merged[k] = { ...merged[k], logoUrl: sanitizeLogoUrl(merged[k].logoUrl) };
        }
      }
      memoryCache = merged;
      if (removedBogus) {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged)).catch(() => { });
      }
    } else {
      memoryCache = { ...DEFAULT_BILLERS };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BILLERS)).catch(() => { });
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
  if (!isValidBiller(biller)) return;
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
      logoUrl: sanitizeLogoUrl(biller.logoUrl),
      serviceId,
      shortName,
    },
  };

  memoryCache = updated;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (_e) { }

  listeners.forEach((fn) => {
    try {
      fn(updated);
    } catch (_err) { }
  });
}

export function subscribeSelectedBillers(fn: Listener): () => void {
  listeners.add(fn);
  getSelectedBillers().then(fn).catch(() => { });
  return () => {
    listeners.delete(fn);
  };
}

