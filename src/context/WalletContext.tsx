import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '../utils/sessionStorage';
import { useAuth } from './AuthContext';

import { runTryAsync } from '@/utils/tryFlow';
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
  /** WALLET (Rewards Wallet) or MAIN (Main Account). Older rows may omit it. */
  pool?: 'WALLET' | 'MAIN' | string;
  /** HOLD / RELEASED / REVERSED when the server provides it. */
  status?: string;
  created_at: string;
}

/** Display-only pending reward (GET /wallet/ledger `holds`, first page only). */
export interface LedgerHold {
  id: string;
  source?: 'BBPS' | 'REFERRAL' | string;
  label?: string;
  points: number;
  cash_paise: number;
  cash_rupees?: number;
  status: 'HOLD' | string;
  created_at?: string;
}

export interface WithdrawToMainResult {
  success: boolean;
  error?: string;
  /** REWARD_LOCK_ACK_REQUIRED | INSUFFICIENT_BALANCE | ... */
  code?: string;
  affectedOrders?: { orderId?: string; orderNumber?: string; points?: number; cashPaise?: number }[];
  data?: any;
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
  /** Rewards from payments Setu hasn't confirmed yet. Shown in the total, not withdrawable. */
  heldPoints: number;
  heldCashRupees: number;
  /** Main Account (the only spendable balances). */
  mainCiPoints: number;
  mainCashRupees: number;
  /** Part of the Rewards Wallet that can move to Main without locking any order. */
  freeWithdrawablePoints: number;
  freeWithdrawableCashRupees: number;
}

interface WalletContextType {
  wallet: WalletState;
  ledger: LedgerItem[];
  isLoading: boolean;
  isRefreshing: boolean;
  refreshWallet: () => Promise<void>;
  /** Withdraw from the Rewards Wallet. Points are whole points, cashback in rupees (up to 2 decimals). */
  withdraw: (type: 'cashback' | 'points', amount: number, acknowledgeLock?: boolean) => Promise<WithdrawToMainResult>;
  /** Cursor-paged ledger (used by the "See More" history). */
  fetchLedgerPage: (limit: number, cursor?: string | null) => Promise<{ entries: LedgerItem[]; nextCursor: string | null; holds: LedgerHold[] }>;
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

export const isBypassUserPhone = (phoneRaw?: string | null): boolean => {
  if (!phoneRaw) return false;
  const digits = phoneRaw.replace(/\D/g, '');
  return (
    digits === '1111111111' ||
    digits === '11111111111' ||
    digits === '911111111111' ||
    digits === '9111111111111' ||
    digits.endsWith('1111111111')
  );
};

export const isBypassAccount = (user?: { id?: string; phone?: string } | null): boolean => {
  if (!user) return false;
  if (user.id === 'dev-bypass-1' || user.id === 'dev-bypass-user-id') return true;
  return isBypassUserPhone(user.phone);
};

const DEFAULT_WALLET: WalletState = {
  ciPoints: 0,
  cashRupees: 0,
  cashPaise: 0,
  lifetimeEarnedPoints: 0,
  lifetimeRedeemedPoints: 0,
  lifetimeEarnedRupees: 0,
  lifetimeRedeemedRupees: 0,
  appRatingClaimed: false,
  heldPoints: 0,
  heldCashRupees: 0,
  mainCiPoints: 0,
  mainCashRupees: 0,
  freeWithdrawablePoints: 0,
  freeWithdrawableCashRupees: 0,
};

const BYPASS_DEFAULT_WALLET: WalletState = {
  ciPoints: 100000,
  cashRupees: 10000,
  cashPaise: 1000000,
  lifetimeEarnedPoints: 100000,
  lifetimeRedeemedPoints: 0,
  lifetimeEarnedRupees: 10000,
  lifetimeRedeemedRupees: 0,
  appRatingClaimed: false,
  heldPoints: 0,
  heldCashRupees: 0,
  mainCiPoints: 0,
  mainCashRupees: 0,
  freeWithdrawablePoints: 100000,
  freeWithdrawableCashRupees: 10000,
};

const BYPASS_DEFAULT_LEDGER: LedgerItem[] = [
  {
    id: 'bypass-initial-points',
    tx_type: 'EARN_SIGNUP',
    points_delta: 100000,
    cash_paise_delta: 0,
    cash_rupees_delta: 0,
    balance_after_points: 100000,
    balance_after_paise: 0,
    balance_after_rupees: 0,
    description: 'Dev Bypass Account Welcome CI Points Bonus',
    created_at: new Date().toISOString(),
  },
  {
    id: 'bypass-initial-cashback',
    tx_type: 'EARN_CASHBACK',
    points_delta: 0,
    cash_paise_delta: 1000000,
    cash_rupees_delta: 10000,
    balance_after_points: 100000,
    balance_after_paise: 1000000,
    balance_after_rupees: 10000,
    description: 'Dev Bypass Account Welcome Cashback Bonus',
    created_at: new Date().toISOString(),
  },
];

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const isBypass = isBypassAccount(user);
  const [wallet, setWallet] = useState<WalletState>(isBypass ? BYPASS_DEFAULT_WALLET : DEFAULT_WALLET);
  const [ledger, setLedger] = useState<LedgerItem[]>(isBypass ? BYPASS_DEFAULT_LEDGER : []);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const activeUserId = token && user?.id ? user.id : null;
  const pendingWithdrawKeys = useRef<Map<string, string>>(new Map());
  const activeUserIdRef = useRef<string | null>(activeUserId);
  activeUserIdRef.current = activeUserId;

