// Card Atelier Studio — full-screen premium card customization for Cikka Pay.
// RN port of card-atelier's "customize" mode: the card glides in, turns 90°,
// floats with pointer tilt + glare, and a vertical dock edits Color / Finish /
// Texture / Mark with a specular sheen sweep on every change.
import '@/utils/applyGlobalFont';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Check, ChevronLeft, FlipHorizontal2, Layers, Palette, RotateCcw, Shapes, Sparkles } from 'lucide-react-native';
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

  const hasChanges = !isSameArt(draft, base);

  // ── Motion values ──
  const turn = useState(() => new Animated.Value(0))[0]; // 0 = flat, 1 = turned 90°
  const flip = useState(() => new Animated.Value(0))[0]; // 0 = front, 1 = back
  const [showBack, setShowBack] = useState(false);
  // Always open the studio on the front face.
  useEffect(() => {
    if (visible) {
      setShowBack(false);
      flip.setValue(0);
    }
  }, [visible, flip]);
  const toggleFlip = () => {
    const next = !showBack;
    setShowBack(next);
    Animated.spring(flip, { toValue: next ? 1 : 0, damping: 18, stiffness: 140, mass: 0.9, useNativeDriver: true }).start();
  };
  const enter = useState(() => new Animated.Value(0))[0]; // backdrop + header fade-in
  const fly = useState(() => new Animated.Value(0))[0]; // 0 = sitting in deck slot, 1 = centered in studio
  const dock = useState(() => new Animated.Value(0))[0]; // dock slide-up
  const tabPill = useState(() => new Animated.Value(0))[0];
  const tiltX = useState(() => new Animated.Value(0))[0];
  const tiltY = useState(() => new Animated.Value(0))[0];
  const glareX = useState(() => new Animated.Value(0.5))[0];
  const glareY = useState(() => new Animated.Value(0.5))[0];
  const glareOpacity = useState(() => new Animated.Value(0))[0];

  // Card geometry: full content width (max 362), shrunk if the turned card would overflow the stage.
  const contentW = Math.min(winW, 402) - 40;
  const cardW = contentW;
  const cardH = cardW / ATELIER_CARD_RATIO;
  const turnedScale = stage.h > 0 ? Math.min(0.92, (stage.h * 0.94) / cardW) : 0.92;

  // Reset on open; the motion itself starts once the stage is measured (first frame).
  useEffect(() => {
    if (!visible) return;
    closingRef.current = false;
    startedRef.current = false;
    setStarted(false);
    setFlyFrom(null);
    setDraft(initialArt ?? DEFAULT_CARD_ART);
    setUseDefault(!!defaultArtId && !!startWithDefault);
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

  const dismiss = (after?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    const back = !!flyFrom;
    Animated.parallel([
      Animated.timing(dock, { toValue: 0, duration: 320, easing: SOFT, useNativeDriver: true }),
      Animated.timing(turn, { toValue: 0, duration: 560, easing: SILK, useNativeDriver: true }),
      back
        ? Animated.timing(fly, { toValue: 0, duration: 600, delay: 180, easing: SILK, useNativeDriver: true })
        : Animated.timing(fly, { toValue: 1, duration: 0, useNativeDriver: true }),
      Animated.timing(enter, { toValue: 0, duration: 420, delay: back ? 300 : 200, easing: SOFT, useNativeDriver: true }),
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

  const selectTab = (id: DockTab, index: number) => {
    setTab(id);
    Animated.timing(tabPill, { toValue: index, duration: 450, easing: SOFT, useNativeDriver: true }).start();
  };

  // ── Pointer tilt + glare (touch-driven) ──
  const springTo = (v: Animated.Value, toValue: number) =>
    Animated.spring(v, { toValue, stiffness: 120, damping: 22, mass: 1, useNativeDriver: true }).start();

  const pan = useMemo(() => {
    const track = (x: number, y: number) => {
      if (!stage.w || !stage.h) return;
      const fx = Math.min(1, Math.max(0, x / stage.w));
      const fy = Math.min(1, Math.max(0, y / stage.h));
      springTo(tiltX, 7 - fy * 14); // rotateX: [7, -7]
      springTo(tiltY, -8 + fx * 16); // rotateY: [-8, 8]
      // Card is turned 90° clockwise: card-local x follows screen y, local y follows inverted screen x.
      springTo(glareX, 0.15 + fy * 0.7);
      springTo(glareY, 0.15 + (1 - fx) * 0.7);
    };
    const release = () => {
      springTo(tiltX, 0);
      springTo(tiltY, 0);
      springTo(glareX, 0.5);
      springTo(glareY, 0.5);
      Animated.timing(glareOpacity, { toValue: 0, duration: 450, useNativeDriver: true }).start();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        Animated.timing(glareOpacity, { toValue: 1, duration: 450, useNativeDriver: true }).start();
        track(e.nativeEvent.locationX, e.nativeEvent.locationY);
      },
      onPanResponderMove: (e) => track(e.nativeEvent.locationX, e.nativeEvent.locationY),
      onPanResponderRelease: release,
      onPanResponderTerminate: release,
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
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: enter }]} />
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
                opacity: started ? 1 : 0,
                transform: [
                  { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [flyFrom?.dx ?? 0, 0] }) },
                  { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [flyFrom?.dy ?? 0, 0] }) },
                  { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [flyFrom?.scale ?? 1, 1] }) },
                  { perspective: 1300 },
                  { rotateX: tiltX.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) },
                  { rotateY: tiltY.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] }) },
                  { rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) },
                  { scale: turn.interpolate({ inputRange: [0, 1], outputRange: [1, turnedScale] }) },
                ],
              }}
            >
              <View style={{ width: cardW, height: cardH }}>
              <Animated.View
                style={[
                  styles.flipFace,
                  {
                    opacity: flip.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] }),
                    transform: [
                      { perspective: 1200 },
                      { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) },
                    ],
                  },
                ]}
              >
              <AtelierCardVisual
                art={draft}
                width={cardW}
                title={cardName}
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
                {originColors && originColors.length >= 2 && flyFrom ? (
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
                    opacity: flip.interpolate({ inputRange: [0, 0.499, 0.5, 1], outputRange: [0, 0, 1, 1] }),
                    transform: [
                      { perspective: 1200 },
                      { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] }) },
                    ],
                  },
                ]}
              >
                <AtelierCardBack art={draft} bankArtId={useDefault ? defaultArtId : undefined} width={cardW} last4={last4} elevation="float" lightShift={lightShift} />
              </Animated.View>
              </View>
            </Animated.View>
          </View>

          {/* ── Flip card ── */}
          <Animated.View style={[styles.flipBtnRow, { opacity: dock }]}>
            <Pressable
              onPress={toggleFlip}
              accessibilityRole="button"
              accessibilityLabel={showBack ? 'Show front of card' : 'Show back of card'}
              style={({ pressed }) => [styles.flipBtn, pressed && { backgroundColor: '#EAEAEE' }]}
            >
              <FlipHorizontal2 size={15} color={INK} strokeWidth={2.2} />
              <Text style={styles.flipBtnText}>{showBack ? 'Show front' : 'Flip card'}</Text>
            </Pressable>
          </Animated.View>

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
              <View style={styles.modeRow}>
                {[
                  { id: true, label: 'Card art' },
                  { id: false, label: 'Custom design' },
                ].map((m) => {
                  const active = useDefault === m.id;
                  return (
                    <Pressable
                      key={m.label}
                      onPress={() => {
                        setUseDefault(m.id);
                        setSheen((n) => n + 1);
                        tick();
                      }}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      style={[styles.modeBtn, active && styles.modeBtnActive]}
                    >
                      <Text style={[styles.modeLabel, active && styles.modeLabelActive]}>{m.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            {useDefault && defaultArtId ? (
              <Text style={styles.modeHint}>Your card's original design. Switch to Custom design to style it your way.</Text>
            ) : (
            <>
            {/* Minimal icon tabs */}
            <View style={styles.tabTrack}>
              <Animated.View
                style={[
                  styles.tabPill,
                  {
                    width: tabW,
                    transform: [
                      {
                        translateX: tabPill.interpolate({
                          inputRange: [0, 3],
                          outputRange: [0, tabW * 3],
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
                    <Icon size={14} color={active ? INK : MUTED_FG} strokeWidth={2.2} />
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
                              <Check size={16} strokeWidth={2.6} color={p.lightSurface ? '#1C1C1E' : '#FFFFFF'} />
                            ) : null}
                          </LinearGradient>
                        </View>
                        <Text style={styles.swatchLabel}>{p.label}</Text>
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
                            selected ? styles.chipActive : pressed && { backgroundColor: MUTED_BG },
                          ]}
                        >
                          <Text style={[styles.chipLabel, selected && styles.chipLabelActive]}>{item.label}</Text>
                        </Pressable>
                      );
                    },
                  )}
                </View>
              ) : null}
            </View>

            </>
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
    backgroundColor: '#FFFFFF',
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
  flipFace: {
    backfaceVisibility: 'hidden',
  },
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
    marginTop: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: 'rgba(255,255,255,0.96)',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: Platform.OS === 'android' ? 8 : 0,
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: MUTED_BG,
    borderRadius: 16,
    padding: 4,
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
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  options: {
    marginTop: 16,
    minHeight: 76,
    justifyContent: 'center',
  },
  swatchRow: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  swatchItem: {
    alignItems: 'center',
    gap: 6,
  },
  swatchRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: MUTED_FG,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingHorizontal: 2,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: INK,
    borderColor: INK,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: INK,
  },
  chipLabelActive: {
    color: '#FFFFFF',
  },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  modeBtn: { flex: 1, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F5' },
  modeBtnActive: { backgroundColor: '#1C1C1E' },
  modeLabel: { fontSize: 13, fontWeight: '700', color: '#3A3A44' },
  modeLabelActive: { color: '#FFFFFF' },
  modeHint: { fontSize: 13, lineHeight: 19, color: '#6B6B76', textAlign: 'center', paddingVertical: 18, paddingHorizontal: 8 },
  actions: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resetBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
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
