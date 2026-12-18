import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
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
import { LinearGradient } from 'expo-linear-gradient';
import { CardArtLayer, presetArtKey } from '@/components/card/LifestyleCardArt';
import { CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { AtelierSkin } from '@/components/pay/atelier/AtelierCardSurface';
import { CardArtMap, CardArtStyle, getPalette } from '@/constants/cardAtelier';
import { AppCardItem } from '@/context/CardContext';
import { cardArtForSavedCard } from '@/utils/cardBin';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';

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
const DEPTHS: [number, number][] = [
  [296, 282],
  [222, 212],
  [148, 179],
  [98, 164],
  [60, 153],
  [0, 161],
];

const EXIT: [number, number] = [444, 650];
const MOTION: [number, number][][] = [
  [[0, 0], [0.54, 0], [0.60, 0.04], [0.70, 0.42], [0.82, 0.76], [0.96, 1], [1, 1]],
  [[0, 0], [0.49, 0], [0.56, 0.12], [0.66, 0.53], [0.77, 0.84], [0.94, 0.99], [1, 1]],
  [[0, 0], [0.42, 0], [0.55, 0.35], [0.69, 0.76], [0.84, 0.95], [1, 1]],
  [[0, 0], [0.35, 0], [0.51, 0.34], [0.65, 0.73], [0.84, 0.97], [1, 1]],
  [[0, 0], [0.28, 0], [0.46, 0.43], [0.61, 0.79], [0.81, 0.98], [1, 1]],
  [[0, 0], [0.20, 0], [0.36, 0.48], [0.57, 0.94], [0.72, 1], [1, 1]],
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
  const firstStep = Math.max(0, index - 5);
  const lastStep = Math.min(index, count - 1);

  for (let step = firstStep; step <= lastStep; step += 1) {
    const depth = index - step;
    const [startWidth, startTop] = DEPTHS[depth];
    const [endWidth, endTop] = depth === 0 ? ([EXIT[0], exitTop] as [number, number]) : DEPTHS[depth - 1];

    for (const [time, progress] of MOTION[depth]) {
      if (time === 0 && inputRange.length) continue;

      const scale = (startWidth + (endWidth - startWidth) * progress) / 296;
      const top = startTop + (endTop - startTop) * progress;

      inputRange.push(step + time);
      scales.push(scale);
      offsets.push((top - crop + 92 * (scale - 1)) * unit);
    }
  }

  return { inputRange, scales, offsets };
}

export interface CardStackProps {
  cards?: CardStackItem[];
  compact?: boolean;
  fullScreen?: boolean;
  hiddenCardId?: string | null;
  onCardPress?: (card: CardStackItem, index: number) => void;
  style?: StyleProp<ViewStyle>;
}

/** Same spring as before (was Animated.spring with these values). */
const SETTLE_SPRING = { damping: 30, stiffness: 150, mass: 1, overshootClamping: true };

/**
 * One card in the stack. Its position/scale are computed on the UI thread from the shared `clock`
 * (PERF: previously JS-driven Animated with useNativeDriver: false → every drag frame went through JS).
 */
const StackCard = React.memo(function StackCard({
  card,
  clock,
  inputRange,
  scales,
  offsets,
  unit,
  hidden,
}: {
  card: CardStackItem;
  clock: SharedValue<number>;
  inputRange: number[];
  scales: number[];
  offsets: number[];
  unit: number;
  hidden?: boolean;
}) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(clock.value, inputRange, offsets, Extrapolation.CLAMP) },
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
          borderRadius: 12 * unit,
          backgroundColor: card.color,
          opacity: hidden ? 0 : 1,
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
  const [height, setHeight] = useState(0);
  const clock = useSharedValue(0);
  const dragStartIndex = useSharedValue(0);
  const count = cards.length;
  const maxIndex = Math.max(0, count - 1);
  const unit = width / 356;
  const crop = compact ? 138 : 0;
  const exitTop = fullScreen && unit > 0 ? Math.max(EXIT[1], height / unit + crop + 60) : EXIT[1];
  const ready = width > 0 && count > 0;

  useEffect(() => {
    clock.value = Math.min(Math.max(0, Math.round(clock.value)), maxIndex);
  }, [clock, maxIndex]);

  const onCardPressRef = useRef(onCardPress);
  onCardPressRef.current = onCardPress;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const tick = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  }, []);

  const pressCardAt = useCallback((idx: number) => {
    const activeCard = cardsRef.current[idx];
    if (activeCard) onCardPressRef.current?.(activeCard, idx);
  }, []);

  // Same rules as the previous PanResponder, now on the UI thread:
  // drag down / left = next card, up / right = previous; a flick (> 0.35 px/ms) moves one card;
  // a touch that moves < 8px is a tap on the front card.
  const gesture = useMemo(() => {
    const dragDistance = Math.max(180, width * 0.65);
    const multi = count > 1;

    const pan = Gesture.Pan()
      .enabled(multi)
      .minDistance(6)
      .onStart(() => {
        cancelAnimation(clock);
        dragStartIndex.value = Math.max(0, Math.min(maxIndex, clock.value));
      })
      .onUpdate((g) => {
        const primaryDelta = Math.abs(g.translationX) > Math.abs(g.translationY) ? -g.translationX : g.translationY;
        clock.value = Math.max(0, Math.min(maxIndex, dragStartIndex.value + primaryDelta / dragDistance));
      })
      .onEnd((g) => {
        const useHorizontal = Math.abs(g.translationX) > Math.abs(g.translationY);
        const primaryDelta = useHorizontal ? -g.translationX : g.translationY;
        // RNGH velocity is px/s; the old threshold was 0.35 px/ms.
        const primaryVelocity = (useHorizontal ? -g.velocityX : g.velocityY) / 1000;
        const raw = dragStartIndex.value + primaryDelta / dragDistance;
        let target = Math.round(raw);
        if (Math.abs(primaryVelocity) > 0.35) {
          target = primaryVelocity > 0
            ? Math.ceil(dragStartIndex.value + 0.05)
            : Math.floor(dragStartIndex.value - 0.05);
        }
        target = Math.max(0, Math.min(maxIndex, target));
        clock.value = withSpring(target, { ...SETTLE_SPRING, velocity: primaryVelocity * 1000 / dragDistance }, (finished) => {
          if (finished && Math.round(dragStartIndex.value) !== target) runOnJS(tick)();
        });
      });

    const tap = Gesture.Tap()
      .enabled(count > 0)
      .maxDistance(8)
      .maxDuration(5000) // old behaviour: any touch released within 8px counted, however long
      .onEnd((_e, success) => {
        if (!success) return;
        const idx = Math.max(0, Math.min(maxIndex, Math.round(clock.value)));
        runOnJS(pressCardAt)(idx);
      });

    return Gesture.Race(pan, tap);
  }, [clock, dragStartIndex, count, maxIndex, width, pressCardAt, tick]);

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
          setHeight(event.nativeEvent.layout.height);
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
        {layers.map(({ index, inputRange, scales, offsets }) => {
          const card = cards[index];
          return (
            <StackCard
              key={card.id || `stack-${index}`}
              card={card}
              clock={clock}
              inputRange={inputRange}
              scales={scales}
              offsets={offsets}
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
