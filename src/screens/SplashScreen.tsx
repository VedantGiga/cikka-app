import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

export interface SplashScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// Timings mirror the approved design (All V.1.0.0.html):
//   logo     : fade + scale 0.85 -> 1, 1.5s ease-out, after 0.2s
//   wordmark : fade + rise 8px -> 0,  1.2s ease-out, after 0.6s
const EASE_OUT = Easing.bezier(0, 0, 0.58, 1);
const NAVIGATE_AFTER_MS = 2400;

export default function SplashScreen({ onNavigate }: SplashScreenProps) {
  const { width, height } = useWindowDimensions();
  const logoOpacity = useState(() => new Animated.Value(0))[0];
  const logoScale = useState(() => new Animated.Value(0.85))[0];
  const textOpacity = useState(() => new Animated.Value(0))[0];
  const textTranslateY = useState(() => new Animated.Value(8))[0];

  const onNavigateRef = useRef(onNavigate);
  useEffect(() => {
    onNavigateRef.current = onNavigate;
  }, [onNavigate]);

  useEffect(() => {
    const logo = Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.timing(logoOpacity, { toValue: 1, duration: 1500, easing: EASE_OUT, useNativeDriver: true }),
        Animated.timing(logoScale, { toValue: 1, duration: 1500, easing: EASE_OUT, useNativeDriver: true }),
      ]),
    ]);
    const text = Animated.sequence([
      Animated.delay(600),
      Animated.parallel([
        Animated.timing(textOpacity, { toValue: 1, duration: 1200, easing: EASE_OUT, useNativeDriver: true }),
        Animated.timing(textTranslateY, { toValue: 0, duration: 1200, easing: EASE_OUT, useNativeDriver: true }),
      ]),
    ]);
    Animated.parallel([logo, text]).start();

    // Auto-navigate after the animation finishes if a callback was provided
    const timer = setTimeout(() => onNavigateRef.current?.('onboarding'), NAVIGATE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [logoOpacity, logoScale, textOpacity, textTranslateY]);

  const radius = Math.sqrt(width * width + height * height) / 2;

  return (
    <View style={styles.container}>
      {/* Smooth multi-stop alpha-eased SVG radial vignette (constant hue prevents RGB channel banding) */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="bg" cx={width / 2} cy={height / 2} r={radius} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#8b5cf6" stopOpacity={0} />
            <Stop offset="0.22" stopColor="#8b5cf6" stopOpacity={0} />
            <Stop offset="0.38" stopColor="#8b5cf6" stopOpacity={0.012} />
            <Stop offset="0.52" stopColor="#8b5cf6" stopOpacity={0.032} />
            <Stop offset="0.66" stopColor="#8b5cf6" stopOpacity={0.062} />
            <Stop offset="0.80" stopColor="#8b5cf6" stopOpacity={0.1} />
            <Stop offset="0.92" stopColor="#8b5cf6" stopOpacity={0.14} />
            <Stop offset="1" stopColor="#8b5cf6" stopOpacity={0.17} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill="url(#bg)" />
      </Svg>

      <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
        <Image source={require('../../assets/images/cikka-logo.png')} style={styles.logo} resizeMode="contain" />
      </Animated.View>

      <Animated.View style={[styles.wordmark, { opacity: textOpacity, transform: [{ translateY: textTranslateY }] }]}>
        <Svg width={150} height={36}>
          <Defs>
            <LinearGradient id="word" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#e9d5ff" />
              <Stop offset="0.5" stopColor="#a855f7" />
              <Stop offset="1" stopColor="#6b21a8" />
            </LinearGradient>
          </Defs>
          <SvgText
            x={79}
            y={27}
            textAnchor="middle"
            fontFamily="Poppins-Medium"
            fontSize={24}
            fontWeight="500"
            letterSpacing={8}
            fill="url(#word)"
          >
            CIKKA
          </SvgText>
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  logo: {
    width: 110,
    height: 110,
    borderRadius: 22,
  },
  wordmark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
