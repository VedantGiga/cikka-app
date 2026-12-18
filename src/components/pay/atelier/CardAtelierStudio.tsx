// Card Atelier Studio — full-screen premium card customization for Cikka Pay.
// RN port of card-atelier's "customize" mode: the card glides in, turns 90°,
// floats with pointer tilt + glare, and a vertical dock edits Color / Finish /
// Texture / Mark with a specular sheen sweep on every change.
import '@/utils/applyGlobalFont';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  UIManager,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';

if (Platform.OS === 'android' && !(global as any).nativeFabricUIManager && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Mask, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Check, ChevronLeft, Layers, Palette, RotateCcw, Shapes, Sparkles } from 'lucide-react-native';
import {
  CARD_PALETTES,
  CardArtStyle,
  DEFAULT_CARD_ART,
  EMBLEM_OPTIONS,
  FINISH_OPTIONS,
  PATTERN_OPTIONS,
  isSameArt,
} from '@/constants/cardAtelier';
import { Image } from 'react-native';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { ATELIER_CARD_RATIO, AtelierCardBack, AtelierCardVisual } from './AtelierCardVisual';

type DockTab = 'color' | 'finish' | 'pattern' | 'emblem';

const TABS: readonly { id: DockTab; label: string; Icon: typeof Palette }[] = [
  { id: 'color', label: 'Color', Icon: Palette },
  { id: 'finish', label: 'Finish', Icon: Sparkles },
  { id: 'pattern', label: 'Texture', Icon: Layers },
  { id: 'emblem', label: 'Mark', Icon: Shapes },
];

const SILK = Easing.bezier(0.19, 1, 0.22, 1);
const SOFT = Easing.bezier(0.22, 1, 0.36, 1);

const INK = '#18181B';
const MUTED_BG = '#F4F4F6';
const MUTED_FG = '#71717A';
const BORDER = '#E8E8EC';

interface CardAtelierStudioProps {
  visible: boolean;
  cardName?: string;
  last4?: string;
  initialArt?: CardArtStyle | null;
  onClose: () => void;
  onSave: (art: CardArtStyle) => void;
  /** The card's applied bank design: offered as "Card art" next to the custom design. */
  defaultArtId?: string;
  /** Open on the bank design (true when the card has no custom design yet). */
  startWithDefault?: boolean;
  /** Done pressed with the bank design selected: drop the custom design. */
  onUseDefault?: () => void;
  /** Fresh on-screen rect of the card's home slot, measured when closing. */
  measureOrigin?: () => Promise<OriginRect | null>;
  /** Window rect of the card in the Cikka Pay deck — the card lifts from here. */
  originRect?: OriginRect | null;
  /** Gradient of the card face in the deck, cross-faded into the atelier finish. */
  originColors?: string[];
  /** Fires once the lifted card has fully left (true) / returned to (false) the deck slot. */
  onLiftChange?: (lifted: boolean) => void;
}

export interface OriginRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function tick() {
  try {
    Vibration.vibrate(8);
  } catch {
    // no-op
  }
}

