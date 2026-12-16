import { BANK_IMAGE_MAP, BankItem, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { LinearGradient } from 'expo-linear-gradient';
import { CreditCard } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

export interface ReflectingAnimationModalProps {
  visible: boolean;
  onClose?: () => void;
  onAnimationComplete?: () => void;
  bank?: BankItem;
  last4?: string;
  expiry?: string;
  cardholder?: string;
  /** Render inside a popup (no full-screen Modal / status bar), sized to frameWidth × frameHeight. */
  embedded?: boolean;
  frameWidth?: number;
  frameHeight?: number;
}

const DURATION_MS = 7300;
const COMPLETE_AT_MS = 7250;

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

/**
 * Generates a closed, smoothly tapered yin-yang comma / crescent SVG path
 * centered around (0, 0) in a 300x300 viewBox (-150..150).
 */
export function buildCometPath(orbitR: number, headR: number, arcSpanRad: number): string {
  const steps = 26;
  const outerPts: string[] = [];
  const innerPts: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const theta = -(1 - u) * arcSpanRad;
    const rc = orbitR * (0.85 + 0.15 * u);
    const w = headR * Math.pow(u, 0.78);

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const ox = (rc + w) * cosT;
    const oy = (rc + w) * sinT;
    const ix = Math.max(0.2, rc - w) * cosT;
    const iy = Math.max(0.2, rc - w) * sinT;

    outerPts.push(`${ox.toFixed(2)},${oy.toFixed(2)}`);
    innerPts.unshift(`${ix.toFixed(2)},${iy.toFixed(2)}`);
  }

  const headInner = innerPts[0];
  const rCap = Math.max(0.5, headR).toFixed(2);
  return `M ${outerPts[0]} L ${outerPts.slice(1).join(' L ')} A ${rCap} ${rCap} 0 0 1 ${headInner} L ${innerPts.slice(1).join(' L ')} Z`;
}

