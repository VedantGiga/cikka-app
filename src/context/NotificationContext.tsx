import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest, getActiveBaseUrl } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { computeCardDueInfo, useCards } from '@/context/CardContext';
import {
  presentLocalOSNotification,
  registerForPushNotificationsAsync,
  subscribeToForegroundPushReceipts,
  unregisterPushTokenAsync,
} from '@/services/pushNotifications.service';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';

/**
 * Toggle to include mock preview notifications alongside real server notifications.
 * Flip to `false` before production launch to show only real user notifications.
 */
export const INCLUDE_MOCK_NOTIFICATIONS = false;

/** Cheap identity of what the UI shows, used to skip no-op list updates. */
function notificationListSignature(list: NotificationItem[] | null | undefined): string {
  if (!list || list.length === 0) return '';
  let sig = '';
  for (const n of list) sig += `${n.id}|${n.read ? 1 : 0}|${n.time}|${n.title}|${n.desc}
`;
  return sig;
}

export interface NotificationItem {
  id: string;
  category: 'bills' | 'rewards' | 'security' | 'orders';
  type?: string;
  title: string;
  time: string;
  desc: string;
  read: boolean;
  createdAt?: string;
  metadata?: Record<string, any>;
  actionScreen?: string;
  actionParams?: Record<string, any>;
  actionText?: string;
}

export interface NotificationPreferences {
  billReminders: boolean;
  mallUpdates: boolean;
  campaignOffers: boolean;
}

/**
 * Applies the user's Alert Preferences toggles (mirrors the backend gate in
 * cikka-backend/src/utils/userNotifications.ts):
 * - "Bill & BBPS Updates" (billReminders): every bills-category update — due reminders,
 *   payment receipts and BBPS settlement status.
 * - "Deals & Drops" (campaignOffers): Cikka Mall deals, offers & voucher drops (campaigns).
 */
export function isNotificationAllowedByPreferences(
  item: Pick<NotificationItem, 'category' | 'type' | 'metadata'>,
  prefs: NotificationPreferences,
): boolean {
  if (item.category === 'bills' && !prefs.billReminders) return false;
  const type = String(item.type || item.metadata?.type || '').toUpperCase();
  const isDeal = Boolean(item.metadata?.isCampaign) || type === 'MALL_OFFER';
  if (isDeal && !prefs.campaignOffers) return false;
  return true;
}

export interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  hasUnread: boolean;
  preferences: NotificationPreferences;
  markAllRead: () => void;
  markAsRead: (id: string) => void;
  deleteNotification: (id: string) => void;
  addNotification: (item: Omit<NotificationItem, 'id' | 'read' | 'time'>) => void;
  updatePreferences: (updates: Partial<NotificationPreferences>) => void;
  resetNotifications: () => void;
  hasUnreadNotifsBadge: boolean;
  markNotificationsViewed: () => void;
  refreshNotifications?: () => Promise<void>;
}

const WALLET_CREDIT_OR_CASHBACK_TX_TYPES = new Set([
  'EARN_ORDER',
  'EARN_CASHBACK',
  'EARN_BBPS',
  'EARN_SIGNUP',
  'EARN_REFERRAL',
  'EARN_ADMIN',
  'REDEEM_REWARD',
  'CASHBACK_REDEEM',
  'DEBIT_BBPS',
  'DEBIT_EXPIRY',
  'DEBIT_REFUND',
  'DEBIT_ADMIN',
]);

function isExcludedWalletNotification(item: {
  category?: string | null;
  title?: string | null;
  desc?: string | null;
  metadata?: Record<string, any>;
}): boolean {
  const txType = typeof item?.metadata?.txType === 'string' ? item.metadata.txType.toUpperCase() : '';
  if (txType && WALLET_CREDIT_OR_CASHBACK_TX_TYPES.has(txType)) {
    return true;
  }
  if (item?.metadata?.source === 'APP_RATING') {
    return true;
  }
  const title = String(item?.title || '').trim();
  const desc = String(item?.desc || '').trim();
  return (
    /ci\s*points?\s*(?:credited|earned|added|redeemed|restored)/i.test(title) ||
    /^\s*\+?[\d,]+\s*ci\s*points?\b/i.test(title) ||
    /cashback\s*(?:credited|earned|applied|withdrawal)/i.test(title) ||
    /^\s*₹[\d,.]+\s*(?:cashback|cash\s*applied)\b/i.test(title) ||
    /^cikka\s+(?:mall|pay)\s+(?:ci\s+points|cashback)/i.test(desc)
  );
}

