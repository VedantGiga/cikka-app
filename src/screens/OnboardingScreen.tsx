import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
  Platform,
} from 'react-native';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cikka3DCanvas, Cikka3DCanvasRef } from '@/components/auth/Cikka3DCanvas';
import { CikkaIcon } from '@/components/CikkaComponents';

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
  const [renderedPage, setRenderedPage] = useState(0);
  const currentPageRef = useRef(0);
  const canvasRef = useRef<Cikka3DCanvasRef>(null);

  // Text + pagination animations kept cleanly synced with the 720ms 3D cross-morph
  const textOpacity = useRef(new Animated.Value(1)).current;
  const textTranslateX = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(0)).current;
  const dotAnims = useRef(
    ONBOARDING_PAGES.map((_, idx) => new Animated.Value(idx === 0 ? 1 : 0))
  ).current;
  const transitionAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const dotAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      transitionAnimRef.current?.stop();
      dotAnimRef.current?.stop();
    };
  }, []);

  const animatePaginationDots = useCallback((nextIndex: number) => {
    dotAnimRef.current?.stop();
    dotAnimRef.current = Animated.parallel(
      dotAnims.map((anim, idx) =>
        Animated.timing(anim, {
          toValue: idx === nextIndex ? 1 : 0,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        })
      )
    );
    dotAnimRef.current.start();
  }, [dotAnims]);

  const animateTextTransition = useCallback((prevIndex: number, nextIndex: number, isForward?: boolean) => {
    let isAdvancingForward: boolean;
    if (typeof isForward === 'boolean') {
      // In 3D scene convention, isForward === false corresponds to right-to-left forward advance (transitionDir = -1)
      isAdvancingForward = !isForward;
    } else if (prevIndex === ONBOARDING_PAGES.length - 1 && nextIndex === 0) {
      isAdvancingForward = true;
    } else if (prevIndex === 0 && nextIndex === ONBOARDING_PAGES.length - 1) {
      isAdvancingForward = false;
    } else {
      isAdvancingForward = nextIndex > prevIndex;
    }

    const dir = isAdvancingForward ? 1 : -1;
    transitionAnimRef.current?.stop();

    const fadeOut = Animated.parallel([
      Animated.timing(textOpacity, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateX, {
        toValue: -dir * 18,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(textTranslateY, {
        toValue: 4,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    transitionAnimRef.current = fadeOut;
    fadeOut.start(({ finished }) => {
      if (!finished) return;
      setRenderedPage(nextIndex);
      textTranslateX.setValue(dir * 20);
      textTranslateY.setValue(6);

      const fadeIn = Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateX, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);
      transitionAnimRef.current = fadeIn;
      fadeIn.start();
    });
  }, [textOpacity, textTranslateX, textTranslateY]);

  const goToPage = useCallback((index: number, triggeredByCanvas = false, isForward?: boolean) => {
    if (index < 0 || index >= ONBOARDING_PAGES.length) return;
    const prevIndex = currentPageRef.current;
    if (index === prevIndex) return;

    currentPageRef.current = index;
    setCurrentPage(index);
    animatePaginationDots(index);
    animateTextTransition(prevIndex, index, isForward);

    if (!triggeredByCanvas) {
      canvasRef.current?.goToPage(index, isForward);
    }
  }, [animatePaginationDots, animateTextTransition]);

  const handleCanvasPageChange = useCallback((index: number, isForward?: boolean) => {
    goToPage(index, true, isForward);
  }, [goToPage]);

  // Allow swiping left/right across the lower copy & controls card as well as on the 3D viewport
  const swipePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Math.abs(gesture.dx) > 18 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.4,
      onPanResponderRelease: (_evt, gesture) => {
        const cur = currentPageRef.current;
        if (gesture.dx < -34 || gesture.vx < -0.35) {
          // Swiping right-to-left: advance to next slide (0 -> 1 -> 2 -> 3 -> 0)
          // Uses isForward: false (transitionDir = -1) matching the 3 -> 0 transition
          const next = (cur + 1) % ONBOARDING_PAGES.length;
          goToPage(next, false, false);
        } else if (gesture.dx > 34 || gesture.vx > 0.35) {
          // Swiping left-to-right: go backward (0 -> 3 -> 2 -> 1 -> 0)
          // Uses isForward: true (transitionDir = +1)
          const prev = (cur - 1 + ONBOARDING_PAGES.length) % ONBOARDING_PAGES.length;
          goToPage(prev, false, true);
        }
      },
    })
  ).current;

  const handleStartAuth = useCallback(() => {
    onNavigate?.('auth-mobile');
  }, [onNavigate]);

  const handlePrimaryCta = useCallback(() => {
    if (currentPage < ONBOARDING_PAGES.length - 1) {
      goToPage(currentPage + 1, false, false);
    } else {
      handleStartAuth();
    }
  }, [currentPage, goToPage, handleStartAuth]);

  const activePageConfig = ONBOARDING_PAGES[currentPage];
  const copyPage = ONBOARDING_PAGES[renderedPage];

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

      {/* Lower Content & Controls Block (also responds to horizontal swipe) */}
      <View
        {...swipePanResponder.panHandlers}
        style={[styles.lowerSection, { paddingBottom: Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 30) }]}
      >
        {/* Headline & Description Block */}
        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: textOpacity,
              transform: [
                { translateX: textTranslateX },
                { translateY: textTranslateY },
              ],
            },
          ]}
        >
          <Text style={styles.headline}>{copyPage.headline}</Text>
          <Text style={styles.description}>{copyPage.description}</Text>
        </Animated.View>

        {/* Pagination Indicators (4 Dots with smooth animated pill width & opacity) */}
        <View style={styles.paginationRow}>
          {ONBOARDING_PAGES.map((p, idx) => {
            const anim = dotAnims[idx];
            const width = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [6, 26],
            });
            const backgroundColor = anim.interpolate({
              inputRange: [0, 1],
              outputRange: ['#272335', '#FFFFFF'],
            });
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => goToPage(p.id, false)}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              >
                <Animated.View
                  style={[
                    styles.dot,
                    {
                      width,
                      backgroundColor,
                    },
                  ]}
                />
              </TouchableOpacity>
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
            <Text style={styles.primaryCtaText}>{activePageConfig.cta}</Text>
            <CikkaIcon name="ArrowRight" size={18} color="#0b0914" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.signInRow}
            onPress={() => handleStartAuth()}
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
