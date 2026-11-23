import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Vibration,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { BANK_IMAGE_MAP, CIKKA_BANKS } from '@/components/home/BankPickerModal';

export interface CardDuplicateModalProps {
  visible: boolean;
  onClose: () => void;
  bankName?: string;
  bankId?: string;
  last4?: string;
}

export const CardDuplicateModal: React.FC<CardDuplicateModalProps> = ({
  visible,
  onClose,
  bankName,
  bankId,
  last4,
}) => {
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const cardSlideAnim = useRef(new Animated.Value(125)).current;
  const sheenAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      try {
        Vibration.vibrate(20);
      } catch (e) { }

      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      cardSlideAnim.setValue(125);
      sheenAnim.setValue(0);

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

return () => clearTimeout(timer);
    }
  }, [visible]);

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

const subtitle = cleanLast4
  ? `This card (•••• ${cleanLast4}) is already linked to your account.`
  : 'This card is already linked to your account.';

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

return (
  <Modal
    visible={visible}
    transparent
    animationType="none"
    onRequestClose={onClose}
    statusBarTranslucent
  >
    <View style={styles.overlay}>
      {/* Blurred Dim Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={StyleSheet.absoluteFill}>
          <BlurView
            intensity={Platform.OS === 'ios' ? 45 : 30}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.darkWash} />
        </View>
      </TouchableWithoutFeedback>

      {/* Modal Content Container */}
      <Animated.View
        style={[
          styles.container,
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
            style={styles.topCardGradient}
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
              <View style={styles.cardBankWrap}>
                {bankLogo ? (
                  <View style={styles.cardLogoBox}>
                    <Image
                      source={bankLogo}
                      style={styles.cardBankLogoImg}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}
                <Text style={styles.cardBankName} numberOfLines={1}>
                  {bankTitle}
                </Text>
              </View>

              {/* Contactless Waves */}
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

            {/* Row 2: Authentic Gold Brass EMV Smart Chip */}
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

            {/* Row 3: Embossed Monospace Card Digits */}
            <View style={styles.cardNumberRow}>
              <Text style={styles.cardNumberText}>
                ••••  ••••  ••••  {cleanLast4 || '4616'}
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* 2. Pocket Envelope Backing Collar */}
        <View style={styles.pocketCollar} />

        {/* 3. Front White Sheet Pocket */}
        <View style={styles.whiteSheet}>
          <Text style={styles.title}>Card already added</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {/* Greyish Black Action Button */}
          <TouchableOpacity
            style={styles.darkActionBtn}
            activeOpacity={0.85}
            onPress={onClose}
          >
            <Text style={styles.darkActionBtnText}>Got it</Text>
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
});

export default CardDuplicateModal;
