import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import type * as NotificationsTypes from 'expo-notifications';
import { apiRequest } from '@/api/client';
import {
  computeDueReminders,
  DUE_REMINDER_MILESTONES,
  dueReminderId,
  dueReminderText,
  reminderAmount,
  type ReminderCardLike,
} from '@/services/dueReminders';

let handlerConfigured = false;
const presentedNotificationIds = new Set<string>();

export interface PushTapPayload {
  notificationId?: string;
  category?: string;
  screen?: string;
  params?: Record<string, any>;
}

function isExpoGoAndroid(): boolean {
  if (Platform.OS !== 'android') return false;
  const execEnv = (Constants as any)?.executionEnvironment;
  const appOwnership = (Constants as any)?.appOwnership;
  return execEnv === 'storeClient' || appOwnership === 'expo';
}

type LocalNotificationsSlice = Pick<
  typeof NotificationsTypes,
  | 'setNotificationHandler'
  | 'setNotificationChannelAsync'
  | 'getPermissionsAsync'
  | 'requestPermissionsAsync'
  | 'scheduleNotificationAsync'
  | 'cancelScheduledNotificationAsync'
  | 'getAllScheduledNotificationsAsync'
  | 'addNotificationReceivedListener'
  | 'addNotificationResponseReceivedListener'
  | 'getLastNotificationResponseAsync'
  | 'AndroidImportance'
>;

/**
 * Loads only the local OS notification submodules when running inside Android Expo Go
 * (avoiding `DevicePushTokenAutoRegistration.fx` which logs a red-box error in SDK 53+ Expo Go),
 * while loading the full `expo-notifications` package in Dev Builds, Play Store, and iOS.
 */
function getLocalNotificationsModule(): LocalNotificationsSlice | null {
  if (Platform.OS === 'web') return null;

  if (!isExpoGoAndroid()) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return require('expo-notifications') as typeof NotificationsTypes;
    } catch {
      return null;
    }
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const handlerMod = require('expo-notifications/build/NotificationsHandler');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const channelMod = require('expo-notifications/build/setNotificationChannelAsync');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const permMod = require('expo-notifications/build/NotificationPermissions');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const schedMod = require('expo-notifications/build/scheduleNotificationAsync');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const cancelMod = require('expo-notifications/build/cancelScheduledNotificationAsync');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const listMod = require('expo-notifications/build/getAllScheduledNotificationsAsync');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const emitterMod = require('expo-notifications/build/NotificationsEmitter');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const channelTypes = require('expo-notifications/build/NotificationChannelManager.types');

    return {
      setNotificationHandler: handlerMod.setNotificationHandler,
      setNotificationChannelAsync: channelMod.default,
      getPermissionsAsync: permMod.getPermissionsAsync,
      requestPermissionsAsync: permMod.requestPermissionsAsync,
      scheduleNotificationAsync: schedMod.default,
      cancelScheduledNotificationAsync: cancelMod.default,
      getAllScheduledNotificationsAsync: listMod.default,
      addNotificationReceivedListener: emitterMod.addNotificationReceivedListener,
      addNotificationResponseReceivedListener: emitterMod.addNotificationResponseReceivedListener,
      getLastNotificationResponseAsync: emitterMod.getLastNotificationResponseAsync,
      AndroidImportance: channelTypes.AndroidImportance,
    };
  } catch {
    return null;
  }
}

function getFullNotificationsModule(): typeof NotificationsTypes | null {
  if (Platform.OS === 'web' || isExpoGoAndroid()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications') as typeof NotificationsTypes;
  } catch {
    return null;
  }
}

export async function sendLocalCardNotification(
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<void> {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data ?? { screen: 'pay' },
      },
      trigger: null,
    });
  } catch {
    // Non-blocking
  }
}

/**
 * Cancel every pending due reminder of a card: the stable ids (due_<cardId>_<milestone>) AND any legacy
 * BILL_DUE reminder scheduled for it by older app versions. Never prompts, never throws.
 */
export async function cancelCardDueReminders(cardId: string): Promise<void> {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications || !cardId) return;
  try {
    for (const m of DUE_REMINDER_MILESTONES) {
      await Notifications.cancelScheduledNotificationAsync(dueReminderId(cardId, m)).catch(() => {});
    }
    const pending = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of pending || []) {
      const d: any = n?.content?.data;
      if (d?.type === 'BILL_DUE' && d?.cardId === cardId && n.identifier) {
        await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {});
      }
    }
  } catch {
    // Non-blocking
  }
}

/**
 * (Re)schedule the local due reminders of one card: 10, 7, 5, 3, 2, 1 days before the due date at 09:00,
 * future times only, none if the bill is paid. Idempotent (cancels the card's pending reminders first).
 * Local only: it never fetches a bill and never asks for notification permission.
 */
export async function scheduleCardDueReminders(card: ReminderCardLike & {
  bankName?: string;
  name?: string;
  last4: string;
}): Promise<void> {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications) return;

  await cancelCardDueReminders(card.id);
  const reminders = computeDueReminders(card);
  if (reminders.length === 0) return;

  configureForegroundNotificationHandler();
  await ensureAndroidNotificationChannels();
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
  } catch {
    return;
  }

  const label = card.bankName || card.name || 'Credit Card';
  const amount = reminderAmount(card);
  for (const r of reminders) {
    const text = dueReminderText(label, card.last4, amount, r.milestone);
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: {
          title: text.title,
          body: text.body,
          sound: 'default',
          data: { screen: 'pay', cardId: card.id, type: 'BILL_DUE', daysBefore: r.milestone },
          ...(Platform.OS === 'android' ? { channelId: 'bills' } : {}),
        },
        trigger: {
          type: (Notifications as any).SchedulableTriggerInputTypes?.DATE ?? 'date',
          date: r.at,
        } as any,
      });
    } catch {
      // Non-blocking
    }
  }
}