export function CardAtelierStudio({
  visible,
  cardName,
  last4,
  initialArt,
  onClose,
  onSave,
  originRect,
  originColors,
  defaultArtId,
  startWithDefault,
  onUseDefault,
  measureOrigin,
  onLiftChange,
}: CardAtelierStudioProps) {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const base = initialArt ?? DEFAULT_CARD_ART;

  const [draft, setDraft] = useState<CardArtStyle>(base);
  const [useDefault, setUseDefault] = useState(!!defaultArtId && !!startWithDefault);
  const [tab, setTab] = useState<DockTab>('color');
  const [sheen, setSheen] = useState(0);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [flyFrom, setFlyFrom] = useState<{ dx: number; dy: number; scale: number } | null>(null);
  const stageRef = useRef<View>(null);
  const startedRef = useRef(false);
  const [started, setStarted] = useState(false);
  const closingRef = useRef(false);
  // While flying back, the card keeps its chosen look (no cross-fade to the deck gradient).
  const [closing, setClosing] = useState(false);

  const hasChanges = !isSameArt(draft, base);

  // ── Motion values ──
  const turn = useState(() => new Animated.Value(0))[0]; // 0 = horizontal (flat), 1 = vertical (turned 90°)
  const flip = useState(() => new Animated.Value(0))[0]; // degrees: 0 = front, 180 = back (normalized after settle)
  const flipDegRef = useRef(0);
  const [showBack, setShowBack] = useState(false);
  const showBackRef = useRef(false);
  const [isHorizontal, setIsHorizontal] = useState(false);
  const isHorizontalRef = useRef(false);
  // Always open the studio on the front face in vertical mode.
  useEffect(() => {
    if (visible) {
      setShowBack(false);
      showBackRef.current = false;
      setIsHorizontal(false);
      isHorizontalRef.current = false;
      flipDegRef.current = 0;
      flip.setValue(0);
    }
  }, [visible, flip]);
  const flipByDirection = (dir: 1 | -1) => {
    const next = !showBackRef.current;
    showBackRef.current = next;
    setShowBack(next);
    const targetDeg = flipDegRef.current + dir * 180;
    flipDegRef.current = targetDeg;
    tick();
    Animated.spring(flip, {
      toValue: targetDeg,
      damping: 18,
      stiffness: 140,
      mass: 0.9,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        const norm = ((targetDeg % 360) + 360) % 360;
        if (flipDegRef.current === targetDeg) {
          flipDegRef.current = norm;
          flip.setValue(norm);
        }
      }
    });
  };
  const toggleOrientation = () => {
    const next = !isHorizontalRef.current;
    isHorizontalRef.current = next;
    setIsHorizontal(next);
    tick();
    Animated.spring(turn, { toValue: next ? 0 : 1, damping: 18, stiffness: 130, mass: 0.9, useNativeDriver: true }).start();
  };
  const enter = useState(() => new Animated.Value(0))[0]; // backdrop + header fade-in
  const fly = useState(() => new Animated.Value(0))[0]; // 0 = sitting in deck slot, 1 = centered in studio
  const dock = useState(() => new Animated.Value(0))[0]; // dock slide-up
  const cardFade = useState(() => new Animated.Value(1))[0]; // flying card fades out as it lands on the real one
  const tabPill = useState(() => new Animated.Value(0))[0];
  const modeAnim = useState(() => new Animated.Value(1))[0]; // 0 = Card art, 1 = Custom design
  const morphScale = useState(() => new Animated.Value(1))[0];
  const tiltX = useState(() => new Animated.Value(0))[0];
  const tiltY = useState(() => new Animated.Value(0))[0];
  const glareX = useState(() => new Animated.Value(0.5))[0];
  const glareY = useState(() => new Animated.Value(0.5))[0];
  const glareOpacity = useState(() => new Animated.Value(0))[0];

  // Card geometry: full content width (max 362), slightly bigger in the studio stage.
  const contentW = Math.min(winW, 402) - 40;
  const cardW = contentW;
  const cardH = cardW / ATELIER_CARD_RATIO;
  const turnedScale = stage.h > 0 ? Math.min(1.04, (stage.h * 0.98) / cardW) : 1.0;

  // Reset on open; the motion itself starts once the stage is measured (first frame).
  useEffect(() => {
    if (!visible) return;
    closingRef.current = false;
    setClosing(false);
    cardFade.setValue(1);
    startedRef.current = false;
    setStarted(false);
    setFlyFrom(null);
    setDraft(initialArt ?? DEFAULT_CARD_ART);
    const initialUseDefault = !!defaultArtId && !!startWithDefault;
    setUseDefault(initialUseDefault);
    modeAnim.setValue(initialUseDefault ? 0 : 1);
    morphScale.setValue(1);
    setTab('color');
    tabPill.setValue(0);
    turn.setValue(0);
    enter.setValue(0);
    dock.setValue(0);
    fly.setValue(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const startOpen = (from: { dx: number; dy: number; scale: number } | null) => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStarted(true);
    setFlyFrom(from);
    fly.setValue(from ? 0 : 1);
    onLiftChange?.(true);
    // One continuous move: lift + glide to center, the turn begins mid-flight.
    Animated.parallel([
      Animated.timing(enter, { toValue: 1, duration: 380, easing: SOFT, useNativeDriver: true }),
      Animated.timing(fly, { toValue: 1, duration: 640, easing: SILK, useNativeDriver: true }),
      Animated.timing(turn, { toValue: 1, duration: 980, delay: 220, easing: SILK, useNativeDriver: true }),
      Animated.timing(dock, { toValue: 1, duration: 720, delay: 260, easing: SOFT, useNativeDriver: true }),
    ]).start();
    setSheen((n) => n + 1);
  };

  const onStageLayout = (w: number, h: number) => {
    setStage({ w, h });
    if (startedRef.current) return;
    if (!originRect || !stageRef.current) {
      startOpen(null);
      return;
    }
    stageRef.current.measureInWindow((sx, sy, sw, sh) => {
      const dx = originRect.x + originRect.width / 2 - (sx + sw / 2);
      const dy = originRect.y + originRect.height / 2 - (sy + sh / 2);
      startOpen({ dx, dy, scale: originRect.width / cardW });
    });
  };

  const dismiss = async (after?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    const back = !!flyFrom;
    // Re-measure where the card actually lives now, so it glides to the exact slot.
    if (back && measureOrigin && stageRef.current) {
      try {
        const fresh = await measureOrigin();
        if (fresh) {
          await new Promise<void>((res) => {
            stageRef.current?.measureInWindow((sx, sy, sw, sh) => {
              const dx = fresh.x + fresh.width / 2 - (sx + sw / 2);
              const dy = fresh.y + fresh.height / 2 - (sy + sh / 2);
              fly.setValue(1);
              setFlyFrom({ dx, dy, scale: fresh.width / cardW });
              requestAnimationFrame(() => res());
            });
          });
        }
      } catch { }
    }
    // Closing = settle, then glide: the card first turns flat in place (dock slides away), and only
    // then travels to its slot, so it never sweeps through the screen while still turned.
    const SETTLE = back ? 380 : 0;
    const FLY = back ? 480 : 0;
    if (back) setTimeout(() => onLiftChange?.(false), SETTLE + FLY - 120);
    Animated.parallel([
      Animated.timing(dock, { toValue: 0, duration: 300, easing: SOFT, useNativeDriver: true }),
      Animated.timing(turn, { toValue: 0, duration: back ? SETTLE : 560, easing: SILK, useNativeDriver: true }),
      back
        ? Animated.timing(fly, { toValue: 0, duration: FLY, delay: SETTLE, easing: SILK, useNativeDriver: true })
        : Animated.timing(fly, { toValue: 1, duration: 0, useNativeDriver: true }),
      back
        ? Animated.timing(cardFade, { toValue: 0, duration: 160, delay: SETTLE + FLY - 120, useNativeDriver: true })
        : Animated.timing(cardFade, { toValue: 1, duration: 0, useNativeDriver: true }),
      Animated.timing(enter, { toValue: 0, duration: 420, delay: back ? SETTLE : 200, easing: SOFT, useNativeDriver: true }),
    ]).start(() => {
      after?.();
      onLiftChange?.(false);
      onClose();
    });
  };

  const update = (patch: Partial<CardArtStyle>) => {
    setUseDefault(false);
    setDraft((prev) => ({ ...prev, ...patch }));
    setSheen((n) => n + 1);
    tick();
  };

  const reset = () => {
    setDraft(base);
    setSheen((n) => n + 1);
    tick();
  };

  const save = () => {
    if (useDefault && defaultArtId) {
      tick();
      dismiss(() => onUseDefault?.());
      return;
    }
    const finalArt = draft;
    tick();
    setSheen((n) => n + 1);
    dismiss(() => onSave(finalArt));
  };

  const switchMode = (nextUseDefault: boolean) => {
    if (nextUseDefault === useDefault) return;
    LayoutAnimation.configureNext({
      duration: 320,
      create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
      update: { type: LayoutAnimation.Types.spring, springDamping: 0.84 },
      delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    });
    setUseDefault(nextUseDefault);
    setSheen((n) => n + 1);
    tick();
    Animated.parallel([
      Animated.spring(modeAnim, {
        toValue: nextUseDefault ? 0 : 1,
        damping: 20,
        stiffness: 170,
        mass: 0.85,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(morphScale, {
          toValue: 0.965,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(morphScale, {
          toValue: 1,
          damping: 16,
          stiffness: 180,
          mass: 0.8,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  const selectTab = (id: DockTab, index: number) => {
    setTab(id);
    Animated.spring(tabPill, { toValue: index, damping: 20, stiffness: 180, mass: 0.85, useNativeDriver: true }).start();
  };

  // ── Pointer tilt + glare (touch-driven) ──
  const springTo = (v: Animated.Value, toValue: number) =>
    Animated.spring(v, { toValue, stiffness: 120, damping: 22, mass: 1, useNativeDriver: true }).start();

  const pan = useMemo(() => {
    let gestureMode: 'none' | 'flip' | 'twist' = 'none';
    let dragBaseFlip = 0;
    let twistStartAngle = 0;
    let twistStartTurn = 1;
    let currentTurnVal = 1;
    let lastTapTs = 0;

    const getTouchAngle = (touches: readonly any[]) => {
      if (touches.length < 2) return 0;
      const dx = touches[1].pageX - touches[0].pageX;
      const dy = touches[1].pageY - touches[0].pageY;
      return (Math.atan2(dy, dx) * 180) / Math.PI;
    };

    const track = (x: number, y: number) => {
      if (!stage.w || !stage.h) return;
      const fx = Math.min(1, Math.max(0, x / stage.w));
      const fy = Math.min(1, Math.max(0, y / stage.h));
      springTo(tiltX, 6 - fy * 12);
      springTo(tiltY, -7 + fx * 14);
      springTo(glareX, 0.15 + fy * 0.7);
      springTo(glareY, 0.15 + (1 - fx) * 0.7);
    };

    const settleGesture = (dx = 0, dy = 0, vx = 0, vy = 0) => {
      springTo(tiltX, 0);
      springTo(tiltY, 0);
      springTo(glareX, 0.5);
      springTo(glareY, 0.5);
      Animated.timing(glareOpacity, { toValue: 0, duration: 420, useNativeDriver: true }).start();

      if (gestureMode === 'twist') {
        const snapHorizontal = currentTurnVal < 0.5;
        isHorizontalRef.current = snapHorizontal;
        setIsHorizontal(snapHorizontal);
        tick();
        Animated.spring(turn, {
          toValue: snapHorizontal ? 0 : 1,
          damping: 20,
          stiffness: 150,
          mass: 0.85,
          useNativeDriver: true,
        }).start();
        gestureMode = 'none';
        return;
      }

      const horizontal = isHorizontalRef.current;
      const axisDelta = horizontal ? dx : dy;
      const axisVel = horizontal ? vx : vy;
      const committed =
        gestureMode === 'flip'
          ? Math.abs(axisDelta) > 42 || Math.abs(axisVel) > 0.32
          : (Math.abs(axisDelta) > 36 || Math.abs(axisVel) > 0.35) &&
          Math.abs(axisDelta) > Math.abs(horizontal ? dy : dx) * 1.1;

      if (committed) {
        const dir: 1 | -1 = axisDelta >= 0 ? 1 : -1;
        const next = !showBackRef.current;
        showBackRef.current = next;
        setShowBack(next);
        const targetDeg = dragBaseFlip + dir * 180;
        flipDegRef.current = targetDeg;
        tick();
        Animated.spring(flip, {
          toValue: targetDeg,
          damping: 19,
          stiffness: 145,
          mass: 0.85,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && flipDegRef.current === targetDeg) {
            const norm = ((targetDeg % 360) + 360) % 360;
            flipDegRef.current = norm;
            flip.setValue(norm);
          }
        });
      } else if (gestureMode === 'flip') {
        Animated.spring(flip, {
          toValue: dragBaseFlip,
          damping: 20,
          stiffness: 180,
          mass: 0.8,
          useNativeDriver: true,
        }).start();
      }
      gestureMode = 'none';
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const touches = e.nativeEvent.touches || [];
        Animated.timing(glareOpacity, { toValue: 1, duration: 350, useNativeDriver: true }).start();
        if (touches.length >= 2) {
          gestureMode = 'twist';
          twistStartAngle = getTouchAngle(touches);
          twistStartTurn = isHorizontalRef.current ? 0 : 1;
          currentTurnVal = twistStartTurn;
          return;
        }
        gestureMode = 'none';
        dragBaseFlip = flipDegRef.current;
        track(e.nativeEvent.locationX, e.nativeEvent.locationY);
      },
      onPanResponderMove: (e, g) => {
        const touches = e.nativeEvent.touches || [];
        if (touches.length >= 2) {
          if (gestureMode !== 'twist') {
            gestureMode = 'twist';
            twistStartAngle = getTouchAngle(touches);
            twistStartTurn = isHorizontalRef.current ? 0 : 1;
          }
          let angleDiff = getTouchAngle(touches) - twistStartAngle;
          if (angleDiff > 180) angleDiff -= 360;
          if (angleDiff < -180) angleDiff += 360;
          currentTurnVal = Math.max(0, Math.min(1, twistStartTurn + angleDiff / 90));
          turn.setValue(currentTurnVal);
          return;
        }

        const horizontal = isHorizontalRef.current;
        const axisDelta = horizontal ? g.dx : g.dy;
        const perpDelta = horizontal ? g.dy : g.dx;
        if (gestureMode === 'none' && Math.abs(axisDelta) > 10 && Math.abs(axisDelta) > Math.abs(perpDelta) * 1.1) {
          gestureMode = 'flip';
        }
        if (gestureMode === 'flip') {
          const dragDeg = Math.max(-175, Math.min(175, (axisDelta / 165) * 180));
          flip.setValue(dragBaseFlip + dragDeg);
          return;
        }
        track(e.nativeEvent.locationX, e.nativeEvent.locationY);
      },
      onPanResponderRelease: (_e, g) => {
        const moved = Math.hypot(g.dx, g.dy);
        if (gestureMode === 'none' && moved < 8) {
          const now = Date.now();
          if (now - lastTapTs < 280) {
            lastTapTs = 0;
            toggleOrientation();
          } else {
            lastTapTs = now;
          }
        }
        settleGesture(g.dx, g.dy, g.vx, g.vy);
      },
      onPanResponderTerminate: () => settleGesture(0, 0, 0, 0),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.w, stage.h]);

  // Metal reflection follows the touch light (glare 0.15..0.85 → -1..1).
  const lightShift = useMemo(
    () => glareX.interpolate({ inputRange: [0.15, 0.85], outputRange: [-1, 1], extrapolate: 'clamp' }),
    [glareX],
  );

  const glareSize = cardW * 1.4;

  const tabW = (contentW - 32 - 8) / 4; // dock padding 16*2, tab track padding 4*2

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={() => dismiss()}
    >
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: enter }]}>
          <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
            <Defs>
              <Pattern id="fintechPrecisionGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                <Line x1="32" y1="0" x2="32" y2="32" stroke="#E4E4E7" strokeWidth="0.6" />
                <Line x1="0" y1="32" x2="32" y2="32" stroke="#E4E4E7" strokeWidth="0.6" />
              </Pattern>
              <RadialGradient id="fintechStageWash" cx="50%" cy="38%" r="62%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <Stop offset="55%" stopColor="#F4F4F5" stopOpacity="0.45" />
                <Stop offset="100%" stopColor="#FAFAFB" stopOpacity="0.95" />
              </RadialGradient>
              <RadialGradient id="fintechGridFade" cx="50%" cy="40%" r="55%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </RadialGradient>
              <Mask id="fintechGridMask">
                <Rect width="390" height="844" fill="url(#fintechGridFade)" />
              </Mask>
            </Defs>
            <Rect width="390" height="844" fill="url(#fintechPrecisionGrid)" mask="url(#fintechGridMask)" opacity="0.65" />
            <Rect width="390" height="844" fill="url(#fintechStageWash)" />
          </Svg>
        </Animated.View>
        <View style={[styles.column, { width: Math.min(winW, 402) }]}>
          {/* ── Top bar ── */}
          <Animated.View style={[styles.header, { opacity: enter }]}>
            <Pressable
              onPress={() => dismiss()}
              accessibilityRole="button"
              accessibilityLabel="Back"
              style={({ pressed }) => [styles.backBtn, pressed && { backgroundColor: '#EAEAEE' }]}
            >
              <ChevronLeft size={20} color={INK} strokeWidth={2.2} />
            </Pressable>
            <Animated.Text
              style={[
                styles.headerLabel,
                {
                  opacity: enter,
                  transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }) }],
                },
              ]}
            >
              CUSTOMIZE
            </Animated.Text>
            <View style={{ width: 36 }} />
          </Animated.View>

          {/* ── Card stage ── */}
          <View
            ref={stageRef}
            collapsable={false}
            style={styles.stage}
            onLayout={(e) => onStageLayout(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
            {...pan.panHandlers}
          >
            <Animated.View
              pointerEvents="none"
              style={{
                opacity: started ? cardFade : 0,
                transform: [
                  { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [flyFrom?.dx ?? 0, 0] }) },
                  { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [flyFrom?.dy ?? 0, 0] }) },
                  { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [flyFrom?.scale ?? 1, 1] }) },
                  { perspective: 1300 },
                  { rotateX: tiltX.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) },
                  { rotateY: tiltY.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) },
                  { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) },
                  { scale: turn.interpolate({ inputRange: [0, 1], outputRange: [1, turnedScale] }) },
                  { scale: morphScale },
                ],
              }}
            >
              <View style={{ width: cardW, height: cardH }}>
                <Animated.View
                  style={[
                    styles.flipFace,
                    {
                      opacity: flip.interpolate({
                        inputRange: [-720, -630.1, -630, -450.1, -450, -270.1, -270, -90.1, -90, 90, 90.1, 270, 270.1, 450, 450.1, 630, 630.1, 720],
                        outputRange: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        { perspective: 1200 },
                        { rotateY: flip.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] }) },
                      ],
                    },
                  ]}
                >
                  <AtelierCardVisual
                    art={draft}
                    width={cardW}
                    title={cardName}
                    whiteText={useDefault && !!defaultArtId}
                    bankArtId={useDefault ? defaultArtId : undefined}
                    last4={last4}
                    elevation="float"
                    sheenKey={sheen}
                    lightShift={lightShift}
                  >
                    {useDefault && defaultArtId ? (
                      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                        {CARD_ART_THUMBS[defaultArtId] ? (
                          <Image source={CARD_ART_THUMBS[defaultArtId]} style={{ width: cardW, height: cardH }} resizeMode="cover" fadeDuration={0} />
                        ) : (
                          <CardArtLayer artId={defaultArtId} width={cardW} height={cardH} />
                        )}
                      </View>
                    ) : null}
                    {/* Deck face cross-fades into the atelier finish while the card lifts */}
                    {originColors && originColors.length >= 2 && flyFrom && !closing ? (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          StyleSheet.absoluteFill,
                          { opacity: fly.interpolate({ inputRange: [0, 0.55], outputRange: [1, 0], extrapolate: 'clamp' }) },
                        ]}
                      >
                        <LinearGradient
                          colors={originColors as [string, string, ...string[]]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                      </Animated.View>
                    ) : null}
                    {/* Dynamic pointer glare */}
                    <Animated.View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        width: glareSize,
                        height: glareSize,
                        left: -glareSize / 2,
                        top: -glareSize / 2,
                        opacity: glareOpacity,
                        transform: [
                          { translateX: glareX.interpolate({ inputRange: [0, 1], outputRange: [0, cardW] }) },
                          { translateY: glareY.interpolate({ inputRange: [0, 1], outputRange: [0, cardH] }) },
                        ],
                      }}
                    >
                      <Svg width={glareSize} height={glareSize}>
                        <Defs>
                          <RadialGradient id="atelierGlare" cx="50%" cy="50%" r="50%">
                            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.28} />
                            <Stop offset="0.54" stopColor="#FFFFFF" stopOpacity={0.06} />
                            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                          </RadialGradient>
                        </Defs>
                        <Rect width={glareSize} height={glareSize} fill="url(#atelierGlare)" />
                      </Svg>
                    </Animated.View>
                  </AtelierCardVisual>
                </Animated.View>
                {/* Back of the card, same art — revealed by the flip */}
                <Animated.View
                  style={[
                    styles.flipFace,
                    StyleSheet.absoluteFill,
                    {
                      opacity: flip.interpolate({
                        inputRange: [-720, -630.1, -630, -450.1, -450, -270.1, -270, -90.1, -90, 90, 90.1, 270, 270.1, 450, 450.1, 630, 630.1, 720],
                        outputRange: [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        { perspective: 1200 },
                        { rotateY: flip.interpolate({ inputRange: [-720, 720], outputRange: ['-540deg', '900deg'] }) },
                      ],
                    },
                  ]}
                >
                  <AtelierCardBack art={draft} bankArtId={useDefault ? defaultArtId : undefined} width={cardW} last4={last4} elevation="float" lightShift={lightShift} />
                </Animated.View>
              </View>
            </Animated.View>
          </View>

          {/* ── Customize dock ── */}
          <Animated.View
            style={[
              styles.dock,
              {
                opacity: dock,
                transform: [{ translateY: dock.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }],
              },
            ]}
          >
            {defaultArtId ? (
                <View style={styles.modeTrack}>
                  <Animated.View
                    style={[
                      styles.modePill,
                      {
                        width: (contentW - 36 - 8) / 2,
                        transform: [
                          {
                            translateX: modeAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, (contentW - 36 - 8) / 2],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                  {[
                    { id: true, label: 'Card art' },
                    { id: false, label: 'Custom design' },
                  ].map((m) => {
                    const active = useDefault === m.id;
                    return (
                      <Pressable
                        key={m.label}
                        onPress={() => switchMode(m.id)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        style={styles.modeBtn}
                      >
                        <Text style={[styles.modeLabel, active && styles.modeLabelActive]}>{m.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
            ) : null}
                {useDefault && defaultArtId ? (
              <Animated.View
                style={{
                  opacity: modeAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] }),
                  transform: [{ translateY: modeAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }) }],
                }}
              >
                <Text style={styles.modeHint}>Original card art active. Switch to Custom design to personalize finish &amp; palette.</Text>
              </Animated.View>
                ) : (
                    <Animated.View
                      style={{
                        opacity: defaultArtId ? modeAnim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.4, 1] }) : 1,
                        transform: [
                          { translateY: defaultArtId ? modeAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) : 0 },
                        ],
                      }}
                    >
                      {/* Minimal icon tabs */}
                      <View style={styles.tabTrack}>
                        <Animated.View
                          style={[
                            styles.tabPill,
                            {
                              width: (contentW - 36 - 8) / 4,
                              transform: [
                                {
                                  translateX: tabPill.interpolate({
                                    inputRange: [0, 3],
                                    outputRange: [0, ((contentW - 36 - 8) / 4) * 3],
                                  }),
                                },
                              ],
                            },
                          ]}
                        />
                        {TABS.map(({ id, label, Icon }, i) => {
                          const active = tab === id;
                          return (
                            <Pressable
                              key={id}
                              onPress={() => selectTab(id, i)}
                              accessibilityRole="tab"
                              accessibilityState={{ selected: active }}
                              style={styles.tabBtn}
                            >
                              <Icon size={15} color={active ? INK : MUTED_FG} strokeWidth={2.2} />
                              <Text style={[styles.tabLabel, { color: active ? INK : MUTED_FG }]}>{label}</Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      {/* Option controls */}
                      <View style={styles.options}>
                        {tab === 'color' ? (
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.swatchRow}
                          >
                            {CARD_PALETTES.map((p) => {
                              const selected = draft.paletteId === p.id;
                              return (
                                <Pressable
                                  key={p.id}
                                  onPress={() => update({ paletteId: p.id })}
                                  accessibilityLabel={p.label}
                                  accessibilityState={{ selected }}
                                  style={styles.swatchItem}
                                >
                                  <View style={[styles.swatchRing, selected && styles.swatchRingActive]}>
                                    <LinearGradient
                                      colors={p.swatch}
                                      start={{ x: 0, y: 0 }}
                                      end={{ x: 1, y: 1 }}
                                      style={styles.swatch}
                                    >
                                      {selected ? (
                              <Check size={18} strokeWidth={2.6} color={p.lightSurface ? '#1C1C1E' : '#FFFFFF'} />
                                      ) : null}
                                    </LinearGradient>
                                  </View>
                                  <Text style={[styles.swatchLabel, selected && styles.swatchLabelActive]}>{p.label}</Text>
                                </Pressable>
                              );
                            })}
                          </ScrollView>
                        ) : null}

                        {tab !== 'color' ? (
                          <View style={styles.grid}>
                            {(tab === 'finish' ? FINISH_OPTIONS : tab === 'pattern' ? PATTERN_OPTIONS : EMBLEM_OPTIONS).map(
                              (item) => {
                                const key = tab === 'finish' ? 'finish' : tab === 'pattern' ? 'pattern' : 'emblem';
                                const selected = (draft as unknown as Record<string, string>)[key] === item.id;
                                return (
                                  <Pressable
                                    key={item.id}
                                    onPress={() => update({ [key]: item.id } as Partial<CardArtStyle>)}
                                    accessibilityState={{ selected }}
                                    style={({ pressed }) => [
                                      styles.chip,
                                      selected ? styles.chipActive : pressed && { backgroundColor: '#EFEFF3' },
                                    ]}
                                  >
                                    <Text style={[styles.chipLabel, selected && styles.chipLabelActive]} numberOfLines={1}>
                                      {item.label}
                                    </Text>
                                  </Pressable>
                                );
                              },
                            )}
                          </View>
                        ) : null}
                      </View>

                  </Animated.View>
            )}

                {/* Bottom actions */}
                <View style={styles.actions}>
                  <Pressable
                    onPress={reset}
                    disabled={!hasChanges || useDefault}
                    accessibilityLabel="Reset changes"
                    style={({ pressed }) => [
                      styles.resetBtn,
                      (!hasChanges || useDefault) && { opacity: 0.35 },
                      pressed && { backgroundColor: MUTED_BG },
                    ]}
                  >
                    <RotateCcw size={16} color={INK} strokeWidth={2.2} />
                  </Pressable>
                  <Pressable
                    onPress={save}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.doneBtn, pressed && { transform: [{ scale: 0.98 }] }]}
                  >
                    <Text style={styles.doneLabel}>Done</Text>
                  </Pressable>
                </View>
              </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  backdrop: {
    backgroundColor: '#FAFAFB',
  },
  column: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  flipFace: {},
  flipBtnRow: {
    alignItems: 'center',
    marginBottom: 10,
  },
  flipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F4F4F6',
  },
  flipBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: INK,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: MUTED_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.7,
    color: MUTED_FG,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  dock: {
    width: '100%',
    marginTop: 14,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    backgroundColor: 'rgba(255,255,255,0.97)',
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.07,
    shadowRadius: 22,
    elevation: Platform.OS === 'android' ? 8 : 0,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F5',
    borderRadius: 16,
    padding: 4,
    height: 44,
    alignItems: 'center',
  },
  tabPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
  },
  tabLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  options: {
    marginTop: 16,
    minHeight: 92,
    justifyContent: 'center',
  },
  swatchRow: {
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  swatchItem: {
    alignItems: 'center',
    gap: 7,
  },
  swatchRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchRingActive: {
    borderColor: INK,
    transform: [{ scale: 1.06 }],
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: MUTED_FG,
  },
  swatchLabelActive: {
    color: INK,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    gap: 9,
  },
  chip: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 6,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E4E4E7',
    backgroundColor: '#FAFAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: INK,
    borderColor: INK,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: INK,
    letterSpacing: -0.1,
  },
  chipLabelActive: {
    color: '#FFFFFF',
  },
  modeTrack: {
    flexDirection: 'row',
    backgroundColor: '#F1F1F4',
    borderRadius: 22,
    padding: 4,
    height: 44,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
    position: 'relative',
  },
  modePill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 18,
    backgroundColor: '#18181B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  modeBtn: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  modeLabel: { fontSize: 13, fontWeight: '600', color: '#52525B' },
  modeLabelActive: { color: '#FFFFFF', fontWeight: '700' },
  modeHint: { fontSize: 13, lineHeight: 19, color: '#71717A', textAlign: 'center', paddingVertical: 20, paddingHorizontal: 10 },
  actions: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resetBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E4E4E7',
    backgroundColor: '#FAFAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
