import { HomeExploreBento } from '@/components/home/HomeExploreBento';
import { HomeHeroHeader } from '@/components/home/HomeHeroHeader';
import { useScaledWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { HomeNotifCarousel, type HomeNotifSlide } from '@/components/home/HomeNotifCarousel';
import { useHomeOffers } from '@/hooks/useHomeOffers';
import { HomeQuickCategories } from '@/components/home/HomeQuickCategories';
import { HomeReferCard } from '@/components/home/HomeReferCard';
import { FloatingBottomNav } from '@/components/home/FloatingBottomNav';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useNavScrollHandlers } from '@/context/NavVisibilityContext';
import { useNotifications } from '@/context/NotificationContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import '@/utils/applyGlobalFont';
import { setAndroidNavBarLight } from '@/utils/navigationBar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, Platform, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import Reanimated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

export interface HomeScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  showBottomNav?: boolean;
  isActive?: boolean;
  isAddCardOpen?: boolean;
  onToggleAddCard?: (isOpen: boolean) => void;
  fromWelcome?: boolean;
}

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 4 && h < 12) return 'Good Morning';
  if (h >= 12 && h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const WELCOME_START_FONT_SIZE = 28;

const WelcomeFilmOverlay: React.FC<{
  firstName: string;
  targetX: number;
  targetY: number;
  targetFontSize: number;
  onFinish: () => void;
}> = ({ firstName, targetX, targetY, targetFontSize, onFinish }) => {
  const { width: screenW, height: screenH } = useScaledWindowDimensions();
  const [centerInnerPos, setCenterInnerPos] = useState<{ x: number; y: number } | null>(null);
  const [nameRowPos, setNameRowPos] = useState<{ x: number; y: number } | null>(null);
  const [nameGhostPos, setNameGhostPos] = useState<{ x: number; y: number } | null>(null);

  const nameBox =
    centerInnerPos && nameRowPos && nameGhostPos
      ? {
          x: centerInnerPos.x + nameRowPos.x + nameGhostPos.x,
          y: centerInnerPos.y + nameRowPos.y + nameGhostPos.y,
        }
      : null;

  const clusterOpacity = useSharedValue(0);
  const clusterY = useSharedValue(16);
  const sublineOpacity = useSharedValue(1);
  const sublineY = useSharedValue(0);
  const glideProgress = useSharedValue(0);
  const floatingNameOpacity = useSharedValue(1);
  const backdropOpacity = useSharedValue(1);

  const handleCenterInnerLayout = (e: LayoutChangeEvent) => {
    const { x, y } = e.nativeEvent.layout;
    setCenterInnerPos((prev) => (prev && prev.x === x && prev.y === y ? prev : { x, y }));
  };

  const handleNameRowLayout = (e: LayoutChangeEvent) => {
    const { x, y } = e.nativeEvent.layout;
    setNameRowPos((prev) => (prev && prev.x === x && prev.y === y ? prev : { x, y }));
  };

  const handleNameLayout = (e: LayoutChangeEvent) => {
    const { x, y } = e.nativeEvent.layout;
    setNameGhostPos((prev) => (prev && prev.x === x && prev.y === y ? prev : { x, y }));
  };

  useEffect(() => {
    clusterOpacity.value = withTiming(1, { duration: 600, easing: Easing.bezier(0.16, 1, 0.3, 1) });
    clusterY.value = withTiming(0, { duration: 600, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  }, [clusterOpacity, clusterY]);

  useEffect(() => {
    if (!nameBox) return;

    const holdTimer = setTimeout(() => {
      if (Platform.OS !== 'web') {
        try {
          Vibration.vibrate(18);
        } catch {}
      }
      sublineOpacity.value = withTiming(0, { duration: 360, easing: Easing.bezier(0.16, 1, 0.3, 1) });
      sublineY.value = withTiming(8, { duration: 380, easing: Easing.bezier(0.16, 1, 0.3, 1) });

      glideProgress.value = withTiming(1, {
        duration: 850,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      });

      backdropOpacity.value = withDelay(
        620,
        withTiming(
          0,
          { duration: 420, easing: Easing.out(Easing.cubic) },
          (finished) => {
            if (finished) {
              runOnJS(onFinish)();
            }
          }
        )
      );

      floatingNameOpacity.value = withDelay(
        640,
        withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) })
      );
    }, 2000);

    return () => clearTimeout(holdTimer);
  }, [nameBox, sublineOpacity, sublineY, glideProgress, floatingNameOpacity, backdropOpacity, onFinish]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const clusterStyle = useAnimatedStyle(() => ({
    opacity: clusterOpacity.value,
    transform: [{ translateY: clusterY.value }],
  }));

  const sublineStyle = useAnimatedStyle(() => ({
    opacity: sublineOpacity.value,
    transform: [{ translateY: sublineY.value }],
  }));

  const startX = nameBox ? nameBox.x : Math.max(20, (screenW - firstName.length * 16) / 2);
  const startY = nameBox ? nameBox.y : screenH * 0.44;
  const deltaX = targetX - startX;
  const deltaY = targetY - startY;
  const targetScale = targetFontSize / WELCOME_START_FONT_SIZE;

  const nameGlideStyle = useAnimatedStyle(() => {
    const p = glideProgress.value;
    const s = 1 + (targetScale - 1) * p;
    const yOffset = p === 0 ? clusterY.value : 0;
    return {
      opacity: nameBox ? clusterOpacity.value * floatingNameOpacity.value : 0,
      transform: [
        { translateX: deltaX * p },
        { translateY: deltaY * p + yOffset },
        { scale: s },
      ],
    };
  });

  return (
    <View style={welcomeStyles.root} pointerEvents="auto">
      <Reanimated.View style={[welcomeStyles.backdrop, backdropStyle]} />

      <Reanimated.View style={[welcomeStyles.centerWrap, clusterStyle]}>
        <View style={welcomeStyles.centerInner} onLayout={handleCenterInnerLayout}>
          <View style={welcomeStyles.nameMeasureRow} onLayout={handleNameRowLayout}>
            <Text style={welcomeStyles.nameGhost} onLayout={handleNameLayout}>
              {firstName}
            </Text>
            <Reanimated.Text style={[welcomeStyles.comma, sublineStyle]}>,</Reanimated.Text>
          </View>

          <Reanimated.Text style={[welcomeStyles.title, sublineStyle]}>
            Welcome onboard on Cikka,
          </Reanimated.Text>
          <Reanimated.Text style={[welcomeStyles.subline, sublineStyle]}>
            Most rewarding credit card platform
          </Reanimated.Text>
        </View>
      </Reanimated.View>

      <Reanimated.Text
        style={[
          welcomeStyles.floatingName,
          {
            left: startX,
            top: startY,
            transformOrigin: 'left top',
          } as any,
          nameGlideStyle,
        ]}
        numberOfLines={1}
      >
        {firstName}
      </Reanimated.Text>
    </View>
  );
};

export default function HomeScreen({
  onNavigate,
  showBottomNav = false,
  isActive = true,
  isAddCardOpen = false,
  onToggleAddCard,
  fromWelcome = false,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { cards } = useCards();
  const { unreadCount } = useNotifications();
  const { setForceHideNav } = useNavScrollHandlers();
  const { isTablet, appWidth, appHeight } = useResponsiveLayout();

  const [greeting, setGreeting] = useState(getTimeGreeting);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showWelcomeOverlay, setShowWelcomeOverlay] = useState(Boolean(fromWelcome));

  const userStorageKey = user?.id
    ? `@cikka_user_profile_pic_${user.id}`
    : user?.phone
      ? `@cikka_user_profile_pic_${user.phone.replace(/\D/g, '')}`
      : null;

  useEffect(() => {
    let alive = true;
    (async () => {
      if (user?.profilePic) {
        if (alive) setPhotoUri(user.profilePic);
        return;
      }
      if (userStorageKey) {
        try {
          const savedPic = await AsyncStorage.getItem(userStorageKey);
          if (alive) setPhotoUri(savedPic || null);
        } catch {
          if (alive) setPhotoUri(null);
        }
      } else if (alive) {
        setPhotoUri(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userStorageKey, user?.profilePic, isActive]);

  // Sync Android nav bar & refresh time greeting only while Home is active
  useEffect(() => {
    if (!isActive) return;
    setAndroidNavBarLight();
    setForceHideNav(false);
    setGreeting(getTimeGreeting());
    const timer = setInterval(() => {
      setGreeting(getTimeGreeting());
    }, 60000);
    return () => clearInterval(timer);
  }, [isActive, setForceHideNav]);

  // If the floating nav "+" triggers isAddCardOpen, route cleanly to the Add Card screen
  useEffect(() => {
    if (isAddCardOpen) {
      onToggleAddCard?.(false);
      onNavigate?.('add-card-screen');
    }
  }, [isAddCardOpen, onToggleAddCard, onNavigate]);

  const firstName = useMemo(() => {
    const cardName = (cards[0]?.cardholder || '').trim();
    const userName = (user?.name || '').trim();
    const raw =
      userName && !/^cikka\s*member$/i.test(userName)
        ? userName
        : cardName && !/^cikka\s*member$/i.test(cardName)
          ? cardName
          : '';
    if (!raw) return 'Member';
    // Strip honorific titles Setu returns (e.g. "MR RAHUL SHARMA" -> "Rahul").
    const words = raw
      .split(/\s+/)
      .filter((w) => !/^(mr|mrs|ms|miss|dr|shri|smt)\.?$/i.test(w));
    const clean = words[0] || '';
    if (!clean || (/^cikka$/i.test(clean) && /member/i.test(raw))) return 'Member';
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }, [user?.name, cards]);

  // Welcome offer until the first payment + two rotating reward-store offers (12h slots).
  const slides = useHomeOffers(isActive);

  const contentScale = isTablet
    ? Math.min(1.22, Math.max(1.08, Math.min(appWidth, appHeight) / 560))
    : Math.min(1.08, Math.max(0.86, appWidth / 390));

  // Stable navigation callbacks (prevent child re-renders)
  const goProfile = useCallback(() => onNavigate?.('profile'), [onNavigate]);
  const goNotifications = useCallback(() => onNavigate?.('notifications'), [onNavigate]);
  const goRewards = useCallback(() => onNavigate?.('rewards'), [onNavigate]);
  const goPay = useCallback(() => onNavigate?.('pay'), [onNavigate]);
  const goMall = useCallback(() => onNavigate?.('mall'), [onNavigate]);
  const goCards = useCallback(() => onNavigate?.('saved-cards'), [onNavigate]);
  const goWallet = useCallback(() => onNavigate?.('wallet'), [onNavigate]);
  const goAddCard = useCallback(() => onNavigate?.('add-card-screen'), [onNavigate]);
  const goHistory = useCallback(() => onNavigate?.('payment-history'), [onNavigate]);
  const goRefer = useCallback(() => onNavigate?.('referral-terms'), [onNavigate]);
  const handlePressSlide = useCallback(
    (slide: HomeNotifSlide) => {
      onNavigate?.(slide.screen || 'notifications', slide.data);
    },
    [onNavigate]
  );

  return (
    <View style={styles.root}>
      {/* Top gradient backdrop behind scroll bounce */}
      <LinearGradient
        colors={['#040307', '#24103c', '#ffffff']}
        locations={[0, 0.32, 0.55]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        overScrollMode="never"
      >
        {/* Top Hero + Interactive Notification Slideshow */}
        <View style={styles.heroBannerGroup}>
          <LinearGradient
            colors={['#040307', '#0b0712', '#220f38', '#3f154d']}
            locations={[0, 0.46, 0.78, 1]}
            start={{ x: 0, y: 0.1 }}
            end={{ x: 0.95, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
            <Defs>
              <RadialGradient id="heroPinkGlow" cx="98%" cy="4%" rx="45%" ry="45%">
                <Stop offset="0%" stopColor="#eb4498" stopOpacity="0.28" />
                <Stop offset="52%" stopColor="#80208a" stopOpacity="0.12" />
                <Stop offset="100%" stopColor="#80208a" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#heroPinkGlow)" />
          </Svg>
          <HomeHeroHeader
            topInset={insets.top}
            firstName={firstName}
            greeting={greeting}
            unreadCount={unreadCount}
            photoUri={photoUri}
            scale={contentScale}
            cards={cards}
            onPressProfile={goProfile}
            onPressNotifications={goNotifications}
          />
        </View>

        {slides.length > 0 ? (
          <View style={styles.carouselLift}>
            <HomeNotifCarousel
              slides={slides}
              isActive={isActive}
              onPressSlide={handlePressSlide}
            />
          </View>
        ) : null}

        {/* Curved White Main Sheet */}
        <View
          style={[
            styles.mainSheet,
            { paddingBottom: Math.max(118, insets.bottom + 98) },
          ]}
        >
          <Svg
            style={styles.sheetCornerGlow}
            width={Math.round(340 * contentScale)}
            height={Math.round(340 * contentScale)}
            viewBox="0 0 100 100"
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="sheetBottomGlow" cx="100%" cy="100%" r="100%">
                <Stop offset="0%" stopColor="#101116" stopOpacity="0.36" />
                <Stop offset="55%" stopColor="#2d2f36" stopOpacity="0.14" />
                <Stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#sheetBottomGlow)" />
          </Svg>

          <HomeExploreBento
            scale={contentScale}
            onPressRewards={goRewards}
            onPressPay={goPay}
            onPressMall={goMall}
          />

          <HomeQuickCategories
            scale={contentScale}
            onPressCards={goCards}
            onPressWallet={goWallet}
            onPressAddCard={goAddCard}
            onPressHistory={goHistory}
          />

          <HomeReferCard scale={contentScale} onPressLearnMore={goRefer} />

          {/* Editorial Brand Sign-off */}
          <View style={styles.signOff}>
            <Text style={[styles.signOffTitle, contentScale !== 1 && { fontSize: Math.round(27 * contentScale), lineHeight: Math.round(31 * contentScale) }]}>
              {'Card ecosystem\nthat loves you back'}
            </Text>
            <Text style={[styles.signOffSub, contentScale !== 1 && { fontSize: Math.round(13.5 * contentScale) }]}>
              with Cikka Club
            </Text>
          </View>
        </View>
      </ScrollView>

      {showWelcomeOverlay ? (
        <WelcomeFilmOverlay
          firstName={firstName}
          targetX={20}
          targetY={(insets.top > 0 ? insets.top + 30 : 48) + (contentScale !== 1 ? Math.round(19 * contentScale) : 19)}
          targetFontSize={contentScale !== 1 ? Math.round(19.5 * contentScale) : 19.5}
          onFinish={() => setShowWelcomeOverlay(false)}
        />
      ) : null}

      {showBottomNav ? (
        <FloatingBottomNav
          activeTab={0}
          onTabPress={(idx) => {
            const tabs = ['home', 'pay', 'mall', 'rewards'];
            onNavigate?.(tabs[idx] || 'home');
          }}
          onActionSelect={(action) => {
            const act = action.toLowerCase();
            if (act === 'cards') goCards();
            else if (act === 'due' || act === 'dues') goPay();
            else if (act === 'history' || act === 'payment-history') goHistory();
            else if (act === 'support') onNavigate?.('help-support');
            else if (act === 'help center' || act === 'help-center') onNavigate?.('help-center');
            else if (act === 'about cikka' || act === 'terms') goProfile();
            else goAddCard();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#ffffff',
  },
  heroBannerGroup: {
    backgroundColor: '#4d1958',
    paddingBottom: 74,
    zIndex: 1,
    elevation: 1,
  },
  carouselLift: {
    backgroundColor: 'transparent',
    marginTop: -74,
    marginBottom: 14,
    zIndex: 10,
    elevation: 10,
  },
  mainSheet: {
    flexGrow: 1,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -32,
    paddingTop: 24,
    paddingHorizontal: 18,
    shadowColor: '#201c5c',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 2,
    zIndex: 2,
    overflow: 'hidden',
  },
  sheetCornerGlow: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 340,
    height: 340,
  },
  signOff: {
    marginTop: 76,
    paddingTop: 24,
    paddingHorizontal: 6,
    paddingBottom: 52,
  },
  signOffTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 31,
    letterSpacing: -0.8,
    color: '#cbced6',
  },
  signOffSub: {
    fontFamily: 'Inter_600SemiBold',
    marginTop: 12,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#22232b',
    letterSpacing: -0.15,
  },
});

const welcomeStyles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#09090B',
  },
  centerWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  centerInner: {
    alignItems: 'center',
  },
  nameMeasureRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  nameGhost: {
    fontFamily: 'Inter_700Bold',
    fontSize: WELCOME_START_FONT_SIZE,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.5,
    opacity: 0,
  },
  comma: {
    fontFamily: 'Inter_700Bold',
    fontSize: WELCOME_START_FONT_SIZE,
    fontWeight: '700',
    lineHeight: 34,
    color: '#FFFFFF',
  },
  floatingName: {
    position: 'absolute',
    fontFamily: 'Inter_700Bold',
    fontSize: WELCOME_START_FONT_SIZE,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.35,
    color: '#FFFFFF',
  },
  title: {
    marginTop: 4,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 19,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.92)',
    textAlign: 'center',
  },
  subline: {
    marginTop: 8,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.52)',
    textAlign: 'center',
  },
});
