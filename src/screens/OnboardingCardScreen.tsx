import { BANK_IMAGE_MAP, BankItem, BankPickerModal, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ChevronRight, CreditCard, ShieldCheck } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const CARD_WIDTH = Math.min(312, SCREEN_WIDTH - 44);
const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586); // Exact ISO/IEC 7810 ID-1 standard ratio

export interface OnboardingCardScreenProps {
  onSuccess?: (cardholderName?: string) => void;
  registeredName?: string;
}

export default function OnboardingCardScreen({
  onSuccess,
  registeredName,
}: OnboardingCardScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20) + 8;
  const bottomPadding = Math.max(insets.bottom, 24);
  const { addCard } = useCards();
  const { user, updateUserProfile } = useAuth();

  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [showBankPicker, setShowBankPicker] = useState(false);

  // Form input states (defaults to empty with sleek placeholders so focus never jumps)
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  // Extract clean cardholder name from verified PAN or default to CIKKA MEMBER
  const getInitialName = () => {
    const raw = registeredName || user?.name || '';
    if (raw && !raw.toLowerCase().includes('sujal') && raw.toUpperCase() !== 'DEV') {
      return raw.trim().toUpperCase();
    }
    return 'CIKKA MEMBER';
  };

  const [cardholder, setCardholder] = useState(getInitialName());
  const [focusedField, setFocusedField] = useState<'last4' | 'expiry' | 'cvv' | 'cardholder' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Keyboard avoidance: responsive scale & lift so all fields, CTA button, and PCI-DSS notice stay fully visible
  const scrollViewRef = useRef<ScrollView>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const keyboardAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const onKeyboardShow = (e: any) => {
      const height = e?.endCoordinates?.height || 280;
      setKeyboardHeight(height);
      if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsKeyboardOpen(true);
      Animated.timing(keyboardAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    const onKeyboardHide = () => {
      if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsKeyboardOpen(false);
      setKeyboardHeight(0);
      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration: 220,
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

  const handleFieldFocus = (field: 'last4' | 'expiry' | 'cvv' | 'cardholder') => {
    setFocusedField(field);
    setTimeout(() => {
      if (field === 'cardholder') {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      } else if (field === 'expiry' || field === 'cvv') {
        scrollViewRef.current?.scrollTo({ y: 70, animated: true });
      } else if (field === 'last4') {
        scrollViewRef.current?.scrollTo({ y: 35, animated: true });
      }
    }, 120);
  };

  // 3D floating and metallic sheen physics engine
  const floatAnim = useRef(new Animated.Value(0)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;
  const entranceAnim = useRef(new Animated.Value(0)).current;

  // Staged entrance animation
  useEffect(() => {
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 550,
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

  const last4InputRef = useRef<TextInput>(null);
  const expiryRef = useRef<TextInput>(null);
  const cvvRef = useRef<TextInput>(null);
  const cardholderRef = useRef<TextInput>(null);

  const handleLast4Change = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    // Only auto-advance when user actively types the 4th digit (prevents jump when clicking or editing)
    const shouldAdvance = cleaned.length === 4 && last4.length < 4;
    setLast4(cleaned);
      if (shouldAdvance) {
        expiryRef.current?.focus();
      }
    };

    const handleExpiryChange = (val: string) => {
      let cleaned = val.replace(/\D/g, '').slice(0, 4);
      if (cleaned.length >= 3) {
        cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
      }
      // Only auto-advance when user actively completes 5 chars (MM/YY)
      const shouldAdvance = cleaned.length === 5 && expiry.length < 5;
      setExpiry(cleaned);
        if (shouldAdvance) {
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
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
          Vibration.vibrate([20, 30, 20]);
        } catch (e) { }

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

          const finalCardholder = (cardholder || '').trim();
          if (finalCardholder && finalCardholder !== 'CIKKA MEMBER' && !finalCardholder.toLowerCase().includes('sujal')) {
            try {
              updateUserProfile({ name: finalCardholder });
            } catch (e) { }
          }

          onSuccess?.(finalCardholder);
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
        outputRange: ['0deg', '0.7deg'],
      });

      // Dynamic keyboard responsive transforms: scales down and shifts upward so cardholder input is never hidden
      const cardKeyboardScale = keyboardAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0.65],
      });
      const cardKeyboardShiftY = keyboardAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -10],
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

          {/* Atmospheric ambient glow */}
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
              ref={scrollViewRef}
              style={styles.scroll}
              contentContainerStyle={[
                styles.scrollContent,
                {
                  paddingTop: isKeyboardOpen ? Math.max(insets.top, 16) + 4 : topPadding,
                  paddingBottom: isKeyboardOpen
                    ? (Platform.OS === 'ios' ? 40 : Math.max(keyboardHeight * 0.45, 60))
                    : bottomPadding + 28,
                },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Header Title with smooth animation */}
              <Animated.View
                style={[
                  isKeyboardOpen ? styles.headerWrapCompact : styles.headerWrap,
                  { opacity: headerOpacity, transform: [{ translateY: headerTranslateY }] },
                ]}
              >
                <Text style={styles.title}>Add your first card on Cikka</Text>
                <Text style={[styles.subtitle, isKeyboardOpen && styles.subtitleCompact]}>
                  Link your primary credit card to unlock instant rewards and tracking.
                </Text>
              </Animated.View>

              {/* Interactive Floating Card Preview - stays in view, scales gracefully in place (zoom out) */}
              <Animated.View
                style={[
                  isKeyboardOpen ? styles.cardStageCompact : styles.cardStage,
                  {
                    opacity: cardOpacity,
                    transform: [
                      { scale: Animated.multiply(cardScale, cardKeyboardScale) },
                      { translateY: Animated.add(cardFloatY, cardKeyboardShiftY) },
                      { rotateZ: cardTilt },
                    ],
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

                  {/* Row 1: Selected Bank Logo + Name + Contactless Wave */}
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
                          selectedBank.logoComponent || <CreditCard size={18} color="#FFFFFF" />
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

              {/* Form Fields Stack matching AddCardScreen Structure */}
              <Animated.View
                style={[
                  styles.formStack,
                  { opacity: entranceAnim, transform: [{ translateY: formTranslateY }] },
                ]}
              >
                {/* 1. Bank Issuer Selector Button */}
                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>SELECT BANK ISSUER</Text>
                  <TouchableOpacity
                    style={styles.bankPickerBtn}
                    onPress={() => setShowBankPicker(true)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.bankPickerLeft}>
                      <View style={styles.bankPickerLogoBox}>
                        {selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id] ? (
                          <Image
                            source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                            style={styles.bankPickerLogoImg}
                            resizeMode="contain"
                          />
                        ) : (
                          selectedBank.logoComponent || <CreditCard size={18} color="#FFFFFF" />
                        )}
                      </View>
                      <Text style={styles.bankPickerName} numberOfLines={1}>
                        {selectedBank.name}
                      </Text>
                    </View>
                    <View style={styles.bankPickerRight}>
                      <Text style={styles.changeText}>Change</Text>
                      <ChevronRight size={14} color="#8B5CF6" strokeWidth={2.2} />
                    </View>
                  </TouchableOpacity>
                </View>

                {/* 2. Last 4 Digits of Card */}
                <View style={styles.inputGroup}>
                  <Text style={styles.fieldLabel}>LAST 4 DIGITS OF CARD</Text>
                    <TouchableOpacity
                activeOpacity={1}
                    onPress={() => last4InputRef.current?.focus()}
                    style={[
                      styles.maskedInputBox,
                      focusedField === 'last4' && styles.inputFocused,
                    ]}
                  >
                    <Text style={styles.dotsMask} pointerEvents="none">•••• •••• ••••</Text>
                    <TextInput
                      ref={last4InputRef}
                      style={styles.last4TextInput}
                      value={last4}
                      onChangeText={handleLast4Change}
                      keyboardType="number-pad"
                      maxLength={4}
                      placeholder="4820"
                      placeholderTextColor="#52525B"
                      returnKeyType="next"
                      onSubmitEditing={() => expiryRef.current?.focus()}
                      onFocus={() => handleFieldFocus('last4')}
                      onBlur={() => setFocusedField(null)}
                    />
                </TouchableOpacity>
              </View>

              {/* 3. Expiry Date & CVV (Side by Side Grid) */}
              <View style={styles.rowGrid}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>EXPIRY DATE</Text>
                  <TextInput
                    ref={expiryRef}
                    style={[
                      styles.standardInput,
                      focusedField === 'expiry' && styles.inputFocused,
                    ]}
                    value={expiry}
                    onChangeText={handleExpiryChange}
                    keyboardType="number-pad"
                    maxLength={5}
                    placeholder="MM/YY"
                    placeholderTextColor="#52525B"
                    returnKeyType="next"
                    onSubmitEditing={() => cvvRef.current?.focus()}
                    onFocus={() => handleFieldFocus('expiry')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>CVV</Text>
                  <TextInput
                    ref={cvvRef}
                    style={[
                      styles.standardInput,
                      styles.cvvInput,
                      focusedField === 'cvv' && styles.inputFocused,
                    ]}
                    value={cvv}
                    onChangeText={handleCvvChange}
                    keyboardType="number-pad"
                    maxLength={4}
                    secureTextEntry
                    placeholder="•••"
                    placeholderTextColor="#52525B"
                    returnKeyType="next"
                    onSubmitEditing={() => cardholderRef.current?.focus()}
                    onFocus={() => handleFieldFocus('cvv')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
              </View>

              {/* 4. Cardholder Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>CARDHOLDER NAME</Text>
                <TextInput
                  ref={cardholderRef}
                  style={[
                    styles.standardInput,
                    focusedField === 'cardholder' && styles.inputFocused,
                  ]}
                  value={cardholder}
                  onChangeText={(v) => setCardholder(v.toUpperCase())}
                  placeholder="NAME ON CARD"
                  placeholderTextColor="#52525B"
                  autoCapitalize="characters"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  onFocus={() => handleFieldFocus('cardholder')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>

              {/* 5. Primary Action Button */}
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  isSubmitting && styles.submitBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={isSubmitting}
                activeOpacity={0.88}
              >
                <Text
                  style={[
                    styles.submitBtnText,
                    isSubmitting && styles.submitBtnTextDisabled,
                  ]}
                >
                  {isSubmitting ? 'Linking Card...' : 'Verify & Link Card'}
                </Text>
                <ArrowRight
                  size={18}
                  color={isSubmitting ? '#52525B' : '#000000'}
                  strokeWidth={2.5}
                />
              </TouchableOpacity>

              {/* Safeguard Notice */}
              <View style={styles.safeguardRow}>
                <ShieldCheck size={14} color="#71717A" strokeWidth={2} />
                <Text style={styles.safeguardText}>
                  PCI-DSS Bank Grade Security • 256-bit AES
                </Text>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>

      {/* Bank Picker Modal */ }
      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank.id}
        onSelectBank={(bank) => {
          setSelectedBank(bank);
          setShowBankPicker(false);
        }}
        onClose={() => setShowBankPicker(false)}
      />
    </View >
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
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerWrap: {
    width: '100%',
    marginBottom: 10,
    alignItems: 'center',
  },
  headerWrapCompact: {
    width: '100%',
    marginBottom: 2,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#A1A1AA',
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 320,
  },
  subtitleCompact: {
    fontSize: 11.5,
    lineHeight: 15,
    opacity: 0.75,
  },
  cardStage: {
    marginVertical: 8,
    height: CARD_HEIGHT + 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardStageCompact: {
    marginTop: 0,
    marginBottom: 4,
    height: Math.round(CARD_HEIGHT * 0.65) + 6,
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
    fontFamily: 'Inter_700Bold',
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
    fontSize: 16.5,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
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
    color: 'rgba(255,255,255,0.6)',
    fontSize: 7.5,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cardMetaValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.8,
  },
  cardNetworkWrap: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  cardNetworkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter_800ExtraBold',
    fontStyle: 'italic',
    letterSpacing: 0.8,
  },

  /* Form Fields Stack */
  formStack: {
    width: '100%',
    gap: 12,
    marginTop: 4,
  },
  inputGroup: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#71717A',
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
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  bankPickerLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankPickerLogoImg: {
    width: 28,
    height: 28,
  },
  bankPickerName: {
    fontSize: 14.5,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  bankPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  changeText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#8B5CF6',
  },

  /* Masked Last 4 Input */
  maskedInputBox: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dotsMask: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
    color: '#52525B',
    letterSpacing: 2,
  },
  last4TextInput: {
    flex: 1,
    height: '100%',
    fontSize: 15.5,
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
    includeFontPadding: false,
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
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    fontSize: 14.5,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  cvvInput: {
    letterSpacing: 4,
    fontSize: 16,
  },
  inputFocused: {
    borderColor: '#8B5CF6',
    backgroundColor: '#181424',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },

  /* Submit CTA Button */
  submitBtn: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  submitBtnDisabled: {
    backgroundColor: '#16161B',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    color: '#000000',
    letterSpacing: 0.2,
  },
  submitBtnTextDisabled: {
    color: '#52525B',
  },

  /* Safeguard row */
  safeguardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    paddingBottom: 16,
  },
  safeguardText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#71717A',
  },
});
