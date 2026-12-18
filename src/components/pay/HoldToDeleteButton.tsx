import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Line, Path, Polyline } from 'react-native-svg';

export interface HoldToDeleteButtonProps {
  label?: string;
  deletingLabel?: string;
  durationMs?: number;
  height?: number;
  borderRadius?: number;
  fontSize?: number;
  onComplete: () => void | Promise<void>;
  style?: StyleProp<ViewStyle>;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/**
 * Press-and-hold destructive button with a smooth left-to-right blush-red fill sweep,
 * tactile press scale, and springy rewind on early release.
 */
export function HoldToDeleteButton({
  label = 'Hold to delete',
  deletingLabel = 'Removing...',
  durationMs = 1400,
  height = 48,
  borderRadius = 14,
  fontSize = 15,
  onComplete,
  style,
}: HoldToDeleteButtonProps) {
  const [btnWidth, setBtnWidth] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  const progress = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const pressingRef = useRef(false);
  const completedRef = useRef(false);
  const mountedRef = useRef(true);
  const fillAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      fillAnimRef.current?.stop();
    };
  }, []);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - btnWidth) > 0.5) {
      setBtnWidth(w);
    }
  };

  const handlePressIn = () => {
    if (isDeleting || completedRef.current || pressingRef.current) return;
    pressingRef.current = true;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }

    scale.stopAnimation();
    Animated.timing(scale, {
      toValue: 0.97,
      duration: 130,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();

    fillAnimRef.current?.stop();
    progress.stopAnimation();
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    fillAnimRef.current = anim;

    anim.start(async ({ finished }) => {
      if (!finished || !pressingRef.current || completedRef.current) return;
      completedRef.current = true;
      if (mountedRef.current) setIsDeleting(true);

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }

      Animated.timing(scale, {
        toValue: 1,
        duration: 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();

      try {
        await onComplete();
      } finally {
        if (mountedRef.current) {
          completedRef.current = false;
          pressingRef.current = false;
          setIsDeleting(false);
          progress.setValue(0);
        }
      }
    });
  };

  const handlePressOut = () => {
    if (!pressingRef.current) return;
    pressingRef.current = false;
    if (completedRef.current) return;

    fillAnimRef.current?.stop();
    fillAnimRef.current = null;

    Animated.parallel([
      Animated.timing(progress, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const sweepWidth = btnWidth > 0 ? btnWidth : 320;
  const sweepTranslateX = useMemo(
    () =>
      progress.interpolate({
        inputRange: [0, 1],
        outputRange: [-sweepWidth, 0],
      }),
    [progress, sweepWidth],
  );
  const iconSize = Math.round(fontSize * 1.15);

  return (
    <Animated.View style={[{ width: '100%', transform: [{ scale }] }, style]}>
      <View
        onLayout={handleLayout}
        onStartShouldSetResponder={() => !isDeleting}
        onMoveShouldSetResponder={() => !isDeleting}
        onResponderTerminationRequest={() => false}
        onResponderGrant={handlePressIn}
        onResponderRelease={handlePressOut}
        onResponderTerminate={handlePressOut}
        {...(Platform.OS === 'web'
          ? ({
              onMouseDown: handlePressIn,
              onMouseUp: handlePressOut,
              onMouseLeave: handlePressOut,
            } as any)
          : {})}
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Press and hold to delete"
        accessibilityState={{ disabled: isDeleting }}
        style={[
          styles.button,
          { height, borderRadius },
          Platform.OS === 'web' &&
            ({
              cursor: isDeleting ? 'default' : 'pointer',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
              touchAction: 'none',
            } as any),
        ]}
      >
        {/* Left-to-right blush-red fill sweep */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fillSweep,
            {
              width: sweepWidth,
              transform: [{ translateX: sweepTranslateX }],
            },
          ]}
        />

        {/* Icon + Label */}
        <View pointerEvents="none" style={styles.content}>
          <Svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#DC2626"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Polyline points="3 6 5 6 21 6" />
            <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <Line x1="10" y1="11" x2="10" y2="17" />
            <Line x1="14" y1="11" x2="14" y2="17" />
          </Svg>
          <Text
            selectable={false}
            style={[styles.label, { fontSize }]}
          >
            {isDeleting ? deletingLabel : label}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    backgroundColor: '#F7F3F4',
    borderWidth: 1,
    borderColor: 'rgba(220, 59, 50, 0.14)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fillSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#F8C6C3',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  label: {
    fontWeight: '700',
    color: '#DC2626',
    letterSpacing: -0.15,
  },
});
