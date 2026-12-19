import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Vibration,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

export interface AnimatedHeartButtonProps {
  isFav: boolean;
  onPress: () => void;
  size?: number;
  buttonSize?: number;
  style?: StyleProp<ViewStyle>;
  activeColor?: string;
  inactiveStroke?: string;
  backgroundColor?: string;
}

const HEART_PATH =
  'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z';

const NATIVE_DRIVER = Platform.OS !== 'web';

function toOpaqueBackground(color: string): string {
  const m = color.match(/^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)/i);
  if (m) {
    return `rgb(${Math.round(Number(m[1]))}, ${Math.round(Number(m[2]))}, ${Math.round(Number(m[3]))})`;
  }
  return color;
}

/**
 * Wishlist heart button with an unmistakable, 60/120fps bottom-to-top rising fill.
 *
 * Uses a single non-transformed clipping box with a GPU-translated curtain sliding upward
 * (`useNativeDriver: true`), exposing the filled heart smoothly from its bottom tip to the
 * top lobes with zero layout recalculation and zero nested overflow-clipping glitches on Android.
 */
export const AnimatedHeartButton: React.FC<AnimatedHeartButtonProps> = React.memo(({
  isFav,
  onPress,
  size = 17,
  buttonSize = 36,
  style,
  activeColor = '#F43F5E',
  inactiveStroke = '#1E293B',
  backgroundColor = '#FFFFFF',
}) => {
  const [localFav, setLocalFav] = useState(isFav);
  const localFavRef = useRef(isFav);
  const onPressRef = useRef(onPress);

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  // All animations run strictly on transform / opacity (native GPU driver on phones)
  const fillProgress = useState(() => new Animated.Value(isFav ? 1 : 0))[0];
  const outlineOpacity = useState(() => new Animated.Value(isFav ? 0 : 1))[0];
  const heartScale = useState(() => new Animated.Value(1))[0];
  const buttonScale = useState(() => new Animated.Value(1))[0];
  const burstProgress = useState(() => new Animated.Value(0))[0];

  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      activeAnimRef.current?.stop();
      if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    };
  }, []);

  // Sync genuine external updates without interrupting an active tap animation
  useEffect(() => {
    if (isFav !== localFavRef.current) {
      localFavRef.current = isFav;
      setLocalFav(isFav);
      activeAnimRef.current?.stop();
      fillProgress.setValue(isFav ? 1 : 0);
      outlineOpacity.setValue(isFav ? 0 : 1);
      heartScale.setValue(1);
      burstProgress.setValue(0);
    }
  }, [isFav, fillProgress, outlineOpacity, heartScale, burstProgress]);

  const handlePress = useCallback(() => {
    const nextFav = !localFavRef.current;
    localFavRef.current = nextFav;
    setLocalFav(nextFav);

    if (Platform.OS !== 'web') {
      try {
        Vibration.vibrate(Platform.OS === 'ios' ? 8 : 12);
      } catch (_) {}
    }

    activeAnimRef.current?.stop();

    if (nextFav) {
      fillProgress.setValue(0);
      outlineOpacity.setValue(1);
      burstProgress.setValue(0);

      const anim = Animated.parallel([
        // 1. Clear, smooth bottom-to-top liquid fill (steady mid-speed so the climb is unmistakably visible)
        Animated.timing(fillProgress, {
          toValue: 1,
          duration: 620,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
        // 2. Fade the dark outline away smoothly as the fill reaches the top lobes
        Animated.sequence([
          Animated.delay(460),
          Animated.timing(outlineOpacity, {
            toValue: 0,
            duration: 180,
            easing: Easing.out(Easing.quad),
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
        // 3. Soft tactile button press
        Animated.sequence([
          Animated.timing(buttonScale, {
            toValue: 0.92,
            duration: 75,
            easing: Easing.out(Easing.quad),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.spring(buttonScale, {
            toValue: 1,
            damping: 16,
            stiffness: 260,
            mass: 0.7,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
        // 4. Keep heart steady while rising, then crisp little pop right at 100%
        Animated.sequence([
          Animated.timing(heartScale, {
            toValue: 1.05,
            duration: 500,
            easing: Easing.out(Easing.quad),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.spring(heartScale, {
            toValue: 1.2,
            damping: 11,
            stiffness: 300,
            mass: 0.6,
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.spring(heartScale, {
            toValue: 1,
            damping: 14,
            stiffness: 240,
            mass: 0.7,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
        // 5. Soft ripple ring right as the heart tops off
        Animated.sequence([
          Animated.delay(490),
          Animated.timing(burstProgress, {
            toValue: 1,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      ]);

      activeAnimRef.current = anim;
      anim.start();
    } else {
      // Smooth top-to-bottom drain back to empty outline
      burstProgress.setValue(0);

      const anim = Animated.parallel([
        Animated.timing(outlineOpacity, {
          toValue: 1,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(fillProgress, {
          toValue: 0,
          duration: 360,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.timing(heartScale, {
            toValue: 0.88,
            duration: 110,
            easing: Easing.out(Easing.quad),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.spring(heartScale, {
            toValue: 1,
            damping: 16,
            stiffness: 260,
            mass: 0.7,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
        Animated.sequence([
          Animated.timing(buttonScale, {
            toValue: 0.93,
            duration: 70,
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.spring(buttonScale, {
            toValue: 1,
            damping: 16,
            stiffness: 260,
            mass: 0.7,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      ]);

      activeAnimRef.current = anim;
      anim.start();
    }

    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    pressTimerRef.current = setTimeout(() => {
      onPressRef.current();
    }, 32);
  }, [fillProgress, outlineOpacity, heartScale, buttonScale, burstProgress]);

  // Pad by 2px so subpixel antialiasing never peeks out at empty edges
  const padSize = size + 4;

  // Curtain slides upward from y=0 (covering 100%) to y=-padSize (fully uncovering bottom -> top)
  const curtainTranslateY = useMemo(
    () =>
      fillProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -padSize],
        extrapolate: 'clamp',
      }),
    [fillProgress, padSize]
  );

  // Keep the filled heart + curtain invisible at rest (p=0) so translucent glass buttons never ghost.
  const filledOpacity = useMemo(
    () =>
      fillProgress.interpolate({
        inputRange: [0, 0.02, 1],
        outputRange: [0, 1, 1],
        extrapolate: 'clamp',
      }),
    [fillProgress]
  );

  const curtainOpacity = useMemo(
    () =>
      fillProgress.interpolate({
        inputRange: [0, 0.01, 0.98, 1],
        outputRange: [0, 1, 1, 0],
        extrapolate: 'clamp',
      }),
    [fillProgress]
  );

  const opaqueCurtainColor = useMemo(() => toOpaqueBackground(backgroundColor), [backgroundColor]);

  // Subtle top meniscus sheen line riding right along the rising bottom edge of the curtain
  const burstRingScale = useMemo(
    () =>
      burstProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.62, 1.48],
        extrapolate: 'clamp',
      }),
    [burstProgress]
  );

  const burstRingOpacity = useMemo(
    () =>
      burstProgress.interpolate({
        inputRange: [0, 0.16, 1],
        outputRange: [0, 0.52, 0],
        extrapolate: 'clamp',
      }),
    [burstProgress]
  );

  const ringSize = Math.round(buttonSize * 0.92);

  return (
    <Animated.View
      style={[
        styles.buttonWrapper,
        {
          width: buttonSize,
          height: buttonSize,
          borderRadius: buttonSize / 2,
          transform: [{ scale: buttonScale }],
        },
        style,
      ]}
    >
      <Pressable
        onPress={handlePress}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={localFav ? 'Remove from wishlist' : 'Add to wishlist'}
        style={[
          styles.button,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: buttonSize / 2,
            backgroundColor,
          },
          Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as any) : null,
        ]}
      >
        {/* Expanding ripple ring at completion */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.burstRing,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              borderColor: activeColor,
              opacity: burstRingOpacity,
              transform: [{ scale: burstRingScale }],
            },
          ]}
        />

        {/* Heart with single non-transformed clip box + GPU rising curtain */}
        <Animated.View
          pointerEvents="none"
          style={{ transform: [{ scale: heartScale }] }}
        >
          <View style={[styles.heartFrame, { width: size, height: size }]}>
            {/* Clipped area holding filled heart + upward-sliding background curtain */}
            <View
              collapsable={false}
              style={[styles.clipBox, { width: padSize, height: padSize, left: -2, top: -2 }]}
            >
              <Animated.View
                style={{
                  width: size,
                  height: size,
                  marginLeft: 2,
                  marginTop: 2,
                  opacity: filledOpacity,
                }}
              >
                <Svg
                  width={size}
                  height={size}
                  viewBox="0 0 24 24"
                  fill={activeColor}
                  stroke={activeColor}
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Path d={HEART_PATH} />
                </Svg>
              </Animated.View>

              {/* Curtain slides upward on the GPU, revealing the filled heart from bottom to top */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.curtain,
                  {
                    width: padSize,
                    height: padSize,
                    backgroundColor: opaqueCurtainColor,
                    opacity: curtainOpacity,
                    transform: [{ translateY: curtainTranslateY }],
                  },
                ]}
              />
            </View>

            {/* Crisp empty heart outline always sitting cleanly on top */}
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { opacity: outlineOpacity }]}
            >
              <Svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                fill="none"
                stroke={inactiveStroke}
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d={HEART_PATH} />
              </Svg>
            </Animated.View>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  buttonWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
    overflow: 'visible',
  },
  burstRing: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  heartFrame: {
    position: 'relative',
  },
  clipBox: {
    position: 'absolute',
    overflow: 'hidden',
  },
  curtain: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});

export default AnimatedHeartButton;
