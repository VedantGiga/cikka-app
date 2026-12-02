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
  Vibration,
  useWindowDimensions,
} from 'react-native';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cikka3DCanvas, Cikka3DCanvasRef } from '@/components/auth/Cikka3DCanvas';
import { OnboardingCardsHero } from '@/components/auth/OnboardingCardsHero';
import { OnboardingEcosystemHero } from '@/components/auth/OnboardingEcosystemHero';
import { OnboardingMallHero } from '@/components/auth/OnboardingMallHero';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface OnboardingPageConfig {
  id: number;
  headline: string;
  headlineAccent?: string;
  description: string;
  cta: string;
  mode: 'cikka' | 'rupee' | 'mall' | 'reward';
}

const ONBOARDING_PAGES: OnboardingPageConfig[] = [
  {
    id: 0,
    headline: 'CONNECT YOUR',
    headlineAccent: 'FINANCES',
    description:
      'Link HDFC & Axis cards, earn CI Points, and unlock Spotify & brand coupons.',
    cta: 'Continue',
    mode: 'cikka',
  },
  {
    id: 1,
    headline: 'Mobile banking\nthe world loves.',
    description:
      'Seamless money management, effortless transactions and personalized financial insights.',
    cta: 'Continue',
    mode: 'rupee',
  },
  {
    id: 2,
    headline: 'Welcome to\nGoMart',
    description:
      'Your go-to destination for smart, fast, and hassle-\nfree shopping.',
    cta: 'Next',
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
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Detect tablets/iPads by shortest viewport edge so all phones (portrait & landscape) remain untouched
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const isCompactTabletHeight = isTablet && windowHeight < 850;
  const sceneScale = isTablet ? (isCompactTabletHeight ? 0.85 : 0.74) : 1;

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
          // Swiping right-to-left: advance to next slide, or open Welcome to Cikka after last slide
          if (cur === ONBOARDING_PAGES.length - 1) {
            handleStartAuth();
          } else {
            goToPage(cur + 1, false, false);
          }
        } else if (gesture.dx > 34 || gesture.vx > 0.35) {
          // Swiping left-to-right: go backward, clamped at slide 0 (no wrap to last slide)
          if (cur > 0) {
            goToPage(cur - 1, false, true);
          }
        }
      },
    })
  ).current;

  const handleStartAuth = useCallback(() => {
    try {
      Vibration.vibrate(10);
    } catch (_) {}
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
    <View style={[styles.container, currentPage === 2 && { backgroundColor: '#131313' }]}>
      {/* Background Radial Atmosphere Glow */}
      {currentPage !== 2 && (
        <View style={styles.centerGlow} pointerEvents="none">
          <LinearGradient
            colors={['#150f24', '#090710', '#05040a']}
            style={StyleSheet.absoluteFill}
          />
        </View>
      )}

      {/* Top Utility Clearance (hidden on slides 0, 1 & 2 so hero gradients extend behind status bar) */}
      {currentPage > 2 && (
        <View style={[styles.topBar, { paddingTop: insets.top + 16 }]} />
      )}

      {/* ─── SLIDE 0: ECOSYSTEM COLLAGE | SLIDE 1: CARDS HERO | SLIDE 2: MALL HERO | SLIDE 3: 3D SCENE ─── */}
      <View
        style={[
          styles.showcaseWrap,
          currentPage <= 2 && {
            flex: 0,
            flexGrow: 0,
            flexShrink: 0,
            height: Math.round(
              windowHeight * (currentPage === 2 ? 0.65 : currentPage === 1 ? 0.57 : 0.56)
            ),
            minHeight: Math.round(
              windowHeight * (currentPage === 2 ? 0.65 : currentPage === 1 ? 0.57 : 0.56)
            ),
          },
        ]}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            currentPage <= 2 && { opacity: 0 },
          ]}
          pointerEvents={currentPage <= 2 ? 'none' : 'auto'}
        >
          <Cikka3DCanvas
            ref={canvasRef}
            currentPage={currentPage}
            sceneScale={sceneScale}
            onPageChange={handleCanvasPageChange}
            onStartAuth={handleStartAuth}
          />
        </View>
        {currentPage === 0 && <OnboardingEcosystemHero />}
        {currentPage === 1 && <OnboardingCardsHero />}
        {currentPage === 2 && <OnboardingMallHero />}
      </View>

      {/* Lower Content & Controls Block (also responds to horizontal swipe) */}
      <View
        {...swipePanResponder.panHandlers}
        style={[
          styles.lowerSection,
          currentPage === 0 && {
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: '#0D0C12',
            paddingTop: 22,
            overflow: 'hidden',
          },
          currentPage === 1 && {
            flex: 1,
            justifyContent: 'space-between',
            backgroundColor: '#131313',
            paddingTop: 8,
            overflow: 'hidden',
          },
          currentPage === 2 && {
            flex: 1,
            justifyContent: 'space-between',
            backgroundColor: '#131313',
            paddingTop: 12,
            paddingHorizontal: Math.round(windowWidth * 0.04),
            overflow: 'hidden',
          },
          isTablet && styles.lowerSectionTablet,
          {
            paddingBottom: isTablet
              ? Math.max(insets.bottom + 28, isCompactTabletHeight ? 28 : 48)
              : Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 30),
          },
        ]}
      >
        {currentPage === 0 && (
          <LinearGradient
            colors={['#0D0C12', '#100E26', '#18163B']}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        )}
        {/* Headline & Description Block */}
        <Animated.View
          style={[
            styles.textBlock,
            currentPage === 1 && styles.textBlockPage2,
            currentPage === 2 && styles.textBlockPage3,
            isTablet && (isCompactTabletHeight ? styles.textBlockTabletCompact : styles.textBlockTablet),
            {
              opacity: textOpacity,
              transform: [
                { translateX: textTranslateX },
                { translateY: textTranslateY },
              ],
            },
          ]}
        >
          <Text
            style={[
              styles.headline,
              copyPage.headlineAccent && styles.headlineDisplay,
              copyPage.id === 1 && styles.headlinePage2,
              copyPage.id === 2 && styles.headlinePage3,
              isTablet && (isCompactTabletHeight ? styles.headlineTabletCompact : styles.headlineTablet),
              copyPage.headlineAccent &&
                Platform.OS === 'web' &&
                ({
                  backgroundImage: 'linear-gradient(180deg, #FFFFFF 35%, #CBD0DC 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                } as any),
            ]}
          >
            {copyPage.headline}
          </Text>
          {Boolean(copyPage.headlineAccent) && (
            <Text
              style={[
                styles.headlineAccent,
                isTablet && (isCompactTabletHeight ? styles.headlineTabletCompact : styles.headlineTablet),
                Platform.OS === 'web'
                  ? ({
                      backgroundImage:
                        'linear-gradient(90deg, #A855F7 0%, #EC4899 30%, #FACC15 62%, #38BDF8 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    } as any)
                  : null,
              ]}
            >
              {copyPage.headlineAccent}
            </Text>
          )}
          <Text
            style={[
              styles.description,
              copyPage.id === 1 && styles.descriptionPage2,
              copyPage.id === 2 && styles.descriptionPage3,
              isTablet && (isCompactTabletHeight ? styles.descriptionTabletCompact : styles.descriptionTablet),
            ]}
          >
            {copyPage.description}
          </Text>
        </Animated.View>

        {/* Pagination Indicators (hidden on GoMart screen per reference) */}
        {currentPage !== 2 && (
          <View
            style={[
              styles.paginationRow,
              currentPage === 0 && styles.paginationCapsule,
              isTablet && (isCompactTabletHeight ? styles.paginationRowTabletCompact : styles.paginationRowTablet),
            ]}
          >
            {ONBOARDING_PAGES.map((p, idx) => {
              const anim = dotAnims[idx];
              const dotWidth = anim.interpolate({
                inputRange: [0, 1],
                outputRange: isTablet ? [8, 34] : [6, 26],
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
                      isTablet && styles.dotTablet,
                      {
                        width: dotWidth,
                        backgroundColor,
                      },
                    ]}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Primary CTA & Secondary Sign-in */}
        <View style={[styles.ctaWrap, isTablet && styles.ctaWrapTablet]}>
          <TouchableOpacity
            style={[
              styles.primaryCta,
              currentPage === 0 && { borderRadius: 27, overflow: 'hidden' },
              currentPage === 1 && {
                borderRadius: 28,
                backgroundColor: '#FAF8F0',
                ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
              },
              currentPage === 2 && {
                borderRadius: 28,
                backgroundColor: '#FAF8F0',
                ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
              },
              isTablet && (isCompactTabletHeight ? styles.primaryCtaTabletCompact : styles.primaryCtaTablet),
              currentPage <= 2 && isTablet && { borderRadius: 33 },
            ]}
            onPress={handlePrimaryCta}
            activeOpacity={0.85}
          >
            {currentPage === 0 && (
              <LinearGradient
                colors={['#FFFFFF', '#F7F8FC', '#D6D9E2', '#ECEDF2']}
                locations={[0, 0.45, 0.72, 1]}
                start={{ x: 0, y: 0.2 }}
                end={{ x: 1, y: 0.8 }}
                style={[StyleSheet.absoluteFill, { zIndex: 0 }]}
                pointerEvents="none"
              />
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 2 }}>
              <Text
                style={[
                  styles.primaryCtaText,
                  currentPage === 1 && {
                    fontFamily: 'Inter_500Medium',
                    fontWeight: '500',
                    fontSize: 15,
                    color: '#141414',
                  },
                  currentPage === 2 && {
                    fontFamily: 'Inter_500Medium',
                    fontWeight: '500',
                    fontSize: 15,
                    color: '#141414',
                  },
                  isTablet && (isCompactTabletHeight ? styles.primaryCtaTextTabletCompact : styles.primaryCtaTextTablet),
                ]}
              >
                {activePageConfig.cta}
              </Text>
              {currentPage !== 1 && currentPage !== 2 && (
                <CikkaIcon
                  name="ArrowRight"
                  size={isTablet ? (isCompactTabletHeight ? 20 : 22) : 18}
                  color="#0b0914"
                />
              )}
            </View>
          </TouchableOpacity>

          {currentPage !== 2 && (
            <TouchableOpacity
              style={[styles.signInRow, isTablet && styles.signInRowTablet]}
              onPress={() => handleStartAuth()}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.signInText,
                  isTablet && (isCompactTabletHeight ? styles.signInTextTabletCompact : styles.signInTextTablet),
                ]}
              >
                Already a member?{' '}
                <Text style={styles.signInLink}>Sign in</Text>
              </Text>
            </TouchableOpacity>
          )}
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
  headlineDisplay: {
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.6,
    marginBottom: 0,
  },
  headlineAccent: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 32,
    fontWeight: '900',
    color: '#C084FC',
    textAlign: 'center',
    letterSpacing: -0.5,
    lineHeight: 38,
    marginBottom: 10,
  },
  textBlockPage2: {
    alignItems: 'flex-start',
    maxWidth: 345,
    marginBottom: 8,
  },
  headlinePage2: {
    fontFamily: 'Inter_400Regular',
    fontSize: 33,
    fontWeight: '400',
    lineHeight: 40,
    letterSpacing: -0.6,
    textAlign: 'left',
    color: '#F2F2F2',
    marginBottom: 12,
  },
  descriptionPage2: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 19,
    textAlign: 'left',
    color: 'rgba(255, 255, 255, 0.54)',
  },
  textBlockPage3: {
    alignItems: 'center',
    maxWidth: 330,
    marginBottom: 8,
  },
  headlinePage3: {
    fontFamily: 'Inter_700Bold',
    fontSize: 33,
    fontWeight: '700',
    lineHeight: 38,
    letterSpacing: -0.7,
    textAlign: 'center',
    color: '#F5F5F5',
    marginBottom: 12,
  },
  descriptionPage3: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
    textAlign: 'center',
    color: 'rgba(255, 255, 255, 0.56)',
    maxWidth: 320,
  },
  paginationCapsule: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 20,
    marginBottom: 24,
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
  // Tablet / iPad overrides (phone styles above remain completely unchanged)
  lowerSectionTablet: {
    paddingHorizontal: 40,
  },
  textBlockTablet: {
    minHeight: 156,
    maxWidth: 560,
  },
  textBlockTabletCompact: {
    minHeight: 132,
    maxWidth: 560,
  },
  headlineTablet: {
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -0.7,
    marginBottom: 14,
  },
  headlineTabletCompact: {
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.6,
    marginBottom: 12,
  },
  descriptionTablet: {
    fontSize: 19,
    lineHeight: 28,
  },
  descriptionTabletCompact: {
    fontSize: 17,
    lineHeight: 25,
  },
  paginationRowTablet: {
    gap: 10,
    marginVertical: 26,
  },
  paginationRowTabletCompact: {
    gap: 10,
    marginVertical: 20,
  },
  dotTablet: {
    height: 8,
    borderRadius: 4,
  },
  ctaWrapTablet: {
    maxWidth: 480,
    gap: 16,
  },
  primaryCtaTablet: {
    height: 66,
    borderRadius: 22,
    gap: 10,
  },
  primaryCtaTabletCompact: {
    height: 60,
    borderRadius: 20,
    gap: 10,
  },
  primaryCtaTextTablet: {
    fontSize: 19,
  },
  primaryCtaTextTabletCompact: {
    fontSize: 17,
  },
  signInRowTablet: {
    height: 32,
  },
  signInTextTablet: {
    fontSize: 17,
  },
  signInTextTabletCompact: {
    fontSize: 15,
  },
});
