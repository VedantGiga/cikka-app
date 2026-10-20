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
  delayLongPress = 360,
}) => {
  const containerRef = useRef<View>(null);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    // Immediate, silky spring compression on touch
    scale.value = withSpring(0.955, {
      damping: 14,
      stiffness: 320,
      mass: 0.5,
    });
  };

  const handlePressOut = () => {
    // Snappy spring release back to resting state
    scale.value = withSpring(1, {
      damping: 16,
      stiffness: 280,
      mass: 0.6,
    });
  };

  const handleLongPress = () => {
    try {
      Vibration.vibrate(22);
    } catch (_) { }

    // Bounce back to 1
    scale.value = withSpring(1, {
      damping: 18,
      stiffness: 300,
    });

    if (containerRef.current && containerRef.current.measureInWindow) {
      containerRef.current.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          onHold?.({ x, y, width, height });
        } else {
          onHold?.(null);
        }
      });
    } else {
      onHold?.(null);
    }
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
