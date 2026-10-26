import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated, Platform, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CikkaAuroraGlowProps {
  isSweepingUp?: boolean;
}

const CSS_KEYFRAMES = `
  @keyframes auroraMove1 {
    0%   { transform: translate(0px, 0px) scale(1); opacity: 0.75; }
    33%  { transform: translate(-35px, -18px) scale(1.15); opacity: 0.95; }
    66%  { transform: translate(30px, -8px) scale(0.9); opacity: 0.7; }
    100% { transform: translate(0px, 0px) scale(1); opacity: 0.75; }
  }
  @keyframes auroraMove2 {
    0%   { transform: translate(0px, 0px) scale(1); opacity: 0.7; }
    40%  { transform: translate(40px, -22px) scale(1.2); opacity: 0.9; }
    70%  { transform: translate(-25px, -10px) scale(0.85); opacity: 0.65; }
    100% { transform: translate(0px, 0px) scale(1); opacity: 0.7; }
  }
  @keyframes auroraMove3 {
    0%   { transform: translate(0px, 0px) scale(0.95); opacity: 0.8; }
    50%  { transform: translate(-20px, -28px) scale(1.25); opacity: 1; }
    100% { transform: translate(0px, 0px) scale(0.95); opacity: 0.8; }
  }
  @keyframes auroraSweepUp {
    0%   { transform: translateY(0) scale(1); opacity: 1; }
    50%  { transform: translateY(-60vh) scale(1.6); opacity: 0.95; }
    100% { transform: translateY(-140vh) scale(2.2); opacity: 0; }
  }
  .cikka-aurora-wrap {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 380px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    pointer-events: none;
    overflow: visible;
    z-index: 0;
  }
  .cikka-aurora-sweep-up {
    animation: auroraSweepUp 1.8s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
  }
  .cikka-aurora-blob-1 {
    width: 350px;
    height: 250px;
    border-radius: 9999px;
    background: linear-gradient(to top right, #7c3aed, #8b5cf6, #6366f1);
    opacity: 0.95;
    filter: blur(45px);
    -webkit-filter: blur(45px);
    position: absolute;
    bottom: 8px;
    animation: auroraMove1 4.5s ease-in-out infinite;
    pointer-events: none;
  }
  .cikka-aurora-blob-2 {
    width: 310px;
    height: 220px;
    border-radius: 9999px;
    background: linear-gradient(to bottom right, #ec4899, #d946ef, #a855f7);
    opacity: 0.90;
    filter: blur(40px);
    -webkit-filter: blur(40px);
    position: absolute;
    bottom: 0px;
    animation: auroraMove2 3.8s ease-in-out infinite;
    pointer-events: none;
  }
  .cikka-aurora-blob-3 {
    width: 290px;
    height: 200px;
    border-radius: 9999px;
    background: linear-gradient(to right, #f59e0b, #f43f5e, #06b6d4);
    opacity: 0.95;
    filter: blur(35px);
    -webkit-filter: blur(35px);
    position: absolute;
    bottom: 16px;
    animation: auroraMove3 5.2s ease-in-out infinite;
    pointer-events: none;
  }
`;

