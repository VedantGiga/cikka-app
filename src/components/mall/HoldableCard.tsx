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

export const HoldableCard: React.FC<HoldableCardProps> = ({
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
    scale.value = 0.96;
  };

  const handlePressOut = () => {
    scale.value = 1;
  };

  const handleLongPress = () => {
    try {
      Vibration.vibrate(25);
    } catch (_) { }

    scale.value = 1;
    // Trigger hold popup immediately without any async callback delay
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
        >
          {children}
        </Pressable>
      </Reanimated.View>
    </View>
  );
};

export default HoldableCard;
