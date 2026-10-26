import React, { createContext, useCallback, useContext, useMemo, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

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

const DEFAULT_INITIAL_CARDS: AppCardItem[] = [
  {
    id: 'hdfc-regalia',
    name: 'HDFC Regalia',
    bankName: 'HDFC Bank',
    last4: '4821',
    expiry: '12/28',
    cardholder: 'CIKKA MEMBER',
    dueText: 'Due in 4 days',
    balance: '₹28,450.00',
    dueAmount: '₹28,450.00',
    minDue: '₹2,500.00',
    dueDate: '28 Sep 2026',
    dueDay: 28,
    dueMonthIdx: 8,
    dueYear: 2026,
    gradient: ['#1e1b4b', '#0f172a'],
    color: '#093a74',
    network: 'mastercard',
    limit: '1,50,000',
    used: '28,450',
    bankType: 'hdfc',
  },
  {
    id: 'icici-sapphiro',
    name: 'ICICI Sapphiro',
    bankName: 'ICICI Bank',
    last4: '9012',
    expiry: '05/29',
    cardholder: 'CIKKA MEMBER',
    dueText: 'Due in 12 days',
    balance: '₹14,200.00',
    dueAmount: '₹14,200.00',
    minDue: '₹1,200.00',
    dueDate: '14 Oct 2026',
    dueDay: 14,
    dueMonthIdx: 9,
    dueYear: 2026,
    gradient: ['#31103f', '#0c0814'],
    color: '#7c2d12',
    network: 'visa',
    limit: '2,00,000',
    used: '14,200',
    bankType: 'icici',
  },
  {
    id: 'axis-magnus',
    name: 'Axis Magnus',
    bankName: 'Axis Bank',
    last4: '3341',
    expiry: '08/30',
    cardholder: 'CIKKA MEMBER',
    dueText: 'Due in 18 days',
    balance: '₹8,900.00',
    dueAmount: '₹8,900.00',
    minDue: '₹890.00',
    dueDate: '22 Oct 2026',
    dueDay: 22,
    dueMonthIdx: 9,
    dueYear: 2026,
    gradient: ['#1f1b2e', '#0d111a'],
    color: '#861f41',
    network: 'mastercard',
    limit: '3,00,000',
    used: '8,900',
    bankType: 'axis',
  },
];

const STORAGE_KEY = '@cikka_saved_cards_v1';

interface CardContextType {
  cards: AppCardItem[];
  addCard: (card: Partial<AppCardItem>) => Promise<AppCardItem>;
  removeCard: (id: string) => Promise<void>;
  updateCard: (id: string, updates: Partial<AppCardItem>) => Promise<void>;
  resetCards: () => Promise<void>;
}

const CardContext = createContext<CardContextType>({
  cards: DEFAULT_INITIAL_CARDS,
  addCard: async () => DEFAULT_INITIAL_CARDS[0],
  removeCard: async () => {},
  updateCard: async () => {},
  resetCards: async () => {},
});

export const CardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cards, setCards] = useState<AppCardItem[]>(DEFAULT_INITIAL_CARDS);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCards(parsed);
          }
        }
      } catch (err) {
        // Fallback to initial cards
      }
    })();
  }, []);

  const saveCards = useCallback(async (newCards: AppCardItem[]) => {
    setCards(newCards);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newCards));
    } catch (err) {
      console.warn('Failed to persist cards:', err);
    }
  }, []);

  const addCard = useCallback(async (newCard: Partial<AppCardItem>): Promise<AppCardItem> => {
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

    const fullCard: AppCardItem = {
      id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newCard.name || `${bankName} Credit Card`,
      bankName,
      last4: cleanLast4,
      expiry: newCard.expiry || '12/28',
      cardholder: (newCard.cardholder || 'CIKKA MEMBER').toUpperCase(),
      dueText: newCard.dueText || 'Due in 25 days',
      balance: newCard.balance || '₹0.00',
      dueAmount: newCard.dueAmount || '₹0.00',
      minDue: newCard.minDue || '₹0.00',
      dueDate: newCard.dueDate || '28 Oct 2026',
      dueDay: newCard.dueDay || 28,
      dueMonthIdx: newCard.dueMonthIdx ?? 9,
      dueYear: newCard.dueYear || 2026,
      gradient: newCard.gradient || ['#1e1b4b', '#0f172a'],
      color: newCard.color || '#093a74',
      network: cleanNetwork,
      limit: newCard.limit || '1,50,000',
      used: newCard.used || '0',
      bankType,
      ...newCard,
    };

    const updated = [...cards, fullCard];
    await saveCards(updated);
    return fullCard;
  }, [cards, saveCards]);

  const removeCard = useCallback(async (id: string) => {
    const updated = cards.filter((c) => c.id !== id);
    await saveCards(updated);
  }, [cards, saveCards]);

  const updateCard = useCallback(async (id: string, updates: Partial<AppCardItem>) => {
    const updated = cards.map((c) => (c.id === id ? { ...c, ...updates } : c));
    await saveCards(updated);
  }, [cards, saveCards]);

  const resetCards = useCallback(async () => {
    await saveCards(DEFAULT_INITIAL_CARDS);
  }, [saveCards]);

  const value = useMemo(
    () => ({ cards, addCard, removeCard, updateCard, resetCards }),
    [cards, addCard, removeCard, updateCard, resetCards]
  );

  return (
    <CardContext.Provider value={value}>
      {children}
    </CardContext.Provider>
  );
};

export const useCards = () => useContext(CardContext);
