import { useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import { Freeze } from 'react-freeze';
import React, { useState } from 'react';
import { BackHandler, InteractionManager, Keyboard, Linking, Platform, StatusBar, StyleSheet, View } from 'react-native';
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
 * Pauses a hidden tab: while frozen, React skips re-rendering it (cart, wallet, notification
 * updates etc.) and its views stop being drawn, but its state and scroll position are kept.
 * Freezing waits one frame after the tab is hidden so the screen first receives
 * `isActive=false` and stops its own animations/timers. Unfreezing is immediate, so
 * switching back is still instant and looks exactly the same.
 */
const PauseWhenHidden: React.FC<{ hidden: boolean; children: React.ReactNode }> = ({ hidden, children }) => {
  const [frozen, setFrozen] = useState(false);
  React.useEffect(() => {
    if (!hidden) {
      setFrozen(false);
      return;
    }
    const id = requestAnimationFrame(() => setFrozen(true));
    return () => cancelAnimationFrame(id);
  }, [hidden]);
  return <Freeze freeze={hidden && frozen}>{children}</Freeze>;
};

const ManagedFloatingBottomNav = React.memo<{
  isAddCardOpen: boolean;
  activeTab: number;
  onTabPress: (index: number) => void;
  onActionSelect: (actionName: string) => void;
}>(({ isAddCardOpen, activeTab, onTabPress, onActionSelect }) => {
  const { isNavVisible } = useNavVisibility();
  // Let the UI-thread nav driver know about external hide reasons, so scroll-driven
  // show/hide never reveals the nav while the Add Card sheet is open.
  const navDriver = useNavAnimDriver();
  React.useLayoutEffect(() => {
    if (navDriver) navDriver.blocked = isAddCardOpen;
  }, [navDriver, isAddCardOpen]);
  return (
    <FloatingBottomNav
      visible={!isAddCardOpen && isNavVisible}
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
      mall: initialTab === 'mall',
      rewards: initialTab === 'rewards',
      profile: initialTab === 'profile',
    };
  });

  // Pre-warm remaining tab layers in the background so every tab switch is instant.
  // PERF: these screens are huge (Profile ~8k lines, Mall ~4.7k); mounting them all within
  // the first ~500ms blocked the JS thread and froze touches right after launch. We now wait
  // until the first screen has settled, then mount one tab per idle slot with breathing room
  // between them. A tab the user taps before it is warmed still mounts on demand (unchanged).
  React.useEffect(() => {
    const order: MainTabName[] = ['pay', 'mall', 'rewards', 'home', 'profile'];
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let idleHandle: any = null;
    const ric: ((cb: () => void, opts?: { timeout: number }) => any) | undefined =
      (globalThis as any).requestIdleCallback;
    const cic: ((h: any) => void) | undefined = (globalThis as any).cancelIdleCallback;

    const whenIdle = (cb: () => void) => {
      if (typeof ric === 'function') {
        idleHandle = ric(cb, { timeout: 1000 });
      } else {
        cb();
      }
    };

    const mountNext = (i: number) => {
      if (cancelled || i >= order.length) return;
      whenIdle(() => {
        if (cancelled) return;
        const tab = order[i];
        setMountedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
        timer = setTimeout(() => mountNext(i + 1), 350);
      });
    };
    timer = setTimeout(() => mountNext(0), 1500);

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
        if (activeTabRef.current !== 'profile') {
          previousTabRef.current = activeTabRef.current;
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

    if (activeTabRef.current !== 'profile') {
      previousTabRef.current = activeTabRef.current;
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

  // Android hardware back handler when (tabs) is focused at stack root
  React.useEffect(() => {
    if (!isTabsFocused) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isTabsFocusedRef.current) return false;
      if (activeTabRef.current === 'home' && addCardOpenRef.current) {
        addCardOpenRef.current = false;
        setIsAddCardOpen(false);
        return true;
      }
      if (activeTabRef.current === 'profile') {
        handleProfileBack();
        return true;
      }
      if (activeTabRef.current !== 'home') {
        handleTabPress('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isTabsFocused, handleProfileBack, handleTabPress]);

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
  // A layer stays unfrozen until BOTH the visual tab and the deferred tab have left it, so the
  // outgoing screen still receives isActive=false (stopping its timers/animations) before freezing.
  const isLayerHidden = (tab: MainTabName) => activeTab !== tab && contentTab !== tab;
  const isHomeVisible = activeTab === 'home' || activeTab === 'profile';
  const isLightTab = activeTab === 'mall' || activeTab === 'profile';
  const tabStatusBarStyle = isLightTab ? 'dark-content' : 'light-content';

  React.useEffect(() => {
    if (!isTabsFocused || Platform.OS === 'web') return;
    // Bar style only; translucency is set once by the declarative <StatusBar translucent />.
    // Re-calling setTranslucent on every tab switch forces an Android insets relayout.
    StatusBar.setBarStyle(tabStatusBarStyle, false);
  }, [isTabsFocused, tabStatusBarStyle]);

  const getLayerVisibilityStyle = (isVisible: boolean, zIndex: number): any => ({
    zIndex,
    opacity: isVisible ? 1 : 0,
    ...(Platform.OS === 'web' ? { visibility: isVisible ? 'visible' : 'hidden' } : null),
  });

  React.useEffect(() => {
    if (!isTabsFocused || Platform.OS === 'web') return;
    const task = InteractionManager.runAfterInteractions(() => {
      if (activeTab === 'rewards') {
        setAndroidNavBarLight();
      } else {
        setAndroidNavBarDark();
      }
    });
    return () => task.cancel();
  }, [isTabsFocused, activeTab]);

  return (
    <View style={[styles.container, isLightTab && { backgroundColor: '#FFFFFF' }]}>
      {isTabsFocused && (
        <StatusBar
          barStyle={tabStatusBarStyle}
          backgroundColor={isLightTab ? '#ffffff' : 'transparent'}
          translucent
        />
      )}
      {/* Active Screen Container — Zero Flicker Coordinated Stages */}
      <View style={[styles.screenContainer, isLightTab && { backgroundColor: '#FFFFFF' }]}>
        {/* Layer 0: Home Screen */}
        {mountedTabs.home && (
          <View
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(
                isHomeVisible,
                activeTab === 'home' ? 10 : activeTab === 'profile' ? 1 : 0
              ),
            ]}
            pointerEvents={activeTab === 'home' ? 'auto' : 'none'}
            accessibilityElementsHidden={activeTab !== 'home'}
            importantForAccessibility={activeTab === 'home' ? 'auto' : 'no-hide-descendants'}
          >
            <PauseWhenHidden hidden={!isHomeVisible && contentTab !== 'home' && contentTab !== 'profile'}>
              <HomeRoute
                onSelectTab={handleTabPress}
                isActive={contentTab === 'home'}
                isAddCardOpen={isAddCardOpen}
                onToggleAddCard={handleToggleAddCard}
                fromWelcome={isFromWelcome}
              />
            </PauseWhenHidden>
          </View>
        )}

        {/* Layer 1: Pay Screen */}
        {mountedTabs.pay && (
          <View
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'pay', activeTab === 'pay' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'pay' ? 'auto' : 'none'}
            accessibilityElementsHidden={activeTab !== 'pay'}
            importantForAccessibility={activeTab === 'pay' ? 'auto' : 'no-hide-descendants'}
          >
            <PauseWhenHidden hidden={isLayerHidden('pay')}>
              <PayRoute
                onSelectTab={handleTabPress}
                isActive={contentTab === 'pay'}
                action={payInitialAction}
                onClearAction={handleClearPayAction}
                onToggleAddCard={handleToggleAddCard}
              />
            </PauseWhenHidden>
          </View>
        )}

        {/* Layer 2: Mall Subpage */}
        {mountedTabs.mall && (
          <View
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'mall', activeTab === 'mall' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'mall' ? 'auto' : 'none'}
            accessibilityElementsHidden={activeTab !== 'mall'}
            importantForAccessibility={activeTab === 'mall' ? 'auto' : 'no-hide-descendants'}
          >
            <PauseWhenHidden hidden={isLayerHidden('mall')}>
              <MallRoute
                onSelectTab={handleTabPress}
                isActive={contentTab === 'mall'}
                routeData={mallRouteData}
                onClearRouteData={handleClearMallRouteData}
              />
            </PauseWhenHidden>
          </View>
        )}

        {/* Layer 3: Rewards Subpage */}
        {mountedTabs.rewards && (
          <View
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'rewards', activeTab === 'rewards' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'rewards' ? 'auto' : 'none'}
            accessibilityElementsHidden={activeTab !== 'rewards'}
            importantForAccessibility={activeTab === 'rewards' ? 'auto' : 'no-hide-descendants'}
          >
            <PauseWhenHidden hidden={isLayerHidden('rewards')}>
              <RewardsRoute
                onSelectTab={handleTabPress}
                isActive={contentTab === 'rewards'}
                action={rewardsInitialAction}
                onClearAction={handleClearRewardsAction}
                routeData={rewardsRouteData}
                onClearRouteData={handleClearRewardsRouteData}
              />
            </PauseWhenHidden>
          </View>
        )}

        {/* Layer 4: Profile Subpage */}
        {mountedTabs.profile && (
          <View
            style={[
              styles.stageLayer,
              getLayerVisibilityStyle(activeTab === 'profile', activeTab === 'profile' ? 10 : 0),
            ]}
            pointerEvents={activeTab === 'profile' ? 'auto' : 'none'}
            accessibilityElementsHidden={activeTab !== 'profile'}
            importantForAccessibility={activeTab === 'profile' ? 'auto' : 'no-hide-descendants'}
          >
            <PauseWhenHidden hidden={isLayerHidden('profile')}>
              <ProfileRoute
                isActive={contentTab === 'profile'}
                data={profileRouteData}
                onNavigate={handleProfileNavigate}
                onBack={handleProfileBack}
              />
            </PauseWhenHidden>
          </View>
        )}
      </View>

      {/* Global Floating Bottom Navigation Dock Bar with auto-hide on scroll */}
      {activeTab !== 'profile' && (
        <ManagedFloatingBottomNav
          isAddCardOpen={isAddCardOpen}
          activeTab={TAB_INDEX_MAP[activeTab] ?? 0}
          onTabPress={handleNavTabPress}
          onActionSelect={handleNavActionSelect}
        />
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
    backgroundColor: '#09070c',
    width: '100%',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: '#09070c',
    width: '100%',
  },
  stageLayer: {
    ...StyleSheet.absoluteFillObject,
  },
});
