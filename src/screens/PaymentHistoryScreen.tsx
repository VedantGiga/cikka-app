import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
  Platform,
  Animated,
  Share,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, Line, Polyline, Polygon, Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot, { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { BANK_IMAGE_MAP, BILLER_IMAGE_MAP, getBankOrBillerLogo } from '@/constants/billerLogos';
export { getBankOrBillerLogo, BILLER_IMAGE_MAP };
import { BillpayHistoryItem, BillpayStatus, cleanTxnId, getBillpayHistory, getBillpayPayment } from '@/api/billpay';
import { HeadlessSetuTransactionsSync } from '@/components/pay/HeadlessSetuTransactionsSync';
import { subscribeBillpayClosed } from '@/utils/billpayEvents';
import { formatReceiptDateTime, parseFlexibleDate } from '@/utils/dateFormat';

import { runTryAsync } from '@/utils/tryFlow';
import LoadErrorNotice from '@/components/common/LoadErrorNotice';

export const formatCikkaTxId = (
  dateInput?: string | number | Date | null,
  daySequenceIndex: number = 0
): string => {
  const parsed = dateInput instanceof Date ? dateInput : dateInput ? new Date(dateInput) : new Date();
  const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const xx = String(validDate.getDate()).padStart(2, '0');
  const yy = String(validDate.getMonth() + 1).padStart(2, '0');
  const zzz = String(validDate.getFullYear() % 1000).padStart(3, '0');
  const seqNum = 1 + Math.max(0, daySequenceIndex) * 7;
  const ddd = String(seqNum).padStart(3, '0');
  return `CKA-029${xx}${yy}${zzz}${ddd}`;
};

export const maskTxId = (id?: string) => {
  if (!id) return formatCikkaTxId(new Date(), 0);
  const clean = id.trim();
  if (/^CKA-029/i.test(clean)) return clean;
  const last3 = clean.slice(-3);
  return `CK-••••${last3}`;
};


export interface PaymentTransaction {
  id: string;
  name: string;
  dateStr: string;
  category: string;
  amount: string;
  status: 'Successful' | 'Pending' | 'Failed' | 'Refunded';
  iconType: 'card' | 'electricity' | 'mobile' | 'gas' | 'broadband';
  iconBg: string;
  iconColor: string;
  paymentMethod?: string;
  referenceId?: string;
  monthGroup: string;
  /** Set for BBPS bill payments made on Setu's screens (GET /bbps/history) */
  billpay?: BillpayHistoryItem;
}

/** "601.00" → "₹601.00", "123456.5" → "₹1,23,456.50" (Indian digit grouping) */
export const formatInr = (value?: string | number | null): string => {
  const num = typeof value === 'number' ? value : parseFloat(value ?? '');
  if (!Number.isFinite(num)) return '₹—';
  const [intPart, decPart] = Math.abs(num).toFixed(2).split('.');
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `${num < 0 ? '-' : ''}₹${grouped}.${decPart}`;
};

const BILLPAY_STATUS_LABEL: Record<BillpayStatus, PaymentTransaction['status']> = {
  SUCCESS: 'Successful',
  PENDING: 'Pending',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
};

const STATUS_STYLE: Record<PaymentTransaction['status'], { color: string; receiptText: string }> = {
  Successful: { color: '#16a34a', receiptText: 'Payment Completed & Settled' },
  Pending: { color: '#52525b', receiptText: 'Payment Pending' },
  Failed: { color: '#e11d48', receiptText: 'Payment Failed' },
  Refunded: { color: '#334155', receiptText: 'Payment Refunded' },
};

const formatDateTime = (iso?: string | null, fallback?: string | null): string => {
  return formatReceiptDateTime(iso, fallback);
};

const billpayIcon = (category: string): Pick<PaymentTransaction, 'iconType' | 'iconBg' | 'iconColor'> => {
  const cat = category.toLowerCase();
  if (cat.includes('card')) return { iconType: 'card', iconBg: '#f1f5f9', iconColor: '#09090b' };
  if (cat.includes('mob') || cat.includes('recharge')) return { iconType: 'mobile', iconBg: '#f1f5f9', iconColor: '#09090b' };
  if (cat.includes('gas') || cat.includes('cylinder') || cat.includes('lpg')) return { iconType: 'gas', iconBg: '#f1f5f9', iconColor: '#09090b' };
  if (cat.includes('broadband')) return { iconType: 'broadband', iconBg: '#f1f5f9', iconColor: '#09090b' };
  return { iconType: 'electricity', iconBg: '#f1f5f9', iconColor: '#09090b' };
};

const getDayBucketKey = (when?: string | null): string => {
  const validDate = parseFlexibleDate(when) || new Date();
  return `${String(validDate.getDate()).padStart(2, '0')}${String(validDate.getMonth() + 1).padStart(2, '0')}${String(validDate.getFullYear() % 1000).padStart(3, '0')}`;
};

const assignBillpayCikkaIds = (items: BillpayHistoryItem[]): Map<string, string> => {
  const idMap = new Map<string, string>();
  const dayCounts = new Map<string, number>();
  const chronological = [...items].sort((a, b) => {
    const tA = parseFlexibleDate(a.paidOn, a.createdAt)?.getTime() || 0;
    const tB = parseFlexibleDate(b.paidOn, b.createdAt)?.getTime() || 0;
    return tA - tB;
  });

  for (const item of chronological) {
    const when = item.paidOn || item.createdAt;
    const dayKey = getDayBucketKey(when);
    const dayIdx = dayCounts.get(dayKey) ?? 0;
    dayCounts.set(dayKey, dayIdx + 1);
    idMap.set(item.id, formatCikkaTxId(when, dayIdx));
  }
  return idMap;
};

const toPaymentTransaction = (item: BillpayHistoryItem, cikkaTxId?: string): PaymentTransaction => {
  const when = item.paidOn || item.createdAt;
  const d = parseFlexibleDate(item.paidOn, item.createdAt);
  const category = item.category || 'Bill Payment';
  return {
    id: item.id,
    name: item.billerName || category,
    dateStr: formatDateTime(item.paidOn, item.createdAt),
    category,
    amount: formatInr(item.amountPaid ?? item.billAmount),
    status: BILLPAY_STATUS_LABEL[item.status] || 'Pending',
    ...billpayIcon(category),
    paymentMethod: 'UPI',
    referenceId: cleanTxnId(item.bbpsTxnId, item.mobileNumber) || cleanTxnId(item.refId, item.mobileNumber) || cleanTxnId(item.setuOrderId, item.mobileNumber) || '—',
    monthGroup: !d
      ? 'RECENT'
      : d.toLocaleString('en-US', { month: 'long', year: 'numeric' }).toUpperCase(),
    billpay: item,
  };
};

export const PAYMENT_HISTORY_DATA: { month: string; transactions: PaymentTransaction[] }[] = [
  {
    month: 'DECEMBER 2026',
    transactions: [
      {
        id: 'tx-dec-1',
        name: 'HDFC Regalia Bill Payment',
        dateStr: '01 Dec 2026 · 04:30 PM',
        category: 'Card Bill',
        amount: '₹12,450.00',
        status: 'Successful',
        iconType: 'card',
        iconBg: '#f3e8ff',
        iconColor: '#7c3aed',
        paymentMethod: 'UPI (Axis Bank ••4821)',
        referenceId: 'CKA-0290112026001',
        monthGroup: 'DECEMBER 2026',
      },
      {
        id: 'tx-dec-2',
        name: 'Tata Power Electricity',
        dateStr: '01 Dec 2026 · 11:15 AM',
        category: 'Electricity',
        amount: '₹2,180.00',
        status: 'Successful',
        iconType: 'electricity',
        iconBg: '#fef3c7',
        iconColor: '#d97706',
        paymentMethod: 'Cikka Instant Pay',
        referenceId: 'CKA-0290112026002',
        monthGroup: 'DECEMBER 2026',
      },
    ],
  },
  {
    month: 'NOVEMBER 2026',
    transactions: [
      {
        id: 'tx-nov-1',
        name: 'ICICI Sapphiro Bill Payment',
        dateStr: '18 Nov 2026 · 02:10 PM',
        category: 'Card Bill',
        amount: '₹34,200.00',
        status: 'Successful',
        iconType: 'card',
        iconBg: '#fee2e2',
        iconColor: '#dc2626',
        paymentMethod: 'HDFC NetBanking',
        referenceId: 'CKA-0291811026001',
        monthGroup: 'NOVEMBER 2026',
      },
      {
        id: 'tx-nov-2',
        name: 'Airtel Postpaid Recharge',
        dateStr: '10 Nov 2026 · 08:20 PM',
        category: 'Mobile',
        amount: '₹999.00',
        status: 'Successful',
        iconType: 'mobile',
        iconBg: '#e0f2fe',
        iconColor: '#0284c7',
        paymentMethod: 'UPI AutoPay',
        referenceId: 'CKA-0291011026001',
        monthGroup: 'NOVEMBER 2026',
      },
      {
        id: 'tx-nov-3',
        name: 'Adani Gas Connection',
        dateStr: '04 Nov 2026 · 10:45 AM',
        category: 'Piped Gas',
        amount: '₹1,240.00',
        status: 'Successful',
        iconType: 'gas',
        iconBg: '#ecfdf5',
        iconColor: '#059669',
        paymentMethod: 'Cikka Wallet Balance',
        referenceId: 'CKA-0290411026001',
        monthGroup: 'NOVEMBER 2026',
      },
    ],
  },
  {
    month: 'OCTOBER 2026',
    transactions: [
      {
        id: 'tx-oct-1',
        name: 'Axis Magnus Bill Payment',
        dateStr: '18 Oct 2026 · 06:15 PM',
        category: 'Card Bill',
        amount: '₹28,450.00',
        status: 'Successful',
        iconType: 'card',
        iconBg: '#f5f3ff',
        iconColor: '#9333ea',
        paymentMethod: 'UPI (ICICI Bank ••9012)',
        referenceId: 'CKA-0291810026001',
        monthGroup: 'OCTOBER 2026',
      },
      {
        id: 'tx-oct-2',
        name: 'ACT Fibernet Broadband',
        dateStr: '05 Oct 2026 · 09:30 AM',
        category: 'Broadband',
        amount: '₹1,415.00',
        status: 'Successful',
        iconType: 'broadband',
        iconBg: '#eff6ff',
        iconColor: '#2563eb',
        paymentMethod: 'AutoPay Debit',
        referenceId: 'CKA-0290510026001',
        monthGroup: 'OCTOBER 2026',
      },
    ],
  },
];

export interface PaymentHistoryScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function PaymentHistoryScreen({ onNavigate, onBack, data }: PaymentHistoryScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const [selectedTx, setSelectedTx] = useState<PaymentTransaction | null>(null);
  const initialFilterParam: 'all' | 'cards' | 'utilities' | 'failed' =
    data?.initialFilter === 'cards' ||
    data?.initialFilter === 'utilities' ||
    data?.initialFilter === 'failed'
      ? data.initialFilter
      : 'all';
  const [activeFilter, setActiveFilter] = useState<'all' | 'cards' | 'utilities' | 'failed'>(initialFilterParam);
  const [historyData, setHistoryData] = useState<{ month: string; transactions: PaymentTransaction[] }[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isSyncingSetu, setIsSyncingSetu] = useState(true);
  const [isInitialGateOpen, setIsInitialGateOpen] = useState(false);
  const [setuSyncTrigger, setSetuSyncTrigger] = useState(1);
  const highlightedOnceRef = useRef<string | null>(null);
  const minDelayElapsedRef = useRef(false);
  const initialHistoryLoadedRef = useRef(false);
  const setuSyncDoneRef = useRef(false);

  const tryOpenInitialGate = () => {
    if (minDelayElapsedRef.current && initialHistoryLoadedRef.current && setuSyncDoneRef.current) {
      setIsInitialGateOpen(true);
    }
  };

  const allTransactions = useMemo(
    () => historyData.flatMap((g) => g.transactions),
    [historyData]
  );

  const failedCount = useMemo(
    () => allTransactions.filter((t) => t.status === 'Failed').length,
    [allTransactions]
  );

  useEffect(() => {
    if (
      data?.initialFilter === 'all' ||
      data?.initialFilter === 'cards' ||
      data?.initialFilter === 'utilities' ||
      data?.initialFilter === 'failed'
    ) {
      setActiveFilter(data.initialFilter);
    }
  }, [data?.initialFilter]);

  useEffect(() => {
    const targetId = data?.highlightTxId ? String(data.highlightTxId) : null;
    if (!targetId || highlightedOnceRef.current === targetId) return;
    const match = allTransactions.find(
      (t) =>
        t.id === targetId ||
        t.referenceId === targetId ||
        t.billpay?.bbpsTxnId === targetId ||
        t.billpay?.refId === targetId
    );
    if (match) {
      highlightedOnceRef.current = targetId;
      setSelectedTx(match);
      if (match.status === 'Failed') {
        setActiveFilter('failed');
      }
    }
  }, [data?.highlightTxId, allTransactions]);

  const summaryStats = useMemo(() => {
    const completed = allTransactions.filter((t) => t.status === 'Successful');
    const total = completed.reduce((sum, tx) => {
      const numeric = parseFloat(tx.amount.replace(/[^0-9.]/g, ''));
      return Number.isFinite(numeric) ? sum + numeric : sum;
    }, 0);

    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const prevDate = new Date(curYear, curMonth - 1, 1);
    const prevMonth = prevDate.getMonth();
    const prevYear = prevDate.getFullYear();

    let thisMonthTotal = 0;
    let thisMonthCount = 0;
    let lastMonthTotal = 0;

    for (const tx of completed) {
      const numeric = parseFloat(tx.amount.replace(/[^0-9.]/g, ''));
      if (!Number.isFinite(numeric)) continue;
      const d = tx.billpay
        ? parseFlexibleDate(tx.billpay.paidOn, tx.billpay.createdAt)
        : parseFlexibleDate(tx.dateStr);
      if (!d) continue;
      if (d.getMonth() === curMonth && d.getFullYear() === curYear) {
        thisMonthTotal += numeric;
        thisMonthCount += 1;
      } else if (d.getMonth() === prevMonth && d.getFullYear() === prevYear) {
        lastMonthTotal += numeric;
      }
    }

    let spendSubtitle = `${thisMonthCount} ${thisMonthCount === 1 ? 'payment' : 'payments'} this month`;
    if (lastMonthTotal > 0) {
      const pct = Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100);
      if (pct < 0) {
        spendSubtitle = `${Math.abs(pct)}% below last month`;
      } else if (pct > 0) {
        spendSubtitle = `${pct}% above last month`;
      } else {
        spendSubtitle = 'Same as last month';
      }
    } else if (completed.length > 0 && thisMonthTotal === 0) {
      spendSubtitle = `${completed.length} ${completed.length === 1 ? 'transaction' : 'transactions'} settled`;
    }

    const todayFormatted = now.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    return {
      completedCount: completed.length,
      totalFormatted: formatInr(total),
      thisMonthFormatted: formatInr(thisMonthTotal > 0 ? thisMonthTotal : total),
      thisMonthLabel: thisMonthTotal > 0 || completed.length === 0 ? 'This Month Spend' : 'Total Spend',
      spendSubtitle,
      todayFormatted,
    };
  }, [allTransactions]);

  // Smooth entrance animation
  const fadeAnim = useState(() => new Animated.Value(0))[0];
  const slideAnim = useState(() => new Animated.Value(24))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 180,
        useNativeDriver: true,
      }),
    ]).start();

    loadTransactions();

    const minGateTimer = setTimeout(() => {
      minDelayElapsedRef.current = true;
      tryOpenInitialGate();
    }, 2000);

    // Hard cap at 3.5s so slow network never blocks the screen indefinitely
    const maxGateTimer = setTimeout(() => {
      minDelayElapsedRef.current = true;
      initialHistoryLoadedRef.current = true;
      setuSyncDoneRef.current = true;
      setIsInitialGateOpen(true);
    }, 3500);

    return () => {
      clearTimeout(minGateTimer);
      clearTimeout(maxGateTimer);
    };
  }, []);

  const loadTransactions = async () => {
    return await runTryAsync(async () => {
      setIsLoading(true);
      setLoadError(false);
      const rawHistory = await getBillpayHistory();
      const history = rawHistory.filter(
        (item) => item.status === 'SUCCESS' || item.status === 'FAILED'
      );
      if (history.length > 0) {
        const cikkaIdMap = assignBillpayCikkaIds(history);
        const groupsMap = new Map<string, PaymentTransaction[]>();
        for (const item of history) {
          const tx = toPaymentTransaction(item, cikkaIdMap.get(item.id));
          if (!groupsMap.has(tx.monthGroup)) {
            groupsMap.set(tx.monthGroup, []);
          }
          groupsMap.get(tx.monthGroup)!.push(tx);
        }
        setHistoryData(Array.from(groupsMap.entries()).map(([month, transactions]) => ({ month, transactions })));
      } else {
        setHistoryData([]);
      }
    }, async (_err) => {
      setLoadError(true);
    }, async () => {
      setIsLoading(false);
      initialHistoryLoadedRef.current = true;
      tryOpenInitialGate();
    });
  };

  // Refresh after the Setu BillPay webview closes (a payment or complaint may have happened)
  useEffect(() => subscribeBillpayClosed(() => {
    loadTransactions();
  }), []);

  const [sharingReceipt, setSharingReceipt] = useState(false);
  const receiptShotRef = useRef<any>(null);

  const handleOpenReceipt = async (tx: PaymentTransaction) => {
    setSelectedTx(tx);
    if (!tx.billpay) return;
    try {
      const payment = await getBillpayPayment(tx.billpay.id);
      if (payment) {
        const fresh = toPaymentTransaction(payment, tx.referenceId);
        setSelectedTx((prev) => (prev && prev.id === fresh.id ? fresh : prev));
      }
    } catch (_e) {}
  };

  const getTxDisputeRef = (tx?: PaymentTransaction | null): string => {
    if (!tx) return '';
    return (cleanTxnId(tx.billpay?.bbpsTxnId, tx.billpay?.mobileNumber) || cleanTxnId(tx.billpay?.refId, tx.billpay?.mobileNumber) || (tx.referenceId !== '—' ? tx.referenceId : '') || '').trim();
  };

  const openSetu = (redirectTo: 'transactions' | 'disputes', transactionRef?: string) => {
    setSelectedTx(null);
    const cleanRef = transactionRef?.trim();
    onNavigate?.('bill-pay', {
      redirectTo,
      ...(cleanRef ? { transactionRef: cleanRef } : {}),
      title: redirectTo === 'disputes' ? 'Dispute Center' : 'Bill payments',
    });
  };

  const handleShareReceipt = async (tx: PaymentTransaction) => {
    if (sharingReceipt) return;
    setSharingReceipt(true);
    return await runTryAsync(async () => {
      if (receiptShotRef.current) {
        const uri = await captureRef(receiptShotRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: `${tx.amount} of ${tx.name} bill has been paid`,
            UTI: 'public.png',
          });
          return;
        }
      }
      await Share.share({
        message: `${tx.amount} of ${tx.name} bill has been paid\n\nTransaction ID: ${tx.referenceId}\nDate & Time: ${tx.dateStr}\nCategory: ${tx.category}\nPayment Method: ${tx.paymentMethod}\nStatus: ${tx.status}`,
        title: `Cikka Receipt - ${tx.name}`,
      });
    }, async (_err) => {
      try {
        await Share.share({
          message: `${tx.amount} of ${tx.name} bill has been paid\n\nTransaction ID: ${tx.referenceId}\nDate & Time: ${tx.dateStr}`,
          title: `Cikka Receipt - ${tx.name}`,
        });
      } catch (_) {}
    }, async () => {
      setSharingReceipt(false);
    });
  };

  const renderIcon = (type: PaymentTransaction['iconType'], size: number = 20) => {
    const iconColor = '#0f172a';
    switch (type) {
      case 'card':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="2" y="5" width="20" height="14" rx="3.5" />
            <Line x1="2" y1="10" x2="22" y2="10" />
            <Line x1="6" y1="15" x2="10" y2="15" strokeWidth={2} />
          </Svg>
        );
      case 'electricity':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </Svg>
        );
      case 'mobile':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="5" y="2" width="14" height="20" rx="3.5" />
            <Line x1="10" y1="18" x2="14" y2="18" strokeWidth={2} />
            <Line x1="11" y1="5" x2="13" y2="5" strokeWidth={1.5} />
          </Svg>
        );
      case 'gas':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M8.5 14.5A3.5 3.5 0 0 0 12 18a3.5 3.5 0 0 0 3.5-3.5C15.5 11 12 8 12 8s-3.5 3-3.5 6.5z" />
            <Path d="M12 2C6.5 7.5 5 12 5 15a7 7 0 0 0 14 0c0-3-1.5-7.5-7-13z" />
          </Svg>
        );
      case 'broadband':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={iconColor} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 12.55a11 11 0 0 1 14.08 0" />
            <Path d="M1.42 9a16 16 0 0 1 21.16 0" />
            <Path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <Circle cx="12" cy="19.5" r="1.2" fill={iconColor} />
          </Svg>
        );
      default:
        return null;
    }
  };

  const filteredGroups = historyData.map((group) => {
    let txs = group.transactions;
    if (activeFilter === 'cards') {
      txs = txs.filter((t) => t.iconType === 'card');
    } else if (activeFilter === 'utilities') {
      txs = txs.filter((t) => t.iconType !== 'card');
    } else if (activeFilter === 'failed') {
      txs = txs.filter((t) => t.status === 'Failed');
    }
    return {
      month: group.month,
      transactions: txs,
    };
  }).filter((g) => g.transactions.length > 0);

  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const hScale = isTablet ? Math.min(1.22, Math.max(1.12, Math.min(winWidth, winHeight) / 640)) : 1;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Full-bleed soft lavender-to-mist backdrop matching reference */}
      <LinearGradient
        colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
        locations={[0, 0.2, 0.42, 0.72]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      <View style={[styles.safeAreaTop, { height: Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20) }]} />

      {/* ── TOP HEADER (Circular Back, Centered Date Pill, Circular Bell) ── */}
      <View
        style={[
          styles.headerBar,
          isTablet && { paddingHorizontal: Math.round(24 * hScale), paddingVertical: Math.round(14 * hScale) },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.headerCircleBtn,
            isTablet && { width: Math.round(42 * hScale), height: Math.round(42 * hScale), borderRadius: Math.round(21 * hScale) },
          ]}
          activeOpacity={0.75}
          onPress={onBack}
          accessibilityLabel="Back"
        >
          <Svg width={isTablet ? Math.round(18 * hScale) : 18} height={isTablet ? Math.round(18 * hScale) : 18} viewBox="0 0 24 24" fill="none" stroke="#18181b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>

        <View style={styles.headerDateCenter}>
          <Svg width={isTablet ? Math.round(16 * hScale) : 16} height={isTablet ? Math.round(16 * hScale) : 16} viewBox="0 0 24 24" fill="none" stroke="#27272a" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="3" y="4" width="18" height="18" rx="3" />
            <Line x1="16" y1="2" x2="16" y2="6" />
            <Line x1="8" y1="2" x2="8" y2="6" />
            <Line x1="3" y1="10" x2="21" y2="10" />
          </Svg>
          <Text style={[styles.headerDateText, isTablet && { fontSize: Math.round(14 * hScale) }]}>
            {summaryStats.todayFormatted}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.headerCircleBtn,
            isTablet && { width: Math.round(42 * hScale), height: Math.round(42 * hScale), borderRadius: Math.round(21 * hScale) },
          ]}
          activeOpacity={0.75}
          onPress={() => {
            if (onNavigate) {
              onNavigate('notifications');
            } else {
              loadTransactions();
            }
          }}
          accessibilityLabel="Notifications"
        >
          <Svg width={isTablet ? Math.round(18 * hScale) : 18} height={isTablet ? Math.round(18 * hScale) : 18} viewBox="0 0 24 24" fill="none" stroke="#18181b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </Svg>
        </TouchableOpacity>
      </View>

      {!isInitialGateOpen ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 60 }}>
          <ActivityIndicator size="large" color="#6D28D9" />
          <Text style={{ fontSize: 13.5, fontWeight: '600', color: '#5B5675' }}>
            Loading payment history…
          </Text>
        </View>
      ) : (
      <Animated.ScrollView
        style={[styles.scrollBody, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && { paddingHorizontal: Math.round(24 * hScale), paddingTop: Math.round(16 * hScale) },
        ]}
      >
        {/* ── CENTERED HERO SPEND SUMMARY ── */}
        <View style={[styles.heroSpendSection, isTablet && { paddingVertical: Math.round(18 * hScale), marginBottom: Math.round(14 * hScale) }]}>
          <Text style={[styles.heroSpendLabel, isTablet && { fontSize: Math.round(13.5 * hScale) }]}>
            {summaryStats.thisMonthLabel}
          </Text>
          <Text style={[styles.heroSpendAmount, isTablet && { fontSize: Math.round(38 * hScale), lineHeight: Math.round(44 * hScale) }]}>
            {summaryStats.thisMonthFormatted}
          </Text>
        </View>

        {/* ── SPENDING WALLET / TOTAL SETTLED CARD ── */}
        <TouchableOpacity
          style={[
            styles.totalSpentWidget,
            isTablet && { padding: Math.round(16 * hScale), borderRadius: Math.round(20 * hScale), marginBottom: Math.round(22 * hScale) },
          ]}
          activeOpacity={0.85}
          onPress={() => setActiveFilter('all')}
        >
          <View style={styles.walletCardLeft}>
            <View
              style={[
                styles.walletIconCircle,
                isTablet && { width: Math.round(40 * hScale), height: Math.round(40 * hScale), borderRadius: Math.round(20 * hScale) },
              ]}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#18181b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <Path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </Svg>
            </View>
            <Text style={[styles.totalSpentTitle, isTablet && { fontSize: Math.round(14.5 * hScale) }]}>
              Total Settled
            </Text>
          </View>
          <View style={styles.walletCardRight}>
            <Text style={[styles.totalSpentAmount, isTablet && { fontSize: Math.round(15.5 * hScale) }]}>
              {summaryStats.totalFormatted}
            </Text>
          </View>
        </TouchableOpacity>

        {/* ── RECENT TRANSACTIONS HEADER ── */}
        <View style={styles.recentHeaderRow}>
          <Text style={[styles.recentHeaderTitle, isTablet && { fontSize: Math.round(17 * hScale) }]}>
            Recent Transactions
          </Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => setActiveFilter('all')}>
            <Text style={[styles.seeAllText, isTablet && { fontSize: Math.round(13 * hScale) }]}>
              {activeFilter === 'all' ? 'See All' : 'Show All'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterPillsRow}>
          <TouchableOpacity
            style={[styles.filterPill, activeFilter === 'all' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.filterPillText, activeFilter === 'all' && styles.filterPillTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterPill, activeFilter === 'cards' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('cards')}
          >
            <Text style={[styles.filterPillText, activeFilter === 'cards' && styles.filterPillTextActive]}>
              Credit Cards
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterPill, activeFilter === 'utilities' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('utilities')}
          >
            <Text style={[styles.filterPillText, activeFilter === 'utilities' && styles.filterPillTextActive]}>
              Bills &amp; Utilities
            </Text>
          </TouchableOpacity>
          {failedCount > 0 && (
            <TouchableOpacity
              style={[
                styles.filterPill,
                styles.filterPillFailed,
                activeFilter === 'failed' && styles.filterPillFailedActive,
              ]}
              activeOpacity={0.8}
              onPress={() => setActiveFilter('failed')}
            >
              <View style={styles.failedFilterDot} />
              <Text
                style={[
                  styles.filterPillFailedText,
                  activeFilter === 'failed' && styles.filterPillFailedTextActive,
                ]}
              >
                Failed ({failedCount})
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── TRANSACTION MONTH SECTIONS ── */}
        {isSyncingSetu && filteredGroups.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}>
            <ActivityIndicator size="small" color="#6D28D9" />
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b' }}>
              Syncing transactions…
            </Text>
          </View>
        ) : filteredGroups.length === 0 && loadError ? (
          <LoadErrorNotice tone="light" message="Couldn't load your payment history." onRetry={loadTransactions} />
        ) : filteredGroups.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24, gap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0f172a' }}>No transactions yet</Text>
            <Text style={{ fontSize: 13, color: '#64748b', textAlign: 'center' }}>
              Your bill payments will appear here automatically.
            </Text>
          </View>
        ) : null}
        {filteredGroups.map((group) => (
          <View key={group.month} style={styles.monthSection}>
            <Text style={styles.monthSectionTitle}>{group.month}</Text>

            {group.transactions.map((tx) => {
              const isFailed = tx.status === 'Failed';
              const showStatusIndicator = tx.status !== 'Successful';
              return (
                <TouchableOpacity
                  key={tx.id}
                  style={[
                    styles.txRowCard,
                    isTablet && { padding: Math.round(15 * hScale), borderRadius: Math.round(20 * hScale), marginBottom: Math.round(10 * hScale) },
                  ]}
                  activeOpacity={0.82}
                  onPress={() => handleOpenReceipt(tx)}
                >
                  <View style={styles.txRowLeft}>
                    <View
                      style={[
                        styles.txIconBox,
                        isTablet && { width: Math.round(44 * hScale), height: Math.round(44 * hScale) },
                      ]}
                    >
                      <Image
                        source={getBankOrBillerLogo(tx.name, tx.category)}
                        style={{ width: isTablet ? Math.round(38 * hScale) : 36, height: isTablet ? Math.round(38 * hScale) : 36 }}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={styles.txInfoWrap}>
                      <Text style={[styles.txNameText, isTablet && { fontSize: Math.round(14.5 * hScale) }]} numberOfLines={1}>
                        {tx.name}
                      </Text>
                      <Text style={[styles.txMetaText, isTablet && { fontSize: Math.round(12 * hScale) }]} numberOfLines={1}>
                        {tx.dateStr}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.txRowRight}>
                    <View style={styles.txAmountChevronRow}>
                      <Text
                        style={[
                          styles.txAmountText,
                          isTablet && { fontSize: Math.round(14.5 * hScale) },
                        ]}
                      >
                        {tx.amount}
                      </Text>
                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </View>
                    {showStatusIndicator && (
                      <View style={styles.successBadgeRow}>
                        {isFailed ? (
                          <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                            <Circle cx={12} cy={12} r={10} />
                            <Line x1="15" y1="9" x2="9" y2="15" />
                            <Line x1="9" y1="9" x2="15" y2="15" />
                          </Svg>
                        ) : (
                          <View
                            style={[
                              styles.greenDot,
                              { backgroundColor: STATUS_STYLE[tx.status].color },
                            ]}
                          />
                        )}
                        <Text
                          style={[
                            styles.txSuccessBadge,
                            { color: STATUS_STYLE[tx.status].color },
                          ]}
                        >
                          {tx.status}
                        </Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        <View style={{ height: 48 }} />
      </Animated.ScrollView>
      )}

      {/* ── DETAILED RECEIPT MODAL SHEET ── */}
      <Modal
        visible={!!selectedTx}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setSelectedTx(null)}
      >
        <View style={[styles.modalOverlay, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            activeOpacity={1}
            onPress={() => setSelectedTx(null)}
          />
          {selectedTx && (
            <BottomSlideSheet style={styles.receiptCard}>
              <View style={styles.receiptTopHandle} />
              <View style={styles.receiptIconCircle}>
                <Image
                  source={getBankOrBillerLogo(selectedTx.name, selectedTx.category)}
                  style={{ width: 34, height: 34 }}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.receiptTitle}>{selectedTx.name}</Text>
              <Text style={styles.receiptAmount}>{selectedTx.amount}</Text>

              {selectedTx.status !== 'Successful' && (
                <View style={styles.failedReceiptStatusRow}>
                  {selectedTx.status === 'Failed' ? (
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
                      <Circle cx={12} cy={12} r={10} />
                      <Line x1="15" y1="9" x2="9" y2="15" />
                      <Line x1="9" y1="9" x2="15" y2="15" />
                    </Svg>
                  ) : (
                    <View style={[styles.greenDot, { backgroundColor: STATUS_STYLE[selectedTx.status].color }]} />
                  )}
                  <Text style={[styles.receiptBadgeSuccessText, { color: STATUS_STYLE[selectedTx.status].color }]}>
                    {STATUS_STYLE[selectedTx.status].receiptText}
                  </Text>
                </View>
              )}

              {selectedTx.billpay ? (
                <View style={styles.receiptDetailsBox}>
                  {[
                    ['Transaction ID', selectedTx.referenceId || '—'],
                    ['Date & Time', selectedTx.dateStr],
                    ['Category', selectedTx.category],
                    ['Bill amount', selectedTx.billpay.billAmount ? formatInr(selectedTx.billpay.billAmount) : null],
                    [
                      'Complaint',
                      selectedTx.billpay.disputeStatus
                        ? `${selectedTx.billpay.disputeStatus}${selectedTx.billpay.disputeRefId ? ` · ${selectedTx.billpay.disputeRefId}` : ''}`
                        : null,
                    ],
                  ]
                    .filter((row): row is [string, string] => !!row[1])
                    .map(([label, value], idx) => (
                      <React.Fragment key={label}>
                        {idx > 0 && <View style={styles.detailDivider} />}
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>{label}</Text>
                          <Text style={[styles.detailValue, styles.detailValueWrap]} selectable>
                            {value}
                          </Text>
                        </View>
                      </React.Fragment>
                    ))}
                </View>
              ) : (
                <View style={styles.receiptDetailsBox}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Transaction ID</Text>
                    <Text style={[styles.detailValue, styles.detailValueWrap, { fontVariant: ['tabular-nums'] }]} selectable>
                      {selectedTx.referenceId || formatCikkaTxId(undefined, 0)}
                    </Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date &amp; Time</Text>
                    <Text style={styles.detailValue}>{selectedTx.dateStr}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Category</Text>
                    <Text style={styles.detailValue}>{selectedTx.category}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Payment Method</Text>
                    <Text style={styles.detailValue}>{selectedTx.paymentMethod}</Text>
                  </View>
                </View>
              )}

              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.shareReceiptBtn}
                  activeOpacity={0.8}
                  disabled={sharingReceipt}
                  onPress={() => handleShareReceipt(selectedTx)}
                >
                  {sharingReceipt ? (
                    <ActivityIndicator size="small" color="#09090b" />
                  ) : (
                    <>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2}>
                        <Circle cx="18" cy="5" r="3" />
                        <Circle cx="6" cy="12" r="3" />
                        <Circle cx="18" cy="19" r="3" />
                        <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </Svg>
                      <Text style={styles.shareReceiptBtnText}>Share Receipt</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.closeReceiptBtn}
                  activeOpacity={0.88}
                  onPress={() => setSelectedTx(null)}
                >
                  <Text style={styles.closeReceiptBtnText}>Done</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.havingIssueBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 16, right: 16 }}
                onPress={() => openSetu('disputes', getTxDisputeRef(selectedTx))}
              >
                <Text style={styles.havingIssueText}>Having an issue?</Text>
              </TouchableOpacity>
            </BottomSlideSheet>
          )}
        </View>
      </Modal>

      {/* ── HIGH RES OFF-SCREEN VIEWSHOT RECEIPT CANVAS FOR PNG/JPEG SHARING ── */}
      {selectedTx && (
        <View style={styles.offscreenCaptureWrapper} pointerEvents="none">
          <ViewShot
            ref={receiptShotRef}
            options={{ format: 'png', quality: 1.0 }}
            style={styles.shareReceiptCanvas}
          >
            {/* Brand Header */}
            <View style={styles.shareCanvasHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image
                  source={require('../../assets/images/cikka-logo.png')}
                  style={{ width: 32, height: 32 }}
                  resizeMode="contain"
                />
                <Text style={styles.shareCanvasBrand}>Cikka Pay</Text>
              </View>
              <View style={styles.shareCanvasReceiptBadge}>
                <Text style={styles.shareCanvasReceiptText}>Official Payment Receipt</Text>
              </View>
            </View>

            <View style={styles.shareCanvasDivider} />

            {/* Biller / Bank Details */}
            <View style={styles.shareCanvasBillerRow}>
              <View style={styles.shareCanvasLogoBox}>
                <Image
                  source={getBankOrBillerLogo(selectedTx.name, selectedTx.category)}
                  style={{ width: 44, height: 44 }}
                  resizeMode="contain"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shareCanvasBillerTitle} numberOfLines={2}>
                  {selectedTx.name}
                </Text>
                <Text style={styles.shareCanvasDateText}>{selectedTx.dateStr}</Text>
              </View>
            </View>

            {/* Amount */}
            <View style={styles.shareCanvasAmountBox}>
              <Text style={styles.shareCanvasAmountLabel}>TOTAL AMOUNT PAID</Text>
              <Text style={styles.shareCanvasAmountValue}>{selectedTx.amount}</Text>
            </View>

            {/* Exact User Requirement: "X amount of Y bill has been paid" */}
            <View style={styles.shareCanvasSummaryPill}>
              <Text style={styles.shareCanvasSummaryText}>
                {selectedTx.status === 'Successful'
                  ? `${selectedTx.amount} of ${selectedTx.name} bill has been paid`
                  : `${selectedTx.amount} ${selectedTx.name} bill payment: ${selectedTx.status}`}
              </Text>
            </View>

            {/* Status (Green text & dot, no frame) */}
            <View style={styles.shareCanvasStatusRow}>
              <View style={[styles.greenDot, { backgroundColor: STATUS_STYLE[selectedTx.status].color }]} />
              <Text style={[styles.shareCanvasStatusText, { color: STATUS_STYLE[selectedTx.status].color }]}>
                {STATUS_STYLE[selectedTx.status].receiptText}
              </Text>
            </View>

            {/* Details Table */}
            <View style={styles.shareCanvasTable}>
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Transaction ID</Text>
                <Text style={[styles.shareTableValue, { fontVariant: ['tabular-nums'] }]}>
                  {selectedTx.referenceId || formatCikkaTxId(undefined, 0)}
                </Text>
              </View>
              <View style={styles.shareTableDivider} />
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Date &amp; Time</Text>
                <Text style={styles.shareTableValue}>{selectedTx.dateStr}</Text>
              </View>
              <View style={styles.shareTableDivider} />
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Category</Text>
                <Text style={styles.shareTableValue}>{selectedTx.category}</Text>
              </View>
              <View style={styles.shareTableDivider} />
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Payment Method</Text>
                <Text style={styles.shareTableValue}>{selectedTx.paymentMethod || 'UPI Instant Pay'}</Text>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.shareCanvasFooter}>
              <Text style={styles.shareCanvasFooterText}>
                Secured by Cikka Pay • NPCI Bharat BillPay Certified
              </Text>
            </View>
          </ViewShot>
        </View>
      )}

      <HeadlessSetuTransactionsSync
        triggerKey={setuSyncTrigger}
        onSyncStart={() => setIsSyncingSetu(true)}
        onSyncComplete={async (count) => {
          setIsSyncingSetu(false);
          if (count > 0) {
            await loadTransactions();
          }
          setuSyncDoneRef.current = true;
          tryOpenInitialGate();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F3F6',
  },
  safeAreaTop: {
    backgroundColor: 'transparent',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  headerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  headerDateCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerDateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F1B2E',
    letterSpacing: -0.1,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },

  /* Hero Spend Section */
  heroSpendSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginBottom: 12,
  },
  heroSpendLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#6B6680',
    marginBottom: 4,
  },
  heroSpendAmount: {
    fontSize: 38,
    fontWeight: '800',
    color: '#11101C',
    letterSpacing: -1,
    lineHeight: 44,
    marginBottom: 6,
  },
  heroTrendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroTrendText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#4B475C',
  },

  /* Total Settled Wallet Card */
  totalSpentWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    marginBottom: 18,
  },
  walletCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  walletIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalSpentLeft: {
    flex: 1,
  },
  totalSpentTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#18181b',
  },
  totalSpentSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  totalSpentAmount: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#18181b',
    letterSpacing: -0.2,
  },

  /* Recent Transactions Header */
  recentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  recentHeaderTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.2,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },

  /* Filter Pills */
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  filterPillActive: {
    backgroundColor: '#18142C',
    borderColor: '#18142C',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },

  /* Month Section */
  monthSection: {
    marginBottom: 18,
  },
  monthSectionTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.7,
    marginBottom: 10,
    marginLeft: 4,
  },
  txRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    marginBottom: 10,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 1,
  },
  txRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  txIconBox: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  txInfoWrap: {
    flex: 1,
  },
  txNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  txMetaText: {
    fontSize: 12,
    fontWeight: '400',
    color: '#6B7280',
    marginTop: 2,
  },
  txRowRight: {
    alignItems: 'flex-end',
  },
  txAmountChevronRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  txAmountFailedColor: {
    color: '#E11D48',
  },
  txRowCardFailed: {
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  txAmountFailedText: {
    color: '#0f172a',
  },
  txFailedReasonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  failedBadgePill: {
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPillFailed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  filterPillFailedActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  failedFilterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#64748b',
  },
  filterPillFailedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  filterPillFailedTextActive: {
    color: '#ffffff',
  },
  receiptBadgeFailed: {
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
  },
  failedReceiptStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 4,
  },
  txAmountText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#09090b',
  },
  successBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  txSuccessBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
  },

  /* Receipt Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 20,
  },
  receiptTopHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  receiptIconCircle: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  receiptTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    textAlign: 'center',
  },
  receiptAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: '#09090b',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  receiptBadgeSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 0,
    marginTop: 8,
    marginBottom: 18,
  },
  receiptBadgeSuccessText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  receiptDetailsBox: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 4,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  billpayActionsRow: {
    marginBottom: 12,
  },
  detailValueWrap: {
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  shareReceiptBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareReceiptBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
  },
  closeReceiptBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeReceiptBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  havingIssueBtn: {
    marginTop: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: 'center',
  },
  havingIssueText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },

  /* ── Off-screen Capture Canvas for PNG Receipt Sharing ── */
  offscreenCaptureWrapper: {
    position: 'absolute',
    left: -9999,
    top: -9999,
    width: 380,
  },
  shareReceiptCanvas: {
    width: 380,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  shareCanvasHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  shareCanvasBrand: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#0f172a',
  },
  shareCanvasReceiptBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  shareCanvasReceiptText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#334155',
  },
  shareCanvasDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginBottom: 16,
  },
  shareCanvasBillerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  shareCanvasLogoBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareCanvasBillerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#09090b',
  },
  shareCanvasDateText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  shareCanvasAmountBox: {
    backgroundColor: '#09090b',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  shareCanvasAmountLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: 'rgba(255, 255, 255, 0.65)',
    marginBottom: 2,
  },
  shareCanvasAmountValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  shareCanvasSummaryPill: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  shareCanvasSummaryText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  shareCanvasStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
  },
  shareCanvasStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  shareCanvasTable: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    marginBottom: 14,
  },
  shareTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  shareTableDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 3,
  },
  shareTableLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  shareTableValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  shareCanvasFooter: {
    alignItems: 'center',
    paddingTop: 4,
  },
  shareCanvasFooterText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
  },
});
