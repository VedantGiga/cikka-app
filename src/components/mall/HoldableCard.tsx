import React, { useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleProp, Vibration, View, ViewStyle } from 'react-native';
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
  const scale = useState(() => new Animated.Value(1))[0];

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 25,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 4,
    }).start();
  };

  const handleLongPress = () => {
    try {
      Vibration.vibrate(Platform.OS === 'ios' ? 15 : 25);
    } catch (_) {}

    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 25,
      bounciness: 4,
    }).start();

    // Trigger hold popup smoothly
    onHold?.(null);
  };

  return (
    <View
      ref={containerRef}
      collapsable={false}
      style={[{ flex: 1, position: 'relative' }, containerStyle]}
    >
      <Animated.View style={[{ flex: 1, transform: [{ scale }] }]}>
        <Pressable
          style={[style, Platform.OS === 'web' ? ({ cursor: 'pointer', outlineStyle: 'none' } as any) : null]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onLongPress={handleLongPress}
          delayLongPress={delayLongPress}
          unstable_pressDelay={Platform.OS === 'web' ? 0 : 70}
        >
          {children}
        </Pressable>
      </Animated.View>
    </View>
  );
});

export default HoldableCard;