export type TimeBucket = 'TODAY' | 'THIS WEEK' | 'LAST WEEK' | 'EXPIRED';

/**
 * Parses informal relative time strings like "10m ago", "2h ago", "1d ago", "8d ago" into days elapsed.
 */
export function parseNotificationTimeDays(timeStr?: string): number {
  if (!timeStr) return 0;
  const t = timeStr.toLowerCase().trim();
  if (
    t.includes('just now') ||
    t.includes('now') ||
    t.includes('today') ||
    /\b\d+\s*m(?:in|ins|m)?(?:\s*ago)?\b/.test(t) ||
    /\b\d+\s*h(?:r|rs|hours?)?(?:\s*ago)?\b/.test(t)
  ) {
    return 0; // Today (within 24 hours)
  }
  if (t.includes('yesterday')) {
    return 1;
  }
  const dayMatch = t.match(/(\d+)\s*d(?:ays?)?(?:\s*ago)?/);
  if (dayMatch) {
    return parseInt(dayMatch[1], 10);
  }
  const weekMatch = t.match(/(\d+)\s*w(?:eeks?)?(?:\s*ago)?/);
  if (weekMatch) {
    return parseInt(weekMatch[1], 10) * 7;
  }
  const monthMatch = t.match(/(\d+)\s*m(?:onths?)?(?:\s*ago)?/);
  if (monthMatch) {
    return parseInt(monthMatch[1], 10) * 30;
  }
  if (t.includes('last week')) {
    return 8;
  }
  return 0;
}

/**
 * Calculates the age of a notification in fractional days.
 */
export function getNotificationAgeDays(item: NotificationItem): number {
  if (item.createdAt) {
    const ts = Date.parse(item.createdAt);
    if (Number.isFinite(ts)) {
      const diffMs = Date.now() - ts;
      return Math.max(0, diffMs / (1000 * 60 * 60 * 24));
    }
  }

  const parsedFromTime = parseNotificationTimeDays(item.time);
  if (parsedFromTime > 0 || (item.time && /just now|now|today|\bm\b|\bh\b/i.test(item.time))) {
    return parsedFromTime;
  }

  if (item.time) {
    const currentYear = new Date().getFullYear();
    const candidateTs = Date.parse(`${item.time} ${currentYear}`);
    if (Number.isFinite(candidateTs)) {
      const diffMs = Date.now() - candidateTs;
      return Math.max(0, diffMs / (1000 * 60 * 60 * 24));
    }
  }

  return 0;
}

/**
 * Categorizes a notification into 'TODAY', 'THIS WEEK', 'LAST WEEK', or 'EXPIRED' (> 14 days / 2 weeks).
 */
export function getTimeBucket(item: NotificationItem): TimeBucket {
  const ageDays = getNotificationAgeDays(item);
  if (ageDays > 14) {
    return 'EXPIRED';
  }
  if (ageDays <= 1) {
    return 'TODAY';
  }
  if (ageDays <= 7) {
    return 'THIS WEEK';
  }
  return 'LAST WEEK';
}

/**
 * Returns true if the notification is older than 2 weeks (14 days) and should be purged.
 */
