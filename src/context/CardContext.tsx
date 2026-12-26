import { isSystemPromptBusy } from '@/utils/systemPromptGate';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { apiRequest } from '../api/client';
import { getServerCardBills, type ServerCardBillEntry } from '../api/billpay';
import {
  billToCardUpdates,
  cardKeyForCard,
  eligibilityToCardUpdates,
} from '../services/cardRefetch.service';
import { CIKKA_BANKS } from '../components/home/BankPickerModal';
import { sendLocalCardNotification } from '../services/pushNotifications.service';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';
import { parseIndianBankDate } from '../utils/dateParser';
import { useAuth } from './AuthContext';

export interface AppCardItem {
  id: string;
  /** Card art applied to this card (test cards, until the card-art API exists). */
  artId?: string;
  name: string;
  bankName: string;
  last4: string;
  expiry: string;
  cardholder: string;
  dueText: string;
  balance: string;
  dueAmount: string;
  minDue: string;
  dueDate: string;
  dueDay?: number;
  dueMonthIdx?: number;
  dueYear?: number;
  gradient: [string, string];
  color?: string;
  network: 'visa' | 'mastercard' | 'rupay' | 'amex' | 'diners' | 'unknown';
  limit?: string;
  used?: string;
  bankType?: 'hdfc' | 'icici' | 'axis' | 'sbi' | 'kotak' | 'federal' | 'other';
  /** Real Razorpay card token (Save Card for 1-Tap Payments). Unset until the card is tokenised. */
  razorpayTokenId?: string;
  /** Network reported by Razorpay for the tokenised card (VISA / MASTERCARD / RUPAY / AMEX / DINERS). */
  tokenNetwork?: string;
  /** TEMPORARY: Card Art was unlocked with a test card number (tokenisation skipped, no Razorpay token). */
  testCardArt?: boolean;
  /** Card Art unlocked via server-verified first-6 + last-4 (no tokenisation). */
  artUnlocked?: boolean;
  // ── Cached Setu bill (numeric source of truth; dueAmount/minDue/dueDate strings above are derived) ──
  billAmount?: number;
  /** Numeric minimum due (the `minDue` string above is its formatted form). */
  minDueAmount?: number;
  /** Due date as ISO (the `dueDate` string above is its display form). */
  dueDateIso?: string;
  billDate?: string;
  billNumber?: string;
  customerName?: string;
  lastFetchedAt?: string;
  /** Fetch Due is hidden until this time (30-minute lock after a fetch). */
  lockedUntil?: string;
  nextFetchAt?: string;
  fetchCount?: number;
  fetchStep?: number;
  /** Last server eligibility (canFetch / reason) for the Fetch Due control. */
  canFetch?: boolean;
  fetchBlockReason?: 'OK' | 'CYCLE_LOCKED' | 'NOT_DUE_YET' | 'NO_CONSENT' | 'RETRY_LIMIT' | 'DEAD_CARD';
  isPrimary?: boolean;
  streakCount?: number;
  /** Last confirmed card-bill payment (server). A payment after lastFetchedAt means the fetched bill is paid. */
  lastPaidAt?: string;
  /** Last bill amount paid by the user for this card (in rupees). */
  lastPaidAmount?: number;
  /** Set when the app subtracted a bill payment locally (guards against a stale server read). */
  localPaidAt?: string;
}

/** A real Razorpay token (not a local placeholder such as token_hq_*). */
export const isRealRazorpayTokenId = (tokenId?: string | null): boolean =>
  Boolean(tokenId && /^token_/.test(tokenId) && !/^token_(hq|hdfc|icici|axis)_/.test(tokenId));

/** The card is saved with Razorpay for 1-tap payments (unlocks Card Art). */
export const isCardTokenized = (card?: { razorpayTokenId?: string } | null): boolean =>
  isRealRazorpayTokenId(card?.razorpayTokenId);

/** Razorpay network names ("MasterCard", "RuPay", "American Express", "Diners Club") → our codes. */
export const normalizeCardNetwork = (raw?: string | null): string => {
  const n = String(raw || '').toLowerCase();
  if (n.includes('master')) return 'MASTERCARD';
  if (n.includes('rupay')) return 'RUPAY';
  if (n.includes('amex') || n.includes('american')) return 'AMEX';
  if (n.includes('diners')) return 'DINERS';
  if (n.includes('visa')) return 'VISA';
  return n ? n.toUpperCase() : '';
};

const DEFAULT_INITIAL_CARDS: AppCardItem[] = [];

