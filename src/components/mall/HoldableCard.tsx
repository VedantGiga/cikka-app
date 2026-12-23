import React, { useRef } from 'react';
import { Platform, Pressable, StyleProp, Vibration, View, ViewStyle } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { OriginLayout } from './ProductHoldPreviewModal';

const PRESS_IN_EASING = Easing.out(Easing.cubic);
const RELEASE_SPRING = { damping: 20, stiffness: 360, mass: 0.65 };

export interface HoldableCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onHold?: (originLayout: OriginLayout | null) => void;
  delayLongPress?: number;
}

export const HoldableCard: React.FC<HoldableCardProps> = React.memo(({
  children,
  style,
  containerStyle,
  onPress,
  onHold,
  // A normal tap can last 200-300ms; 170ms made slower taps open the hold preview instead of the product.
  delayLongPress = 380,
}) => {
  const containerRef = useRef<View>(null);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withTiming(0.965, { duration: 110, easing: PRESS_IN_EASING });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, RELEASE_SPRING);
  };

  const handleLongPress = () => {
    try {
      Vibration.vibrate(Platform.OS === 'ios' ? 12 : 16);
    } catch (_) {}

    scale.value = withSpring(1, RELEASE_SPRING);

    // Trigger hold popup smoothly
    onHold?.(null);
  };

  return (
    <View
      ref={containerRef}
      collapsable={false}
      style={[{ flex: 1, position: 'relative' }, containerStyle]}
    >
      <Reanimated.View style={[{ flex: 1 }, animatedStyle]}>
        <Pressable
          style={[style, Platform.OS === 'web' ? ({ cursor: 'pointer', outlineStyle: 'none' } as any) : null]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onLongPress={handleLongPress}
          delayLongPress={delayLongPress}
          unstable_pressDelay={0}
        >
          {children}
        </Pressable>
      </Reanimated.View>
    </View>
  );
});

export default HoldableCard;
