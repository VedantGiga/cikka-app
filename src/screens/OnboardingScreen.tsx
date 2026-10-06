import React, { useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cikka3DCanvas, Cikka3DCanvasRef } from '@/components/auth/Cikka3DCanvas';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface OnboardingPageConfig {
  id: number;
  headline: string;
  description: string;
  cta: string;
  mode: 'cikka' | 'rupee' | 'mall' | 'reward';
}

const ONBOARDING_PAGES: OnboardingPageConfig[] = [
  {
    id: 0,
    headline: 'Intelligence for your everyday capital.',
    description:
      'A unified financial ecosystem engineered to streamline how you hold, move, and grow value.',
    cta: 'Continue',
    mode: 'cikka',
  },
  {
    id: 1,
    headline: 'Curated lifestyle. Native privileges.',
    description:
      'Discover exclusive brand collaborations and dynamic rewards woven seamlessly into each transaction.',
    cta: 'Continue',
    mode: 'rupee',
  },
  {
    id: 2,
    headline: 'Cikka Mall. Luxury commerce redefined.',
    description:
      'Explore curated premier luxury brands, dynamic checkout privileges, and seamless global shopping.',
    cta: 'Continue',
    mode: 'mall',
  },
  {
    id: 3,
    headline: 'Reward Store. Realize your true value.',
    description:
      'Unlock bespoke reward tiers, milestone privileges, and instant value redemptions tailored for you.',
    cta: 'Get Started',
    mode: 'reward',
  },
];

export interface OnboardingScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
}

export default function OnboardingScreen({ onNavigate }: OnboardingScreenProps) {
  const insets = useSafeAreaInsets();
  const [currentPage, setCurrentPage] = useState(0);
  const canvasRef = useRef<Cikka3DCanvasRef>(null);

  // Text animation interpolations matching Auth.html slide-content
  const textOpacity = useRef(new Animated.Value(1)).current;
  const textTranslateY = useRef(new Animated.Value(0)).current;

  const animateTextTransition = useCallback((nextIndex: number) => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 10,
          duration: 140,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [textOpacity, textTranslateY]);

  const goToPage = useCallback((index: number, triggeredByCanvas = false) => {
    if (index < 0 || index >= ONBOARDING_PAGES.length) return;
    if (index === currentPage && !triggeredByCanvas) return;

    animateTextTransition(index);
    setCurrentPage(index);

    if (!triggeredByCanvas) {
      canvasRef.current?.goToPage(index);
    }
  }, [currentPage, animateTextTransition]);

  const handleCanvasPageChange = useCallback((index: number) => {
    goToPage(index, true);
  }, [goToPage]);

  const handleStartAuth = useCallback((isSignIn = false) => {
    Animated.parallel([
      Animated.timing(textTranslateY, {
        toValue: 24,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onNavigate?.('auth-mobile', { isSignIn });
    });
  }, [onNavigate, textTranslateY, textOpacity]);

  const handlePrimaryCta = useCallback(() => {
    if (currentPage < ONBOARDING_PAGES.length - 1) {
      goToPage(currentPage + 1, false);
    } else {
      handleStartAuth(false);
    }
  }, [currentPage, goToPage, handleStartAuth]);

  const page = ONBOARDING_PAGES[currentPage];

  return (
    <View style={styles.container}>
      {/* Background Radial Atmosphere Glow */}
      <View style={styles.centerGlow} pointerEvents="none">
        <LinearGradient
          colors={['#150f24', '#090710', '#05040a']}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Top Utility Clearance */}
      <View style={[styles.topBar, { paddingTop: insets.top + 16 }]} />

      {/* ─── EXACT 3D CIKKA SCENE (Centered Between Upper Clearance & Lower Controls) ─── */}
      <View style={styles.showcaseWrap}>
        <Cikka3DCanvas
          ref={canvasRef}
          currentPage={currentPage}
          onPageChange={handleCanvasPageChange}
          onStartAuth={handleStartAuth}
        />
      </View>

      {/* Lower Content & Controls Block */}
      <View style={[styles.lowerSection, { paddingBottom: Math.max(insets.bottom + 16, 32) }]}>
        {/* Headline & Description Block */}
        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.headline}>{page.headline}</Text>
          <Text style={styles.description}>{page.description}</Text>
        </Animated.View>

        {/* Pagination Indicators (4 Dots with smooth width & glow animation) */}
        <View style={styles.paginationRow}>
          {ONBOARDING_PAGES.map((p) => {
            const isActive = p.id === currentPage;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => goToPage(p.id, false)}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                style={[
                  styles.dot,
                  isActive ? styles.dotActive : styles.dotInactive,
                ]}
              />
            );
          })}
        </View>

        {/* Primary CTA & Secondary Sign-in */}
        <View style={styles.ctaWrap}>
          <TouchableOpacity
            style={styles.primaryCta}
            onPress={handlePrimaryCta}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryCtaText}>{page.cta}</Text>
            <CikkaIcon name="ArrowRight" size={18} color="#0b0914" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.signInRow}
            onPress={() => handleStartAuth(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.signInText}>
              Already a member?{' '}
              <Text style={styles.signInLink}>Sign in</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08070e',
    justifyContent: 'space-between',
  },
  centerGlow: {
    ...StyleSheet.absoluteFillObject,
  },
  topBar: {
    paddingHorizontal: 24,
    height: 48,
    pointerEvents: 'none',
  },
  showcaseWrap: {
    flex: 1,
    minHeight: 280,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lowerSection: {
    paddingHorizontal: 28,
    alignItems: 'center',
    width: '100%',
    zIndex: 30,
  },
  textBlock: {
    minHeight: 110,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 325,
    width: '100%',
  },
  headline: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 25,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.5,
    lineHeight: 32,
    marginBottom: 10,
  },
  description: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    fontWeight: '400',
    color: '#9d97ab',
    textAlign: 'center',
    lineHeight: 21,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 20,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    backgroundColor: '#FFFFFF',
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  dotInactive: {
    width: 6,
    backgroundColor: '#272335',
  },
  ctaWrap: {
    width: '100%',
    maxWidth: 335,
    gap: 12,
  },
  primaryCta: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  primaryCtaText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    fontWeight: '700',
    color: '#0b0914',
  },
  signInRow: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    color: '#8b8698',
  },
  signInLink: {
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