interface CardContextType {
  cards: AppCardItem[];
  addCard: (card: Partial<AppCardItem>) => Promise<AppCardItem>;
  removeCard: (id: string) => Promise<void>;
  updateCard: (id: string, updates: Partial<AppCardItem>) => Promise<void>;
  recordCardPurchase: (
    cardMatch: { id?: string; bankName?: string; last4?: string },
    amountRupees: number
  ) => Promise<void>;
  recordCardBillPayment: (
    cardMatch: { id?: string; bankName?: string; last4?: string },
    paidRupees: number
  ) => Promise<{ previousDue: number; nextDue: number; isPartial: boolean } | null>;
  deductCardBalance: (
    matcher: { cardId?: string; last4?: string; bankName?: string },
    paidAmount: number
  ) => Promise<void>;
  resetCards: () => Promise<void>;
  /** Read-only GET card-bills merge (never a Setu fetch). */
  syncServerBills: () => Promise<void>;
}

const CardContext = createContext<CardContextType>({
  cards: [],
  addCard: async () => ({} as AppCardItem),
  removeCard: async () => { },
  updateCard: async () => { },
  recordCardPurchase: async () => { },
  recordCardBillPayment: async () => null,
  deductCardBalance: async () => { },
  resetCards: async () => { },
  syncServerBills: async () => { },
});

export const DUE_UPCOMING_LABEL = 'Due upcoming';

