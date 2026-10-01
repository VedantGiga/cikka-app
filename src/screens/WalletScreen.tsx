import React, { useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Modal,
  Animated,
  TextInput,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Path,
  Rect,
  Circle,
  Polygon,
  Line,
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface WalletScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type TabType = 'cashback' | 'points';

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
          <Stop offset="0%" stopColor="#D8B4FE" stopOpacity={0.55} />
          <Stop offset="25%" stopColor="#A855F7" stopOpacity={0.36} />
          <Stop offset="55%" stopColor="#7E22CE" stopOpacity={0.16} />
          <Stop offset="80%" stopColor="#581C87" stopOpacity={0.04} />
          <Stop offset="100%" stopColor="#0b0314" stopOpacity={0} />
        </RadialGradient>

        {/* Top-Right Violet Corner Bloom */}
        <RadialGradient
          id="pointsCornerGlow"
          cx="98%"
          cy="2%"
          rx="70%"
          ry="65%"
        >
          <Stop offset="0%" stopColor="#C084FC" stopOpacity={0.38} />
          <Stop offset="50%" stopColor="#9333EA" stopOpacity={0.12} />
          <Stop offset="100%" stopColor="#0b0314" stopOpacity={0} />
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

// Green Banknote Cash Icon for Cashback Tab
function CashIcon({ size = 20, color = '#059669' }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x="2" y="6" width="20" height="12" rx="2.5" />
      <Circle cx="12" cy="12" r="2.5" />
      <Path d="M6 12h.01M18 12h.01" />
    </Svg>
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
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<TabType>(data?.initialTab || 'cashback');

  // Hero Card 700ms dynamic color & gradient bloom crossfade
  const fadeAnim = useRef(new Animated.Value(activeTab === 'points' ? 1 : 0)).current;

  // Micro scale bounce on balance value change
  const textScaleAnim = useRef(new Animated.Value(1)).current;

  // Withdraw Sheet Modal State
  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('2,300');
  const sheetTranslateY = useRef(new Animated.Value(600)).current;

  // Success Modal State & Staggered Animations
  const [successVisible, setSuccessVisible] = useState(false);
  const [confirmedAmount, setConfirmedAmount] = useState('2,300');
  const [confirmedMode, setConfirmedMode] = useState<TabType>('cashback');

  const checkPopAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(0)).current;
  const descSlideAnim = useRef(new Animated.Value(0)).current;
  const buttonPopAnim = useRef(new Animated.Value(0)).current;

  const handleTabSwitch = useCallback(
    (tab: TabType) => {
      if (tab === activeTab) return;
      setActiveTab(tab);
      setWithdrawAmount(tab === 'cashback' ? '2,300' : '5,500');

      // 700ms exact smooth background bloom transition
      Animated.timing(fadeAnim, {
        toValue: tab === 'points' ? 1 : 0,
        duration: 700,
        useNativeDriver: false,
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

  const openWithdrawSheet = () => {
    setWithdrawVisible(true);
    Animated.spring(sheetTranslateY, {
      toValue: 0,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const closeWithdrawSheet = () => {
    Animated.timing(sheetTranslateY, {
      toValue: 600,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setWithdrawVisible(false);
    });
  };

  const handlePresetSelect = (val: string) => {
    setWithdrawAmount(val);
  };

  const triggerSuccessSequence = () => {
    checkPopAnim.setValue(0);
    titleSlideAnim.setValue(0);
    descSlideAnim.setValue(0);
    buttonPopAnim.setValue(0);

    Animated.stagger(90, [
      Animated.spring(checkPopAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 6 }),
      Animated.timing(titleSlideAnim, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.timing(descSlideAnim, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.spring(buttonPopAnim, { toValue: 1, useNativeDriver: true, tension: 85, friction: 8 }),
    ]).start();
  };

  const handleConfirmWithdraw = () => {
    const finalAmount = withdrawAmount.trim() || (activeTab === 'cashback' ? '2,300' : '5,500');
    setConfirmedAmount(finalAmount);
    setConfirmedMode(activeTab);

    closeWithdrawSheet();
    setTimeout(() => {
      setSuccessVisible(true);
      triggerSuccessSequence();
    }, 240);
  };

  const handleCloseSuccess = () => {
    setSuccessVisible(false);
  };

  const handleClose = () => {
    if (onBack) {
      onBack();
    } else if (onNavigate) {
      onNavigate('home');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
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
                colors={['#2e104d', '#1a082e', '#0b0314']}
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
                {activeTab === 'cashback' ? 'Available Cashback' : 'Available CI Points'}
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
                {activeTab === 'cashback' ? '₹2,300.00' : '5,500 pts'}
              </Animated.Text>
            </View>

            {/* 3. Bottom Date Update Note */}
            <View style={styles.dateUpdateWrap}>
              <Text style={styles.dateUpdateText}>Updates 2/12/2026</Text>
            </View>
          </View>
        </View>

        {/* ─── MIDDLE SECTION: FULL-WIDTH WITHDRAW BUTTON ─── */}
        <View style={styles.withdrawButtonWrap}>
          <TouchableOpacity
            style={styles.withdrawMainBtn}
            onPress={openWithdrawSheet}
            activeOpacity={0.88}
          >
            <UpArrowIcon size={20} color="#09090b" />
            <Text style={styles.withdrawMainBtnText}>Withdraw!</Text>
          </TouchableOpacity>
        </View>

        {/* ─── BOTTOM SECTION: BIGGER RECENT REWARDS CARDS & HISTORY LIST ─── */}
        <View style={styles.historySection}>
          <Text style={styles.historySectionTitle}>
            {activeTab === 'cashback' ? 'Recent Rewards & Cashback' : 'Recent Rewards & CI Points'}
          </Text>

          <View style={styles.historyList}>
            {/* Item 1: HDFC Regalia Credit Card */}
            <TouchableOpacity activeOpacity={0.7} style={styles.historyRow}>
              <View style={styles.historyLeft}>
                <HdfcLogoIcon size={48} />
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle} numberOfLines={1}>
                    HDFC Regalia Credit Card
                  </Text>
                  <Text style={styles.historySubtitle}>Bill Payment • 10 Feb 2026</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.historyAmount,
                  activeTab === 'points' ? styles.historyAmountGold : styles.historyAmountWhite,
                ]}
              >
                {activeTab === 'cashback' ? '+₹452.30' : '+4,523 pts'}
              </Text>
            </TouchableOpacity>

            {/* Item 2: Sony WH-1000XM5 */}
            <TouchableOpacity activeOpacity={0.7} style={styles.historyRow}>
              <View style={styles.historyLeft}>
                <HeadphonesLogoIcon size={48} />
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle} numberOfLines={1}>
                    Sony WH-1000XM5
                  </Text>
                  <Text style={styles.historySubtitle}>Cikka Mall • 05 Feb 2026</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.historyAmount,
                  activeTab === 'points' ? styles.historyAmountGold : styles.historyAmountWhite,
                ]}
              >
                {activeTab === 'cashback' ? '+₹1,250.00' : '+2,500 pts'}
              </Text>
            </TouchableOpacity>

            {/* Item 3: ICICI Sapphiro Card */}
            <TouchableOpacity activeOpacity={0.7} style={styles.historyRow}>
              <View style={styles.historyLeft}>
                <IciciLogoIcon size={48} />
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle} numberOfLines={1}>
                    ICICI Sapphiro Card
                  </Text>
                  <Text style={styles.historySubtitle}>Bill Payment • 28 Jan 2026</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.historyAmount,
                  activeTab === 'points' ? styles.historyAmountGold : styles.historyAmountWhite,
                ]}
              >
                {activeTab === 'cashback' ? '+₹285.00' : '+2,850 pts'}
              </Text>
            </TouchableOpacity>

            {/* Item 4: iPhone 16 Pro 256GB */}
            <TouchableOpacity activeOpacity={0.7} style={[styles.historyRow, styles.historyRowLast]}>
              <View style={styles.historyLeft}>
                <PhoneLogoIcon size={48} />
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle} numberOfLines={1}>
                    iPhone 16 Pro 256GB
                  </Text>
                  <Text style={styles.historySubtitle}>Cikka Mall • 20 Jan 2026</Text>
                </View>
              </View>
              <Text
                style={[
                  styles.historyAmount,
                  activeTab === 'points' ? styles.historyAmountGold : styles.historyAmountWhite,
                ]}
              >
                {activeTab === 'cashback' ? '+₹2,450.00' : '+14,490 pts'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: Math.max(insets.bottom + 24, 40) }} />
      </ScrollView>

      {/* ─── WITHDRAW BOTTOM SHEET MODAL ─── */}
      <Modal
        visible={withdrawVisible}
        transparent
        animationType="fade"
        onRequestClose={closeWithdrawSheet}
      >
        <TouchableWithoutFeedback onPress={closeWithdrawSheet}>
          <View style={styles.modalBackdrop}>
            <BlurView
              intensity={45}
              tint="dark"
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
          </View>
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.bottomSheet,
            {
              paddingBottom: Math.max(insets.bottom + 24, 36),
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          {/* Ambient Radial Overlay inside Drawer */}
          <LinearGradient
            colors={
              activeTab === 'points'
                ? ['rgba(147, 51, 234, 0.35)', 'rgba(88, 28, 135, 0.12)', 'transparent']
                : ['rgba(255, 255, 255, 0.18)', 'rgba(255, 255, 255, 0.04)', 'transparent']
            }
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {/* Sheet Handle */}
            <View style={styles.sheetHandleBar} />

            {/* Header: Title + Subtitle + Cancel Button */}
            <View style={styles.sheetHeaderRow}>
              <View style={styles.sheetIconCircle}>
                {activeTab === 'points' ? <CiCoinIcon size={26} /> : <CashIcon size={24} color="#10B981" />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  {activeTab === 'points' ? 'Withdraw CI Points' : 'Withdraw Cashback'}
                </Text>
                <Text style={styles.sheetSubtitle}>Instant transfer to your verified account</Text>
              </View>
              <TouchableOpacity onPress={closeWithdrawSheet} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>

            {/* Amount Input Box */}
            <View style={styles.sheetInputContainer}>
              <Text style={styles.sheetCurrencyPrefix}>
                {activeTab === 'cashback' ? '₹' : ''}
              </Text>
              <TextInput
                style={styles.sheetTextInput}
                value={withdrawAmount}
                onChangeText={setWithdrawAmount}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="rgba(255, 255, 255, 0.3)"
                selectionColor="#A78BFA"
                autoFocus
              />
              {activeTab === 'points' && <Text style={styles.sheetUnitSuffix}>pts</Text>}
            </View>

            {/* Fast Preset Amount Chips */}
            <View style={styles.presetChipsRow}>
              {(activeTab === 'cashback' ? ['500', '1,000', '2,300'] : ['1,000', '2,500', '5,500']).map((preset) => {
                const isSelected = withdrawAmount === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[
                      styles.presetChip,
                      isSelected && (activeTab === 'points' ? styles.presetChipActiveGold : styles.presetChipActiveWhite),
                    ]}
                    onPress={() => handlePresetSelect(preset)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        isSelected && (activeTab === 'points' ? styles.presetChipTextActiveGold : styles.presetChipTextActiveWhite),
                      ]}
                    >
                      {activeTab === 'cashback' ? `₹${preset}` : `${preset} pts`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Confirm Withdraw CTA Button */}
            <TouchableOpacity
              style={styles.confirmWithdrawBtn}
              onPress={handleConfirmWithdraw}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={activeTab === 'points' ? ['#F59E0B', '#D97706'] : ['#FFFFFF', '#F0F2F5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text
                style={[
                  styles.confirmWithdrawBtnText,
                  { color: activeTab === 'points' ? '#09090b' : '#09090b' },
                ]}
              >
                Confirm Withdraw
              </Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>

      {/* ─── SUCCESS CELEBRATION MODAL ─── */}
      <Modal
        visible={successVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseSuccess}
      >
        <View style={styles.successModalWrapper}>
          <TouchableWithoutFeedback onPress={handleCloseSuccess}>
            <View style={styles.successBackdrop}>
              <BlurView
                intensity={65}
                tint="dark"
                experimentalBlurMethod="dimezisBlurView"
                style={StyleSheet.absoluteFill}
              />
            </View>
          </TouchableWithoutFeedback>

          <View style={styles.successCard}>
            {/* Animated Spring Green Checkmark */}
            <Animated.View
              style={[
                styles.successBadgeOuter,
                {
                  transform: [
                    {
                      scale: checkPopAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.3, 1],
                      }),
                    },
                  ],
                  opacity: checkPopAnim,
                },
              ]}
            >
              <View style={styles.successBadgeInner}>
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <Polygon points="20 6 9 17 4 12" stroke="#FFFFFF" strokeWidth={3} />
                </Svg>
              </View>
            </Animated.View>

            {/* Animated Staggered Title */}
            <Animated.Text
              style={[
                styles.successTitle,
                {
                  opacity: titleSlideAnim,
                  transform: [
                    {
                      translateY: titleSlideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [14, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              Withdrawal Initiated!
            </Animated.Text>

            {/* Animated Description */}
            <Animated.Text
              style={[
                styles.successDesc,
                {
                  opacity: descSlideAnim,
                  transform: [
                    {
                      translateY: descSlideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [14, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              {confirmedMode === 'cashback'
                ? `Your ₹${confirmedAmount} of Cashback has been\nwithdrawn to your Main Account`
                : `Your ${confirmedAmount} CI Points have been\nwithdrawn to your Main Account`}
            </Animated.Text>

            {/* Awesome Done CTA Button */}
            <Animated.View
              style={[
                styles.awesomeBtnContainer,
                {
                  opacity: buttonPopAnim,
                  transform: [
                    {
                      scale: buttonPopAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.85, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <TouchableOpacity
                style={styles.awesomeBtn}
                onPress={handleCloseSuccess}
                activeOpacity={0.85}
              >
                <Text style={styles.awesomeBtnText}>Awesome</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── STYLESHEET (PIXEL-PERFECT AS PER SCREENS.HTML) ───

const styles = StyleSheet.create({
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
  /* Enlarged Wrong / Close (✕) Button */
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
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
    paddingVertical: 14,
    zIndex: 10,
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

  /* Date Update Note */
  dateUpdateWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 4,
    zIndex: 10,
  },
  dateUpdateText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.50)',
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
  },
  historyInfo: {
    flex: 1,
    minWidth: 0,
  },
  historyTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  historySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.50)',
    marginTop: 4,
  },
  historyAmount: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'right',
  },
  historyAmountWhite: {
    color: 'rgba(255, 255, 255, 0.95)',
  },
  historyAmountGold: {
    color: '#FCD34D',
  },

  /* ── Bottom Sheet Modal ── */
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0F091A',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 22,
    paddingTop: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -14 },
    shadowOpacity: 0.65,
    shadowRadius: 26,
    elevation: 20,
  },
  sheetHandleBar: {
    width: 44,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 22,
  },
  sheetIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 18.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sheetSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.52)',
    marginTop: 2,
  },
  sheetCancelText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: '#A78BFA',
  },
  sheetInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#07040C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 22,
    height: 66,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sheetCurrencyPrefix: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 10,
  },
  sheetTextInput: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sheetUnitSuffix: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 19,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.40)',
    marginLeft: 10,
  },
  presetChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  presetChip: {
    flex: 1,
    height: 46,
    borderRadius: 18,
    backgroundColor: '#160F24',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActiveWhite: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  presetChipActiveGold: {
    backgroundColor: 'rgba(245, 158, 11, 0.20)',
    borderColor: '#F59E0B',
  },
  presetChipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  presetChipTextActiveWhite: {
    fontFamily: 'Inter_700Bold',
    color: '#09090b',
  },
  presetChipTextActiveGold: {
    fontFamily: 'Inter_700Bold',
    color: '#FCD34D',
  },
  confirmWithdrawBtn: {
    width: '100%',
    height: 56,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmWithdrawBtnText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },

  /* ── Success Modal ── */
  successModalWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  successBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.40)',
  },
  successCard: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successBadgeOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(34, 197, 94, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successBadgeInner: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  successTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 10,
    textAlign: 'center',
  },
  successDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14.5,
    fontWeight: '400',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 26,
  },
  awesomeBtnContainer: {
    width: '100%',
  },
  awesomeBtn: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  awesomeBtnText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
  },
});
