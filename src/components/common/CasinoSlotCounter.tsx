import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  Vibration,
  View,
  ViewStyle
} from 'react-native';

import { runTry } from '@/utils/tryFlow';
const DIGIT_CYCLE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const REEL_STRIP = [
  ...DIGIT_CYCLE, // Cycle 0: 0..9
  ...DIGIT_CYCLE, // Cycle 1: 10..19 (idle base)
  ...DIGIT_CYCLE, // Cycle 2: 20..29
  ...DIGIT_CYCLE, // Cycle 3: 30..39
  ...DIGIT_CYCLE, // Cycle 4: 40..49
  ...DIGIT_CYCLE, // Cycle 5: 50..59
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
  spinTrigger: number;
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
  spinTrigger,
  textStyle,
  gradientColor = 'rgba(10, 8, 20, 0.92)',
  onReelComplete,
}: SingleReelProps) {
  const currentDigitRef = useRef(digit);
  const animY = useState(() => new Animated.Value(-(10 + digit) * digitHeight))[0];
  const isMounted = useRef(false);

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      currentDigitRef.current = digit;
      animY.setValue(-(10 + digit) * digitHeight);
      return;
    }

    const prevDigit = currentDigitRef.current;
    if (prevDigit === digit && spinTrigger === 0) return;

    currentDigitRef.current = digit;

    let diff = (digit - prevDigit + 10) % 10;
    if (diff === 0) diff = 10;
    const targetIndex = 10 + prevDigit + diff;
    const delay = colIndex * Math.min(staggerMs, 40);

    animY.stopAnimation();
    animY.setValue(-(10 + prevDigit) * digitHeight);

    const timer = setTimeout(() => {
      Animated.timing(animY, {
        toValue: -targetIndex * digitHeight,
        duration: Math.min(baseDuration + colIndex * 35, 360),
        easing: Easing.bezier(0.12, 0.85, 0.25, 1.15),
        useNativeDriver: true,
      }).start(() => {
        animY.setValue(-(10 + digit) * digitHeight);
        if (enableHaptics) {
          runTry(() => {
            Vibration.vibrate(colIndex === totalDigits - 1 ? 18 : 6);
          }, (_) => { }, null);
        }
        onReelComplete?.(colIndex);
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [digit, spinTrigger]);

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
          <View key={idx} style={[styles.digitCell, { height: digitHeight, width: digitWidth }]}>
            <Text
              style={[
                styles.digitText,
                textStyle,
                {
                  fontSize,
                  includeFontPadding: false,
                  textAlignVertical: 'center',
                },
                Platform.OS === 'ios' ? { lineHeight: digitHeight } : undefined,
              ]}
            >
              {num}
            </Text>
          </View>
        ))}
      </Animated.View>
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
  digitHeight = Math.round(fontSize * 1.3),
  digitWidth = Math.round(fontSize * 0.72),
  baseDuration = 480,
  staggerMs = 80,
  enableHaptics = true,
  style,
  textStyle,
  currencyStyle,
  suffixStyle,
  gradientColor = 'rgba(15, 11, 30, 0.95)',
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

  // Spin trigger counter that increments on every value change to force all reels to roll
  const [spinTrigger, setSpinTrigger] = useState(0);
  useEffect(() => {
    setSpinTrigger((prev) => prev + 1);
  }, [value]);

  // Subtle clean snap celebration on lock-in
  const jackpotScale = useState(() => new Animated.Value(1))[0];

  const handleAllComplete = () => {
    Animated.sequence([
      Animated.timing(jackpotScale, {
        toValue: 1.05,
        duration: 110,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(jackpotScale, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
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
    textAlignVertical: 'center',
    includeFontPadding: false,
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
      {/* Currency Symbol */}
      {currency ? (
        <Text
          style={[
            styles.currencyText,
            defaultTextStyle,
            currencyStyle,
            {
              fontSize: Math.round(fontSize * 0.95),
              includeFontPadding: false,
              textAlignVertical: 'center',
            },
            Platform.OS === 'ios' ? { lineHeight: digitHeight } : undefined,
          ]}
        >
          {currency}
        </Text>
      ) : null}

      {/* Characters (Reels + Separators) */}
      {/* Key on charsRow includes formattedStr to force full remount when digit count changes,
          preventing old-reels / new-reels collision that causes the mixed font glitch on mobile */}
      <View key={`row-${formattedStr.length}`} style={styles.charsRow}>
        {chars.map((ch, idx) => {
          if (/\d/.test(ch)) {
            const digitNum = parseInt(ch, 10);
            const colIdx = digitCounter;
            digitCounter += 1;
            return (
              <SingleReel
                // Key includes both total chars length AND position so React fully remounts
                // whenever the number of digits changes (e.g. 99 → 100 or 999 → 1,000)
                key={`reel-${formattedStr.length}-${idx}`}
                digit={digitNum}
                colIndex={colIdx}
                totalDigits={totalDigits}
                fontSize={fontSize}
                digitHeight={digitHeight}
                digitWidth={digitWidth}
                baseDuration={baseDuration}
                staggerMs={staggerMs}
                enableHaptics={enableHaptics}
                spinTrigger={spinTrigger}
                textStyle={[defaultTextStyle, textStyle]}
                gradientColor={gradientColor}
                onReelComplete={onReelComplete}
              />
            );
          }

          // Separator (comma or dot)
          return (
            <View
              key={`sep-${formattedStr.length}-${idx}`}
              style={[
                styles.separatorCell,
                { height: digitHeight, width: Math.round(fontSize * 0.35) },
              ]}
            >
              <Text
                style={[
                  styles.separatorText,
                  defaultTextStyle,
                  textStyle,
                  {
                    fontSize,
                    includeFontPadding: false,
                    textAlignVertical: 'center',
                  },
                  Platform.OS === 'ios' ? { lineHeight: digitHeight } : undefined,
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
            {
              fontSize: Math.round(fontSize * 0.95),
              includeFontPadding: false,
              textAlignVertical: 'center',
            },
            Platform.OS === 'ios' ? { lineHeight: digitHeight } : undefined,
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
  currencyText: {
    marginRight: 4,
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
    marginHorizontal: 0.5,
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
    letterSpacing: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    paddingHorizontal: 0.5,
  },
  separatorCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  separatorText: {
    textAlign: 'center',
  },
});
