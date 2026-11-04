import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated, Platform, Dimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

interface CikkaAuroraGlowProps {
  isSweepingUp?: boolean;
}

const CSS_KEYFRAMES = `
  @keyframes auroraMove1 {
    0%   { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.75; }
    33%  { transform: translate3d(-35px, -18px, 0) scale(1.15); opacity: 0.95; }
    66%  { transform: translate3d(30px, -8px, 0) scale(0.9); opacity: 0.7; }
    100% { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.75; }
  }
  @keyframes auroraMove2 {
    0%   { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.7; }
    40%  { transform: translate3d(40px, -22px, 0) scale(1.2); opacity: 0.9; }
    70%  { transform: translate3d(-25px, -10px, 0) scale(0.85); opacity: 0.65; }
    100% { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.7; }
  }
  @keyframes auroraMove3 {
    0%   { transform: translate3d(0px, 0px, 0) scale(0.95); opacity: 0.8; }
    50%  { transform: translate3d(-20px, -28px, 0) scale(1.25); opacity: 1; }
    100% { transform: translate3d(0px, 0px, 0) scale(0.95); opacity: 0.8; }
  }
  @keyframes auroraSweepUp {
    0%   { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
    45%  { transform: translate3d(0, -60vh, 0) scale(1.6); opacity: 0.95; }
    100% { transform: translate3d(0, -140vh, 0) scale(2.2); opacity: 0; }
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
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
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
    will-change: transform, opacity;
    -webkit-transform: translate3d(0,0,0);
    transform: translate3d(0,0,0);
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
    will-change: transform, opacity;
    -webkit-transform: translate3d(0,0,0);
    transform: translate3d(0,0,0);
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
    will-change: transform, opacity;
    -webkit-transform: translate3d(0,0,0);
    transform: translate3d(0,0,0);
  }

  /* Responsive Mobile Screen Tuning */
  @media (max-width: 500px) {
    .cikka-aurora-wrap {
      height: 320px;
    }
    .cikka-aurora-blob-1 {
      width: 280px;
      height: 200px;
      filter: blur(36px);
      -webkit-filter: blur(36px);
      bottom: 4px;
    }
    .cikka-aurora-blob-2 {
      width: 250px;
      height: 180px;
      filter: blur(32px);
      -webkit-filter: blur(32px);
      bottom: 0px;
    }
    .cikka-aurora-blob-3 {
      width: 230px;
      height: 160px;
      filter: blur(28px);
      -webkit-filter: blur(28px);
      bottom: 12px;
    }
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

  // Native fallback animations (GPU driven with native driver)
  const sweepAnim = useRef(new Animated.Value(0)).current;
  const move1Anim = useRef(new Animated.Value(0)).current;
  const move2Anim = useRef(new Animated.Value(0)).current;
  const move3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS !== 'web') {
      // Loop Blob 1
      Animated.loop(
        Animated.sequence([
          Animated.timing(move1Anim, { toValue: 1, duration: 2250, useNativeDriver: true }),
          Animated.timing(move1Anim, { toValue: 0, duration: 2250, useNativeDriver: true }),
        ])
      ).start();

      // Loop Blob 2
      Animated.loop(
        Animated.sequence([
          Animated.timing(move2Anim, { toValue: 1, duration: 1900, useNativeDriver: true }),
          Animated.timing(move2Anim, { toValue: 0, duration: 1900, useNativeDriver: true }),
        ])
      ).start();

      // Loop Blob 3
      Animated.loop(
        Animated.sequence([
          Animated.timing(move3Anim, { toValue: 1, duration: 2600, useNativeDriver: true }),
          Animated.timing(move3Anim, { toValue: 0, duration: 2600, useNativeDriver: true }),
        ])
      ).start();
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
    inputRange: [0, 0.45, 1],
    outputRange: [0, -SCREEN_HEIGHT * 0.65, -SCREEN_HEIGHT * 1.45],
  });

  const sweepScale = sweepAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 1.7, 2.4],
  });

  const sweepOpacity = sweepAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 0.95, 0],
  });

  // On Web, use high-performance hardware-accelerated CSS keyframe classes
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

  // On Native (iOS / Android Mobile), render layered feathered SVG RadialGradient luminous blobs!
  // This provides true soft glowing ethereal aurora without hard borders or sharp edges on mobile devices.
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
      {/* Blob 1: Violet / Indigo Ethereal Glow */}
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
              outputRange: [0.8, 1],
            }),
          },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 320 240">
          <Defs>
            <RadialGradient id="nativeBlob1" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.95" />
              <Stop offset="30%" stopColor="#7c3aed" stopOpacity="0.8" />
              <Stop offset="60%" stopColor="#6366f1" stopOpacity="0.45" />
              <Stop offset="80%" stopColor="#6366f1" stopOpacity="0.15" />
              <Stop offset="100%" stopColor="#180718" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="320" height="240" rx="120" ry="120" fill="url(#nativeBlob1)" />
        </Svg>
      </Animated.View>

      {/* Blob 2: Magenta / Orchid Ethereal Glow */}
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
              outputRange: [0.75, 0.95],
            }),
          },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 290 210">
          <Defs>
            <RadialGradient id="nativeBlob2" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#ec4899" stopOpacity="0.9" />
              <Stop offset="35%" stopColor="#d946ef" stopOpacity="0.75" />
              <Stop offset="65%" stopColor="#a855f7" stopOpacity="0.4" />
              <Stop offset="85%" stopColor="#a855f7" stopOpacity="0.1" />
              <Stop offset="100%" stopColor="#180718" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="290" height="210" rx="105" ry="105" fill="url(#nativeBlob2)" />
        </Svg>
      </Animated.View>

      {/* Blob 3: Amber / Rose / Cyan Ethereal Glow */}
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
        <Svg width="100%" height="100%" viewBox="0 0 270 190">
          <Defs>
            <RadialGradient id="nativeBlob3" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
              <Stop offset="30%" stopColor="#f43f5e" stopOpacity="0.7" />
              <Stop offset="60%" stopColor="#06b6d4" stopOpacity="0.35" />
              <Stop offset="85%" stopColor="#06b6d4" stopOpacity="0.1" />
              <Stop offset="100%" stopColor="#180718" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="270" height="190" rx="95" ry="95" fill="url(#nativeBlob3)" />
        </Svg>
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
  },
  blob1: {
    width: 320,
    height: 240,
    bottom: 8,
  },
  blob2: {
    width: 290,
    height: 210,
    bottom: 0,
  },
  blob3: {
    width: 270,
    height: 190,
    bottom: 16,
  },
});
