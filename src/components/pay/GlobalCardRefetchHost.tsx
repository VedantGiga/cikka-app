import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useCards, type AppCardItem } from '@/context/CardContext';
import { useNotifications } from '@/context/NotificationContext';
import {
  claimDueReminderMilestone,
  computeRemainingDaysForCard,
  refetchCardFromSetu,
  subscribeCardRefetchRequests,
  type CardRefetchReason,
} from '@/services/cardRefetch.service';

import { runTryAsync } from '@/utils/tryFlow';
/**
 * Invisible host mounted in RootLayout that runs app-triggered Setu card bill refetches:
 * - Cikka Mall purchase (same card only)
 * - Rewards Store redemption (same card only)
 * - Due-date reminder milestones (7, 4, 1, 0 days)
 * - App open / foreground return (throttled per card)
 */
export function GlobalCardRefetchHost() {
  const { token, user } = useAuth();
  const { cards, updateCard } = useCards();
  const { addNotification } = useNotifications();

  const cardsRef = useRef<AppCardItem[]>(cards);
  cardsRef.current = cards;
  const inFlightRef = useRef<Set<string>>(new Set());

  const phone = (user?.phone || '').replace(/\D/g, '').slice(-10);

  const runRefetchForCard = async (card: AppCardItem, reason: CardRefetchReason) => {
    if (!token || inFlightRef.current.has(card.id)) return;
    inFlightRef.current.add(card.id);
    return await runTryAsync(async () => {
      const updates = await refetchCardFromSetu(card, phone, reason);
      if (updates) {
        await updateCard(card.id, updates);
      }
      return updates;
    }, null, async () => {
      inFlightRef.current.delete(card.id);
    });
  };

  const evaluateDueRemindersAndRefetch = async () => {
    if (!token || cardsRef.current.length === 0) return;

    for (const card of cardsRef.current) {
      const remainingDays = computeRemainingDaysForCard(card);
      if (remainingDays !== null && [7, 4, 1, 0].includes(remainingDays)) {
        const claimed = await claimDueReminderMilestone(card, remainingDays);
        if (claimed) {
          const updates = await runRefetchForCard(card, 'REMINDER_MILESTONE');
          const dueStr = updates?.dueAmount || card.dueAmount || card.balance || '₹0.00';
          const dueNum = parseFloat(String(dueStr).replace(/[^0-9.]/g, '')) || 0;
          if (dueNum > 0) {
            const whenText =
              remainingDays === 0
                ? 'is due today'
                : remainingDays === 1
                  ? 'is due tomorrow'
                  : `is due in ${remainingDays} days`;
            addNotification({
              category: 'bills',
              type: 'DUE_REMINDER',
              title: `${card.name} Bill Reminder`,
              desc: `${dueStr} ${card.name} bill ${whenText}`,
              actionText: 'Pay Now',
            });
          }
          continue;
        }
      }

      // App-open / foreground refresh (respects 15m per-card cooldown)
      await runRefetchForCard(card, 'APP_OPEN');
    }
  };

  // Run on initial card load & on app foreground transitions
  useEffect(() => {
    if (!token || cards.length === 0) return;
    evaluateDueRemindersAndRefetch().catch(() => {});
  }, [token, cards.length]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && token) {
        evaluateDueRemindersAndRefetch().catch(() => {});
      }
    });
    return () => sub.remove();
  }, [token, phone]);

  // Listen for targeted same-card refetch events (Mall Purchase, Rewards Redemption)
  useEffect(() => {
    return subscribeCardRefetchRequests(async (target) => {
      if (!token) return;
      const targetLast4 = (target.last4 || '').replace(/\D/g, '').slice(-4);
      const targetBank = (target.bankName || '').toLowerCase().trim();

      const matched = cardsRef.current.find((c) => {
        if (target.cardId && c.id === target.cardId) return true;
        const cLast4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
        if (!targetLast4 || cLast4 !== targetLast4) return false;
        if (!targetBank) return true;
        const cBank = (c.bankName || c.name || '').toLowerCase();
        return cBank.includes(targetBank.split(/\s+/)[0] || '');
      });

      if (matched) {
        await runRefetchForCard(matched, target.reason);
      }
    });
  }, [token, phone]);

  return null;
}

