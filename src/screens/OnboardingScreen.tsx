import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Animated,
  Dimensions, Image, PanResponder
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    title: 'Intelligent\nDashboard',
    desc: 'Manage all your credit cards in one centralized, beautiful space.',
    image: { uri: 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=500&q=80' },
    glow: 'rgba(124,58,237,0.15)',
  },
  {
    title: 'Cikka\nMall',
    desc: 'Shop your favorite premium brands directly using your earned CI points.',
    image: { uri: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=500&q=80' },
    glow: 'rgba(236,72,153,0.15)',
  },
  {
    title: 'Rewarding\nPayments',
    desc: 'Earn CI Points instantly every time you pay your credit card bills.',
    image: { uri: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=500&q=80' },
    glow: 'rgba(236,72,153,0.15)',
  },
  {
    title: 'Reward\nStore',
    desc: 'Redeem your points for exclusive gift cards and premium products.',
    image: { uri: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=500&q=80' },
    glow: 'rgba(52,211,153,0.15)',
  },
];

export interface OnboardingScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function OnboardingScreen({ onNavigate }: OnboardingScreenProps) {
  const [current, setCurrent] = useState(0);
  const slideOpacities = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;
  const slideTranslates = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 0 : 50))).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const goTo = (index: number) => {
    const prev = current;
    // Fade out current
    Animated.parallel([
      Animated.timing(slideOpacities[prev], { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(slideTranslates[prev], { toValue: -50, duration: 300, useNativeDriver: true }),
    ]).start(() => {
      // Reset next slide position and fade in
      slideTranslates[index].setValue(50);
      Animated.parallel([
        Animated.timing(slideOpacities[index], { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(slideTranslates[index], { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();
      setCurrent(index);
    });
  };

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCurrent(prev => {
        const next = (prev + 1) % SLIDES.length;
        goTo(next);
        return prev; // setCurrent is handled inside goTo
      });
    }, 3000);
    return () => clearInterval(intervalRef.current);
  }, [current]);

  return (
    <View style={styles.container}>
      {/* Black radial gradient background */}
      <LinearGradient
        colors={['#000000', 'rgba(139,92,246,0.08)', '#000000']}
        style={StyleSheet.absoluteFill}
      />

      {/* Slide area */}
      <View style={styles.slidesArea}>
        <View style={styles.slidesContainer}>
          {SLIDES.map((slide, i) => (
            <Animated.View
              key={i}
              style={[
                styles.slide,
                { opacity: slideOpacities[i], transform: [{ translateX: slideTranslates[i] }] }
              ]}
              pointerEvents={i === current ? 'auto' : 'none'}
            >
              {/* Image box — 140×140 rounded */}
              <View style={[styles.imgBox, { shadowColor: slide.glow }]}>
                <Image source={slide.image} style={styles.slideImg} resizeMode="cover" />
              </View>
              <Text style={styles.slideTitle}>{slide.title}</Text>
              <Text style={styles.slideDesc}>{slide.desc}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Pagination dots */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === current ? styles.dotActive : styles.dotInactive]}
            />
          ))}
        </View>
      </View>

      {/* Bottom actions */}
      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.getStartedBtn}
          activeOpacity={0.85}
          onPress={() => {
            clearInterval(intervalRef.current);
            onNavigate?.('auth-mobile');
          }}
        >
          <Text style={styles.getStartedText}>Get Started</Text>
          <Text style={styles.arrowIcon}>›</Text>
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account? </Text>
          <TouchableOpacity
            onPress={() => {
              clearInterval(intervalRef.current);
              onNavigate?.('auth-mobile', { isLogin: true });
            }}
          >
            <Text style={styles.loginLink}>Log in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  slidesArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  slidesContainer: {
    width: '100%',
    height: 350,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    position: 'absolute',
    alignItems: 'center',
    width: '100%',
  },
  imgBox: {
    width: 140,
    height: 140,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
    marginBottom: 32,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 6,
  },
  slideImg: { width: '100%', height: '100%' },
  slideTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: 12,
  },
  slideDesc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 21,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
  },
  dot: { height: 6, borderRadius: 3 },
  dotActive: { width: 24, backgroundColor: '#7C3AED' },
  dotInactive: { width: 6, backgroundColor: '#333' },
  bottomActions: {
    paddingHorizontal: 24,
    paddingBottom: 48,
  },
  getStartedBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  getStartedText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  arrowIcon: { fontSize: 22, color: '#fff', lineHeight: 22 },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginText: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  loginLink: { fontSize: 13, color: '#A78BFA', fontWeight: '600' },
});
