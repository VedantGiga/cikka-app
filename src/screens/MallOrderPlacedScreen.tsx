import { CikkaIcon } from '@/components/CikkaComponents';
import InTransitCardStack, { InTransitProductPhoto } from '@/components/wallet/InTransitCardStack';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { getCashbackForPrice, getCIPointsForPrice } from '@/data/mallCatalog';
import { clearCart as clearCartHelper } from '@/utils/cartHelper';
import { getGlobalLastPlacedOrder } from '@/utils/placedOrderState';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
  Image,
  StatusBar,
  LayoutAnimation,
  UIManager,
} from 'react-native';
import Svg, { Path, Circle, Rect, Line, G, Polyline } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '../api/client';

import RewardOrderPlacedScreen from './RewardOrderPlacedScreen';

/**
 * Modern Delivery Rider on Scooter Illustration matching Reference Screenshot 1
 */
function DeliveryRiderSvg({ size = 106 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      {/* Soft circular mint-green background */}
      <Circle cx="60" cy="60" r="50" fill="#DCFCE7" />

      {/* Ground soft shadow */}
      <Path d="M28 95 C45 98 75 98 92 95 C95 94 88 92 60 92 C32 92 25 94 28 95 Z" fill="#BBF7D0" />

      {/* Scooter Rear Wheel */}
      <Circle cx="44" cy="85" r="11" fill="#1E293B" />
      <Circle cx="44" cy="85" r="5" fill="#E2E8F0" />

      {/* Scooter Front Wheel */}
      <Circle cx="86" cy="85" r="11" fill="#1E293B" />
      <Circle cx="86" cy="85" r="5" fill="#E2E8F0" />

      {/* Scooter Chassis / Body (Bright Yellow-Orange) */}
      <Path
        d="M44 80 L56 80 L62 76 L74 76 L82 66 L86 85 L76 85 L72 80 L52 80 L44 85 Z"
        fill="#F59E0B"
      />
      {/* Front Mudguard & Fairing */}
      <Path d="M78 64 L84 64 L88 78 L80 78 Z" fill="#D97706" />
      {/* Scooter Floorboard */}
      <Rect x="54" y="78" width="18" height="4" rx="2" fill="#334155" />

      {/* Delivery Box at Rear (Red / Coral with parcel badge) */}
      <Rect x="30" y="52" width="22" height="22" rx="4" fill="#EF4444" />
      <Rect x="30" y="52" width="22" height="5" rx="2" fill="#DC2626" />
      <Circle cx="41" cy="63" r="5.5" fill="#FFFFFF" />
      <Path d="M38.5 63 L40.5 65 L43.5 61" stroke="#EF4444" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* Rider Body */}
      {/* Legs (Dark Navy) */}
      <Path d="M52 64 L56 78 L65 78 L62 66 Z" fill="#1E293B" />
      {/* Torso / Jacket (Teal) */}
      <Path d="M52 50 L63 50 L60 66 L50 64 Z" fill="#0D9488" />
      {/* Arms reaching to handlebar */}
      <Path d="M56 53 L74 62" stroke="#0D9488" strokeWidth="4.5" strokeLinecap="round" />
      {/* Handlebar & Mirror */}
      <Path d="M76 60 L78 63" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      <Circle cx="79" cy="58" r="2.5" fill="#94A3B8" />

      {/* Head / Helmet (Red) */}
      <Circle cx="60" cy="40" r="10" fill="#EF4444" />
      {/* Mask / Visor (Light Mint) */}
      <Path d="M63 40 Q69 40 67 44 Q63 46 60 45 Z" fill="#99F6E4" />
      {/* Helmet Strap / Chin */}
      <Path d="M58 45 L58 49 L62 49 L63 45" fill="#DC2626" />
    </Svg>
  );
}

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
  const TOP_COLLAPSE_HEIGHT = 280;
  const [isTrackingView, setIsTrackingView] = useState<boolean>(false);
  const [isTrackingMounted, setIsTrackingMounted] = useState<boolean>(false);
  const scrollRef = useRef<ScrollView>(null);
  const animProgress = useRef(new Animated.Value(0)).current;

  const handleToggleTracking = (show: boolean) => {
    if (show) {
      setIsTrackingMounted(true);
      setIsTrackingView(true);
      Animated.timing(animProgress, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    } else {
      Animated.timing(animProgress, {
        toValue: 0,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) {
          setIsTrackingView(false);
          setIsTrackingMounted(false);
        }
      });
    }
  };

  // Top section collapsible smooth animations
  const topSectionCollapseHeight = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [TOP_COLLAPSE_HEIGHT, 0],
  });
  const topSectionOpacity = animProgress.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [1, 0.1, 0],
  });
  const topSectionTranslateY = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  // Order Summary Card top margin animation
  const summaryCardMarginTop = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 4],
  });

  // Bottom tracking section slide-up from bottom animation ("niche vali things")
  const trackingContentTranslateY = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [40, 0],
  });
  const trackingContentOpacity = animProgress.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.4, 1],
  });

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

  // Merge in-memory placed order snapshot with route data to guarantee 100% data fidelity
  const globalPlaced = getGlobalLastPlacedOrder();
  const effectiveData = { ...(globalPlaced || {}), ...(data || {}) };

  // Dynamic registered phone number from backend/props or AuthContext
  const { user } = useAuth();
  const userPhone = effectiveData?.phone || effectiveData?.userPhone || user?.phone || '';
  const last4Phone = userPhone.length >= 4 ? userPhone.slice(-4) : (user?.phone ? user.phone.slice(-4) : '9812');
  const paymentMethodName = effectiveData?.paymentMethod || 'HDFC Regalia Credit card';
  const orderAmount = Number(effectiveData?.finalTotal || effectiveData?.amount || effectiveData?.totalAmount || 0);
  const rawCashback = effectiveData?.cashbackEarned ?? effectiveData?.cashback;
  const rawCiPoints = effectiveData?.ciPointsEarned ?? effectiveData?.ciPoints;
  const earnedCashback =
    rawCashback !== undefined && rawCashback !== null
      ? `₹${rawCashback}`
      : `₹${getCashbackForPrice(orderAmount, 1)}`;
  const isSpecial = Boolean(effectiveData?.isSpecial === true || effectiveData?.isSpecial === 'true');
  const earnedCiPoints =
    rawCiPoints !== undefined && rawCiPoints !== null
      ? String(rawCiPoints)
      : getCIPointsForPrice(orderAmount, 1, isSpecial).replace(/,/g, '');

  // Shipway Experience Live Tracking State
  const passedCarrier = effectiveData?.selectedCarrier?.courier_name || effectiveData?.carrier || 'Standard Express Delivery';
  const displayOrderId = effectiveData?.orderId || '1004';
  const [shipmentDetails, setShipmentDetails] = useState<any>({
    carrier: passedCarrier,
    current_status: 'Shipment Booked',
    current_status_code: 'INT',
    awbno: effectiveData?.awbno || effectiveData?.awb || `order_${Date.now().toString().slice(-12)}`,
    time: 'Awaiting Courier Pickup',
  });

  // Helper to safely parse string or object data
  const parseSafely = (val: any) => {
    if (!val) return null;
    if (typeof val === 'object') return val;
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return null;
      }
    }
    return null;
  };

  const parsedItem = parseSafely(effectiveData?.item);
  const parsedItems = parseSafely(effectiveData?.items);
  const parsedCartItems = parseSafely(effectiveData?.cartItems);
  const rawProduct = parsedItem || (Array.isArray(parsedItems) && parsedItems.length > 0 ? parsedItems[0] : null);

  // Fetch real placed order from database if displayOrderId is available
  const [fetchedOrder, setFetchedOrder] = useState<any>(null);

  useEffect(() => {
    if (displayOrderId) {
      apiRequest<{ success: boolean; orders?: any[]; order?: any }>('/user-orders')
        .then((res) => {
          if (res?.orders && Array.isArray(res.orders)) {
            const match = res.orders.find(
              (o: any) => o.id === displayOrderId || o.internalId === displayOrderId || o.orderNumber === displayOrderId
            );
            if (match) {
              setFetchedOrder(match);
            }
          }
        })
        .catch(() => { });
    }
  }, [displayOrderId]);

  const activeOrder = fetchedOrder || {};
  const activeItem = rawProduct || (activeOrder?.items && activeOrder.items[0]) || {};

  // Build complete list of items in the placed order
  const allOrderItems: any[] = useMemo(() => {
    if (Array.isArray(parsedItems) && parsedItems.length > 0) return parsedItems;
    if (Array.isArray(parsedCartItems) && parsedCartItems.length > 0) return parsedCartItems;
    if (Array.isArray(activeOrder?.items) && activeOrder.items.length > 0) return activeOrder.items;
    if (rawProduct) return [rawProduct];
    return [];
  }, [parsedItems, parsedCartItems, activeOrder?.items, rawProduct]);

  // Extract pure product photos for the Solitaire Card Stack (guarantees NO placeholder stock photos)
  const productPhotos: InTransitProductPhoto[] = useMemo(() => {
    const list: InTransitProductPhoto[] = [];
    allOrderItems.forEach((it: any, idx: number) => {
      const img =
        it?.image ||
        it?.imageUrl ||
        (Array.isArray(it?.images) && it.images[0]) ||
        it?.product?.image ||
        it?.product?.imageUrl ||
        (Array.isArray(it?.product?.images) && it.product.images[0]) ||
        '';
      const title = it?.title || it?.name || it?.product?.title || it?.product?.name || `Item ${idx + 1}`;
      const itemBrand = it?.brand || it?.brandName || it?.product?.brand || it?.product?.brandName || '';
      const id = String(it?.id || it?.productId || it?.product_id || idx);
      if (img) {
        list.push({ id, image: img, name: title, brand: itemBrand });
      }
    });

    if (list.length === 0 && (effectiveData?.productImage || effectiveData?.image)) {
      list.push({
        id: 'primary',
        image: effectiveData?.productImage || effectiveData?.image,
        name: effectiveData?.productTitle || 'Item',
        brand: effectiveData?.productBrand || effectiveData?.brand || '',
      });
    }
    return list;
  }, [allOrderItems, effectiveData?.productImage, effectiveData?.image, effectiveData?.productTitle, effectiveData?.productBrand, effectiveData?.brand]);

  // Track front card photo in Solitaire stack so title & brand can smoothly synchronize
  const [activePhoto, setActivePhoto] = useState<InTransitProductPhoto | null>(null);

  const productTitle =
    (productPhotos.length > 1 && activePhoto?.name) ||
    effectiveData?.productTitle ||
    effectiveData?.title ||
    rawProduct?.title ||
    rawProduct?.name ||
    activeItem?.title ||
    activeItem?.name ||
    activeOrder?.title ||
    'Order Placed';

  const productBrand = (
    (productPhotos.length > 1 && activePhoto?.brand) ||
    effectiveData?.productBrand ||
    effectiveData?.brand ||
    rawProduct?.brand ||
    activeItem?.brand ||
    activeOrder?.brand ||
    'CIKKA'
  ).toUpperCase();

  const productVariant =
    effectiveData?.productVariant ||
    effectiveData?.variant ||
    rawProduct?.variant ||
    activeItem?.variant ||
    activeOrder?.variant ||
    (allOrderItems.length > 1 ? `${allOrderItems.length} items` : 'Standard');

  const productImage =
    effectiveData?.productImage ||
    effectiveData?.image ||
    rawProduct?.image ||
    activeItem?.image ||
    activeOrder?.image ||
    (Array.isArray(activeItem?.images) ? activeItem.images[0] : '') ||
    '';

  const productPrice =
    effectiveData?.productPrice ||
    effectiveData?.price ||
    (orderAmount > 0 ? `₹${orderAmount.toLocaleString('en-IN')}` : (activeOrder?.price ? String(activeOrder.price) : ''));

  const shippingAddress =
    effectiveData?.shippingAddress ||
    effectiveData?.address ||
    activeOrder?.shippingAddress ||
    (user as any)?.street ||
    (user as any)?.address ||
    'Selected Delivery Address';
  const estimatedDelivery = effectiveData?.estimatedDelivery || effectiveData?.eta || 'Sun, 6 Sep; 08:00pm';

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

      {/* ── STEP 3: ORDER PLACED! (Adapted to 1st UI Screenshot Design with 2nd Screenshot Content) ── */}
      {currentStep === 'order-placed' && (
        <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1, backgroundColor: '#ffffff' }}
            contentContainerStyle={[
              styles.lightContainerCenter,
              {
                paddingTop: insets.top > 0 ? insets.top + 16 : 28,
                paddingBottom: 20,
              },
            ]}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

          {/* Top Bar with Back (in tracking view) / Exit/Done button */}
          <View style={styles.lightTopBar}>
            <View style={{ width: 34, height: 34, justifyContent: 'center', alignItems: 'center' }}>
              <Animated.View
                style={{
                  opacity: animProgress,
                  transform: [
                    {
                      scale: animProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.6, 1],
                      }),
                    },
                  ],
                }}
                pointerEvents={isTrackingView ? 'auto' : 'none'}
              >
                <TouchableOpacity
                  onPress={() => handleToggleTracking(false)}
                  style={styles.lightTopBackBtn}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4}>
                    <Line x1="19" y1="12" x2="5" y2="12" strokeLinecap="round" strokeLinejoin="round" />
                    <Polyline points="12 19 5 12 12 5" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </TouchableOpacity>
              </Animated.View>
            </View>

            <View style={{ alignItems: 'center', justifyContent: 'center', height: 26 }}>
              <Animated.Text
                style={[
                  styles.lightTopBarTitle,
                  {
                    position: 'absolute',
                    opacity: animProgress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] }),
                  },
                ]}
              >
                Order Details
              </Animated.Text>
              <Animated.Text
                style={[
                  styles.lightTopBarTitle,
                  {
                    opacity: animProgress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] }),
                  },
                ]}
              >
                Live Order Tracking
              </Animated.Text>
            </View>

            <TouchableOpacity
              onPress={handleClaimRewards}
              style={styles.lightTopCloseBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
                <Line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Collapsible Section: Rider illustration, Heading, Subtitle & Product Card (Smoothly collapses up to pull Order Summary to top) */}
          {(!isTrackingView || isTrackingMounted) && (
            <Animated.View
              style={{
                height: topSectionCollapseHeight,
                opacity: topSectionOpacity,
                transform: [{ translateY: topSectionTranslateY }],
                overflow: 'hidden',
                width: '100%',
                alignItems: 'center',
              }}
              pointerEvents={isTrackingView ? 'none' : 'auto'}
            >
              <View style={{ width: '100%', alignItems: 'center' }}>
                {/* 1. TOP ILLUSTRATION: Scooter Delivery Rider in Mint-Green Circle (1:1 Match to 1st Screenshot) */}
                <View style={styles.riderIconWrapper}>
                  <DeliveryRiderSvg size={106} />
                </View>

                {/* 2. HEADING & SUBTITLE */}
                <Text style={styles.lightOrderPlacedTitle}>
                  {data?.redemptionId ? 'Reward Redeemed!' : 'Order Status'}
                </Text>
                <Text style={styles.lightOrderPlacedSub}>
                  Your package is on the way
                </Text>

                {/* 3. PRODUCT SUMMARY CARD (1st Screenshot Top Card) */}
                <View style={styles.lightProductCard}>
                  {productPhotos.length > 1 ? (
                    <View style={styles.solitaireStackWrapper}>
                      <InTransitCardStack
                        photos={productPhotos}
                        cardSize={50}
                        width={56}
                        height={64}
                        style={{ marginRight: 0 }}
                        onFrontChange={(photo) => setActivePhoto(photo)}
                      />
                    </View>
                  ) : (
                    <View style={styles.lightProductImgWrap}>
                      {productImage ? (
                        <Image
                          source={{ uri: productImage }}
                          style={styles.lightProductImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={[styles.lightProductImg, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' }]}>
                          <CikkaIcon name="Package" color="#7c3aed" size={24} />
                        </View>
                      )}
                    </View>
                  )}

                  <View style={{ flex: 1, justifyContent: 'center', paddingRight: 8 }}>
                    <Text style={styles.lightProductCategoryTag}>{productBrand}</Text>
                    <Text style={styles.lightProductTitle} numberOfLines={1}>
                      {productTitle}
                    </Text>
                    <Text style={styles.lightProductVariant} numberOfLines={1}>
                      {productVariant}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                    <Text style={styles.lightProductPrice}>{productPrice}</Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          )}

          {/* 4. ORDER SUMMARY CARD (Smoothly moves up to top as top section collapses) */}
          <Animated.View style={[styles.lightSummaryCard, { marginTop: summaryCardMarginTop }]}>
            {/* Header: "Order Summary" on left, SHIPWAY EXPERIENCE on right */}
            <View style={styles.lightSummaryCardHeader}>
              <Text style={styles.lightSummaryHeaderTitle}>Order Summary</Text>
              <View style={styles.lightShipwayBadge}>
                <Text style={styles.lightShipwayBadgeText}>SHIPWAY EXPERIENCE</Text>
              </View>
            </View>

            {/* Carrier & Live Status Subheader */}
            <View style={styles.lightCarrierRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, paddingRight: 8 }}>
                <CikkaIcon name="Truck" color="#7c3aed" size={14} />
                <Text style={styles.lightCarrierText} numberOfLines={1}>
                  {shipmentDetails?.carrier || passedCarrier || 'Standard Express Delivery'}
                </Text>
              </View>

              <View style={styles.lightStatusBadge}>
                <View style={styles.lightStatusDot} />
                <Text style={styles.lightStatusText} numberOfLines={1}>
                  {shipmentDetails?.current_status || 'Shipment Booked'}
                </Text>
              </View>
            </View>

            {/* Key-Value Details Rows (Matching 1st Screenshot Table Layout) */}
            <View style={styles.lightSummaryTable}>
              <View style={styles.lightSummaryRow}>
                <Text style={styles.lightSummaryRowLabel}>Order ID</Text>
                <Text style={styles.lightSummaryRowValue} numberOfLines={1} ellipsizeMode="middle">
                  {displayOrderId.startsWith('#') ? displayOrderId : `#${displayOrderId}`}
                </Text>
              </View>

              <View style={styles.lightSummaryRow}>
                <Text style={styles.lightSummaryRowLabel}>Shipping Address</Text>
                <Text style={styles.lightSummaryRowValue} numberOfLines={2}>
                  {shippingAddress}
                </Text>
              </View>

              <View style={styles.lightSummaryRow}>
                <Text style={styles.lightSummaryRowLabel}>Tracking ID</Text>
                <Text style={styles.lightSummaryRowValue} numberOfLines={1} ellipsizeMode="middle">
                  {shipmentDetails?.awbno || displayOrderId || 'BD98274109'}
                </Text>
              </View>

              <View style={[styles.lightSummaryRow, { borderBottomWidth: 0, paddingBottom: 2 }]}>
                <Text style={styles.lightSummaryRowLabel}>Estimated Delivery Date</Text>
                <Text style={styles.lightSummaryRowValueHighlight}>
                  {estimatedDelivery}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* 5. LIVE ORDER TRACKING CONTENT (Slides smoothly up from the bottom when Track order is clicked) */}
          {isTrackingMounted && (
            <Animated.View
              style={[
                styles.trackingViewContentWrap,
                {
                  opacity: trackingContentOpacity,
                  transform: [{ translateY: trackingContentTranslateY }],
                },
              ]}
            >
              {/* Delivery Progress Timeline */}
              <Text style={styles.trackingTimelineHeader}>DELIVERY PROGRESS TIMELINE</Text>
              <View style={styles.trackingStepperContainer}>
                {/* Step 1: Confirmed */}
                <View style={styles.lightTimelineRow}>
                  <View style={styles.lightTimelineIndicator}>
                    <View style={styles.lightGreenDot} />
                    <View style={styles.lightTimelineLineActive} />
                  </View>
                  <View style={styles.lightTimelineMeta}>
                    <Text style={styles.lightTimelineTitleActive}>Order Confirmed &amp; Prepared for Dispatch</Text>
                    <Text style={styles.lightTimelineSubActive}>Today, Awaiting Courier Pickup</Text>
                  </View>
                </View>

                {/* Step 2: In Transit */}
                <View style={styles.lightTimelineRow}>
                  <View style={styles.lightTimelineIndicator}>
                    <View style={
                      shipmentDetails?.current_status_code === 'DEL' ||
                        shipmentDetails?.current_status_code === 'OOD' ||
                        shipmentDetails?.current_status_code === 'INT'
                        ? styles.lightGreenDot
                        : styles.lightGreyDot
                    } />
                    <View style={styles.lightTimelineLine} />
                  </View>
                  <View style={styles.lightTimelineMeta}>
                    <Text style={
                      shipmentDetails?.current_status_code === 'DEL' ||
                        shipmentDetails?.current_status_code === 'OOD' ||
                        shipmentDetails?.current_status_code === 'INT'
                        ? styles.lightTimelineTitleActive
                        : styles.lightTimelineTitleInactive
                    }>
                      In Transit
                    </Text>
                    <Text style={styles.lightTimelineSubInactive}>
                      {shipmentDetails?.from || 'Gurgaon Fulfillment Hub (122008)'}
                    </Text>
                  </View>
                </View>

                {/* Step 3: Delivered */}
                <View style={styles.lightTimelineRow}>
                  <View style={styles.lightTimelineIndicator}>
                    <View style={shipmentDetails?.current_status_code === 'DEL' ? styles.lightGreenDot : styles.lightGreyDot} />
                  </View>
                  <View style={[styles.lightTimelineMeta, { paddingBottom: 4 }]}>
                    <Text style={shipmentDetails?.current_status_code === 'DEL' ? styles.lightTimelineTitleActive : styles.lightTimelineTitleInactive}>
                      Delivered
                    </Text>
                    <Text style={styles.lightTimelineSubInactive}>Expected by Sun, 6 Sep</Text>
                  </View>
                </View>
              </View>
            </Animated.View>
          )}
        </ScrollView>

        {/* Persistent Bottom Action Button (Never moves position; text updates smoothly between "Track order" and "Done") */}
        <View
          style={[
            styles.fixedBottomBtnContainer,
            {
              paddingBottom: Math.max(insets.bottom + 16, Platform.OS === 'android' ? 28 : 20),
            },
          ]}
        >
          <TouchableOpacity
            style={styles.lightBlackPillBtn}
            onPress={() => handleToggleTracking(!isTrackingView)}
            activeOpacity={0.88}
          >
            <View style={{ height: 22, justifyContent: 'center', alignItems: 'center', width: '100%' }}>
              <Animated.Text
                style={[
                  styles.lightBlackPillBtnText,
                  {
                    position: 'absolute',
                    opacity: animProgress.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 0, 0] }),
                  },
                ]}
              >
                Track order
              </Animated.Text>
              <Animated.Text
                style={[
                  styles.lightBlackPillBtnText,
                  {
                    position: 'absolute',
                    opacity: animProgress.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, 0, 1] }),
                  },
                ]}
              >
                Done
              </Animated.Text>
            </View>
          </TouchableOpacity>
        </View>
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
    flexGrow: 1, backgroundColor: '#09070C',
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 20,
    width: '100%',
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

  /* ── STEP 3: ORDER PLACED (1st UI Screenshot adapted with 2nd Screenshot Content) ── */
  lightContainerCenter: {
    flexGrow: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    paddingHorizontal: 20,
    width: '100%',
  },
  lightTopBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingTop: 4,
  },
  lightTopBarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  lightTopCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderIconWrapper: {
    width: 106,
    height: 106,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  lightOrderPlacedTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  lightOrderPlacedSub: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '500',
  },
  lightProductCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    padding: 14,
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  solitaireStackWrapper: {
    width: 58,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  lightProductImgWrap: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    overflow: 'hidden',
  },
  lightProductImg: {
    width: '100%',
    height: '100%',
  },
  lightProductCategoryTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  lightProductTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  lightProductVariant: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  lightProductPrice: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0f172a',
  },

  /* Light Summary Card */
  lightSummaryCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    padding: 18,
    marginTop: 14,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  lightSummaryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  lightSummaryHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  lightShipwayBadge: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  lightShipwayBadgeText: {
    color: '#7c3aed',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  lightCarrierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  lightCarrierText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
  },
  lightStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  lightStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  lightStatusText: {
    color: '#16a34a',
    fontSize: 12,
    fontWeight: '800',
  },

  /* Table Rows */
  lightSummaryTable: {
    marginTop: 8,
  },
  lightSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  lightSummaryRowLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
    flexShrink: 0,
  },
  lightSummaryRowValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1e293b',
    textAlign: 'right',
    flex: 1,
    paddingLeft: 16,
  },
  lightSummaryRowValueHighlight: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0f172a',
    textAlign: 'right',
    flex: 1,
    paddingLeft: 16,
  },
  lightDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 14,
  },

  /* Stepper */
  lightStepperWrap: {
    paddingTop: 2,
  },
  lightTimelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  lightTimelineIndicator: {
    alignItems: 'center',
    width: 18,
    paddingTop: 3,
  },
  lightGreenDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#16a34a',
  },
  lightGreyDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#cbd5e1',
  },
  lightTimelineLineActive: {
    width: 2,
    height: 38,
    backgroundColor: '#16a34a',
    marginVertical: 3,
  },
  lightTimelineLine: {
    width: 2,
    height: 38,
    backgroundColor: '#e2e8f0',
    marginVertical: 3,
  },
  lightTimelineMeta: {
    flex: 1,
    paddingBottom: 16,
  },
  lightTimelineTitleActive: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 2,
  },
  lightTimelineSubActive: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
  },
  lightTimelineTitleInactive: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 2,
  },
  lightTimelineSubInactive: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94a3b8',
  },

  /* Black Pill Button & Confirmation Text */
  fixedBottomBtnContainer: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 8,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightBlackPillBtn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  lightBlackPillBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  lightConfirmedGreenText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#16a34a',
    marginTop: 12,
    textAlign: 'center',
  },

  /* ── Live Tracking In-Screen Styles (No Modal Pop-up!) ── */
  lightTopBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightSummaryCardTop: {
    marginTop: 4,
  },
  trackingViewContentWrap: {
    width: '100%',
    marginTop: 14,
  },
  trackingTimelineHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
    marginBottom: 12,
    marginLeft: 2,
  },
  trackingStepperContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    padding: 16,
    marginBottom: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  trackingDoneBtn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  trackingDoneBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
  },

  /* ── STEP 3: ORDER PLACED LEGACY STYLES ── */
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
  etaTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 24 },

  timelineCard: {
    width: '100%', backgroundColor: '#14111B', borderRadius: 24,
    paddingHorizontal: 20, paddingVertical: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 24,
  },
  trackingCardHeader: {
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  trackingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  shipwayBadge: {
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexShrink: 0,
  },
  shipwayBadgeText: {
    color: '#A78BFA',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusBadgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  statusGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  statusText: {
    color: '#34D399',
    fontSize: 12,
    fontWeight: '800',
  },
  carrierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  carrierText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  timelineIndicator: { alignItems: 'center', width: 20, paddingTop: 4 },
  greenDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#22C55E' },
  greyDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.2)' },
  timelineLine: { width: 2, height: 42, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 3 },

  timelineMeta: { flex: 1, paddingBottom: 18 },
  timelineTitleActive: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 3 },
  timelineSubActive: { fontSize: 12, color: 'rgba(255,255,255,0.55)' },
  timelineTitleInactive: { fontSize: 15, fontWeight: '700', color: 'rgba(255,255,255,0.4)', marginBottom: 3 },
  timelineSubInactive: { fontSize: 12, color: 'rgba(255,255,255,0.25)' },

  claimRewardsBtn: {
    width: '100%', height: 54, borderRadius: 18,
    backgroundColor: '#6C47FF', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#6C47FF', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8,
  },
  claimRewardsBtnText: { fontSize: 16.5, fontWeight: '900', color: '#FFFFFF' },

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
