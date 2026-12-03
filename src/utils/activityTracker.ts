import { Platform } from 'react-native';
import { apiRequest } from '@/api/client';

export interface ActivityEventInput {
  screen: string;
  action: string;
  metadata?: Record<string, any>;
}

const queue: ActivityEventInput[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;

async function flushQueue() {
  if (isFlushing || queue.length === 0) return;
  isFlushing = true;
  const batch = queue.splice(0, 20);
  try {
    await apiRequest('/support/activity', {
      method: 'POST',
      body: JSON.stringify({
        events: batch.map((ev) => ({
          ...ev,
          deviceOs: Platform.OS,
        })),
      }),
    });
  } catch {
    // Non-fatal: drop silently if offline or unauthenticated
  } finally {
    isFlushing = false;
    if (queue.length > 0 && !flushTimer) {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        flushQueue();
      }, 3000);
    }
  }
}

/**
 * Records a user screen visit or in-app action for the Cikka Support CRM timeline.
 */
export function trackUserActivity(screen: string, action: string, metadata?: Record<string, any>) {
  if (!screen || !action) return;
  queue.push({ screen, action, metadata });
  if (queue.length >= 10) {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    void flushQueue();
  } else if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushTimer = null;
      void flushQueue();
    }, 3000);
  }
}