export function CikkaAuroraGlow({ isSweepingUp = false }: CikkaAuroraGlowProps) {
  // Inject CSS keyframes for Web environment
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const existing = document.getElementById('cikka-aurora-glow-style');
      if (!existing) {
        const style = document.createElement('style');
        style.id = 'cikka-aurora-glow-style';
        style.innerHTML = CSS_KEYFRAMES;
        document.head.appendChild(style);
      }
    }
  }, []);

  // Native fallback animations
  const sweepAnim = useRef(new Animated.Value(0)).current;
  const move1Anim = useRef(new Animated.Value(0)).current;
  const move2Anim = useRef(new Animated.Value(0)).current;
  const move3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS !== 'web') {
      // Loop Blob 1
      const loop1 = Animated.loop(
        Animated.sequence([
          Animated.timing(move1Anim, { toValue: 1, duration: 2250, useNativeDriver: true }),
          Animated.timing(move1Anim, { toValue: 0, duration: 2250, useNativeDriver: true }),
        ])
      );

      // Loop Blob 2
      const loop2 = Animated.loop(
        Animated.sequence([
          Animated.timing(move2Anim, { toValue: 1, duration: 1900, useNativeDriver: true }),
          Animated.timing(move2Anim, { toValue: 0, duration: 1900, useNativeDriver: true }),
        ])
      );

      // Loop Blob 3
      const loop3 = Animated.loop(
        Animated.sequence([
          Animated.timing(move3Anim, { toValue: 1, duration: 2600, useNativeDriver: true }),
          Animated.timing(move3Anim, { toValue: 0, duration: 2600, useNativeDriver: true }),
        ])
      );

      loop1.start();
      loop2.start();
      loop3.start();
      return () => {
        loop1.stop();
        loop2.stop();
        loop3.stop();
      };
    }
  }, []);

  useEffect(() => {
    if (isSweepingUp) {
      Animated.timing(sweepAnim, {
        toValue: 1,
        duration: 1800,
        useNativeDriver: true,
      }).start();
    } else {
      sweepAnim.setValue(0);
    }
  }, [isSweepingUp]);

  const sweepTranslateY = sweepAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -SCREEN_HEIGHT * 0.6, -SCREEN_HEIGHT * 1.4],
  });

  const sweepScale = sweepAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.6, 2.2],
  });

  const sweepOpacity = sweepAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.95, 0],
  });

  // On Web, use high-performance CSS keyframe classes
  if (Platform.OS === 'web') {
    return (
      <div
        className={`cikka-aurora-wrap ${isSweepingUp ? 'cikka-aurora-sweep-up' : ''}`}
        style={{ pointerEvents: 'none' }}
      >
        <div className="cikka-aurora-blob-1" />
        <div className="cikka-aurora-blob-2" />
        <div className="cikka-aurora-blob-3" />
      </div>
    );
  }

  // On Native, render layered blurred gradients with Animated
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.nativeAuroraWrap,
        {
          transform: [
            { translateY: sweepTranslateY },
            { scale: sweepScale },
          ],
          opacity: sweepOpacity,
        },
      ]}
    >
      {/* Blob 1: Violet/Indigo */}
      <Animated.View
        style={[
          styles.blobBase,
          styles.blob1,
          {
            transform: [
              {
                translateX: move1Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -35],
                }),
              },
              {
                translateY: move1Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -18],
                }),
              },
              {
                scale: move1Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.15],
                }),
              },
            ],
            opacity: move1Anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.75, 0.95],
            }),
          },
        ]}
      >
        <LinearGradient
          colors={['#7c3aed', '#8b5cf6', '#6366f1']}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Blob 2: Magenta/Orchid */}
      <Animated.View
        style={[
          styles.blobBase,
          styles.blob2,
          {
            transform: [
              {
                translateX: move2Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 40],
                }),
              },
              {
                translateY: move2Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -22],
                }),
              },
              {
                scale: move2Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.2],
                }),
              },
            ],
            opacity: move2Anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.7, 0.9],
            }),
          },
        ]}
      >
        <LinearGradient
          colors={['#ec4899', '#d946ef', '#a855f7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Blob 3: Amber/Rose/Cyan */}
      <Animated.View
        style={[
          styles.blobBase,
          styles.blob3,
          {
            transform: [
              {
                translateX: move3Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -20],
                }),
              },
              {
                translateY: move3Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -28],
                }),
              },
              {
                scale: move3Anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1.25],
                }),
              },
            ],
            opacity: move3Anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.8, 1],
            }),
          },
        ]}
      >
        <LinearGradient
          colors={['#f59e0b', '#f43f5e', '#06b6d4']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  nativeAuroraWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 380,
    alignItems: 'center',
    justifyContent: 'flex-end',
    pointerEvents: 'none',
    overflow: 'visible',
    zIndex: 0,
  },
  blobBase: {
    position: 'absolute',
    borderRadius: 9999,
    overflow: 'hidden',
  },
  blob1: {
    width: 350,
    height: 250,
    bottom: 8,
  },
  blob2: {
    width: 310,
    height: 220,
    bottom: 0,
  },
  blob3: {
    width: 290,
    height: 200,
    bottom: 16,
  },
});
