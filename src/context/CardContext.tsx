import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { apiRequest } from '../api/client';
import { CIKKA_BANKS } from '../components/home/BankPickerModal';
import { scheduleCardDueReminders, sendLocalCardNotification } from '../services/pushNotifications.service';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';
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
  network: 'visa' | 'mastercard' | 'rupay' | 'amex';
  limit?: string;
  used?: string;
  bankType?: 'hdfc' | 'icici' | 'axis' | 'sbi' | 'kotak' | 'federal' | 'other';
}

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
});

export function computeCardDueInfo(card: Pick<AppCardItem, 'dueDay' | 'dueMonthIdx' | 'dueYear' | 'dueDate' | 'dueText'>): {
  daysRemaining: number;
  dueText: string;
} {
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
    const parsed = new Date(card.dueDate);
    if (!Number.isNaN(parsed.getTime())) {
      target = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }

  if (!target) {
    if (card.dueDate === '' || /no\s*due/i.test(card.dueText || '')) {
      return { daysRemaining: 999, dueText: card.dueText || 'No dues' };
    }
    return { daysRemaining: 25, dueText: card.dueText || 'in 25 days' };
  }

  const diffDays = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return { daysRemaining: 0, dueText: 'due today' };
  if (diffDays === 1) return { daysRemaining: 1, dueText: 'in 1 day' };
  if (diffDays > 1) return { daysRemaining: diffDays, dueText: `in ${diffDays} days` };
  return { daysRemaining: diffDays, dueText: `overdue by ${Math.abs(diffDays)}d` };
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

export const CardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [cards, setCards] = useState<AppCardItem[]>([]);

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

                if (updatedCard.dueDate && updatedCard.dueDate.toLowerCase().includes('28 oct')) {
                  let remaining = 7;
                  if (updatedCard.dueText) {
                    const m = updatedCard.dueText.match(/(\d+)/);
                    if (m) remaining = parseInt(m[1], 10);
                  }
                  const target = new Date(today.getTime() + remaining * 24 * 60 * 60 * 1000);
                  updatedCard = {
                    ...updatedCard,
                    dueDate: `${target.getDate()} ${months[target.getMonth()]} ${target.getFullYear()}`,
                    dueDay: target.getDate(),
                    dueMonthIdx: target.getMonth(),
                    dueYear: target.getFullYear(),
                  };
                }
                const liveDue = computeCardDueInfo(updatedCard);
                return {
                  ...updatedCard,
                  dueText: liveDue.dueText,
                };
              });
            setCards(cleaned);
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
      if (nextState !== 'active') return;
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
    setCards(newCards);
    const targetKey = activeStorageKeyRef.current || 'cikka_saved_cards';
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(newCards));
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

            if (existingIdx >= 0) {
              merged[existingIdx] = {
                ...merged[existingIdx],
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
              const expMonth = bc.expiryMonth || '12';
              const expYear = bc.expiryYear || '28';
              merged.push({
                id: bc.id,
                name: bcBankName,
                bankName: bcBankName,
                last4: cleanLast4,
                expiry: `${expMonth}/${expYear}`,
                cardholder: (bc.cardholderName || user.name || 'CIKKA MEMBER').toUpperCase(),
                dueText: 'in 25 days',
                balance: '₹0.00',
                dueAmount: '₹0.00',
                minDue: '₹0.00',
                dueDate: defaultDueDateStr,
                dueDay: defaultDueTarget.getDate(),
                dueMonthIdx: defaultDueTarget.getMonth(),
                dueYear: defaultDueTarget.getFullYear(),
                gradient,
                color: isFederal ? '#0d9488' : (bankMatch?.bgGradient[1] || '#093a74'),
                network: ((bc.cardNetwork || bankMatch?.network || 'visa').toLowerCase()) as AppCardItem['network'],
                limit: '1,50,000',
                used: '0',
                bankType,
              });
            }
          }

          AsyncStorage.setItem(storageKey, JSON.stringify(merged)).catch(() => { });
          return merged;
        });
      } catch (err) {
        console.warn('[CardContext] Backend card sync notice:', err);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [token, user?.id, user?.phone, storageKey]);

  const addCard = async (newCard: Partial<AppCardItem>): Promise<AppCardItem> => {
    const bankName = newCard.bankName || newCard.name || 'HDFC Bank';
    const cleanLast4 = newCard.last4 ? newCard.last4.replace(/\D/g, '').slice(-4) : '4820';
    const cleanNetwork = (newCard.network?.toLowerCase() as any) || 'visa';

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
      expiry: newCard.expiry || '12/28',
      cardholder: (newCard.cardholder || 'CIKKA MEMBER').toUpperCase(),
      dueText: newCard.dueText ? newCard.dueText.replace(/^due\s+/i, '') : hasNoDueDate ? 'No dues' : 'in 25 days',
      balance: newCard.balance || '₹0.00',
      dueAmount: newCard.dueAmount || '₹0.00',
      minDue: newCard.minDue || '₹0.00',
      dueDate: hasNoDueDate ? '' : newCard.dueDate || defaultDueDateStr,
      dueDay: hasNoDueDate ? undefined : newCard.dueDay || defaultDueTarget.getDate(),
      dueMonthIdx: hasNoDueDate ? undefined : newCard.dueMonthIdx ?? defaultDueTarget.getMonth(),
      dueYear: hasNoDueDate ? undefined : newCard.dueYear || defaultDueTarget.getFullYear(),
      gradient: isFederal ? ['#0d9488', '#042f2e'] : (newCard.gradient || defaultGradient),
      color: isFederal ? '#0d9488' : (newCard.color || defaultColor),
      network: cleanNetwork,
      limit: newCard.limit || '1,50,000',
      used: newCard.used || '0',
      bankType,
      ...newCard,
    };
    if (isFederal) {
      fullCard.gradient = ['#0d9488', '#042f2e'];
      fullCard.color = '#0d9488';
      fullCard.bankType = 'federal';
    }

    const isMockCard = (c: AppCardItem) =>
      c.id === 'hdfc-regalia' || c.id === 'icici-sapphiro' || c.id === 'axis-magnus';
    const realCards = cards.filter((c) => !isMockCard(c));

    if (isDuplicateCard(realCards, bankName, cleanLast4, bankType)) {
      const error = new Error('This card is already linked to your account. To update it, remove the existing card first.');
      (error as any).code = 'CARD_ALREADY_EXISTS';
      throw error;
    }

    const updated = [...realCards, fullCard];
    await saveCards(updated);

    // Persist Setu-fetched non-sensitive card details + last4 to user's backend account
    if (token && user?.id) {
      const [expM, expY] = (fullCard.expiry || '12/28').split('/');
      apiRequest<{ success: boolean; card?: { id?: string } }>('/cards/save', {
        method: 'POST',
        body: JSON.stringify({
          bankName: fullCard.bankName,
          cardNetwork: fullCard.network.toUpperCase(),
          cardType: 'credit',
          last4: fullCard.last4,
          cardholderName: fullCard.cardholder,
          expiryMonth: expM || '12',
          expiryYear: expY || '28',
          ...(user.phone ? { phone: user.phone } : {}),
          isDefault: realCards.length === 0,
        }),
      })
        .then((res) => {
          if (res?.success && res.card?.id && res.card.id !== fullCard.id) {
            const backendId = res.card.id;
            setCards((prev) => {
              const synced = prev.map((c) => (c.id === fullCard.id ? { ...c, id: backendId } : c));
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
    const updated = cards.filter((c) => c.id !== id);
    await saveCards(updated);
    if (token && user?.id && id) {
      apiRequest(`/cards/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => { });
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

      const currentDue = parseRupees(c.dueAmount || c.balance);
      const nextDue = Math.round((currentDue + addAmt) * 100) / 100;
      const formattedDue = `₹${nextDue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      const currentUsed = parseRupees(c.used);
      const nextUsed = Math.round((currentUsed + addAmt) * 100) / 100;

      return {
        ...c,
        dueAmount: formattedDue,
        balance: formattedDue,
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
        void scheduleCardDueReminders(targetCard);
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

      const previousDue = parseRupees(c.dueAmount || c.balance);
      const nextDue = Math.max(0, Math.round((previousDue - paidAmt) * 100) / 100);
      const formattedDue = `₹${nextDue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      const currentMinDue = parseRupees(c.minDue);
      const nextMinDue = nextDue === 0 ? 0 : Math.min(currentMinDue, nextDue);
      const formattedMinDue = `₹${nextMinDue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

      result = {
        previousDue,
        nextDue,
        isPartial: nextDue > 0,
      };

      return {
        ...c,
        dueAmount: formattedDue,
        balance: formattedDue,
        minDue: formattedMinDue,
        ...(nextDue === 0 ? { dueText: 'No dues pending' } : {}),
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
        void scheduleCardDueReminders(targetCard);
      }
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
