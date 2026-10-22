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
  /** Dark overlay background color (default: rgba(10, 8, 20, 0.32)) */
  darkness?: string;
  /** Blur radius for web in pixels (default: 5) */
  blurRadius?: number;
  /** Whether this backdrop is rendered inside a Modal dialog (avoids Android sampling background Activity) */
  inModal?: boolean;
  /** Custom wrapper style */
  style?: StyleProp<ViewStyle>;
  /** Optional nested children components */
  children?: React.ReactNode;
}

/**
 * Universal, buttery-smooth blurred backdrop for popups, bottom sheets, and dialogs.
 * Minimal frosted glass blur matching Photo 2 where background text and numbers remain visible.
 */
export const CikkaBlurBackdrop: React.FC<CikkaBlurBackdropProps> = ({
  opacityAnim,
  isClosing = false,
  onPress,
  blurIntensity = 8,
  darkness = 'rgba(0, 0, 0, 0.12)',
  blurRadius = 4,
  inModal = false,
  style,
  children,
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
              backgroundColor: inModal ? (darkness ?? 'rgba(7, 6, 14, 0.75)') : darkness,
              backdropFilter: `blur(${blurRadius}px)`,
              WebkitBackdropFilter: `blur(${blurRadius}px)`,
              animation: isClosing
                ? 'cikkaBackdropFadeOut 0.22s cubic-bezier(0.4, 0, 1, 1) forwards'
                : 'cikkaBackdropFadeIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              willChange: 'backdrop-filter, opacity, background-color',
            } as any,
          ]}
        />
      ) : Platform.OS === 'ios' ? (
        <View style={StyleSheet.absoluteFill}>
          <BlurView
            intensity={blurIntensity ?? 8}
            tint={inModal ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: inModal ? (darkness ?? 'rgba(7, 6, 14, 0.45)') : (darkness ?? 'rgba(0, 0, 0, 0.12)') },
            ]}
          />
        </View>
      ) : inModal ? (
        /* Inside a Modal on Android: Avoid dimezisBlurView sampling the background Activity DecorView.
           Render a rich, translucent dark glass scrim so the modal's actual coupon content remains visibly dimmed in the background. */
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: darkness && darkness !== 'rgba(0, 0, 0, 0.12)' ? darkness : 'rgba(7, 6, 14, 0.78)',
            },
          ]}
        />
      ) : (
        /* Android outside Modal: Native BlurView with dimezisBlurView + light translucent glass wash */
        <View style={StyleSheet.absoluteFill}>
          <BlurView
            intensity={blurIntensity ?? 8}
            tint="light"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: darkness ?? 'rgba(0, 0, 0, 0.12)',
              },
            ]}
          />
        </View>
      )}

      {onPress && (
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onPress}
        />
      )}
      {children}
    </Animated.View>
  );
};

export default CikkaBlurBackdrop;