/** Exact Deep Velvet Obsidian + Aurora Violet background matching CardSuccessSplash */
export const VelvetAuroraBackdrop: React.FC = () => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <LinearGradient
      colors={['#080410', '#0C0618', '#130926', '#1A0B34', '#120824']}
      locations={[0, 0.28, 0.58, 0.86, 1.0]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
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
    />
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
    />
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
    />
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
    />
    <LinearGradient
      colors={['rgba(8, 4, 16, 0.85)', 'rgba(8, 4, 16, 0.35)', 'transparent']}
      locations={[0, 0.42, 0.70]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  </View>
);

interface FrameState {
  t: number;
  shadeOpacity: number;
  cardOpacity: number;
  cardRotateDeg: number;
  cardScale: number;
  cardShiftYProgress: number; // 1 = top form position, 0 = dead center
  orbOpacity: number;
  orbAngleDeg: number;
  orbOrbitR: number;
  orbHeadR: number;
  orbArcSpan: number;
  orbScale: number;
  finalOpacity: number;
}

function computeFrame(t: number): FrameState {
  // 1. Obsidian shade dims to black (0.45s -> 2.60s) and opens at bloom (6.20s -> 7.15s)
  let shadeOpacity = 0;
  if (t < 2.6) {
    shadeOpacity = easeInOutCubic(seg(t, 0.45, 2.6));
  } else if (t < 6.2) {
    shadeOpacity = 1;
  } else {
    shadeOpacity = 1 - easeInOutCubic(seg(t, 6.2, 7.15));
  }

  // 2. Live Credit Card:
  //    - 0.0s -> 0.95s: lifts from upper card position into dead center (shiftY 1 -> 0)
  //    - 0.95s -> 2.75s: tilts clockwise (0deg -> +82deg) & shrinks into center orb
  let cardOpacity = 0;
  let cardRotateDeg = 0;
  let cardScale = 1;
  let cardShiftYProgress = 0;
  if (t < 2.75) {
    cardOpacity = 1 - easeInCubic(seg(t, 2.28, 2.75));
    if (t < 0.95) {
      const p = easeOutCubic(seg(t, 0.0, 0.95));
      cardShiftYProgress = 1 - p;
      cardRotateDeg = lerp(0, -2, Math.sin(p * Math.PI));
      cardScale = lerp(0.96, 1.0, p);
    } else {
      const p = easeInCubic(seg(t, 0.95, 2.75));
      cardShiftYProgress = 0;
      cardRotateDeg = lerp(0, 82, p);
      cardScale = lerp(1.0, 0.08, p);
    }
  }

  // 5. Dual-comet yin-yang orb:
  //    - 2.45s -> 3.35s: Spawns BIG matching collapsing card and contracts inward ("bade se chote")
  //    - 3.35s -> 5.35s: Tightens into sleek curved crescents
  //    - 5.35s -> 7.05s: Expands outward into halo ring & blooms across the full screen
  let orbOpacity = 0;
  let orbOrbitR = 24;
  let orbHeadR = 14;
  let orbArcSpan = 1.95;
  let orbScale = 1;

  if (t >= 2.45 && t <= 7.05) {
    if (t < 2.85) {
      orbOpacity = easeOutCubic(seg(t, 2.45, 2.85));
    } else if (t <= 5.75) {
      orbOpacity = 1;
    } else {
      orbOpacity = 1 - easeInOutCubic(seg(t, 5.75, 6.85));
    }

    if (t < 3.35) {
      const p = easeOutCubic(seg(t, 2.45, 3.35));
      orbOrbitR = lerp(44, 22, p);
      orbHeadR = lerp(25, 14.5, p);
      orbArcSpan = lerp(1.78, 2.02, p);
      orbScale = lerp(1.38, 1.0, p);
    } else if (t < 5.35) {
      const p = easeInOutCubic(seg(t, 3.35, 5.35));
      orbOrbitR = lerp(22, 23, p);
      orbHeadR = lerp(14.5, 7.8, p);
      orbArcSpan = lerp(2.02, 2.45, p);
      orbScale = 1;
    } else {
      const p = easeInCubic(seg(t, 5.35, 7.05));
      orbOrbitR = lerp(23, 56, clamp01(p * 1.3));
      orbHeadR = lerp(7.8, 3.8, clamp01(p * 1.2));
      orbArcSpan = lerp(2.45, 2.78, p);
      orbScale = lerp(1, 9.5, Math.pow(p, 1.65));
    }
  }

  const orbAngleDeg = -22 + (t - 3.28) * 285;

  let finalOpacity = 0;
  if (t >= 6.15 && t < 7.1) {
    finalOpacity = easeInOutCubic(seg(t, 6.15, 7.1));
  } else if (t >= 7.1) {
    finalOpacity = 1;
  }

  return {
    t,
    shadeOpacity,
    cardOpacity,
    cardRotateDeg,
    cardScale,
    cardShiftYProgress,
    orbOpacity,
    orbAngleDeg,
    orbOrbitR,
    orbHeadR,
    orbArcSpan,
    orbScale,
    finalOpacity,
  };
}

/**
 * Full-screen frameless React Native implementation of the `pintrest.mp4`
 * reflection animation using the user's actual credit card moving from its
 * upper position into the center before shrinking into the dual-comet orb
 * and blooming full-screen.
 */
export const ReflectingAnimationModal: React.FC<ReflectingAnimationModalProps> = ({
  visible,
  onClose,
  onAnimationComplete,
  bank,
  last4,
  expiry,
  cardholder,
  embedded = false,
  frameWidth,
  frameHeight,
}) => {
  const win = useWindowDimensions();
  const screenWidth = embedded && frameWidth ? frameWidth : win.width;
  const screenHeight = embedded && frameHeight ? frameHeight : win.height;

  const [rendered, setRendered] = useState(visible);
  const [frame, setFrame] = useState<FrameState>(() => computeFrame(0));
  const [modalOpacity, setModalOpacity] = useState(0);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const firedCompleteRef = useRef(false);
  const onAnimationCompleteRef = useRef(onAnimationComplete);
  onAnimationCompleteRef.current = onAnimationComplete;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      startRef.current = null;
      firedCompleteRef.current = false;
      setFrame(computeFrame(0));

      let fadeStart: number | null = null;
      const tick = (now: number) => {
        if (fadeStart === null) fadeStart = now;
        const fadeP = clamp01((now - fadeStart) / 220);
        setModalOpacity(easeOutCubic(fadeP));

        if (startRef.current === null) startRef.current = now;
        const totalElapsed = now - startRef.current;

        const clampedElapsed = Math.min(totalElapsed, DURATION_MS);
        setFrame(computeFrame(clampedElapsed / 1000));

        if (!firedCompleteRef.current && totalElapsed >= COMPLETE_AT_MS) {
          firedCompleteRef.current = true;
          onAnimationCompleteRef.current?.();
        }

        if (totalElapsed < DURATION_MS) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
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
      let exitStart: number | null = null;
      const startOpacity = modalOpacity || 1;
      const fadeOut = (now: number) => {
        if (exitStart === null) exitStart = now;
        const p = clamp01((now - exitStart) / 180);
        setModalOpacity(startOpacity * (1 - easeInCubic(p)));
        if (p < 1) {
          rafRef.current = requestAnimationFrame(fadeOut);
        } else {
          setRendered(false);
        }
      };
      rafRef.current = requestAnimationFrame(fadeOut);
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }
  }, [visible]);

  if (!rendered) return null;

  const activeBank = bank || CIKKA_BANKS[0];
  const cleanLast4 = (last4 || '').replace(/\D/g, '').slice(0, 4);
  const displayLast4 = cleanLast4 ? cleanLast4.padEnd(4, '•').slice(0, 4) : '4820';
  const displayCardholder = cardholder ? cardholder.toUpperCase() : 'CIKKA MEMBER';
  const displayExpiry = expiry || '12/28';

  const unitW = Math.min(screenWidth || 390, 440);
  const isTablet = Math.min(screenWidth, screenHeight) >= 560;
  const isCompactTabletHeight = isTablet && screenHeight < 850;
  const cardWidth = isTablet
    ? (isCompactTabletHeight
        ? Math.min(420, Math.round(screenWidth * 0.55))
        : Math.min(480, Math.round(screenWidth * 0.68)))
    : Math.min(312, unitW - 44);
  const cardHeight = Math.round(cardWidth / 1.586);
  const cardLiftOffsetY = -Math.round(screenHeight * 0.21);
  const orbBoxSize = isTablet
    ? Math.min(200, Math.round(Math.min(screenWidth, screenHeight) * 0.24))
    : Math.round(Math.min(screenWidth, screenHeight * 0.56) * 0.56);

  const cometPath =
    frame.orbOpacity > 0.005
      ? buildCometPath(frame.orbOrbitR, frame.orbHeadR, frame.orbArcSpan)
      : '';

  const fadeStartAngle = -frame.orbArcSpan * 0.82;
  const tailEndX = Math.cos(fadeStartAngle) * frame.orbOrbitR * 0.88;
  const tailEndY = Math.sin(fadeStartAngle) * frame.orbOrbitR * 0.88;
  const headX = frame.orbOrbitR;
  const headY = 0;

  const content = (
      <View style={[styles.root, { opacity: modalOpacity }]}>
        {/* 1. Initial Velvet Obsidian + Violet Aurora Background */}
        <VelvetAuroraBackdrop />

        {/* 2. Deep Obsidian Dim Shade (00:01 -> 00:06) */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#06030C', opacity: frame.shadeOpacity },
          ]}
        />

        {/* 3. Final Velvet Obsidian + Violet Aurora Screen (matches next screen) */}
        {frame.finalOpacity > 0.005 && (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { opacity: frame.finalOpacity }]}
          >
            <VelvetAuroraBackdrop />
          </View>
        )}

        {/* 4. Live Credit Card Lifting to Center & Shrinking */}
        {frame.cardOpacity > 0.005 && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.centered]}>
            <View
              style={[
                styles.liveCard,
                embedded && { borderWidth: 0 },
                isTablet && styles.liveCardTablet,
                {
                  width: cardWidth,
                  height: cardHeight,
                  opacity: frame.cardOpacity,
                  transform: [
                    { translateY: frame.cardShiftYProgress * cardLiftOffsetY },
                    { rotate: `${frame.cardRotateDeg}deg` },
                    { scale: frame.cardScale },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={activeBank.bgGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Row 1: Selected Bank Logo + Name + Contactless Wave */}
              <View style={styles.cardRow1}>
                <View style={[styles.cardBankWrap, isTablet && styles.cardBankWrapTablet]}>
                  <View style={[styles.cardLogoBox, isTablet && styles.cardLogoBoxTablet]}>
                    {activeBank.logoSource || BANK_IMAGE_MAP[activeBank.id] ? (
                      <Image
                        source={activeBank.logoSource || BANK_IMAGE_MAP[activeBank.id]}
                        style={[styles.cardLogoImg, isTablet && styles.cardLogoImgTablet]}
                        resizeMode="contain"
                      />
                    ) : (
                      activeBank.logoComponent || <CreditCard size={isTablet ? 26 : 18} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={[styles.cardBankName, isTablet && styles.cardBankNameTablet]} numberOfLines={1}>
                    {activeBank.name}
                  </Text>
                </View>

                <Svg
                  width={isTablet ? 26 : 18}
                  height={isTablet ? 26 : 18}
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
                  style={[styles.emvChip, isTablet && styles.emvChipTablet]}
                >
                  <View style={styles.chipInner}>
                    <View style={styles.chipLineH} />
                    <View style={[styles.chipLineV1, isTablet && styles.chipLineV1Tablet]} />
                    <View style={[styles.chipLineV2, isTablet && styles.chipLineV2Tablet]} />
                    <View style={[styles.chipCenterCircle, isTablet && styles.chipCenterCircleTablet]} />
                  </View>
                </LinearGradient>
              </View>

              {/* Row 3: Masked Card Number */}
              <View style={styles.cardNumberRow}>
                <Text style={[styles.cardNumberText, isTablet && styles.cardNumberTextTablet]}>
                  •••• •••• •••• {displayLast4}
                </Text>
              </View>

              {/* Row 4: Cardholder & Expiry & Network */}
              <View style={styles.cardRow4}>
                <View style={styles.cardMetaBlock}>
                  <Text style={[styles.cardMetaLabel, isTablet && styles.cardMetaLabelTablet]}>CARDHOLDER</Text>
                  <Text style={[styles.cardMetaValue, isTablet && styles.cardMetaValueTablet]} numberOfLines={1}>
                    {displayCardholder}
                  </Text>
                </View>

                <View style={styles.cardMetaBlockCenter}>
                  <Text style={[styles.cardMetaLabel, isTablet && styles.cardMetaLabelTablet]}>EXPIRES</Text>
                  <Text style={[styles.cardMetaValue, isTablet && styles.cardMetaValueTablet]}>{displayExpiry}</Text>
                </View>

                <View style={styles.cardNetworkWrap}>
                  {activeBank.network === 'MASTERCARD' ? (
                    <Svg width={isTablet ? 38 : 28} height={isTablet ? 24 : 18} viewBox="0 0 32 20">
                      <Circle cx="10" cy="10" r="10" fill="#EB001B" />
                      <Circle cx="22" cy="10" r="10" fill="#F79E1B" fillOpacity={0.88} />
                    </Svg>
                  ) : (
                    <Text style={[styles.cardNetworkText, isTablet && styles.cardNetworkTextTablet]}>
                      {activeBank.network}
                    </Text>
                  )}
                </View>
              </View>

            </View>
          </View>
        )}

        {/* 7. Center Dual-Comet Yin-Yang SVG (exact shape in purple-major palette) */}
        {frame.orbOpacity > 0.005 && cometPath !== '' && (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.centered,
              {
                opacity: frame.orbOpacity,
                transform: [{ scale: frame.orbScale }],
              },
            ]}
          >
            <Svg width={orbBoxSize} height={orbBoxSize} viewBox="-150 -150 300 300">
              <Defs>
                <SvgLinearGradient
                  id="cometGrad"
                  gradientUnits="userSpaceOnUse"
                  x1={tailEndX}
                  y1={tailEndY}
                  x2={headX}
                  y2={headY}
                >
                  <Stop offset="0%" stopColor="#6D28D9" stopOpacity={0} />
                  <Stop offset="25%" stopColor="#7C3AED" stopOpacity={0.2} />
                  <Stop offset="62%" stopColor="#8B5CF6" stopOpacity={0.78} />
                  <Stop offset="88%" stopColor="#A855F7" stopOpacity={0.96} />
                  <Stop offset="100%" stopColor="#C084FC" stopOpacity={1} />
                </SvgLinearGradient>
              </Defs>

              <G transform={`rotate(${frame.orbAngleDeg.toFixed(2)})`}>
                <Path d={cometPath} fill="url(#cometGrad)" />
                <G transform="rotate(180)">
                  <Path d={cometPath} fill="url(#cometGrad)" />
                </G>
              </G>
            </Svg>
          </View>
        )}

      </View>
  );
  if (embedded) return content;
  return (
    <Modal
      visible={rendered}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="#080410" />
      {content}
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#080410',
    overflow: 'hidden',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCard: {
    borderRadius: 18,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.42,
    shadowRadius: 22,
    elevation: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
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
  // Tablet / iPad only styles (leave phone screens unchanged)
  liveCardTablet: {
    borderRadius: 24,
    padding: 26,
  },
  cardBankWrapTablet: {
    gap: 14,
  },
  cardLogoBoxTablet: {
    width: 40,
    height: 40,
  },
  cardLogoImgTablet: {
    width: 36,
    height: 36,
  },
  cardBankNameTablet: {
    fontSize: 18,
  },
  emvChipTablet: {
    width: 54,
    height: 40,
    borderRadius: 7,
    padding: 3,
  },
  chipLineV1Tablet: {
    left: 16,
  },
  chipLineV2Tablet: {
    right: 16,
  },
  chipCenterCircleTablet: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  cardNumberTextTablet: {
    fontSize: 24,
    letterSpacing: 4,
  },
  cardMetaLabelTablet: {
    fontSize: 10.5,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  cardMetaValueTablet: {
    fontSize: 15.5,
    letterSpacing: 1,
  },
  cardNetworkTextTablet: {
    fontSize: 17,
  },
});

export default ReflectingAnimationModal;
