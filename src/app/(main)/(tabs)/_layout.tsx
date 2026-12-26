import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import { MallSkeleton, markMallPlaceholderShown } from '../../../components/mall/MallSkeleton';
import { prefetchMallCatalog } from '../../../hooks/useMallProducts';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import React, { useState } from 'react';
import { BackHandler, InteractionManager, Keyboard, Linking, Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { FloatingBottomNav } from '../../../components/home/FloatingBottomNav';
import ProfileScreen from '../../../screens/ProfileScreen';
import {
  consumePendingTabData,
  consumeWelcomeEntrance,
  getGlobalLastActiveTab,
  isMainTab,
  MainTabName,
  normalizeMainTab,
  registerTabsLayoutMounted,
  setGlobalLastActiveTab,
  subscribeGlobalActiveTab,
} from '../../../utils/activeTabState';
import '../../../utils/applyGlobalFont';
import { handleMainNavigate } from '../../../utils/mainNavigation';
import { setAndroidNavBarDark, setAndroidNavBarLight } from '../../../utils/navigationBar';
import HomeRouteRaw from './home';
import MallRouteRaw from './mall';
import PayRouteRaw from './pay';
import RewardsRouteRaw from './rewards';

// Memoized so a tab switch only re-renders the cheap layer wrappers first; the
// heavy screens re-render afterwards via the deferred `contentTab` below.
const HomeRoute = React.memo(HomeRouteRaw);
const PayRoute = React.memo(PayRouteRaw);
const MallRoute = React.memo(MallRouteRaw);
const RewardsRoute = React.memo(RewardsRouteRaw);
const ProfileRoute = React.memo(ProfileScreen);
export { getGlobalLastActiveTab, setGlobalLastActiveTab, subscribeGlobalActiveTab };

const TAB_INDEX_MAP: { [key: string]: number } = {
  home: 0,
  pay: 1,
  mall: 2,
  rewards: 3,
};

const INDEX_TAB_MAP: { [key: number]: MainTabName } = {
  0: 'home',
  1: 'pay',
  2: 'mall',
  3: 'rewards',
};

import { NavVisibilityProvider, useNavAnimDriver, useNavScrollHandlers, useNavVisibility } from '../../../context/NavVisibilityContext';

/**
 * Pauses a hidden tab: while hidden, layout re-renders skip it entirely, but its native views
 * stay laid out (just transparent + non-touchable via the layer style), with state and scroll kept.
 *
 * PERF: this used to be react-freeze (Suspense). Suspense hides a tree with `display: none`, so
 * every tab switch had to re-layout the ENTIRE incoming screen (thousands of views for Mall) and
 * flush every update that had queued up while frozen — all inside the tap's frame. Now revealing a
 * tab is just an opacity flip. The render that hides a tab still delivers `isActive=false` (hidden
 * only turns true once the deferred tab has moved on), so screens still stop their timers/loops.
 */
const PauseWhenHidden = React.memo<{ hidden: boolean; children: React.ReactNode }>(
  ({ children }) => <>{children}</>,
  (prev, next) => prev.hidden && next.hidden
);

/**
 * PERF: instant stand-in for Cikka Mall while its real screen hasn't been built yet (e.g. tapping Mall
 * right after launch, before background pre-warm reached it). Cheap to render, so the tab appears in the
 * same frame as the nav pill; the real screen is then built as low-priority work and swapped in.
 */
const MallPlaceholder = React.memo(({ animate }: { animate: boolean }) => {
  const insets = useSafeAreaInsets();
  React.useEffect(() => {
    if (animate) markMallPlaceholderShown();
  }, [animate]);
  return <MallSkeleton topInset={insets.top || 24} isActive={animate} />;
});

const LAYER_INDEX: Record<MainTabName, number> = { home: 0, pay: 1, mall: 2, rewards: 3, profile: 4 };

/**
 * PERF: tab layer whose visibility is driven on the UI thread (NavAnimDriver.visibleTab), so a
 * bottom-nav tap shows the page in the same frame as the pill instead of after a JS re-render.
 * Home stays visible under Profile (same as before).
 */
const StageLayer: React.FC<React.ComponentProps<typeof View> & { layerIndex: number; hidden?: boolean }> = ({ layerIndex, style, hidden = false, ...rest }) => {
  const driver = useNavAnimDriver();
  const fallback = useSharedValue(0);
  const visibleTab = driver ? driver.visibleTab : fallback;
  const animatedStyle = useAnimatedStyle(() => {
    const v = visibleTab.value < 0 ? 0 : visibleTab.value;
    const visible = v === layerIndex || (layerIndex === 0 && v === 4);
    return { opacity: visible ? 1 : 0 };
  });
  return (
    <Reanimated.View
      style={[style, animatedStyle]}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      {...rest}
    />
  );
};

const ManagedFloatingBottomNav = React.memo<{
  hidden: boolean;
  activeTab: number;
  onTabPress: (index: number) => void;
  onActionSelect: (actionName: string) => void;
}>(({ hidden, activeTab, onTabPress, onActionSelect }) => {
  const { isNavVisible } = useNavVisibility();
  // Let the UI-thread nav driver know about external hide reasons, so scroll-driven
  // show/hide never reveals the nav while on Home, Profile, or Add Card.
  const navDriver = useNavAnimDriver();
  React.useLayoutEffect(() => {
    if (navDriver) navDriver.blocked = hidden;
  }, [navDriver, hidden]);
  return (
    <FloatingBottomNav
      visible={!hidden && isNavVisible}
      activeTab={activeTab}
      onTabPress={onTabPress}
      onActionSelect={onActionSelect}
    />
  );
});

const getUrlTabFromSegments = (
  segments: string[],
  paramTab?: string
): MainTabName | null => {
  if (!Array.isArray(segments) || !segments.includes('(tabs)')) {
    return null;
  }
  const paramNormalized = normalizeMainTab(paramTab);
  if (paramNormalized) {
    return paramNormalized;
  }
  const tabsIdx = segments.indexOf('(tabs)');
  const candidate = tabsIdx >= 0 ? segments[tabsIdx + 1] : undefined;
  return normalizeMainTab(candidate) || 'home';
};

function TabsLayoutInner() {
  const segments = useSegments();
  const router = useRouter();
  const localParams = useLocalSearchParams<{ tab?: string; fromWelcome?: string; openAddCard?: string }>();
  const [isFromWelcome] = useState(() => localParams?.fromWelcome === 'true' || consumeWelcomeEntrance());
  const { resetNavScroll } = useNavScrollHandlers();

  const isTabsFocused = Array.isArray(segments) && (segments as string[]).includes('(tabs)');
  const currentUrlTab = getUrlTabFromSegments(segments, localParams?.tab);

  const [activeTab, setActiveTab] = useState<MainTabName>(() => {
    return currentUrlTab || getGlobalLastActiveTab() || 'home';
  });
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);

  // Lazy mounting: mount initial tab immediately, then warm up remaining tabs in background
  const [mountedTabs, setMountedTabs] = useState<Record<string, boolean>>(() => {
    const initialTab =
      currentUrlTab ??
      getGlobalLastActiveTab() ??
      'home';

    return {
      home: initialTab === 'home',
      pay: initialTab === 'pay',
      // PERF: the Mall LAYER exists from launch, showing only its cheap skeleton (the real 4.7k-line
      // screen is built later — see readyTabs). So a Mall tap right after launch is switched on the
      // UI thread in the same frame as the nav pill, even while JS is still busy loading Home.
      mall: true,
      rewards: initialTab === 'rewards',
      profile: initialTab === 'profile',
    };
  });

  // Cikka Mall: build immediately when the user taps Mall; otherwise warm up right after launch
  // as an interruptible background transition so switching to Mall is instant with zero skeleton wait.
  const [readyTabs, setReadyTabs] = useState<Record<string, boolean>>(() => ({ mall: activeTab === 'mall' }));
  React.useEffect(() => {
    if (activeTab === 'mall' && !readyTabs.mall) {
      setReadyTabs((prev) => (prev.mall ? prev : { ...prev, mall: true }));
    }
  }, [activeTab, readyTabs.mall]);

  // Pre-warm remaining tab layers in the background so every tab switch is instant.
  // 1) Immediately prefetch Mall catalog from AsyncStorage + network (0 UI cost).
  // 2) Prioritize Mall first right after Home's first paint (120ms), then pay, rewards, home, profile.
  React.useEffect(() => {
    prefetchMallCatalog();

    const order: MainTabName[] = ['pay', 'rewards', 'mall'];
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleHandle: any = null;
    const ric: ((cb: () => void, opts?: { timeout: number }) => any) | undefined =
      (globalThis as any).requestIdleCallback;
    const cic: ((h: any) => void) | undefined = (globalThis as any).cancelIdleCallback;

    const whenIdle = (cb: () => void) => {
      if (typeof ric === 'function') {
        idleHandle = ric(cb, { timeout: 250 });
      } else {
        cb();
      }
    };

    const mountNext = (i: number) => {
      if (cancelled || i >= order.length) return;
      InteractionManager.runAfterInteractions(() => {
        if (cancelled) return;
        whenIdle(() => {
          if (cancelled) return;
          const tab = order[i];
          React.startTransition(() => {
            if (tab === 'mall') {
              setReadyTabs((prev) => (prev.mall ? prev : { ...prev, mall: true }));
            }
            setMountedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
          });
          timer = setTimeout(() => mountNext(i + 1), 350);
        });
      });
    };
    timer = setTimeout(() => mountNext(0), 300);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (idleHandle != null && typeof cic === 'function') cic(idleHandle);
    };
  }, []);

  const [payInitialAction, setPayInitialAction] = useState<string | null>(null);
  const [rewardsInitialAction, setRewardsInitialAction] = useState<string | null>(null);
  const [mallRouteData, setMallRouteData] = useState<any>(null);
  const [rewardsRouteData, setRewardsRouteData] = useState<any>(null);
  const [profileRouteData, setProfileRouteData] = useState<any>(null);
  const [showExitHint, setShowExitHint] = useState(false);
  const lastHomeBackPressRef = React.useRef<number>(0);
  const exitHintTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitHintOpacity = useSharedValue(0);
  const insets = useSafeAreaInsets();

  // Synchronous refs to prevent stale closures and keep callbacks stable across renders
  const activeTabRef = React.useRef<MainTabName>(activeTab);
  const addCardOpenRef = React.useRef(isAddCardOpen);
  const addCardOriginTabRef = React.useRef<MainTabName>('home');
  const previousTabRef = React.useRef<MainTabName>('home');
  const isTabsFocusedRef = React.useRef(isTabsFocused);
  isTabsFocusedRef.current = isTabsFocused;
  const wasOnSubrouteRef = React.useRef(!isTabsFocused);
  const prevUrlTabRef = React.useRef<MainTabName | null>(currentUrlTab);

  React.useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  React.useEffect(() => {
    addCardOpenRef.current = isAddCardOpen;
  }, [isAddCardOpen]);

  const handleToggleAddCard = React.useCallback((isOpen: boolean, fromTab?: MainTabName | string) => {
    if (isOpen) {
      if (fromTab === 'pay') {
        addCardOriginTabRef.current = 'pay';
      } else if (activeTabRef.current !== 'home') {
        addCardOriginTabRef.current = activeTabRef.current;
      }
    }
    addCardOpenRef.current = isOpen;
    setIsAddCardOpen(isOpen);

    if (!isOpen) {
      addCardOriginTabRef.current = 'home';
    }
  }, []);

  const applyTabData = React.useCallback((tab: MainTabName, data?: any) => {
    if (!data || typeof data !== 'object') return;
    if (tab === 'home') {
      if (
        data.openAddCard === 'true' ||
        data.openAddCard === true ||
        data.addCard === true ||
        data.addCard === 'true'
      ) {
        const fromTab = data.from === 'pay' || data.fromTab === 'pay' ? 'pay' : undefined;
        if (fromTab) {
          addCardOriginTabRef.current = 'pay';
        }
        handleToggleAddCard(true, fromTab);
      }
    } else if (tab === 'pay') {
      const act = data.action || data.tab;
      if (typeof act === 'string') {
        setPayInitialAction(act.toLowerCase());
      }
    } else if (tab === 'rewards') {
      const act = data.action || data.tab;
      if (typeof act === 'string') {
        setRewardsInitialAction(act.toLowerCase());
      }
      if (Object.keys(data).length > 0) {
        setRewardsRouteData({ ...data, _ts: Date.now() });
      }
    } else if (tab === 'mall') {
      if (Object.keys(data).length > 0) {
        setMallRouteData({ ...data, _ts: Date.now() });
      }
    } else if (tab === 'profile') {
      if (Object.keys(data).length > 0) {
        setProfileRouteData({ ...data, _ts: Date.now() });
      }
    }
  }, [handleToggleAddCard]);

  React.useEffect(() => {
    if (localParams?.openAddCard === 'true') {
      handleToggleAddCard(true);
    }
  }, [localParams?.openAddCard, handleToggleAddCard]);

  React.useEffect(() => {
    registerTabsLayoutMounted(true);
    const initialTab = activeTabRef.current;
    if (getGlobalLastActiveTab() !== initialTab) {
      setGlobalLastActiveTab(initialTab);
    }
    const pending = consumePendingTabData(initialTab);
    if (pending) {
      applyTabData(initialTab, pending);
    }
    return () => {
      registerTabsLayoutMounted(false);
    };
  }, [applyTabData]);

  // Global reactive tab listener: automatically reacts when any route switches active tab
  React.useEffect(() => {
    const unsubscribe = subscribeGlobalActiveTab((targetTab, data) => {
      if (!isMainTab(targetTab)) return;
      setMountedTabs((prev) => (prev[targetTab] ? prev : { ...prev, [targetTab]: true }));
      const payload = data ?? consumePendingTabData(targetTab);
      if (payload) {
        consumePendingTabData(targetTab);
        applyTabData(targetTab, payload);
      }
      if (targetTab !== activeTabRef.current) {
        const prevTab = activeTabRef.current;
        if (prevTab !== 'profile') {
          previousTabRef.current = prevTab;
        }
        activeTabRef.current = targetTab;
        setActiveTab(targetTab);
        resetNavScroll();
      }
    });
    return unsubscribe;
  }, [resetNavScroll, applyTabData]);

  // Sync with Expo Router segments without misinterpreting sub-screens or stale return paths
  React.useEffect(() => {
    if (!isTabsFocused) {
      wasOnSubrouteRef.current = true;
      return;
    }

    const prevUrlTab = prevUrlTabRef.current;
    prevUrlTabRef.current = currentUrlTab;

    if (wasOnSubrouteRef.current) {
      wasOnSubrouteRef.current = false;

      const urlSegmentActuallyChanged =
        Boolean(currentUrlTab && prevUrlTab && currentUrlTab !== prevUrlTab);
      const targetTab: MainTabName = urlSegmentActuallyChanged
        ? (currentUrlTab as MainTabName)
        : getGlobalLastActiveTab();

      if (urlSegmentActuallyChanged && getGlobalLastActiveTab() !== targetTab) {
        setGlobalLastActiveTab(targetTab);
      }
      const pending = consumePendingTabData(targetTab);
      if (pending) {
        applyTabData(targetTab, pending);
      }
      setMountedTabs((prev) => (prev[targetTab] ? prev : { ...prev, [targetTab]: true }));
      if (targetTab !== activeTabRef.current) {
        activeTabRef.current = targetTab;
        setActiveTab(targetTab);
        resetNavScroll();
      }
      return;
    }

    if (currentUrlTab && currentUrlTab !== prevUrlTab && currentUrlTab !== activeTabRef.current) {
      if (activeTabRef.current !== 'profile') {
        previousTabRef.current = activeTabRef.current;
      }
      activeTabRef.current = currentUrlTab;
      setGlobalLastActiveTab(currentUrlTab);
      setMountedTabs((prev) => (prev[currentUrlTab] ? prev : { ...prev, [currentUrlTab]: true }));
      Keyboard.dismiss();
      setActiveTab(currentUrlTab);
      resetNavScroll();
    }
  }, [isTabsFocused, currentUrlTab, resetNavScroll, applyTabData]);

  const handleTabPress = React.useCallback((tabName: string) => {
    if (typeof (Keyboard as any).isVisible === 'function' ? (Keyboard as any).isVisible() : false) {
      Keyboard.dismiss();
    }
    const normalizedTab = normalizeMainTab(tabName);
    if (!normalizedTab) return;

    resetNavScroll();
    if (normalizedTab === 'mall') {
      setReadyTabs((prev) => (prev.mall ? prev : { ...prev, mall: true }));
    }
    setMountedTabs((prev) => (prev[normalizedTab] ? prev : { ...prev, [normalizedTab]: true }));

    if (normalizedTab !== 'rewards') {
      setRewardsInitialAction(null);
      setRewardsRouteData(null);
    }
    if (normalizedTab !== 'mall') {
      setMallRouteData(null);
    }
    if (normalizedTab !== 'pay') {
      setPayInitialAction(null);
    }
    if (normalizedTab !== 'profile') {
      setProfileRouteData(null);
    }

    if (activeTabRef.current === normalizedTab) {
      if (normalizedTab === 'home' && addCardOpenRef.current) {
        addCardOpenRef.current = false;
        setIsAddCardOpen(false);
      }
      return;
    }

    const prevTab = activeTabRef.current;
    if (prevTab !== 'profile') {
      previousTabRef.current = prevTab;
    }

    activeTabRef.current = normalizedTab;
    setGlobalLastActiveTab(normalizedTab);
    setActiveTab(normalizedTab);
  }, [resetNavScroll]);

  const handleClearPayAction = React.useCallback(() => {
    setPayInitialAction(null);
  }, []);

  const handleClearRewardsAction = React.useCallback(() => {
    setRewardsInitialAction(null);
  }, []);

  const handleClearRewardsRouteData = React.useCallback(() => {
    setRewardsRouteData(null);
  }, []);

  const handleClearMallRouteData = React.useCallback(() => {
    setMallRouteData(null);
  }, []);

  const handleProfileNavigate = React.useCallback((screen: string, data?: any) => {
    const targetTab = normalizeMainTab(screen);
    if (targetTab) {
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        applyTabData(targetTab, data);
      }
      handleTabPress(targetTab);
      return;
    }
    handleMainNavigate(router, screen, data, { extraParams: { from: 'profile' } });
  }, [applyTabData, handleTabPress, router]);

  const handleProfileBack = React.useCallback(() => {
    const prev = previousTabRef.current;
    const target = prev && prev !== 'profile' ? prev : 'home';
    handleTabPress(target);
  }, [handleTabPress]);

  const triggerExitHint = React.useCallback(() => {
    if (exitHintTimerRef.current) {
      clearTimeout(exitHintTimerRef.current);
      exitHintTimerRef.current = null;
    }
    setShowExitHint(true);
    exitHintOpacity.value = withTiming(1, { duration: 150 });
    exitHintTimerRef.current = setTimeout(() => {
      exitHintOpacity.value = withTiming(0, { duration: 180 });
      setTimeout(() => {
        setShowExitHint(false);
      }, 190);
      exitHintTimerRef.current = null;
    }, 2000);
  }, [exitHintOpacity]);

  React.useEffect(() => {
    return () => {
      if (exitHintTimerRef.current) {
        clearTimeout(exitHintTimerRef.current);
      }
    };
  }, []);

  const exitHintStyle = useAnimatedStyle(() => ({
    opacity: exitHintOpacity.value,
    transform: [{ translateY: (1 - exitHintOpacity.value) * 8 }],
  }));

  // Android hardware back handler:
  // - On any non-Home tab or overlay: return to the previous/Home screen (never exit directly).
  // - On Home: first back shows "Tap again to exit"; second back within 2s exits the app.
  React.useEffect(() => {
    if (!isTabsFocused || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isTabsFocusedRef.current) return false;
      if (addCardOpenRef.current) {
        if (activeTabRef.current === 'home') {
          addCardOpenRef.current = false;
          setIsAddCardOpen(false);
          return true;
        }
        // Let the active tab (e.g. PayRoute) handle closing its AddCardScreen
        return false;
      }
      if (activeTabRef.current === 'profile') {
        handleProfileBack();
        return true;
      }
      if (activeTabRef.current !== 'home') {
        handleTabPress('home');
        return true;
      }

      const now = Date.now();
      if (now - lastHomeBackPressRef.current < 2000) {
        lastHomeBackPressRef.current = 0;
        if (exitHintTimerRef.current) {
          clearTimeout(exitHintTimerRef.current);
          exitHintTimerRef.current = null;
        }
        setShowExitHint(false);
        BackHandler.exitApp();
        return true;
      }

      lastHomeBackPressRef.current = now;
      triggerExitHint();
      return true;
    });
    return () => sub.remove();
  }, [isTabsFocused, handleProfileBack, handleTabPress, triggerExitHint]);

  const handleNavTabPress = React.useCallback((idx: number) => {
    handleTabPress(INDEX_TAB_MAP[idx] || 'home');
  }, [handleTabPress]);

  const handleNavActionSelect = React.useCallback((action: string) => {
    const act = action.toLowerCase();
    if (act === 'cards') {
      setPayInitialAction('cards');
      handleTabPress('pay');
    } else if (act === 'due' || act === 'dues') {
      setPayInitialAction('due');
      handleTabPress('pay');
    } else if (act === 'card-art' || act === 'card art') {
      setPayInitialAction('card-art');
      handleTabPress('pay');
    } else if (act === 'support') {
      router.push('/(main)/help-support' as any);
    } else if (act === 'help center' || act === 'help-center') {
      router.push('/(main)/help-center' as any);
    } else if (act === 'about cikka' || act === 'terms') {
      handleTabPress('profile');
    } else if (act === 'history' || act === 'payment-history') {
      router.push('/(main)/payment-history' as any);
    } else if (act === 'track order' || act === 'track-order') {
      handleTabPress('mall');
      router.push('/(main)/orders' as any);
    } else if (act === 'cart') {
      handleTabPress('mall');
      router.push('/(main)/cart' as any);
    } else if (act === 'favourites' || act === 'favorites' || act === 'wishlist') {
      handleTabPress('mall');
      router.push({ pathname: '/(main)/mall-category' as any, params: { category: 'wishlist' } } as any);
    } else if (act === 'products' || act === 'real-products' || act === 'coupons') {
      setRewardsInitialAction(act);
      handleTabPress('rewards');
    } else if (act === 'overview' || act === 'insights') {
      handleTabPress('home');
    }
  }, [handleTabPress, router]);

  // Visual layer swap uses `activeTab` (urgent, instant). Screens get `isActive`
  // from the deferred value, so their heavy re-render runs after the switch paints
  // instead of blocking the tap and the nav pill slide.
  // PERF: deferred, so the tap commits only the cheap layer swap (instant), then the heavy
  // screen re-render runs as interruptible low-priority work right after the frame paints.
  const contentTab = React.useDeferredValue(activeTab);

  // PERF: Keep the outgoing screen's `isActive` true for 400ms after switching so only the
  // incoming screen re-renders during the tab transition (instead of two heavy screens at once).
  const [leavingTab, setLeavingTab] = React.useState<MainTabName | null>(null);
  const prevActiveTabRef = React.useRef<MainTabName>(activeTab);
  React.useEffect(() => {
    const prev = prevActiveTabRef.current;
    if (prev !== activeTab) {
      prevActiveTabRef.current = activeTab;
      setLeavingTab(prev);
      const timer = setTimeout(() => {
        setLeavingTab((curr) => (curr === prev ? null : curr));
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);
  const isTabActive = (tab: MainTabName) => contentTab === tab || leavingTab === tab;

  // Keep the UI-thread layer switch in sync with React for non-tap switches (deep links, back,
  // profile, programmatic). Runs before paint, so there's never a frame with the wrong layer.
  const layerDriver = useNavAnimDriver();
  React.useLayoutEffect(() => {
    if (layerDriver) layerDriver.visibleTab.value = LAYER_INDEX[activeTab] ?? 0;
  }, [layerDriver, activeTab]);
  React.useLayoutEffect(() => {
    if (!layerDriver) return;
    let mask = 0;
    (Object.keys(LAYER_INDEX) as MainTabName[]).forEach((t) => {
      if (mountedTabs[t]) mask |= 1 << LAYER_INDEX[t];
    });
    layerDriver.mountedMask.value = mask;
  }, [layerDriver, mountedTabs]);
  // A layer stays unfrozen until the visual tab, deferred tab, and leaving grace window have left it,
  // so the outgoing screen still receives isActive=false (stopping its timers/animations) before freezing.
  const isLayerHidden = (tab: MainTabName) =>
    activeTab !== tab && contentTab !== tab && leavingTab !== tab;
  const isHomeVisible = activeTab === 'home' || activeTab === 'profile';
  const isLightTab = activeTab === 'mall' || activeTab === 'profile';
  const tabStatusBarStyle = isLightTab ? 'dark-content' : 'light-content';

  // Opacity is driven on the UI thread by <StageLayer>; this only sets stacking (+ web visibility).
  const getLayerVisibilityStyle = (isVisible: boolean, zIndex: number): any => ({
    zIndex,
    ...(Platform.OS === 'web' ? { visibility: isVisible ? 'visible' : 'hidden' } : null),
  });

  React.useEffect(() => {
    if (!isTabsFocused || Platform.OS === 'web') return;
    // Defer StatusBar & Android NavBar system calls until after the nav reveal spring finishes
    // so Android never triggers a window-insets pass mid-slide.
    const t = setTimeout(() => {
      StatusBar.setBarStyle(tabStatusBarStyle, false);
      if (activeTab === 'rewards') {
        setAndroidNavBarLight();
      } else {
        setAndroidNavBarDark();
      }
    }, 420);
    return () => clearTimeout(t);
  }, [isTabsFocused, tabStatusBarStyle, activeTab]);

  return (
    <View style={[styles.container, isLightTab && { backgroundColor: '#FFFFFF' }]}>
      {isTabsFocused && (
        <StatusBar
          barStyle={tabStatusBarStyle}
          backgroundColor="transparent"
          translucent
        />
      )}
      {/* Active Screen Container — Zero Flicker Coordinated Stages */}
      <View style={[styles.screenContainer, isLightTab && { backgroundColor: '#FFFFFF' }]}>
        {/* Layer 0: Home Screen */}
        {mountedTabs.home && (
          <StageLayer
            layerIndex={LAYER_INDEX.home}
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(isHomeVisible, activeTab === 'home' ? 10 : activeTab === 'profile' ? 1 : 0),
            ]}
            pointerEvents={activeTab === 'home' ? 'auto' : 'none'}
            hidden={activeTab !== 'home'}
          >
            <PauseWhenHidden hidden={!isHomeVisible && contentTab !== 'home' && contentTab !== 'profile'}>
              <HomeRoute
                onSelectTab={handleTabPress}
                isActive={isTabActive('home')}
                isAddCardOpen={isAddCardOpen}
                onToggleAddCard={handleToggleAddCard}
                fromWelcome={isFromWelcome}
              />
            </PauseWhenHidden>
          </StageLayer>
        )}

        {/* Layer 1: Pay Screen */}
        {mountedTabs.pay && (
          <StageLayer
            layerIndex={LAYER_INDEX.pay}
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'pay', activeTab === 'pay' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'pay' ? 'auto' : 'none'}
            hidden={activeTab !== 'pay'}
          >
            <PauseWhenHidden hidden={isLayerHidden('pay')}>
              <PayRoute
                onSelectTab={handleTabPress}
                isActive={isTabActive('pay')}
                action={payInitialAction}
                onClearAction={handleClearPayAction}
                onToggleAddCard={handleToggleAddCard}
              />
            </PauseWhenHidden>
          </StageLayer>
        )}

        {/* Layer 2: Mall Subpage */}
        {mountedTabs.mall && (
          <StageLayer
            layerIndex={LAYER_INDEX.mall}
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'mall', activeTab === 'mall' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'mall' ? 'auto' : 'none'}
            hidden={activeTab !== 'mall'}
          >
            {readyTabs.mall ? (
              <PauseWhenHidden hidden={isLayerHidden('mall')}>
                <MallRoute
                  onSelectTab={handleTabPress}
                  isActive={isTabActive('mall')}
                  routeData={mallRouteData}
                  onClearRouteData={handleClearMallRouteData}
                />
              </PauseWhenHidden>
            ) : (
              <MallPlaceholder animate={activeTab === 'mall'} />
            )}
          </StageLayer>
        )}

        {/* Layer 3: Rewards Subpage */}
        {mountedTabs.rewards && (
          <StageLayer
            layerIndex={LAYER_INDEX.rewards}
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'rewards', activeTab === 'rewards' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'rewards' ? 'auto' : 'none'}
            hidden={activeTab !== 'rewards'}
          >
            <PauseWhenHidden hidden={isLayerHidden('rewards')}>
              <RewardsRoute
                onSelectTab={handleTabPress}
                isActive={isTabActive('rewards')}
                action={rewardsInitialAction}
                onClearAction={handleClearRewardsAction}
                routeData={rewardsRouteData}
                onClearRouteData={handleClearRewardsRouteData}
              />
            </PauseWhenHidden>
          </StageLayer>
        )}

        {/* Layer 4: Profile Subpage */}
        {mountedTabs.profile && (
          <StageLayer
            layerIndex={LAYER_INDEX.profile}
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'profile', activeTab === 'profile' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'profile' ? 'auto' : 'none'}
            hidden={activeTab !== 'profile'}
          >
            <PauseWhenHidden hidden={isLayerHidden('profile')}>
              <ProfileRoute
                isActive={isTabActive('profile')}
                data={profileRouteData}
                onNavigate={handleProfileNavigate}
                onBack={handleProfileBack}
              />
            </PauseWhenHidden>
          </StageLayer>
        )}
      </View>

      {/* Global Floating Bottom Navigation Dock Bar — kept mounted so Home -> Pay/Mall/Rewards and sub-route returns glide smoothly */}
      <ManagedFloatingBottomNav
        hidden={!isTabsFocused || activeTab === 'home' || activeTab === 'profile' || isAddCardOpen}
        activeTab={TAB_INDEX_MAP[activeTab] ?? 0}
        onTabPress={handleNavTabPress}
        onActionSelect={handleNavActionSelect}
      />

      {showExitHint && (
        <Reanimated.View
          pointerEvents="none"
          style={[
            styles.exitHintToast,
            { bottom: Math.max(insets.bottom + 18, 28) },
            exitHintStyle,
          ]}
        >
          <Text style={styles.exitHintText}>Tap again to exit</Text>
        </Reanimated.View>
      )}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <NavVisibilityProvider>
      <TabsLayoutInner />
    </NavVisibilityProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    width: '100%',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    width: '100%',
  },
  stageLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  exitHintToast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    backgroundColor: '#26282E',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 15,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 10,
  },
  exitHintText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500',
  },
});
