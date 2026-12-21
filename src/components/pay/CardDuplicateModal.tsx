import { BANK_IMAGE_MAP, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Vibration,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Svg, { Path } from 'react-native-svg';

export interface CardDuplicateModalProps {
  visible: boolean;
  onClose: () => void;
  bankName?: string;
  bankId?: string;
  last4?: string;
  type?: 'duplicate' | 'not_found';
  title?: string;
  subtitle?: string;
  buttonText?: string;
  showErrorBadge?: boolean;
}

export const CardDuplicateModal: React.FC<CardDuplicateModalProps> = ({
  visible,
  onClose,
  bankName,
  bankId,
  last4,
  type = 'duplicate',
  title,
  subtitle,
  buttonText,
  showErrorBadge = true,
}) => {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Detect tablets/iPads by shortest viewport dimension so all phones remain untouched
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const scaleAnim = useState(() => new Animated.Value(0.92))[0];
  const opacityAnim = useState(() => new Animated.Value(0))[0];
  const cardSlideAnim = useState(() => new Animated.Value(125))[0];
  const sheenAnim = useState(() => new Animated.Value(0))[0];
  const badgeScaleAnim = useState(() => new Animated.Value(0))[0];
  const badgeOpacityAnim = useState(() => new Animated.Value(0))[0];
  const badgeDropAnim = useState(() => new Animated.Value(-24))[0];
  const badgeRotateAnim = useState(() => new Animated.Value(-15))[0];
  const badgeFloatAnim = useState(() => new Animated.Value(0))[0];
  const floatLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (visible) {
      try {
        Vibration.vibrate(20);
      } catch (e) { }

      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      cardSlideAnim.setValue(125);
      sheenAnim.setValue(0);
      badgeScaleAnim.setValue(0);
      badgeOpacityAnim.setValue(0);
      badgeDropAnim.setValue(-24);
      badgeRotateAnim.setValue(-15);
      badgeFloatAnim.setValue(0);
      if (floatLoopRef.current) {
        floatLoopRef.current.stop();
        floatLoopRef.current = null;
      }

      // Phase 1: White popup dialog lands first ("Card already added")
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 75,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();

      // Phase 2: Credit card smoothly glides up from behind in an unhurried, luxury speed
      const timer = setTimeout(() => {
        try {
          Vibration.vibrate(10);
        } catch (e) { }

        Animated.timing(cardSlideAnim, {
          toValue: 0,
          duration: 820,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }).start(() => {
          // Phase 3: Subtle luxury specular sheen sweep across the card
          Animated.timing(sheenAnim, {
            toValue: 1,
            duration: 650,
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            useNativeDriver: true,
          }).start();
        });
      }, 240);

      // Phase 2b: Red X badge drops in with separate bounce & rotation, then continuous floating animation
      let badgeTimer: any = null;
      if (showErrorBadge) {
        badgeTimer = setTimeout(() => {
          try {
            Vibration.vibrate(12);
          } catch (e) { }

          Animated.parallel([
            Animated.spring(badgeScaleAnim, {
              toValue: 1,
              tension: 130,
              friction: 5,
              useNativeDriver: true,
            }),
            Animated.spring(badgeDropAnim, {
              toValue: 0,
              tension: 100,
              friction: 6,
              useNativeDriver: true,
            }),
            Animated.spring(badgeRotateAnim, {
              toValue: 0,
              tension: 80,
              friction: 6.5,
              useNativeDriver: true,
            }),
            Animated.timing(badgeOpacityAnim, {
              toValue: 1,
              duration: 180,
              useNativeDriver: true,
            }),
          ]).start(() => {
            // Subtle, premium alive hovering loop
            const loop = Animated.loop(
              Animated.sequence([
                Animated.timing(badgeFloatAnim, {
                  toValue: -3,
                  duration: 1200,
                  easing: Easing.inOut(Easing.quad),
                  useNativeDriver: true,
                }),
                Animated.timing(badgeFloatAnim, {
                  toValue: 2.5,
                  duration: 1300,
                  easing: Easing.inOut(Easing.quad),
                  useNativeDriver: true,
                }),
                Animated.timing(badgeFloatAnim, {
                  toValue: 0,
                  duration: 1000,
                  easing: Easing.inOut(Easing.quad),
                  useNativeDriver: true,
                }),
              ])
            );
            floatLoopRef.current = loop;
            loop.start();
          });
        }, 400);
      }

      return () => {
        clearTimeout(timer);
        if (badgeTimer) clearTimeout(badgeTimer);
        if (floatLoopRef.current) {
          floatLoopRef.current.stop();
          floatLoopRef.current = null;
        }
      };
    }
  }, [visible, showErrorBadge]);

  if (!visible) return null;

  const cleanLast4 = (last4 || '').replace(/\D/g, '').slice(-4);
  const normalizedBankName = (bankName || '').toLowerCase().trim();
  const normalizedBankId = (bankId || '').toLowerCase().trim();

  const bankMatch = CIKKA_BANKS.find(
    (b) =>
      (normalizedBankId && b.id === normalizedBankId) ||
      (normalizedBankName && b.name.toLowerCase().includes(normalizedBankName)) ||
      (normalizedBankName && normalizedBankName.includes(b.id))
  );

  const bankLogo = bankMatch
    ? (bankMatch.logoSource || BANK_IMAGE_MAP[bankMatch.id])
    : (BANK_IMAGE_MAP[normalizedBankId] || BANK_IMAGE_MAP['sbi']);
  const bankTitle = bankMatch ? bankMatch.name : (bankName || 'SBI Card');
  const cardBgColors = bankMatch?.bgGradient || ['#1c1c24', '#0f0f14', '#181820'];

  const isNotFound = type === 'not_found';
  const displayTitle = title || (isNotFound ? 'Card does not exist' : 'Card already added');

  const defaultSubtitle = isNotFound
    ? (cleanLast4
      ? `No active credit card found with these details (•••• ${cleanLast4}). Please check your bank and card details.`
      : 'No active credit card found with these details. Please check your bank and card details.')
    : (cleanLast4
      ? `This card (•••• ${cleanLast4}) is already linked to your account.`
      : 'This card is already linked to your account.');

  const displaySubtitle = subtitle || defaultSubtitle;
  const displayButtonText = buttonText || 'Got it';

  const cardScale = cardSlideAnim.interpolate({
    inputRange: [0, 125],
    outputRange: [1, 0.94],
    extrapolate: 'clamp',
  });

  const cardOpacity = cardSlideAnim.interpolate({
    inputRange: [0, 50, 125],
    outputRange: [1, 0.75, 0],
    extrapolate: 'clamp',
  });

  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, 260],
  });

  const sheenOpacity = sheenAnim.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: [0, 0.38, 0.38, 0],
  });

  const badgeRotation = badgeRotateAnim.interpolate({
    inputRange: [-15, 0],
    outputRange: ['-18deg', '6deg'],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        {/* Blurred / Dimmed Backdrop (inModal prevents Android BlurView white flash) */}
        <CikkaBlurBackdrop
          inModal
          opacityAnim={opacityAnim}
          darkness="rgba(7, 6, 14, 0.72)"
          onPress={onClose}
        />

        {/* Modal Content Container */}
        <Animated.View
          style={[
            styles.container,
            isTablet && styles.containerTablet,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* 1. Top Emerging Real Card Replica */}
          <Animated.View
            style={[
              styles.topCardWrapper,
              isTablet && styles.topCardWrapperTablet,
              {
                opacity: cardOpacity,
                transform: [
                  { translateY: cardSlideAnim },
                  { scale: cardScale },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={cardBgColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.topCardGradient, isTablet && styles.topCardGradientTablet]}
            >
              {/* Metallic Sheen Sweep */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.cardSheenSweep,
                  {
                    opacity: sheenOpacity,
                    transform: [{ translateX: sheenTranslateX }, { skewX: '-22deg' }],
                  },
                ]}
              >
                <LinearGradient
                  colors={['transparent', 'rgba(255, 255, 255, 0.25)', 'transparent']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>

              {/* Row 1: Real Bank Logo + Bank Name + Contactless Wave */}
              <View style={styles.cardHeaderRow}>
                <View style={[styles.cardBankWrap, isTablet && styles.cardBankWrapTablet]}>
                  {bankLogo ? (
                    <View style={[styles.cardLogoBox, isTablet && styles.cardLogoBoxTablet]}>
                      <Image
                        source={bankLogo}
                        style={[styles.cardBankLogoImg, isTablet && styles.cardBankLogoImgTablet]}
                        resizeMode="contain"
                      />
                    </View>
                  ) : null}
                  <Text style={[styles.cardBankName, isTablet && styles.cardBankNameTablet]} numberOfLines={1}>
                    {bankTitle}
                  </Text>
                </View>

                {/* Contactless Waves */}
                <Svg
                  width={isTablet ? 24 : 18}
                  height={isTablet ? 24 : 18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="rgba(255,255,255,0.7)"
                  strokeWidth={2}
                  style={showErrorBadge ? { marginRight: isTablet ? 10 : 6 } : undefined}
                >
                  <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                  <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                  <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                </Svg>
              </View>

              {/* Row 2: Authentic Gold Brass EMV Smart Chip */}
              <View style={styles.cardChipRow}>
                <LinearGradient
                  colors={['#f5dfa3', '#d4af37', '#9c7810']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.emvChip, isTablet && styles.emvChipTablet]}
                >
                  <View style={styles.chipInner}>
                    <View style={styles.chipLineH} />
                    <View style={styles.chipLineV1} />
                    <View style={styles.chipLineV2} />
                    <View style={styles.chipCenterCircle} />
                  </View>
                </LinearGradient>
              </View>

              {/* Row 3: Embossed Monospace Card Digits */}
              <View style={[styles.cardNumberRow, isTablet && styles.cardNumberRowTablet]}>
                <Text style={[styles.cardNumberText, isTablet && styles.cardNumberTextTablet]}>
                  ••••  ••••  ••••  {cleanLast4 || '4616'}
                </Text>
              </View>
            </LinearGradient>

            {/* Elevated Red X Badge Floating Off Top Right Corner */}
            {showErrorBadge && (
              <Animated.View
                style={[
                  styles.cardErrorBadge,
                  isTablet && styles.cardErrorBadgeTablet,
                  {
                    opacity: badgeOpacityAnim,
                    transform: [
                      { translateY: badgeDropAnim },
                      { scale: badgeScaleAnim },
                      { rotate: badgeRotation },
                    ],
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.cardErrorBadgeInner,
                    isTablet && styles.cardErrorBadgeInnerTablet,
                    {
                      transform: [{ translateY: badgeFloatAnim }],
                    },
                  ]}
                >
                  <TouchableOpacity
                    onPress={onClose}
                    activeOpacity={0.8}
                    hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                  >
                    <LinearGradient
                      colors={['#FF453A', '#EF4444', '#B91C1C']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.cardErrorBadgeGradient, isTablet && styles.cardErrorBadgeGradientTablet]}
                    >
                      <Svg
                        width={isTablet ? 26 : 20}
                        height={isTablet ? 26 : 20}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth={3.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Path d="M18 6L6 18" />
                        <Path d="M6 6l12 12" />
                      </Svg>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>
              </Animated.View>
            )}
          </Animated.View>

          {/* 2. Pocket Envelope Backing Collar */}
          <View style={[styles.pocketCollar, isTablet && styles.pocketCollarTablet]} />

          {/* 3. Front White Sheet Pocket */}
          <View style={[styles.whiteSheet, isTablet && styles.whiteSheetTablet]}>
            <Text style={[styles.title, isTablet && styles.titleTablet]}>{displayTitle}</Text>
            <Text style={[styles.subtitle, isTablet && styles.subtitleTablet]}>{displaySubtitle}</Text>

            {/* Greyish Black Action Button */}
            <TouchableOpacity
              style={[styles.darkActionBtn, isTablet && styles.darkActionBtnTablet]}
              activeOpacity={0.85}
              onPress={onClose}
            >
              <Text style={[styles.darkActionBtnText, isTablet && styles.darkActionBtnTextTablet]}>
                {displayButtonText}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  darkWash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 5, 10, 0.65)',
  },
  container: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  topCardWrapper: {
    width: 250,
    height: 150,
    borderRadius: 20,
    zIndex: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 10,
  },
  cardErrorBadge: {
    position: 'absolute',
    top: -16,
    right: -16,
    width: 44,
    height: 44,
    borderRadius: 22,
    zIndex: 50,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  cardErrorBadgeInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  cardErrorBadgeGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 12,
  },
  topCardGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
    position: 'relative',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 70,
    zIndex: 15,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardLogoBox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  cardBankLogoImg: {
    width: 20,
    height: 20,
  },
  cardBankName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  cardChipRow: {
    marginTop: 2,
    marginBottom: 2,
  },
  emvChip: {
    width: 32,
    height: 23,
    borderRadius: 4.5,
    padding: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 2,
  },
  chipInner: {
    flex: 1,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    position: 'relative',
    overflow: 'hidden',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    transform: [{ translateY: -0.5 }],
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '33%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '33%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipCenterCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    transform: [{ translateX: -4 }, { translateY: -4 }],
  },
  cardNumberRow: {
    marginBottom: 40,
  },
  cardNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 2.2,
    opacity: 0.95,
  },
  pocketCollar: {
    width: '100%',
    height: 38,
    marginTop: -26,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#E2E8F0',
    zIndex: 2,
  },
  whiteSheet: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    marginTop: -32,
    paddingTop: 30,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    zIndex: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 16,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  darkActionBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#18181B', // Greyish black
    borderWidth: 1,
    borderColor: '#27272A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  darkActionBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  // Tablet / iPad responsive overrides (mobile styles above remain unchanged)
  containerTablet: {
    maxWidth: 440,
  },
  topCardWrapperTablet: {
    width: 344,
    height: 206,
    borderRadius: 26,
  },
  topCardGradientTablet: {
    borderRadius: 26,
    padding: 22,
  },
  cardBankWrapTablet: {
    gap: 11,
  },
  cardLogoBoxTablet: {
    width: 34,
    height: 34,
    borderRadius: 8,
  },
  cardBankLogoImgTablet: {
    width: 26,
    height: 26,
  },
  cardBankNameTablet: {
    fontSize: 17,
  },
  emvChipTablet: {
    width: 44,
    height: 32,
    borderRadius: 6,
  },
  cardNumberRowTablet: {
    marginBottom: 52,
  },
  cardNumberTextTablet: {
    fontSize: 18,
    letterSpacing: 2.8,
  },
  cardErrorBadgeTablet: {
    top: -20,
    right: -20,
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  cardErrorBadgeInnerTablet: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  cardErrorBadgeGradientTablet: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
  },
  pocketCollarTablet: {
    height: 48,
    marginTop: -34,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
  whiteSheetTablet: {
    borderRadius: 34,
    marginTop: -40,
    paddingTop: 38,
    paddingBottom: 28,
    paddingHorizontal: 28,
  },
  titleTablet: {
    fontSize: 27,
    lineHeight: 35,
    marginBottom: 10,
  },
  subtitleTablet: {
    fontSize: 18,
    lineHeight: 26,
    marginBottom: 30,
  },
  darkActionBtnTablet: {
    height: 62,
    borderRadius: 20,
  },
  darkActionBtnTextTablet: {
    fontSize: 19,
  },
});

export default CardDuplicateModal;
