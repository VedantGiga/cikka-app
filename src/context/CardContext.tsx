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
  bankType?: 'hdfc' | 'icici' | 'axis' | 'sbi' | 'kotak' | 'other';
}

const DEFAULT_INITIAL_CARDS: AppCardItem[] = [];

interface CardContextType {
  cards: AppCardItem[];
  addCard: (card: Partial<AppCardItem>) => Promise<AppCardItem>;
  removeCard: (id: string) => Promise<void>;
  updateCard: (id: string, updates: Partial<AppCardItem>) => Promise<void>;
  resetCards: () => Promise<void>;
}

const CardContext = createContext<CardContextType>({
  cards: [],
  addCard: async () => ({} as AppCardItem),
  removeCard: async () => { },
  updateCard: async () => { },
  resetCards: async () => { },
});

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
                if (c.dueDate && c.dueDate.toLowerCase().includes('28 oct')) {
                  let remaining = 7;
                  if (c.dueText) {
                    const m = c.dueText.match(/(\d+)/);
                    if (m) remaining = parseInt(m[1], 10);
                  }
                  const target = new Date(today.getTime() + remaining * 24 * 60 * 60 * 1000);
                  return {
                    ...c,
                    dueDate: `${target.getDate()} ${months[target.getMonth()]} ${target.getFullYear()}`,
                    dueDay: target.getDate(),
                    dueMonthIdx: target.getMonth(),
                    dueYear: target.getFullYear(),
                    dueText: c.dueText || `in ${remaining} days`,
                  };
                }
                return c;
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
    const targetKey = activeStorageKeyRef.current;
    if (!targetKey) return;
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
      gradient: newCard.gradient || ['#1e1b4b', '#0f172a'],
      color: newCard.color || '#093a74',
      network: cleanNetwork,
      limit: newCard.limit || '1,50,000',
      used: newCard.used || '0',
      bankType,
      ...newCard,
    };

    const isMockCard = (c: AppCardItem) =>
      c.id === 'hdfc-regalia' || c.id === 'icici-sapphiro' || c.id === 'axis-magnus';
    const realCards = cards.filter((c) => !isMockCard(c));
    const updated = [...realCards, fullCard];
    await saveCards(updated);
    return fullCard;
  };

  const removeCard = async (id: string) => {
    const updated = cards.filter((c) => c.id !== id);
    await saveCards(updated);
  };

  const updateCard = async (id: string, updates: Partial<AppCardItem>) => {
    const updated = cards.map((c) => (c.id === id ? { ...c, ...updates } : c));
    await saveCards(updated);
  };

  const resetCards = async () => {
    await saveCards(DEFAULT_INITIAL_CARDS);
  };

  return (
    <CardContext.Provider value={{ cards, addCard, removeCard, updateCard, resetCards }}>
      {children}
    </CardContext.Provider>
  );
};

export const useCards = () => useContext(CardContext);
