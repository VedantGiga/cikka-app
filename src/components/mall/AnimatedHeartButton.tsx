import React, { useCallback, useEffect, useRef, useState } from 'react';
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

/**
 * Wishlist heart button with an unmistakable, smooth bottom-to-top fill animation
 * that works identically on Web, iOS, and Android.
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
  const isPressingRef = useRef(false);

  // Core RN Animated values (100% consistent across Web, iOS, Android & React Compiler)
  const fillProgress = useState(() => new Animated.Value(isFav ? 1 : 0))[0];
  const heartScale = useState(() => new Animated.Value(1))[0];
  const buttonScale = useState(() => new Animated.Value(1))[0];
  const burstProgress = useState(() => new Animated.Value(0))[0];

  const fillAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const scaleAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const burstAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      fillAnimRef.current?.stop();
      scaleAnimRef.current?.stop();
      burstAnimRef.current?.stop();
    };
  }, []);

  // Sync only genuine external changes (e.g. list recycling or toggles on another screen)
  // without interrupting an in-flight fill animation triggered by handlePress.
  useEffect(() => {
    if (isFav !== localFavRef.current) {
      localFavRef.current = isFav;
      setLocalFav(isFav);
      fillAnimRef.current?.stop();
      fillProgress.setValue(isFav ? 1 : 0);
    }
  }, [isFav, fillProgress]);

  const handlePress = useCallback(() => {
    if (isPressingRef.current) return;
    isPressingRef.current = true;

    const nextFav = !localFavRef.current;
    localFavRef.current = nextFav;
    setLocalFav(nextFav);

    if (Platform.OS !== 'web') {
      try {
        Vibration.vibrate(Platform.OS === 'ios' ? 10 : 18);
      } catch (_) {}
    }

    fillAnimRef.current?.stop();
    scaleAnimRef.current?.stop();
    burstAnimRef.current?.stop();

    if (nextFav) {
      // 1. Clear, visible bottom-to-top rising fill inside the heart
      fillProgress.setValue(0);
      const fillAnim = Animated.timing(fillProgress, {
        toValue: 1,
        duration: 560,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      });
      fillAnimRef.current = fillAnim;
      fillAnim.start();

      // 2. Gentle lift while filling so the rising liquid is super clear, then a crisp pop at full
      const scaleAnim = Animated.parallel([
        Animated.sequence([
          Animated.timing(heartScale, {
            toValue: 1.14,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
          Animated.spring(heartScale, {
            toValue: 1.28,
            tension: 260,
            friction: 10,
            useNativeDriver: false,
          }),
          Animated.spring(heartScale, {
            toValue: 1,
            tension: 180,
            friction: 12,
            useNativeDriver: false,
          }),
        ]),
        Animated.sequence([
          Animated.timing(buttonScale, {
            toValue: 0.92,
            duration: 85,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.spring(buttonScale, {
            toValue: 1,
            tension: 220,
            friction: 12,
            useNativeDriver: false,
          }),
        ]),
      ]);
      scaleAnimRef.current = scaleAnim;
      scaleAnim.start();

      // 3. Soft expanding burst ring right as the heart completes filling
      burstProgress.setValue(0);
      const burstAnim = Animated.sequence([
        Animated.delay(400),
        Animated.timing(burstProgress, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
      ]);
      burstAnimRef.current = burstAnim;
      burstAnim.start();
    } else {
      // Smooth top-to-bottom drain back to empty heart outline
      const fillAnim = Animated.timing(fillProgress, {
        toValue: 0,
        duration: 320,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false,
      });
      fillAnimRef.current = fillAnim;
      fillAnim.start();

      const scaleAnim = Animated.parallel([
        Animated.sequence([
          Animated.timing(heartScale, {
            toValue: 0.86,
            duration: 120,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.spring(heartScale, {
            toValue: 1,
            tension: 200,
            friction: 14,
            useNativeDriver: false,
          }),
        ]),
        Animated.sequence([
          Animated.timing(buttonScale, {
            toValue: 0.93,
            duration: 75,
            useNativeDriver: false,
          }),
          Animated.spring(buttonScale, {
            toValue: 1,
            tension: 220,
            friction: 14,
            useNativeDriver: false,
          }),
        ]),
      ]);
      scaleAnimRef.current = scaleAnim;
      scaleAnim.start();
    }

    // Defer parent context update by 1 frame so animation starts instantaneously
    setTimeout(() => {
      onPress();
      isPressingRef.current = false;
    }, 16);
  }, [fillProgress, heartScale, buttonScale, burstProgress, onPress]);

  const fillHeight = fillProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, size],
    extrapolate: 'clamp',
  });

  const burstScale = burstProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1.6],
  });

  const burstOpacity = burstProgress.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [0, 0.72, 0],
  });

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
          Platform.select({
            web: {
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              cursor: 'pointer',
              userSelect: 'none',
            } as any,
            default: {},
          }),
        ]}
      >
        {/* Expanding burst ripple ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.burstRing,
            {
              width: buttonSize * 0.9,
              height: buttonSize * 0.9,
              borderRadius: (buttonSize * 0.9) / 2,
              borderColor: activeColor,
              opacity: burstOpacity,
              transform: [{ scale: burstScale }],
            },
          ]}
        />

        {/* Heart with bottom-to-top rising fill clip */}
        <Animated.View
          pointerEvents="none"
          style={{ transform: [{ scale: heartScale }] }}
        >
          <View style={{ width: size, height: size, position: 'relative' }}>
            {/* Base empty heart outline */}
            <Svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill="none"
              stroke={inactiveStroke}
              strokeWidth={2.0}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d={HEART_PATH} />
            </Svg>

            {/* Bottom-anchored clip box that grows upward to fill the heart from the bottom */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.fillClip,
                {
                  width: size,
                  height: fillHeight,
                },
              ]}
            >
              <View style={[styles.filledHeartAnchor, { width: size, height: size }]}>
                <Svg
                  width={size}
                  height={size}
                  viewBox="0 0 24 24"
                  fill={activeColor}
                  stroke={activeColor}
                  strokeWidth={2.15}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Path d={HEART_PATH} />
                </Svg>
              </View>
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
    shadowRadius: 6,
    elevation: 2,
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
    borderWidth: 1.8,
  },
  fillClip: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  filledHeartAnchor: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
});

export default AnimatedHeartButton;
