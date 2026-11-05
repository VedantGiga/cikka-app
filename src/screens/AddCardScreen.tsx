import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
  Easing,
  Vibration,
  PanResponder,
  Keyboard,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Path, Line, Polyline, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';
import { BankItem, CIKKA_BANKS, BankPickerModal } from '@/components/home/BankPickerModal';
import { useCards } from '@/context/CardContext';
import { useAuth } from '@/context/AuthContext';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const SCREEN_HEIGHT = Math.min(WIN_HEIGHT || 844, 900);
const CARD_WIDTH = Math.min(312, SCREEN_WIDTH - 44);
const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586); // Exact ISO/IEC 7810 ID-1 standard ratio

export interface AddCardScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function AddCardScreen({ onNavigate, onBack }: AddCardScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20) + 4;
  const { addCard } = useCards();
  const { user } = useAuth();

  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [showBankPicker, setShowBankPicker] = useState(false);

  const [last4, setLast4] = useState('4820');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('');
  const [cardholder, setCardholder] = useState(
    user?.name && !user.name.toLowerCase().includes('sujal')
      ? user.name.toUpperCase()
      : 'CIKKA MEMBER'
  );

  // Interactive Live Card continuous floating and sheen physics engine
  const floatAnim = useRef(new Animated.Value(0)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;
  const dragAnim = useRef(new Animated.Value(0)).current;
  const isExpandedRef = useRef(false);

  // PanResponder for sheet drag expansion & card resizing as per Screens.html
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dy) > 5,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy < 0) {
          // Dragging up -> expand
          const progress = Math.min(Math.abs(gestureState.dy) / 120, 1);
          dragAnim.setValue(isExpandedRef.current ? 1 : progress);
        } else {
          // Dragging down -> contract
          const progress = 1 - Math.min(gestureState.dy / 120, 1);
          dragAnim.setValue(isExpandedRef.current ? progress : 0);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -40) {
          isExpandedRef.current = true;
          Animated.spring(dragAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }).start();
        } else if (gestureState.dy > 40) {
          isExpandedRef.current = false;
          Animated.spring(dragAnim, { toValue: 0, useNativeDriver: true, tension: 70, friction: 9 }).start();
        } else {
          Animated.spring(dragAnim, { toValue: isExpandedRef.current ? 1 : 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  // Staged entrance animation matching All V.1.0.0. html white.html
  const entranceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Entrance animation (card + sheet glide into place)
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 480,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();

    // 2. Continuous 3D float physics (cardFloat from reference HTML)
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // 3. Periodic metallic sheen sweep across card surface (cardSheen from reference HTML)
    Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(sheenAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    ).start();
  }, []);

  const scrollViewRef = useRef<ScrollView>(null);
  const expiryRef = useRef<TextInput>(null);
  const cvvRef = useRef<TextInput>(null);
  const cardholderRef = useRef<TextInput>(null);
  const focusedOffsetRef = useRef<number>(0);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const keyboardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const onKeyboardShow = (e: any) => {
      const height = e?.endCoordinates?.height || 300;
      setKeyboardHeight(height);
      Animated.timing(keyboardAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();

      const targetY = focusedOffsetRef.current > 0 ? focusedOffsetRef.current : 240;
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
      }, 50);
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
      }, 250);
    };

    const onKeyboardHide = () => {
      setKeyboardHeight(0);
      focusedOffsetRef.current = 0;
      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    };

    const subShow1 = Keyboard.addListener('keyboardWillShow', onKeyboardShow);
    const subShow2 = Keyboard.addListener('keyboardDidShow', onKeyboardShow);
    const subHide1 = Keyboard.addListener('keyboardWillHide', onKeyboardHide);
    const subHide2 = Keyboard.addListener('keyboardDidHide', onKeyboardHide);

    return () => {
      subShow1.remove();
      subShow2.remove();
      subHide1.remove();
      subHide2.remove();
    };
  }, []);

  const handleInputFocus = (offsetY: number) => {
    focusedOffsetRef.current = offsetY;
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: offsetY, animated: true });
    }, 60);
    setTimeout(() => {
      scrollViewRef.current?.scrollTo({ y: offsetY, animated: true });
    }, 280);
  };

  const handleLast4Change = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    setLast4(cleaned);
    if (cleaned.length === 4) {
      expiryRef.current?.focus();
    }
  };

  const handleExpiryChange = (val: string) => {
    let cleaned = val.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    setExpiry(cleaned);
    if (cleaned.length === 5) {
      cvvRef.current?.focus();
    }
  };

  const handleCvvChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    setCvv(cleaned);
    if (cleaned.length >= 3 && selectedBank.network !== 'AMEX') {
      cardholderRef.current?.focus();
    } else if (cleaned.length === 4) {
      cardholderRef.current?.focus();
    }
  };

  const handleSubmit = async () => {
    try {
      Vibration.vibrate([20, 30, 20]);
    } catch (e) {}

    await addCard({
      name: selectedBank.name,
      bankName: selectedBank.name,
      last4: last4 || '4820',
      expiry: expiry || '12/28',
      cardholder: (cardholder || 'CIKKA MEMBER').toUpperCase(),
      network: (selectedBank.network.toLowerCase() as any) || 'visa',
      gradient: [selectedBank.bgGradient[0], selectedBank.bgGradient[2]],
      color: selectedBank.bgGradient[1],
    });

    if (onNavigate) {
      onNavigate('pay');
    } else if (onBack) {
      onBack();
    }
  };

  // Interpolated float transforms
  const cardFloatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const cardTilt = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '0.7deg'],
  });

  // Metallic sheen sweep transform
  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-CARD_WIDTH, CARD_WIDTH * 1.5],
  });
  const sheenOpacity = sheenAnim.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 0.16, 0.12, 0],
  });

  // Dragging card scaling & shift as per Screens.html
  const cardScale = dragAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });
  const cardDragShiftY = dragAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });

  // Entrance transforms
  const topStageOpacity = entranceAnim;
  const topStageTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
  });
  const sheetTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [32, 0],
  });

  // Dynamic keyboard responsive transforms (smoothly shifts upward when keypad appears)
  const cardKeyboardScale = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.78],
  });
  const cardKeyboardShiftY = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -32],
  });
  const sheetKeyboardShiftY = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -20],
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: keyboardHeight > 0 ? keyboardHeight + 140 : 40,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        bounces={true}
      >
        {/* ── 1. UPPER OBSIDIAN STAGE WITH AMBIENT VIOLET GLOW ── */}
        <Animated.View
          style={[
            styles.topBlackStage,
            {
              paddingTop: topPadding,
              opacity: topStageOpacity,
              transform: [{ translateY: topStageTranslateY }],
            },
          ]}
        >
          {/* Seamless ambient purple glow matching HomeScreen & luxury fintech palette */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#09090B',
                overflow: 'hidden',
                ...(Platform.OS === 'web'
                  ? {
                      backgroundImage:
                        'radial-gradient(ellipse 105% 90% at 52% 5%, rgba(40, 24, 61, 0.78) 0%, rgba(33, 22, 49, 0.68) 30%, rgba(27, 20, 39, 0.42) 55%, rgba(9, 9, 11, 0.12) 78%, rgba(9, 9, 11, 0) 100%)',
                      backgroundRepeat: 'no-repeat',
                      backgroundSize: '100% 100%',
                    }
                  : {}),
              } as any,
            ]}
            pointerEvents="none"
          >
            {Platform.OS !== 'web' && (
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient
                    id="addCardAmbientPurpleGlow"
                    cx="52%"
                    cy="5%"
                    rx="105%"
                    ry="90%"
                    r="105%"
                    fx="52%"
                    fy="5%"
                  >
                    <Stop offset="0%" stopColor="#28183D" stopOpacity={0.78} />
                    <Stop offset="30%" stopColor="#211631" stopOpacity={0.68} />
                    <Stop offset="55%" stopColor="#1B1427" stopOpacity={0.42} />
                    <Stop offset="78%" stopColor="#09090B" stopOpacity={0.12} />
                    <Stop offset="100%" stopColor="#09090B" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#addCardAmbientPurpleGlow)" />
              </Svg>
            )}
          </View>

          {/* Top Bar: Back Button & Centered Title (No SSL pill) */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.75}>
              <CikkaIcon name="ChevronLeft" size={18} color="#ffffff" />
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>

            <Text style={styles.stageTitle}>Link Credit Card</Text>

            {/* Balancing right spacer matching backBtn width */}
            <View style={styles.topBarSpacer} />
          </View>

          {/* ── 2. REAL-LIFE ID-1 RECTANGLE CREDIT CARD (1.586 : 1 RATIO) ── */}
          <Animated.View
            style={[
              styles.cardWrapper,
              {
                transform: [
                  { scale: cardKeyboardScale },
                  { translateY: cardKeyboardShiftY },
                ],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.liveCard,
                {
                  width: CARD_WIDTH,
                  height: CARD_HEIGHT,
                  transform: [
                    { translateY: Animated.add(cardFloatY, cardDragShiftY) },
                    { rotateZ: cardTilt },
                    { scale: cardScale },
                  ],
                },
              ]}
            >
              {/* Stealth Brushed Titanium Surface */}
              <LinearGradient
                colors={['#1c1c24', '#0f0f14', '#181820']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.cardAmbientGlowTopRight} pointerEvents="none" />
              <View style={styles.cardAmbientRadial} pointerEvents="none" />

              {/* Dynamic Metallic Sheen Sweep */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.cardSheenSweep,
                  {
                    opacity: sheenOpacity,
                    transform: [{ translateX: sheenTranslateX }, { skewX: '-20deg' }],
                  },
                ]}
              />

              {/* Row 1: Selected Bank Logo + Bank Name + Contactless Wave */}
              <View style={styles.cardRow1}>
                <View style={styles.cardBankWrap}>
                  <View style={styles.cardLogoBox}>{selectedBank.logoComponent}</View>
                  <Text style={styles.cardBankName} numberOfLines={1}>
                    {selectedBank.name}
                  </Text>
                </View>

                {/* Contactless Wave 3-Arc SVG */}
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={2}>
                  <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                  <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                  <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                </Svg>
              </View>

              {/* Row 2: Authentic EMV Brass Smart Chip */}
              <View style={styles.cardChipRow}>
                <LinearGradient
                  colors={['#f5dfa3', '#d4af37', '#9c7810']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.emvChip}
                >
                  <View style={styles.chipInner}>
                    <View style={styles.chipLineH} />
                    <View style={styles.chipLineV1} />
                    <View style={styles.chipLineV2} />
                    <View style={styles.chipCenterCircle} />
                  </View>
                </LinearGradient>
              </View>

              {/* Row 3: Embossed Monospace Card Number */}
              <View style={styles.cardNumberRow}>
                <Text style={styles.cardNumberText}>
                  •••• •••• •••• {last4 ? last4.padEnd(4, '•').slice(0, 4) : '4820'}
                </Text>
              </View>

              {/* Row 4: Cardholder, Expiry Date & Network Badge */}
              <View style={styles.cardRow4}>
                <View style={styles.cardMetaBlock}>
                  <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                  <Text style={styles.cardMetaValue} numberOfLines={1}>
                    {cardholder ? cardholder.toUpperCase() : 'CIKKA MEMBER'}
                  </Text>
                </View>

                <View style={styles.cardMetaBlockCenter}>
                  <Text style={styles.cardMetaLabel}>EXPIRES</Text>
                  <Text style={styles.cardMetaValue}>{expiry || '12/28'}</Text>
                </View>

                {/* Network Badge */}
                <View style={styles.cardNetworkWrap}>
                  {selectedBank.network === 'MASTERCARD' ? (
                    <Svg width={30} height={20} viewBox="0 0 32 20">
                      <Circle cx="10" cy="10" r="10" fill="#EB001B" />
                      <Circle cx="22" cy="10" r="10" fill="#F79E1B" fillOpacity={0.88} />
                    </Svg>
                  ) : (
                    <Text
                      style={[
                        styles.cardNetworkText,
                        selectedBank.network === 'VISA' && styles.networkVisa,
                        selectedBank.network === 'RUPAY' && styles.networkRupay,
                        selectedBank.network === 'AMEX' && styles.networkAmex,
                      ]}
                    >
                      {selectedBank.network}
                    </Text>
                  )}
                </View>
              </View>
            </Animated.View>
          </Animated.View>
        </Animated.View>

        {/* ── 3. LOWER 50px CURVED WHITE CANVAS SHEET ── */}
        <Animated.View
          style={[
            styles.whiteSheet,
            {
              transform: [{ translateY: Animated.add(sheetTranslateY, sheetKeyboardShiftY) }],
            },
          ]}
        >
          {/* Sheet Interactive Drag Handle (Drag up to 80% / down to 65% per Screens.html) */}
          <View {...panResponder.panHandlers} style={styles.sheetDragHandleWrap}>
            <View style={styles.sheetDragHandleBar} />
          </View>

          {/* Sheet Header Bar */}
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Card Credentials</Text>
            <TouchableOpacity onPress={onBack} style={styles.closeBtn} activeOpacity={0.7}>
              <CikkaIcon name="X" size={16} color="#64748b" />
            </TouchableOpacity>
          </View>

          {/* Form Fields Stack */}
          <View style={styles.formStack}>
            {/* 1. Bank Issuer Selector Button */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>SELECT BANK ISSUER</Text>
              <TouchableOpacity
                style={styles.bankPickerBtn}
                onPress={() => setShowBankPicker(true)}
                activeOpacity={0.85}
              >
                <View style={styles.bankPickerLeft}>
                  <View style={styles.bankPickerLogoBox}>{selectedBank.logoComponent}</View>
                  <Text style={styles.bankPickerName} numberOfLines={1}>
                    {selectedBank.name}
                  </Text>
                </View>
                <View style={styles.bankPickerRight}>
                  <Text style={styles.changeText}>Change</Text>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="6 9 12 15 18 9" />
                  </Svg>
                </View>
              </TouchableOpacity>
            </View>

            {/* 2. Last 4 Digits of Card */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>LAST 4 DIGITS OF CARD</Text>
              <View style={styles.maskedInputBox}>
                <Text style={styles.dotsMask}>•••• •••• ••••</Text>
                <TextInput
                  style={styles.last4TextInput}
                  value={last4}
                  onChangeText={handleLast4Change}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="4820"
                  placeholderTextColor="#94a3b8"
                  returnKeyType="next"
                  onSubmitEditing={() => expiryRef.current?.focus()}
                  onFocus={() => handleInputFocus(240)}
                />
              </View>
            </View>

            {/* 3. Expiry Date & CVV (Side by Side Grid) */}
            <View style={styles.rowGrid}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>EXPIRY DATE</Text>
                <TextInput
                  ref={expiryRef}
                  style={styles.standardInput}
                  value={expiry}
                  onChangeText={handleExpiryChange}
                  keyboardType="number-pad"
                  maxLength={5}
                  placeholder="MM/YY"
                  placeholderTextColor="#94a3b8"
                  returnKeyType="next"
                  onSubmitEditing={() => cvvRef.current?.focus()}
                  onFocus={() => handleInputFocus(310)}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>CVV</Text>
                <TextInput
                  ref={cvvRef}
                  style={[styles.standardInput, styles.cvvInput]}
                  value={cvv}
                  onChangeText={handleCvvChange}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry
                  placeholder="•••"
                  placeholderTextColor="#94a3b8"
                  returnKeyType="next"
                  onSubmitEditing={() => cardholderRef.current?.focus()}
                  onFocus={() => handleInputFocus(310)}
                />
              </View>
            </View>

            {/* 4. Cardholder Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>CARDHOLDER NAME</Text>
              <TextInput
                ref={cardholderRef}
                style={styles.standardInput}
                value={cardholder}
                onChangeText={(v) => setCardholder(v.toUpperCase())}
                placeholder="NAME ON CARD"
                placeholderTextColor="#94a3b8"
                autoCapitalize="characters"
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                onFocus={() => handleInputFocus(400)}
              />
            </View>

            {/* 5. Link Card & Fetch Bills Button */}
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              activeOpacity={0.88}
            >
              <Text style={styles.submitBtnText}>Link Card &amp; Fetch Bills</Text>
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="5" y1="12" x2="19" y2="12" />
                <Polyline points="12 5 19 12 12 19" />
              </Svg>
            </TouchableOpacity>

            {/* Subtle Security Guarantee Badge */}
            <View style={styles.safeguardRow}>
              <View style={styles.safeguardDot} />
              <Text style={styles.safeguardText}>
                Encrypted via 256-Bit SSL • Verified Bank API
              </Text>
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* ── 4. BANK PICKER BOTTOM SHEET MODAL ── */}
      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank.id}
        onSelectBank={setSelectedBank}
        onClose={() => setShowBankPicker(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#09090B',
  },

  /* ── Upper Black Stage ── */
  topBlackStage: {
    width: '100%',
    backgroundColor: '#09090B',
    paddingHorizontal: 20,
    paddingBottom: 24,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingRight: 10,
    minWidth: 64,
  },
  backBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  stageTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  topBarSpacer: {
    minWidth: 64,
  },

  /* ── 3D Live Titanium Credit Card ── */
  cardWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  liveCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.65,
    shadowRadius: 32,
    elevation: 12,
  },
  cardAmbientGlowTopRight: {
    position: 'absolute',
    top: -48,
    right: -48,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  cardAmbientRadial: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  sheetDragHandleWrap: {
    width: '100%',
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  sheetDragHandleBar: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: '#cbd5e1',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 10,
  },
  cardLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 3,
  },
  cardBankName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },

  /* EMV Smart Chip */
  cardChipRow: {
    marginVertical: 2,
    zIndex: 10,
  },
  emvChip: {
    width: 36,
    height: 27,
    borderRadius: 5,
    padding: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 5,
  },
  chipInner: {
    flex: 1,
    borderRadius: 3.5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV1: {
    position: 'absolute',
    left: '32%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV2: {
    position: 'absolute',
    right: '32%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipCenterCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
  },

  /* Embossed Number */
  cardNumberRow: {
    marginVertical: 3,
    zIndex: 10,
  },
  cardNumberText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16.5,
    color: '#ffffff',
    letterSpacing: 3.5,
    textShadowColor: 'rgba(0, 0, 0, 0.85)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  /* Bottom Row 4 */
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  cardMetaBlock: {
    flex: 1,
  },
  cardMetaBlockCenter: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  cardMetaLabel: {
    fontSize: 7.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cardMetaValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11.5,
    color: '#ffffff',
    letterSpacing: 1.2,
  },
  cardNetworkWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  cardNetworkText: {
    fontSize: 14.5,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#ffffff',
    letterSpacing: 0.8,
  },
  networkVisa: {
    color: '#60a5fa',
  },
  networkRupay: {
    color: '#34d399',
  },
  networkAmex: {
    color: '#38bdf8',
  },

  /* ── Lower 50px Curved White Sheet ── */
  whiteSheet: {
    width: '100%',
    flex: 1,
    minHeight: SCREEN_HEIGHT * 0.65,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 16,
  },
  sheetHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 2,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Form Stack */
  formStack: {
    width: '100%',
    gap: 14,
  },
  inputGroup: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
    paddingLeft: 2,
  },

  /* Bank Picker Button */
  bankPickerBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: '#f1f3f7',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    paddingRight: 10,
  },
  bankPickerLogoBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  bankPickerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  bankPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  changeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#94a3b8',
  },

  /* Masked Last 4 Input */
  maskedInputBox: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.07)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dotsMask: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
    color: '#94a3b8',
    letterSpacing: 2,
  },
  last4TextInput: {
    flex: 1,
    height: '100%',
    fontSize: 15.5,
    color: '#09090b',
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
  },

  /* Grid Row */
  rowGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  standardInput: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.07)',
    fontSize: 14,
    fontWeight: '700',
    color: '#09090b',
  },
  cvvInput: {
    letterSpacing: 4,
    fontSize: 16,
  },

  /* Submit CTA Button */
  submitBtn: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 6,
  },
  submitBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },

  /* Safeguard row */
  safeguardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
    paddingBottom: 20,
  },
  safeguardDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#10b981',
  },
  safeguardText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94a3b8',
  },
});
