import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { LinearGradient } from 'expo-linear-gradient';

export interface AmbientGlowProps {
  variant?: 'topDual' | 'centerWhite' | 'centerViolet' | 'homeHeader';
}

export const AmbientGlow: React.FC<AmbientGlowProps> = ({ variant = 'topDual' }) => {
  const { width: winWidth } = useWindowDimensions();
  const blobSize = Math.min(winWidth || 390, 440) * 0.75;
  const blobStyle = { width: blobSize, height: blobSize, borderRadius: blobSize / 2 };

  if (variant === 'centerWhite') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.centerContainer}>
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.05)', 'transparent']}
            style={blobStyle}
            start={{ x: 0.5, y: 0.5 }}
            end={{ x: 1, y: 1 }}
          />
        </View>
      </View>
    );
  }

  if (variant === 'centerViolet') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.centerContainer}>
          <LinearGradient
            colors={['rgba(139, 92, 246, 0.12)', 'transparent']}
            style={blobStyle}
            start={{ x: 0.5, y: 0.5 }}
            end={{ x: 1, y: 1 }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Top right cyan glow */}
      <View style={styles.topRightGlow}>
        <LinearGradient
          colors={['rgba(0, 168, 255, 0.16)', 'transparent']}
          style={styles.blob}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </View>

      {/* Bottom left purple glow */}
      <View style={styles.bottomLeftGlow}>
        <LinearGradient
          colors={['rgba(123, 44, 255, 0.22)', 'transparent']}
          style={styles.blob}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  centerContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRightGlow: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 220,
    height: 220,
  },
  bottomLeftGlow: {
    position: 'absolute',
    bottom: 20,
    left: -50,
    width: 220,
    height: 220,
  },
  blob: {
    width: '100%',
    height: '100%',
    borderRadius: 110,
  },
});
