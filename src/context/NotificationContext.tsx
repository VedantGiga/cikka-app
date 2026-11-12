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
  const category = String(item?.category || '').trim().toLowerCase();
  if (category === 'orders' || category === 'order') {
    return true;
  }
  const screen = String(item?.metadata?.screen || '').trim().toLowerCase();
  if (screen === 'orders') {
    return true;
  }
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
    /^(?:reward\s+)?order\s+(?:confirmed|dispatched|shipped|delivered|cancelled)|^out\s+for\s+delivery/i.test(title) ||
    /ci\s*points?\s*(?:credited|earned|added|redeemed|restored)/i.test(title) ||
    /^\s*\+?[\d,]+\s*ci\s*points?\b/i.test(title) ||
    /cashback\s*(?:credited|earned|applied|withdrawal)/i.test(title) ||
    /^\s*₹[\d,.]+\s*(?:cashback|cash\s*applied)\b/i.test(title) ||
    /^cikka\s+(?:mall|pay)\s+(?:ci\s+points|cashback)/i.test(desc)
  );
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    category: 'bills',
    title: 'Upcoming Bill Due',
    time: '10m ago',
    desc: 'HDFC Regalia bill of ₹45,230.50 is due in 4 days (19 Sep). Tap to settle on time.',
    read: false,
  },
  {
    id: 'n3',
    category: 'security',
    title: 'Security Verified',
    time: 'Yesterday',
    desc: '256-bit bank encrypted card verification channel is active and protected.',
    read: true,
  },
  {
    id: 'n4',
    category: 'rewards',
    title: 'Exclusive Access: iPhone 16 Pro',
    time: '1d ago',
    desc: 'Pre-reserve on Cikka Mall with 0% EMI and exclusive member pricing.',
    read: true,
  },
  {
    id: 'n5',
    category: 'bills',
    title: 'Payment Received: SBI Card',
    time: '2d ago',
    desc: '₹19,800.00 bill settlement successfully processed via UPI.',
    read: true,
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
  if (days < 7) return `${days}d ago`;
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
      await AsyncStorage.setItem(targetKey, JSON.stringify(items));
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
          .filter((item) => !isExcludedWalletNotification(item));
        if (normalized.length > 0) {
          setNotifications(normalized);
          saveNotifications(normalized, reqNotifsKey);
        } else if (res.data.length > 0) {
          // Server only had wallet points/cashback rows; keep non-wallet defaults instead
          setNotifications(INITIAL_NOTIFICATIONS);
          saveNotifications(INITIAL_NOTIFICATIONS, reqNotifsKey);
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
          if (savedNotifs) {
            const parsed = JSON.parse(savedNotifs);
            const filtered = Array.isArray(parsed)
              ? parsed.filter((item) => !isExcludedWalletNotification(item))
              : INITIAL_NOTIFICATIONS;
            setNotifications(filtered.length > 0 ? filtered : INITIAL_NOTIFICATIONS);
          } else {
            setNotifications(INITIAL_NOTIFICATIONS);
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
      read: false,
    };
    setNotifications((prev) => {
      const updated = [newItem, ...prev];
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
    setNotifications(INITIAL_NOTIFICATIONS);
    saveNotifications(INITIAL_NOTIFICATIONS);
  }, [saveNotifications]);

  const unreadCount = useMemo(() => {
    return notifications.filter((item) => !item.read).length;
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