export function isNotificationExpired(item: NotificationItem): boolean {
  return getTimeBucket(item) === 'EXPIRED';
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  // ── CREDIT CARD BILL REMINDERS (Bigger boxes in auto-sliding row carousel with one-click Pay Bill Now) ──
  {
    id: 'cc_1',
    category: 'bills',
    type: 'BILL_DUE',
    title: 'HDFC Regalia Credit Card Due',
    time: '10m ago',
    desc: '₹45,230.50 is due in 4 days (19 Sep). Tap to settle on time.',
    read: false,
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    actionScreen: 'pay',
    actionText: 'Pay Bill Now',
    metadata: { bank: 'hdfc', cardType: 'credit_card', billAmount: 45230.5, dueDate: '19 Sep' },
  },
  {
    id: 'cc_2',
    category: 'bills',
    type: 'BILL_DUE',
    title: 'SBI SimplyClick Credit Card Due',
    time: '1h ago',
    desc: '₹18,450.00 is due in 2 days (17 Sep). Avoid late payment charges.',
    read: false,
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    actionScreen: 'pay',
    actionText: 'Pay Bill Now',
    metadata: { bank: 'sbi', cardType: 'credit_card', billAmount: 18450.0, dueDate: '17 Sep' },
  },
  {
    id: 'cc_3',
    category: 'bills',
    type: 'BILL_DUE',
    title: 'ICICI Coral Credit Card Due',
    time: '3d ago',
    desc: '₹12,800.00 is due in 6 days (21 Sep). Pay now with instant UPI settlement.',
    read: false,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'pay',
    actionText: 'Pay Bill Now',
    metadata: { bank: 'icici', cardType: 'credit_card', billAmount: 12800.0, dueDate: '21 Sep' },
  },

  // ── TODAY (within 24 hours) ──
  {
    id: 'notif_order_1',
    category: 'orders',
    type: 'ORDER_PLACED',
    title: 'Order Placed: Apple AirPods Pro (2nd Gen)',
    time: '2h ago',
    desc: 'Order #CK-88291 confirmed. Packed and dispatched via BlueDart Express.',
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'orders',
    actionText: 'Track Order',
    metadata: { orderId: 'CK-88291', brand: 'apple' },
  },
  {
    id: 'notif_mall_1',
    category: 'rewards',
    type: 'MALL_OFFER',
    title: 'Cikka Mall Drop: iPhone 16 Pro 256GB',
    time: '4h ago',
    desc: 'Pre-reserve at 0% EMI with member pricing. Limited inventory drop.',
    read: false,
    createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'mall',
    actionText: 'View Offer',
    metadata: { brand: 'apple' },
  },

  // ── THIS WEEK (1d - 7d) ──
  {
    id: 'notif_bill_paid_1',
    category: 'bills',
    type: 'BILL_PAID',
    title: 'Bill Paid: Axis Bank Credit Card',
    time: 'Yesterday',
    desc: '₹24,500.00 payment received and settled successfully via BBPS UPI.',
    read: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'payment-history',
    actionText: 'View Receipt',
    metadata: { bank: 'axis' },
  },
  {
    id: 'notif_order_2',
    category: 'orders',
    type: 'ORDER_DISPATCHED',
    title: 'Order Out For Delivery: Smartwatch Band',
    time: '1d ago',
    desc: 'Order #CK-74102 is arriving today by 7:00 PM. Tap to track courier live.',
    read: true,
    createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'orders',
    actionText: 'Track Order',
    metadata: { orderId: 'CK-74102' },
  },
  {
    id: 'notif_biller_lic',
    category: 'bills',
    type: 'BILL_PAID',
    title: 'Bill Paid: LIC Insurance Premium',
    time: '2d ago',
    desc: 'Life Insurance Corporation policy premium of ₹8,450.00 verified and settled.',
    read: true,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'payment-history',
    actionText: 'View Receipt',
    metadata: { biller: 'lic' },
  },
  {
    id: 'notif_store_1',
    category: 'rewards',
    type: 'STORE_DEAL',
    title: 'Reward Store Deal: Dyson Airwrap Multi-Styler',
    time: '5d ago',
    desc: 'Member-exclusive privilege unlocked on Cikka Luxury Store.',
    read: true,
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'mall',
    actionText: 'Explore Deal',
    metadata: { brand: 'dyson' },
  },

  // ── LAST WEEK (8d - 14d) ──
  {
    id: 'notif_biller_tata',
    category: 'bills',
    type: 'BILL_PAID',
    title: 'Bill Paid: Tata Power Electricity',
    time: '9d ago',
    desc: 'Monthly electricity bill payment of ₹3,420.00 confirmed by BBPS operator.',
    read: true,
    createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'payment-history',
    actionText: 'View Receipt',
    metadata: { biller: 'tatapower' },
  },
  {
    id: 'notif_store_2',
    category: 'rewards',
    type: 'STORE_DEAL',
    title: 'Reward Store Deal: Taj Hotels Luxury Stay',
    time: '11d ago',
    desc: '30% privilege voucher available on luxury weekend dining & stays.',
    read: true,
    createdAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'my-coupons',
    actionText: 'View Voucher',
    metadata: { brand: 'taj' },
  },
  {
    id: 'notif_store_3',
    category: 'rewards',
    type: 'STORE_DEAL',
    title: 'Reward Store Deal: Emirates Skywards Privilege',
    time: '13d ago',
    desc: 'Complimentary cabin upgrade privileges available for select routes.',
    read: true,
    createdAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
    actionScreen: 'mall',
    actionText: 'View Privilege',
    metadata: { brand: 'emirates' },
  },
];

const MOCK_NOTIFICATION_IDS = new Set(INITIAL_NOTIFICATIONS.map((item) => item.id));

function isMockNotificationId(id: string): boolean {
  return MOCK_NOTIFICATION_IDS.has(id);
}

