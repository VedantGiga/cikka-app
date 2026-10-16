import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Animated,
  Easing,
  Vibration,
  Platform,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const DIGIT_CYCLE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const REEL_STRIP = [
  ...DIGIT_CYCLE, // Cycle 0: 0..9
  ...DIGIT_CYCLE, // Cycle 1: 10..19 (idle base)
  ...DIGIT_CYCLE, // Cycle 2: 20..29
  ...DIGIT_CYCLE, // Cycle 3: 30..39
  ...DIGIT_CYCLE, // Cycle 4: 40..49
];

export interface CasinoSlotCounterProps {
  value: number;
  currency?: string;
  suffix?: string;
  fontSize?: number;
  color?: string;
  fontWeight?: TextStyle['fontWeight'];
  fontFamily?: string;
  digitHeight?: number;
  digitWidth?: number;
  baseDuration?: number;
  staggerMs?: number;
  enableHaptics?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  currencyStyle?: StyleProp<TextStyle>;
  suffixStyle?: StyleProp<TextStyle>;
  gradientColor?: string;
  onAnimationComplete?: () => void;
}

interface SingleReelProps {
  digit: number;
  colIndex: number;
  totalDigits: number;
  fontSize: number;
  digitHeight: number;
  digitWidth: number;
  baseDuration: number;
  staggerMs: number;
  enableHaptics: boolean;
  textStyle?: StyleProp<TextStyle>;
  gradientColor?: string;
  onReelComplete?: (colIndex: number) => void;
}

