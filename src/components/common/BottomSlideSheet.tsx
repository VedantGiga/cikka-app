import React, { useEffect, useRef } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

interface BottomSlideSheetProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  visible?: boolean;
  initialOffset?: number;
}

/**
 * Slides modal sheet/dialog content up smoothly from below on mount or open.
 */
export const BottomSlideSheet: React.FC<BottomSlideSheetProps> = ({
  children,
  style,
  visible = true,
  initialOffset = 420,
}) => {
  const translateY = useRef(new Animated.Value(initialOffset)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    translateY.setValue(initialOffset);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 22,
        stiffness: 240,
        mass: 0.85,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, initialOffset, translateY, opacity]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};
