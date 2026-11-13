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
  StatusBar,
  Keyboard,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Path, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { BankItem, CIKKA_BANKS, BankPickerModal, BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { useCards } from '@/context/CardContext';
import { useAuth } from '@/context/AuthContext';
import { ChevronRight, CreditCard, ShieldCheck } from 'lucide-react-native';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const CARD_WIDTH = Math.min(312, SCREEN_WIDTH - 44);
const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586); // Exact ISO/IEC 7810 ID-1 standard ratio

export interface OnboardingCardScreenProps {
  onSuccess?: () => void;
  onSkip?: () => void;
  registeredName?: string;
}

export default function OnboardingCardScreen({
  onSuccess,
  onSkip,
  registeredName,
}: OnboardingCardScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20) + 12;
  const bottomPadding = Math.max(insets.bottom, 24);
  const { addCard } = useCards();
  const { user } = useAuth();

  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [showBankPicker, setShowBankPicker] = useState(false);

  // Form input states
  const [last4, setLast4] = useState('4820');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('');

  // Extract clean cardholder name from verified PAN
  const getInitialName = () => {
    const raw = registeredName || user?.name || '';
    if (!raw || raw.toLowerCase().includes('sujal') || raw.toUpperCase() === 'DEV') {
      return 'CIKKA MEMBER';
    }
    return raw.trim().toUpperCase();
  };

  const [cardholder, setCardholder] = useState(getInitialName());
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 3D floating and metallic sheen physics engine
  const floatAnim = useRef(new Animated.Value(0)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;
  const entranceAnim = useRef(new Animated.Value(0)).current;

  // Staged entrance animation
  useEffect(() => {
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 650,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();

    // Subtle 3D float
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

    // Metallic sheen sweep
    Animated.loop(
      Animated.sequence([
        Animated.delay(1200),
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

  const expiryRef = useRef<TextInput>(null);
  const cvvRef = useRef<TextInput>(null);
  const cardholderRef = useRef<TextInput>(null);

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
    if (cleaned.length >= 3) {
      cardholderRef.current?.focus();
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      Vibration.vibrate([20, 30, 20]);
    } catch (e) {}

    try {
      await addCard({
        name: selectedBank.name,
        bankName: selectedBank.name,
        last4: last4 || '4820',
        expiry: expiry || '12/28',
        cardholder: (cardholder || 'CIKKA MEMBER').toUpperCase(),
        network: (selectedBank.network.toLowerCase() as any) || 'visa',
        gradient: [selectedBank.bgGradient[0], selectedBank.bgGradient[2]],
        color: selectedBank.bgGradient[1],
        bankType: (selectedBank.id as any) || 'other',
      });

      onSuccess?.();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Interpolated float transforms
  const cardFloatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const cardTilt = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '0.8deg'],
  });

  // Metallic sheen sweep
  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-CARD_WIDTH, CARD_WIDTH * 1.5],
  });
  const sheenOpacity = sheenAnim.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 0.16, 0.12, 0],
  });

  const headerOpacity = entranceAnim;
  const headerTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
  });

  const cardOpacity = entranceAnim;
  const cardScale = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.93, 1],
  });

  const formTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Ambient background glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="bgGlow"
              cx="50%"
              cy="15%"
              rx="90%"
              ry="70%"
              r="90%"
              fx="50%"
              fy="15%"
            >
              <Stop offset="0%" stopColor="#1E1430" stopOpacity={0.7} />
              <Stop offset="50%" stopColor="#110D1D" stopOpacity={0.4} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#bgGlow)" />
        </Svg>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: topPadding, paddingBottom: bottomPadding },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Title with smooth animation */}
          <Animated.View
            style={[
              styles.headerWrap,
              { opacity: headerOpacity, transform: [{ translateY: headerTranslateY }] },
            ]}
          >
            <Text style={styles.title}>Add your first card on Cikka</Text>
            <Text style={styles.subtitle}>
              Link your primary credit card to unlock instant rewards and tracking.
            </Text>
          </Animated.View>

          {/* Interactive Floating Card Preview */}
          <Animated.View
            style={[
              styles.cardStage,
              {
                opacity: cardOpacity,
                transform: [{ scale: cardScale }, { translateY: cardFloatY }, { rotateZ: cardTilt }],
              },
            ]}
          >
            <View style={[styles.liveCard, { width: CARD_WIDTH, height: CARD_HEIGHT }]}>
              {/* Dynamic Bank Gradient Surface */}
              <LinearGradient
                colors={selectedBank.bgGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Dynamic Metallic Sheen */}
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

              {/* Row 1: Selected Bank Logo + Name */}
              <View style={styles.cardRow1}>
                <View style={styles.cardBankWrap}>
                  <View style={styles.cardLogoBox}>
                    {selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id] ? (
                      <Image
                        source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                        style={styles.cardLogoImg}
                        resizeMode="contain"
                      />
                    ) : (
                      selectedBank.logoComponent || <CreditCard size={20} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={styles.cardBankName} numberOfLines={1}>
                    {selectedBank.name}
                  </Text>
                </View>

                {/* Contactless Wave 3-Arc SVG */}
                <Svg
                  width={18}
                  height={18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="rgba(255,255,255,0.7)"
                  strokeWidth={2}
                >
                  <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                  <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                  <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                </Svg>
              </View>

              {/* Row 2: Authentic EMV Smart Chip */}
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

              {/* Row 3: Masked Card Number */}
              <View style={styles.cardNumberRow}>
                <Text style={styles.cardNumberText}>
                  •••• •••• •••• {last4 ? last4.padEnd(4, '•').slice(0, 4) : '4820'}
                </Text>
              </View>

              {/* Row 4: Cardholder & Expiry */}
              <View style={styles.cardRow4}>
                <View style={styles.cardMetaBlock}>
                  <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                  <Text style={styles.cardMetaValue} numberOfLines={1}>
                    {cardholder || 'CIKKA MEMBER'}
                  </Text>
                </View>

                <View style={styles.cardMetaBlockCenter}>
                  <Text style={styles.cardMetaLabel}>EXPIRES</Text>
                  <Text style={styles.cardMetaValue}>{expiry || '12/28'}</Text>
                </View>

                {/* Network Badge */}
                <View style={styles.cardNetworkWrap}>
                  {selectedBank.network === 'MASTERCARD' ? (
                    <Svg width={28} height={18} viewBox="0 0 32 20">
                      <Circle cx="10" cy="10" r="10" fill="#EB001B" />
                      <Circle cx="22" cy="10" r="10" fill="#F79E1B" fillOpacity={0.88} />
                    </Svg>
                  ) : (
                    <Text style={styles.cardNetworkText}>{selectedBank.network}</Text>
                  )}
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Form Fields in Minimal Dark Glass */}
          <Animated.View
            style={[
              styles.formCard,
              { opacity: entranceAnim, transform: [{ translateY: formTranslateY }] },
            ]}
          >
            {/* Bank Selector Button */}
            <TouchableOpacity
              style={styles.bankSelectRow}
              onPress={() => setShowBankPicker(true)}
              activeOpacity={0.75}
            >
              <View style={styles.bankSelectLeft}>
                <View style={styles.bankSelectLogoBox}>
                  {selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id] ? (
                    <Image
                      source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                      style={styles.bankSelectLogoImg}
                      resizeMode="contain"
                    />
                  ) : (
                    selectedBank.logoComponent || <CreditCard size={18} color="#FFFFFF" />
                  )}
                </View>
                <View>
                  <Text style={styles.inputLabel}>ISSUING BANK</Text>
                  <Text style={styles.bankSelectName}>{selectedBank.name}</Text>
                </View>
              </View>
              <ChevronRight size={18} color="#71717A" strokeWidth={2} />
            </TouchableOpacity>

            {/* Card Inputs Row */}
            <View style={styles.inputsRow}>
              {/* Last 4 Digits */}
              <View style={[styles.inputBox, { flex: 1 }]}>
                <Text style={styles.inputLabel}>LAST 4 DIGITS</Text>
                <TextInput
                  style={styles.textInput}
                  value={last4}
                  onChangeText={handleLast4Change}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="4820"
                  placeholderTextColor="#52525B"
                />
              </View>

              {/* Expiry */}
              <View style={[styles.inputBox, { flex: 1 }]}>
                <Text style={styles.inputLabel}>EXPIRY</Text>
                <TextInput
                  ref={expiryRef}
                  style={styles.textInput}
                  value={expiry}
                  onChangeText={handleExpiryChange}
                  keyboardType="number-pad"
                  maxLength={5}
                  placeholder="MM/YY"
                  placeholderTextColor="#52525B"
                />
              </View>

              {/* CVV (Optional) */}
              <View style={[styles.inputBox, { flex: 0.8 }]}>
                <Text style={styles.inputLabel}>CVV</Text>
                <TextInput
                  ref={cvvRef}
                  style={styles.textInput}
                  value={cvv}
                  onChangeText={handleCvvChange}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={4}
                  placeholder="•••"
                  placeholderTextColor="#52525B"
                />
              </View>
            </View>

            {/* Cardholder Name */}
            <View style={styles.inputBoxFull}>
              <Text style={styles.inputLabel}>NAME ON CARD (FROM PAN)</Text>
              <TextInput
                ref={cardholderRef}
                style={styles.textInput}
                value={cardholder}
                onChangeText={(val) => setCardholder(val.toUpperCase())}
                autoCapitalize="characters"
                placeholder="NAME ON CARD"
                placeholderTextColor="#52525B"
              />
            </View>

            {/* Encrypted Notice */}
            <View style={styles.securityNotice}>
              <ShieldCheck size={14} color="#A1A1AA" strokeWidth={2} />
              <Text style={styles.securityNoticeText}>
                Encrypted with 256-bit AES standard. Cikka never stores full CVV.
              </Text>
            </View>

            {/* Primary Action Button */}
            <TouchableOpacity
              style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.88}
            >
              <Text style={styles.submitBtnText}>
                {isSubmitting ? 'Linking Card...' : 'Verify & Link Card'}
              </Text>
            </TouchableOpacity>

            {/* Discreet Skip Button */}
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={onSkip}
              activeOpacity={0.7}
              disabled={isSubmitting}
            >
              <Text style={styles.skipBtnText}>I'll do this later</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bank Picker Modal */}
      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank.id}
        onSelectBank={(bank) => {
          setSelectedBank(bank);
          setShowBankPicker(false);
        }}
        onClose={() => setShowBankPicker(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  headerWrap: {
    width: '100%',
    marginBottom: 20,
    alignItems: 'center',
    textAlign: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    color: '#A1A1AA',
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 320,
  },
  cardStage: {
    marginVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCard: {
    borderRadius: 18,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  cardLogoBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLogoImg: {
    width: 26,
    height: 26,
  },
  cardBankName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
    flex: 1,
  },
  cardChipRow: {
    marginTop: 6,
    marginBottom: 6,
  },
  emvChip: {
    width: 38,
    height: 28,
    borderRadius: 5,
    padding: 2,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipInner: {
    width: '100%',
    height: '100%',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 11,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 11,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipCenterCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  cardNumberRow: {
    marginVertical: 4,
  },
  cardNumberText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '600',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cardMetaBlock: {
    flex: 1.6,
  },
  cardMetaBlockCenter: {
    flex: 0.9,
  },
  cardMetaLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  cardMetaValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  cardNetworkWrap: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  cardNetworkText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 0.8,
  },
  formCard: {
    width: '100%',
    backgroundColor: '#0F0F12',
    borderRadius: 20,
    padding: 18,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  bankSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#18181D',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  bankSelectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  bankSelectLogoBox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankSelectLogoImg: {
    width: 30,
    height: 30,
  },
  bankSelectName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  inputBox: {
    backgroundColor: '#18181D',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputBoxFull: {
    backgroundColor: '#18181D',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#71717A',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  textInput: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    padding: 0,
    margin: 0,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 8,
    paddingHorizontal: 4,
  },
  securityNoticeText: {
    flex: 1,
    color: '#71717A',
    fontSize: 10.5,
    lineHeight: 14,
  },
  submitBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  skipBtn: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  skipBtnText: {
    color: '#71717A',
    fontSize: 13,
    fontWeight: '500',
  },
});

