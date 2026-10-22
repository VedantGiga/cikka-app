import React, { useRef } from 'react';
import { Platform, Pressable, StyleProp, Vibration, View, ViewStyle } from 'react-native';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { OriginLayout } from './ProductHoldPreviewModal';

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
  delayLongPress = 220,
}) => {
  const containerRef = useRef<View>(null);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 14, stiffness: 280 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 14, stiffness: 280 });
  };

  const handleLongPress = () => {
    try {
      Vibration.vibrate(Platform.OS === 'ios' ? 15 : 25);
    } catch (_) {}

    scale.value = withSpring(1, { damping: 14, stiffness: 280 });
    // Trigger hold popup smoothly on UI thread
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
          style={[style, Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : null]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onLongPress={handleLongPress}
          delayLongPress={delayLongPress}
          unstable_pressDelay={Platform.OS === 'web' ? 0 : 70}
        >
          {children}
        </Pressable>
      </Reanimated.View>
    </View>
  );
});

export default HoldableCard;
