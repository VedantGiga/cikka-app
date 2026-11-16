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
 * Isolated, high-performance smart search ticker using a dual-slot vertical reel mechanism.
 * - Slot A and Slot B are both positioned absolutely, making vertical stacking or half-cut words physically impossible.
 * - Single smooth 380ms transition running purely on the native driver (`useNativeDriver: true`).
 * - Seamless index swapping on completion ensures 0ms flicker and continuous fluid rotation.
 */
export const SmartSearchTicker = React.memo(({
  prefix = 'search by ',
  items,
  isActive = true,
  prefixStyle,
  wordStyle,
  containerStyle,
}: SmartSearchTickerProps) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [nextIdx, setNextIdx] = useState(1);
  const nextIdxRef = useRef(1);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const animProgress = useRef(new Animated.Value(0)).current;
  const isMountedRef = useRef(true);
  const animRunningRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      animRunningRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isActive || !items || items.length <= 1) {
      return;
    }

    const interval = setInterval(() => {
      if (!isMountedRef.current || animRunningRef.current) return;
      animRunningRef.current = true;

      const targetNext = nextIdxRef.current;

      animProgress.setValue(0);
      Animated.timing(animProgress, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!isMountedRef.current) return;
        if (finished) {
          const list = itemsRef.current;
          const afterNext = (targetNext + 1) % list.length;
          setCurrentIdx(targetNext);
          nextIdxRef.current = afterNext;
          setNextIdx(afterNext);
          animProgress.setValue(0);
        }
        animRunningRef.current = false;
      });
    }, 2800);

    return () => {
      clearInterval(interval);
      animRunningRef.current = false;
    };
  }, [isActive, items?.length, animProgress]);

  if (!items || items.length === 0) return null;

  const currentWord = items[currentIdx % items.length] || '';
  const incomingWord = items[nextIdx % items.length] || '';

  // Slot A (Current word): starts at translateY: 0, opacity: 1 -> moves to translateY: -18, opacity: 0
  const slotAY = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });
  const slotAOpacity = animProgress.interpolate({
    inputRange: [0, 0.75, 1],
    outputRange: [1, 0.2, 0],
  });

  // Slot B (Incoming word): starts at translateY: 18, opacity: 0 -> moves to translateY: 0, opacity: 1
  const slotBY = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });
  const slotBOpacity = animProgress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.8, 1],
  });

  return (
    <View style={[styles.row, containerStyle]} pointerEvents="none">
      {!!prefix && <Text style={[styles.prefixText, prefixStyle]}>{prefix}</Text>}
      <View style={styles.clipper}>
        {/* Slot A: Current Word */}
        <Animated.View
          style={[
            styles.slotWrapper,
            {
              opacity: slotAOpacity,
              transform: [{ translateY: slotAY }],
            },
          ]}
        >
          <Text style={[styles.wordText, wordStyle]} numberOfLines={1}>
            {currentWord}
          </Text>
        </Animated.View>

        {/* Slot B: Incoming Word (prepared below) */}
        {items.length > 1 && (
          <Animated.View
            style={[
              styles.slotWrapper,
              {
                opacity: slotBOpacity,
                transform: [{ translateY: slotBY }],
              },
            ]}
          >
            <Text style={[styles.wordText, wordStyle]} numberOfLines={1}>
              {incomingWord}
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
    color: '#64748b',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
  clipper: {
    flex: 1,
    height: 24,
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
    color: '#64748b',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    letterSpacing: -0.1,
  },
});

export default SmartSearchTicker;
