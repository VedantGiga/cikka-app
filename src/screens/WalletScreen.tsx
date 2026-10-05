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

  // Caution Sheet Modal State (Shown when Rewards Wallet opens, as per Screens.html)
  const [cautionModalVisible, setCautionModalVisible] = useState(true);

  // Withdraw Sheet Modal State & Step
  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState<1 | 2>(1);
  const [withdrawAmount, setWithdrawAmount] = useState('2,300');
  const sheetTranslateY = useRef(new Animated.Value(600)).current;

  // Success Modal State & Staggered Animations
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
    setWithdrawStep(1);
    setWithdrawAmount(activeTab === 'cashback' ? '2,300' : '5,500');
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

        <View style={{ height: Math.max(insets.bottom + 40, 60) }} />
      </ScrollView>

      {/* ─── 1. IN-TRANSIT ORDER CAUTION MODAL (MATCHING SCREENS.HTML & REF 3) ─── */}
      <Modal
        visible={cautionModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCautionModalVisible(false)}
      >
        <View style={styles.cautionModalOverlay}>
          <TouchableWithoutFeedback onPress={() => setCautionModalVisible(false)}>
            <BlurView
              intensity={Platform.OS === 'ios' ? 45 : 30}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          </TouchableWithoutFeedback>

          <View style={styles.cautionSheet}>
            {/* Header */}
            <View style={styles.cautionHeaderRow}>
              <Text style={styles.cautionHeaderTitle}>In-Transit Order Caution</Text>
              <TouchableOpacity
                onPress={() => setCautionModalVisible(false)}
                style={styles.cautionCloseBtn}
                activeOpacity={0.7}
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Amber In-Transit Box */}
            <View style={styles.amberWarningCard}>
              <View style={styles.amberWarningTopRow}>
                <View style={styles.amberDotLabelRow}>
                  <View style={styles.amberDotPing} />
                  <Text style={styles.amberOrderCountText}>Active In-Transit Order (1 Item)</Text>
                </View>
                <View style={styles.orderIdBadge}>
                  <Text style={styles.orderIdBadgeText}>#CK-89421</Text>
                </View>
              </View>

              <Text style={styles.amberItemNameText}>
                <Text style={{ fontWeight: '800' }}>Sony WH-1000XM5 Headphones</Text> • Estimated Delivery 28 Sep
              </Text>

              {/* Inner White Caution Box */}
              <View style={styles.innerCautionBox}>
                <View style={styles.innerCautionTitleRow}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M10.29 3.86L1.82 18a2 2 0 0 1 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <Line x1="12" y1="9" x2="12" y2="13" />
                    <Line x1="12" y1="17" x2="12.01" y2="17" />
                  </Svg>
                  <Text style={styles.innerCautionTitleText}>REWARD SOVEREIGNTY &amp; EARLY WITHDRAWAL CAUTION</Text>
                </View>
                <Text style={styles.innerCautionBodyText}>
                  Withdrawing rewards early while your item is in transit or within the return window will <Text style={{ fontWeight: '800' }}>lock Return &amp; Cancellation rights</Text> for that item. <Text style={{ fontStyle: 'italic' }}>Item Exchange window remains active.</Text> Alternatively, wait for the return window to expire to withdraw freely.
                </Text>
              </View>
            </View>

            {/* Buttons */}
            <View style={styles.cautionBtnStack}>
              <TouchableOpacity
                style={styles.cautionPrimaryBtn}
                activeOpacity={0.88}
                onPress={() => setCautionModalVisible(false)}
              >
                <Text style={styles.cautionPrimaryBtnText}>Understood &amp; Continue</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cautionDismissBtn}
                activeOpacity={0.75}
                onPress={() => setCautionModalVisible(false)}
              >
                <Text style={styles.cautionDismissBtnText}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ─── 2. EXACT WITHDRAW MODAL (MATCHING SCREENS.HTML & REFS 4, 5) ─── */}
      <Modal
        visible={withdrawVisible}
        transparent
        animationType="fade"
        onRequestClose={closeWithdrawSheet}
      >
        <TouchableWithoutFeedback onPress={closeWithdrawSheet}>
          <View style={styles.modalBackdrop}>
            <BlurView
              intensity={Platform.OS === 'ios' ? 45 : 30}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          </View>
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.darkWithdrawSheet,
            {
              paddingBottom: Math.max(insets.bottom + 24, 32),
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          {/* Top Close Button */}
          <View style={styles.withdrawTopCloseRow}>
            <TouchableOpacity onPress={closeWithdrawSheet} style={styles.withdrawCloseCircularBtn} activeOpacity={0.7}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {withdrawStep === 1 ? (
            /* ── STEP 1: AMOUNT INPUT & PRESETS ── */
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              <Text style={styles.withdrawSheetTitle}>
                {activeTab === 'points' ? 'Withdraw CI Points' : 'Withdraw Cashback'}
              </Text>

              {/* Amount Input Box */}
              <View style={styles.exactInputContainer}>
                <Text style={styles.exactCurrencyPrefix}>
                  {activeTab === 'cashback' ? '₹' : 'CI'}
                </Text>
                <TextInput
                  style={styles.exactTextInput}
                  value={withdrawAmount}
                  onChangeText={setWithdrawAmount}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor="rgba(255, 255, 255, 0.3)"
                  selectionColor="#A78BFA"
                  autoFocus
                />
              </View>

              {/* Preset Chips */}
              <View style={styles.presetChipsRow}>
                {(activeTab === 'cashback'
                  ? [
                      { label: '500', val: '500' },
                      { label: '1,000', val: '1000' },
                      { label: '2,000', val: '2000' },
                      { label: 'Max', val: '2300' },
                    ]
                  : [
                      { label: '1,000', val: '1000' },
                      { label: '2,500', val: '2500' },
                      { label: '5,000', val: '5000' },
                      { label: 'Max', val: '5500' },
                    ]
                ).map((item) => {
                  const isSelected = withdrawAmount.replace(/\D/g, '') === item.val;
                  return (
                    <TouchableOpacity
                      key={item.label}
                      style={[
                        styles.exactPresetChip,
                        isSelected && (activeTab === 'points' ? styles.exactPresetChipPoints : styles.exactPresetChipCash),
                      ]}
                      onPress={() => setWithdrawAmount(item.val)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.exactPresetChipText,
                          isSelected && styles.exactPresetChipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Transfer Note Banner */}
              <View style={styles.transferNoteBanner}>
                <View style={styles.transferNoteHeader}>
                  <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Circle cx="12" cy="12" r="10" />
                    <Line x1="12" y1="16" x2="12" y2="12" />
                    <Line x1="12" y1="8" x2="12.01" y2="8" />
                  </Svg>
                  <Text style={styles.transferNoteTitle}>Withdrawal Transfer Note</Text>
                </View>
                <Text style={styles.transferNoteBody}>
                  Transfers directly to your Cikka Account. Early withdrawal locks return/cancellation for in-transit items.
                </Text>
              </View>

              {/* Primary Withdraw Button */}
              <TouchableOpacity
                style={styles.exactWithdrawPrimaryBtn}
                onPress={() => {
                  const finalAmount = withdrawAmount.trim() || (activeTab === 'cashback' ? '2,300' : '5,500');
                  setConfirmedAmount(finalAmount);
                  setConfirmedMode(activeTab);
                  setWithdrawStep(2);
                }}
                activeOpacity={0.88}
              >
                <Text style={styles.exactWithdrawPrimaryBtnText}>Withdraw</Text>
              </TouchableOpacity>
            </KeyboardAvoidingView>
          ) : (
            /* ── STEP 2: WITHDRAWAL SUCCESSFUL ── */
            <View style={styles.successStepContainer}>
              <View style={styles.successStepBadge}>
                <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <Polyline points="22 4 12 14.01 9 11.01" />
                </Svg>
              </View>

              <Text style={styles.successStepTitle}>Withdrawal Successful!</Text>
              <Text style={styles.successStepDesc}>
                {confirmedMode === 'cashback' ? `₹${confirmedAmount}` : `${confirmedAmount} pts`} successfully withdrawn into your Cikka Account!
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

  /* ── 1. In-Transit Caution Modal Styles ── */
  cautionModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  cautionSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 22,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 20,
  },
  cautionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cautionHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  cautionCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amberWarningCard: {
    backgroundColor: '#fef3c7',
    borderWidth: 1.2,
    borderColor: '#fde68a',
    borderRadius: 22,
    padding: 16,
    marginBottom: 18,
  },
  amberWarningTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  amberDotLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amberDotPing: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#d97706',
  },
  amberOrderCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400e',
  },
  orderIdBadge: {
    backgroundColor: '#fde68a',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  orderIdBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#78350f',
  },
  amberItemNameText: {
    fontSize: 13.5,
    color: '#92400e',
    marginBottom: 12,
  },
  innerCautionBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fcd34d',
    borderRadius: 14,
    padding: 12,
  },
  innerCautionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  innerCautionTitleText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#b45309',
    letterSpacing: 0.2,
  },
  innerCautionBodyText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#475569',
    fontWeight: '500',
  },
  cautionBtnStack: {
    gap: 10,
  },
  cautionPrimaryBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cautionPrimaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  cautionDismissBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cautionDismissBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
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
    marginBottom: 16,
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
  exactPresetChipCash: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderColor: '#10b981',
  },
  exactPresetChipPoints: {
    backgroundColor: 'rgba(168, 85, 247, 0.25)',
    borderColor: '#a855f7',
  },
  exactPresetChipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.75)',
  },
  exactPresetChipTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  transferNoteBanner: {
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.25)',
    borderRadius: 16,
    padding: 14,
    marginVertical: 18,
  },
  transferNoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  transferNoteTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#f59e0b',
  },
  transferNoteBody: {
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  exactWithdrawPrimaryBtn: {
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
    paddingVertical: 16,
  },
  successStepBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successStepTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  successStepDesc: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 12,
  },
});
