import { CikkaIcon } from '@/components/CikkaComponents';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { getCashbackForPrice, getCIPointsForPrice } from '@/data/mallCatalog';
import { clearCart as clearCartHelper } from '@/utils/cartHelper';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '../api/client';

import RewardOrderPlacedScreen from './RewardOrderPlacedScreen';

export interface MallOrderPlacedScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallOrderPlacedScreen({ onNavigate, onBack, data }: MallOrderPlacedScreenProps) {
  const insets = useSafeAreaInsets();
  // If this is a Reward Store redemption, show the dedicated RewardOrderPlacedScreen matching Image 4
  if (data?.redemptionId || data?.isReward) {
    return <RewardOrderPlacedScreen onNavigate={onNavigate} onBack={onBack} data={data} />;
  }

  const initialStep = (data?.step as 'connecting' | 'otp' | 'order-placed' | 'rewards') || 'connecting';
  const [currentStep, setCurrentStep] = useState<'connecting' | 'otp' | 'order-placed' | 'rewards'>(initialStep);

  const { clearCart: clearCartContext } = useCart();

  useEffect(() => {
    // When landing on order-placed, ensure cart state and storage are completely emptied
    clearCartHelper().catch(() => { });
    try { clearCartContext(); } catch (e) { }
  }, []);

  // Spinning animation for Connecting to Bank
  const spinAnim = useRef(new Animated.Value(0)).current;

  // OTP State
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpInputs = useRef<Array<TextInput | null>>([]);

  // Continuous Ripple Wave Animations for Order Placed screen
  const waveAnim1 = useRef(new Animated.Value(0)).current;
  const waveAnim2 = useRef(new Animated.Value(0)).current;
  const waveAnim3 = useRef(new Animated.Value(0)).current;

  // Floating dots continuous animation for Step 4
  const dotFloatAnim = useRef(new Animated.Value(0)).current;

