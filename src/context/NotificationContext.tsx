import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';

export interface NotificationItem {
  id: string;
  category: 'bills' | 'rewards' | 'security';
  title: string;
  time: string;
  desc: string;
  read: boolean;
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

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    category: 'bills',
    title: 'Upcoming Bill Due',
    time: '10m ago',
    desc: 'HDFC Regalia bill of ₹45,230.50 is due in 4 days (19 Sep). Pay today to unlock 450 CI coins.',
    read: false,
  },
  {
    id: 'n2',
    category: 'rewards',
    title: '1,250 CI Points Credited',
    time: '2h ago',
    desc: 'Your rewards from the recent luxury dining transaction have been credited to your wallet.',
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
    desc: 'Pre-reserve on Cikka Mall with 0% EMI and 5X CI coin multipliers.',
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
  unreadCount: 2,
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
};

const NotificationContext = createContext<NotificationContextType>(defaultContext);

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
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        setNotifications(res.data);
        saveNotifications(res.data, reqNotifsKey);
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
            setNotifications(Array.isArray(parsed) ? parsed : INITIAL_NOTIFICATIONS);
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
