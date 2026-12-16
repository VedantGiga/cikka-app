import { apiRequest } from '@/api/client';
import { CikkaIcon } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import InTransitCardStack from '@/components/wallet/InTransitCardStack';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';
import { WalletHistoryRow, WalletHistorySheet, outgoingForTab } from '@/components/wallet/WalletHistory';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import {
  buildWithdrawalPresets,
  formatWithdrawalValue,
  getDefaultWithdrawalAmount,
  normalizeAvailableBalance,
} from '@/utils/withdrawalPresets';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
  LinearGradient as SvgLinearGradient,
} from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface WalletScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type TabType = 'cashback' | 'points';

export interface ProtectedTransitOrder {
  id: string;
  orderNumber: string;
  title: string;
  status: string;
  statusLabel: string;
  imageUrl: string;
  subtext?: string;
}

// ─── AUTHENTIC SVG RADIAL GRADIENT BLOOMS (MATCHING SCREENS.HTML) ───

// Cashback Mode: Luminous White Ambient Central & Corner Bloom
function CashbackRadialGradientBg() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        {/* Center Luminous Radial Bloom (circle at 50% 35% as in Screens.html) */}
        <RadialGradient
          id="cashbackCenterGlow"
          cx="50%"
          cy="38%"
          rx="80%"
          ry="60%"
          fx="50%"
          fy="38%"
        >
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.28} />
          <Stop offset="25%" stopColor="#FFFFFF" stopOpacity={0.14} />
          <Stop offset="55%" stopColor="#FFFFFF" stopOpacity={0.04} />
          <Stop offset="80%" stopColor="#FFFFFF" stopOpacity={0.01} />
          <Stop offset="100%" stopColor="#0d0d12" stopOpacity={0} />
        </RadialGradient>

        {/* Top-Right Ambient Corner Bloom */}
        <RadialGradient
          id="cashbackCornerGlow"
          cx="98%"
          cy="2%"
          rx="65%"
          ry="60%"
        >
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.16} />
          <Stop offset="50%" stopColor="#FFFFFF" stopOpacity={0.04} />
          <Stop offset="100%" stopColor="#0d0d12" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#cashbackCenterGlow)" />
      <Rect width="100%" height="100%" fill="url(#cashbackCornerGlow)" />
    </Svg>
  );
}

// CI Points Mode: Royal Violet & Purple Ambient Central & Corner Bloom
function PointsRadialGradientBg() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        {/* Center Rich Purple Radial Bloom (circle at 50% 35% as in Screens.html) */}
        <RadialGradient
          id="pointsCenterGlow"
          cx="50%"
          cy="38%"
          rx="85%"
          ry="65%"
          fx="50%"
          fy="38%"
        >
          <Stop offset="0%" stopColor="#A855F7" stopOpacity={0.24} />
          <Stop offset="28%" stopColor="#7E22CE" stopOpacity={0.16} />
          <Stop offset="58%" stopColor="#581C87" stopOpacity={0.08} />
          <Stop offset="82%" stopColor="#3B0764" stopOpacity={0.02} />
          <Stop offset="100%" stopColor="#090310" stopOpacity={0} />
        </RadialGradient>

        {/* Top-Right Violet Corner Bloom */}
        <RadialGradient
          id="pointsCornerGlow"
          cx="98%"
          cy="2%"
          rx="70%"
          ry="65%"
        >
          <Stop offset="0%" stopColor="#9333EA" stopOpacity={0.18} />
          <Stop offset="50%" stopColor="#6B21A8" stopOpacity={0.06} />
          <Stop offset="100%" stopColor="#090310" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#pointsCenterGlow)" />
      <Rect width="100%" height="100%" fill="url(#pointsCornerGlow)" />
    </Svg>
  );
}

// ─── AUTHENTIC SVG ICONS (EXACT AS PER SCREENS.HTML) ───

// Enlarged Wrong / Close (✕) Icon
function CloseIcon({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Line x1="18" y1="6" x2="6" y2="18" />
      <Line x1="6" y1="6" x2="18" y2="18" />
    </Svg>
  );
}

const CASHBACK_NOTE_IMAGE = require('../../assets/images/cashback-note.png');

// Cikka Cashback Banknote Icon for Cashback Tab & Ledger
function CashIcon({ size = 20 }: { size?: number; color?: string }) {
  return (
    <Image
      source={CASHBACK_NOTE_IMAGE}
      style={{
        width: Math.round(size * 1.45),
        height: Math.round(size * 0.72),
      }}
      contentFit="contain"
    />
  );
}

// Multi-layered Royal Gold & Violet CI Coin Icon (Exact SVG from Screens.html)
function CiCoinIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Defs>
        <SvgLinearGradient id="ciCoinGoldRimTab" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#fff099" />
          <Stop offset="25%" stopColor="#f59e0b" />
          <Stop offset="70%" stopColor="#d97706" />
          <Stop offset="100%" stopColor="#78350f" />
        </SvgLinearGradient>
        <SvgLinearGradient id="ciCoinPurpleBgTab" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#a78bfa" />
          <Stop offset="40%" stopColor="#8b5cf6" />
          <Stop offset="100%" stopColor="#6d28d9" />
        </SvgLinearGradient>
        <SvgLinearGradient id="ciCoinGoldEmblemTab" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#fffbeb" />
          <Stop offset="30%" stopColor="#fde047" />
          <Stop offset="75%" stopColor="#eab308" />
          <Stop offset="100%" stopColor="#b45309" />
        </SvgLinearGradient>
      </Defs>
      <Circle cx="50" cy="50" r="48" fill="url(#ciCoinGoldRimTab)" />
      <Circle cx="50" cy="50" r="43.5" fill="#3b0764" opacity={0.6} />
      <Circle cx="50" cy="50" r="41.5" fill="url(#ciCoinGoldRimTab)" />
      <Circle cx="50" cy="50" r="37.5" fill="url(#ciCoinPurpleBgTab)" />
      <Circle cx="35.5" cy="40.9" r="5.2" fill="url(#ciCoinGoldEmblemTab)" />
      <Polygon points="55.8,26.3 77.5,26.3 56.5,49.2 45.2,49.2 45.2,37.7" fill="url(#ciCoinGoldEmblemTab)" />
      <Polygon points="22.5,49.4 45.1,49.4 58.2,62.5 58.2,73.7 46.8,73.7" fill="url(#ciCoinGoldEmblemTab)" />
    </Svg>
  );
}

