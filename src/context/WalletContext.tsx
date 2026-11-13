import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';
import { useAuth } from './AuthContext';

export interface LedgerItem {
  id: string;
  tx_type: string;
  points_delta: number;
  cash_paise_delta: number;
  cash_rupees_delta: number;
  balance_after_points: number;
  balance_after_paise: number;
  balance_after_rupees: number;
  order_id?: string;
  redemption_id?: string;
  description?: string;
  created_at: string;
}

export interface WalletState {
  ciPoints: number;
  cashRupees: number;
  cashPaise: number;
  lifetimeEarnedPoints: number;
  lifetimeRedeemedPoints: number;
  lifetimeEarnedRupees: number;
  lifetimeRedeemedRupees: number;
  appRatingClaimed: boolean;
}

interface WalletContextType {
  wallet: WalletState;
  ledger: LedgerItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  refreshWallet: () => Promise<void>;
  withdraw: (type: 'cashback' | 'points', amount: number) => Promise<{ success: boolean; error?: string; data?: any }>;
  claimAppRatingReward: (rating?: number, feedback?: string) => Promise<{
    success: boolean;
    alreadyClaimed?: boolean;
    pointsAwarded?: number;
    balance_after_points?: number;
    ledgerEntryId?: string;
    error?: string;
  }>;
  creditPoints: (points: number, orderId?: string, description?: string) => Promise<boolean>;
  creditCashback: (amountRupees: number, orderId?: string, description?: string) => Promise<boolean>;
}

