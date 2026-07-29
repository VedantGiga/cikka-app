import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface OnboardingScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function OnboardingScreen({ onNavigate }: OnboardingScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(2); // Slide 3 ("Rewarding Payments")

  const slides = [
    {
      title: 'Intelligent\nDashboard',
      sub: 'Manage all your credit cards in one centralized,\nbeautiful space.',
      img: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&q=80'
    },
    {
      title: 'Cikka\nMall',
      sub: 'Shop your favorite premium brands directly\nusing your earned CI points.',
      img: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400&q=80'
    },
    {
      title: 'Rewarding\nPayments',
      sub: 'Earn CI Points instantly every time you pay your\ncredit card bills.',
      img: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&q=80'
    },
    {
      title: 'Reward\nStore',
      sub: 'Redeem your points for exclusive gift cards and\npremium products.',
      img: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400&q=80'
    }
  ];

  const slide = slides[currentSlide];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#000000', '#120A24', '#000000']} style={StyleSheet.absoluteFill} />

      <View style={styles.centerContent}>
        {/* Image Frame */}
        <View style={styles.imgCard}>
          <Image source={{ uri: slide.img }} style={styles.img} />
        </View>

        {/* Title */}
        <Text style={styles.title}>{slide.title.replace('\\n', '\n')}</Text>

        {/* Subtitle */}
        <Text style={styles.sub}>{slide.sub.replace('\\n', '\n')}</Text>

        {/* Pagination Dots */}
        <View style={styles.dotsRow}>
          {slides.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => setCurrentSlide(i)}>
              <View style={[styles.dot, i === currentSlide ? styles.activeDot : styles.inactiveDot]} />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Bottom Action Area */}
      <View style={styles.bottomArea}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onNavigate?.('auth-mobile')}
          style={styles.getStartedBtn}
        >
          <Text style={styles.btnText}>Get Started</Text>
          <CikkaIcon name="ChevronRight" color="#fff" size={18} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onNavigate?.('auth-mobile')} style={styles.loginRow}>
          <Text style={styles.loginText}>
            Already have an account? <Text style={styles.loginHighlight}>Log in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 48 },
  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 30 },
  imgCard: {
    width: 140,
    height: 140,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    marginBottom: 32,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  img: { width: '100%', height: '100%', resizeMode: 'cover' },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', textAlign: 'center', lineHeight: 34, marginBottom: 12 },
  sub: { fontSize: 14, color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 20, marginBottom: 32 },
  dotsRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  dot: { height: 6, borderRadius: 3 },
  activeDot: { width: 24, backgroundColor: '#7C3AED' },
  inactiveDot: { width: 6, backgroundColor: '#333' },
  bottomArea: { paddingBottom: 20 },
  getStartedBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  loginRow: { alignItems: 'center' },
  loginText: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  loginHighlight: { color: '#A78BFA', fontWeight: '600' },
});
