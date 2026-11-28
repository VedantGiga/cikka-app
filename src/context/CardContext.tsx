import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';
import { useAuth } from './AuthContext';

export interface AppCardItem {
  id: string;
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
  dueDay: number;
  dueMonthIdx: number;
  dueYear: number;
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
  deductCardBalance: async () => { },
  resetCards: async () => { },
});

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
                  return {
                    ...updatedCard,
                    dueDate: `${target.getDate()} ${months[target.getMonth()]} ${target.getFullYear()}`,
                    dueDay: target.getDate(),
                    dueMonthIdx: target.getMonth(),
                    dueYear: target.getFullYear(),
                    dueText: updatedCard.dueText || `in ${remaining} days`,
                  };
                }
                return updatedCard;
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

  const saveCards = async (newCards: AppCardItem[]) => {
    setCards(newCards);
    const targetKey = activeStorageKeyRef.current || 'cikka_saved_cards';
    try {
      await AsyncStorage.setItem(targetKey, JSON.stringify(newCards));
    } catch (err) {
      console.warn('Failed to persist cards:', err);
    }
  };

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

    const fullCard: AppCardItem = {
      id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newCard.name || `${bankName} Credit Card`,
      bankName,
      last4: cleanLast4,
      expiry: newCard.expiry || '12/28',
      cardholder: (newCard.cardholder || 'CIKKA MEMBER').toUpperCase(),
      dueText: newCard.dueText ? newCard.dueText.replace(/^due\s+/i, '') : 'in 25 days',
      balance: newCard.balance || '₹0.00',
      dueAmount: newCard.dueAmount || '₹0.00',
      minDue: newCard.minDue || '₹0.00',
      dueDate: newCard.dueDate || defaultDueDateStr,
      dueDay: newCard.dueDay || defaultDueTarget.getDate(),
      dueMonthIdx: newCard.dueMonthIdx ?? defaultDueTarget.getMonth(),
      dueYear: newCard.dueYear || defaultDueTarget.getFullYear(),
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
    return fullCard;
  };

  const removeCard = async (id: string) => {
    if (cards.length <= 1) {
      console.warn('[CardContext] Cannot remove the only card in the app');
      return;
    }
    const updated = cards.filter((c) => c.id !== id);
    await saveCards(updated);
  };

  const updateCard = async (id: string, updates: Partial<AppCardItem>) => {
    const updated = cards.map((c) => (c.id === id ? { ...c, ...updates } : c));
    await saveCards(updated);
  };

  const deductCardBalance = async (
    matcher: { cardId?: string; last4?: string; bankName?: string },
    paidAmount: number
  ) => {
    if (!Number.isFinite(paidAmount) || paidAmount <= 0) return;
    const targetLast4 = (matcher.last4 || '').replace(/\D/g, '').slice(-4);
    const targetBank = (matcher.bankName || '').toLowerCase().trim();

    let changed = false;
    const updated = cards.map((c) => {
      const idMatch = Boolean(matcher.cardId && c.id === matcher.cardId);
      const last4Match = Boolean(targetLast4 && (c.last4 || '').replace(/\D/g, '').slice(-4) === targetLast4);
      const bankMatch = !targetBank || (c.bankName || c.name || '').toLowerCase().includes(targetBank.split(/\s+/)[0] || '');
      if (!idMatch && !(last4Match && bankMatch)) {
        return c;
      }

      const rawDue = String(c.dueAmount || c.balance || '0').replace(/[^0-9.]/g, '');
      const currentDue = parseFloat(rawDue) || 0;
      const nextDue = Math.max(0, Number((currentDue - paidAmount).toFixed(2)));
      const formatted = `₹${nextDue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

      const rawMin = String(c.minDue || '0').replace(/[^0-9.]/g, '');
      const currentMin = parseFloat(rawMin) || 0;
      const nextMin =
        nextDue === 0
          ? 0
          : Math.max(0, Math.min(Number((currentMin - paidAmount).toFixed(2)), nextDue));
      const formattedMin = `₹${nextMin.toLocaleString('en-IN', {
        minimumFractionDigits: nextMin % 1 !== 0 ? 2 : 0,
        maximumFractionDigits: 2,
      })}`;

      changed = true;
      return {
        ...c,
        balance: formatted,
        dueAmount: formatted,
        minDue: formattedMin,
        ...(nextDue === 0 ? { dueText: 'No dues pending' } : {}),
      };
    });

    if (changed) {
      await saveCards(updated);
    }
  };

  const resetCards = async () => {
    await saveCards(DEFAULT_INITIAL_CARDS);
  };

  return (
    <CardContext.Provider value={{ cards, addCard, removeCard, updateCard, deductCardBalance, resetCards }}>
      {children}
    </CardContext.Provider>
  );
};

export const useCards = () => useContext(CardContext);
