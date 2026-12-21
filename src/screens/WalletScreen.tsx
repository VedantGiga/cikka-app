import { WalletHeroBanner, type WalletMode } from '@/components/wallet/WalletHeroBanner';
import { entriesForTab, outgoingForTab, WalletHistorySheet } from '@/components/wallet/WalletHistory';
import { WalletQuickPills, type QuickPillItem } from '@/components/wallet/WalletQuickPills';
import { WalletRecentHistory, type WalletTxRowData } from '@/components/wallet/WalletRecentHistory';
import { WalletWithdrawalBatches, type WithdrawalBatchItem } from '@/components/wallet/WalletWithdrawalBatches';
import { WalletWithdrawSheet, type WithdrawReceiptData } from '@/components/wallet/WalletWithdrawSheet';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import '@/utils/applyGlobalFont';
import { formatLedgerEntry } from '@/utils/ledgerDisplay';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import {
  buildWithdrawalPresets,
  formatWithdrawalValue,
  getDefaultWithdrawalAmount,
  normalizeAvailableBalance,
} from '@/utils/withdrawalPresets';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface WalletScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const MODE_EASING = Easing.bezier(0.22, 1, 0.36, 1);

function formatShortDate(iso?: string): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

function formatDateTimeLabel(iso?: string): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function WalletScreen({ onNavigate, onBack, data }: WalletScreenProps) {
  useAdaptiveAndroidNavBar('#f4f4f6');
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { wallet, ledger, isRefreshing, refreshWallet, withdraw } = useWallet();
  const { isTablet, appWidth, appHeight } = useResponsiveLayout();

  const initialTab: WalletMode =
    data?.tab === 'cashback' || data?.initialTab === 'cashback' ? 'cashback' : 'points';
  const [mode, setMode] = useState<WalletMode>(initialTab);
  const modeProgress = useSharedValue(initialTab === 'cashback' ? 1 : 0);

  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<WithdrawReceiptData | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const contentScale = isTablet ? Math.min(1.18, Math.max(1.06, Math.min(appWidth, appHeight) / 580)) : 1;

  // Derive account last4 if available
  const accountLast4 = useMemo(() => {
    const raw = String((user as any)?.bankLast4 || (user as any)?.accountLast4 || '').replace(/\D/g, '');
    return raw.length >= 4 ? raw.slice(-4) : '4821';
  }, [user]);

  // Mode switching with UI-thread crossfade
  const handleSwitchMode = useCallback(
    (next: WalletMode) => {
      if (next === mode) return;
      setMode(next);
      modeProgress.value = withTiming(next === 'cashback' ? 1 : 0, {
        duration: 720,
        easing: MODE_EASING,
      });
    },
    [mode, modeProgress]
  );

  // Balances & withdrawal limits for active mode
  const isCashback = mode === 'cashback';
  const availableBalance = useMemo(() => {
    const raw = isCashback ? wallet.cashRupees : wallet.ciPoints;
    return normalizeAvailableBalance(raw, isCashback);
  }, [isCashback, wallet.cashRupees, wallet.ciPoints]);

  const formattedHeroBalance = useMemo(() => {
    if (isCashback) {
      return `₹${availableBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    return Math.floor(availableBalance).toLocaleString('en-IN');
  }, [isCashback, availableBalance]);

  const quickPills = useMemo<QuickPillItem[]>(() => {
    const rawPresets = buildWithdrawalPresets(availableBalance, {
      allowDecimals: isCashback,
      maxCap: availableBalance,
    }).filter((p) => p.label !== 'Max');
    const out: QuickPillItem[] = [];
    for (let i = 0; i < 3; i++) {
      const opt = rawPresets[i];
      const val = opt ? Number(opt.val) : 0;
      const valid = availableBalance > 0 && Number.isFinite(val) && val > 0 && val < availableBalance;
      out.push({
        value: valid ? val : 0,
        label: valid ? (isCashback ? `₹${formatWithdrawalValue(val, true)}` : formatWithdrawalValue(val, false)) : '—',
        isMax: false,
        disabled: !valid,
      });
    }
    out.push({
      value: availableBalance,
      label: 'Max',
      isMax: true,
      disabled: availableBalance <= 0,
    });
    return out;
  }, [availableBalance, isCashback]);

  // Recent 5 transactions for active mode
  const tabLedger = useMemo(() => entriesForTab(ledger, mode), [ledger, mode]);

  const recentRows = useMemo<WalletTxRowData[]>(() => {
    return tabLedger.slice(0, 5).map((item) => {
      const fmt = formatLedgerEntry(item.description, item.tx_type);
      const delta = isCashback ? Number(item.cash_rupees_delta) || 0 : Number(item.points_delta) || 0;
      const isIncoming = delta >= 0;
      const abs = Math.abs(delta);
      const signedAmount = isCashback
        ? `${isIncoming ? '+' : '-'}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
        : `${isIncoming ? '+' : '-'}${Math.floor(abs).toLocaleString('en-IN')} CI`;
      return {
        id: item.id,
        title: fmt.title || 'Wallet Transaction',
        meta: formatDateTimeLabel(item.created_at),
        signedAmount,
        isIncoming,
      };
    });
  }, [tabLedger, isCashback]);

  // Withdrawal batches derived from outgoing ledger entries + lifetime totals
  const batchSummary = useMemo(() => {
    const outgoing = outgoingForTab(ledger, mode, 10);
    const totalFromWallet = isCashback
      ? Number(wallet.lifetimeRedeemedRupees) || 0
      : Number(wallet.lifetimeRedeemedPoints) || 0;

    const summedBatches = outgoing.reduce((acc, item) => {
      const d = isCashback ? Math.abs(Number(item.cash_rupees_delta) || 0) : Math.abs(Number(item.points_delta) || 0);
      return acc + d;
    }, 0);

    const totalWithdrawn = totalFromWallet > 0 ? totalFromWallet : summedBatches;
    const milestone = isCashback ? 1000 : 5000;
    const progressPct = milestone > 0 ? Math.min(100, Math.round((totalWithdrawn / milestone) * 100)) : 100;
    const remaining = Math.max(0, milestone - totalWithdrawn);

    const batches: WithdrawalBatchItem[] = outgoing.map((item, idx) => {
      const amt = isCashback
        ? Math.abs(Number(item.cash_rupees_delta) || 0)
        : Math.abs(Number(item.points_delta) || 0);
      const num = Math.max(1, outgoing.length - idx + (isCashback ? 6 : 10));
      return {
        id: `Batch #${String(num).padStart(2, '0')}`,
        amountFormatted: isCashback
          ? `₹${amt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
          : `${Math.floor(amt).toLocaleString('en-IN')} CI`,
        date: formatShortDate(item.created_at),
        account: `Main A/C ••${accountLast4}`,
      };
    });

    return {
      totalFormatted: isCashback
        ? `₹${totalWithdrawn.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
        : Math.floor(totalWithdrawn).toLocaleString('en-IN'),
      unitLabel: isCashback ? 'Cashback' : 'CI Pts',
      tierName: isCashback ? 'Club Saver' : totalWithdrawn >= 5000 ? 'Platinum Tier' : 'Gold Tier',
      progressPct,
      remainingFormatted:
        remaining > 0
          ? isCashback
            ? `₹${remaining.toLocaleString('en-IN', { maximumFractionDigits: 2 })} to next tier`
            : `${Math.floor(remaining).toLocaleString('en-IN')} CI to Platinum`
          : 'Max Tier Unlocked!',
      batches,
    };
  }, [ledger, mode, isCashback, wallet.lifetimeRedeemedPoints, wallet.lifetimeRedeemedRupees, accountLast4]);

  // Open withdraw sheet (optionally prefilled from a quick pill)
  const openWithdrawSheet = useCallback(
    (prefill?: number | null) => {
      setReceipt(null);
      setWithdrawError(null);
      if (typeof prefill === 'number' && prefill > 0) {
        const capped = Math.min(prefill, availableBalance);
        setWithdrawAmount(String(isCashback ? Math.round(capped * 100) / 100 : Math.floor(capped)));
      } else {
        const def = getDefaultWithdrawalAmount(availableBalance, {
          allowDecimals: isCashback,
          maxCap: availableBalance,
        });
        setWithdrawAmount(def || '');
      }
      setWithdrawVisible(true);
    },
    [availableBalance, isCashback]
  );

  const closeWithdrawSheet = useCallback(() => {
    if (isSubmitting) return;
    setWithdrawVisible(false);
    setWithdrawError(null);
    setReceipt(null);
  }, [isSubmitting]);

  // Auto-open withdraw sheet when navigated from Reward Store / Cart prompt
  const autoOpenedRef = useRef(false);
  useEffect(() => {
    const requested = data?.openWithdraw === '1' || data?.openWithdraw === true;
    if (requested && !autoOpenedRef.current) {
      autoOpenedRef.current = true;
      const timer = setTimeout(() => openWithdrawSheet(null), 120);
      return () => clearTimeout(timer);
    }
  }, [data?.openWithdraw, openWithdrawSheet]);

  // Hardware back handler
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (historyOpen) {
        setHistoryOpen(false);
        return true;
      }
      if (withdrawVisible) {
        closeWithdrawSheet();
        return true;
      }
      if (onBack) {
        onBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [historyOpen, withdrawVisible, closeWithdrawSheet, onBack]);

  // Submit withdrawal (preserves REWARD_LOCK_ACK_REQUIRED confirmation flow)
  const submitWithdraw = useCallback(
    async (acknowledgeLock: boolean) => {
      const parsed = Number(withdrawAmount.trim());
      if (!parsed || Number.isNaN(parsed) || parsed <= 0) {
        setWithdrawError('Enter a valid amount to withdraw.');
        return;
      }
      if (parsed > availableBalance) {
        setWithdrawError('Amount exceeds your available balance.');
        return;
      }

      setWithdrawError(null);
      setIsSubmitting(true);
      try {
        const res = await withdraw(mode, parsed, acknowledgeLock);
        if (res.success) {
          const remaining = Math.max(0, availableBalance - parsed);
          setReceipt({
            amountLabel: isCashback
              ? `₹${parsed.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
              : `${Math.floor(parsed).toLocaleString('en-IN')} CI`,
            subLabel: isCashback
              ? 'Cashback credited to your Main Account'
              : 'CI Points credited to your Main Account',
            reference: String(res.data?.batchId || res.data?.reference || `CKW${Date.now().toString().slice(-6)}`),
            timestamp: formatDateTimeLabel(new Date().toISOString()),
            remainingLabel: isCashback
              ? `₹${remaining.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
              : `${Math.floor(remaining).toLocaleString('en-IN')} CI`,
          });
          refreshWallet().catch(() => {});
          return;
        }

        if (res.code === 'REWARD_LOCK_ACK_REQUIRED') {
          Alert.alert(
            'Order Return Window',
            res.error ||
              'Withdrawing rewards from recent Mall orders locks returns for those items. Continue?',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Continue',
                onPress: () => {
                  submitWithdraw(true);
                },
              },
            ]
          );
          return;
        }

        setWithdrawError(res.error || 'Could not complete withdrawal. Please try again.');
      } catch (err: any) {
        setWithdrawError(err?.message || 'Withdrawal failed. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [withdrawAmount, availableBalance, withdraw, mode, isCashback, refreshWallet]
  );

  const handleBackPress = useCallback(() => {
    if (onBack) onBack();
    else onNavigate?.('home');
  }, [onBack, onNavigate]);

  const handleHelpPress = useCallback(() => {
    onNavigate?.('help-support');
  }, [onNavigate]);

  const handleOpenHistory = useCallback(() => {
    setHistoryOpen(true);
  }, []);

  const handleCloseHistory = useCallback(() => {
    setHistoryOpen(false);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top gradient behind overscroll */}
      <LinearGradient
        colors={isCashback ? ['#030405', '#123a2e', '#f4f4f6'] : ['#040307', '#4d1958', '#f4f4f6']}
        locations={[0, 0.35, 0.58]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        overScrollMode="never"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshWallet}
            tintColor="#ffffff"
          />
        }
      >
        <WalletHeroBanner
          topInset={insets.top}
          mode={mode}
          modeProgress={modeProgress}
          formattedBalance={formattedHeroBalance}
          accountLast4={accountLast4}
          scale={contentScale}
          onBack={handleBackPress}
          onHelp={handleHelpPress}
          onSwitchMode={handleSwitchMode}
          onWithdraw={() => openWithdrawSheet(null)}
        />

        {/* Curved Sheet overlapping Hero */}
        <View style={[styles.walletSheet, { paddingBottom: Math.max(36, insets.bottom + 22) }]}>
          <WalletQuickPills
            mode={mode}
            pills={quickPills}
            onSelectAmount={(amt) => openWithdrawSheet(amt)}
          />

          <WalletRecentHistory
            mode={mode}
            totalCount={tabLedger.length}
            rows={recentRows}
            onPressSeeAll={handleOpenHistory}
          />

          <WalletWithdrawalBatches
            mode={mode}
            totalFormatted={batchSummary.totalFormatted}
            unitLabel={batchSummary.unitLabel}
            tierName={batchSummary.tierName}
            progressPct={batchSummary.progressPct}
            remainingFormatted={batchSummary.remainingFormatted}
            accountLast4={accountLast4}
            batches={batchSummary.batches}
          />
        </View>
      </ScrollView>

      <WalletWithdrawSheet
        visible={withdrawVisible}
        mode={mode}
        availableBalance={availableBalance}
        allowDecimals={isCashback}
        amountText={withdrawAmount}
        presets={quickPills}
        accountLast4={accountLast4}
        busy={isSubmitting}
        errorMsg={withdrawError}
        receipt={receipt}
        onChangeAmount={(txt) => {
          setWithdrawError(null);
          setWithdrawAmount(txt);
        }}
        onSelectPreset={(val) => {
          setWithdrawError(null);
          setWithdrawAmount(val > 0 ? String(val) : '');
        }}
        onConfirm={() => submitWithdraw(false)}
        onClose={closeWithdrawSheet}
        onOpenHistory={handleOpenHistory}
      />

      <WalletHistorySheet
        visible={historyOpen}
        tab={mode}
        onClose={handleCloseHistory}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f4f4f6',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#f4f4f6',
  },
  walletSheet: {
    flexGrow: 1,
    backgroundColor: '#f4f4f6',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -28,
    paddingTop: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
});
