/**
 * Pure due-reminder rules (no React Native / expo imports, safe to import anywhere and to unit-test).
 * Reminders never trigger a bill fetch.
 */
export const DUE_REMINDER_MILESTONES = [10, 7, 5, 3, 2, 1] as const;
export const DUE_REMINDER_HOUR = 9; // 09:00 local time

export interface ReminderCardLike {
  id: string;
  billAmount?: number;
  minDueAmount?: number;
  dueAmount?: string;
  balance?: string;
  dueDateIso?: string;
  dueYear?: number;
  dueMonthIdx?: number;
  dueDay?: number;
  lastFetchedAt?: string;
  lastPaidAt?: string;
  localPaidAt?: string;
}

const ms = (iso?: string): number => {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isFinite(t) ? t : NaN;
};

/** Due date as a LOCAL calendar date (date-only ISO never drifts by timezone). */
export function reminderDueDate(card: Pick<ReminderCardLike, 'dueDateIso' | 'dueYear' | 'dueMonthIdx' | 'dueDay'>): Date | null {
  const iso = card.dueDateIso;
  if (iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const d = new Date(iso);
    if (!Number.isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  if (typeof card.dueYear === 'number' && card.dueYear > 0 && typeof card.dueMonthIdx === 'number' && typeof card.dueDay === 'number') {
    return new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
  }
  return null;
}

/** Current unpaid amount in rupees (numeric field first, legacy formatted string as fallback). */
export function reminderAmount(card: Pick<ReminderCardLike, 'billAmount' | 'dueAmount' | 'balance'>): number {
  if (typeof card.billAmount === 'number') return Math.max(0, card.billAmount);
  return parseFloat(String(card.dueAmount || card.balance || '0').replace(/[^0-9.]/g, '')) || 0;
}

/** Bill already paid: nothing owed, or a payment landed after the bill was fetched (server or local marker). */
export function isBillPaidForReminders(card: ReminderCardLike): boolean {
  if (reminderAmount(card) <= 0) return true;
  const fetched = ms(card.lastFetchedAt);
  for (const paid of [ms(card.lastPaidAt), ms(card.localPaidAt)]) {
    if (Number.isFinite(paid) && (!Number.isFinite(fetched) || paid >= fetched)) return true;
  }
  return false;
}

export const dueReminderId = (cardId: string, milestone: number): string => `due_${cardId}_${milestone}`;

export interface DueReminder { milestone: number; at: Date; id: string }

/** Reminders to schedule: 09:00 local, `milestone` days before the due date, future only, none if paid / no due date. */
export function computeDueReminders(card: ReminderCardLike, now: Date = new Date()): DueReminder[] {
  if (isBillPaidForReminders(card)) return [];
  const due = reminderDueDate(card);
  if (!due) return [];
  const out: DueReminder[] = [];
  for (const milestone of DUE_REMINDER_MILESTONES) {
    const at = new Date(due.getFullYear(), due.getMonth(), due.getDate() - milestone, DUE_REMINDER_HOUR, 0, 0, 0);
    if (at.getTime() > now.getTime()) out.push({ milestone, at, id: dueReminderId(card.id, milestone) });
  }
  return out;
}

/** In-app: whole days left today when it is a milestone day and the bill is unpaid, else null. */
export function dueMilestoneToday(card: ReminderCardLike, now: Date = new Date()): number | null {
  if (isBillPaidForReminders(card)) return null;
  const due = reminderDueDate(card);
  if (!due) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((due.getTime() - today.getTime()) / 86400000);
  return (DUE_REMINDER_MILESTONES as readonly number[]).includes(days) ? days : null;
}

export function dueReminderText(bankName: string, last4: string, amount: number, milestone: number): { title: string; body: string } {
  const amt = `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: amount % 1 !== 0 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const when = milestone === 1 ? 'due tomorrow' : `due in ${milestone} days`;
  return {
    title: milestone === 1 ? `${bankName} bill due tomorrow` : `${bankName} bill due in ${milestone} days`,
    body: `${bankName} (•••• ${last4}) bill of ${amt} is ${when}.`,
  };
}
