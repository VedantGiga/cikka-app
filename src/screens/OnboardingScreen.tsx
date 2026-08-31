import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Animated,
  Dimensions, Image, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const SLIDES = [
  {
    title: 'Intelligent\nDashboard',
    desc: 'Manage all your credit cards in one centralized, beautiful space.',
    glowColor: 'rgba(124, 58, 237, 0.55)',
    imageUri: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=600&q=80',
  },
  {
    title: 'Cikka\nMall',
    desc: 'Shop your favorite premium brands directly using your earned CI points.',
    glowColor: 'rgba(236, 72, 153, 0.55)',
    imageUri: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80',
  },
  {
    title: 'Rewarding\nPayments',
    desc: 'Earn CI Points instantly every time you pay your credit card bills.',
    glowColor: 'rgba(236, 72, 153, 0.55)',
    imageUri: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=600&q=80',
  },
  {
    title: 'Reward\nstore',
    desc: 'Redeem your points for exclusive gift cards and premium products.',
    glowColor: 'rgba(52, 211, 153, 0.55)',
    imageUri: 'https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=600&q=80',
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
    if (prev === index) return;
    Animated.parallel([
      Animated.timing(slideOpacities[prev], { toValue: 0, duration: 250, useNativeDriver: true }),
      Animated.timing(slideTranslates[prev], { toValue: -50, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      slideTranslates[index].setValue(50);
      Animated.parallel([
        Animated.timing(slideOpacities[index], { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(slideTranslates[index], { toValue: 0, duration: 350, useNativeDriver: true }),
      ]).start();
      setCurrent(index);
    });
  };

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => {
        const next = (prev + 1) % SLIDES.length;
        goTo(next);
        return prev;
      });
    }, 3000);
    return () => clearInterval(intervalRef.current);
  }, [current]);

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={['#1a0f30', '#050507', '#1a0f30']}
        locations={[0, 0.5, 1.0]}
        style={StyleSheet.absoluteFill}
      />

      {/* Main Slides Content */}
      <View style={styles.slidesArea}>
        <View style={styles.slidesContainer}>
          {SLIDES.map((slide, i) => (
            <Animated.View
              key={i}
              style={[
                styles.slide,
                {
                  opacity: slideOpacities[i],
                  transform: [{ translateX: slideTranslates[i] }],
                },
              ]}
              pointerEvents={i === current ? 'auto' : 'none'}
            >
              {/* Image box wrapper with dynamic shadow colors to match HTML */}
              <View style={[styles.shadowContainer, { shadowColor: slide.glowColor }]}>
                <View style={styles.imageCropContainer}>
                  <Image
                    source={{ uri: slide.imageUri }}
                    style={styles.image}
                  />
                </View>
              </View>

              {/* Text Info */}
              <View style={styles.textContainer}>
                <Text style={styles.slideTitle}>{slide.title}</Text>
                <Text style={styles.slideDesc}>{slide.desc}</Text>
              </View>
            </Animated.View>
          ))}
        </View>

        {/* Pagination Dots */}
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => goTo(i)} activeOpacity={0.7}>
              <View
                style={[
                  styles.dot,
                  i === current ? styles.dotActive : styles.dotInactive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Bottom CTA Actions */}
      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.getStartedBtn}
          activeOpacity={0.85}
          onPress={() => {
            if (intervalRef.current) clearInterval(intervalRef.current);
            onNavigate?.('auth-mobile');
          }}
        >
          <Text style={styles.getStartedText}>Get Started</Text>
          <CikkaIcon name="ArrowRight" color="#FFFFFF" size={20} />
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account? </Text>
          <TouchableOpacity
            onPress={() => {
              if (intervalRef.current) clearInterval(intervalRef.current);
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
  container: {
    flex: 1,
    backgroundColor: '#050507',
  },
  slidesArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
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
  shadowContainer: {
    width: 140,
    height: 140,
    borderRadius: 36,
    marginBottom: 32,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    // Shadow styling for iOS:
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    // Elevation for Android:
    elevation: 8,
  },
  imageCropContainer: {
    width: '100%',
    height: '100%',
    borderRadius: 35,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    lineHeight: 33.6,
    marginBottom: 12,
  },
  slideDesc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 280,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 24,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    backgroundColor: '#7c3aed',
  },
  dotInactive: {
    width: 6,
    backgroundColor: '#333333',
  },
  bottomActions: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 44 : 32,
  },
  getStartedBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: '#6366f1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  getStartedText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  loginLink: {
    fontSize: 13,
    color: '#a78bfa',
    fontWeight: '600',
  },
});
