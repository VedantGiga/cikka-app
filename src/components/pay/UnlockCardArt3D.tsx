import React, { useEffect } from 'react';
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
} from 'react-native-reanimated';

// Pre-rendered at 3x (source vectors → PNG), so nothing is rasterised on the device while animating.
const GLOW = require('../../../assets/images/card-art-unlock/glow.png');
const FAN = require('../../../assets/images/card-art-unlock/fan-cards.png');
const HERO = require('../../../assets/images/card-art-unlock/hero-card.png');
const TILE = require('../../../assets/images/card-art-unlock/glass-tile.png');
const SPARKLE = require('../../../assets/images/card-art-unlock/sparkle.png');

const W = 300;
const H = 214;
const DRIFT = { duration: 2200, easing: Easing.bezier(0.37, 0, 0.63, 1) };
/** Let the popup finish opening before anything moves (avoids open stutter). */
const START_DELAY_MS = 420;

/** "Unlock Card Art" hero: fanned card designs + holographic card + frosted brush tile, drifting gently. */
export function UnlockCardArt3D() {
  const t = useSharedValue(0); // drift, 0 ↔ 1
  const tw = useSharedValue(0); // sparkle twinkle, 0 ↔ 1
  const intro = useSharedValue(0); // one-shot entrance

  useEffect(() => {
    intro.value = withDelay(120, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
    t.value = withDelay(START_DELAY_MS, withRepeat(withTiming(1, DRIFT), -1, true));
    tw.value = withDelay(START_DELAY_MS, withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => {
      cancelAnimation(t);
      cancelAnimation(tw);
      cancelAnimation(intro);
    };
  }, [t, tw, intro]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: intro.value * interpolate(t.value, [0, 1], [0.75, 1]),
  }));
  const fanStyle = useAnimatedStyle(() => ({
    opacity: intro.value,
    transform: [
      { translateY: interpolate(intro.value, [0, 1], [14, 0]) + interpolate(t.value, [0, 1], [3, -3]) },
      { rotateZ: `${interpolate(t.value, [0, 1], [1.2, -1.2])}deg` },
      { scale: interpolate(intro.value, [0, 1], [0.92, 1]) },
    ],
  }));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: intro.value,
    transform: [
      { perspective: 900 },
      { translateX: interpolate(t.value, [0, 1], [3, -5]) },
      { translateY: interpolate(intro.value, [0, 1], [22, 0]) + interpolate(t.value, [0, 1], [-4, 5]) },
      { rotateZ: `${interpolate(t.value, [0, 1], [-5, -8.5])}deg` },
      { rotateY: `${interpolate(t.value, [0, 1], [-7, 7])}deg` },
      { rotateX: `${interpolate(t.value, [0, 1], [4, -3])}deg` },
    ],
  }));
  const tileStyle = useAnimatedStyle(() => ({
    opacity: intro.value,
    transform: [
      { translateX: interpolate(t.value, [0, 1], [-5, 6]) },
      { translateY: interpolate(intro.value, [0, 1], [-10, 0]) + interpolate(t.value, [0, 1], [6, -6]) },
      { rotateZ: `${interpolate(t.value, [0, 1], [4, 11])}deg` },
      { scale: interpolate(intro.value, [0, 1], [0.7, 1]) },
    ],
  }));
  const sp1 = useAnimatedStyle(() => ({ opacity: intro.value * interpolate(tw.value, [0, 1], [0.25, 1]), transform: [{ scale: interpolate(tw.value, [0, 1], [0.6, 1]) }] }));
  const sp2 = useAnimatedStyle(() => ({ opacity: intro.value * interpolate(tw.value, [0, 1], [1, 0.2]), transform: [{ scale: interpolate(tw.value, [0, 1], [1, 0.55]) }] }));

  return (
    <View style={styles.frame} pointerEvents="none">
      <Animated.Image source={GLOW} style={[styles.glow, glowStyle]} resizeMode="contain" fadeDuration={0} />
      <Animated.Image source={FAN} style={[styles.fan, fanStyle]} resizeMode="contain" fadeDuration={0} />
      <Animated.Image source={HERO} style={[styles.hero, heroStyle]} resizeMode="contain" fadeDuration={0} />
      <Animated.Image source={TILE} style={[styles.tile, tileStyle]} resizeMode="contain" fadeDuration={0} />
      <Animated.Image source={SPARKLE} style={[styles.sparkle, { left: 18, top: 30, tintColor: '#a78bfa' }, sp1]} fadeDuration={0} />
      <Animated.Image source={SPARKLE} style={[styles.sparkleSm, { left: 44, bottom: 22, tintColor: '#f0abfc' }, sp2]} fadeDuration={0} />
      <Animated.Image source={SPARKLE} style={[styles.sparkleSm, { right: 30, bottom: 34, tintColor: '#38bdf8' }, sp1]} fadeDuration={0} />
    </View>
  );
}

// Preload so the first open doesn't decode images mid-animation.
export function preloadUnlockCardArt() {
  if (typeof Image?.resolveAssetSource !== 'function' || typeof Image?.prefetch !== 'function') return;
  [GLOW, FAN, HERO, TILE, SPARKLE].forEach((src) => {
    const uri = Image.resolveAssetSource(src)?.uri;
    if (uri) Image.prefetch(uri).catch(() => { });
  });
}

const styles = StyleSheet.create({
  frame: { width: W, height: H, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', left: 0, top: 4, width: 300, height: 210 },
  fan: { position: 'absolute', left: 0, top: 0, width: 300, height: 200 },
  hero: { position: 'absolute', left: 38, top: 42, width: 224, height: 162 },
  tile: { position: 'absolute', right: -4, top: -8, width: 110, height: 110 },
  sparkle: { position: 'absolute', width: 16, height: 16 },
  sparkleSm: { position: 'absolute', width: 11, height: 11 },
});