function mergeRealAndMockNotifications(
  serverItems: NotificationItem[],
  cachedItems: NotificationItem[],
): NotificationItem[] {
  const realMap = new Map<string, NotificationItem>();
  for (const item of serverItems) {
    if (!isMockNotificationId(item.id) && !isExcludedWalletNotification(item) && !isNotificationExpired(item)) {
      realMap.set(item.id, item);
    }
  }

  const combined: NotificationItem[] = Array.from(realMap.values()).sort((a, b) => {
    const tsA = a.createdAt ? Date.parse(a.createdAt) : 0;
    const tsB = b.createdAt ? Date.parse(b.createdAt) : 0;
    return tsB - tsA;
  });

  if (INCLUDE_MOCK_NOTIFICATIONS) {
    const cachedById = new Map(cachedItems.map((i) => [i.id, i]));
    for (const mock of INITIAL_NOTIFICATIONS) {
      if (isNotificationExpired(mock)) continue;
      const existing = cachedById.get(mock.id);
      combined.push(existing ? { ...mock, read: existing.read } : mock);
    }
  }

  return combined;
}

const INITIAL_PREFERENCES: NotificationPreferences = {
  billReminders: true,
  mallUpdates: true,
  campaignOffers: true,
};

const defaultContext: NotificationContextType = {
  notifications: INITIAL_NOTIFICATIONS,
  unreadCount: 1,
  hasUnread: true,
  hasUnreadNotifsBadge: true,
  preferences: INITIAL_PREFERENCES,
  markAllRead: () => {},
  markAsRead: () => {},
  deleteNotification: () => {},
  addNotification: () => {},
  updatePreferences: () => {},
  resetNotifications: () => {},
  markNotificationsViewed: () => {},
  refreshNotifications: async () => {},
};

const NotificationContext = createContext<NotificationContextType>(defaultContext);