const parseRupees = (v?: string | null): number => {
  const n = parseFloat(String(v ?? '').replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const cardBillAmount = (card: { billAmount?: number; dueAmount?: string; balance?: string }): number => {
  if (typeof card.billAmount === 'number' && Number.isFinite(card.billAmount)) return Math.max(0, card.billAmount);
  return Math.max(0, parseRupees(card.dueAmount || card.balance));
};

/**
 * Formats the top-right due badge shown on a card face.
 * Keeps "Due upcoming" intact and strips leading "Due " only from countdown phrases ("Due in 4 days" -> "in 4 days").
 */
export function formatCardDueBadgeText(dueText?: string | null): string {
  const raw = String(dueText || '').trim();
  if (!raw || /no\s*due|due\s*upcoming/i.test(raw)) return DUE_UPCOMING_LABEL;
  return raw.replace(/^due\s+(?=in\s)/i, '');
}

export function computeCardDueInfo(
  card: Pick<AppCardItem, 'dueDay' | 'dueMonthIdx' | 'dueYear' | 'dueDate' | 'dueText'> &
    Partial<Pick<AppCardItem, 'billAmount' | 'dueAmount' | 'balance'>>
): {
  daysRemaining: number;
  dueText: string;
} {
  const hasAmountInfo =
    typeof card.billAmount === 'number' || card.dueAmount !== undefined || card.balance !== undefined;
  const amount = hasAmountInfo ? cardBillAmount(card) : null;

  // No unpaid dues (first-time card with no bill yet, or previously fetched bill fully paid)
  if (amount !== null && amount <= 0) {
    return { daysRemaining: 999, dueText: DUE_UPCOMING_LABEL };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let target: Date | null = null;
  if (
    typeof card.dueYear === 'number' &&
    typeof card.dueMonthIdx === 'number' &&
    typeof card.dueDay === 'number' &&
    card.dueYear > 2000
  ) {
    target = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
  } else if (card.dueDate) {
    const parsed = parseIndianBankDate(card.dueDate);
    if (parsed && !Number.isNaN(parsed.getTime())) {
      target = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }

  if (!target) {
    // No active billing/due date available: show "Due upcoming" (never invent a date)
    return { daysRemaining: 999, dueText: DUE_UPCOMING_LABEL };
  }

  const diffDays = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return { daysRemaining: 0, dueText: 'due today' };
  if (diffDays === 1) return { daysRemaining: 1, dueText: 'in 1 day' };
  if (diffDays > 1) return { daysRemaining: diffDays, dueText: `in ${diffDays} days` };
  return { daysRemaining: diffDays, dueText: `overdue by ${Math.abs(diffDays)}d` };
}

export interface CardDueStatus {
  /** Something is owed on this card. */
  hasDues: boolean;
  amount: number;
  /** Days until the due date (negative = overdue); null when the due date isn't known. */
  daysRemaining: number | null;
  /** "Due upcoming", "Due today", "in 1 day", "in 12 days", or "Overdue by 3d". */
  label: string;
}

/** What Cikka Pay shows for a card's due: only real bill data, never an invented date. */
export function getCardDueStatus(
  card: {
    dueDay?: number;
    dueMonthIdx?: number;
    dueYear?: number;
    dueDate?: string;
    dueText?: string;
    billAmount?: number;
    dueAmount?: string;
    balance?: string;
  }
): CardDueStatus {
  const amount = cardBillAmount(card);
  if (amount <= 0) {
    return { hasDues: false, amount: 0, daysRemaining: null, label: DUE_UPCOMING_LABEL };
  }
  let target: Date | null = null;
  if (typeof card.dueYear === 'number' && typeof card.dueMonthIdx === 'number' && typeof card.dueDay === 'number' && card.dueYear > 2000) {
    target = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
  } else if (card.dueDate) {
    target = parseIndianBankDate(card.dueDate);
  }
  if (!target || Number.isNaN(target.getTime())) {
    return { hasDues: true, amount, daysRemaining: null, label: DUE_UPCOMING_LABEL };
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const t = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const days = Math.round((t.getTime() - today.getTime()) / 86400000);
  const label = days === 0 ? 'Due today' : days === 1 ? 'in 1 day' : days > 1 ? `in ${days} days` : `Overdue by ${Math.abs(days)}d`;
  return { hasDues: true, amount, daysRemaining: days, label };
}

export const isDuplicateCard = (
  existingCards: AppCardItem[],
  bankName: string,
  last4: string,
  bankType?: string
): boolean => {
  const cleanLast4 = (last4 || '').replace(/\D/g, '').slice(-4);
  if (!cleanLast4) return false;

  const cleanBank = (bankName || '').toLowerCase().trim();
  const cleanType = (bankType || '').toLowerCase().trim();

  return (existingCards || []).some((c) => {
    const cLast4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
    if (cLast4 !== cleanLast4) return false;

    const cBank = (c.bankName || c.name || '').toLowerCase().trim();
    const cType = (c.bankType || '').toLowerCase().trim();

    if (cleanType && cType && cleanType === cType && cleanType !== 'other') {
      return true;
    }

    const bankTokens = ['hdfc', 'icici', 'axis', 'sbi', 'kotak', 'federal', 'indusind', 'bob', 'pnb', 'yes', 'rbl', 'canara', 'union', 'idfc', 'standard', 'citi', 'hsbc', 'amex'];
    for (const t of bankTokens) {
      const matchNew = cleanBank.includes(t) || cleanType.includes(t);
      const matchOld = cBank.includes(t) || cType.includes(t);
      if (matchNew && matchOld) {
        return true;
      }
    }

    return cleanBank.length > 0 && cleanBank === cBank;
  });
};

const dedupeCardsById = (list: AppCardItem[]): AppCardItem[] => {
  const seen = new Set<string>();
  const seenIdentity = new Set<string>();
  const out: AppCardItem[] = [];
  for (const c of list) {
    if (!c?.id || seen.has(c.id)) continue;
    // Backend and local copies of one card can carry different ids: also collapse by last4 + bank.
    const last4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
    const bank = (c.bankType && c.bankType !== 'other' ? c.bankType : (c.bankName || c.name || '').toLowerCase().split(' ')[0]) || '';
    const identity = last4 ? `${last4}|${bank}` : '';
    if (identity && seenIdentity.has(identity)) continue;
    seen.add(c.id);
    if (identity) seenIdentity.add(identity);
    out.push(c);
  }
  return out;
};

export const CardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [cards, setCards] = useState<AppCardItem[]>([]);
  const cardsRef = useRef<AppCardItem[]>(cards);
  cardsRef.current = cards;

  const storageKey = token && user?.id ? getUserScopedKey(STORAGE_BASE_KEYS.CARDS, user.id) : null;
  const activeStorageKeyRef = useRef<string | null>(storageKey);
  activeStorageKeyRef.current = storageKey;

  useEffect(() => {
    setCards([]);
    if (!storageKey) return;

    let isMounted = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored && isMounted && activeStorageKeyRef.current === storageKey) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const isMockCard = (c: AppCardItem) =>
              c.id === 'hdfc-regalia' || c.id === 'icici-sapphiro' || c.id === 'axis-magnus';
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const cleaned = parsed
              .filter((c) => !isMockCard(c))
              .map((c: AppCardItem) => {
                const isFederalCard =
                  c.bankType === 'federal' ||
                  /federal/i.test(c.bankName || '') ||
                  /federal/i.test(c.name || '');
                let updatedCard = isFederalCard
                  ? {
                    ...c,
                    bankType: 'federal' as const,
                    gradient: ['#0d9488', '#042f2e'] as [string, string],
                    color: '#0d9488',
                  }
                  : c;

                const liveDue = computeCardDueInfo(updatedCard);
                return {
                  ...updatedCard,
                  dueText: liveDue.dueText,
                };
              });
            setCards(dedupeCardsById(cleaned));
          }
        }
      } catch {
        // Fallback to empty cards
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [storageKey]);

  // Smoothly refresh live dueText whenever the user returns to the app
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active' || isSystemPromptBusy()) return;
      setCards((prev) => {
        if (!prev || prev.length === 0) return prev;
        let changed = false;
        const next = prev.map((c) => {
          const liveDue = computeCardDueInfo(c);
          if (liveDue.dueText !== c.dueText) {
            changed = true;
            return { ...c, dueText: liveDue.dueText };
          }
          return c;
        });
        return changed ? next : prev;
      });
    });
    return () => sub.remove();
  }, []);

  const saveCards = async (newCards: AppCardItem[]) => {
    const deduped = dedupeCardsById(newCards);
    setCards(deduped);
    const targetKey = activeStorageKeyRef.current || 'cikka_saved_cards';
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(deduped));
    } catch (err) {
      console.warn('Failed to persist cards:', err);
    }
  };

  // Sync persisted cards from backend for the logged-in user (survives logout/login)
  useEffect(() => {
    if (!token || !user?.id || !storageKey) return;
    let isMounted = true;

    (async () => {
      try {
        const cleanPhone = (user.phone || '').replace(/\D/g, '').slice(-10);
        const query = cleanPhone ? `?phone=${encodeURIComponent(cleanPhone)}` : '';
        const res = await apiRequest<{ success: boolean; cards?: any[] }>(`/cards/saved${query}`);
        if (!isMounted || activeStorageKeyRef.current !== storageKey) return;
        if (!res?.success || !Array.isArray(res.cards) || res.cards.length === 0) return;

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const defaultDueTarget = new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const defaultDueDateStr = `${defaultDueTarget.getDate()} ${months[defaultDueTarget.getMonth()]} ${defaultDueTarget.getFullYear()}`;

        setCards((prev) => {
          const isMockCard = (c: AppCardItem) =>
            c.id === 'hdfc-regalia' || c.id === 'icici-sapphiro' || c.id === 'axis-magnus';
          const localReal = prev.filter((c) => !isMockCard(c));
          const merged = [...localReal];

          for (const bc of res.cards!) {
            if (!bc || !bc.last4) continue;
            const cleanLast4 = String(bc.last4).replace(/\D/g, '').slice(-4);
            const bcBankName = bc.bankName || 'Credit Card';
            const lowerBank = bcBankName.toLowerCase();
            const bankMatch = CIKKA_BANKS.find(
              (b) => b.id !== 'other' && (lowerBank.includes(b.id) || b.name.toLowerCase().includes(lowerBank))
            );
            const bankType = (bankMatch?.id || 'other') as AppCardItem['bankType'];
            const isFederal = bankType === 'federal' || lowerBank.includes('federal');

            const existingIdx = merged.findIndex(
              (lc) =>
                (lc.last4 || '').replace(/\D/g, '').slice(-4) === cleanLast4 &&
                ((lc.bankType && bankType && lc.bankType === bankType && bankType !== 'other') ||
                  (lc.bankName || '').toLowerCase().includes(lowerBank.split(' ')[0] || ''))
            );

            const tokenFields = isRealRazorpayTokenId(bc.tokenId)
              ? { razorpayTokenId: String(bc.tokenId), tokenNetwork: normalizeCardNetwork(bc.cardNetwork) }
              : {};

            if (existingIdx >= 0) {
              merged[existingIdx] = {
                ...merged[existingIdx],
                ...tokenFields,
                id: bc.id || merged[existingIdx].id,
                cardholder:
                  bc.cardholderName && String(bc.cardholderName).toUpperCase() !== 'CIKKA MEMBER'
                    ? String(bc.cardholderName).toUpperCase()
                    : merged[existingIdx].cardholder,
              };
            } else {
              const gradient: [string, string] = isFederal
                ? ['#0d9488', '#042f2e']
                : bankMatch
                  ? [bankMatch.bgGradient[0], bankMatch.bgGradient[2]]
                  : ['#1e1b4b', '#0f172a'];
              const expMonth = bc.expiryMonth || '';
              const expYear = bc.expiryYear || '';
              merged.push({
                id: bc.id,
                name: bcBankName,
                bankName: bcBankName,
                last4: cleanLast4,
                expiry: expMonth && expYear ? `${expMonth}/${expYear}` : '',
                cardholder: (bc.cardholderName || user.name || 'CIKKA MEMBER').toUpperCase(),
                dueText: DUE_UPCOMING_LABEL,
                balance: '₹0.00',
                dueAmount: '₹0.00',
                minDue: '₹0.00',
                dueDate: '',
                dueDay: undefined,
                dueMonthIdx: undefined,
                dueYear: undefined,
                gradient,
                color: isFederal ? '#0d9488' : (bankMatch?.bgGradient[1] || '#093a74'),
                network: ((bc.cardNetwork || 'unknown').toLowerCase()) as AppCardItem['network'],
                ...tokenFields,
                bankType,
              });
            }
          }

          const uniqueMerged = dedupeCardsById(merged);
          AsyncStorage.setItem(storageKey, JSON.stringify(uniqueMerged)).catch(() => { });
          return uniqueMerged;
        });
      } catch (err) {
        console.warn('[CardContext] Backend card sync notice:', err);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token, user?.id, user?.phone, storageKey]);

  // ── Server bill cache merge (GET card-bills: DB read only, never a Setu fetch) ──
  const mergeServerBills = (entries: ServerCardBillEntry[]) => {
    if (!entries.length) return;
    setCards((prev) => {
      let changed = false;
      const next = prev.map((c) => {
        const key = cardKeyForCard(c);
        const entry = entries.find((e) => (key && e.cardKey === key) || (e.cardId && e.cardId === c.id));
        if (!entry) return c;
        let updates: Partial<AppCardItem> = {
          ...eligibilityToCardUpdates(entry.eligibility),
          isPrimary: !!entry.isPrimary,
          streakCount: entry.streakCount || 0,
        };
        if (entry.bill) {
          const serverUpdates = billToCardUpdates(entry.bill);
          const serverAmt = serverUpdates.billAmount ?? 0;
          const localAmt = cardBillAmount(c);
          const serverHasNoCycle = serverAmt === 0 && !entry.bill.dueDate && !entry.bill.billDate;
          // A payment we just subtracted locally may not have reached the server cache yet: never go back up.
          const paidRecently = c.localPaidAt && Date.now() - new Date(c.localPaidAt).getTime() < 10 * 60 * 1000;
          const serverPaidAfter = entry.bill.lastPaidAt && c.localPaidAt && new Date(entry.bill.lastPaidAt).getTime() >= new Date(c.localPaidAt).getTime() - 60000;
          const serverPaidPrevBill = Boolean(
            entry.bill.lastPaidAt &&
              (!c.lastFetchedAt || new Date(entry.bill.lastPaidAt).getTime() >= new Date(c.lastFetchedAt).getTime() - 60000)
          );

          if (localAmt > 0 && serverHasNoCycle && !serverPaidPrevBill) {
            // End of billing cycle (no active bill date / due date), but previous bill is NOT paid in full yet:
            // retain the previous bill details and due countdown until the user pays the entire amount.
            delete serverUpdates.billAmount;
            delete serverUpdates.minDueAmount;
            delete serverUpdates.dueAmount;
            delete serverUpdates.balance;
            delete serverUpdates.minDue;
            delete serverUpdates.dueDateIso;
            delete serverUpdates.dueDate;
            delete serverUpdates.dueDay;
            delete serverUpdates.dueMonthIdx;
            delete serverUpdates.dueYear;
            delete serverUpdates.billDate;
            delete serverUpdates.billNumber;
            delete serverUpdates.dueText;
          } else if (paidRecently && !serverPaidAfter && typeof c.billAmount === 'number' && serverAmt > c.billAmount) {
            // keep local (lower) amounts, still refresh metadata
            delete serverUpdates.billAmount;
            delete serverUpdates.minDueAmount;
            delete serverUpdates.dueAmount;
            delete serverUpdates.balance;
            delete serverUpdates.minDue;
            delete serverUpdates.dueText;
          } else if (serverAmt === 0 && (serverPaidPrevBill || localAmt === 0)) {
            serverUpdates.dueText = DUE_UPCOMING_LABEL;
            serverUpdates.dueDate = '';
            serverUpdates.dueDateIso = undefined;
            serverUpdates.dueDay = undefined;
            serverUpdates.dueMonthIdx = undefined;
            serverUpdates.dueYear = undefined;
            serverUpdates.billDate = undefined;
            serverUpdates.billNumber = undefined;
          }
          updates = { ...updates, ...serverUpdates };
        }
        changed = true;
        return { ...c, ...updates };
      });
      if (!changed) return prev;
      const key = activeStorageKeyRef.current;
      if (key) AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => { });
      return next;
    });
  };

  const syncServerBills = async () => {
    if (!token) return;
    try {
      mergeServerBills(await getServerCardBills());
    } catch (err) {
      console.warn('[CardContext] card-bills sync notice:', err);
    }
  };

  // Once per login session (and per user), as soon as cards exist: restore cached bills (survives reinstall).
  const billsSyncedForRef = useRef<string | null>(null);
  useEffect(() => {
    if (!token || !user?.id || cards.length === 0) return;
    if (billsSyncedForRef.current === user.id) return;
    billsSyncedForRef.current = user.id;
    void syncServerBills();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id, cards.length]);
  useEffect(() => {
    if (!token) billsSyncedForRef.current = null;
  }, [token]);

  const addCard = async (newCard: Partial<AppCardItem>): Promise<AppCardItem> => {
    const bankName = newCard.bankName || newCard.name || 'HDFC Bank';
    const cleanLast4 = newCard.last4 ? newCard.last4.replace(/\D/g, '').slice(-4) : '';
    const cleanNetwork = (newCard.network?.toLowerCase() as any) || 'unknown';

    let bankType: AppCardItem['bankType'] = 'other';
    const lowerBank = bankName.toLowerCase();
    if (lowerBank.includes('hdfc')) bankType = 'hdfc';
    else if (lowerBank.includes('icici')) bankType = 'icici';
    else if (lowerBank.includes('axis')) bankType = 'axis';
    else if (lowerBank.includes('sbi')) bankType = 'sbi';
    else if (lowerBank.includes('kotak')) bankType = 'kotak';
    else if (lowerBank.includes('federal')) bankType = 'federal';

    const isFederal = bankType === 'federal' || lowerBank.includes('federal');
    const defaultGradient: [string, string] = isFederal
      ? ['#0d9488', '#042f2e']
      : ['#1e1b4b', '#0f172a'];
    const defaultColor = isFederal ? '#0d9488' : '#093a74';

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const defaultDueTarget = new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const defaultDueDateStr = `${defaultDueTarget.getDate()} ${months[defaultDueTarget.getMonth()]} ${defaultDueTarget.getFullYear()}`;

    const hasNoDueDate = newCard.dueDate === '';
    const fullCard: AppCardItem = {
      id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newCard.name || `${bankName} Credit Card`,
      bankName,
      last4: cleanLast4,
      expiry: newCard.expiry || '',
      cardholder: (newCard.cardholder || 'CIKKA MEMBER').toUpperCase(),
      dueText: newCard.dueText ? formatCardDueBadgeText(newCard.dueText) : DUE_UPCOMING_LABEL,
      balance: newCard.balance || '₹0.00',
      dueAmount: newCard.dueAmount || '₹0.00',
      minDue: newCard.minDue || '₹0.00',
      dueDate: newCard.dueDate || '',
      dueDay: newCard.dueDay,
      dueMonthIdx: newCard.dueMonthIdx,
      dueYear: newCard.dueYear,
      gradient: isFederal ? ['#0d9488', '#042f2e'] : (newCard.gradient || defaultGradient),
      color: isFederal ? '#0d9488' : (newCard.color || defaultColor),
      network: cleanNetwork,
      used: newCard.used || '0',
      bankType,
      ...newCard,
    };
    if (isFederal) {
      fullCard.gradient = ['#0d9488', '#042f2e'];
      fullCard.color = '#0d9488';
      fullCard.bankType = 'federal';
    }
    fullCard.dueText = formatCardDueBadgeText(fullCard.dueText);
    if (fullCard.lastFetchedAt) {
      // Bill fetched by the add-card flow (reason ADD_CARD): store numerics.
      if (typeof fullCard.billAmount !== 'number') fullCard.billAmount = parseRupees(fullCard.dueAmount);
      if (typeof fullCard.minDueAmount !== 'number') fullCard.minDueAmount = parseRupees(fullCard.minDue);
      if (!fullCard.dueDateIso && typeof fullCard.dueYear === 'number' && typeof fullCard.dueMonthIdx === 'number' && typeof fullCard.dueDay === 'number') {
        fullCard.dueDateIso = `${fullCard.dueYear}-${String(fullCard.dueMonthIdx + 1).padStart(2, '0')}-${String(fullCard.dueDay).padStart(2, '0')}`;
      }
    }

    const isMockCard = (c: AppCardItem) =>
      c.id === 'hdfc-regalia' || c.id === 'icici-sapphiro' || c.id === 'axis-magnus';
    const currentRealCards = cardsRef.current.filter((c) => !isMockCard(c));

    if (isDuplicateCard(currentRealCards, bankName, cleanLast4, bankType)) {
      const error = new Error('This card is already linked to your account. To update it, remove the existing card first.');
      (error as any).code = 'CARD_ALREADY_EXISTS';
      throw error;
    }

    const targetKey = activeStorageKeyRef.current || 'cikka_saved_cards';
    let persistedList: AppCardItem[] = dedupeCardsById([...currentRealCards, fullCard]);
    setCards((prev) => {
      const realPrev = prev.filter((c) => !isMockCard(c));
      const next = dedupeCardsById([...realPrev, fullCard]);
      cardsRef.current = next;
      persistedList = next;
      return next;
    });
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(persistedList));
    } catch (err) {
      console.warn('Failed to persist cards:', err);
    }

    // Persist Setu-fetched non-sensitive card details + last4 to user's backend account
    // Never invent card data: only sync when the real last4 is known.
    if (token && user?.id && /^\d{4}$/.test(fullCard.last4)) {
      const [expM, expY] = (fullCard.expiry || '').split('/');
      apiRequest<{ success: boolean; card?: { id?: string } }>('/cards/save', {
        method: 'POST',
        body: JSON.stringify({
          bankName: fullCard.bankName,
          cardNetwork: fullCard.network.toUpperCase(),
          cardType: 'credit',
          last4: fullCard.last4,
          cardholderName: fullCard.cardholder,
          ...(/^\d{2}$/.test(expM || '') && /^\d{2}$/.test(expY || '') ? { expiryMonth: expM, expiryYear: expY } : {}),
          ...(user.phone ? { phone: user.phone } : {}),
          isDefault: currentRealCards.length === 0,
        }),
      })
        .then((res) => {
          if (res?.success && res.card?.id && res.card.id !== fullCard.id) {
            const backendId = res.card.id;
            setCards((prev) => {
              const synced = dedupeCardsById(prev.map((c) => (c.id === fullCard.id ? { ...c, id: backendId } : c)));
              const key = activeStorageKeyRef.current;
              if (key) AsyncStorage.setItem(key, JSON.stringify(synced)).catch(() => { });
              return synced;
            });
          }
        })
        .catch((err) => {
          console.warn('[CardContext] Backend card save notice:', err);
        });
    }

    return fullCard;
  };

  const removeCard = async (id: string) => {
    if (cards.length <= 1) {
      console.warn('[CardContext] Cannot remove the only card in the app');
      return;
    }
    const removed = cards.find((c) => c.id === id);
    const updated = cards.filter((c) => c.id !== id);
    await saveCards(updated);
    if (token && user?.id && id) {
      const last4 = String(removed?.last4 || '').replace(/\D/g, '').slice(-4);
      // Backend revokes the card and deletes its Razorpay token.
      apiRequest(`/cards/${encodeURIComponent(id)}${last4 ? `?last4=${last4}` : ''}`, { method: 'DELETE' }).catch((e) =>
        console.warn('[CardContext] Remove card on server failed:', e?.message || e)
      );
    }
  };

  // Functional update: never works from a stale card list (a background bill refresh must not
  // wipe a card or field that was added a moment ago).
  const updateCard = async (id: string, updates: Partial<AppCardItem>) => {
    setCards((prev) => {
      const updated = prev.map((c) => (c.id === id ? { ...c, ...updates } : c));
      const key = activeStorageKeyRef.current || 'cikka_saved_cards';
      AsyncStorage.setItem(key, JSON.stringify(updated)).catch(() => { });
      return updated;
    });
  };

  const recordCardPurchase = async (
    cardMatch: { id?: string; bankName?: string; last4?: string },
    amountRupees: number
  ) => {
    const addAmt = Number(amountRupees);
    if (!Number.isFinite(addAmt) || addAmt <= 0) return;

    const cleanTargetLast4 = (cardMatch.last4 || '').replace(/\D/g, '').slice(-4);
    const cleanTargetBank = (cardMatch.bankName || '').toLowerCase().trim();
    const targetToken = cleanTargetBank.split(/\s+/)[0] || '';

    let matched = false;
    const updated = cards.map((c) => {
      if (matched) return c;
      const cLast4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
      const cBank = (c.bankName || c.name || '').toLowerCase().trim();
      const isExactId = Boolean(cardMatch.id && c.id === cardMatch.id);
      const isSameLast4AndBank =
        Boolean(cleanTargetLast4) &&
        cLast4 === cleanTargetLast4 &&
        (!cleanTargetBank ||
          cBank === cleanTargetBank ||
          (targetToken.length >= 3 && cBank.includes(targetToken)));

      if (!isExactId && !isSameLast4AndBank) return c;
      matched = true;

      const parseRupees = (val?: string) => {
        const num = parseFloat(String(val || '0').replace(/[^0-9.]/g, ''));
        return Number.isFinite(num) ? num : 0;
      };

      // Mall / Reward purchases never change the unpaid bill (billAmount / minDue / dueAmount).
      const currentUsed = parseRupees(c.used);
      const nextUsed = Math.round((currentUsed + addAmt) * 100) / 100;

      return {
        ...c,
        used: nextUsed.toLocaleString('en-IN', { maximumFractionDigits: 2 }),
      };
    });

    if (matched) {
      await saveCards(updated);
      const targetCard = updated.find((c) => {
        const cLast4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
        return (cardMatch.id && c.id === cardMatch.id) || (cleanTargetLast4 && cLast4 === cleanTargetLast4);
      });
      if (targetCard) {
      }
    }
  };

  const deductCardBalance = async (
    matcher: { cardId?: string; last4?: string; bankName?: string },
    paidAmount: number
  ) => {
    await recordCardBillPayment(
      {
        id: matcher.cardId,
        last4: matcher.last4,
        bankName: matcher.bankName,
      },
      paidAmount
    );
  };

  const recordCardBillPayment = async (
    cardMatch: { id?: string; bankName?: string; last4?: string },
    paidRupees: number
  ): Promise<{ previousDue: number; nextDue: number; isPartial: boolean } | null> => {
    const paidAmt = Number(paidRupees);
    if (!Number.isFinite(paidAmt) || paidAmt <= 0) return null;

    const cleanTargetLast4 = (cardMatch.last4 || '').replace(/\D/g, '').slice(-4);
    const cleanTargetBank = (cardMatch.bankName || '').toLowerCase().trim();
    const targetToken = cleanTargetBank.split(/\s+/)[0] || '';

    let result: { previousDue: number; nextDue: number; isPartial: boolean } | null = null;
    const updated = cards.map((c) => {
      if (result) return c;
      const cLast4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
      const cBank = (c.bankName || c.name || '').toLowerCase().trim();
      const isExactId = Boolean(cardMatch.id && c.id === cardMatch.id);
      const isSameLast4AndBank =
        Boolean(cleanTargetLast4) &&
        cLast4 === cleanTargetLast4 &&
        (!cleanTargetBank ||
          cBank === cleanTargetBank ||
          (targetToken.length >= 3 && cBank.includes(targetToken)));

      if (!isExactId && !isSameLast4AndBank) return c;

      const parseRupees = (val?: string) => {
        const num = parseFloat(String(val || '0').replace(/[^0-9.]/g, ''));
        return Number.isFinite(num) ? num : 0;
      };

      const previousDue = typeof c.billAmount === 'number' ? c.billAmount : parseRupees(c.dueAmount || c.balance);
      const nextDue = Math.max(0, Math.round((previousDue - paidAmt) * 100) / 100);
      const formattedDue = `₹${nextDue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      const currentMinDue = typeof c.minDueAmount === 'number' ? c.minDueAmount : parseRupees(c.minDue);
      const nextMinDue = Math.max(0, Math.round((currentMinDue - paidAmt) * 100) / 100);
      const formattedMinDue = `₹${nextMinDue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

      result = {
        previousDue,
        nextDue,
        isPartial: nextDue > 0,
      };

      const paidAtIso = new Date().toISOString();
      return {
        ...c,
        dueAmount: formattedDue,
        balance: formattedDue,
        minDue: formattedMinDue,
        billAmount: nextDue,
        minDueAmount: nextMinDue,
        lastPaidAt: paidAtIso,
        lastPaidAmount: paidAmt,
        localPaidAt: paidAtIso,
        ...(nextDue === 0
          ? {
            dueText: DUE_UPCOMING_LABEL,
            dueDate: '',
            dueDateIso: undefined,
            dueDay: undefined,
            dueMonthIdx: undefined,
            dueYear: undefined,
            billDate: undefined,
            billNumber: undefined,
          }
          : {
            dueText: computeCardDueInfo({
              dueDay: c.dueDay,
              dueMonthIdx: c.dueMonthIdx,
              dueYear: c.dueYear,
              dueDate: c.dueDate,
              dueText: c.dueText,
              billAmount: nextDue,
            }).dueText,
          }),
      };
    });

    if (result) {
      await saveCards(updated);
      const targetCard = updated.find((c) => {
        const cLast4 = (c.last4 || '').replace(/\D/g, '').slice(-4);
        return (cardMatch.id && c.id === cardMatch.id) || (cleanTargetLast4 && cLast4 === cleanTargetLast4);
      });
      if (targetCard) {
        const label = targetCard.bankName || targetCard.name || 'Card';
        const res = result as { previousDue: number; nextDue: number; isPartial: boolean };
        const body = res.nextDue > 0
          ? `₹${paidAmt.toLocaleString('en-IN')} paid toward ${label} (•••• ${targetCard.last4}). Remaining due: ₹${res.nextDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          : `₹${paidAmt.toLocaleString('en-IN')} paid. Your ${label} (•••• ${targetCard.last4}) bill is fully paid!`;
        void sendLocalCardNotification('Bill Payment Recorded', body);
      }
      // The server subtracts the payment on the SUCCESS webhook; re-read the cache once (DB read, no Setu fetch).
      setTimeout(() => { void syncServerBills(); }, 6000);
    }
    return result;
  };

  const resetCards = async () => {
    await saveCards(DEFAULT_INITIAL_CARDS);
  };

  const contextValue = useMemo(
    () => ({
      cards,
      addCard,
      removeCard,
      updateCard,
      recordCardPurchase,
      recordCardBillPayment,
      deductCardBalance,
      resetCards,
      syncServerBills,
    }),
    [cards]
  );

  return (
    <CardContext.Provider value={contextValue}>
      {children}
    </CardContext.Provider>
  );
};

export const useCards = () => useContext(CardContext);
