import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Animated,
  Dimensions, Image, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    type: 'card',
    title: 'Intelligent\nCard Management',
    desc: 'Track all your credit cards, due dates & credit utilization in one unified dark space.',
    badge: 'ALL CARDS IN ONE PLACE',
    badgeColor: '#A78BFA',
    glowColors: ['rgba(124, 58, 237, 0.35)', 'rgba(67, 24, 137, 0.1)'],
    bgGradient: ['#3B0764', '#1E1B4B', '#09070C'] as const,
    imageUri: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=600&q=80',
  },
  {
    type: 'payment',
    title: 'Rewarding\nBill Payments',
    desc: 'Pay your credit card bills with zero fee & earn CI points automatically every single time.',
    badge: 'INSTANT CASHBACK & POINTS',
    badgeColor: '#34D399',
    glowColors: ['rgba(16, 185, 129, 0.35)', 'rgba(6, 78, 59, 0.1)'],
    bgGradient: ['#064E3B', '#022C22', '#09070C'] as const,
    imageUri: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=600&q=80',
  },
  {
    type: 'mall',
    title: 'Exclusive\nCikka Mall',
    desc: 'Shop your favorite premium brands & unlock curated deals using your earned CI points.',
    badge: 'LUXURY BRAND OFFERS',
    badgeColor: '#F472B6',
    glowColors: ['rgba(236, 72, 153, 0.35)', 'rgba(131, 24, 67, 0.1)'],
    bgGradient: ['#831843', '#500724', '#09070C'] as const,
    imageUri: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80',
  },
  {
    type: 'rewards',
    title: 'Premium\nReward Store',
    desc: 'Redeem your CI points directly into cash rewards, brand gift cards & travel vouchers.',
    badge: 'REDEEM ANYTIME',
    badgeColor: '#FBBF24',
    glowColors: ['rgba(245, 158, 11, 0.35)', 'rgba(120, 53, 15, 0.1)'],
    bgGradient: ['#78350F', '#451A03', '#09070C'] as const,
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
  const slideTranslates = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 0 : 40))).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const goTo = (index: number) => {
    const prev = current;
    if (prev === index) return;
    Animated.parallel([
      Animated.timing(slideOpacities[prev], { toValue: 0, duration: 250, useNativeDriver: true }),
      Animated.timing(slideTranslates[prev], { toValue: -40, duration: 250, useNativeDriver: true }),
    ]).start(() => {
      slideTranslates[index].setValue(40);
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
    }, 3600);
    return () => clearInterval(intervalRef.current);
  }, [current]);

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={['#050507', '#0A0814', '#050507']}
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
              {/* Feature Hero Card Container */}
              <View style={styles.heroCardWindow}>
                <LinearGradient
                  colors={slide.bgGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.heroCardGradient}
                />
                
                {/* Background Artwork */}
                <Image
                  source={{ uri: slide.imageUri }}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
                <LinearGradient
                  colors={['rgba(9, 7, 12, 0.2)', 'rgba(9, 7, 12, 0.85)']}
                  style={StyleSheet.absoluteFill}
                />

                {/* Overlaid Custom Card Graphic */}
                {slide.type === 'card' && (
                  <View style={styles.mockCreditCard}>
                    <LinearGradient
                      colors={['#5121A1', '#3D1C85']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.cardTopRow}>
                      <Text style={styles.cardBrandText}>CIKKA PLATINUM</Text>
                      <CikkaIcon name="Wifi" color="rgba(255,255,255,0.8)" size={18} />
                    </View>
                    <View style={styles.cardChip} />
                    <Text style={styles.cardNumber}>••••  ••••  ••••  4291</Text>
                    <View style={styles.cardBottomRow}>
                      <View>
                        <Text style={styles.cardLabel}>CARD HOLDER</Text>
                        <Text style={styles.cardValue}>SUJAL PATEL</Text>
                      </View>
                      <View>
                        <Text style={styles.cardLabel}>EXPIRES</Text>
                        <Text style={styles.cardValue}>09/28</Text>
                      </View>
                    </View>
                  </View>
                )}

                {slide.type === 'payment' && (
                  <View style={styles.mockPaymentPill}>
                    <View style={styles.paymentCheckCircle}>
                      <CikkaIcon name="Check" color="#FFFFFF" size={20} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.paymentPillTitle}>Bill Payment Successful</Text>
                      <Text style={styles.paymentPillSub}>+₹12,450 Cashback Earned</Text>
                    </View>
                  </View>
                )}

                {slide.type === 'mall' && (
                  <View style={styles.mockMallBadge}>
                    <CikkaIcon name="ShoppingBag" color="#F472B6" size={24} />
                    <View>
                      <Text style={styles.mallBadgeTitle}>30% OFF EXCLUSIVE</Text>
                      <Text style={styles.mallBadgeSub}>Apple • Nike • Samsung</Text>
                    </View>
                  </View>
                )}

                {slide.type === 'rewards' && (
                  <View style={styles.mockRewardPill}>
                    <CikkaIcon name="Sparkles" color="#FBBF24" size={22} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rewardPillTitle}>8,204 CI Points</Text>
                      <Text style={styles.rewardPillSub}>Ready for Instant Voucher Claim</Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Text Info */}
              <View style={styles.textContainer}>
                <View style={[styles.badgePill, { backgroundColor: `${slide.badgeColor}18`, borderColor: `${slide.badgeColor}40` }]}>
                  <Text style={[styles.badgeText, { color: slide.badgeColor }]}>{slide.badge}</Text>
                </View>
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
    height: 480,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    position: 'absolute',
    alignItems: 'center',
    width: '100%',
  },
  heroCardWindow: {
    width: '100%',
    height: 240,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
  heroCardGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.45,
  },
  mockCreditCard: {
    width: '84%',
    height: 140,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBrandText: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 1.5,
  },
  cardChip: {
    width: 28,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  cardNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 3,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardLabel: {
    fontSize: 7.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5,
  },
  cardValue: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mockPaymentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.5)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    width: '86%',
  },
  paymentCheckCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentPillTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  paymentPillSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#34D399',
    marginTop: 2,
  },
  mockMallBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(244, 114, 182, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(244, 114, 182, 0.45)',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 20,
    width: '86%',
  },
  mallBadgeTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  mallBadgeSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  mockRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    width: '86%',
  },
  rewardPillTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FBBF24',
  },
  rewardPillSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  slideDesc: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.65)',
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 28,
    backgroundColor: '#7C3AED',
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  bottomActions: {
    paddingHorizontal: 26,
    paddingBottom: Platform.OS === 'ios' ? 44 : 32,
  },
  getStartedBtn: {
    width: '100%',
    height: 60,
    borderRadius: 18,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
  getStartedText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  loginText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  loginLink: {
    fontSize: 14,
    color: '#A78BFA',
    fontWeight: '700',
  },
});