  const walletCacheKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET, activeUserId);
  const ledgerCacheKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_LEDGER, activeUserId);
  const walletViewedKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_VIEWED, activeUserId);

  // 1. Fetch authoritative wallet and ledger from server
  const fetchWallet = useCallback(async () => {
    const requestUserId = activeUserId;
    const currentIsBypass = isBypassAccount(user);
    if (!token || !requestUserId) {
      setWallet(currentIsBypass ? BYPASS_DEFAULT_WALLET : DEFAULT_WALLET);
      setLedger(currentIsBypass ? BYPASS_DEFAULT_LEDGER : []);
      setIsRefreshing(false);
      setIsLoading(false);
      return;
    }

    const reqWalletKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET, requestUserId);
    const reqLedgerKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_LEDGER, requestUserId);

    return await runTryAsync(async () => {
      setIsRefreshing(true);
      const [balRes, ledgerRes] = await Promise.all([
        apiRequest<{ success: boolean; balance: any; wallet?: any; main?: any; freeWithdrawable?: any }>('/wallet/balance', { timeoutMs: 8000 }).catch((err) => {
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
          ciPoints: currentIsBypass ? Math.max(b.ci_points ?? 0, 100000) : (b.ci_points ?? 0),
          cashPaise: currentIsBypass ? Math.max(b.cash_paise ?? 0, 1000000) : (b.cash_paise ?? 0),
          cashRupees: currentIsBypass
            ? Math.max(b.cash_rupees ?? (b.cash_paise ? b.cash_paise / 100 : 0), 10000)
            : (b.cash_rupees ?? (b.cash_paise ? b.cash_paise / 100 : 0)),
          lifetimeEarnedPoints: currentIsBypass
            ? Math.max(b.lifetime_earned_points ?? 0, 100000)
            : (b.lifetime_earned_points ?? 0),
          lifetimeRedeemedPoints: b.lifetime_redeemed_points ?? 0,
          lifetimeEarnedRupees: currentIsBypass
            ? Math.max(b.lifetime_earned_rupees ?? 0, 10000)
            : (b.lifetime_earned_rupees ?? 0),
          lifetimeRedeemedRupees: b.lifetime_redeemed_rupees ?? 0,
          appRatingClaimed: Boolean(b.app_rating_claimed ?? (balRes as any)?.app_rating_claimed),
          heldPoints: Math.max(0, Number(b.held_points ?? 0) || 0),
          heldCashRupees: Math.max(0, Number(b.held_cash_rupees ?? (b.held_cash_paise ? b.held_cash_paise / 100 : 0)) || 0),
          mainCiPoints: Math.max(0, Number(balRes.main?.ciPoints ?? 0) || 0),
          mainCashRupees: Math.max(0, Number(balRes.main?.cashPaise ?? 0) || 0) / 100,
          // If the server omits freeWithdrawable, fall back to the full (non-held) wallet balance.
          freeWithdrawablePoints: Math.max(0, Number(balRes.freeWithdrawable?.ciPoints ?? b.ci_points ?? 0) || 0),
          freeWithdrawableCashRupees: Math.max(0, Number(balRes.freeWithdrawable?.cashPaise ?? b.cash_paise ?? 0) || 0) / 100,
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
      } else if (currentIsBypass) {
        // Built standalone APK fallback / offline guarantee for bypass account
        setWallet((prev) => ({
          ...prev,
          ciPoints: Math.max(prev.ciPoints, 100000),
          cashRupees: Math.max(prev.cashRupees, 10000),
          cashPaise: Math.max(prev.cashPaise, 1000000),
          lifetimeEarnedPoints: Math.max(prev.lifetimeEarnedPoints, 100000),
          lifetimeEarnedRupees: Math.max(prev.lifetimeEarnedRupees, 10000),
        }));
      }

      if (ledgerRes?.success && Array.isArray(ledgerRes.entries) && ledgerRes.entries.length > 0) {
        setLedger(ledgerRes.entries);
        if (reqLedgerKey) {
          AsyncStorage.setItem(reqLedgerKey, JSON.stringify(ledgerRes.entries)).catch(() => { });
        }
      } else if (currentIsBypass) {
        setLedger((prev) => (prev.length > 0 ? prev : BYPASS_DEFAULT_LEDGER));
      }
    }, async (err: any) => {
      console.warn('[WalletContext] Error refreshing wallet:', err?.message);
      if (currentIsBypass) {
        setWallet((prev) => ({
          ...prev,
          ciPoints: Math.max(prev.ciPoints, 100000),
          cashRupees: Math.max(prev.cashRupees, 10000),
          cashPaise: Math.max(prev.cashPaise, 1000000),
          lifetimeEarnedPoints: Math.max(prev.lifetimeEarnedPoints, 100000),
          lifetimeEarnedRupees: Math.max(prev.lifetimeEarnedRupees, 10000),
        }));
      }
    }, async () => {
      if (activeUserIdRef.current === requestUserId) {
        setIsRefreshing(false);
        setIsLoading(false);
      }
    });
  }, [token, activeUserId, user, walletViewedKey]);

  // 2. Reset in-memory state on sign-out/account switch, hydrate user-scoped cache, then sync server
  useEffect(() => {
    const currentIsBypass = isBypassAccount(user);
    setWallet(currentIsBypass ? BYPASS_DEFAULT_WALLET : DEFAULT_WALLET);
    setLedger(currentIsBypass ? BYPASS_DEFAULT_LEDGER : []);

    if (!token || !activeUserId || !walletCacheKey || !ledgerCacheKey) {
      setIsRefreshing(false);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    (async () => {
      return await runTryAsync(async () => {
        const [cachedW, cachedL] = await Promise.all([
          AsyncStorage.getItem(walletCacheKey),
          AsyncStorage.getItem(ledgerCacheKey),
        ]);
        if (isMounted && activeUserIdRef.current === activeUserId) {
          if (cachedW) {
            const parsed = JSON.parse(cachedW);
            if (currentIsBypass) {
              setWallet({
                ...BYPASS_DEFAULT_WALLET,
                ...parsed,
                ciPoints: Math.max(parsed.ciPoints ?? 0, 100000),
                cashRupees: Math.max(parsed.cashRupees ?? 0, 10000),
                cashPaise: Math.max(parsed.cashPaise ?? 0, 1000000),
                lifetimeEarnedPoints: Math.max(parsed.lifetimeEarnedPoints ?? 0, 100000),
                lifetimeEarnedRupees: Math.max(parsed.lifetimeEarnedRupees ?? 0, 10000),
              });
            } else {
              setWallet({ ...DEFAULT_WALLET, ...parsed });
            }
          } else if (currentIsBypass) {
            setWallet(BYPASS_DEFAULT_WALLET);
          }
          if (cachedL) {
            const parsedL = JSON.parse(cachedL);
            setLedger(Array.isArray(parsedL) && parsedL.length > 0 ? parsedL : (currentIsBypass ? BYPASS_DEFAULT_LEDGER : []));
          } else if (currentIsBypass) {
            setLedger(BYPASS_DEFAULT_LEDGER);
          }
        }
      }, async (err) => {
        console.warn('[WalletContext] Failed to load cache:', err);
      }, async () => {
        if (isMounted && activeUserIdRef.current === activeUserId) {
          setIsLoading(false);
        }
      });
    })();

    fetchWallet();

    return () => {
      isMounted = false;
    };
  }, [token, activeUserId, walletCacheKey, ledgerCacheKey, fetchWallet, user]);

  // 3. Withdraw Rewards Wallet -> Main Account (server decides about order locks)
  const withdraw = useCallback(
    async (type: 'cashback' | 'points', amount: number, acknowledgeLock = false): Promise<WithdrawToMainResult> => {
      if (!token) {
        return { success: false, error: 'Please log in to withdraw.' };
      }
      // Points: whole points. Cashback: the backend accepts integer paise, so allow 2 decimals.
      const units = type === 'cashback' ? Math.round((Number(amount) || 0) * 100) : Math.floor(Number(amount) || 0);
      if (units <= 0) return { success: false, error: 'Please enter a valid amount.' };
      const currency = type === 'cashback' ? 'CASH' : 'POINTS';
      // Reuse the key for a still-pending attempt so a retry after a timeout cannot withdraw twice.
      const pendingId = `${currency}:${units}`;
      let idemKey = pendingWithdrawKeys.current.get(pendingId);
      if (!idemKey) {
        idemKey = `wd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
        pendingWithdrawKeys.current.set(pendingId, idemKey);
      }
      try {
        const res = await apiRequest<any>('/wallet/withdraw-to-main', {
          method: 'POST',
          timeoutMs: 10000,
          body: JSON.stringify({
            amount: units, // cash is sent in paise
            currency,
            ...(acknowledgeLock ? { acknowledgeLock: true } : {}),
            idempotencyKey: idemKey,
          }),
        });
        // A server response (success or not) is definitive.
        pendingWithdrawKeys.current.delete(pendingId);
        if (res?.success) {
          await fetchWallet();
          return { success: true, data: res };
        }
        return { success: false, error: res?.error || 'Withdrawal failed', code: res?.code };
      } catch (err: any) {
        const body = err?.data ?? err?.body ?? err?.response ?? null;
        const code = body?.code ?? err?.code;
        const status = err?.status ?? err?.statusCode;
        // Only a real HTTP response is definitive; timeouts/network errors keep the key for the retry.
        if (typeof status === 'number' && status >= 400) {
          pendingWithdrawKeys.current.delete(pendingId);
        }
        if (code === 'REWARD_LOCK_ACK_REQUIRED' || (status === 409 && Array.isArray(body?.affectedOrders))) {
          return {
            success: false,
            code: 'REWARD_LOCK_ACK_REQUIRED',
            affectedOrders: Array.isArray(body?.affectedOrders) ? body.affectedOrders : [],
            error: 'Confirmation required',
          };
        }
        if (code === 'INSUFFICIENT_BALANCE' || status === 422) {
          return { success: false, code: 'INSUFFICIENT_BALANCE', error: 'Not enough balance in your Rewards Wallet.' };
        }
        return { success: false, code, error: err?.message || 'Withdrawal request failed' };
      }
    },
    [token, fetchWallet]
  );

  const fetchLedgerPage = useCallback(
    async (limit: number, cursor?: string | null) => {
      try {
        const qs = `limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
        const res = await apiRequest<{ success: boolean; entries: LedgerItem[]; holds?: LedgerHold[]; next_cursor?: string | null }>(
          `/wallet/ledger?${qs}`,
          { timeoutMs: 8000 }
        );
        return {
          entries: Array.isArray(res?.entries) ? res.entries : [],
          nextCursor: res?.next_cursor ?? null,
          holds: Array.isArray(res?.holds) ? res.holds : [],
        };
      } catch {
        return { entries: [], nextCursor: null, holds: [] as LedgerHold[] };
      }
    },
    []
  );

  // 4. Earn points helper — refreshed from authoritative server ledger
  const creditPoints = useCallback(
    async (points: number, _orderId?: string, _description?: string): Promise<boolean> => {
      if (!token) return false;
      try {
        if (walletViewedKey) {
          await AsyncStorage.removeItem(walletViewedKey);
        }
        if (isBypassAccount(user)) {
          setWallet((prev) => {
            const nextPoints = prev.ciPoints + points;
            const updated: WalletState = {
              ...prev,
              ciPoints: nextPoints,
              lifetimeEarnedPoints: prev.lifetimeEarnedPoints + points,
            };
            if (walletCacheKey) {
              AsyncStorage.setItem(walletCacheKey, JSON.stringify(updated)).catch(() => {});
            }
            return updated;
          });
        }
        await fetchWallet();
        return true;
      } catch (err) {
        console.warn('[WalletContext] refresh after creditPoints failed:', err);
        return false;
      }
    },
    [token, walletViewedKey, fetchWallet, user, walletCacheKey]
  );

  // 5. Earn cashback helper — refreshed from authoritative server ledger
  const creditCashback = useCallback(
    async (amountRupees: number, _orderId?: string, _description?: string): Promise<boolean> => {
      if (!token) return false;
      try {
        if (walletViewedKey) {
          await AsyncStorage.removeItem(walletViewedKey);
        }
        if (isBypassAccount(user)) {
          setWallet((prev) => {
            const nextCash = prev.cashRupees + amountRupees;
            const updated: WalletState = {
              ...prev,
              cashRupees: nextCash,
              cashPaise: Math.round(nextCash * 100),
              lifetimeEarnedRupees: prev.lifetimeEarnedRupees + amountRupees,
            };
            if (walletCacheKey) {
              AsyncStorage.setItem(walletCacheKey, JSON.stringify(updated)).catch(() => {});
            }
            return updated;
          });
        }
        await fetchWallet();
        return true;
      } catch (err) {
        console.warn('[WalletContext] refresh after creditCashback failed:', err);
        return false;
      }
    },
    [token, walletViewedKey, fetchWallet, user, walletCacheKey]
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

  const value = useMemo<WalletContextType>(
    () => ({
      wallet,
      ledger,
      isLoading,
      isRefreshing,
      refreshWallet: fetchWallet,
      withdraw,
      fetchLedgerPage,
      claimAppRatingReward,
      creditPoints,
      creditCashback,
    }),
    [wallet, ledger, isLoading, isRefreshing, fetchWallet, withdraw, fetchLedgerPage, claimAppRatingReward, creditPoints, creditCashback]
  );

  return (
    <WalletContext.Provider value={value}>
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