  // Staggered Reveal Entrance Animation Refs for Step 4
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(24)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(36)).current;
  const cardScale = useRef(new Animated.Value(0.92)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const offersY = useRef(new Animated.Value(30)).current;
  const offersOpacity = useRef(new Animated.Value(0)).current;
  const btnY = useRef(new Animated.Value(24)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;

  // Dynamic registered phone number from backend/props or AuthContext
  const { user } = useAuth();
  const userPhone = data?.phone || data?.userPhone || user?.phone || '';
  const last4Phone = userPhone.length >= 4 ? userPhone.slice(-4) : (user?.phone ? user.phone.slice(-4) : '9812');
  const paymentMethodName = data?.paymentMethod || 'HDFC Regalia Credit card';
  const orderAmount = Number(data?.finalTotal || data?.amount || data?.totalAmount || 0);
  const rawCashback = data?.cashbackEarned ?? data?.cashback;
  const rawCiPoints = data?.ciPointsEarned ?? data?.ciPoints;
  const earnedCashback =
    rawCashback !== undefined && rawCashback !== null
      ? `₹${rawCashback}`
      : `₹${getCashbackForPrice(orderAmount, 1)}`;
  const isSpecial = Boolean(data?.isSpecial === true || data?.isSpecial === 'true');
  const earnedCiPoints =
    rawCiPoints !== undefined && rawCiPoints !== null
      ? String(rawCiPoints)
      : getCIPointsForPrice(orderAmount, 1, isSpecial).replace(/,/g, '');

  // Shipway Experience Live Tracking State
  const passedCarrier = data?.selectedCarrier?.courier_name || data?.carrier || 'Standard Express Delivery';
  const displayOrderId = data?.orderId || '1004';
  const [shipmentDetails, setShipmentDetails] = useState<any>({
    carrier: passedCarrier,
    current_status: 'In Transit',
    current_status_code: 'INT',
    awbno: `DL${Date.now().toString().slice(-8)}`,
    time: '09:45 AM',
  });

  useEffect(() => {
    if (currentStep === 'order-placed' && displayOrderId) {
      apiRequest(`/shipway/tracking/${displayOrderId}`)
        .then((res) => {
          if (res && res.response) {
            setShipmentDetails({
              ...res.response,
              carrier: passedCarrier || res.response.carrier || 'Standard Express Delivery',
            });
          }
        })
        .catch((err) => console.log('[Shipway Tracking Fetch Notice]', err.message));
    }
  }, [currentStep, displayOrderId, passedCarrier]);

  // Auto transition from Connecting to Bank to OTP screen after 1.8s

  useEffect(() => {
    if (currentStep === 'connecting') {
      const spinLoop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        })
      );
      spinLoop.start();

      const timer = setTimeout(() => {
        spinLoop.stop();
        setCurrentStep('otp');
      }, 1800);

      return () => {
        clearTimeout(timer);
        spinLoop.stop();
      };
    }
  }, [currentStep]);

  // Ripple Wave Animation effect for Order Placed
  useEffect(() => {
    if (currentStep === 'order-placed') {
      const createWaveLoop = (anim: Animated.Value, delay: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(anim, {
              toValue: 1,
              duration: 2200,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
          ])
        );
      };

      const animation = Animated.parallel([
        createWaveLoop(waveAnim1, 0),
        createWaveLoop(waveAnim2, 700),
        createWaveLoop(waveAnim3, 1400),
      ]);
      animation.start();
      return () => animation.stop();
    }
  }, [currentStep]);

  // Floating dots & reveal animation for rewards step
  useEffect(() => {
    if (currentStep === 'rewards') {
      bgOpacity.setValue(0);
      checkScale.setValue(0);
      headerY.setValue(24);
      headerOpacity.setValue(0);
      cardY.setValue(36);
      cardScale.setValue(0.92);
      cardOpacity.setValue(0);
      offersY.setValue(30);
      offersOpacity.setValue(0);
      btnY.setValue(24);
      btnOpacity.setValue(0);

      Animated.sequence([
        Animated.timing(bgOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.parallel([
          Animated.spring(checkScale, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
          Animated.stagger(100, [
            Animated.parallel([
              Animated.timing(headerOpacity, { toValue: 1, duration: 320, useNativeDriver: true }),
              Animated.timing(headerY, { toValue: 0, duration: 320, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.timing(cardOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
              Animated.timing(cardY, { toValue: 0, duration: 380, useNativeDriver: true }),
              Animated.spring(cardScale, { toValue: 1, friction: 6, tension: 100, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.timing(offersOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
              Animated.timing(offersY, { toValue: 0, duration: 350, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.timing(btnOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
              Animated.timing(btnY, { toValue: 0, duration: 350, useNativeDriver: true }),
            ]),
          ]),
        ]),
      ]).start();
    }

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(dotFloatAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(dotFloatAnim, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [currentStep]);

  const dotY1 = dotFloatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const dotY2 = dotFloatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });
  const dotScale = dotFloatAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.3, 1] });

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    if (text && index < 5) {
      otpInputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = () => {
    setCurrentStep('order-placed');
  };

  const handleClaimRewards = () => {
    if (onNavigate) {
      onNavigate('rewards');
    } else if (onBack) {
      onBack();
    }
  };

  const handleExploreCikka = () => {
    onNavigate?.('coupon-success', {
      item: data?.item,
      mrpValue: data?.mrpValue || '1000',
    });
  };

  return (
    <View style={styles.container}>
      {/* ── STEP 1: CONNECTING TO BANK ── */}
      {currentStep === 'connecting' && (
        <View style={styles.containerCenter}>
          <View style={styles.spinnerContainer}>
            <Animated.View style={[styles.spinnerRing, { transform: [{ rotate: spinInterpolate }] }]} />
            <View style={styles.spinnerCenterBox}>
              <CikkaIcon name="Wallet" color="#A78BFA" size={20} />
            </View>
          </View>

          <Text style={styles.connectingTitle}>Connecting to Bank</Text>
          <Text style={styles.connectingSub}>Please do not close this window or press</Text>
          <Text style={styles.connectingSub}>back button...</Text>
        </View>
      )}

      {/* ── STEP 2: VERIFICATION (OTP) ── */}
      {currentStep === 'otp' && (
        <View style={{ flex: 1 }}>
          <View style={styles.otpHeader}>
            <Text style={styles.otpHeaderTitle}>Verification</Text>
          </View>

          <View style={styles.otpCardWrap}>
            <View style={styles.otpCard}>
              <View style={styles.shieldIconBox}>
                <CikkaIcon name="Shield" color="#A78BFA" size={24} />
              </View>

              <Text style={styles.otpCardTitle}>Enter OTP</Text>
              <Text style={styles.otpCardSub}>
                We've sent a 6-digit code to your registered
              </Text>
              <Text style={styles.otpCardSub}>
                mobile number ending in <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>•••• {last4Phone}</Text>.
              </Text>

              <View style={styles.otpInputRow}>
                {otp.map((digit, idx) => (
                  <TextInput
                    key={idx}
                    ref={(ref) => { otpInputs.current[idx] = ref; }}
                    style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
                    value={digit}
                    onChangeText={(txt) => handleOtpChange(txt, idx)}
                    onKeyPress={(e) => handleKeyPress(e, idx)}
                    keyboardType="numeric"
                    maxLength={1}
                    selectTextOnFocus
                    caretHidden={true}
                    cursorColor="transparent"
                    underlineColorAndroid="transparent"
                  />
                ))}
              </View>

              <TouchableOpacity style={styles.verifyBtn} onPress={handleVerifyOtp} activeOpacity={0.85}>
                <Text style={styles.verifyBtnText}>Verify & Pay</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.resendRow}>
              <Text style={styles.resendText}>Didn't receive code? </Text>
              <TouchableOpacity activeOpacity={0.7}>
                <Text style={styles.resendLink}>Resend OTP</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* ── STEP 3: ORDER PLACED! ── */}
      {currentStep === 'order-placed' && (
        <View style={[styles.containerCenter, { paddingTop: insets.top > 0 ? insets.top + 16 : 40, paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 24) }]}>
          {/* CONTINUOUS RIPPLE WAVE ICON */}
          <View style={styles.packageIconWrap}>
            {/* Wave 3 */}
            <Animated.View style={[styles.waveCircle, {
              transform: [{ scale: waveAnim3.interpolate({ inputRange: [0, 1], outputRange: [1, 3.8] }) }],
              opacity: waveAnim3.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.35, 0.15, 0] })
            }]} />
            {/* Wave 2 */}
            <Animated.View style={[styles.waveCircle, {
              transform: [{ scale: waveAnim2.interpolate({ inputRange: [0, 1], outputRange: [1, 2.8] }) }],
              opacity: waveAnim2.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.45, 0.2, 0] })
            }]} />
            {/* Wave 1 */}
            <Animated.View style={[styles.waveCircle, {
              transform: [{ scale: waveAnim1.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
              opacity: waveAnim1.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.6, 0.3, 0] })
            }]} />

            {/* CENTER GREEN BADGE */}
            <View style={styles.packageGreenCircle}>
              <CikkaIcon name="Package" color="#fff" size={30} />
            </View>
          </View>

          <Text style={styles.orderPlacedTitle}>
            {data?.redemptionId ? 'Reward Redeemed!' : 'Order Placed!'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
            <Text style={styles.orderIdSub}>Order ID: #{displayOrderId}</Text>
            {data?.redemptionId ? (
              <View style={{ backgroundColor: 'rgba(139, 92, 246, 0.25)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(139, 92, 246, 0.4)' }}>
                <Text style={{ color: '#C4B5FD', fontSize: 11.5, fontWeight: '800' }}>{data.redemptionId}</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.etaTitle}>Arriving by Sun, 6 Sep</Text>

          {/* Shipway Experience Live Tracking Card */}
          <View style={styles.timelineCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ backgroundColor: 'rgba(124, 58, 237, 0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                  <Text style={{ color: '#A78BFA', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 }}>SHIPWAY EXPERIENCE</Text>
                </View>
                <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700' }}>{shipmentDetails?.carrier || passedCarrier || 'Standard Express Delivery'}</Text>
              </View>
              <Text style={{ color: '#34D399', fontSize: 12, fontWeight: '800' }}>{shipmentDetails?.current_status || 'In Transit'}</Text>
            </View>

            <View style={{ marginBottom: 12 }}>
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: '600' }}>AWB NUMBER</Text>
              <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700', letterSpacing: 0.5 }}>{shipmentDetails?.awbno || 'BD98274109'}</Text>
            </View>

            {/* Timeline Steps */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineIndicator}>
                <View style={styles.greenDot} />
                <View style={styles.timelineLine} />
              </View>
              <View style={styles.timelineMeta}>
                <Text style={styles.timelineTitleActive}>Order Confirmed & Prepared for Dispatch</Text>
                <Text style={styles.timelineSubActive}>Today, {shipmentDetails?.time || '11:26 pm'}</Text>
              </View>
            </View>

            <View style={styles.timelineRow}>
              <View style={styles.timelineIndicator}>
                <View style={shipmentDetails?.current_status_code === 'DEL' || shipmentDetails?.current_status_code === 'OOD' || shipmentDetails?.current_status_code === 'INT' ? styles.greenDot : styles.greyDot} />
                <View style={styles.timelineLine} />
              </View>
              <View style={styles.timelineMeta}>
                <Text style={shipmentDetails?.current_status_code === 'DEL' || shipmentDetails?.current_status_code === 'OOD' || shipmentDetails?.current_status_code === 'INT' ? styles.timelineTitleActive : styles.timelineTitleInactive}>In Transit</Text>
                <Text style={shipmentDetails?.current_status_code === 'DEL' || shipmentDetails?.current_status_code === 'OOD' || shipmentDetails?.current_status_code === 'INT' ? styles.timelineSubActive : styles.timelineSubInactive}>{shipmentDetails?.from || 'Hub Processing'}</Text>
              </View>
            </View>

            <View style={styles.timelineRow}>
              <View style={styles.timelineIndicator}>
                <View style={shipmentDetails?.current_status_code === 'DEL' ? styles.greenDot : styles.greyDot} />
              </View>
              <View style={styles.timelineMeta}>
                <Text style={shipmentDetails?.current_status_code === 'DEL' ? styles.timelineTitleActive : styles.timelineTitleInactive}>Delivered</Text>
                <Text style={shipmentDetails?.current_status_code === 'DEL' ? styles.timelineSubActive : styles.timelineSubInactive}>Expected by Sun, 6 Sep</Text>
              </View>
            </View>
          </View>


          {/* Awesome, thanks! Button */}
          <TouchableOpacity style={styles.claimRewardsBtn} onPress={handleClaimRewards} activeOpacity={0.85}>
            <Text style={styles.claimRewardsBtnText}>Awesome, thanks!</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── STEP 4: REWARDS EARNED / TRANSACTION SUCCESSFUL ── */}
      {currentStep === 'rewards' && (
        <Animated.View style={{ flex: 1, opacity: bgOpacity }}>
          {/* ── CINEMATIC CONTINUOUS AMBIENT GLOW SYSTEM (NO SHARP EDGES) ── */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* Base Layer: Deep Ambient Base */}
            <LinearGradient
              colors={['#1F1138', '#140A28', '#0C0816', '#09070C']}
              locations={[0, 0.35, 0.7, 1]}
              style={StyleSheet.absoluteFill}
            />

            {/* Top-Center Soft Purple Glow (Full Width Vertical Fade) */}
            <LinearGradient
              colors={[
                'rgba(91, 33, 182, 0.38)',
                'rgba(67, 24, 138, 0.22)',
                'rgba(30, 10, 60, 0.08)',
                'transparent'
              ]}
              locations={[0, 0.22, 0.55, 1]}
              style={styles.topSpotlightLayer}
            />

            {/* Full-Width Soft Side Vignette (Horizontal Fade: Dark Edges -> Transparent Center) */}
            <LinearGradient
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              colors={[
                'rgba(9, 7, 12, 0.75)',
                'rgba(9, 7, 12, 0.3)',
                'transparent',
                'transparent',
                'rgba(9, 7, 12, 0.3)',
                'rgba(9, 7, 12, 0.75)'
              ]}
              locations={[0, 0.15, 0.35, 0.65, 0.85, 1]}
              style={styles.fullWidthSideVignette}
            />

            {/* Dark Bottom Anchor Gradient */}
            <LinearGradient
              colors={['transparent', 'rgba(9, 7, 12, 0.88)', '#09070C']}
              locations={[0, 0.55, 1]}
              style={styles.bottomAnchorGradient}
            />
          </View>

          {/* Floating Animated Dots / Confetti */}
          <Animated.View style={[styles.dot, {
            backgroundColor: '#34D399', top: 72, left: 75, width: 7, height: 7,
            transform: [{ translateY: dotY1 }, { scale: dotScale }]
          }]} />
          <Animated.View style={[styles.dot, {
            backgroundColor: '#FBBF24', top: 60, right: 120, width: 6, height: 6,
            transform: [{ translateY: dotY2 }]
          }]} />
          <Animated.View style={[styles.dot, {
            backgroundColor: '#7C3AED', top: 245, right: 85, width: 14, height: 14,
            transform: [{ translateY: dotY1 }, { scale: dotScale }]
          }]} />
          <Animated.View style={[styles.dot, {
            backgroundColor: '#EAB308', top: 575, left: 88, width: 8, height: 8,
            transform: [{ translateY: dotY2 }]
          }]} />

          <ScrollView
            contentContainerStyle={[
              styles.rewardsScrollContent,
              { paddingBottom: Math.max(insets.bottom + 24, Platform.OS === 'android' ? 44 : 36) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ width: '100%', alignItems: 'center' }}>
              {/* Header Checkmark Squircle (Scale/Pop Entrance) */}
              <Animated.View style={[styles.checkSquircleWrap, { transform: [{ scale: checkScale }] }]}>
                <View style={styles.checkGreenCircle}>
                  <CikkaIcon name="Check" color="#000" size={20} />
                </View>
              </Animated.View>

              {/* Staggered Header Text Entrance */}
              <Animated.View style={{ opacity: headerOpacity, transform: [{ translateY: headerY }], alignItems: 'center', width: '100%' }}>
                <Text style={styles.txnSuccessLabel}>TRANSACTION SUCCESSFUL</Text>

                {paymentMethodName.includes('Regalia') ? (
                  <>
                    <Text style={styles.paidTitle}>Paid via HDFC Regalia</Text>
                    <Text style={styles.paidTitle}>Credit card</Text>
                  </>
                ) : (
                  <Text style={styles.paidTitle}>Paid via {paymentMethodName}</Text>
                )}
              </Animated.View>

              {/* Staggered Rewards Earned Card Entrance */}
              <Animated.View style={[styles.rewardsCard, { opacity: cardOpacity, transform: [{ translateY: cardY }, { scale: cardScale }] }]}>
                {/* Background Sparkles Watermark */}
                <CikkaIcon name="Sparkles" color="#523F1E" size={44} style={styles.cardWatermarkSparkle} />

                <Text style={styles.rewardsCardLabel}>REWARDS EARNED</Text>

                <View style={styles.rewardsGrid}>
                  {/* Card 1: Cashback */}
                  <View style={styles.cashbackBox}>
                    <View style={styles.rewardGridBoxHeader}>
                      <CikkaIcon name="Wallet" color="#34D399" size={16} />
                      <Text style={styles.rewardGridBoxLabel}>Cashback</Text>
                    </View>
                    <Text style={styles.cashbackVal}>{earnedCashback}</Text>
                  </View>

                  {/* Card 2: CI Points */}
                  <View style={styles.ciPointsBox}>
                    <View style={styles.rewardGridBoxHeader}>
                      <CikkaIcon name="Sparkles" color="#A78BFA" size={16} />
                      <Text style={styles.rewardGridBoxLabel}>CI Points</Text>
                    </View>
                    <Text style={styles.ptsVal}>{earnedCiPoints}</Text>
                  </View>
                </View>
              </Animated.View>

              {/* Staggered Unlocked Offers Entrance */}
              <Animated.View style={[styles.unlockedSection, { opacity: offersOpacity, transform: [{ translateY: offersY }] }]}>
                <Text style={styles.unlockedSectionTitle}>Unlocked Offers</Text>

                {/* Offer 1 */}
                <View style={styles.unlockedOfferCard}>
                  <View style={styles.brandLogoBoxWhite}>
                    <Text style={styles.brandLogoText}>SONY</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.unlockedOfferTitle}>Sony Audio</Text>
                    <Text style={styles.unlockedOfferSub}>Extra 15% Off</Text>
                  </View>
                  <TouchableOpacity style={styles.claimPillBtn} onPress={() => onNavigate?.('coupon-success', { item: data?.item, mrpValue: data?.mrpValue || '1000' })} activeOpacity={0.8}>
                    <Text style={styles.claimPillBtnText}>Claim</Text>
                  </TouchableOpacity>
                </View>

                {/* Offer 2 */}
                <View style={styles.unlockedOfferCard}>
                  <View style={styles.brandLogoBoxStarbucks}>
                    <CikkaIcon name="Coffee" color="#fff" size={22} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.unlockedOfferTitle}>Starbucks</Text>
                    <Text style={styles.unlockedOfferSub}>Free Size Upgrade</Text>
                  </View>
                  <TouchableOpacity style={styles.claimPillBtn} onPress={() => onNavigate?.('coupon-success', { item: data?.item, mrpValue: data?.mrpValue || '1000' })} activeOpacity={0.8}>
                    <Text style={styles.claimPillBtnText}>Claim</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>

              {/* Staggered Explore Cikka Button Entrance */}
              <Animated.View style={{ opacity: btnOpacity, transform: [{ translateY: btnY }], width: '100%' }}>
                <TouchableOpacity style={styles.exploreCikkaBtn} onPress={handleExploreCikka} activeOpacity={0.85}>
                  <Text style={styles.exploreCikkaBtnText}>Explore Cikka</Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </ScrollView>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },
  containerCenter: {
    flex: 1, backgroundColor: '#09070C',
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dot: { position: 'absolute', borderRadius: 999, zIndex: 2 },

  /* ── STEP 1: CONNECTING TO BANK STYLES ── */
  spinnerContainer: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center', marginBottom: 28, position: 'relative' },
  spinnerRing: { width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: '#7C3AED', borderTopColor: 'transparent' },
  spinnerCenterBox: { position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: '#1A142A', alignItems: 'center', justifyContent: 'center' },
  connectingTitle: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 8 },
  connectingSub: { fontSize: 13, color: 'rgba(255,255,255,0.45)', textAlign: 'center' },

  /* ── STEP 2: VERIFICATION STYLES ── */
  otpHeader: { paddingTop: 60, paddingBottom: 20, alignItems: 'center' },
  otpHeaderTitle: { fontSize: 20, fontWeight: '900', color: '#fff' },
  otpCardWrap: { paddingHorizontal: 20 },
  otpCard: {
    backgroundColor: '#141021', borderRadius: 28, padding: 24,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', marginBottom: 24,
  },
  shieldIconBox: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#251A3E', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  otpCardTitle: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 8 },
  otpCardSub: { fontSize: 13, color: 'rgba(255,255,255,0.5)', textAlign: 'center', lineHeight: 18 },
  otpInputRow: { flexDirection: 'row', gap: 10, marginVertical: 24 },
  otpBox: {
    width: 44, height: 52, borderRadius: 14, backgroundColor: '#1A1528',
    borderWidth: 0, borderColor: 'transparent',
    textAlign: 'center', fontSize: 20, fontWeight: '800', color: '#fff',
  },
  otpBoxFilled: { borderColor: 'transparent', backgroundColor: '#281a42' },
  verifyBtn: {
    width: '100%', height: 52, borderRadius: 16,
    backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8,
  },
  verifyBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },

  resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  resendText: { fontSize: 13, color: 'rgba(255,255,255,0.45)' },
  resendLink: { fontSize: 13, fontWeight: '800', color: '#A78BFA' },

  /* ── STEP 3: ORDER PLACED STYLES ── */
  packageIconWrap: { width: 110, height: 110, alignItems: 'center', justifyContent: 'center', marginBottom: 20, position: 'relative' },
  waveCircle: {
    position: 'absolute', width: 68, height: 68, borderRadius: 34,
    backgroundColor: '#22C55E',
  },
  packageGreenCircle: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#22C55E', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 12,
  },
  orderPlacedTitle: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 8 },
  orderIdSub: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 6 },
  etaTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 28 },

  timelineCard: {
    width: '100%', backgroundColor: '#14111B', borderRadius: 24,
    padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 32,
  },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  timelineIndicator: { alignItems: 'center', width: 22, paddingTop: 4 },
  greenDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#22C55E' },
  greyDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.2)' },
  timelineLine: { width: 2, height: 44, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },

  timelineMeta: { flex: 1, paddingBottom: 22 },
  timelineTitleActive: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 4 },
  timelineSubActive: { fontSize: 12.5, color: 'rgba(255,255,255,0.45)' },
  timelineTitleInactive: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.4)', marginBottom: 4 },
  timelineSubInactive: { fontSize: 12.5, color: 'rgba(255,255,255,0.25)' },

  claimRewardsBtn: {
    width: '100%', height: 56, borderRadius: 18,
    backgroundColor: '#6C47FF', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#6C47FF', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8,
  },
  claimRewardsBtnText: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },

  topSpotlightLayer: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 480, zIndex: 0,
  },
  fullWidthSideVignette: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 420, zIndex: 0,
  },
  bottomAnchorGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 160, zIndex: 0,
  },

  /* ── STEP 4: REWARDS EARNED STYLES (1:1 MATCH TO media__1787618639209.png) ── */
  rewardsScrollContent: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 50, alignItems: 'center', zIndex: 10 },

  checkSquircleWrap: {
    width: 78, height: 78, borderRadius: 26,
    backgroundColor: 'rgba(15, 40, 42, 0.7)', borderWidth: 1.5, borderColor: '#194A44',
    alignItems: 'center', justifyContent: 'center', marginBottom: 18,
  },
  checkGreenCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#22C55E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },

  txnSuccessLabel: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5, marginBottom: 8 },
  paidTitle: { fontSize: 28, fontWeight: '900', color: '#fff', textAlign: 'center', lineHeight: 36, letterSpacing: -0.5 },

  rewardsCard: {
    width: '100%', backgroundColor: '#120C1F', borderRadius: 28,
    padding: 22, borderWidth: 1.5, borderColor: '#261B42',
    marginVertical: 26, position: 'relative', overflow: 'hidden',
  },
  cardWatermarkSparkle: { position: 'absolute', top: 16, right: 16, opacity: 0.6 },
  rewardsCardLabel: { fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.2, marginBottom: 16 },

  rewardsGrid: { flexDirection: 'row', gap: 14 },
  cashbackBox: {
    flex: 1, backgroundColor: '#131B22', borderWidth: 1.5, borderColor: '#1D3B33',
    borderRadius: 20, padding: 16,
  },
  ciPointsBox: {
    flex: 1, backgroundColor: '#1B142D', borderWidth: 1.5, borderColor: '#37295B',
    borderRadius: 20, padding: 16,
  },
  rewardGridBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  rewardGridBoxLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  cashbackVal: { fontSize: 32, fontWeight: '900', color: '#22C55E', marginTop: 8 },
  ptsVal: { fontSize: 32, fontWeight: '900', color: '#A78BFA', marginTop: 8 },

  unlockedSection: { width: '100%', marginBottom: 36 },
  unlockedSectionTitle: { fontSize: 14, fontWeight: '800', color: 'rgba(255,255,255,0.55)', marginBottom: 14, marginLeft: 4 },

  unlockedOfferCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#14101F', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 22, padding: 16, marginBottom: 12,
  },
  brandLogoBoxWhite: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  brandLogoBoxStarbucks: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: '#006241', alignItems: 'center', justifyContent: 'center',
  },
  brandLogoText: { fontSize: 12, fontWeight: '900', color: '#000', letterSpacing: 0.5 },
  unlockedOfferTitle: { fontSize: 16, fontWeight: '900', color: '#fff', marginBottom: 2 },
  unlockedOfferSub: { fontSize: 13, color: '#A78BFA', fontWeight: '600' },

  claimPillBtn: {
    backgroundColor: '#2A2438', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10,
  },
  claimPillBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },

  exploreCikkaBtn: {
    width: '100%', height: 56, borderRadius: 20,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    marginTop: 84, marginBottom: 56,
  },
  exploreCikkaBtnText: { fontSize: 17, fontWeight: '900', color: '#000000' },
});
