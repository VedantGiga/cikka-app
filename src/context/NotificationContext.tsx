import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';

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

function formatRelativeTimeFromIso(iso?: string): string {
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

  return {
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
  };
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences>(INITIAL_PREFERENCES);
  const [isNotifsViewed, setIsNotifsViewed] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const activeUserId = token && user?.id ? user.id : null;
  const activeUserIdRef = useRef<string | null>(activeUserId);
  activeUserIdRef.current = activeUserId;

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

  // Sync notifications from authoritative server API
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
        if (normalized.length > 0) {
          setNotifications(normalized);
          saveNotifications(normalized, reqNotifsKey);
        } else if (res.data.length > 0) {
          // Server only had wallet points/cashback rows; keep non-wallet defaults instead
          const validInitial = INITIAL_NOTIFICATIONS.filter((item) => !isNotificationExpired(item));
          setNotifications(validInitial);
          saveNotifications(validInitial, reqNotifsKey);
        }
      }
    } catch (err) {
      if (!String(err).includes('token') && !String(err).includes('seller') && !String(err).includes('401')) {
        console.warn('[NotificationContext] Failed to fetch server notifications:', err);
      }
    }
  }, [token, activeUserId, saveNotifications]);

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
          const validInitial = INITIAL_NOTIFICATIONS.filter((item) => !isNotificationExpired(item));

          if (savedNotifs) {
            const parsed = JSON.parse(savedNotifs);
            const filtered = Array.isArray(parsed)
              ? parsed.filter((item) => !isExcludedWalletNotification(item) && !isNotificationExpired(item))
              : [];

            // Merge any missing initial notifications so users receive latest sections
            const existingIds = new Set(filtered.map((item) => item.id));
            const merged = [...filtered];
            for (const initial of validInitial) {
              if (!existingIds.has(initial.id)) {
                merged.push(initial);
              }
            }

            setNotifications(merged.length > 0 ? merged : validInitial);
          } else {
            setNotifications(validInitial);
          }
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

    return () => {
      isMounted = false;
    };
  }, [token, activeUserId, notifsKey, prefsKey, viewedKey, fetchServerNotifications]);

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
    if (token) {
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
    if (token) {
      apiRequest(`/user-notifications/${id}`, { method: 'DELETE' }).catch(() => {});
    }
  }, [token, saveNotifications]);

  const addNotification = useCallback((item: Omit<NotificationItem, 'id' | 'read' | 'time'>) => {
    if (isExcludedWalletNotification(item)) {
      return;
    }
    setIsNotifsViewed(false);
    const targetKey = viewedKeyRef.current;
    if (targetKey) {
      AsyncStorage.setItem(targetKey, 'false').catch(() => {});
    }
    const newItem: NotificationItem = {
      ...item,
      id: `n_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      time: 'Just now',
      createdAt: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => {
      const activePrev = prev.filter((i) => !isNotificationExpired(i));
      const updated = [newItem, ...activePrev];
      saveNotifications(updated);
      return updated;
    });
  }, [saveNotifications]);

  const updatePreferences = useCallback((updates: Partial<NotificationPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...updates };
      savePreferences(next);
      return next;
    });
  }, [savePreferences]);

  const resetNotifications = useCallback(() => {
    const validInitial = INITIAL_NOTIFICATIONS.filter((item) => !isNotificationExpired(item));
    setNotifications(validInitial);
    saveNotifications(validInitial);
  }, [saveNotifications]);

  const unreadCount = useMemo(() => {
    return notifications.filter((item) => !item.read && !isNotificationExpired(item)).length;
  }, [notifications]);

  const hasUnread = unreadCount > 0;
  const hasUnreadNotifsBadge = hasUnread && !isNotifsViewed;

  const value = useMemo(
    () => ({
      notifications,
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
      notifications,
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
