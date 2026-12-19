import { apiRequest } from '@/api/client';

/**
 * Reports what the shopper browses so Cikka can show category interest in the notification dashboard.
 * Fire-and-forget: batched, de-duplicated per session, and never throws or blocks the UI.
 */
type InterestType = 'VIEW_PRODUCT' | 'VIEW_CATEGORY' | 'WISHLIST_ADD';
interface InterestEvent { type: InterestType; productId?: string; category?: string }

const FLUSH_DELAY_MS = 5000;
const MAX_BATCH = 20;
const MAX_SEEN = 500;

let queue: InterestEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const seen = new Set<string>();

async function flush(): Promise<void> {
  timer = null;
  if (queue.length === 0) return;
  const events = queue.splice(0, MAX_BATCH);
  try {
    await apiRequest('/user/interest-events', { method: 'POST', body: JSON.stringify({ events }) });
  } catch {
    // Analytics only — drop on failure (e.g. signed out / offline).
  }
  if (queue.length > 0) schedule();
}

function schedule(): void {
  if (!timer) timer = setTimeout(() => { void flush(); }, FLUSH_DELAY_MS);
}

export function trackInterest(event: InterestEvent): void {
  const id = String(event.productId || '').trim();
  const category = String(event.category || '').trim();
  if (event.type === 'VIEW_CATEGORY' ? !category : !id) return;
  const key = `${event.type}:${id}:${category.toLowerCase()}`;
  if (seen.has(key)) return;
  if (seen.size >= MAX_SEEN) seen.clear();
  seen.add(key);
  queue.push({ type: event.type, ...(id ? { productId: id } : {}), ...(category ? { category } : {}) });
  if (queue.length >= MAX_BATCH) void flush();
  else schedule();
}