function SingleReel({
  digit,
  colIndex,
  totalDigits,
  fontSize,
  digitHeight,
  digitWidth,
  baseDuration,
  staggerMs,
  enableHaptics,
  textStyle,
  gradientColor = 'transparent',
  onReelComplete,
}: SingleReelProps) {
  const currentDigitRef = useRef(digit);
  const animY = useRef(new Animated.Value(-(10 + digit) * digitHeight)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      animY.setValue(-(10 + digit) * digitHeight);
      currentDigitRef.current = digit;
      return;
    }

    // Subsequent updates: only spin if the digit actually changed
    const startDigit = currentDigitRef.current;
    if (startDigit === digit) return;

    const distance = (digit - startDigit + 10) % 10;
    const totalSteps = 20 + distance;
    const targetIndex = 10 + startDigit + totalSteps;
    const delay = colIndex * staggerMs;

    animY.stopAnimation();
    animY.setValue(-(10 + startDigit) * digitHeight);

    const timer = setTimeout(() => {
      Animated.timing(animY, {
        toValue: -targetIndex * digitHeight,
        duration: baseDuration + (totalDigits - 1 - colIndex) * 40,
        easing: Easing.bezier(0.12, 0.85, 0.25, 1.14),
        useNativeDriver: true,
      }).start(() => {
        animY.setValue(-(10 + digit) * digitHeight);
        currentDigitRef.current = digit;
        if (enableHaptics) {
          try {
            Vibration.vibrate(colIndex === totalDigits - 1 ? 22 : 8);
          } catch (_) {}
        }
        onReelComplete?.(colIndex);
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [digit]);

  return (
    <View style={[styles.reelWindow, { height: digitHeight, width: digitWidth }]}>
      <Animated.View
        style={[
          styles.reelStrip,
          {
            transform: [{ translateY: animY }],
          },
        ]}
      >
        {REEL_STRIP.map((num, idx) => (
          <View key={idx} style={[styles.digitCell, { height: digitHeight }]}>
            <Text
              style={[
                styles.digitText,
                textStyle,
                {
                  fontSize,
                  lineHeight: digitHeight,
                },
              ]}
              numberOfLines={1}
            >
              {num}
            </Text>
          </View>
        ))}
      </Animated.View>

      {/* 3D Cylindrical Reel Shadows */}
      {gradientColor && gradientColor !== 'transparent' ? (
        <>
          <LinearGradient
            colors={[gradientColor, 'transparent']}
            style={[styles.gradientMask, styles.topGradient]}
            pointerEvents="none"
          />
          <LinearGradient
            colors={['transparent', gradientColor]}
            style={[styles.gradientMask, styles.bottomGradient]}
            pointerEvents="none"
          />
        </>
      ) : null}
    </View>
  );
}

export default function CasinoSlotCounter({
  value,
  currency = '₹',
  suffix,
  fontSize = 36,
  color = '#FFFFFF',
  fontWeight = '900',
  fontFamily,
  digitHeight = Math.round(fontSize * 1.25),
  digitWidth = Math.round(fontSize * 0.64),
  baseDuration = 520,
  staggerMs = 90,
  enableHaptics = true,
  style,
  textStyle,
  currencyStyle,
  suffixStyle,
  gradientColor = 'transparent',
  onAnimationComplete,
}: CasinoSlotCounterProps) {
  // Format with locale commas (e.g. "1,000" or "25,000")
  const formattedStr = Math.max(0, Math.round(value)).toLocaleString('en-IN');
  const chars = formattedStr.split('');

  // Total digits for stagger calculations
  const digitIndices = chars
    .map((c, i) => (/\d/.test(c) ? i : -1))
    .filter((idx) => idx !== -1);
  const totalDigits = digitIndices.length;

  // Scale & Glow celebration animation on jackpot lock-in
  const jackpotScale = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;

  const handleAllComplete = () => {
    // Jackpot snap & shine celebration
    Animated.parallel([
      Animated.sequence([
        Animated.timing(jackpotScale, {
          toValue: 1.07,
          duration: 120,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(jackpotScale, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(glowOpacity, {
          toValue: 0.9,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(glowOpacity, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      onAnimationComplete?.();
    });
  };

  const completedReelsCount = useRef(0);
  useEffect(() => {
    completedReelsCount.current = 0;
  }, [value]);

  const onReelComplete = () => {
    completedReelsCount.current += 1;
    if (completedReelsCount.current >= totalDigits) {
      handleAllComplete();
    }
  };

  const defaultTextStyle: TextStyle = {
    color,
    fontWeight,
    fontFamily,
    fontSize,
    textAlign: 'center',
  };

  let digitCounter = 0;

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        {
          transform: [{ scale: jackpotScale }],
        },
      ]}
    >
      {/* Golden/Purple Jackpot Halo behind amount */}
      <Animated.View
        style={[
          styles.glowBackdrop,
          {
            opacity: glowOpacity,
            borderRadius: digitHeight,
          },
        ]}
        pointerEvents="none"
      />

      {/* Currency Symbol */}
      {currency ? (
        <Text
          style={[
            styles.currencyText,
            defaultTextStyle,
            currencyStyle,
            { fontSize: Math.round(fontSize * 0.95), lineHeight: digitHeight },
          ]}
        >
          {currency}
        </Text>
      ) : null}

      {/* Characters (Reels + Separators) */}
      <View style={styles.charsRow}>
        {chars.map((ch, idx) => {
          if (/\d/.test(ch)) {
            const digitNum = parseInt(ch, 10);
            const colIdx = digitCounter;
            digitCounter += 1;
            return (
              <SingleReel
                key={`col-${idx}-${chars.length}`}
                digit={digitNum}
                colIndex={colIdx}
                totalDigits={totalDigits}
                fontSize={fontSize}
                digitHeight={digitHeight}
                digitWidth={digitWidth}
                baseDuration={baseDuration}
                staggerMs={staggerMs}
                enableHaptics={enableHaptics}
                textStyle={[defaultTextStyle, textStyle]}
                gradientColor={gradientColor}
                onReelComplete={onReelComplete}
              />
            );
          }

          // Separator (comma or dot)
          return (
            <View
              key={`sep-${idx}`}
              style={[
                styles.separatorCell,
                { height: digitHeight, width: Math.round(fontSize * 0.3) },
              ]}
            >
              <Text
                style={[
                  styles.separatorText,
                  defaultTextStyle,
                  textStyle,
                  { fontSize, lineHeight: digitHeight },
                ]}
              >
                {ch}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Optional Suffix Text (e.g. " CI Pts") */}
      {suffix ? (
        <Text
          style={[
            styles.suffixText,
            defaultTextStyle,
            suffixStyle,
            { fontSize: Math.round(fontSize * 0.95), lineHeight: digitHeight },
          ]}
        >
          {suffix}
        </Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  glowBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(167, 139, 250, 0.22)',
    transform: [{ scaleX: 1.25 }, { scaleY: 1.5 }],
  },
  currencyText: {
    marginRight: 2,
  },
  suffixText: {
    marginLeft: 4,
  },
  charsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reelWindow: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  reelStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  digitCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    letterSpacing: -0.5,
  },
  separatorCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  separatorText: {
    textAlign: 'center',
  },
  gradientMask: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 7,
  },
  topGradient: {
    top: 0,
  },
  bottomGradient: {
    bottom: 0,
  },
});