export function formatRelativeTimeFromIso(iso?: string): string {
  if (!iso) return 'Recently';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  if (days <= 14) return `${days}d ago`;
  return new Date(parsed).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function sanitizeOrderNotification(item: NotificationItem): NotificationItem {
  if (item.category !== 'orders' && !/order\s*#/i.test(item.title)) {
    return item;
  }

  let title = item.title || '';
  let desc = item.desc || '';
  const metaProduct =
    typeof item.metadata?.productTitle === 'string' ? item.metadata.productTitle.trim() : '';

  // Extract product name from desc if formatted as "₹3,299, 1 item • Product Name"
  const bulletMatch = desc.match(/^(.+?)\s*•\s*(.+)$/);
  const extractedProduct = metaProduct || (bulletMatch ? bulletMatch[2].trim() : '');

  if (/^(?:Order|Reward\s*Order)\s*#/i.test(title) || /#order_[a-zA-Z0-9_-]+/i.test(title)) {
    if (/^(?:Order|Reward\s*Order)\s*#/i.test(title.trim())) {
      title = extractedProduct || 'Cikka Mall Order';
      if (bulletMatch && extractedProduct === bulletMatch[2].trim()) {
        desc = `Order placed · ${bulletMatch[1].trim()}`;
      }
    } else {
      title = title
        .replace(/\s*[·\-–]\s*#[a-zA-Z0-9_-]+/g, '')
        .replace(/#order_[a-zA-Z0-9_-]+/gi, '')
        .trim();
      if (extractedProduct && !title.toLowerCase().includes(extractedProduct.toLowerCase())) {
        title = `${title} · ${extractedProduct}`;
      }
    }
  }

  return { ...item, title, desc };
}

function normalizeServerNotification(raw: any): NotificationItem {
  const rawCat = String(raw?.category || raw?.type || 'rewards').toLowerCase();
  const category: NotificationItem['category'] =
    rawCat.includes('bill') || rawCat.includes('payment')
      ? 'bills'
      : rawCat.includes('order') || rawCat.includes('ship') || rawCat.includes('deliver')
      ? 'orders'
      : rawCat.includes('sec') || rawCat.includes('lock') || rawCat.includes('auth')
      ? 'security'
      : 'rewards';

  return sanitizeOrderNotification({
    id: String(raw?.id || `n_${Date.now()}`),
    category,
    type: typeof raw?.type === 'string' ? raw.type : undefined,
    title: String(raw?.title || 'Cikka Update'),
    desc: String(raw?.desc || raw?.message || raw?.body || ''),
    time: typeof raw?.time === 'string' && raw.time ? raw.time : formatRelativeTimeFromIso(raw?.createdAt),
    read: Boolean(raw?.read ?? raw?.isRead),
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : undefined,
    metadata: raw?.metadata && typeof raw.metadata === 'object' ? raw.metadata : undefined,
    actionScreen: typeof raw?.actionScreen === 'string' ? raw.actionScreen : undefined,
    actionParams: raw?.actionParams && typeof raw.actionParams === 'object' ? raw.actionParams : undefined,
    actionText: typeof raw?.actionText === 'string' ? raw.actionText : undefined,
  });
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const { cards } = useCards();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>(INITIAL_PREFERENCES);
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;
  const [isNotifsViewed, setIsNotifsViewed] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const activeUserId = token && user?.id ? user.id : null;
  const activeUserIdRef = useRef<string | null>(activeUserId);
  activeUserIdRef.current = activeUserId;

  const notificationsRef = useRef<NotificationItem[]>(notifications);
  notificationsRef.current = notifications;

  const notifsKey = getUserScopedKey(STORAGE_BASE_KEYS.NOTIFICATIONS, activeUserId);
  const prefsKey = getUserScopedKey(STORAGE_BASE_KEYS.NOTIF_PREFS, activeUserId);
  const viewedKey = getUserScopedKey(STORAGE_BASE_KEYS.NOTIFS_VIEWED, activeUserId);

  const notifsKeyRef = useRef<string | null>(notifsKey);
  notifsKeyRef.current = notifsKey;
  const prefsKeyRef = useRef<string | null>(prefsKey);
  prefsKeyRef.current = prefsKey;
  const viewedKeyRef = useRef<string | null>(viewedKey);
  viewedKeyRef.current = viewedKey;

  const saveNotifications = useCallback(async (items: NotificationItem[], targetKey = notifsKeyRef.current) => {
    if (!targetKey) return;
    try {
      const validItems = items.filter((item) => !isNotificationExpired(item));
      await AsyncStorage.setItem(targetKey, JSON.stringify(validItems));
    } catch (err) {
      console.warn('Failed to save notifications:', err);
    }
  }, []);

  const savePreferences = useCallback(async (prefs: NotificationPreferences, targetKey = prefsKeyRef.current) => {
    if (!targetKey) return;
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(prefs));
    } catch (err) {
      console.warn('Failed to save notification preferences:', err);
    }
  }, []);

  // Sync notifications from authoritative server API and merge with optional mock preview items
  const fetchServerNotifications = useCallback(async () => {
    const requestUserId = activeUserId;
    if (!token || !requestUserId) return;

    const reqNotifsKey = getUserScopedKey(STORAGE_BASE_KEYS.NOTIFICATIONS, requestUserId);
    try {
      const res = await apiRequest<{ success: boolean; data: NotificationItem[]; meta: { unreadCount: number } }>('/user-notifications');
      if (activeUserIdRef.current !== requestUserId) {
        return;
      }
      if (res && res.success && Array.isArray(res.data)) {
        const normalized = res.data
          .map(normalizeServerNotification)
          .filter((item) => !isExcludedWalletNotification(item) && !isNotificationExpired(item));
        const merged = mergeRealAndMockNotifications(normalized, notificationsRef.current);
        // The 30s poll usually returns the same list. Replacing it with a new array would
        // change the context value and re-render every consumer (Home, Profile, Rewards…)
        // even in hidden tabs — so only update when something visible actually changed.
        if (notificationListSignature(merged) !== notificationListSignature(notificationsRef.current)) {
          setNotifications(merged);
          saveNotifications(merged, reqNotifsKey);
        }
      }
    } catch (err) {
      if (!String(err).includes('token') && !String(err).includes('seller') && !String(err).includes('401')) {
        console.warn('[NotificationContext] Failed to fetch server notifications:', err);
      }
    }
  }, [token, activeUserId, saveNotifications]);

  // Fetch authoritative preferences from server
  const fetchServerPreferences = useCallback(async () => {
    const requestUserId = activeUserId;
    if (!token || !requestUserId) return;
    try {
      const res = await apiRequest<{ success: boolean; data?: Partial<NotificationPreferences> }>(
        '/user-notifications/preferences',
      );
      if (activeUserIdRef.current !== requestUserId) return;
      if (res?.success && res.data) {
        const merged = { ...INITIAL_PREFERENCES, ...res.data };
        setPreferences(merged);
        savePreferences(merged, getUserScopedKey(STORAGE_BASE_KEYS.NOTIF_PREFS, requestUserId));
      }
    } catch {
      // Keep local cached preferences
    }
  }, [token, activeUserId, savePreferences]);

  // Upsert live incoming SSE notification into state + storage
  const handleIncomingLiveNotification = useCallback(
    (rawPayload: any) => {
      const normalized = normalizeServerNotification(rawPayload);
      if (isExcludedWalletNotification(normalized) || isNotificationExpired(normalized)) {
        return;
      }
      setIsNotifsViewed(false);
      const targetViewedKey = viewedKeyRef.current;
      if (targetViewedKey) {
        AsyncStorage.setItem(targetViewedKey, 'false').catch(() => {});
      }
      setNotifications((prev) => {
        const withoutDup = prev.filter((item) => item.id !== normalized.id);
        const updated = [normalized, ...withoutDup];
        saveNotifications(updated);
        return updated;
      });
      void presentLocalOSNotification({
        id: normalized.id,
        title: normalized.title,
        body: normalized.desc,
        category: normalized.category,
        screen: normalized.actionScreen,
        params: normalized.actionParams,
        imageUrl: typeof normalized.metadata?.imageUrl === 'string' ? normalized.metadata.imageUrl : undefined,
      });
    },
    [saveNotifications],
  );

  // Reset on sign-out / account switch, load user-scoped cache, and fetch server notifications
  useEffect(() => {
    setNotifications([]);
    setPreferences(INITIAL_PREFERENCES);
    setIsNotifsViewed(false);

    if (!token || !activeUserId || !notifsKey || !prefsKey || !viewedKey) {
      setIsLoaded(true);
      return;
    }

    let isMounted = true;
    setIsLoaded(false);

    (async () => {
      try {
        const [savedNotifs, savedPrefs, savedViewed] = await Promise.all([
          AsyncStorage.getItem(notifsKey),
          AsyncStorage.getItem(prefsKey),
          AsyncStorage.getItem(viewedKey),
        ]);

        if (isMounted && activeUserIdRef.current === activeUserId) {
          const parsedCached = savedNotifs ? JSON.parse(savedNotifs) : [];
          const cachedArr = Array.isArray(parsedCached) ? parsedCached : [];
          const realCached = cachedArr.filter((i) => !isMockNotificationId(i.id));
          const merged = mergeRealAndMockNotifications(realCached, cachedArr).map(sanitizeOrderNotification);
          setNotifications(merged);

          if (savedPrefs) {
            const parsedPrefs = JSON.parse(savedPrefs);
            if (parsedPrefs && typeof parsedPrefs === 'object') {
              setPreferences({ ...INITIAL_PREFERENCES, ...parsedPrefs });
            }
          }
          setIsNotifsViewed(savedViewed === 'true');
          setIsLoaded(true);
        }
      } catch (err) {
        console.warn('Failed to load notifications from storage:', err);
        if (isMounted && activeUserIdRef.current === activeUserId) {
          setIsLoaded(true);
        }
      }
    })();

    fetchServerNotifications();
    fetchServerPreferences();

    return () => {
      isMounted = false;
    };
  }, [token, activeUserId, notifsKey, prefsKey, viewedKey, fetchServerNotifications, fetchServerPreferences]);

  // Sync real Cikka Pay credit cards with backend to generate live BILL_DUE reminders
  useEffect(() => {
    if (!token || !activeUserId || !cards || cards.length === 0) return;
    let cancelled = false;
    const payload = cards.map((c) => ({
      id: c.id,
      bankName: c.bankName,
      name: c.name,
      last4: c.last4,
      dueAmount: c.dueAmount || c.balance,
      dueDate: c.dueDate,
      dueDay: c.dueDay,
      dueMonthIdx: c.dueMonthIdx,
      dueYear: c.dueYear,
      dueText: c.dueText,
    }));

    apiRequest<{ success: boolean; created?: number }>('/user-notifications/sync-card-reminders', {
      method: 'POST',
      body: JSON.stringify({ cards: payload }),
    })
      .then((res) => {
        if (!cancelled && res?.success && (res.created || 0) > 0) {
          fetchServerNotifications();
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [token, activeUserId, cards, fetchServerNotifications]);

  // Register device Expo Push Token for Play Store / App Store / Dev Build OS notifications
  const pushTokenRef = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!token || !activeUserId) {
      if (pushTokenRef.current) {
        const stale = pushTokenRef.current;
        pushTokenRef.current = null;
        void unregisterPushTokenAsync(stale);
      }
      return;
    }

    let cancelled = false;
    registerForPushNotificationsAsync().then((registered) => {
      if (!cancelled && registered) {
        pushTokenRef.current = registered;
      }
    });

    const unsubscribePushReceipts = subscribeToForegroundPushReceipts(() => {
      fetchServerNotifications();
    });

    return () => {
      cancelled = true;
      unsubscribePushReceipts();
    };
  }, [token, activeUserId, fetchServerNotifications]);

  // Real-time SSE stream subscription (Web EventSource + React Native AppState foreground sync)
  useEffect(() => {
    if (!token || !activeUserId) return;

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        fetchServerNotifications();
      }
    });

    let eventSource: any = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    const connectSse = () => {
      if (closed) return;
      if (Platform.OS === 'web' && typeof EventSource !== 'undefined') {
        try {
          const base = getActiveBaseUrl().replace(/\/+$/, '');
          const streamUrl = `${base}/user-notifications/stream?token=${encodeURIComponent(token)}`;
          eventSource = new EventSource(streamUrl);
          eventSource.addEventListener('notification', (event: MessageEvent) => {
            try {
              const payload = JSON.parse(event.data);
              handleIncomingLiveNotification(payload);
            } catch {
              // Ignore malformed event
            }
          });
          eventSource.onerror = () => {
            eventSource?.close();
            eventSource = null;
            if (!closed) {
              reconnectTimer = setTimeout(connectSse, 8000);
            }
          };
        } catch {
          // Ignore EventSource errors
        }
      }
    };

    connectSse();

    // Lightweight background poll fallback on native devices (every 30s while app is active)
    const nativePollInterval =
      Platform.OS !== 'web'
        ? setInterval(() => {
            if (AppState.currentState === 'active') {
              fetchServerNotifications();
            }
          }, 30000)
        : null;

    return () => {
      closed = true;
      appStateSub.remove();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (nativePollInterval) clearInterval(nativePollInterval);
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
    };
  }, [token, activeUserId, fetchServerNotifications, handleIncomingLiveNotification]);

  const markNotificationsViewed = useCallback(() => {
    setIsNotifsViewed(true);
    const targetKey = viewedKeyRef.current;
    if (targetKey) {
      AsyncStorage.setItem(targetKey, 'true').catch(() => {});
    }
  }, []);

  const markAllRead = useCallback(() => {
    setIsNotifsViewed(true);
    const targetKey = viewedKeyRef.current;
    if (targetKey) {
      AsyncStorage.setItem(targetKey, 'true').catch(() => {});
    }
    setNotifications((prev) => {
      const updated = prev.map((item) => ({ ...item, read: true }));
      saveNotifications(updated);
      return updated;
    });
    if (token) {
      apiRequest('/user-notifications/read-all', { method: 'POST' }).catch(() => {});
    }
  }, [token, saveNotifications]);

  const markAsRead = useCallback((id: string) => {
    if (!id) return;
    setNotifications((prev) => {
      const updated = prev.map((item) => (item.id === id ? { ...item, read: true } : item));
      saveNotifications(updated);
      return updated;
    });
    if (token && !isMockNotificationId(id)) {
      apiRequest(`/user-notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
    }
  }, [token, saveNotifications]);

  const deleteNotification = useCallback((id: string) => {
    if (!id) return;
    setNotifications((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveNotifications(updated);
      return updated;
    });
    if (token && !isMockNotificationId(id)) {
      apiRequest(`/user-notifications/${id}`, { method: 'DELETE' }).catch(() => {});
    }
  }, [token, saveNotifications]);

  const addNotification = useCallback((item: Omit<NotificationItem, 'id' | 'read' | 'time'>) => {
    if (isExcludedWalletNotification(item)) {
      return;
    }
    // Respect the Alert Preferences toggles for app-generated updates (e.g. due reminders).
    if (!isNotificationAllowedByPreferences(item, preferencesRef.current)) {
      return;
    }
    setIsNotifsViewed(false);
    const targetKey = viewedKeyRef.current;
    if (targetKey) {
      AsyncStorage.setItem(targetKey, 'false').catch(() => {});
    }
    const newItem: NotificationItem = sanitizeOrderNotification({
      ...item,
      id: `n_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      time: 'Just now',
      createdAt: new Date().toISOString(),
      read: false,
    });
    setNotifications((prev) => {
      const orderNum = String(item.metadata?.orderNumber || '').trim();
      const activePrev = prev.filter((i) => {
        if (isNotificationExpired(i)) return false;
        if (orderNum && String(i.metadata?.orderNumber || '').trim() === orderNum) return false;
        if (i.title === item.title && i.desc === item.desc) return false;
        return true;
      });
      const updated = [newItem, ...activePrev];
      saveNotifications(updated);
      return updated;
    });
    void presentLocalOSNotification({
      id: newItem.id,
      title: newItem.title,
      body: newItem.desc,
      category: newItem.category,
      screen: newItem.actionScreen,
      params: newItem.actionParams,
      imageUrl: typeof newItem.metadata?.imageUrl === 'string' ? newItem.metadata.imageUrl : undefined,
    });
  }, [saveNotifications]);

  // Re-evaluate bill due milestones on app resume and every minute (handles midnight rollover)
  const [milestoneTick, setMilestoneTick] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setMilestoneTick(Date.now()), 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setMilestoneTick(Date.now());
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, []);

  // Local real-time Bill Due Reminder milestones (7, 4, 1, 0 days before due date) without re-calling bill APIs
  useEffect(() => {
    if (!token || !activeUserId || !cards || cards.length === 0) return;
    let cancelled = false;
    const MILESTONES = new Set([7, 4, 1, 0]);
    const milestoneStorageKey = `@cikka_bill_due_milestones_${activeUserId}`;

    (async () => {
      try {
        const raw = await AsyncStorage.getItem(milestoneStorageKey);
        const sentSet = new Set<string>(raw ? JSON.parse(raw) : []);
        let changed = false;

        for (const c of cards) {
          if (cancelled) return;
          const dueNum = parseFloat(String(c.dueAmount || c.balance || '0').replace(/[^0-9.]/g, '')) || 0;
          if (dueNum <= 0) continue;

          const { daysRemaining } = computeCardDueInfo(c);
          if (!MILESTONES.has(daysRemaining)) continue;

          const cycleKey = `${c.id}_${c.dueYear || ''}-${c.dueMonthIdx ?? ''}-${c.dueDay || ''}_d${daysRemaining}`;
          if (sentSet.has(cycleKey)) continue;

          sentSet.add(cycleKey);
          changed = true;

          const amtFormatted = dueNum.toLocaleString('en-IN', { maximumFractionDigits: 2 });
          const bankLabel = c.bankName || c.name || 'Credit Card';
          const duePhrase =
            daysRemaining === 0
              ? 'due today'
              : `due in ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'}`;

          addNotification({
            category: 'bills',
            type: 'BILL_DUE',
            title:
              daysRemaining === 0
                ? `${bankLabel} Bill Due Today`
                : `${bankLabel} Bill Due in ${daysRemaining} ${daysRemaining === 1 ? 'Day' : 'Days'}`,
            desc: `₹${amtFormatted} ${bankLabel} (•••• ${c.last4}) bill is ${duePhrase}.`,
            actionText: 'Pay Bill Now',
            actionScreen: 'pay',
            metadata: {
              type: 'BILL_DUE',
              cardId: c.id,
              bankName: bankLabel,
              last4: c.last4,
              daysRemaining,
            },
          });
        }

        if (changed && !cancelled) {
          await AsyncStorage.setItem(milestoneStorageKey, JSON.stringify(Array.from(sentSet).slice(-100)));
        }
      } catch {
        // Non-fatal
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, activeUserId, cards, milestoneTick, addNotification]);

  const updatePreferences = useCallback((updates: Partial<NotificationPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...updates };
      savePreferences(next);
      return next;
    });
    if (token) {
      apiRequest('/user-notifications/preferences', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }).catch(() => {});
    }
  }, [token, savePreferences]);

  const resetNotifications = useCallback(() => {
    const validInitial = INCLUDE_MOCK_NOTIFICATIONS
      ? INITIAL_NOTIFICATIONS.filter((item) => !isNotificationExpired(item))
      : [];
    setNotifications(validInitial);
    saveNotifications(validInitial);
  }, [saveNotifications]);

  // What the user sees (list + badge) follows the toggles. The full list stays stored, so
  // switching a toggle back on brings those updates back.
  const visibleNotifications = useMemo(
    () => notifications.filter((item) => isNotificationAllowedByPreferences(item, preferences)),
    [notifications, preferences],
  );

  const unreadCount = useMemo(() => {
    return visibleNotifications.filter((item) => !item.read && !isNotificationExpired(item)).length;
  }, [visibleNotifications]);

  const hasUnread = unreadCount > 0;
  const hasUnreadNotifsBadge = hasUnread;

  const value = useMemo(
    () => ({
      notifications: visibleNotifications,
      unreadCount,
      hasUnread,
      hasUnreadNotifsBadge,
      preferences,
      markAllRead,
      markAsRead,
      deleteNotification,
      addNotification,
      updatePreferences,
      resetNotifications,
      markNotificationsViewed,
      refreshNotifications: fetchServerNotifications,
    }),
    [
      visibleNotifications,
      unreadCount,
      hasUnread,
      hasUnreadNotifsBadge,
      preferences,
      markAllRead,
      markAsRead,
      deleteNotification,
      addNotification,
      updatePreferences,
      resetNotifications,
      markNotificationsViewed,
      fetchServerNotifications,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export const useNotifications = (): NotificationContextType => {
  return useContext(NotificationContext);
};

export default NotificationContext;
