import React, { useEffect, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { getMatchingCardArts } from '@/constants/cardArtLibrary';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';

const W = 300;
const H = 214;
const CARD_W = 188;
const CARD_H = Math.round(CARD_W / 1.586); // real card proportions
const RADIUS = 9;

/** Real Cikka card designs used when the user's bank has none (front card last). */
const DEFAULT_ARTS = ['axis_magnus', 'hdfc_infinia', 'icici_emeralde'];

/** Fan layout: [translateX, translateY, rotateZ°] for back-left, back-right, front. */
const FAN: [number, number, number][] = [
  [-58, -6, -11],
  [58, -6, 11],
  [0, 10, 0],
];

function pickArts(bankName?: string): string[] {
  const own = getMatchingCardArts(bankName)
    .map((v) => v.artId)
    .filter((id) => !!CARD_ART_THUMBS[id]);
  const picked = [...own.slice(0, 3)];
  for (const d of DEFAULT_ARTS) if (picked.length < 3 && !picked.includes(d)) picked.push(d);
  // Two behind, the first (bank's flagship / Magnus) in front.
  return [picked[1], picked[2], picked[0]];
}

function FanCard({
  artId,
  slot,
  intro,
  drift,
}: {
  artId: string;
  slot: number;
  intro: SharedValue<number>;
  drift: SharedValue<number>;
}) {
  const [x, y, r] = FAN[slot];
  const front = slot === 2;
  const style = useAnimatedStyle(() => {
    const d = drift.value;
    const bob = front ? interpolate(d, [0, 1], [2.5, -2.5]) : interpolate(d, [0, 1], [-1.5, 1.5]);
    const tilt = front ? interpolate(d, [0, 1], [-0.8, 0.8]) : interpolate(d, [0, 1], [0.6, -0.6]);
    return {
      opacity: interpolate(intro.value, [0, 0.4], [0, 1], 'clamp'),
      transform: [
        // Cards start stacked and fan out.
        { translateX: interpolate(intro.value, [0, 1], [0, x]) },
        { translateY: interpolate(intro.value, [0, 1], [18, y]) + bob },
        { rotateZ: `${interpolate(intro.value, [0, 1], [0, r]) + tilt}deg` },
        { scale: front ? 1 : 0.92 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.card, front ? styles.cardFront : styles.cardBack, style]}>
      <View style={styles.cardClip}>
        <Image source={CARD_ART_THUMBS[artId]} style={styles.cardImg} resizeMode="cover" fadeDuration={0} />
      </View>
    </Animated.View>
  );
}

/**
 * "Unlock Card Art" hero: a hand of real Cikka card designs (the user's bank first) that fans out
 * and floats gently. Pre-rendered thumbnails only, so it stays smooth while the popup opens.
 */
export function UnlockCardArt3D({ play = true, bankName }: { play?: boolean; bankName?: string } = {}) {
  const arts = useMemo(() => pickArts(bankName), [bankName]);
  const intro = useSharedValue(0);
  const drift = useSharedValue(0);

  useEffect(() => {
    if (!play) return;
    intro.value = withTiming(1, { duration: 620, easing: Easing.bezier(0.22, 1, 0.36, 1) });
    drift.value = withDelay(640, withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => {
      cancelAnimation(intro);
      cancelAnimation(drift);
    };
  }, [play, intro, drift]);

  return (
    <View style={styles.frame} pointerEvents="none">
      {arts.map((id, i) => (
        <FanCard key={`${id}-${i}`} artId={id} slot={i} intro={intro} drift={drift} />
      ))}
    </View>
  );
}

/** Kept for existing callers; thumbnails are bundled assets that decode natively. */
export function preloadUnlockCardArt() {}

const styles = StyleSheet.create({
  frame: { width: W, height: H, alignItems: 'center', justifyContent: 'center' },
  card: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    borderRadius: RADIUS,
    backgroundColor: '#0b0b0f',
    shadowColor: '#000000',
  },
  cardBack: { shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 14, elevation: 8 },
  cardFront: { shadowOffset: { width: 0, height: 14 }, shadowOpacity: 0.32, shadowRadius: 22, elevation: 14 },
  cardClip: { flex: 1, borderRadius: RADIUS, overflow: 'hidden' },
  cardImg: { width: CARD_W, height: CARD_H },
});
