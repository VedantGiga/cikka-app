import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchCardBill, type FetchCardBillResponse } from '@/api/billpay';
import { getBillerForBank } from '@/constants/bankBillerMap';
import type { AppCardItem } from '@/context/CardContext';

export type CardRefetchReason =
  | 'MALL_PURCHASE'
  | 'REWARD_REDEMPTION'
  | 'REMINDER_MILESTONE'
  | 'APP_OPEN';

export interface CardRefetchTarget {
  cardId?: string;
  last4?: string;
  bankName?: string;
  reason: CardRefetchReason;
}

const REFETCH_META_KEY = '@cikka_card_refetch_meta_v1';
const REMINDER_SENT_KEY = '@cikka_due_reminders_sent_v1';
const APP_OPEN_COOLDOWN_MS = 15 * 60 * 1000;
const REMINDER_MILESTONES = new Set([7, 4, 1, 0]);

type RefetchListener = (target: CardRefetchTarget) => void;
const listeners = new Set<RefetchListener>();

export function requestCardRefetch(target: CardRefetchTarget): void {
  listeners.forEach((fn) => {
    try {
      fn(target);
    } catch {}
  });
}

export function subscribeCardRefetchRequests(fn: RefetchListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function parseIndianBankDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const d = new Date(
      parseInt(dmyMatch[3], 10),
      parseInt(dmyMatch[2], 10) - 1,
      parseInt(dmyMatch[1], 10)
    );
    if (!Number.isNaN(d.getTime())) return d;
  }
  const dMonYMatch = trimmed.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,9})[\s\-]+(\d{4})$/);
  if (dMonYMatch) {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const mIdx = months.indexOf(dMonYMatch[2].slice(0, 3).toLowerCase());
    if (mIdx !== -1) {
      const d = new Date(parseInt(dMonYMatch[3], 10), mIdx, parseInt(dMonYMatch[1], 10));
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  return null;
}

export function formatBillResponseToCardUpdates(res: FetchCardBillResponse): Partial<AppCardItem> | null {
  if (res.status === 'NO_BILL_DUE') {
    return {
      dueAmount: '₹0.00',
      balance: '₹0.00',
      minDue: '₹0.00',
      dueText: 'No dues pending',
    };
  }
  if (res.status !== 'SUCCESS' || !res.billAmount) return null;

  let cleanAmt = String(res.billAmount).replace(/₹/g, '').replace(/,/g, '').trim();
  let numAmt = parseFloat(cleanAmt);
  if (/^[0-9]+$/.test(cleanAmt) && !cleanAmt.includes('.') && numAmt > 10000) {
    numAmt = numAmt / 100;
  }
  const formattedDue =
    !Number.isNaN(numAmt) && numAmt >= 0
      ? `₹${numAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : cleanAmt.startsWith('₹')
        ? cleanAmt
        : `₹${cleanAmt}`;

  let formattedMinDue = '₹0.00';
  if (res.minDue) {
    let cleanMin = String(res.minDue).replace(/₹/g, '').replace(/,/g, '').trim();
    let numMin = parseFloat(cleanMin);
    if (!Number.isNaN(numMin) && !Number.isNaN(numAmt) && numMin > numAmt && /^[0-9]+$/.test(cleanMin)) {
      numMin = numMin / 100;
    }
    if (!Number.isNaN(numMin) && numMin > 0) {
      formattedMinDue = `₹${numMin.toLocaleString('en-IN', {
        minimumFractionDigits: numMin % 1 !== 0 ? 2 : 0,
        maximumFractionDigits: 2,
      })}`;
    }
  }

  let parsedDueDate = new Date();
  parsedDueDate.setDate(parsedDueDate.getDate() + 25);
  let dueText = numAmt === 0 ? 'No dues pending' : 'in 25 days';

  if (res.dueDate) {
    const d = parseIndianBankDate(res.dueDate);
    if (d) {
      parsedDueDate = d;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const target = new Date(d);
      target.setHours(0, 0, 0, 0);
      const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (numAmt === 0) dueText = 'No dues pending';
      else if (diffDays > 1) dueText = `in ${diffDays} days`;
      else if (diffDays === 1) dueText = 'Due tomorrow';
      else if (diffDays === 0) dueText = 'Due today';
      else dueText = `${Math.abs(diffDays)} days overdue`;
    }
  }

  return {
    ...(res.customerName ? { cardholder: res.customerName.toUpperCase() } : {}),
    dueAmount: formattedDue,
    balance: formattedDue,
    minDue: formattedMinDue,
    dueDate: parsedDueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    dueText,
    dueDay: parsedDueDate.getDate(),
    dueMonthIdx: parsedDueDate.getMonth(),
    dueYear: parsedDueDate.getFullYear(),
  };
}

export async function shouldRefetchCard(cardId: string, reason: CardRefetchReason): Promise<boolean> {
  if (reason !== 'APP_OPEN') return true;
  try {
    const raw = await AsyncStorage.getItem(REFETCH_META_KEY);
    const meta: Record<string, number> = raw ? JSON.parse(raw) : {};
    const lastAt = Number(meta[cardId] || 0);
    return Date.now() - lastAt >= APP_OPEN_COOLDOWN_MS;
  } catch {
    return true;
  }
}

async function markCardRefetched(cardId: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(REFETCH_META_KEY);
    const meta: Record<string, number> = raw ? JSON.parse(raw) : {};
    meta[cardId] = Date.now();
    await AsyncStorage.setItem(REFETCH_META_KEY, JSON.stringify(meta));
  } catch {}
}

export async function refetchCardFromSetu(
  card: AppCardItem,
  mobileNumber: string,
  reason: CardRefetchReason
): Promise<Partial<AppCardItem> | null> {
  const allowed = await shouldRefetchCard(card.id, reason);
  if (!allowed) return null;

  const cleanLast4 = (card.last4 || '').replace(/\D/g, '').slice(-4);
  if (!cleanLast4) return null;

  const bankMeta = getBillerForBank(String(card.bankType || card.bankName || card.name || card.id));
  if (!bankMeta?.billerId) return null;

  await markCardRefetched(card.id);
  try {
    const res = await fetchCardBill({
      billerId: bankMeta.billerId,
      last4: cleanLast4,
      mobileNumber: mobileNumber || undefined,
    });
    return formatBillResponseToCardUpdates(res);
  } catch {
    return null;
  }
}

export function computeRemainingDaysForCard(card: AppCardItem): number | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (card.dueDate) {
    const d = parseIndianBankDate(card.dueDate);
    if (d) {
      d.setHours(0, 0, 0, 0);
      return Math.round((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }
  }
  if (typeof card.dueDay === 'number' && typeof card.dueMonthIdx === 'number' && typeof card.dueYear === 'number') {
    const d = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
    d.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }
  return null;
}

export async function claimDueReminderMilestone(card: AppCardItem, remainingDays: number): Promise<boolean> {
  if (!REMINDER_MILESTONES.has(remainingDays)) return false;
  try {
    const raw = await AsyncStorage.getItem(REMINDER_SENT_KEY);
    const sent: Record<string, boolean> = raw ? JSON.parse(raw) : {};
    const cycleKey = `${card.id}_${card.dueDate || `${card.dueDay}-${card.dueMonthIdx}-${card.dueYear}`}_d${remainingDays}`;
    if (sent[cycleKey]) return false;
    sent[cycleKey] = true;
    await AsyncStorage.setItem(REMINDER_SENT_KEY, JSON.stringify(sent));
    return true;
  } catch {
    return false;
  }
}

