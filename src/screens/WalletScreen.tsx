import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Modal, Animated, TextInput,
  TouchableWithoutFeedback, KeyboardAvoidingView, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface WalletScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type Tab = 'cashback' | 'points';

let lastSelectedWalletTab: Tab = 'points';

export default function WalletScreen({ onNavigate, onBack, data }: WalletScreenProps) {
  const [tab, setTabState] = useState<Tab>(data?.initialTab || lastSelectedWalletTab);

  useEffect(() => {
    if (data?.initialTab) {
      setTabState(data.initialTab as Tab);
      lastSelectedWalletTab = data.initialTab as Tab;
      return;
    }
    AsyncStorage.getItem('@cikka_last_wallet_tab')
      .then((saved) => {
        if (saved === 'cashback' || saved === 'points') {
          lastSelectedWalletTab = saved as Tab;
          setTabState(saved as Tab);
        }
      })
      .catch(() => {});
  }, [data?.initialTab]);

  const setTab = (newTab: Tab) => {
    lastSelectedWalletTab = newTab;
    setTabState(newTab);
    AsyncStorage.setItem('@cikka_last_wallet_tab', newTab).catch(() => {});
  };

  // Withdraw bottom sheet state
  const [withdrawMode, setWithdrawMode] = useState<'cashback' | 'points'>('points');
  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('0');
  const sheetAnim = useRef(new Animated.Value(500)).current;

  // Success Modal state & staggered entrance animations
  const [successVisible, setSuccessVisible] = useState(false);
  const [confirmedAmount, setConfirmedAmount] = useState('1,000');
  const [confirmedMode, setConfirmedMode] = useState<'cashback' | 'points'>('cashback');

  const checkPopAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(0)).current;
  const descSlideAnim = useRef(new Animated.Value(0)).current;
  const buttonPopAnim = useRef(new Animated.Value(0)).current;

  const triggerSuccessSequence = () => {
    checkPopAnim.setValue(0);
    titleSlideAnim.setValue(0);
    descSlideAnim.setValue(0);
    buttonPopAnim.setValue(0);

    Animated.stagger(100, [
      Animated.spring(checkPopAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 6 }),
      Animated.timing(titleSlideAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(descSlideAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.spring(buttonPopAnim, { toValue: 1, useNativeDriver: true, tension: 85, friction: 8 }),
    ]).start();
  };

  const openWithdraw = (mode: 'cashback' | 'points' = 'cashback') => {
    setWithdrawMode(mode);
    setWithdrawAmount('0');
    setWithdrawVisible(true);
    Animated.spring(sheetAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
  };

  const closeWithdraw = () => {
    Animated.timing(sheetAnim, { toValue: 500, duration: 250, useNativeDriver: true }).start(() => {
      setWithdrawVisible(false);
    });
  };

  const handlePresetSelect = (val: string) => {
    setWithdrawAmount(val);
  };

  const handleConfirmWithdraw = () => {
    const amt = withdrawAmount && withdrawAmount !== '0' ? withdrawAmount : '1,000';
    setConfirmedAmount(amt);
    setConfirmedMode(withdrawMode);

    closeWithdraw();
    setTimeout(() => {
      setSuccessVisible(true);
      triggerSuccessSequence();
    }, 220);
  };

  const closeSuccess = () => {
    setSuccessVisible(false);
  };

  return (
    <View style={styles.container}>
      {/* ── Ambient Background Glow Gradient (Pitch Dark Bottom) ── */}
      <LinearGradient
        colors={['#1F103A', '#120922', '#07040C', '#000000']}
        locations={[0, 0.2, 0.48, 0.95]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rewards Wallet</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* ── Tab Toggle Bar (Dynamic Color Theme) ── */}
        <View style={styles.tabBar}>
          {/* Cashback Tab */}
          <TouchableOpacity
            style={[styles.tabBtn]}
            onPress={() => setTab('cashback')}
            activeOpacity={0.85}
          >
            {tab === 'cashback' ? (
              <LinearGradient
                colors={['#8B5CF6', '#6D28D9']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.tabBtnActiveGradient}
              >
                <Text style={styles.tabBtnTextActive}>Cashback</Text>
              </LinearGradient>
            ) : (
              <Text style={styles.tabBtnText}>Cashback</Text>
            )}
          </TouchableOpacity>

          {/* CI Points Tab */}
          <TouchableOpacity
            style={[styles.tabBtn]}
            onPress={() => setTab('points')}
            activeOpacity={0.85}
          >
            {tab === 'points' ? (
              <LinearGradient
                colors={['#F59E0B', '#B45309']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={[styles.tabBtnActiveGradient, styles.goldGlowShadow]}
              >
                <Text style={styles.tabBtnTextActive}>CI Points</Text>
              </LinearGradient>
            ) : (
              <Text style={styles.tabBtnText}>CI Points</Text>
            )}
          </TouchableOpacity>
        </View>

        {tab === 'cashback' ? (
          <>
            {/* ── Cashback Balance Card (Smooth Full Gradient - Matching CI Points) ── */}
            <LinearGradient
              colors={['#1B1230', '#130C24', '#0E081A']}
              locations={[0, 0.5, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={styles.cardContainerExact}
            >
              {/* Full Card Ambient Top-Right Purple Glow Overlay */}
              <LinearGradient
                colors={['rgba(139, 92, 246, 0.35)', 'rgba(109, 40, 217, 0.18)', 'rgba(76, 29, 149, 0.05)', 'transparent']}
                locations={[0, 0.3, 0.65, 1]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0.2, y: 0.9 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />

              <View style={styles.balanceLabelRow}>
                <View style={styles.purpleStarIconWrap}>
                  <CikkaIcon name="Wallet" color="#A78BFA" size={14} />
                </View>
                <Text style={styles.balanceLabelPurple}>CASHBACK BALANCE</Text>
              </View>

              <Text style={styles.balanceAmountText}>₹12,450</Text>
            </LinearGradient>

            {/* ── Withdraw to Bank Button (Smooth Purple Gradient Match) ── */}
            <TouchableOpacity onPress={() => openWithdraw('cashback')} activeOpacity={0.85} style={styles.redeemTouchWrap}>
              <LinearGradient
                colors={['rgba(139, 92, 246, 0.35)', 'rgba(76, 29, 149, 0.25)', 'rgba(20, 12, 32, 0.40)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.withdrawBtnPurpleGradient}
              >
                <Text style={styles.withdrawBtnTextPurple}>Withdraw to Bank</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* ── Recent Operations ── */}
            <Text style={styles.sectionLabel}>RECENT OPERATIONS</Text>
            <View style={styles.txList}>
              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                  <CikkaIcon name="TrendingUp" color="#22C55E" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Cashback Earned</Text>
                  <Text style={styles.txSub}>Electricity Bill Payment</Text>
                </View>
                <Text style={[styles.txAmount, { color: '#22C55E' }]}>+₹25</Text>
              </View>

              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: 'rgba(124,58,237,0.15)' }]}>
                  <CikkaIcon name="ArrowUpRight" color="#A78BFA" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Withdrawal</Text>
                  <Text style={styles.txSub}>To HDFC Bank **** 4291</Text>
                </View>
                <Text style={styles.txAmount}>-₹1,200</Text>
              </View>
            </View>

            {/* ── Offers For You ── */}
            <Text style={styles.sectionLabel}>OFFERS FOR YOU</Text>
            <View style={styles.offersGrid}>
              <View style={styles.offerCard}>
                <View style={[styles.offerBar, { backgroundColor: '#F97316' }]} />
                <View style={styles.offerIconArea}>
                  <CikkaIcon name="Gift" color="#F97316" size={32} />
                </View>
                <View style={styles.offerInfo}>
                  <Text style={styles.offerTitle}>Amazon Gift Card</Text>
                  <Text style={styles.offerSub}>₹500 cashback</Text>
                </View>
              </View>

              <View style={styles.offerCard}>
                <View style={[styles.offerBar, { backgroundColor: '#22C55E' }]} />
                <View style={styles.offerIconArea}>
                  <CikkaIcon name="Trophy" color="#22C55E" size={32} />
                </View>
                <View style={styles.offerInfo}>
                  <Text style={styles.offerTitle}>Starbucks Card</Text>
                  <Text style={styles.offerSub}>₹200 cashback</Text>
                </View>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* ── CI Points Balance Card (Smooth Full Gradient - Exact 1:1 Match) ── */}
            <LinearGradient
              colors={['#1B1230', '#130C24', '#0E081A']}
              locations={[0, 0.5, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={styles.cardContainerExact}
            >
              {/* Full Card Ambient Top-Right Gold Glow Overlay */}
              <LinearGradient
                colors={['rgba(234, 138, 30, 0.35)', 'rgba(217, 119, 6, 0.18)', 'rgba(180, 83, 9, 0.05)', 'transparent']}
                locations={[0, 0.3, 0.65, 1]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0.2, y: 0.9 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />

              <View style={styles.balanceLabelRow}>
                <View style={styles.goldStarIconWrap}>
                  <CikkaIcon name="Star" color="#000" size={12} />
                </View>
                <Text style={styles.balanceLabelGold}>CI POINTS BALANCE</Text>
              </View>

              <View style={styles.amountRow}>
                <Text style={styles.balanceAmountText}>100,000</Text>
                <Text style={styles.balancePtsText}>pts</Text>
              </View>
            </LinearGradient>

            {/* ── Redeem Button (Opens Withdraw CI Points Bottom Sheet) ── */}
            <TouchableOpacity onPress={() => openWithdraw('points')} activeOpacity={0.85} style={styles.redeemTouchWrap}>
              <LinearGradient
                colors={['rgba(180, 110, 10, 0.35)', 'rgba(80, 45, 15, 0.25)', 'rgba(25, 15, 38, 0.40)']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.redeemBtnGoldGradient}
              >
                <Text style={styles.redeemBtnTextGold}>Redeem in Reward Store</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* ── Recent Operations (1:1 Match to media__1787624748110.png) ── */}
            <Text style={styles.sectionLabelGold}>RECENT OPERATIONS</Text>
            <View style={styles.txList}>
              {/* Item 1 */}
              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: '#281E0C' }]}>
                  <CikkaIcon name="Star" color="#F59E0B" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Points Earned</Text>
                  <Text style={styles.txSub}>Zomato Order (HDFC)</Text>
                </View>
                <Text style={[styles.txAmount, { color: '#F59E0B' }]}>+120 pts</Text>
              </View>

              {/* Item 2 */}
              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: '#1A1624' }]}>
                  <CikkaIcon name="ShoppingBag" color="#888" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Redeemed</Text>
                  <Text style={styles.txSub}>Sony Headphones (Reward Store)</Text>
                </View>
                <Text style={styles.txAmountPts}>-4,500 pts</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* ── DYNAMIC WITHDRAW BOTTOM SHEET (Cashback vs CI Points 1:1 Match) ── */}
      <Modal visible={withdrawVisible} transparent animationType="fade" onRequestClose={closeWithdraw}>
        <TouchableWithoutFeedback onPress={closeWithdraw}>
          <View style={StyleSheet.absoluteFill}>
            <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
            <View style={styles.modalOverlay} />
          </View>
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
          {/* Continuous Ultra-Smooth Spotlight Overlay */}
          <LinearGradient
            colors={
              withdrawMode === 'points'
                ? ['rgba(234, 138, 30, 0.40)', 'rgba(217, 119, 6, 0.22)', 'rgba(180, 83, 9, 0.08)', 'rgba(15, 9, 26, 0.01)', 'transparent']
                : ['rgba(139, 92, 246, 0.40)', 'rgba(91, 33, 182, 0.22)', 'rgba(30, 10, 60, 0.08)', 'rgba(15, 9, 26, 0.01)', 'transparent']
            }
            locations={[0, 0.25, 0.55, 0.85, 1]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0.1, y: 0.9 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {/* Handle bar */}
            <View style={styles.sheetHandle} />

            {/* Header row */}
            <View style={styles.sheetHeaderRow}>
              <View style={[styles.sheetIconWrap, withdrawMode === 'points' && { backgroundColor: '#261D0C' }]}>
                <CikkaIcon name="Wallet" color={withdrawMode === 'points' ? '#F59E0B' : '#A78BFA'} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  {withdrawMode === 'points' ? 'Withdraw CI Points' : 'Withdraw Cashback'}
                </Text>
                <Text style={styles.sheetSub}>
                  {withdrawMode === 'points' ? 'Available: 31,906 pts' : 'Available: ₹12,728'}
                </Text>
              </View>
              <TouchableOpacity onPress={closeWithdraw} activeOpacity={0.7}>
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>

            {/* Input card */}
            <View style={styles.sheetInputBox}>
              {withdrawMode === 'cashback' && <Text style={styles.sheetCurrencySymbol}>₹</Text>}
              <TextInput
                style={styles.sheetInputText}
                value={withdrawAmount}
                onChangeText={setWithdrawAmount}
                keyboardType="number-pad"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            {/* Presets row */}
            <View style={styles.presetsRow}>
              {['500', '1000', '2000', '5000'].map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.presetChip,
                    withdrawMode === 'points' && styles.presetChipGold,
                    withdrawAmount === p && (withdrawMode === 'points' ? styles.presetChipActiveGold : styles.presetChipActive)
                  ]}
                  onPress={() => handlePresetSelect(p)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.presetChipText, withdrawAmount === p && styles.presetChipTextActive]}>
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Confirm button */}
            {withdrawMode === 'points' ? (
              <TouchableOpacity onPress={handleConfirmWithdraw} activeOpacity={0.85} style={{ width: '100%', borderRadius: 20, overflow: 'hidden' }}>
                <LinearGradient
                  colors={['#EAB308', '#D97706']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.confirmBtnGold}
                >
                  <Text style={styles.confirmBtnTextGold}>Confirm Withdraw</Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmWithdraw} activeOpacity={0.85}>
                <Text style={styles.confirmBtnText}>Confirm Withdraw</Text>
              </TouchableOpacity>
            )}
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>

      {/* ── TRANSACTION SUCCESS STATE TRANSITION MODAL (1:1 Match to media__1787626689693.png) ── */}
      <Modal visible={successVisible} transparent animationType="fade" onRequestClose={closeSuccess}>
        <View style={styles.successModalContainer}>
          {/* Dimmed & Blurred Background Overlay */}
          <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
          <View style={styles.successBackdropDim} />

          <View style={styles.successCardContent}>
            {/* 1. Green Checkmark Spring Scale-Pop Icon */}
            <Animated.View
              style={[
                styles.successCheckBadgeOuter,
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
              <View style={styles.successCheckBadgeInner}>
                <CikkaIcon name="Check" color="#FFFFFF" size={20} />
              </View>
            </Animated.View>

            {/* 2. Success! Title Staggered Slide-Up */}
            <Animated.Text
              style={[
                styles.successTitleText,
                {
                  opacity: titleSlideAnim,
                  transform: [
                    {
                      translateY: titleSlideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [18, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              Success!
            </Animated.Text>

            {/* 3. Description Staggered Slide-Up */}
            <Animated.Text
              style={[
                styles.successDescText,
                {
                  opacity: descSlideAnim,
                  transform: [
                    {
                      translateY: descSlideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [18, 0],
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

            {/* 4. Awesome! Button Staggered Pop */}
            <Animated.View
              style={[
                styles.awesomeBtnWrap,
                {
                  opacity: buttonPopAnim,
                  transform: [
                    {
                      translateY: buttonPopAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [22, 0],
                      }),
                    },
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
              <TouchableOpacity style={styles.awesomeBtn} onPress={closeSuccess} activeOpacity={0.85}>
                <Text style={styles.awesomeBtnText}>Awesome!</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07050E' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 40 },

  /* Header */
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },

  /* Tab Bar */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0E091B',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20, padding: 4, gap: 4, marginBottom: 22,
  },
  tabBtn: {
    flex: 1, height: 44, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  tabBtnActiveGradient: {
    width: '100%', height: '100%', borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  goldGlowShadow: {
    shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 10, elevation: 6,
  },
  tabBtnText: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.45)' },
  tabBtnTextActive: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  /* Balance Card */
  balanceCard: {
    borderRadius: 24, padding: 24, marginBottom: 18, overflow: 'hidden', position: 'relative',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  cardContainerExact: {
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 26, padding: 24, paddingBottom: 28,
    marginBottom: 20, overflow: 'hidden', position: 'relative',
  },
  cardSpotlightWrap: {
    position: 'absolute', top: -35, right: -35,
    width: 250, height: 180, borderRadius: 125, overflow: 'hidden',
  },
  amountRow: {
    flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4,
  },
  balanceAmountText: {
    fontSize: 42, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5,
  },
  balancePtsText: {
    fontSize: 22, fontWeight: '600', color: 'rgba(255, 255, 255, 0.4)',
  },
  cardInternalSpotlight: {
    position: 'absolute', top: 0, right: 0,
    width: 220, height: 140, borderTopRightRadius: 24,
  },
  balanceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  goldStarIconWrap: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#EAB308', alignItems: 'center', justifyContent: 'center',
  },
  purpleStarIconWrap: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: 'rgba(124,58,237,0.25)', alignItems: 'center', justifyContent: 'center',
  },
  balanceLabelGold: {
    fontSize: 12, color: '#EAB308', fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 0.8,
  },
  balanceLabelPurple: {
    fontSize: 12, color: '#A78BFA', fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 0.8,
  },
  balanceAmount: {
    fontSize: 38, fontWeight: '900', color: '#fff', letterSpacing: -0.5,
  },
  balancePts: { fontSize: 20, color: 'rgba(255,255,255,0.45)', fontWeight: '600' },

  /* Buttons */
  withdrawBtnPurpleGradient: {
    width: '100%', height: 56, borderRadius: 16,
    borderWidth: 1.5, borderColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  withdrawBtnTextPurple: { color: '#C4B5FD', fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },

  redeemTouchWrap: {
    width: '100%', marginBottom: 28, borderRadius: 16, overflow: 'hidden',
  },
  redeemBtnGoldGradient: {
    width: '100%', height: 56, borderRadius: 16,
    borderWidth: 1.5, borderColor: '#D97706',
    alignItems: 'center', justifyContent: 'center',
  },
  redeemBtnTextGold: { color: '#FBBF24', fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },

  /* Section Label */
  sectionLabel: {
    fontSize: 11, color: 'rgba(255,255,255,0.35)',
    fontWeight: '800', letterSpacing: 1,
    textTransform: 'uppercase', marginBottom: 14,
  },
  sectionLabelGold: {
    fontSize: 11, color: 'rgba(255,255,255,0.4)',
    fontWeight: '800', letterSpacing: 1,
    textTransform: 'uppercase', marginBottom: 14,
  },

  /* Transactions */
  txList: { gap: 12, marginBottom: 28 },
  txRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#110D1E',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    padding: 16, borderRadius: 20,
  },
  txIcon: {
    width: 44, height: 44, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 3 },
  txSub: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  txAmount: { fontSize: 15, fontWeight: '700', color: '#fff' },
  txAmountPts: { fontSize: 15, fontWeight: '700', color: '#fff', textAlign: 'right', lineHeight: 20 },

  /* Offers Grid */
  offersGrid: { flexDirection: 'row', gap: 12 },
  offerCard: {
    flex: 1, backgroundColor: '#13111A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18, overflow: 'hidden',
  },
  offerBar: { height: 2, width: '100%' },
  offerIconArea: {
    height: 70, alignItems: 'center', justifyContent: 'center',
  },
  offerInfo: { padding: 12, backgroundColor: 'rgba(0,0,0,0.2)' },
  offerTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 2 },
  offerSub: { fontSize: 11, color: '#A78BFA', fontWeight: '500' },

  /* Modal & Bottom Sheet (1:1 Match to media__1787625616335.png) */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#0F091A',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingBottom: 38, paddingTop: 12,
    overflow: 'hidden',
  },
  sheetHandle: {
    width: 44, height: 4.5, borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center', marginBottom: 22,
  },
  sheetHeaderRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 22,
  },
  sheetIconWrap: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: '#211738',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetTitle: { fontSize: 18.5, fontWeight: '800', color: '#fff', marginBottom: 2 },
  sheetSub: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  sheetCancelText: { fontSize: 14, fontWeight: '600', color: '#A78BFA' },

  sheetInputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#07040C',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)',
    borderRadius: 20, height: 64, paddingHorizontal: 20, marginBottom: 18,
  },
  sheetCurrencySymbol: { fontSize: 24, fontWeight: '700', color: '#fff', marginRight: 12 },
  sheetInputText: { flex: 1, fontSize: 28, fontWeight: '700', color: '#fff' },

  presetsRow: { flexDirection: 'row', gap: 10, marginBottom: 26 },
  presetChip: {
    flex: 1, height: 48, borderRadius: 18,
    backgroundColor: '#130B22',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: 'rgba(124,58,237,0.22)',
    borderColor: '#7C3AED',
  },
  presetChipGold: {
    backgroundColor: '#140E05',
    borderColor: 'rgba(234, 179, 8, 0.30)',
  },
  presetChipActiveGold: {
    backgroundColor: 'rgba(234, 179, 8, 0.22)',
    borderColor: '#EAB308',
  },
  presetChipText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  presetChipTextActive: { color: '#fff' },

  confirmBtn: {
    height: 56, borderRadius: 20,
    backgroundColor: '#6046EC',
    alignItems: 'center', justifyContent: 'center',
  },
  confirmBtnText: { fontSize: 16.5, fontWeight: '800', color: '#fff' },
  confirmBtnGold: {
    height: 56, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
  },
  confirmBtnTextGold: { fontSize: 16.5, fontWeight: '800', color: '#FFFFFF' },

  /* Transaction Success Modal (1:1 Match to media__1787626689693.png) */
  successModalContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32,
  },
  successBackdropDim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  successCardContent: {
    alignItems: 'center', justifyContent: 'center', maxWidth: 320, width: '100%',
  },
  successCheckBadgeOuter: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderWidth: 1, borderColor: 'rgba(34, 197, 94, 0.3)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },
  successCheckBadgeInner: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#22C55E',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#22C55E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  successTitleText: {
    fontSize: 34, fontWeight: '900', color: '#FFFFFF',
    letterSpacing: -0.5, marginBottom: 12, textAlign: 'center',
  },
  successDescText: {
    fontSize: 15, fontWeight: '500', color: 'rgba(255, 255, 255, 0.65)',
    textAlign: 'center', lineHeight: 22, marginBottom: 32,
  },
  awesomeBtnWrap: {
    width: '100%', alignItems: 'center',
  },
  awesomeBtn: {
    backgroundColor: '#FFFFFF',
    height: 54, borderRadius: 27, paddingHorizontal: 48,
    alignItems: 'center', justifyContent: 'center',
    minWidth: 200,
  },
  awesomeBtnText: {
    fontSize: 16, fontWeight: '800', color: '#000000', letterSpacing: -0.2,
  },
});
