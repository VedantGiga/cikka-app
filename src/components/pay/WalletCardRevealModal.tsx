import { CardNetworkMark } from '@/components/card/CardNumberField';
import { CardArtLayer, hasCardArt } from '@/components/card/LifestyleCardArt';
import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { LinearGradient } from 'expo-linear-gradient';
import { CreditCard, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { buildCometPath, VelvetAuroraBackdrop } from './ReflectingAnimationModal';

export interface WalletRevealCardDetails {
  bankId?: string;
  bankName?: string;
  last4?: string;
  cardholder?: string;
  expiry?: string;
  network?: string;
  bgGradient?: readonly string[];
  logoSource?: any;
  /** Card art id (test cards) — applied to the card inside the popup. */
  artId?: string;
}

export interface WalletCardRevealModalProps {
  visible: boolean;
  cardDetails?: WalletRevealCardDetails;
  onGotIt?: () => void;
  onAnimationComplete?: () => void;
}

const PHASE1_GO_BACK_MS = 3100;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function seg(t: number, a: number, b: number): number {
  return clamp01((t - a) / (b - a));
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

interface OrbPhaseFrame {
  cardOpacity: number;
  cardRotateDeg: number;
  cardScale: number;
  cardShiftY: number;
  orbOpacity: number;
  orbAngleDeg: number;
  orbOrbitR: number;
  orbHeadR: number;
  orbArcSpan: number;
  orbScale: number;
}

function computeGoBackFrame(tSec: number): OrbPhaseFrame {
  // 0.00s -> 0.50s: card settles into center
  // 0.50s -> 1.55s: card tilts clockwise (0 -> 82deg) and shrinks into orb
  let cardOpacity = 0;
  let cardRotateDeg = 0;
  let cardScale = 1;
  let cardShiftY = 0;

  if (tSec < 1.6) {
    cardOpacity = 1 - easeInCubic(seg(tSec, 1.25, 1.6));
    if (tSec < 0.5) {
      const p = easeOutCubic(seg(tSec, 0, 0.5));
      cardShiftY = lerp(-14, 0, p);
      cardRotateDeg = lerp(0, -2, Math.sin(p * Math.PI));
      cardScale = lerp(0.95, 1.0, p);
    } else {
      const p = easeInCubic(seg(tSec, 0.5, 1.6));
      cardShiftY = 0;
      cardRotateDeg = lerp(0, 82, p);
      cardScale = lerp(1.0, 0.08, p);
    }
  }

  // 1.30s -> 3.05s: dual-comet yin-yang orb contracts, spins, and blooms out
  let orbOpacity = 0;
  let orbOrbitR = 24;
  let orbHeadR = 14;
  let orbArcSpan = 1.95;
  let orbScale = 1;

  if (tSec >= 1.3 && tSec <= 3.05) {
    if (tSec < 1.6) {
      orbOpacity = easeOutCubic(seg(tSec, 1.3, 1.6));
    } else if (tSec <= 2.45) {
      orbOpacity = 1;
    } else {
      orbOpacity = 1 - easeInOutCubic(seg(tSec, 2.45, 3.0));
    }

    if (tSec < 1.85) {
      const p = easeOutCubic(seg(tSec, 1.3, 1.85));
      orbOrbitR = lerp(42, 22, p);
      orbHeadR = lerp(24, 14, p);
      orbArcSpan = lerp(1.78, 2.02, p);
      orbScale = lerp(1.35, 1.0, p);
    } else if (tSec < 2.35) {
      const p = easeInOutCubic(seg(tSec, 1.85, 2.35));
      orbOrbitR = lerp(22, 23, p);
      orbHeadR = lerp(14, 8, p);
      orbArcSpan = lerp(2.02, 2.42, p);
      orbScale = 1;
    } else {
      const p = easeInCubic(seg(tSec, 2.35, 3.05));
      orbOrbitR = lerp(23, 52, clamp01(p * 1.3));
      orbHeadR = lerp(8, 3.8, clamp01(p * 1.2));
      orbArcSpan = lerp(2.42, 2.75, p);
      orbScale = lerp(1, 7.5, Math.pow(p, 1.6));
    }
  }

  const orbAngleDeg = -22 + (tSec - 1.3) * 320;

  return {
    cardOpacity,
    cardRotateDeg,
    cardScale,
    cardShiftY,
    orbOpacity,
    orbAngleDeg,
    orbOrbitR,
    orbHeadR,
    orbArcSpan,
    orbScale,
  };
}

type CardNetworkType = React.ComponentProps<typeof CardNetworkMark>['network'];

function normalizeNetwork(raw?: string): CardNetworkType {
  const upper = (raw || '').toUpperCase().trim();
  if (upper === 'VISA' || upper === 'MASTERCARD' || upper === 'RUPAY' || upper === 'AMEX') {
    return upper;
  }
  return 'VISA';
}

/**
 * Bottom-sheet popup shown when a card is added inside the app.
 * Plays the same two-stage choreography as onboarding:
 *   1. Card goes back & shrinks into the swirling dual-comet orb
 *   2. Card comes back with a 3D flip descent, optional card art reveal, and "Got it" CTA
 */
export const WalletCardRevealModal: React.FC<WalletCardRevealModalProps> = ({
  visible,
  cardDetails,
  onGotIt,
  onAnimationComplete,
}) => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const cardWidth = Math.min(288, Math.max(220, screenWidth - 72));
  const cardHeight = Math.round(cardWidth / 1.586);
  const sheetHeight = Math.min(Math.round(screenHeight * 0.54), Math.max(380, cardHeight + 175));
  const bottomMargin = Math.max(insets.bottom + 8, 16);
  const slideOutOffset = sheetHeight + bottomMargin + 32;

  const [rendered, setRendered] = useState(visible);
  const [phase, setPhase] = useState<'go_back' | 'come_again'>('go_back');
  const [orbFrame, setOrbFrame] = useState<OrbPhaseFrame>(() => computeGoBackFrame(0));

  const backdropAnim = useState(() => new Animated.Value(0))[0];
  const sheetSlideAnim = useState(() => new Animated.Value(slideOutOffset))[0];

  // Phase 2 ("comes again") animation drivers matching CardSuccessSplash
  const returnProgress = useState(() => new Animated.Value(0))[0];
  const impactScale = useState(() => new Animated.Value(1))[0];
  const artReveal = useState(() => new Animated.Value(0))[0];
  const artSheen = useState(() => new Animated.Value(0))[0];
  const textFadeAnim = useState(() => new Animated.Value(0))[0];

  const rafRef = useRef<number | null>(null);
  const onAnimationCompleteRef = useRef(onAnimationComplete);
  onAnimationCompleteRef.current = onAnimationComplete;

  const artId = cardDetails?.artId;
  const hasArt = hasCardArt(artId);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      setPhase('go_back');
      setOrbFrame(computeGoBackFrame(0));
      backdropAnim.setValue(0);
      sheetSlideAnim.setValue(slideOutOffset);
      returnProgress.setValue(0);
      impactScale.setValue(1);
      artReveal.setValue(0);
      artSheen.setValue(0);
      textFadeAnim.setValue(0);

      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetSlideAnim, {
          toValue: 0,
          duration: 380,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
      ]).start();

      let startTs: number | null = null;
      let switchedToReturn = false;

      const tick = (now: number) => {
        if (startTs === null) startTs = now;
        const elapsed = now - startTs;
        setOrbFrame(computeGoBackFrame(Math.min(elapsed, PHASE1_GO_BACK_MS) / 1000));

        if (elapsed >= PHASE1_GO_BACK_MS && !switchedToReturn) {
          switchedToReturn = true;
          rafRef.current = null;
          setPhase('come_again');
          return;
        }

        if (elapsed < PHASE1_GO_BACK_MS) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    } else if (rendered) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetSlideAnim, {
          toValue: slideOutOffset,
          duration: 260,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setRendered(false);
        }
      });
    }
  }, [
    visible,
    rendered,
    slideOutOffset,
    backdropAnim,
    sheetSlideAnim,
    returnProgress,
    impactScale,
    artReveal,
    artSheen,
    textFadeAnim,
  ]);

  // Run Phase 2 ("card comes again" 3D flip descent + art reveal + CTA) when Phase 1 completes
  useEffect(() => {
    if (!visible || phase !== 'come_again') return;
    let alive = true;

    Animated.timing(returnProgress, {
      toValue: 1,
      duration: 720,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished || !alive) return;
      onAnimationCompleteRef.current?.();

      Animated.sequence([
        Animated.spring(impactScale, {
          toValue: 1.03,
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

      if (hasArt) {
        Animated.sequence([
          Animated.delay(220),
          Animated.parallel([
            Animated.timing(artReveal, {
              toValue: 1,
              duration: 750,
              easing: Easing.bezier(0.22, 1, 0.36, 1),
              useNativeDriver: true,
            }),
            Animated.timing(artSheen, {
              toValue: 1,
              duration: 1000,
              easing: Easing.bezier(0.45, 0, 0.2, 1),
              useNativeDriver: true,
            }),
          ]),
        ]).start();
      }

      Animated.sequence([
        Animated.delay(80),
        Animated.timing(textFadeAnim, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });

    return () => {
      alive = false;
    };
  }, [visible, phase, hasArt, returnProgress, impactScale, artReveal, artSheen, textFadeAnim]);

  if (!rendered) return null;

  const bankName = (cardDetails?.bankName || 'Credit Card').trim();
  const cleanLast4 = (cardDetails?.last4 || '').replace(/\D/g, '').slice(-4);
  const displayLast4 = cleanLast4 ? cleanLast4.padEnd(4, '•').slice(0, 4) : '4820';
  const displayCardholder = (cardDetails?.cardholder || 'CIKKA MEMBER').trim().toUpperCase();
  const displayNetwork = normalizeNetwork(cardDetails?.network);
  const bgGradient =
    cardDetails?.bgGradient && cardDetails.bgGradient.length >= 2
      ? (cardDetails.bgGradient as [string, string, ...string[]])
      : (['#1c1c24', '#0f0f14', '#181820'] as [string, string, ...string[]]);
  const logoSource =
    cardDetails?.logoSource || (cardDetails?.bankId ? BANK_IMAGE_MAP[cardDetails.bankId] : undefined);

  const cometPath =
    orbFrame.orbOpacity > 0.005
      ? buildCometPath(orbFrame.orbOrbitR, orbFrame.orbHeadR, orbFrame.orbArcSpan)
      : '';
  const fadeStartAngle = -orbFrame.orbArcSpan * 0.82;
  const tailEndX = Math.cos(fadeStartAngle) * orbFrame.orbOrbitR * 0.88;
  const tailEndY = Math.sin(fadeStartAngle) * orbFrame.orbOrbitR * 0.88;
  const headX = orbFrame.orbOrbitR;
  const headY = 0;

  const returnTranslateY = returnProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, 0],
  });
  const returnScale = returnProgress.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0.72, 0.94, 1],
  });
  const returnRotateX = returnProgress.interpolate({
    inputRange: [0, 0.65, 1],
    outputRange: ['68deg', '14deg', '0deg'],
  });
  const returnOpacity = returnProgress.interpolate({
    inputRange: [0, 0.18, 1],
    outputRange: [0, 1, 1],
  });
  const sheenTranslateX = artSheen.interpolate({
    inputRange: [0, 1],
    outputRange: [-cardWidth * 1.1, cardWidth * 1.3],
  });

  const renderCardFace = (showArtOverlay: boolean) => (
    <View style={[styles.cardShell, { width: cardWidth, height: cardHeight }]}>
      <LinearGradient
        colors={bgGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {showArtOverlay && hasArt && artId ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: artReveal }]}>
          <CardArtLayer artId={artId} width={cardWidth} height={cardHeight} />
        </Animated.View>
      ) : null}
      {showArtOverlay && hasArt ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.artSheenSweep,
            {
              transform: [{ translateX: sheenTranslateX }, { skewX: '-22deg' }],
            },
          ]}
        />
      ) : null}

      <View style={styles.cardTopRow}>
        <View style={styles.cardBankWrap}>
          <View style={styles.cardLogoBox}>
            {logoSource ? (
              <Image source={logoSource} style={styles.cardLogoImg} resizeMode="contain" />
            ) : (
              <CreditCard size={16} color="#0F172A" />
            )}
          </View>
          <Text style={styles.cardBankName} numberOfLines={1}>
            {bankName}
          </Text>
        </View>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={2}>
          <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
          <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
          <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
        </Svg>
      </View>

      <View style={styles.cardChipRow}>
        <LinearGradient
          colors={['#f5dfa3', '#d4af37', '#9c7810']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emvChip}
        />
      </View>

      <Text style={styles.cardNumberText}>{`•••• •••• •••• ${displayLast4}`}</Text>

      <View style={styles.cardBottomRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
          <Text style={styles.cardMetaValue} numberOfLines={1}>
            {displayCardholder}
          </Text>
        </View>
        <CardNetworkMark network={displayNetwork} size={0.92} />
      </View>
    </View>
  );

  return (
    <Modal
      visible={rendered}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onGotIt}
    >
      <View style={[styles.overlayRoot, { paddingBottom: bottomMargin }]}>
        <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              height: sheetHeight,
              transform: [{ translateY: sheetSlideAnim }],
            },
          ]}
        >
          <VelvetAuroraBackdrop />
          <View style={styles.handleBar} />
          {phase === 'come_again' && (
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onGotIt}
              activeOpacity={0.8}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Close and view card in Cikka Pay"
            >
              <X size={18} color="#FFFFFF" />
            </TouchableOpacity>
          )}

          <View style={styles.stageBody}>
            {phase === 'go_back' ? (
              <View style={styles.centeredStage}>
                {orbFrame.cardOpacity > 0.005 && (
                  <View
                    pointerEvents="none"
                    style={{
                      opacity: orbFrame.cardOpacity,
                      transform: [
                        { translateY: orbFrame.cardShiftY },
                        { rotate: `${orbFrame.cardRotateDeg}deg` },
                        { scale: orbFrame.cardScale },
                      ],
                    }}
                  >
                    {renderCardFace(false)}
                  </View>
                )}

                {orbFrame.orbOpacity > 0.005 && cometPath !== '' && (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.orbLayer,
                      {
                        opacity: orbFrame.orbOpacity,
                        transform: [{ scale: orbFrame.orbScale }],
                      },
                    ]}
                  >
                    <Svg width={200} height={200} viewBox="-115 -115 230 230">
                      <Defs>
                        <SvgLinearGradient
                          id="popupCometTop"
                          gradientUnits="userSpaceOnUse"
                          x1={tailEndX}
                          y1={tailEndY}
                          x2={headX}
                          y2={headY}
                        >
                          <Stop offset="0%" stopColor="#9333EA" stopOpacity={0} />
                          <Stop offset="32%" stopColor="#C084FC" stopOpacity={0.35} />
                          <Stop offset="75%" stopColor="#E9D5FF" stopOpacity={0.85} />
                          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={1} />
                        </SvgLinearGradient>
                        <SvgLinearGradient
                          id="popupCometBottom"
                          gradientUnits="userSpaceOnUse"
                          x1={tailEndX}
                          y1={tailEndY}
                          x2={headX}
                          y2={headY}
                        >
                          <Stop offset="0%" stopColor="#7C3AED" stopOpacity={0} />
                          <Stop offset="32%" stopColor="#A855F7" stopOpacity={0.35} />
                          <Stop offset="75%" stopColor="#D8B4FE" stopOpacity={0.85} />
                          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={1} />
                        </SvgLinearGradient>
                      </Defs>
                      <G transform={`rotate(${orbFrame.orbAngleDeg})`}>
                        <Circle
                          cx={0}
                          cy={0}
                          r={orbFrame.orbOrbitR * 1.45}
                          fill="rgba(168, 85, 247, 0.14)"
                        />
                        <Path d={cometPath} fill="url(#popupCometTop)" />
                        <G transform="rotate(180)">
                          <Path d={cometPath} fill="url(#popupCometBottom)" />
                        </G>
                      </G>
                    </Svg>
                  </View>
                )}

                <Text style={styles.statusCaption}>Linking card to Cikka...</Text>
              </View>
            ) : (
              <View style={styles.returnStage}>
                <Animated.View
                  style={{
                    opacity: returnOpacity,
                    transform: [
                      { perspective: 1000 },
                      { translateY: returnTranslateY },
                      { rotateX: returnRotateX },
                      { scale: Animated.multiply(returnScale, impactScale) },
                    ],
                  }}
                >
                  {renderCardFace(true)}
                </Animated.View>

                <Animated.View style={[styles.successTextWrap, { opacity: textFadeAnim }]}>
                  <Text style={styles.successTitle}>Card added</Text>
                  <Text style={styles.successSub}>Your card is ready to earn CI Points.</Text>
                </Animated.View>
              </View>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(6, 3, 12, 0.62)',
  },
  sheetContainer: {
    width: '100%',
    backgroundColor: '#0C0618',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.24)',
    paddingTop: 10,
    paddingBottom: 18,
    paddingHorizontal: 18,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.42,
    shadowRadius: 30,
    elevation: 22,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignSelf: 'center',
    marginBottom: 8,
    zIndex: 4,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  stageBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centeredStage: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbLayer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusCaption: {
    position: 'absolute',
    bottom: 14,
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(226, 232, 240, 0.72)',
    letterSpacing: 0.2,
  },
  returnStage: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 6,
  },
  cardShell: {
    borderRadius: 20,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 14,
  },
  artSheenSweep: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 72,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  cardLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardLogoImg: {
    width: 22,
    height: 22,
  },
  cardBankName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  cardChipRow: {
    marginTop: 2,
  },
  emvChip: {
    width: 34,
    height: 24,
    borderRadius: 5,
  },
  cardNumberText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 1.6,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cardMetaLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.62)',
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  cardMetaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  successTextWrap: {
    alignItems: 'center',
    marginTop: 20,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  successSub: {
    fontSize: 13.5,
    fontWeight: '500',
    color: 'rgba(226, 232, 240, 0.78)',
    marginTop: 4,
  },
});

export default WalletCardRevealModal;