// Up-Arrow Icon for Withdraw Button
function UpArrowIcon({ size = 20, color = '#09090b' }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Line x1="12" y1="19" x2="12" y2="5" />
      <Polygon points="5 12 12 5 19 12" stroke={color} strokeWidth={2.8} />
    </Svg>
  );
}

// ─── BRAND ICONS FOR REWARD TRANSACTION CARDS ───

function HdfcLogoIcon({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Rect width="100" height="100" rx="50" fill="#004C8F" />
      <Rect x="16" y="16" width="68" height="68" rx="4" fill="#ED1C24" />
      <Rect x="24" y="24" width="52" height="52" rx="2" fill="#FFFFFF" />
      <Rect x="26" y="26" width="20" height="20" rx="1" fill="#004C8F" />
      <Rect x="54" y="26" width="20" height="20" rx="1" fill="#004C8F" />
      <Rect x="26" y="54" width="20" height="20" rx="1" fill="#004C8F" />
      <Rect x="54" y="54" width="20" height="20" rx="1" fill="#004C8F" />
    </Svg>
  );
}

function IciciLogoIcon({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Rect width="100" height="100" rx="50" fill="#002E6D" />
      <Path d="M 50 16 A 34 34 0 1 0 84 50 L 68 50 A 18 18 0 1 1 50 32 Z" fill="#F37021" />
      <Circle cx="50" cy="40" r="7.5" fill="#F37021" />
      <Rect x="42.5" y="52" width="15" height="24" rx="3" fill="#F37021" />
    </Svg>
  );
}

function HeadphonesLogoIcon({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Rect width="100" height="100" rx="50" fill="#FDE047" />
      <Path
        d="M 28 54 C 28 30 72 30 72 54"
        stroke="#18181B"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />
      <Rect x="21" y="48" width="14" height="28" rx="7" fill="#18181B" />
      <Rect x="24.5" y="53" width="4.5" height="18" rx="2" fill="#EAB308" />
      <Rect x="65" y="48" width="14" height="28" rx="7" fill="#18181B" />
      <Rect x="71" y="53" width="4.5" height="18" rx="2" fill="#EAB308" />
    </Svg>
  );
}

function PhoneLogoIcon({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <Rect width="100" height="100" rx="50" fill="#18181B" />
      <Rect
        x="30"
        y="15"
        width="40"
        height="70"
        rx="9"
        fill="#27272A"
        stroke="#71717A"
        strokeWidth="2.4"
      />
      <Rect x="33.5" y="19" width="33" height="62" rx="6" fill="#09090B" />
      <Rect x="43" y="23" width="14" height="3.5" rx="1.75" fill="#52525B" />
      <Circle cx="41" cy="33" r="3.8" fill="#3F3F46" />
      <Circle cx="51" cy="33" r="3.8" fill="#3F3F46" />
      <Circle cx="46" cy="41" r="3.8" fill="#3F3F46" />
    </Svg>
  );
}

// ─── MAIN REWARDS WALLET SCREEN COMPONENT ───

