import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  StatusBar,
  Animated,
  Easing,
  Vibration,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Svg, { Rect, Circle, Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ShieldCheck, Sparkles } from 'lucide-react-native';

const { width: WIN_WIDTH } = Dimensions.get('window');

export interface CardSuccessSplashProps {
  onComplete?: () => void;
  registeredName?: string;
}

export default function CardSuccessSplash({ onComplete }: CardSuccessSplashProps) {
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const ringScaleAnim = useRef(new Animated.Value(0.85)).current;
  const contentTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    try {
      Vibration.vibrate([25, 45, 25]);
    } catch {}

    // Spring entrance
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslateY, {
        toValue: 0,
        duration: 500,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(ringScaleAnim, {
            toValue: 1.15,
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(ringScaleAnim, {
            toValue: 0.95,
            duration: 1800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ),
    ]).start();

    // Auto-advance after 2.3 seconds
    const timer = setTimeout(() => {
      onComplete?.();
    }, 2300);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={0.98}
      onPress={() => onComplete?.()}
    >
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Atmospheric ambient glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="successGlow"
              cx="50%"
              cy="45%"
              rx="80%"
              ry="60%"
              r="80%"
              fx="50%"
              fy="45%"
            >
              <Stop offset="0%" stopColor="#2E1C4D" stopOpacity={0.85} />
              <Stop offset="40%" stopColor="#171026" stopOpacity={0.5} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#successGlow)" />
        </Svg>
      </View>

      <View style={styles.centerContent}>
        {/* Animated Check Emblem */}
        <Animated.View
          style={[
            styles.emblemContainer,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          {/* Pulsing ring */}
          <Animated.View
            style={[
              styles.pulseRing,
              {
                transform: [{ scale: ringScaleAnim }],
              },
            ]}
          />

          <View style={styles.checkCircle}>
            <Check size={36} color="#000000" strokeWidth={3} />
          </View>
        </Animated.View>

        {/* Text Area */}
        <Animated.View
          style={[
            styles.textWrap,
            {
              opacity: opacityAnim,
              transform: [{ translateY: contentTranslateY }],
            },
          ]}
        >
          <Text style={styles.headline}>Card Verified &amp; Linked</Text>
          <Text style={styles.subheadline}>Your card is ready to earn CI Points.</Text>
        </Animated.View>
      </View>

      {/* Discreet footer notice */}
      <Animated.View
        style={[
          styles.footerWrap,
          {
            paddingBottom: Math.max(insets.bottom, 24),
            opacity: opacityAnim,
          },
        ]}
      >
        <View style={styles.badgePill}>
          <ShieldCheck size={13} color="#A1A1AA" strokeWidth={2} />
          <Text style={styles.badgeText}>PCI-DSS Bank Grade Security</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 32,
  },
  pulseRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  checkCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
  },
  textWrap: {
    alignItems: 'center',
  },
  headline: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 8,
  },
  subheadline: {
    fontSize: 14.5,
    color: '#A1A1AA',
    letterSpacing: -0.1,
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 21,
  },
  footerWrap: {
    alignItems: 'center',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  badgeText: {
    color: '#71717A',
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});

