import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Animated,
  Dimensions, Image, Platform, FlatList, NativeSyntheticEvent, NativeScrollEvent
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Streamline Your\nCredit Life',
    desc: 'Monitor your balances, stay on budget,\nand improve your financial health.',
    image: require('../../assets/images/onboarding-first-img.png'),
    glowColors: ['#7C3AED', '#A855F7', 'transparent'],
  },
  {
    id: '2',
    title: 'Maximize Your\nRewards',
    desc: 'Earn instant CI Points every time you pay\nyour credit card bills on time.',
    image: require('../../assets/images/onboarding-first-img.png'),
    glowColors: ['#EC4899', '#8B5CF6', 'transparent'],
  },
  {
    id: '3',
    title: 'Bank-Grade Card\nSecurity',
    desc: 'Lock, manage, and protect all your cards\nwith real-time encrypted intelligence.',
    image: require('../../assets/images/onboarding-first-img.png'),
    glowColors: ['#3B82F6', '#9333EA', 'transparent'],
  },
];

export interface OnboardingScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function OnboardingScreen({ onNavigate }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false }
  );

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      onNavigate?.('auth-mobile');
    }
  };

  return (
    <View style={styles.container}>
      {/* Dynamic Purple Ambient Glow at Top */}
      <View style={[styles.topGlowWrapper, { top: -SCREEN_WIDTH * 0.25 }]}>
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.45)', 'rgba(168, 85, 247, 0.20)', 'transparent']}
          style={styles.topGlow}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>

      {/* Main Sliding View */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <View style={[styles.slideContainer, { width: SCREEN_WIDTH }]}>
            {/* 3D Card Asset Container */}
            <View style={styles.imageWrapper}>
              <Image
                source={item.image}
                style={styles.cardImage}
                resizeMode="contain"
              />
            </View>

            {/* Content Text */}
            <View style={styles.textWrapper}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.desc}</Text>
            </View>
          </View>
        )}
      />

      {/* Page Indicator Dots */}
      <View style={styles.paginationRow}>
        {SLIDES.map((_, i) => {
          const opacity = scrollX.interpolate({
            inputRange: [(i - 1) * SCREEN_WIDTH, i * SCREEN_WIDTH, (i + 1) * SCREEN_WIDTH],
            outputRange: [0.3, 1, 0.3],
            extrapolate: 'clamp',
          });
          const width = scrollX.interpolate({
            inputRange: [(i - 1) * SCREEN_WIDTH, i * SCREEN_WIDTH, (i + 1) * SCREEN_WIDTH],
            outputRange: [8, 24, 8],
            extrapolate: 'clamp',
          });
          return (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  opacity,
                  width,
                  backgroundColor: i === activeIndex ? '#A855F7' : 'rgba(255, 255, 255, 0.3)',
                },
              ]}
            />
          );
        })}
      </View>

      {/* Bottom CTA Action Area */}
      <View style={[styles.bottomContainer, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
        <TouchableOpacity
          style={styles.getStartedButton}
          activeOpacity={0.85}
          onPress={handleNext}
        >
          <Text style={styles.buttonText}>
            {activeIndex === SLIDES.length - 1 ? 'Get started' : 'Continue'}
          </Text>
          <CikkaIcon name="ArrowRight" color="#FFFFFF" size={20} />
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={styles.loginText}>Already have an account? </Text>
          <TouchableOpacity
            onPress={() => onNavigate?.('auth-mobile', { isLogin: true })}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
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
    backgroundColor: '#000000',
  },
  topGlowWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 0,
  },
  topGlow: {
    width: SCREEN_WIDTH * 1.4,
    height: SCREEN_WIDTH * 1.2,
    borderRadius: SCREEN_WIDTH * 0.7,
  },
  slideContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
    paddingTop: Platform.OS === 'ios' ? 10 : 0,
  },
  imageWrapper: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.58,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  cardImage: {
    width: '105%',
    height: '105%',
    transform: [{ scale: 1.15 }],
  },
  textWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 36,
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    fontWeight: '400',
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 16,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  bottomContainer: {
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 16,
  },
  getStartedButton: {
    width: '100%',
    height: 56,
    backgroundColor: '#8B5CF6',
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  loginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginText: {
    fontSize: 14,
    color: '#6B7280',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#A855F7',
  },
});