export default function WalletScreen({ onNavigate, onBack, data }: WalletScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { wallet, ledger, isRefreshing, refreshWallet, withdraw } = useWallet();

  useEffect(() => {
    refreshWallet();
    if (user?.id) {
      const walletViewedKey = getUserScopedKey(STORAGE_BASE_KEYS.WALLET_VIEWED, user.id);
      if (walletViewedKey) {
        AsyncStorage.setItem(walletViewedKey, 'true').catch(() => { });
      }
    }
  }, [refreshWallet, user?.id]);
  const initialTabFromRoute: TabType =
    data?.tab === 'points' || data?.initialTab === 'points' ? 'points' : 'cashback';
  const [activeTab, setActiveTab] = useState<TabType>(initialTabFromRoute);
  // Active Protected Orders (in transit or within 7-day return window)
  const [activeProtectedOrders, setActiveProtectedOrders] = useState<ProtectedTransitOrder[]>([]);
  const submitWithdrawRef = useRef<((ack: boolean) => Promise<void>) | null>(null);
  const [forceScenario, setForceScenario] = useState<'single' | 'multiple' | null>(null);

  // Hero Card 700ms dynamic color & gradient bloom crossfade
  const fadeAnim = useState(() => new Animated.Value(activeTab === 'points' ? 1 : 0))[0];

  // Micro scale bounce on balance value change
  const textScaleAnim = useState(() => new Animated.Value(1))[0];

  // Caution Sheet Modal State & Animation (Smooth Spring Slide-Up)
  const [cautionModalVisible, setCautionModalVisible] = useState(false);
  const cautionTranslateY = useState(() => new Animated.Value(600))[0];

  const isMultipleTransit = forceScenario
    ? forceScenario === 'multiple'
    : activeProtectedOrders.length > 1;

  const toggleTransitScenario = useCallback(() => {
    setForceScenario((prev) => {
      const current = prev ?? (activeProtectedOrders.length > 1 ? 'multiple' : 'single');
      return current === 'multiple' ? 'single' : 'multiple';
    });
  }, [activeProtectedOrders.length]);

  const openCautionSheet = useCallback(() => {
    setCautionModalVisible(true);
    cautionTranslateY.setValue(600);
    Animated.spring(cautionTranslateY, {
      toValue: 0,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, [cautionTranslateY]);

  const closeCautionSheet = useCallback((onComplete?: () => void) => {
    Animated.timing(cautionTranslateY, {
      toValue: 600,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setCautionModalVisible(false);
      onComplete?.();
    });
  }, [cautionTranslateY]);

  // Sync tab when navigated via notification or deep link
  useEffect(() => {
    const requested = data?.tab || data?.initialTab;
    if (requested === 'points' || requested === 'cashback') {
      setActiveTab(requested);
    }
  }, [data?.tab, data?.initialTab]);

  // Open the withdraw sheet directly when arriving from the Reward Store / Cart prompts.
  const openWithdrawRequested = data?.openWithdraw === '1' || data?.openWithdraw === true;

  // Withdraw Sheet Modal State & Step
  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState<1 | 2>(1);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const sheetTranslateY = useState(() => new Animated.Value(600))[0];
  const keyboardOffset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!withdrawVisible) {
      keyboardOffset.setValue(0);
      return;
    }
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      const kbHeight = e?.endCoordinates?.height || 0;
      Animated.timing(keyboardOffset, {
        toValue: kbHeight > 0 ? -kbHeight : 0,
        duration: Platform.OS === 'ios' ? (e?.duration || 240) : 210,
        useNativeDriver: true,
      }).start();
    });
    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      Animated.timing(keyboardOffset, {
        toValue: 0,
        duration: Platform.OS === 'ios' ? (e?.duration || 220) : 190,
        useNativeDriver: true,
      }).start();
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [withdrawVisible, keyboardOffset]);

  // Withdrawn State for Confirmation Step
  const [confirmedAmount, setConfirmedAmount] = useState('');
  const [confirmedMode, setConfirmedMode] = useState<TabType>('cashback');

  const [historyOpen, setHistoryOpen] = useState(false);
  const heldForTab = (activeTab === 'cashback' ? wallet.heldCashRupees : wallet.heldPoints) || 0;

  const freeForTab = Math.floor(
    activeTab === 'cashback' ? wallet.freeWithdrawableCashRupees : wallet.freeWithdrawablePoints,
  );

  const getTabWithdrawalConfig = useCallback(
    (tab: TabType) => {
      const allowDecimals = tab === 'cashback'; // whole CI Points; cashback in rupees with paise (2 decimals)
      const maxCap = tab === 'cashback' ? 25000 : 100000;
      const available = normalizeAvailableBalance(
        tab === 'cashback' ? wallet.cashRupees : wallet.ciPoints,
        allowDecimals,
      );
      return { allowDecimals, maxCap, available };
    },
    [wallet.cashRupees, wallet.ciPoints],
  );

  const handleTabSwitch = useCallback(
    (tab: TabType) => {
      if (tab === activeTab) return;
      setActiveTab(tab);
      setWithdrawError(null);
      const { allowDecimals, maxCap, available } = getTabWithdrawalConfig(tab);
      setWithdrawAmount(getDefaultWithdrawalAmount(available, { allowDecimals, maxCap }));

      // 700ms exact smooth background bloom transition
      Animated.timing(fadeAnim, {
        toValue: tab === 'points' ? 1 : 0,
        duration: 700,
        useNativeDriver: true,
      }).start();

      // Subtle micro-scale pop on balance value
      Animated.sequence([
        Animated.timing(textScaleAnim, {
          toValue: 0.94,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(textScaleAnim, {
          toValue: 1,
          tension: 80,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [activeTab, fadeAnim, textScaleAnim]
  );

  const openWithdrawSheet = useCallback((tab: TabType = activeTab) => {
    if (tab !== activeTab) handleTabSwitch(tab);
    setWithdrawStep(1);
    setWithdrawError(null);
    const { allowDecimals, maxCap, available } = getTabWithdrawalConfig(tab);
    setWithdrawAmount(getDefaultWithdrawalAmount(available, { allowDecimals, maxCap }));
    sheetTranslateY.setValue(600);
    setWithdrawVisible(true);
    Animated.spring(sheetTranslateY, {
      toValue: 0,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, [activeTab, handleTabSwitch, getTabWithdrawalConfig, sheetTranslateY]);

  const closeWithdrawSheet = useCallback(() => {
    Keyboard.dismiss();
    Animated.timing(sheetTranslateY, {
      toValue: 600,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setWithdrawVisible(false);
      setWithdrawStep(1);
      setWithdrawError(null);
    });
  }, [sheetTranslateY]);

  // The server decides whether the In-Transit Caution is needed (409 REWARD_LOCK_ACK_REQUIRED).
  const handleWithdrawButtonPress = useCallback(() => {
    openWithdrawSheet(activeTab);
  }, [openWithdrawSheet, activeTab]);

  useEffect(() => {
    if (openWithdrawRequested) openWithdrawSheet(initialTabFromRoute);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openWithdrawRequested]);

  const reopenWithdrawSheet = useCallback(() => {
    sheetTranslateY.setValue(0);
    setWithdrawVisible(true);
  }, [sheetTranslateY]);

  // Caution sheet: Confirm retries with acknowledgeLock:true, Cancel returns to the amount sheet.
  const handleCautionConfirm = useCallback(() => {
    closeCautionSheet(() => {
      reopenWithdrawSheet();
      submitWithdrawRef.current?.(true);
    });
  }, [closeCautionSheet, reopenWithdrawSheet]);

  const handleCautionCancel = useCallback(() => {
    closeCautionSheet(() => {
      setActiveProtectedOrders([]);
      reopenWithdrawSheet();
    });
  }, [closeCautionSheet, reopenWithdrawSheet]);

  const handleProceedWithdraw = async (acknowledgeLock: boolean = false) => {
    Keyboard.dismiss();
    setWithdrawError(null);
    const cleanAmountStr = withdrawAmount.replace(/,/g, '').trim();
    const numAmount = parseFloat(cleanAmountStr) || 0;
    const { allowDecimals, maxCap, available } = getTabWithdrawalConfig(activeTab);

    if (available <= 0) {
      setWithdrawError(
        `No withdrawable ${activeTab === 'cashback' ? 'cashback' : 'CI Points'} balance available.`,
      );
      return;
    }
    if (numAmount <= 0) {
      setWithdrawError('Please enter a valid amount.');
      return;
    }
    if (!allowDecimals && !Number.isInteger(numAmount)) {
      setWithdrawError('Please enter a whole number of CI Points.');
      return;
    }
    if (numAmount > available) {
      setWithdrawError(
        activeTab === 'cashback'
          ? `Insufficient cashback balance (Available: ₹${formatWithdrawalValue(available, true)})`
          : `Insufficient CI Points (Available: ${available.toLocaleString('en-IN')} pts)`,
      );
      return;
    }
    if (numAmount > maxCap) {
      setWithdrawError(
        activeTab === 'cashback'
          ? 'Maximum cashback withdrawal is ₹25,000 per transaction.'
          : 'Maximum CI Points withdrawal is 1,00,000 pts per transaction.',
      );
      return;
    }

    setIsSubmittingWithdraw(true);
    const res = await withdraw(activeTab, numAmount, acknowledgeLock);
    setIsSubmittingWithdraw(false);

    if (!res.success) {
      if (res.code === 'REWARD_LOCK_ACK_REQUIRED') {
        const affected = Array.isArray(res.affectedOrders) ? res.affectedOrders : [];
        setActiveProtectedOrders(
          affected.map((o, i) => ({
            id: String(o.orderId || o.orderNumber || i),
            orderNumber: String(o.orderNumber || '').replace(/^#/, ''),
            title: `Order #${String(o.orderNumber || '').replace(/^#/, '')}`,
            status: 'LOCK',
            statusLabel: 'RETURN LOCK',
            imageUrl: '',
            subtext:
              typeof o.points === 'number'
                ? `${o.points.toLocaleString('en-IN')} pts earned on this order`
                : typeof o.cashPaise === 'number'
                  ? `₹${(o.cashPaise / 100).toFixed(2)} earned on this order`
                  : undefined,
          })),
        );
        // Hide the amount sheet (keeps the entered amount) and show the caution.
        setWithdrawVisible(false);
        openCautionSheet();
        return;
      }
      setWithdrawError(res.error || 'Withdrawal failed. Please check your balance.');
      return;
    }
    setActiveProtectedOrders([]);

    setConfirmedAmount(cleanAmountStr);
    setConfirmedMode(activeTab);

    // Smoothly animate the sheet down and spring up with the Withdrawal Successful popup
    Animated.timing(sheetTranslateY, {
      toValue: 550,
      duration: 160,
      useNativeDriver: true,
    }).start(() => {
      setWithdrawStep(2);
      sheetTranslateY.setValue(550);
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }).start();
    });
  };

  submitWithdrawRef.current = handleProceedWithdraw;

  const handlePresetSelect = (val: string) => {
    setWithdrawError(null);
    setWithdrawAmount(val);
  };

  const handleClose = () => {
    if (onBack) {
      onBack();
    } else if (onNavigate) {
      onNavigate('home');
    }
  };

  // Only the last 5 outgoing entries are rendered on the main screen; See More shows the last 20.
  const recentOutgoing = useMemo(() => outgoingForTab(ledger, activeTab, 5), [ledger, activeTab]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" translucent />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshWallet}
            tintColor="#A78BFA"
            colors={['#A78BFA', '#10B981']}
          />
        }
      >
        {/* ─── TOP HERO LUXURY DARK CARD WITH CURVED BOTTOM & DISTINCT SEPARATION ─── */}
        <View style={styles.heroCardOuter}>
          <View style={styles.heroCardInner}>
            {/* 1. Cashback Dark Zinc Gradient Background with Luminous Radial Bloom */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0],
                  }),
                },
              ]}
              pointerEvents="none"
            >
              <LinearGradient
                colors={['#27272e', '#1a1a20', '#0d0d12']}
                locations={[0, 0.45, 1]}
                style={StyleSheet.absoluteFill}
              />
              <CashbackRadialGradientBg />
            </Animated.View>

            {/* 2. CI Points Royal Violet Gradient Background with Purple Radial Bloom */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 1],
                  }),
                },
              ]}
              pointerEvents="none"
            >
              <LinearGradient
                colors={['#1f0b36', '#130622', '#090310']}
                locations={[0, 0.45, 1]}
                style={StyleSheet.absoluteFill}
              />
              <PointsRadialGradientBg />
            </Animated.View>

            {/* Top Notch Hardware Clearance */}
            <View style={{ height: insets.top + 8 }} />

            {/* Top Header Navigation Row: Title & Wrong (✕) Close Button */}
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>Rewards Wallet</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={handleClose}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel="Close Rewards Wallet"
              >
                <CloseIcon size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* 1. Switcher Pill: Cashback & CI Points */}
            <View style={styles.tabPillWrapper}>
              <View style={styles.tabPillContainer}>
                {/* Cashback Button */}
                <TouchableOpacity
                  style={[
                    styles.tabPillBtn,
                    activeTab === 'cashback' ? styles.tabPillBtnActive : styles.tabPillBtnInactive,
                  ]}
                  onPress={() => handleTabSwitch('cashback')}
                  activeOpacity={0.85}
                >
                  <CashIcon size={19} color={activeTab === 'cashback' ? '#059669' : '#10B981'} />
                  <Text
                    style={[
                      styles.tabPillText,
                      activeTab === 'cashback' ? styles.tabPillTextActive : styles.tabPillTextInactive,
                    ]}
                  >
                    Cashback
                  </Text>
                </TouchableOpacity>

                {/* CI Points Button */}
                <TouchableOpacity
                  style={[
                    styles.tabPillBtn,
                    activeTab === 'points' ? styles.tabPillBtnActive : styles.tabPillBtnInactive,
                  ]}
                  onPress={() => handleTabSwitch('points')}
                  activeOpacity={0.85}
                >
                  <CiCoinIcon size={21} />
                  <Text
                    style={[
                      styles.tabPillText,
                      activeTab === 'points' ? styles.tabPillTextActive : styles.tabPillTextInactive,
                    ]}
                  >
                    CI Points
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 2. Main Balance Display: Subtitle + Hero Large Typography Value */}
            <View style={styles.balanceDisplayWrap}>
              <Text style={styles.balanceSubtitle}>
                {activeTab === 'cashback' ? 'Rewards Wallet · Cashback' : 'Rewards Wallet · CI Points'}
              </Text>
              <Animated.Text
                style={[
                  styles.balanceHeroValue,
                  activeTab === 'points' && styles.balanceHeroValuePoints,
                  {
                    transform: [{ scale: textScaleAnim }],
                  },
                ]}
              >
                {activeTab === 'cashback'
                  ? `₹${(wallet.cashRupees + (wallet.heldCashRupees || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : `${(wallet.ciPoints + (wallet.heldPoints || 0)).toLocaleString('en-IN')} pts`}
              </Animated.Text>
              {heldForTab > 0 ? (
                <View style={styles.heldPill}>
                  <View style={styles.heldDot} />
                  <Text style={styles.heldPillText}>
                    {activeTab === 'cashback'
                      ? `₹${wallet.heldCashRupees.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : `${wallet.heldPoints.toLocaleString('en-IN')} pts`}{' '}
                    Pending · Releases when your bill payment is confirmed
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* ─── MIDDLE SECTION: FULL-WIDTH WITHDRAW BUTTON ─── */}
        <View style={styles.withdrawButtonWrap}>
          <TouchableOpacity
            style={styles.withdrawMainBtn}
            onPress={handleWithdrawButtonPress}
            activeOpacity={0.88}
          >
            <Text style={styles.withdrawMainBtnText}>
              {activeTab === 'cashback' ? 'Withdraw Cashback' : 'Withdraw CI Points'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ─── RECENT OUTGOING (last 5) ─── */}
        <View style={styles.historySection}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Text style={styles.historySectionTitle}>Recent Outgoing</Text>
            <TouchableOpacity onPress={() => setHistoryOpen(true)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.seeMoreText}>See More &gt;</Text>
            </TouchableOpacity>
          </View>

          {recentOutgoing.length > 0 ? (
            <View style={styles.historyList}>
              {recentOutgoing.map((item, idx) => (
                <WalletHistoryRow key={item.id || String(idx)} item={item} tab={activeTab} />
              ))}
            </View>
          ) : (
            <View
              style={{
                paddingVertical: 32,
                paddingHorizontal: 20,
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                borderRadius: 20,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.08)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.5}>
                <Rect x="2" y="5" width="20" height="14" rx="3.5" />
                <Line x1="2" y1="10" x2="22" y2="10" />
                <Circle cx="16" cy="14" r="1.5" fill="#64748b" />
              </Svg>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '700', marginTop: 12 }}>
                {activeTab === 'cashback' ? 'No Cashback Outgoing Yet' : 'No CI Points Outgoing Yet'}
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12.5, textAlign: 'center', marginTop: 4, maxWidth: 280 }}>
                {activeTab === 'cashback'
                  ? 'Cashback rewards earned from Cikka Pay bill payments and Cikka Mall orders will appear here.'
                  : 'CI Points earned from Cikka Pay bill payments, Cikka Mall orders, and welcome bonuses will appear here.'}
              </Text>
            </View>
          )}
        </View>


        <View style={{ height: Math.max(insets.bottom + 40, 60) }} />
      </ScrollView>

      {/* ─── 1. IN-TRANSIT ORDER CAUTION MODAL (MATCHING SCREENS.HTML & REF 3) ─── */}
      <Modal
        visible={cautionModalVisible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={handleCautionCancel}
      >
        <CikkaBlurBackdrop onPress={handleCautionCancel} />

        <Animated.View
          style={[
            styles.cautionSheet,
            {
              paddingBottom: Math.max(insets.bottom + 24, Platform.OS === 'android' ? 36 : 32),
              transform: [{ translateY: cautionTranslateY }],
            },
          ]}
        >
            {/* Top Handle Bar */}
            <View style={styles.sheetHandle} />

            {/* Header with Title, Subtitle, and Close Button */}
            <View style={styles.cautionHeaderRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.cautionHeaderTitle}>In-Transit Caution</Text>
                <Text style={styles.cautionHeaderSubtitle}>
                  {isMultipleTransit
                    ? 'Your multiple products are in transit & exchange window'
                    : 'Your product is in transit / in exchange window'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleCautionCancel}
                style={styles.cautionCloseBtn}
                activeOpacity={0.7}
                accessibilityLabel="Close"
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Affected orders (server-driven) */}
            <View style={{ marginBottom: 12, gap: 8 }}>
              {activeProtectedOrders.map((o) => (
                <View key={o.id} style={styles.cautionProductRow}>
                  <View style={styles.cautionProductInfo}>
                    <View style={styles.cautionStatusRow}>
                      <View style={styles.cautionLiveBadgeWrap}>
                        <View style={styles.cautionPulseGreenDot} />
                        <Text style={styles.cautionStatusText}>{o.statusLabel}</Text>
                      </View>
                      <View style={styles.orderIdBadge}>
                        <Text style={styles.orderIdBadgeText}>{`#${o.orderNumber}`}</Text>
                      </View>
                    </View>
                    {o.subtext ? (
                      <Text style={styles.cautionDeliveryDate} numberOfLines={1}>{o.subtext}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>

            {/* Warm Cream Caution Card */}
            <View style={styles.creamCautionCard}>
              <Text style={styles.creamCautionTitle}>Rewards &amp; withdrawal caution</Text>
              <Text style={styles.creamCautionBody}>
                {isMultipleTransit
                  ? 'Withdrawing rewards early while your items are in transit or within the return window will lock your return & cancellation rights for these items. Item exchange window remains active.'
                  : 'Withdrawing rewards early while your item is in transit or within the return window will lock your return & cancellation rights for this item. Item exchange window remains active.'}
              </Text>
            </View>

            {/* Primary Acknowledge CTA */}
            <View style={styles.cautionBtnStack}>
              <TouchableOpacity
                style={styles.cautionPrimaryBtn}
                activeOpacity={0.88}
                onPress={handleCautionConfirm}
              >
                <Text style={styles.cautionPrimaryBtnText}>Confirm &amp; Withdraw</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ alignItems: 'center', paddingVertical: 14 }}
                activeOpacity={0.7}
                onPress={handleCautionCancel}
              >
                <Text style={{ color: '#64748b', fontSize: 14, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
      </Modal>

      <WalletHistorySheet visible={historyOpen} tab={activeTab} onClose={() => setHistoryOpen(false)} />

      {/* ─── 2. EXACT WITHDRAW MODAL (MATCHING SCREENS.HTML & REFS 4, 5) ─── */}
      <Modal
        visible={withdrawVisible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={closeWithdrawSheet}
      >
        <CikkaBlurBackdrop onPress={closeWithdrawSheet} />

        <Animated.View
          style={[
            styles.darkWithdrawSheet,
            {
              marginBottom: -400,
              paddingBottom: 400 + Math.max(insets.bottom + 24, Platform.OS === 'android' ? 36 : 32),
              transform: [{ translateY: Animated.add(sheetTranslateY, keyboardOffset) }],
            },
          ]}
        >
          {/* Top Close Button (Only on Step 1: Withdraw Amount popup) */}
          {withdrawStep === 1 && (
            <View style={styles.withdrawTopCloseRow}>
              <TouchableOpacity onPress={closeWithdrawSheet} style={styles.withdrawCloseCircularBtn} activeOpacity={0.7}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.4}>
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>
          )}


          {withdrawStep === 1 ? (
            /* ── STEP 1: AMOUNT INPUT & PRESETS ── */
            (() => {
              const { allowDecimals, maxCap, available } = getTabWithdrawalConfig(activeTab);
              const presetOptions = buildWithdrawalPresets(available, { allowDecimals, maxCap });
              const cleanEnteredStr = withdrawAmount.replace(/,/g, '').trim();
              const enteredNum = parseFloat(cleanEnteredStr);
              const hasEnteredAmount = cleanEnteredStr.length > 0 && Number.isFinite(enteredNum);
              const isExceedingAvailable = hasEnteredAmount && enteredNum > available;
              const isExceedingCap = hasEnteredAmount && !isExceedingAvailable && enteredNum > maxCap;
              const isInvalidNonInteger = hasEnteredAmount && !allowDecimals && !Number.isInteger(enteredNum);
              const liveValidationError =
                available <= 0
                  ? `No withdrawable ${activeTab === 'cashback' ? 'cashback' : 'CI Points'} balance available.`
                  : isExceedingAvailable
                    ? activeTab === 'cashback'
                      ? `Maximum available cashback is ₹${formatWithdrawalValue(available, true)}`
                      : `Maximum available CI Points is ${available.toLocaleString('en-IN')} pts`
                    : isExceedingCap
                      ? activeTab === 'cashback'
                        ? 'Maximum ₹25,000 per withdrawal'
                        : 'Maximum 1,00,000 pts per withdrawal'
                      : isInvalidNonInteger
                        ? 'Enter a whole number of CI Points.'
                        : null;
              const displayError = withdrawError || liveValidationError;
              const isWithdrawDisabled =
                isSubmittingWithdraw ||
                available <= 0 ||
                !hasEnteredAmount ||
                enteredNum <= 0 ||
                isExceedingAvailable ||
                isExceedingCap ||
                isInvalidNonInteger;

              return (
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                  <Text style={styles.withdrawSheetTitle}>
                    {activeTab === 'points' ? 'Withdraw CI Points' : 'Withdraw Cashback'}
                  </Text>
                  <Text style={styles.withdrawAvailableText}>
                    {activeTab === 'cashback'
                      ? `Rewards Wallet: ₹${formatWithdrawalValue(available, false)}`
                      : `Rewards Wallet: ${available.toLocaleString('en-IN')} pts`}
                    {freeForTab < available
                      ? activeTab === 'cashback'
                        ? ` • ₹${freeForTab.toLocaleString('en-IN')} free to withdraw`
                        : ` • ${freeForTab.toLocaleString('en-IN')} pts free to withdraw`
                      : ''}
                  </Text>
                  {freeForTab < available ? (
                    <Text style={[styles.withdrawAvailableText, { fontSize: 12, opacity: 0.75 }]}>
                      Withdrawing more than the free amount locks return &amp; cancellation on in-transit orders.
                    </Text>
                  ) : null}

                  {/* Amount Input Box */}
                  <View style={styles.exactInputContainer}>
                    <Text style={styles.exactCurrencyPrefix}>
                      {activeTab === 'cashback' ? '₹' : 'CI'}
                    </Text>
                    <TextInput
                      style={styles.exactTextInput}
                      value={withdrawAmount}
                      onChangeText={(text) => {
                        if (withdrawError) setWithdrawError(null);
                        setWithdrawAmount(text);
                      }}
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor="rgba(255, 255, 255, 0.3)"
                      selectionColor="#A78BFA"
                      editable={available > 0}
                      autoFocus={available > 0}
                    />
                  </View>

                  {/* Dynamic Balance-Scaled Preset Chips */}
                  {presetOptions.length > 0 ? (
                    <View style={styles.presetChipsRow}>
                      {presetOptions.map((item) => {
                        const itemNum = parseFloat(item.val);
                        const isSelected =
                          cleanEnteredStr === item.val ||
                          (hasEnteredAmount && Number.isFinite(itemNum) && Math.abs(enteredNum - itemNum) < 0.001);
                        const isMax = item.label === 'Max';
                        return (
                          <TouchableOpacity
                            key={`${item.label}-${item.val}`}
                            style={[
                              styles.exactPresetChip,
                              isSelected && (isMax ? styles.exactPresetChipMaxActive : styles.exactPresetChipActive),
                            ]}
                            onPress={() => handlePresetSelect(item.val)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.exactPresetChipText,
                                isSelected && (isMax ? styles.exactPresetChipTextMaxActive : styles.exactPresetChipTextActive),
                              ]}
                            >
                              {item.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}

                  {/* Transfer Note (Clean Minimal Text, No AI Box) */}
                  <View style={styles.transferNoteBanner}>
                    <View style={styles.transferNoteHeader}>
                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Circle cx="12" cy="12" r="10" />
                        <Line x1="12" y1="16" x2="12" y2="12" />
                        <Line x1="12" y1="8" x2="12.01" y2="8" />
                      </Svg>
                      <Text style={styles.transferNoteTitle}>Withdrawal Transfer Note</Text>
                    </View>
                    <Text style={styles.transferNoteBody}>
                      {confirmedMode === 'cashback' || activeTab === 'cashback'
                        ? 'Withdrawn cashback becomes available as Apply Cashback in Mall checkout. '
                        : 'Withdrawn CI Points show up as your CI Points balance in the Reward Store. '}
                      Early withdrawal can lock return/cancellation for in-transit items.
                    </Text>
                  </View>

                  {/* Validation Error (Text Only, No Frame) */}
                  {displayError ? (
                    <View style={{ marginBottom: 14, paddingHorizontal: 4 }}>
                      <Text style={{ color: '#F87171', fontSize: 13, fontWeight: '600', textAlign: 'center' }}>
                        {displayError}
                      </Text>
                    </View>
                  ) : null}

                  {/* Primary Withdraw Button */}
                  <TouchableOpacity
                    style={[
                      styles.exactWithdrawPrimaryBtn,
                      isWithdrawDisabled && { opacity: 0.45 },
                    ]}
                    onPress={() => handleProceedWithdraw(false)}
                    activeOpacity={0.88}
                    disabled={isWithdrawDisabled}
                  >
                    {isSubmittingWithdraw ? (
                      <ActivityIndicator size="small" color="#09090b" />
                    ) : (
                      <Text style={styles.exactWithdrawPrimaryBtnText}>Withdraw</Text>
                    )}
                  </TouchableOpacity>
                </KeyboardAvoidingView>
              );
            })()
          ) : (
            /* ── STEP 2: WITHDRAWAL SUCCESSFUL ── */
            <View style={styles.successStepContainer}>
              {/* Clean Green Checkmark */}
              <Svg width={42} height={42} viewBox="0 0 24 24" fill="none" style={{ marginBottom: 18 }}>
                <Polyline
                  points="5 13 9 17 19 7"
                  stroke="#10b981"
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>

              <Text style={styles.successStepTitle}>Withdrawal successful!</Text>

              <Text style={styles.successStepDesc}>
                <Text style={styles.successStepDescBold}>
                  {confirmedMode === 'cashback'
                    ? (() => {
                      const num = parseFloat(confirmedAmount.replace(/,/g, ''));
                      const formatted = isNaN(num)
                        ? confirmedAmount
                        : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                      return `₹${formatted} Cashback`;
                    })()
                    : `${confirmedAmount} CI Points`}
                </Text>
                {' withdrawn from your Rewards Wallet.'}
              </Text>

              <Text style={styles.successStepSubDesc}>
                {confirmedMode === 'cashback' ? 'Use it in Mall checkout under Apply Cashback.' : 'It now shows as your CI Points balance in the Reward Store.'}
              </Text>

              <TouchableOpacity
                style={styles.exactWithdrawPrimaryBtn}
                onPress={closeWithdrawSheet}
                activeOpacity={0.88}
              >
                <Text style={styles.exactWithdrawPrimaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </Modal>
    </View>
  );
}

// ─── STYLESHEET (PIXEL-PERFECT AS PER SCREENS.HTML) ───

const styles = StyleSheet.create({
  mainAccountCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 16,
  },
  mainAccountHint: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4, marginBottom: 8 },
  mainAccountRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  mainAccountLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 12.5, fontWeight: '600' },
  mainAccountValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 2 },
  mainWithdrawBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  mainWithdrawBtnText: { color: '#09090b', fontSize: 13.5, fontWeight: '800' },
  seeMoreText: { color: '#A78BFA', fontSize: 13.5, fontWeight: '700' },
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    paddingBottom: 24,
  },

  /* ── Upper Hero Card (Outer Container with Curved Bottom & Heavy Elevation) ── */
  heroCardOuter: {
    width: '100%',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: '#0d0d12',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.95,
    shadowRadius: 28,
    elevation: 20,
    overflow: 'hidden',
  },
  heroCardInner: {
    width: '100%',
    minHeight: 335,
    paddingHorizontal: 22,
    paddingBottom: 24,
    position: 'relative',
    justifyContent: 'space-between',
  },

  /* Top Navigation Row */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingBottom: 10,
    zIndex: 20,
  },
  headerTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 17.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.98)',
    letterSpacing: -0.2,
  },
  /* Enlarged Wrong / Close (✕) Button — solid dark pill unaffected by background gradients */
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1C1C22',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Switcher Pill */
  tabPillWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    zIndex: 10,
  },
  tabPillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
    padding: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  tabPillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  tabPillBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  tabPillBtnInactive: {
    backgroundColor: 'transparent',
  },
  tabPillText: {
    fontSize: 14,
    letterSpacing: -0.1,
  },
  tabPillTextActive: {
    fontFamily: 'Inter_800ExtraBold',
    fontWeight: '800',
    color: '#09090b',
  },
  tabPillTextInactive: {
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.72)',
  },

  /* Main Balance Display with Rich Typography */
  balanceDisplayWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 14,
    paddingBottom: 24,
    zIndex: 10,
  },
  heldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  heldDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FBBF24',
  },
  heldPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.86)',
  },
  balanceSubtitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 0.2,
    marginBottom: 6,
  },
  balanceHeroValue: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 50,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1.4,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.38)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 28,
  },
  balanceHeroValuePoints: {
    textShadowColor: 'rgba(192, 132, 252, 0.50)',
  },

  /* ── Middle Section: Withdraw Button ── */
  withdrawButtonWrap: {
    paddingHorizontal: 20,
    marginTop: 26,
    marginBottom: 24,
  },
  withdrawMainBtn: {
    width: '100%',
    height: 54,
    borderRadius: 22,
    backgroundColor: '#f0f2f5',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
  withdrawMainBtnText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.2,
  },

  /* ── Lower Section: Recent Rewards & Cashback List ── */
  historySection: {
    paddingHorizontal: 20,
  },
  historySectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 10,
  },
  historyList: {
    width: '100%',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 8,
    borderRadius: 16,
    marginVertical: 1,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  historyRowLast: {
    borderBottomWidth: 0,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },
  historyInfo: {
    flex: 1,
    minWidth: 0,
  },
  historyTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: -0.1,
  },
  historySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.42)',
    marginTop: 3,
  },
  historyAmount: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    textAlign: 'right',
  },
  historyAmountWhite: {
    color: 'rgba(255, 255, 255, 0.95)',
  },
  historyAmountGold: {
    color: '#FCD34D',
  },

  /* ── 1. In-Transit Caution Modal Styles ── */
  cautionModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  cautionSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 20,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  cautionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  cautionHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  cautionHeaderSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '400',
  },
  cautionCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cautionProductRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    minHeight: 66,
    overflow: 'visible',
  },
  cautionProductImgWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: 14,
  },
  cautionProductImg: {
    width: 52,
    height: 52,
    borderRadius: 14,
  },
  cautionProductInfo: {
    flex: 1,
  },
  cautionStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  cautionLiveBadgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cautionPulseGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  cautionStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.6,
  },
  orderIdBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  orderIdBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
  },
  cautionItemName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  cautionDeliveryDate: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748b',
  },
  creamCautionCard: {
    backgroundColor: '#FAF7F2',
    borderRadius: 20,
    padding: 18,
    marginBottom: 22,
  },
  creamCautionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 10,
  },
  creamCautionBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
    marginBottom: 12,
  },
  creamCautionBodyLast: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
  },
  cautionBtnStack: {
    gap: 10,
  },
  cautionPrimaryBtn: {
    height: 52,
    borderRadius: 20,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cautionPrimaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  cautionArrowWrap: {
    position: 'absolute',
    right: 20,
  },
  cautionDismissBtn: {
    height: 52,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cautionDismissBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },

  /* ── 2. Exact Dark Withdraw Sheet Styles ── */
  darkWithdrawSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0e0d15',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 22,
    paddingTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -14 },
    shadowOpacity: 0.7,
    shadowRadius: 28,
    elevation: 24,
  },
  withdrawTopCloseRow: {
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  withdrawCloseCircularBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  withdrawSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  withdrawAvailableText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 14,
  },
  exactInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#07060a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 20,
    height: 64,
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  exactCurrencyPrefix: {
    fontSize: 24,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.8)',
    marginRight: 10,
  },
  exactTextInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  presetChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  exactPresetChip: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exactPresetChipActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  exactPresetChipMaxActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  exactPresetChipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
  },
  exactPresetChipTextActive: {
    color: '#000000',
    fontWeight: '800',
  },
  exactPresetChipTextMaxActive: {
    color: '#000000',
    fontWeight: '800',
  },
  transferNoteBanner: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    paddingHorizontal: 2,
    paddingVertical: 4,
    marginVertical: 18,
  },
  transferNoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6,
  },
  transferNoteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  transferNoteBody: {
    fontSize: 12,
    lineHeight: 18,
    color: '#ffffff',
    opacity: 0.85,
  },
  exactWithdrawPrimaryBtn: {
    width: '100%',
    height: 52,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  exactWithdrawPrimaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  successStepContainer: {
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 4,
    width: '100%',
  },
  successStepTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
    marginBottom: 10,
    textAlign: 'center',
  },
  successStepDesc: {
    fontSize: 15,
    color: '#ffffff',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
    letterSpacing: -0.1,
  },
  successStepDescBold: {
    color: '#ffffff',
    fontWeight: '800',
  },
  successStepSubDesc: {
    fontSize: 13.5,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 26,
  },
});
