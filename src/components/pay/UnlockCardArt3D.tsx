import React, { useEffect, useMemo } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { getMatchingCardArts } from '@/constants/cardArtLibrary';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';

const IS_ANDROID = Platform.OS === 'android';
const FRAME_H = 186;
const CARD_W = 200;
const CARD_H = Math.round(CARD_W / 1.586); // ISO 7810 credit-card proportions (200x126)
const RADIUS = 12;

const MIN_CARDS = 5;
const MAX_CARDS = 7;
const DWELL_MS = 1000;
const GLIDE_MS = 720;

/** Fallback Cikka card designs when the user's bank has no art thumbnails yet. */
const DEFAULT_ARTS = [
  'axis_magnus',
  'hdfc_infinia',
  'icici_emeralde',
  'hdfc_regalia_gold',
  'axis_atlas',
];

function pickBankArts(bankName?: string): string[] {
  const own = getMatchingCardArts(bankName)
    .map((v) => v.artId)
    .filter((id) => !!CARD_ART_THUMBS[id]);

  if (own.length >= MIN_CARDS) {
    return own.slice(0, MAX_CARDS);
  }
  if (own.length > 0) {
    const filled: string[] = [];
    while (filled.length < MIN_CARDS) {
      filled.push(own[filled.length % own.length]);
    }
    return filled;
  }
  return DEFAULT_ARTS.filter((id) => !!CARD_ART_THUMBS[id]);
}

function CarouselCard({
  artId,
  index,
  total,
  phase,
}: {
  artId: string;
  index: number;
  total: number;
  phase: SharedValue<number>;
}) {
  const cardStyle = useAnimatedStyle(() => {
    const half = total / 2;
    // Increasing `phase` advances each card smoothly from left (-2) -> center (0) -> right (+2).
    let rel = (((index + phase.value) % total) + total) % total;
    if (rel > half) rel -= total;
    const absRel = Math.abs(rel);

    const translateX = interpolate(
      rel,
      [-2.6, -2, -1, 0, 1, 2, 2.6],
      [-132, -108, -66, 0, 66, 108, 132],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      absRel,
      [0, 1, 2, 2.6],
      [0, 2, 5, 8],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      absRel,
      [0, 1, 2, 2.6],
      [1, 0.87, 0.74, 0.62],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      absRel,
      [0, 1, 2, 2.48],
      [1, 0.96, 0.82, 0],
      Extrapolation.CLAMP
    );
    // Monotonic tie-breaker (-rel * 2) ensures no zIndex collision at rel = ±0.5,
    // and flat-plane rendering eliminates CSS 3D rotateY plane-slicing artifacts.
    const zIndex = Math.round(1000 - absRel * 240 - rel * 2);
    const elevation = Math.max(1, Math.round(16 - absRel * 5));

    return {
      opacity,
      zIndex,
      ...(IS_ANDROID ? { elevation } : {}),
      transform: [{ translateX }, { translateY }, { scale }],
    };
  });

  const shadeStyle = useAnimatedStyle(() => {
    const half = total / 2;
    let rel = (((index + phase.value) % total) + total) % total;
    if (rel > half) rel -= total;
    const absRel = Math.abs(rel);
    return {
      opacity: interpolate(absRel, [0, 1, 2], [0, 0.16, 0.34], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View style={[styles.card, cardStyle]}>
      <View style={styles.cardClip}>
        <Image
          source={CARD_ART_THUMBS[artId]}
          style={styles.cardImg}
          resizeMode="cover"
          fadeDuration={0}
        />
        <Animated.View pointerEvents="none" style={[styles.depthShade, shadeStyle]} />
      </View>
    </Animated.View>
  );
}

/**
 * "Unlock Card Art" hero: stacked 5-card depth carousel showcasing different designs
 * from the selected card's bank gliding smoothly from left to right.
 */
export function UnlockCardArt3D({ play = true, bankName }: { play?: boolean; bankName?: string } = {}) {
  const arts = useMemo(() => pickBankArts(bankName), [bankName]);
  const total = arts.length;
  const phase = useSharedValue(0);

  useEffect(() => {
    phase.value = 0;
    if (!play || total <= 1) return;

    let step = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const scheduleNext = (delayMs: number) => {
      timer = setTimeout(() => {
        if (cancelled) return;
        step += 1;
        phase.value = withTiming(step, {
          duration: GLIDE_MS,
          easing: Easing.inOut(Easing.cubic),
        });
        scheduleNext(GLIDE_MS + DWELL_MS);
      }, delayMs);
    };

    scheduleNext(DWELL_MS);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      cancelAnimation(phase);
    };
  }, [play, total, phase, bankName]);

  return (
    <View style={styles.frame} pointerEvents="none">
      {arts.map((id, i) => (
        <CarouselCard
          key={`${bankName || 'default'}-${id}-${i}`}
          artId={id}
          index={i}
          total={total}
          phase={phase}
        />
      ))}
    </View>
  );
}

/** Kept for existing callers; thumbnails are bundled assets that decode natively. */
export function preloadUnlockCardArt() {}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    height: FRAME_H,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  card: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    borderRadius: RADIUS,
    backgroundColor: '#0b0b0f',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
  },
  cardClip: {
    flex: 1,
    borderRadius: RADIUS,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  cardImg: {
    width: CARD_W,
    height: CARD_H,
  },
  depthShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#09090f',
  },
});