export function configureForegroundNotificationHandler() {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications || handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const Notifications = getLocalNotificationsModule();
  if (!Notifications) return;

  try {
    await Promise.all([
      Notifications.setNotificationChannelAsync('default', {
        name: 'General Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#7c3aed',
        sound: 'default',
      }),
      Notifications.setNotificationChannelAsync('orders', {
        name: 'Orders & Delivery',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#7c3aed',
        sound: 'default',
      }),
      Notifications.setNotificationChannelAsync('bills', {
        name: 'Credit Card & Bill Reminders',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#7c3aed',
        sound: 'default',
      }),
      Notifications.setNotificationChannelAsync('deals', {
        name: 'Deals & Drops',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: '#7c3aed',
        sound: 'default',
      }),
    ]);
  } catch {
    // Non-fatal on unsupported environments
  }
}

function resolveChannelId(category?: string): string {
  const norm = String(category || '').toLowerCase();
  if (norm === 'orders') return 'orders';
  if (norm === 'bills') return 'bills';
  if (norm === 'rewards' || norm === 'deals') return 'deals';
  return 'default';
}

/**
 * Requests OS notification permission & creates Android channels (in BOTH Expo Go and Dev/Play Store),
 * and registers the Expo Push Token with cikka-backend when running in Dev Build / Play Store / App Store.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  const localNotifs = getLocalNotificationsModule();
  if (!localNotifs) return null;

  configureForegroundNotificationHandler();
  await ensureAndroidNotificationChannels();

  try {
    const { status: existingStatus } = await localNotifs.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await localNotifs.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    // Remote Expo Push Token is only fetched outside Android Expo Go
    const fullNotifs = getFullNotificationsModule();
    if (!fullNotifs || !Device.isDevice) {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId;

    if (!projectId) {
      return null;
    }

    const tokenRes = await fullNotifs.getExpoPushTokenAsync({ projectId });
    const pushToken = tokenRes?.data;
    if (!pushToken) return null;

    await apiRequest('/user-notifications/push-token', {
      method: 'POST',
      body: JSON.stringify({
        token: pushToken,
        platform: Platform.OS,
        deviceId: Device.modelName || undefined,
      }),
    }).catch(() => {});

    return pushToken;
  } catch {
    return null;
  }
}

export async function unregisterPushTokenAsync(pushToken: string | null): Promise<void> {
  if (!pushToken || Platform.OS === 'web') return;
  await apiRequest('/user-notifications/push-token', {
    method: 'DELETE',
    body: JSON.stringify({ token: pushToken }),
  }).catch(() => {});
}

export function markPushNotificationPresented(notificationId?: string) {
  if (notificationId) {
    presentedNotificationIds.add(String(notificationId));
  }
}

/**
 * Shows an OS notification-bar alert when a notification is created or arrives via SSE
 * (works in Expo Go, Dev Build, Play Store, and App Store).
 */
export async function presentLocalOSNotification(input: {
  id: string;
  title: string;
  body: string;
  category?: string;
  screen?: string;
  params?: Record<string, any>;
  imageUrl?: string;
}): Promise<void> {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications) return;
  if (!input.id || presentedNotificationIds.has(input.id)) return;
  presentedNotificationIds.add(input.id);

  configureForegroundNotificationHandler();
  await ensureAndroidNotificationChannels();

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    const channelId = resolveChannelId(input.category);
    const validImageUrl =
      typeof input.imageUrl === 'string' && /^https?:\/\//i.test(input.imageUrl)
        ? input.imageUrl
        : undefined;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: input.title,
        body: input.body,
        sound: 'default',
        color: '#000000',
        data: {
          notificationId: input.id,
          category: input.category,
          screen: input.screen || 'notifications',
          params: input.params,
          ...(validImageUrl ? { imageUrl: validImageUrl } : {}),
        },
        ...(Platform.OS === 'ios' && validImageUrl
          ? { attachments: [{ identifier: 'product-image', url: validImageUrl, type: 'public.jpeg' }] }
          : {}),
        ...(Platform.OS === 'android' ? { channelId } : {}),
      },
      trigger: null,
    });
  } catch {
    // Non-fatal
  }
}

/**
 * Listens for foreground OS push notifications so SSE doesn't duplicate them.
 */
export function subscribeToForegroundPushReceipts(
  onReceive: (notificationId?: string) => void,
): () => void {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications) return () => {};

  const sub = Notifications.addNotificationReceivedListener((event) => {
    const notifId = (event?.request?.content?.data as any)?.notificationId;
    if (notifId) {
      markPushNotificationPresented(String(notifId));
    }
    onReceive(notifId ? String(notifId) : undefined);
  });

  return () => {
    sub.remove();
  };
}

/**
 * Listens for OS notification taps (both warm state and cold-start from killed state).
 */
export function subscribeToNotificationTaps(
  onTap: (payload: PushTapPayload) => void,
): () => void {
  const Notifications = getLocalNotificationsModule();
  if (!Notifications) return () => {};

  configureForegroundNotificationHandler();

  const handleResponse = (response: NotificationsTypes.NotificationResponse | null | undefined) => {
    const data = response?.notification?.request?.content?.data as PushTapPayload | undefined;
    if (!data) return;
    onTap({
      notificationId: data.notificationId,
      category: data.category,
      screen: data.screen,
      params: data.params,
    });
  };

  // Cold-start tap check
  Notifications.getLastNotificationResponseAsync()
    .then((last) => {
      if (last) handleResponse(last);
    })
    .catch(() => {});

  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    handleResponse(response);
  });

  return () => {
    sub.remove();
  };
}
