import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { useCards } from '@/context/CardContext';
import { setAndroidNavBarDark } from '@/utils/navigationBar';
import { CardArtLayer, hasCardArt } from '@/components/card/LifestyleCardArt';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, CreditCard } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useNavigation } from 'expo-router';

/** Safety start if the navigator never emits transitionEnd (e.g. rendered outside a stack). */
const ENTRANCE_FALLBACK_MS = 450;

export interface CardSuccessCardDetails {
  bankName?: string;
  bankId?: string;
  last4?: string;
  cardholder?: string;
  expiry?: string;
  network?: string;
  gradient?: readonly string[];
  logoSource?: any;
}

export interface CardSuccessSplashProps {
  onComplete?: () => void;
  registeredName?: string;
  /** Card art applied once the card has landed (e.g. 'lifestyle_blue'). */
  cardArt?: string;
  /**
   * Popup mode (Add Card in Cikka Pay / Home): same animation inside a bottom sheet. No status/nav bar
   * changes, no route-transition wait (starts after `startDelayMs`), "Got it" button.
   */
  embedded?: boolean;
  /** Card to show (popup mode: the card being added may not be in the cards list yet). */
  card?: CardSuccessCardDetails;
  startDelayMs?: number;
  ctaLabel?: string;
  /** Popup texts (defaults: "Card linked and added" / "Your card is ready to earn CI Points."). */
  headline?: string;
  subheadline?: string;
  footerNote?: string;
}

