import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';

export interface SmartSearchTickerProps {
  prefix?: string;
  items: string[];
  isActive?: boolean;
  prefixStyle?: StyleProp<TextStyle>;
  wordStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * High-performance, glitch-free smart search ticker using a dual-buffer (ping-pong) slot mechanism.
 *
 * Why this eliminates mobile phone flicker/glitches completely:
 * - In traditional tickers, resetting the animated value after a transition causes a 1-frame flash
 *   of the old word on mobile devices because the native driver resets before React commits the state.
 * - With this dual-buffer architecture, Slot 0 and Slot 1 take turns animating into the center.
 * - The slot that arrives at the center REMAINS stationary at translateY: 0, opacity: 1.
 *   It is NEVER reset while visible!
 * - Only the off-screen, completely invisible slot (opacity: 0) has its position repositioned
 *   below for the next cycle and its text updated for future entry.
 * - Silky smooth cubic bezier deceleration curve running 100% on native driver (`useNativeDriver: true`).
 */
export const SmartSearchTicker = React.memo(({
  prefix = 'search by ',
  items,
  isActive = true,
  prefixStyle,
  wordStyle,
  containerStyle,
}: SmartSearchTickerProps) => {
  if (!items || items.length === 0) return null;

  // We maintain two independent text slots: Slot 0 and Slot 1.
  // Initially, Slot 0 is in the center (visible), Slot 1 is prepared below (invisible).
  const [slot0Text, setSlot0Text] = useState(items[0] || '');
  const [slot1Text, setSlot1Text] = useState(items[1 % items.length] || '');

  // 0 means Slot 0 is active in the center; 1 means Slot 1 is active in the center.
  const activeSlotRef = useRef<0 | 1>(0);
  const nextWordIndexRef = useRef(1);

  // Each slot has its own independent Animated values on the native driver
  const slot0Y = useState(() => new Animated.Value(0))[0];
  const slot0Opacity = useState(() => new Animated.Value(1))[0];
  const slot1Y = useState(() => new Animated.Value(18))[0];
  const slot1Opacity = useState(() => new Animated.Value(0))[0];

  const isMountedRef = useRef(true);
  const isAnimatingRef = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isAnimatingRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isActive || !items || items.length <= 1) {
      return;
    }

    const interval = setInterval(() => {
      if (!isMountedRef.current || isAnimatingRef.current) return;
      isAnimatingRef.current = true;

      const currentActive = activeSlotRef.current;
      const list = itemsRef.current;
      if (!list || list.length <= 1) {
        isAnimatingRef.current = false;
        return;
      }

      // Smooth custom decelerate easing curve (cubic ease-out)
      const easingCurve = Easing.bezier(0.16, 1, 0.3, 1);
      const DURATION = 420;

      if (currentActive === 0) {
        // Slot 0 is currently in center (0, 1). Slot 1 is prepared below at (18, 0).
        // Transition: Slot 0 slides UP and fades out (0 -> -18, 1 -> 0)
        //             Slot 1 slides UP into center (18 -> 0, 0 -> 1)
        Animated.parallel([
          Animated.timing(slot0Y, {
            toValue: -18,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
          Animated.timing(slot0Opacity, {
            toValue: 0,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
          Animated.timing(slot1Y, {
            toValue: 0,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
          Animated.timing(slot1Opacity, {
            toValue: 1,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (!isMountedRef.current) return;
          if (finished) {
            // Slot 1 is now in center at (0, 1). It stays stationary for reading.
            activeSlotRef.current = 1;

            // Prepare the now-invisible Slot 0 below the view for the next cycle
            slot0Y.setValue(18); // Invisible because opacity is 0!
            slot0Opacity.setValue(0);

            // Compute next word for Slot 0
            const nextIdx = (nextWordIndexRef.current + 1) % list.length;
            nextWordIndexRef.current = nextIdx;
            setSlot0Text(list[nextIdx] || '');
          }
          isAnimatingRef.current = false;
        });
      } else {
        // Slot 1 is currently in center (0, 1). Slot 0 is prepared below at (18, 0).
        // Transition: Slot 1 slides UP and fades out (0 -> -18, 1 -> 0)
        //             Slot 0 slides UP into center (18 -> 0, 0 -> 1)
        Animated.parallel([
          Animated.timing(slot1Y, {
            toValue: -18,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
          Animated.timing(slot1Opacity, {
            toValue: 0,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
          Animated.timing(slot0Y, {
            toValue: 0,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
          Animated.timing(slot0Opacity, {
            toValue: 1,
            duration: DURATION,
            easing: easingCurve,
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (!isMountedRef.current) return;
          if (finished) {
            // Slot 0 is now in center at (0, 1). It stays stationary for reading.
            activeSlotRef.current = 0;

            // Prepare the now-invisible Slot 1 below the view for the next cycle
            slot1Y.setValue(18); // Invisible because opacity is 0!
            slot1Opacity.setValue(0);

            // Compute next word for Slot 1
            const nextIdx = (nextWordIndexRef.current + 1) % list.length;
            nextWordIndexRef.current = nextIdx;
            setSlot1Text(list[nextIdx] || '');
          }
          isAnimatingRef.current = false;
        });
      }
    }, 2800);

    return () => {
      clearInterval(interval);
      isAnimatingRef.current = false;
    };
  }, [isActive, items?.length, slot0Y, slot0Opacity, slot1Y, slot1Opacity]);

  const cleanPrefix = prefix ? prefix.trimEnd() : '';

  return (
    <View style={[styles.row, containerStyle]} pointerEvents="none">
      {!!cleanPrefix && (
        <Text style={[styles.prefixText, prefixStyle]}>{cleanPrefix}</Text>
      )}
      <View style={styles.clipper}>
        {/* Buffer Slot 0 */}
        <Animated.View
          style={[
            styles.slotWrapper,
            {
              opacity: slot0Opacity,
              transform: [{ translateY: slot0Y }],
            },
          ]}
        >
          <Text
            style={[styles.wordText, wordStyle]}
            numberOfLines={1}
            ellipsizeMode="clip"
          >
            {slot0Text}
          </Text>
        </Animated.View>

        {/* Buffer Slot 1 */}
        {items.length > 1 && (
          <Animated.View
            style={[
              styles.slotWrapper,
              {
                opacity: slot1Opacity,
                transform: [{ translateY: slot1Y }],
              },
            ]}
          >
            <Text
              style={[styles.wordText, wordStyle]}
              numberOfLines={1}
              ellipsizeMode="clip"
            >
              {slot1Text}
            </Text>
          </Animated.View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  prefixText: {
    color: '#64748B',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    letterSpacing: -0.2,
    marginRight: 4,
    includeFontPadding: false,
    textAlignVertical: 'center',
    lineHeight: 18,
  },
  clipper: {
    flex: 1,
    height: 22,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  slotWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  wordText: {
    color: '#64748B',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    letterSpacing: -0.2,
    includeFontPadding: false,
    textAlignVertical: 'center',
    lineHeight: 18,
  },
});

export default SmartSearchTicker;