const DEFAULT_WALLET: WalletState = {
  ciPoints: 0,
  cashRupees: 0,
  cashPaise: 0,
  lifetimeEarnedPoints: 0,
  lifetimeRedeemedPoints: 0,
  lifetimeEarnedRupees: 0,
  lifetimeRedeemedRupees: 0,
  appRatingClaimed: false,
};

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [wallet, setWallet] = useState<WalletState>(DEFAULT_WALLET);
  const [ledger, setLedger] = useState<LedgerItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const activeUserId = token && user?.id ? user.id : null;
  const activeUserIdRef = useRef<string | null>(activeUserId);
  activeUserIdRef.current = activeUserId;

  const walletCacheKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET, activeUserId);
  const ledgerCacheKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_LEDGER, activeUserId);
  const walletViewedKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_VIEWED, activeUserId);

  // 1. Fetch authoritative wallet and ledger from server
  const fetchWallet = useCallback(async () => {
    const requestUserId = activeUserId;
    if (!token || !requestUserId) {
      setWallet(DEFAULT_WALLET);
      setLedger([]);
      setIsRefreshing(false);
      setIsLoading(false);
      return;
    }

    const reqWalletKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET, requestUserId);
    const reqLedgerKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_LEDGER, requestUserId);

    try {
      setIsRefreshing(true);
      const [balRes, ledgerRes] = await Promise.all([
        apiRequest<{ success: boolean; balance: any }>('/wallet/balance', { timeoutMs: 8000 }).catch((err) => {
          if (!err?.message?.includes('token') && !err?.message?.includes('401')) {
            console.warn('[WalletContext] /wallet/balance failed:', err.message);
          }
          return null;
        }),
        apiRequest<{ success: boolean; entries: LedgerItem[] }>('/wallet/ledger?limit=30', { timeoutMs: 8000 }).catch((err) => {
          if (!err?.message?.includes('token') && !err?.message?.includes('401')) {
            console.warn('[WalletContext] /wallet/ledger failed:', err.message);
          }
          return null;
        }),
      ]);

      // Ignore stale responses if the user signed out or switched accounts mid-flight
      if (activeUserIdRef.current !== requestUserId) {
        return;
      }

      if (balRes?.success && balRes.balance) {
        const b = balRes.balance;
        const newWallet: WalletState = {
          ciPoints: b.ci_points ?? 0,
          cashPaise: b.cash_paise ?? 0,
          cashRupees: b.cash_rupees ?? (b.cash_paise ? b.cash_paise / 100 : 0),
          lifetimeEarnedPoints: b.lifetime_earned_points ?? 0,
          lifetimeRedeemedPoints: b.lifetime_redeemed_points ?? 0,
          lifetimeEarnedRupees: b.lifetime_earned_rupees ?? 0,
          lifetimeRedeemedRupees: b.lifetime_redeemed_rupees ?? 0,
          appRatingClaimed: Boolean(b.app_rating_claimed ?? (balRes as any)?.app_rating_claimed),
        };
        setWallet((prev) => {
          if (walletViewedKey && (newWallet.ciPoints > prev.ciPoints || newWallet.cashRupees > prev.cashRupees)) {
            AsyncStorage.removeItem(walletViewedKey).catch(() => { });
          }
          return newWallet;
        });
        if (reqWalletKey) {
          AsyncStorage.setItem(reqWalletKey, JSON.stringify(newWallet)).catch(() => { });
        }
      }

      if (ledgerRes?.success && Array.isArray(ledgerRes.entries)) {
        setLedger(ledgerRes.entries);
        if (reqLedgerKey) {
          AsyncStorage.setItem(reqLedgerKey, JSON.stringify(ledgerRes.entries)).catch(() => { });
        }
      }
    } catch (err: any) {
      console.warn('[WalletContext] Error refreshing wallet:', err?.message);
    } finally {
      if (activeUserIdRef.current === requestUserId) {
        setIsRefreshing(false);
        setIsLoading(false);
      }
    }
  }, [token, activeUserId]);

  // 2. Reset in-memory state on sign-out/account switch, hydrate user-scoped cache, then sync server
  useEffect(() => {
    setWallet(DEFAULT_WALLET);
    setLedger([]);

    if (!token || !activeUserId || !walletCacheKey || !ledgerCacheKey) {
      setIsRefreshing(false);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    (async () => {
      try {
        const [cachedW, cachedL] = await Promise.all([
          AsyncStorage.getItem(walletCacheKey),
          AsyncStorage.getItem(ledgerCacheKey),
        ]);
        if (isMounted && activeUserIdRef.current === activeUserId) {
          if (cachedW) {
            setWallet(JSON.parse(cachedW));
          }
          if (cachedL) {
            setLedger(JSON.parse(cachedL));
          }
        }
      } catch (err) {
        console.warn('[WalletContext] Failed to load cache:', err);
      } finally {
        if (isMounted && activeUserIdRef.current === activeUserId) {
          setIsLoading(false);
        }
      }
    })();

    fetchWallet();

    return () => {
      isMounted = false;
    };
  }, [token, activeUserId, walletCacheKey, ledgerCacheKey, fetchWallet]);

  // 3. Withdraw funds (Cashback or CI Points)
  const withdraw = useCallback(
    async (type: 'cashback' | 'points', amount: number): Promise<{ success: boolean; error?: string; data?: any }> => {
      if (!token) {
        return { success: false, error: 'Please log in to withdraw.' };
      }

      // Pre-check client side before network call
      if (type === 'cashback' && amount > wallet.cashRupees) {
        return { success: false, error: `Insufficient cashback balance (Available: ₹${wallet.cashRupees.toFixed(2)})` };
      }
      if (type === 'points' && amount > wallet.ciPoints) {
        return { success: false, error: `Insufficient CI Points (Available: ${wallet.ciPoints.toLocaleString()} pts)` };
      }

      try {
        const res = await apiRequest<{
          success: boolean;
          error?: string;
          type: string;
          balance_after_cash_rupees?: number;
          balance_after_points?: number;
        }>('/wallet/withdraw', {
          method: 'POST',
          timeoutMs: 8000,
          body: JSON.stringify({
            type,
            amount,
            description: type === 'cashback' ? 'Cashback Withdrawal' : 'CI Points Redemption',
          }),
        });

        if (res.success) {
          // Immediately update authoritative balances
          setWallet((prev) => ({
            ...prev,
            cashRupees: res.balance_after_cash_rupees ?? (type === 'cashback' ? Math.max(0, prev.cashRupees - amount) : prev.cashRupees),
            ciPoints: res.balance_after_points ?? (type === 'points' ? Math.max(0, prev.ciPoints - amount) : prev.ciPoints),
          }));
          // Refresh full ledger in background
          fetchWallet();
          return { success: true, data: res };
        } else {
          return { success: false, error: res.error || 'Withdrawal failed' };
        }
      } catch (err: any) {
        return { success: false, error: err.message || 'Withdrawal request failed' };
      }
    },
    [token, wallet, fetchWallet]
  );

  // 4. Earn points helper — refreshed from authoritative server ledger
  const creditPoints = useCallback(
    async (_points: number, _orderId?: string, _description?: string): Promise<boolean> => {
      if (!token) return false;
      try {
        if (walletViewedKey) {
          await AsyncStorage.removeItem(walletViewedKey);
        }
        await fetchWallet();
        return true;
      } catch (err) {
        console.warn('[WalletContext] refresh after creditPoints failed:', err);
        return false;
      }
    },
    [token, walletViewedKey, fetchWallet]
  );

  // 5. Earn cashback helper — refreshed from authoritative server ledger
  const creditCashback = useCallback(
    async (_amountRupees: number, _orderId?: string, _description?: string): Promise<boolean> => {
      if (!token) return false;
      try {
        if (walletViewedKey) {
          await AsyncStorage.removeItem(walletViewedKey);
        }
        await fetchWallet();
        return true;
      } catch (err) {
        console.warn('[WalletContext] refresh after creditCashback failed:', err);
        return false;
      }
    },
    [token, walletViewedKey, fetchWallet]
  );

  const claimAppRatingReward = useCallback(
    async (rating = 5, feedback?: string) => {
      if (!token || !activeUserId) {
        return { success: false, error: 'Please sign in to earn 150 CI Points.' };
      }
      const reqWalletKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET, activeUserId);
      const reqLedgerKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_LEDGER, activeUserId);
      try {
        const res = await apiRequest<{
          success: boolean;
          alreadyClaimed?: boolean;
          app_rating_claimed?: boolean;
          pointsAwarded?: number;
          balance_after_points?: number;
          balance_after_cash_rupees?: number;
          ledgerEntryId?: string;
          error?: string;
        }>('/wallet/rate-app-reward', {
          method: 'POST',
          timeoutMs: 8000,
          body: JSON.stringify({
            rating,
            ...(feedback && feedback.trim() ? { feedback: feedback.trim() } : {}),
          }),
        });

        if (!res?.success) {
          return { success: false, error: res?.error || 'Failed to claim rating reward' };
        }

        const awarded = res.alreadyClaimed ? 0 : (res.pointsAwarded ?? 150);

        setWallet((prev) => {
          const updated: WalletState = {
            ...prev,
            ciPoints: typeof res.balance_after_points === 'number' ? res.balance_after_points : prev.ciPoints + awarded,
            cashRupees: typeof res.balance_after_cash_rupees === 'number' ? res.balance_after_cash_rupees : prev.cashRupees,
            cashPaise:
              typeof res.balance_after_cash_rupees === 'number'
                ? Math.round(res.balance_after_cash_rupees * 100)
                : prev.cashPaise,
            lifetimeEarnedPoints: prev.lifetimeEarnedPoints + awarded,
            appRatingClaimed: true,
          };
          if (reqWalletKey) {
            AsyncStorage.setItem(reqWalletKey, JSON.stringify(updated)).catch(() => { });
          }
          return updated;
        });

        if (awarded > 0) {
          const optimisticEntry: LedgerItem = {
            id: res.ledgerEntryId || `app-rating-${activeUserId}`,
            tx_type: 'EARN_ADMIN',
            points_delta: awarded,
            cash_paise_delta: 0,
            cash_rupees_delta: 0,
            balance_after_points:
              typeof res.balance_after_points === 'number' ? res.balance_after_points : wallet.ciPoints + awarded,
            balance_after_paise: wallet.cashPaise,
            balance_after_rupees: wallet.cashRupees,
            description: 'Rate Cikka & Earn 150 CI Points',
            created_at: new Date().toISOString(),
          };
          setLedger((prev) => {
            const exists = prev.some(
              (entry) => entry.id === optimisticEntry.id || /rate\s+cikka/i.test(entry.description || '')
            );
            const next = exists ? prev : [optimisticEntry, ...prev];
            if (reqLedgerKey) {
              AsyncStorage.setItem(reqLedgerKey, JSON.stringify(next)).catch(() => { });
            }
            return next;
          });
        }

        await fetchWallet();
        return res;
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to claim rating reward' };
      }
    },
    [token, activeUserId, wallet.ciPoints, wallet.cashPaise, wallet.cashRupees, fetchWallet]
  );

  return (
    <WalletContext.Provider
      value={{
        wallet,
        ledger,
        isLoading,
        isRefreshing,
        refreshWallet: fetchWallet,
        withdraw,
        claimAppRatingReward,
        creditPoints,
        creditCashback,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = (): WalletContextType => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
