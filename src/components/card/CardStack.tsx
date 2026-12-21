import { CardArtLayer, presetArtKey } from '@/components/card/LifestyleCardArt';
import { CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { AtelierSkin } from '@/components/pay/atelier/AtelierCardSurface';
import { CardArtMap, CardArtStyle, getPalette } from '@/constants/cardAtelier';
import { AppCardItem } from '@/context/CardContext';
import { cardArtForSavedCard } from '@/utils/cardBin';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

export interface CardStackItem {
  id: string;
  title: string;
  subtitle: string;
  last4?: string;
  expiry?: string;
  color: string;
  gradient?: readonly [string, string, ...string[]];
  ink: string;
  topRightInk?: string;
  bottomLeftInk?: string;
  bottomRightInk?: string;
  isLight?: boolean;
  artId?: string;
  atelierArt?: CardArtStyle;
}

const SAMPLE_CARDS: CardStackItem[] = [
  { id: 'pay', title: 'Cikka Pay', subtitle: 'Pay your bills', color: '#C3B6FF', ink: '#19112E' },
  { id: 'points', title: 'CI Points', subtitle: 'Your rewards balance', color: '#F0EEF5', ink: '#19112E' },
  { id: 'mall', title: 'Cikka Mall', subtitle: 'Explore the store', color: '#241B35', ink: '#FFFFFF' },
  { id: 'offers', title: 'Offers', subtitle: 'Discover new deals', color: '#E86C51', ink: '#21120E' },
  { id: 'rewards', title: 'Rewards', subtitle: 'Redeem your points', color: '#EDC458', ink: '#20180A' },
  { id: 'history', title: 'Activity', subtitle: 'View recent transactions', color: '#1C5144', ink: '#FFFFFF' },
];

// Each pair is [card width, top edge] on a 356-unit canvas.
// Front card stays at [296, 282] so tapping into SavedCardsScreen morphs 1:1 without any jump.
const DEPTHS: [number, number][] = [
  [296, 282],
  [244, 224],
  [196, 182],
  [152, 154],
  [112, 136],
  [76, 124],
];

// Gentle forward glide (1.035x instead of the old 1.50x face-lunge) + soft dissolve.
const EXIT: [number, number] = [306, 418];

// Resting opacity at each depth [0..5] + exit (index 6).
const DEPTH_OPACITY = [1, 0.96, 0.88, 0.72, 0.46, 0, 0];

// Continuous S-curves from t=0..1 (eliminates the old 0..0.54 dead-zone + violent slingshot).
// Each tuple is [time, spatialProgress, opacityProgress].
const MOTION: [number, number, number][][] = [
  // depth 0 -> exit: immediate smooth 1:1 glide + progressive fade-out
  [
    [0, 0, 0],
    [0.16, 0.08, 0.06],
    [0.34, 0.24, 0.22],
    [0.52, 0.47, 0.46],
    [0.7, 0.71, 0.72],
    [0.86, 0.9, 0.91],
    [1, 1, 1],
  ],
  // depth 1 -> 0: rises smoothly into the hero slot
  [
    [0, 0, 0],
    [0.18, 0.08, 0.1],
    [0.38, 0.27, 0.3],
    [0.58, 0.54, 0.58],
    [0.78, 0.8, 0.82],
    [0.92, 0.95, 0.96],
    [1, 1, 1],
  ],
  // depth 2 -> 1
  [
    [0, 0, 0],
    [0.2, 0.1, 0.12],
    [0.42, 0.32, 0.35],
    [0.64, 0.61, 0.64],
    [0.84, 0.86, 0.88],
    [1, 1, 1],
  ],
  // depth 3 -> 2
  [
    [0, 0, 0],
    [0.22, 0.12, 0.15],
    [0.46, 0.38, 0.4],
    [0.68, 0.67, 0.7],
    [0.86, 0.89, 0.9],
    [1, 1, 1],
  ],
  // depth 4 -> 3
  [
    [0, 0, 0],
    [0.24, 0.14, 0.16],
    [0.5, 0.44, 0.46],
    [0.74, 0.75, 0.76],
    [1, 1, 1],
  ],
  // depth 5 -> 4
  [
    [0, 0, 0],
    [0.26, 0.16, 0.18],
    [0.54, 0.5, 0.52],
    [0.78, 0.82, 0.82],
    [1, 1, 1],
  ],
];

const FALLBACK_PALETTES = [
  { color: '#241B35', ink: '#FFFFFF' },
  { color: '#1C5144', ink: '#FFFFFF' },
  { color: '#C3B6FF', ink: '#19112E' },
  { color: '#093A74', ink: '#FFFFFF' },
  { color: '#EDC458', ink: '#20180A' },
  { color: '#E86C51', ink: '#21120E' },
];

function resolveSavedCardGradient(
  card: AppCardItem,
  fallbackColor: string
): readonly [string, string, ...string[]] | undefined {
  const rawName = (card.name || '').toLowerCase().trim();
  const rawBank = (card.bankName || '').toLowerCase().trim();
  const rawType = (card.bankType || '').toLowerCase().trim();

  const match = CIKKA_BANKS.find((b) => {
    if (b.id === 'other') return false;
    if (rawType && b.id === rawType) return true;
    if (rawName && (rawName.includes(b.id) || b.name.toLowerCase().includes(rawName))) return true;
    if (rawBank && (rawBank.includes(b.id) || b.name.toLowerCase().includes(rawBank))) return true;
    return false;
  });

  if (match) return match.bgGradient;
  if (card.gradient && card.gradient.length >= 2) {
    return card.gradient as readonly [string, string, ...string[]];
  }
  if (card.color) return [card.color, fallbackColor];
  return undefined;
}

export function mapSavedCardsToStackItems(
  savedCards: AppCardItem[],
  options?: { artMap?: CardArtMap; presetArtMap?: Record<string, string> }
): CardStackItem[] {
  return savedCards.map((card, i) => {
    const palette = FALLBACK_PALETTES[i % FALLBACK_PALETTES.length];
    const atelierArt = options?.artMap?.[card.id];
    const atelierPalette = atelierArt ? getPalette(atelierArt.paletteId) : null;
    const artId = !atelierArt
      ? cardArtForSavedCard(card) || options?.presetArtMap?.[presetArtKey(card)]
      : undefined;
    const gradient = resolveSavedCardGradient(card, palette.color);
    const bgColor =
      (atelierPalette && atelierPalette.colors[0]) ||
      (gradient && gradient[0]) ||
      (card.gradient && card.gradient[0]) ||
      card.color ||
      palette.color;

    const contrast = resolveCardContrast({
      artId,
      palette: atelierPalette,
      colors: gradient ?? card.gradient,
      color: bgColor,
    });

    return {
      id: card.id,
      title: card.bankName || card.name || 'Credit Card',
      subtitle: card.name || 'Saved Card',
      last4: card.last4,
      expiry: card.expiry,
      color: bgColor,
      gradient,
      ink: contrast.inkColor,
      topRightInk: contrast.topRightInk,
      bottomLeftInk: contrast.bottomLeftInk,
      bottomRightInk: contrast.bottomRightInk,
      isLight: contrast.isLight,
      artId,
      atelierArt,
    };
  });
}

function createTrack(index: number, count: number, unit: number, crop: number, exitTop = EXIT[1]) {
  const inputRange: number[] = [];
  const scales: number[] = [];
  const offsets: number[] = [];
  const opacities: number[] = [];
  const firstStep = Math.max(0, index - 5);
  const lastStep = Math.min(index, count - 1);

  if (firstStep > 0) {
    // Keep cards deeper than 5 layers cleanly invisible before they enter the stack.
    const [deepW, deepTop] = DEPTHS[5];
    const deepScale = deepW / 296;
    inputRange.push(firstStep - 0.001);
    scales.push(deepScale);
    offsets.push((deepTop - crop + 92 * (deepScale - 1)) * unit);
    opacities.push(0);
  }

  for (let step = firstStep; step <= lastStep; step += 1) {
    const depth = index - step;
    const [startWidth, startTop] = DEPTHS[depth];
    const [endWidth, endTop] = depth === 0 ? ([EXIT[0], exitTop] as [number, number]) : DEPTHS[depth - 1];
    const startOpacity = DEPTH_OPACITY[depth];
    const endOpacity = depth === 0 ? (step === count - 1 ? 1 : DEPTH_OPACITY[6]) : DEPTH_OPACITY[depth - 1];

    for (const [time, progress, opacityProgress] of MOTION[depth]) {
      if (time === 0 && inputRange.length && step > firstStep) continue;

      const scale = (startWidth + (endWidth - startWidth) * progress) / 296;
      const top = startTop + (endTop - startTop) * progress;
      const opacity = startOpacity + (endOpacity - startOpacity) * opacityProgress;

      inputRange.push(step + time);
      scales.push(scale);
      offsets.push((top - crop + 92 * (scale - 1)) * unit);
      opacities.push(opacity);
    }
  }

  if (inputRange.length === 1) {
    inputRange.push(inputRange[0] + 1);
    scales.push(scales[0]);
    offsets.push(offsets[0]);
    opacities.push(opacities[0]);
  }

  return { inputRange, scales, offsets, opacities };
}

export interface CardStackProps {
  cards?: CardStackItem[];
  compact?: boolean;
  fullScreen?: boolean;
  hiddenCardId?: string | null;
  onCardPress?: (card: CardStackItem, index: number) => void;
  style?: StyleProp<ViewStyle>;
}

/** Critically damped velvety spring — zero bounce, smooth momentum carry-through. */
const SETTLE_SPRING = { damping: 28, stiffness: 150, mass: 1.0 };

/**
 * One card in the stack. Its position/scale/opacity are computed on the UI thread from `clock`.
 */
const StackCard = React.memo(function StackCard({
  card,
  clock,
  edgePull,
  inputRange,
  scales,
  offsets,
  opacities,
  unit,
  hidden,
}: {
  card: CardStackItem;
  clock: SharedValue<number>;
  edgePull: SharedValue<number>;
  inputRange: number[];
  scales: number[];
  offsets: number[];
  opacities: number[];
  unit: number;
  hidden?: boolean;
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: hidden ? 0 : interpolate(clock.value, inputRange, opacities, Extrapolation.CLAMP),
    transform: [
      {
        translateY:
          interpolate(clock.value, inputRange, offsets, Extrapolation.CLAMP) + edgePull.value,
      },
      { scale: interpolate(clock.value, inputRange, scales, Extrapolation.CLAMP) },
    ],
  }));

  const contrast = useMemo(
    () =>
      resolveCardContrast({
        artId: card.artId,
        palette: card.atelierArt ? getPalette(card.atelierArt.paletteId) : null,
        colors: card.gradient,
        color: card.color,
        preferredInk: card.ink,
      }),
    [card.artId, card.atelierArt, card.gradient, card.color, card.ink]
  );

  const titleInk = card.ink ? contrast.topLeftInk : contrast.inkColor;
  const subInk = withAlpha(titleInk, contrast.isLight ? 0.74 : 0.78);
  const numberInk = card.bottomLeftInk ?? contrast.bottomLeftInk;
  const expiryInk = withAlpha(card.bottomRightInk ?? contrast.bottomRightInk, 0.82);
  const hasArtOverlay = Boolean(card.artId);

  return (
    <Reanimated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.card,
        {
          left: 30 * unit,
          width: 296 * unit,
          height: 184 * unit,
          borderRadius: 14 * unit,
          backgroundColor: card.color,
        },
        animatedStyle,
      ]}
    >
      {!card.artId && !card.atelierArt && card.gradient && card.gradient.length >= 2 ? (
        <LinearGradient
          pointerEvents="none"
          colors={card.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      {card.atelierArt ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <AtelierSkin art={card.atelierArt} />
        </View>
      ) : card.artId ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <CardArtLayer artId={card.artId} />
          {contrast.artScrimColor ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: contrast.artScrimColor }]} />
          ) : null}
        </View>
      ) : null}

      <View style={[styles.cardInner, { padding: 18 * unit }]}>
        <View>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { color: titleInk, fontSize: 18 * unit },
              hasArtOverlay ? textHaloForInk(titleInk) : null,
            ]}
          >
            {card.title}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              { color: subInk, fontSize: 12 * unit, marginTop: 2 * unit },
              hasArtOverlay ? textHaloForInk(titleInk) : null,
            ]}
          >
            {card.subtitle}
          </Text>
        </View>

        {card.last4 ? (
          <View style={styles.cardBottomRow}>
            <Text
              style={[
                styles.cardNumber,
                { color: numberInk, fontSize: 13 * unit },
                hasArtOverlay ? textHaloForInk(numberInk) : null,
              ]}
            >
              •••• •••• •••• {card.last4}
            </Text>
            {card.expiry ? (
              <Text
                style={[
                  styles.cardExpiry,
                  { color: expiryInk, fontSize: 11 * unit },
                  hasArtOverlay ? textHaloForInk(card.bottomRightInk ?? contrast.bottomRightInk) : null,
                ]}
              >
                EXP {card.expiry}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </Reanimated.View>
  );
});

function CardStack({
  cards = SAMPLE_CARDS,
  compact = false,
  fullScreen = false,
  hiddenCardId = null,
  onCardPress,
  style,
}: CardStackProps) {
  const [width, setWidth] = useState(0);
  const clock = useSharedValue(0);
  const edgePull = useSharedValue(0);
  const dragStartIndex = useSharedValue(0);
  const count = cards.length;
  const maxIndex = Math.max(0, count - 1);
  const unit = width / 356;
  const crop = compact ? 138 : 0;
  const exitTop = EXIT[1];
  const ready = width > 0 && count > 0;

  useEffect(() => {
    clock.value = Math.min(Math.max(0, Math.round(clock.value)), maxIndex);
  }, [clock, maxIndex]);

  const onCardPressRef = useRef(onCardPress);
  onCardPressRef.current = onCardPress;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const pressCardAt = useCallback((idx: number) => {
    const activeCard = cardsRef.current[idx];
    if (activeCard) onCardPressRef.current?.(activeCard, idx);
  }, []);

  // Smooth 1:1 UI-thread gesture with velocity handoff and soft rubber-band cushion at stack ends.
  const gesture = useMemo(() => {
    const dragDistance = Math.max(145, width * 0.44);
    const multi = count > 1;

    const pan = Gesture.Pan()
      .enabled(multi)
      .minDistance(6)
      .onStart(() => {
        cancelAnimation(clock);
        cancelAnimation(edgePull);
        dragStartIndex.value = Math.max(0, Math.min(maxIndex, clock.value));
      })
      .onUpdate((g) => {
        const primaryDelta =
          Math.abs(g.translationX) > Math.abs(g.translationY) ? -g.translationX : g.translationY;
        const unclamped = dragStartIndex.value + primaryDelta / dragDistance;
        if (unclamped < 0) {
          clock.value = 0;
          edgePull.value = Math.max(-18, unclamped * 22);
        } else if (unclamped > maxIndex) {
          clock.value = maxIndex;
          edgePull.value = Math.min(18, (unclamped - maxIndex) * 22);
        } else {
          clock.value = unclamped;
          edgePull.value = 0;
        }
      })
      .onEnd((g) => {
        const useHorizontal = Math.abs(g.translationX) > Math.abs(g.translationY);
        const primaryDelta = useHorizontal ? -g.translationX : g.translationY;
        const velocityPxPerSec = useHorizontal ? -g.velocityX : g.velocityY;
        const primaryVelocity = velocityPxPerSec / 1000;
        const raw = dragStartIndex.value + primaryDelta / dragDistance;
        const baseIdx = Math.round(dragStartIndex.value);

        let target = Math.round(raw);
        if (Math.abs(primaryVelocity) > 0.22 || Math.abs(raw - dragStartIndex.value) > 0.24) {
          const dir =
            Math.abs(primaryVelocity) > 0.22
              ? Math.sign(primaryVelocity)
              : Math.sign(raw - dragStartIndex.value);
          target = baseIdx + dir;
        }
        target = Math.max(0, Math.min(maxIndex, target));

        const springVel = Math.max(-3.2, Math.min(3.2, velocityPxPerSec / dragDistance));
        clock.value = withSpring(target, { ...SETTLE_SPRING, velocity: springVel });
        edgePull.value = withSpring(0, SETTLE_SPRING);
      });

    const tap = Gesture.Tap()
      .enabled(count > 0)
      .maxDistance(8)
      .maxDuration(5000)
      .onEnd((_e, success) => {
        if (!success) return;
        const idx = Math.max(0, Math.min(maxIndex, Math.round(clock.value)));
        runOnJS(pressCardAt)(idx);
      });

    return Gesture.Race(pan, tap);
  }, [clock, edgePull, dragStartIndex, count, maxIndex, width, pressCardAt]);

  const layers = useMemo(() => {
    if (!ready) return [];
    // Render each card once (no duplicates, no loop wrap-around); back cards first.
    return Array.from({ length: count }, (_, index) => ({
      index,
      ...createTrack(index, count, unit, crop, exitTop),
    })).reverse();
  }, [count, crop, exitTop, ready, unit]);

  if (!count) return null;

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityLabel="Cikka card showcase"
        onLayout={(event) => {
          setWidth(event.nativeEvent.layout.width);
        }}
        style={[
          styles.panel,
          fullScreen
            ? { flex: 1, borderRadius: 0 }
            : {
              aspectRatio: 356 / (compact ? 344 : 633),
              borderRadius: 24 * unit,
            },
          style,
        ]}
      >
        {layers.map(({ index, inputRange, scales, offsets, opacities }) => {
          const card = cards[index];
          return (
            <StackCard
              key={card.id || index}
              card={card}
              clock={clock}
              edgePull={edgePull}
              inputRange={inputRange}
              scales={scales}
              offsets={offsets}
              opacities={opacities}
              unit={unit}
              hidden={Boolean(hiddenCardId && card.id === hiddenCardId)}
            />
          );
        })}
      </View>
    </GestureDetector>
  );
}

// PERF: memoized so a parent re-render (e.g. opening a card's details) doesn't re-render every card.
export default React.memo(CardStack);

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    backgroundColor: '#E1E2E4',
    overflow: 'hidden',
  },
  card: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 8,
  },
  cardInner: {
    flex: 1,
    justifyContent: 'space-between',
  },
  title: {
    fontWeight: '800',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardNumber: {
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  cardExpiry: {
    fontWeight: '600',
  },
});
