import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Animated,
  StyleSheet,
  ViewStyle,
  Vibration,
  Platform,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

export interface AnimatedHeartButtonProps {
  isFav: boolean;
  onPress: () => void;
  size?: number;
  buttonSize?: number;
  style?: ViewStyle;
  activeColor?: string;
  inactiveStroke?: string;
  backgroundColor?: string;
}

export const AnimatedHeartButton: React.FC<AnimatedHeartButtonProps> = ({
  isFav,
  onPress,
  size = 17,
  buttonSize = 36,
  style,
  activeColor = '#F43F5E',
  inactiveStroke = '#1E293B',
  backgroundColor = 'rgba(255, 255, 255, 0.42)',
}) => {
  // Optimistic local state: updates instantly in 0ms without waiting for parent/context re-render
  const [localFav, setLocalFav] = React.useState(isFav);

  React.useEffect(() => {
    setLocalFav(isFav);
  }, [isFav]);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const burstScaleAnim = useRef(new Animated.Value(0.4)).current;
  const burstOpacityAnim = useRef(new Animated.Value(0)).current;

  const handlePress = (e: any) => {
    e?.stopPropagation?.();

    // 1. Instant optimistic state toggle (0ms latency, zero delay!)
    const nextFav = !localFav;
    setLocalFav(nextFav);

    try {
      Vibration.vibrate(20);
    } catch (_) {}

    // 2. High-performance snappy spring bounce
    scaleAnim.setValue(0.72);
    Animated.spring(scaleAnim, {
      toValue: 1,
      damping: 12,
      mass: 0.4,
      stiffness: 300,
      useNativeDriver: true,
    }).start();

    // 3. Instant ripple ring burst when favoring
    if (nextFav) {
      burstScaleAnim.setValue(0.6);
      burstOpacityAnim.setValue(0.85);
      Animated.parallel([
        Animated.timing(burstScaleAnim, {
          toValue: 1.5,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(burstOpacityAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();
    }

    // 4. Background context persistence
    onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      delayPressIn={0}
      delayPressOut={0}
      onPress={handlePress}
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
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            cursor: 'pointer',
          } as any,
          default: {},
        }),
        style,
      ]}
    >
      {/* Burst Ripple Ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: buttonSize * 0.9,
            height: buttonSize * 0.9,
            borderRadius: (buttonSize * 0.9) / 2,
            borderColor: activeColor,
            opacity: burstOpacityAnim,
            transform: [{ scale: burstScaleAnim }],
          },
        ]}
      />

      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={localFav ? activeColor : 'none'}
          stroke={localFav ? activeColor : inactiveStroke}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </Svg>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  burstRing: {
    position: 'absolute',
    borderWidth: 1.5,
  },
});

export default AnimatedHeartButton;
