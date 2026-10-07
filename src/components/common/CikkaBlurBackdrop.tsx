import React from 'react';
import { View, StyleSheet, Platform, TouchableOpacity, Animated, StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

export interface CikkaBlurBackdropProps {
  /** Optional animated opacity for native React Native driver */
  opacityAnim?: Animated.Value | Animated.AnimatedInterpolation<number | string>;
  /** Whether the parent modal is running its close animation */
  isClosing?: boolean;
  /** Callback when tapping the backdrop overlay */
  onPress?: () => void;
  /** Blur intensity on native iOS/Android (default: 38) */
  blurIntensity?: number;
  /** Dark overlay background color (default: rgba(0, 0, 0, 0.50)) */
  darkness?: string;
  /** Blur radius for web in pixels (default: 20) */
  blurRadius?: number;
  /** Custom wrapper style */
  style?: StyleProp<ViewStyle>;
}

/**
 * Universal, buttery-smooth blurred backdrop for popups, bottom sheets, and dialogs.
 * Uses hardware-accelerated CSS progressive blur interpolation (0px -> 20px) on Web,
 * and expo-blur BlurView with native opacity transition on Native.
 */
export const CikkaBlurBackdrop: React.FC<CikkaBlurBackdropProps> = ({
  opacityAnim,
  isClosing = false,
  onPress,
  blurIntensity = 38,
  darkness = 'rgba(0, 0, 0, 0.50)',
  blurRadius = 20,
  style,
}) => {
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        Platform.OS !== 'web' && opacityAnim ? { opacity: opacityAnim } : undefined,
        style,
      ]}
      pointerEvents="box-none"
    >
      {Platform.OS === 'web' ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: darkness,
              backdropFilter: `blur(${blurRadius}px)`,
              WebkitBackdropFilter: `blur(${blurRadius}px)`,
              animation: isClosing
                ? 'cikkaBackdropFadeOut 0.22s cubic-bezier(0.4, 0, 1, 1) forwards'
                : 'cikkaBackdropFadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              willChange: 'backdrop-filter, opacity, background-color',
            } as any,
          ]}
        />
      ) : (
        <BlurView
          intensity={blurIntensity}
          tint="dark"
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
      )}

      {onPress && (
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onPress}
        />
      )}
    </Animated.View>
  );
};

export default CikkaBlurBackdrop;