export default function CardSuccessSplash({
  onComplete,
  registeredName,
  cardArt,
  embedded = false,
  card,
  startDelayMs = 400,
  ctaLabel,
  headline,
  subheadline,
  footerNote,
}: CardSuccessSplashProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const isCompactTabletHeight = isTablet && winHeight < 850;
  const cardWidth = embedded
    ? Math.min(winWidth - 72, 330)
    : isTablet
    ? (isCompactTabletHeight
        ? Math.min(440, Math.round(winWidth * 0.56))
        : Math.min(500, Math.round(winWidth * 0.68)))
    : Math.min(winWidth - 36, 356);
  const cardHeight = Math.round(cardWidth * 0.628);
  const { cards } = useCards();

  // Find the newly linked card or fallback to standard sleek defaults
  const activeCard = cards && cards.length > 0 ? cards[cards.length - 1] : null;
  const cardholderName = (
    card?.cardholder ||
    activeCard?.cardholder ||
    registeredName ||
    'CIKKA MEMBER'
  ).toUpperCase();
  const last4 = card?.last4 || activeCard?.last4 || '••••';
  const expiry = card?.expiry || activeCard?.expiry || '••/••';
  const bankName = card?.bankName || activeCard?.name || activeCard?.bankName || 'HDFC Bank';
  const bankId = (card?.bankId || activeCard?.bankType || 'hdfc').toLowerCase();
  const bankLogoSource = card?.logoSource || BANK_IMAGE_MAP[bankId];
  const network = card?.network || activeCard?.network || 'visa';

  // ── Animation Controllers ──
  // 1. Entrance vertical descent & 3D flip (slow, attractive, emerging from top)
  const entranceProgress = useState(() => new Animated.Value(0))[0];

  // 2. Card impact cushion on landing
  const impactScale = useState(() => new Animated.Value(1))[0];

  // 3. Subtle living movement (weightless float & micro-tilt)
  const floatAnim = useState(() => new Animated.Value(0))[0];

  // 4. Sequential reveals: Headline -> Subheadline -> CTA Button
  const headlineAnim = useState(() => new Animated.Value(0))[0];
  const subheadlineAnim = useState(() => new Animated.Value(0))[0];
  const buttonAnim = useState(() => new Animated.Value(0))[0];

  // 5. Card art reveal (only when a card art is given): art dissolves in with a light sweep
  const artReveal = useState(() => new Animated.Value(0))[0];
  const artSheen = useState(() => new Animated.Value(0))[0];
  const hasArt = hasCardArt(cardArt);
  const [artSurfaceVisible, setArtSurfaceVisible] = useState(false);

  useEffect(() => {
    if (!embedded) setAndroidNavBarDark();

    // Start the drop only once this screen is fully on screen (route fade + previous
    // reflecting overlay finished), so the whole descent from the top is visible.
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      startEntrance();
    };
    // Popup mode: start once the sheet has slid in (no route transition to wait for).
    const unsubscribeTransition = embedded
      ? undefined
      : (navigation as any)?.addListener?.('transitionEnd', (e: any) => {
          if (!e?.data?.closing) begin();
        });
    const fallbackTimer = setTimeout(begin, embedded ? startDelayMs : ENTRANCE_FALLBACK_MS);

    function startEntrance() {
    // Stage 1: Soft tactile sensation as card begins vertical flip descent
    try {
      Vibration.vibrate([16, 24]);
    } catch { }

    // Master Entrance Animation: Emerge from top & execute slow, attractive 3D vertical flip
    Animated.timing(entranceProgress, {
      toValue: 1,
      duration: 750,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        // Stage 2: Card has reached exact final position!
        try {
          Vibration.vibrate([18, 28]);
        } catch { }

        // Subtle card cushion settle on landing
        Animated.sequence([
          Animated.spring(impactScale, {
            toValue: 1.025,
            tension: 90,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.spring(impactScale, {
            toValue: 1.0,
            tension: 70,
            friction: 8,
            useNativeDriver: true,
          }),
        ]).start();

        // Card art: the card lands in its normal look, then the art is applied.
        if (hasArt) {
          Animated.sequence([
            Animated.delay(420),
            Animated.parallel([
              Animated.timing(artReveal, {
                toValue: 1,
                duration: 950,
                easing: Easing.bezier(0.22, 1, 0.36, 1),
                useNativeDriver: true,
              }),
              Animated.timing(artSheen, {
                toValue: 1,
                duration: 1250,
                easing: Easing.bezier(0.45, 0, 0.2, 1),
                useNativeDriver: true,
              }),
              Animated.sequence([
                Animated.spring(impactScale, { toValue: 1.03, tension: 120, friction: 7, useNativeDriver: true }),
                Animated.spring(impactScale, { toValue: 1.0, tension: 60, friction: 8, useNativeDriver: true }),
              ]),
            ]),
          ]).start();
          setTimeout(() => {
            setArtSurfaceVisible(true);
            try {
              Vibration.vibrate([10, 18]);
            } catch { }
          }, 520);
        }

        // Sequential choreography:
        // Card steady -> Card added text -> Your card is ready to earn CI points -> Enter Cikka Club button
        Animated.sequence([
          // Wait for card to settle in place
          Animated.delay(80),

          // Step 1: "Card added" headline appears
          Animated.timing(headlineAnim, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),

          // Step 2: "Your card is ready to earn CI Points." subheadline appears
          Animated.delay(60),
          Animated.timing(subheadlineAnim, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),

          // Step 3: "Enter Cikka Club →" button appears
          Animated.delay(60),
          Animated.timing(buttonAnim, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();

        // Stage 3: Subtle continuous living movement (weightless breathing float & 3D micro-tilt)
        Animated.loop(
          Animated.sequence([
            Animated.timing(floatAnim, {
              toValue: 1,
              duration: 4800,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(floatAnim, {
              toValue: 0,
              duration: 4800,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        ).start();
      }
    });
    }

    return () => {
      clearTimeout(fallbackTimer);
      if (typeof unsubscribeTransition === 'function') unsubscribeTransition();
      if (!embedded) setAndroidNavBarDark();
    };
  }, []);

  const handlePressComplete = () => {
    try {
      Vibration.vibrate(18);
    } catch { }
    onComplete?.();
  };

  // ── Interpolated Motion Values ──
  // Card emerges from above top of screen (-winHeight * 0.48) to steady position (0)
  const cardTranslateY = entranceProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [embedded ? -cardHeight * 1.9 : -winHeight * 0.48, 0],
  });

  const cardScale = entranceProgress.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.75, 0.94, 1.0],
  });

  const cardOpacity = entranceProgress.interpolate({
    inputRange: [0, 0.22, 1],
    outputRange: [0, 1, 1],
  });

  // Slow 3D Vertical Flip (rotateX around horizontal axis)
  const frontRotateX = entranceProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '0deg'],
  });

  const frontOpacity = entranceProgress.interpolate({
    inputRange: [0, 0.499, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  const backRotateX = entranceProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-180deg'],
  });

  const backOpacity = entranceProgress.interpolate({
    inputRange: [0, 0.499, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });

  // Living float & micro perspective pitch tilt
  const cardLivingFloatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });

  const cardLivingTiltX = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-2.2deg'],
  });

  // Step 1: "Card added" headline
  const headlineOpacity = headlineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const headlineTranslateY = headlineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  // Step 2: "Your card is ready to earn CI Points." subheadline
  const subheadlineOpacity = subheadlineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const subheadlineTranslateY = subheadlineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  // Step 3: "Enter Cikka Club →" button
  const buttonOpacity = buttonAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const buttonTranslateY = buttonAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [22, 0],
  });
  const buttonScale = buttonAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.0],
  });


  const isFederal =
    /federal/i.test(bankName) ||
    activeCard?.bankType === 'federal' ||
    /federal/i.test(activeCard?.name || '') ||
    /federal/i.test(activeCard?.bankName || '');

  const cardGradientColors: readonly [string, string, ...string[]] =
    isFederal
      ? ['#0d9488', '#083344', '#042f2e']
      : card?.gradient && card.gradient.length >= 2
        ? [card.gradient[0], '#18122B', card.gradient[card.gradient.length - 1]]
      : activeCard?.gradient && activeCard.gradient.length >= 2
        ? [activeCard.gradient[0], '#18122B', activeCard.gradient[1]]
        : ['#1E1D28', '#13121B', '#09080E'];

  const faceContrast = resolveCardContrast({
    artId: hasArt && artSurfaceVisible ? cardArt : undefined,
    colors: cardGradientColors,
  });
  const faceHalo = hasArt && artSurfaceVisible ? textHaloForInk(faceContrast.inkColor) : null;

  return (
    <View style={[styles.container, embedded && styles.containerEmbedded]}>
      {embedded ? null : <StatusBar barStyle="light-content" backgroundColor="#080410" />}

      {/* ── Background: Deep Velvet Obsidian Base ── */}
      <LinearGradient
        colors={['#080410', '#0C0618', '#130926', '#1A0B34', '#120824']}
        locations={[0, 0.28, 0.58, 0.86, 1.0]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* ── Layer 1: Bottom-Right Luminous Fuchsia/Magenta Aurora Glow (Static Full-Screen Diagonal) ── */}
      <LinearGradient
        colors={[
          'transparent',
          'transparent',
          'rgba(192, 132, 252, 0.03)',
          'rgba(168, 85, 247, 0.16)',
          'rgba(217, 70, 239, 0.28)',
        ]}
        locations={[0, 0.42, 0.65, 0.85, 1.0]}
        start={{ x: 0.2, y: 0.3 }}
        end={{ x: 1.0, y: 1.0 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* ── Layer 2: Bottom-Left Deep Marine Indigo Aurora Glow (Static Full-Screen Diagonal) ── */}
      <LinearGradient
        colors={[
          'transparent',
          'transparent',
          'rgba(99, 102, 241, 0.03)',
          'rgba(79, 70, 229, 0.15)',
          'rgba(67, 56, 202, 0.25)',
        ]}
        locations={[0, 0.42, 0.65, 0.85, 1.0]}
        start={{ x: 0.8, y: 0.3 }}
        end={{ x: 0.0, y: 1.0 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* ── Layer 3: Center-Bottom Electric Violet Liquid Tide (Static Full-Screen Vertical) ── */}
      <LinearGradient
        colors={[
          'transparent',
          'transparent',
          'rgba(139, 92, 246, 0.04)',
          'rgba(124, 58, 237, 0.16)',
          'rgba(91, 33, 182, 0.28)',
        ]}
        locations={[0, 0.40, 0.62, 0.84, 1.0]}
        start={{ x: 0.5, y: 0.3 }}
        end={{ x: 0.5, y: 1.0 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* ── Layer 4: Aurora Borealis Chromatic Shift Ribbon (Static Full-Screen Diagonal) ── */}
      <LinearGradient
        colors={[
          'transparent',
          'transparent',
          'rgba(56, 189, 248, 0.03)',
          'rgba(129, 140, 248, 0.12)',
          'rgba(232, 121, 249, 0.20)',
        ]}
        locations={[0, 0.46, 0.68, 0.86, 1.0]}
        start={{ x: 0.3, y: 0.4 }}
        end={{ x: 0.75, y: 1.0 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Top Subtle Velvet Obsidian Vignette */}
      <LinearGradient
        colors={['rgba(8, 4, 16, 0.85)', 'rgba(8, 4, 16, 0.35)', 'transparent']}
        locations={[0, 0.42, 0.70]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Main Center Content */}
      <View style={styles.centerContent}>
        {/* 3D Vertical Flipping Card Stage */}
        <Animated.View
          style={[
            styles.cardStageWrapper,
            isTablet && styles.cardStageWrapperTablet,
            {
              width: cardWidth,
              height: cardHeight,
              opacity: cardOpacity,
              transform: [
                { translateY: Animated.add(cardTranslateY, cardLivingFloatY) },
                { scale: Animated.multiply(cardScale, impactScale) },
              ],
            },
          ]}
        >
          {/* ── CARD BACK (Visible during first half of vertical flip) ── */}
          <Animated.View
            style={[
              styles.cardFace,
              isTablet && styles.cardFaceTablet,
              styles.cardBack,
              isTablet && styles.cardBackTablet,
              {
                width: cardWidth,
                height: cardHeight,
                opacity: backOpacity,
                transform: [
                  { perspective: 1200 },
                  { rotateX: backRotateX },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={cardGradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Magnetic Stripe */}
            <View style={[styles.magneticStripe, isTablet && styles.magneticStripeTablet]} />

            {/* Signature Panel + CVV Box + Security Hologram */}
            <View style={[styles.backMiddleRow, isTablet && styles.backMiddleRowTablet]}>
              <View style={[styles.signaturePanel, isTablet && styles.signaturePanelTablet]}>
                <View style={styles.signaturePatternLines} />
              </View>
              <View style={[styles.cvvBox, isTablet && styles.cvvBoxTablet]}>
                <Text style={[styles.cvvText, isTablet && styles.cvvTextTablet]}>•••</Text>
              </View>
              <LinearGradient
                colors={['#E5E7EB', '#9CA3AF', '#D1D5DB']}
                style={[styles.hologramBox, isTablet && styles.hologramBoxTablet]}
              />
            </View>

            {/* Back Fine Print */}
            <View style={[styles.backFinePrintWrap, isTablet && styles.backFinePrintWrapTablet]}>
              <Text style={[styles.backFinePrint, isTablet && styles.backFinePrintTablet]}>
                Authorized Signature • Not Transferable • Issued by {bankName}
              </Text>
              <Text style={[styles.backFinePrint, isTablet && styles.backFinePrintTablet]}>
                For 24/7 Concierge &amp; Customer Assistance refer to official bank channels.
              </Text>
            </View>
          </Animated.View>

          {/* ── CARD FRONT (Flips into hero position facing user) ── */}
          <Animated.View
            style={[
              styles.cardFace,
              isTablet && styles.cardFaceTablet,
              styles.cardFront,
              isTablet && styles.cardFrontTablet,
              {
                width: cardWidth,
                height: cardHeight,
                opacity: frontOpacity,
                transform: [
                  { perspective: 1200 },
                  { rotateX: frontRotateX },
                  { rotateX: cardLivingTiltX },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={cardGradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Card art: dissolves in over the base card after it lands */}
            {hasArt && (
              <Animated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    opacity: artReveal,
                    transform: [{ scale: artReveal.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }) }],
                  },
                ]}
              >
                <CardArtLayer artId={cardArt!} width={cardWidth} height={cardHeight} />
              </Animated.View>
            )}
            {hasArt && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.artSheen,
                  {
                    height: cardHeight * 1.6,
                    top: -cardHeight * 0.3,
                    opacity: artSheen.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 0.9, 0.6, 0] }),
                    transform: [
                      { translateX: artSheen.interpolate({ inputRange: [0, 1], outputRange: [-cardWidth * 0.6, cardWidth * 1.2] }) },
                      { rotate: '18deg' },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            )}

            {/* Row 1: Bank Logo + Bank Name + Contactless Waves */}
            <View style={styles.cardHeaderRow}>
              <View style={[styles.cardBankWrap, isTablet && styles.cardBankWrapTablet]}>
                {hasArt ? null : bankLogoSource ? (
                  <View style={[styles.cardBankLogoWrap, isTablet && styles.cardBankLogoWrapTablet]}>
                    <Image source={bankLogoSource} style={styles.cardBankLogoImg} resizeMode="contain" />
                  </View>
                ) : (
                  <View style={[styles.cardBankIconFallback, isTablet && styles.cardBankLogoWrapTablet]}>
                    <CreditCard size={isTablet ? 20 : 15} color={faceContrast.inkColor} />
                  </View>
                )}
                <Text
                  style={[
                    styles.cardBankTitle,
                    isTablet && styles.cardBankTitleTablet,
                    { color: faceContrast.topLeftInk },
                    faceHalo,
                  ]}
                  numberOfLines={1}
                >
                  {bankName}
                </Text>
              </View>

              {/* Contactless Wave Arcs (the card art has its own) */}
              <Animated.View style={hasArt ? { opacity: artReveal.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) } : undefined}>
              <Svg width={isTablet ? 24 : 18} height={isTablet ? 24 : 18} viewBox="0 0 24 24" fill="none" stroke={withAlpha(faceContrast.inkColor, 0.75)} strokeWidth={2}>
                <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
              </Svg>
              </Animated.View>
            </View>

            {/* Row 2: Authentic EMV Smart Chip */}
            <View style={styles.cardChipRow}>
              <LinearGradient
                colors={['#F5DFA3', '#D4AF37', '#9C7810']}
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

            {/* Row 3: Masked Card Number with Embossed Metallic Tracking */}
            <View style={styles.cardNumberRow}>
              <Text
                style={[
                  styles.cardNumberText,
                  isTablet && styles.cardNumberTextTablet,
                  { color: faceContrast.bottomLeftInk },
                  faceHalo,
                ]}
              >
                •••• •••• •••• {last4}
              </Text>
            </View>

            {/* Row 4: Cardholder Name + Expiry + Network Logo */}
            <View style={styles.cardFooterRow}>
              <View style={styles.cardMetaBlock}>
                <Text
                  style={[
                    styles.cardMetaLabel,
                    isTablet && styles.cardMetaLabelTablet,
                    { color: withAlpha(faceContrast.bottomLeftInk, 0.68) },
                    faceHalo,
                  ]}
                >
                  CARDHOLDER
                </Text>
                <Text
                  style={[
                    styles.cardMetaValue,
                    isTablet && styles.cardMetaValueTablet,
                    { color: faceContrast.bottomLeftInk },
                    faceHalo,
                  ]}
                  numberOfLines={1}
                >
                  {cardholderName}
                </Text>
              </View>

              <View style={styles.cardMetaBlock}>
                <Text
                  style={[
                    styles.cardMetaLabel,
                    isTablet && styles.cardMetaLabelTablet,
                    { color: withAlpha(faceContrast.bottomRightInk, 0.68) },
                    faceHalo,
                  ]}
                >
                  VALID THRU
                </Text>
                <Text
                  style={[
                    styles.cardMetaValue,
                    isTablet && styles.cardMetaValueTablet,
                    { color: faceContrast.bottomRightInk },
                    faceHalo,
                  ]}
                >
                  {expiry}
                </Text>
              </View>

              <View style={[styles.networkLogoContainer, isTablet && styles.networkLogoContainerTablet]}>
                
              </View>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Minimal Clean Typography with Exact Sequential Reveal */}
        <View style={styles.textWrap}>
          {/* Step 1: "Card linked and added" */}
          <Animated.View
            style={{
              opacity: headlineOpacity,
              transform: [{ translateY: headlineTranslateY }],
            }}
          >
            <Text style={[styles.headline, isTablet && !embedded && styles.headlineTablet, embedded && styles.headlineEmbedded]}>{headline || 'Card linked and added'}</Text>
          </Animated.View>

          {/* Step 2: "Your card is ready to earn CI Points." */}
          {subheadline !== '' ? (
            <Animated.View
              style={{
                opacity: subheadlineOpacity,
                transform: [{ translateY: subheadlineTranslateY }],
              }}
            >
              <Text style={[styles.subheadline, isTablet && styles.subheadlineTablet]}>
                {subheadline || 'Your card is ready to earn CI Points.'}
              </Text>
            </Animated.View>
          ) : null}
        </View>
      </View>

      {/* Step 3: Bottom Action Button */}
      <Animated.View
        style={[
          styles.footerWrap,
          {
            paddingBottom: embedded ? 18 : Math.max(insets.bottom + 18, isTablet ? 44 : 36),
            opacity: buttonOpacity,
            transform: [
              { translateY: buttonTranslateY },
              { scale: buttonScale },
            ],
          },
        ]}
      >
        {footerNote ? <Text style={styles.footerNote}>{footerNote}</Text> : null}
        <TouchableOpacity
          style={[styles.enterClubBtn, isTablet && styles.enterClubBtnTablet]}
          onPress={handlePressComplete}
          activeOpacity={0.88}
        >
          <Text style={[styles.enterClubBtnText, isTablet && styles.enterClubBtnTextTablet]}>{ctaLabel || 'Enter Cikka Club'}</Text>
          <ArrowRight size={isTablet ? 22 : 18} color="#000000" strokeWidth={2.4} />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  artSheen: {
    position: 'absolute',
    left: 0,
    width: 90,
  },
  container: {
    flex: 1,
    backgroundColor: '#080410',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  containerEmbedded: {
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  headlineEmbedded: {
    fontSize: 22,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },

  /* ── 3D Card Stage ── */
  cardStageWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 36,
  },
  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 0,
    borderColor: 'transparent',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.75,
    shadowRadius: 30,
    elevation: 18,
    backfaceVisibility: 'hidden',
  },
  cardFront: {
    paddingHorizontal: 22,
    paddingVertical: 20,
    justifyContent: 'space-between',
  },
  cardBack: {
    justifyContent: 'space-between',
    paddingVertical: 20,
  },



  /* ── Card Back Details ── */
  magneticStripe: {
    width: '100%',
    height: 42,
    backgroundColor: '#0A0A0C',
    marginTop: 4,
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  backMiddleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 10,
    marginTop: 10,
  },
  signaturePanel: {
    flex: 1,
    height: 32,
    backgroundColor: '#E4E4E7',
    borderRadius: 4,
    overflow: 'hidden',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  signaturePatternLines: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  cvvBox: {
    width: 44,
    height: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: '#D4D4D8',
  },
  cvvText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    color: '#000000',
    letterSpacing: 2,
    includeFontPadding: false,
  },
  hologramBox: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  backFinePrintWrap: {
    paddingHorizontal: 20,
    gap: 3,
  },
  backFinePrint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 7.5,
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.2,
    lineHeight: 11,
    includeFontPadding: false,
  },

  /* ── Card Front Header ── */
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 10,
  },
  cardBankLogoWrap: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 2,
  },
  cardBankLogoImg: {
    width: '100%',
    height: '100%',
  },
  cardBankIconFallback: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBankTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },

  /* ── EMV Smart Chip ── */
  cardChipRow: {
    marginVertical: 4,
    zIndex: 3,
  },
  emvChip: {
    width: 38,
    height: 28,
    borderRadius: 6,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#E6C875',
  },
  chipInner: {
    width: '100%',
    height: '100%',
    borderRadius: 3,
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.3)',
    position: 'relative',
  },
  chipLineH: {
    position: 'absolute',
    top: '48%',
    left: 0,
    right: 0,
    height: 0.7,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '32%',
    width: 0.7,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '32%',
    width: 0.7,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  chipCenterCircle: {
    position: 'absolute',
    top: '30%',
    left: '35%',
    width: '30%',
    height: '40%',
    borderRadius: 2,
    borderWidth: 0.7,
    borderColor: 'rgba(0,0,0,0.4)',
  },

  /* ── Masked Card Digits ── */
  cardNumberRow: {
    marginVertical: 6,
    zIndex: 3,
  },
  cardNumberText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#FFFFFF',
    letterSpacing: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    includeFontPadding: false,
  },

  /* ── Card Footer ── */
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  cardMetaBlock: {
    flexShrink: 1,
    marginRight: 10,
  },
  cardMetaLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8,
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 0.8,
    marginBottom: 2,
    includeFontPadding: false,
  },
  cardMetaValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    color: '#FFFFFF',
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  networkLogoContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    height: 22,
  },
  visaText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 16,
    fontStyle: 'italic',
    color: '#FFFFFF',
    letterSpacing: 1.2,
    includeFontPadding: false,
  },
  mastercardWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mcCircle: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
  },
  rupayWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rupayText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 12.5,
    color: '#FFFFFF',
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  amexWrap: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#002663',
  },
  amexText: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 10,
    color: '#FFFFFF',
    includeFontPadding: false,
  },

  /* ── Clean Typography ── */
  textWrap: {
    alignItems: 'center',
  },
  headline: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 8,
    includeFontPadding: false,
  },
  subheadline: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14.5,
    color: '#9CA3AF',
    letterSpacing: -0.1,
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 21,
    includeFontPadding: false,
  },

  /* ── Bottom CTA Button ── */
  footerWrap: {
    width: '100%',
    alignItems: 'center',
  },
  footerNote: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 300,
    marginBottom: 12,
    includeFontPadding: false,
  },
  enterClubBtn: {
    width: '100%',
    height: 52,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  enterClubBtnText: {
    fontFamily: 'Inter_700Bold',
    color: '#000000',
    fontSize: 15,
    letterSpacing: 0.1,
    includeFontPadding: false,
  },
  // Tablet / iPad only styles (leave phone screens unchanged)
  cardStageWrapperTablet: {
    marginBottom: 46,
  },
  cardFaceTablet: {
    borderRadius: 26,
  },
  cardFrontTablet: {
    paddingHorizontal: 30,
    paddingVertical: 26,
  },
  cardBackTablet: {
    paddingVertical: 26,
  },
  magneticStripeTablet: {
    height: 54,
  },
  backMiddleRowTablet: {
    paddingHorizontal: 28,
    gap: 14,
  },
  signaturePanelTablet: {
    height: 42,
  },
  cvvBoxTablet: {
    width: 58,
    height: 42,
  },
  cvvTextTablet: {
    fontSize: 15,
  },
  hologramBoxTablet: {
    width: 42,
    height: 42,
    borderRadius: 8,
  },
  backFinePrintWrapTablet: {
    paddingHorizontal: 28,
    gap: 4,
  },
  backFinePrintTablet: {
    fontSize: 10,
    lineHeight: 14,
  },
  cardBankWrapTablet: {
    gap: 12,
  },
  cardBankLogoWrapTablet: {
    width: 36,
    height: 36,
    borderRadius: 9,
  },
  cardBankTitleTablet: {
    fontSize: 20,
  },
  emvChipTablet: {
    width: 52,
    height: 38,
    borderRadius: 8,
    padding: 4,
  },
  cardNumberTextTablet: {
    fontSize: 25,
    letterSpacing: 4,
  },
  cardMetaLabelTablet: {
    fontSize: 10.5,
    letterSpacing: 1.1,
    marginBottom: 4,
  },
  cardMetaValueTablet: {
    fontSize: 16,
  },
  networkLogoContainerTablet: {
    height: 30,
  },
  visaTextTablet: {
    fontSize: 22,
  },
  mcCircleTablet: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  rupayTextTablet: {
    fontSize: 17,
  },
  amexTextTablet: {
    fontSize: 13,
  },
  headlineTablet: {
    fontSize: 34,
    marginBottom: 12,
  },
  subheadlineTablet: {
    fontSize: 18.5,
    maxWidth: 440,
    lineHeight: 27,
  },
  enterClubBtnTablet: {
    maxWidth: 480,
    height: 62,
    borderRadius: 18,
    gap: 10,
  },
  enterClubBtnTextTablet: {
    fontSize: 18,
  },
});
