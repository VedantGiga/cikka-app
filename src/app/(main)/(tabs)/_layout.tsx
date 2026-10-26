import '../../../utils/applyGlobalFont';
import React, { useState, useEffect, useCallback, useLayoutEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { usePathname, useRouter, useLocalSearchParams } from 'expo-router';
import { FloatingBottomNav } from '../../../components/home/FloatingBottomNav';
import HomeRoute from './home';
import PayRoute from './pay';
import MallRoute from './mall';
import RewardsRoute from './rewards';
import ProfileScreen from '../../../screens/ProfileScreen';

// Tabs stay mounted while hidden, so memoize them: with stable callbacks below, a hidden tab only
// re-renders when its own `isActive` flips or a context it reads changes, not on every tab switch.
const MemoHomeRoute = React.memo(HomeRoute);
const MemoPayRoute = React.memo(PayRoute);
const MemoMallRoute = React.memo(MallRoute);
const MemoRewardsRoute = React.memo(RewardsRoute);
const MemoProfileScreen = React.memo(ProfileScreen);

// Tabs that weren't opened at launch are mounted one by one after startup settles, so the first
// render only pays for the visible tab but switching later is still instant.
const PREWARM_ORDER = ['pay', 'mall', 'rewards', 'profile'];
const PREWARM_START_DELAY_MS = 1500;
const PREWARM_STEP_DELAY_MS = 400;
import { getGlobalLastActiveTab, setGlobalLastActiveTab } from '../../../utils/activeTabState';
export { getGlobalLastActiveTab, setGlobalLastActiveTab };

const TAB_INDEX_MAP: { [key: string]: number } = {
  home: 0,
  pay: 1,
  mall: 2,
  rewards: 3,
};

const INDEX_TAB_MAP: { [key: number]: string } = {
  0: 'home',
  1: 'pay',
  2: 'mall',
  3: 'rewards',
};

import { NavVisibilityProvider, useNavVisibility } from '../../../context/NavVisibilityContext';

function TabsLayoutInner() {
  const pathname = usePathname();
  const router = useRouter();
  const localParams = useLocalSearchParams<{ tab?: string }>();
  const { isNavVisible, setNavVisible, resetNavScroll } = useNavVisibility();

  const getTabFromPath = (path: string, paramTab?: string) => {
    if (paramTab && ['home', 'pay', 'mall', 'rewards', 'profile'].includes(paramTab)) {
      return paramTab;
    }
    if (
      path.includes('payment-options') ||
      path.includes('payment-history') ||
      path.includes('history') ||
      path.includes('mall-product') ||
      path.includes('mall-category') ||
      path.includes('cart') ||
      path.includes('orders') ||
      path.includes('wallet') ||
      path.includes('help-support')
    ) {
      return null;
    }
    if (path.includes('pay') || path.includes('upi')) return 'pay';
    if (path.includes('mall')) return 'mall';
    if (path.includes('rewards') || path.includes('reward') || path.includes('coupon')) return 'rewards';
    if (path.includes('profile')) return 'profile';
    if (path.includes('home')) {
      const globalLast = getGlobalLastActiveTab();
      if (globalLast && ['home', 'pay', 'mall', 'rewards', 'profile'].includes(globalLast)) {
        return globalLast;
      }
      return 'home';
    }
    return null;
  };

  const [activeTab, setActiveTab] = useState(() => {
    const fromPath = getTabFromPath(pathname, localParams?.tab);
    return fromPath || getGlobalLastActiveTab() || 'home';
  });
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);

  const [mountedTabs, setMountedTabs] = useState<Record<string, boolean>>(() => ({
    home: true,
    [activeTab]: true,
  }));

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    PREWARM_ORDER.forEach((tab, i) => {
      timers.push(
        setTimeout(() => {
          setMountedTabs((prev) => (prev[tab] ? prev : { ...prev, [tab]: true }));
        }, PREWARM_START_DELAY_MS + i * PREWARM_STEP_DELAY_MS)
      );
    });
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    const currentTab = getTabFromPath(pathname, localParams?.tab);
    if (currentTab) {
      setGlobalLastActiveTab(currentTab);
      setMountedTabs((prev) => (prev[currentTab] ? prev : { ...prev, [currentTab]: true }));
      if (currentTab !== activeTab) {
        setActiveTab(currentTab);
        resetNavScroll();
      }
    } else {
      // When returning from an excluded modal route like payment-options:
      const target = getGlobalLastActiveTab();
      if (target && ['home', 'pay', 'mall', 'rewards', 'profile'].includes(target)) {
        if (target !== activeTab) {
          setMountedTabs((prev) => (prev[target] ? prev : { ...prev, [target]: true }));
          setActiveTab(target);
        }
      }
    }
  }, [pathname, localParams?.tab]);

  const [previousTab, setPreviousTab] = useState('home');
  const [payInitialAction, setPayInitialAction] = useState<string | null>(null);
  const [rewardsInitialAction, setRewardsInitialAction] = useState<string | null>(null);

  const handleTabPressImpl = (tabName: string) => {
    resetNavScroll();
    setMountedTabs((prev) => (prev[tabName] ? prev : { ...prev, [tabName]: true }));
    if (tabName !== 'rewards') {
      setRewardsInitialAction(null);
    }
    if (tabName !== 'pay') {
      setPayInitialAction(null);
    }
    if (activeTab === tabName) {
      if (tabName === 'home' && isAddCardOpen) {
        setIsAddCardOpen(false);
      }
      return;
    }
    if (activeTab !== 'profile') {
      setPreviousTab(activeTab);
    }
    setGlobalLastActiveTab(tabName);
    setActiveTab(tabName);
  };

  // Stable identity for callbacks passed to the memoized tabs; always calls the latest logic.
  const latestRef = useRef({ handleTabPressImpl, previousTab });
  useLayoutEffect(() => {
    latestRef.current = { handleTabPressImpl, previousTab };
  });
  const handleTabPress = useCallback((tabName: string) => latestRef.current.handleTabPressImpl(tabName), []);
  const clearPayAction = useCallback(() => setPayInitialAction(null), []);
  const clearRewardsAction = useCallback(() => setRewardsInitialAction(null), []);
  const handleProfileNavigate = useCallback(
    (screen: string, data?: any) => {
      if (['home', 'pay', 'mall', 'rewards'].includes(screen)) {
        handleTabPress(screen);
      } else if (screen === 'auth') {
        router.replace('/(auth)/onboarding');
      } else {
        router.push({ pathname: `/(main)/${screen}` as any, params: { ...data, from: 'profile' } } as any);
      }
    },
    [handleTabPress, router]
  );
  const handleProfileBack = useCallback(
    () => handleTabPress(latestRef.current.previousTab || 'home'),
    [handleTabPress]
  );

  const isHomeVisible = activeTab === 'home' || (activeTab === 'profile' && (previousTab === 'home' || !previousTab));

  return (
    <View style={styles.container}>
      {/* Active Screen Container — Zero Flicker Coordinated Stages */}
      <View style={styles.screenContainer}>
        {/* Layer 0: Home Screen */}
        <View
          style={[
            styles.stageLayer,
            {
              zIndex: activeTab === 'home' ? 10 : (activeTab === 'profile' && (previousTab === 'home' || !previousTab)) ? 1 : 0,
              opacity: isHomeVisible ? 1 : 0,
              display: isHomeVisible ? 'flex' : 'none',
            },
          ]}
          pointerEvents={activeTab === 'home' ? 'auto' : 'none'}
        >
          <MemoHomeRoute
            onSelectTab={handleTabPress}
            isActive={activeTab === 'home'}
            isAddCardOpen={isAddCardOpen}
            onToggleAddCard={setIsAddCardOpen}
          />
        </View>

        {/* Layer 1: Pay Screen */}
        {mountedTabs.pay && (
          <View
            style={[
              styles.stageLayer,
              {
                zIndex: activeTab === 'pay' ? 10 : 0,
                opacity: activeTab === 'pay' ? 1 : 0,
                display: activeTab === 'pay' ? 'flex' : 'none',
              },
            ]}
            pointerEvents={activeTab === 'pay' ? 'auto' : 'none'}
          >
            <MemoPayRoute
              onSelectTab={handleTabPress}
              isActive={activeTab === 'pay'}
              action={payInitialAction}
              onClearAction={clearPayAction}
            />
          </View>
        )}

        {/* Layer 2: Mall Subpage */}
        {mountedTabs.mall && (
          <View
            style={[
              styles.stageLayer,
              {
                zIndex: activeTab === 'mall' ? 10 : 0,
                opacity: activeTab === 'mall' ? 1 : 0,
                display: activeTab === 'mall' ? 'flex' : 'none',
              },
            ]}
            pointerEvents={activeTab === 'mall' ? 'auto' : 'none'}
          >
            <MemoMallRoute
              onSelectTab={handleTabPress}
              isActive={activeTab === 'mall'}
            />
          </View>
        )}

        {/* Layer 3: Rewards Subpage */}
        {mountedTabs.rewards && (
          <View
            style={[
              styles.stageLayer,
              {
                zIndex: activeTab === 'rewards' ? 10 : 0,
                opacity: activeTab === 'rewards' ? 1 : 0,
                display: activeTab === 'rewards' ? 'flex' : 'none',
              },
            ]}
            pointerEvents={activeTab === 'rewards' ? 'auto' : 'none'}
          >
            <MemoRewardsRoute
              onSelectTab={handleTabPress}
              isActive={activeTab === 'rewards'}
              action={rewardsInitialAction}
              onClearAction={clearRewardsAction}
            />
          </View>
        )}

        {/* Layer 4: Profile Subpage */}
        {mountedTabs.profile && (
          <View
            style={[
              styles.stageLayer,
              {
                zIndex: activeTab === 'profile' ? 10 : 0,
                opacity: activeTab === 'profile' ? 1 : 0,
                display: activeTab === 'profile' ? 'flex' : 'none',
              },
            ]}
            pointerEvents={activeTab === 'profile' ? 'auto' : 'none'}
          >
            <MemoProfileScreen
              isActive={activeTab === 'profile'}
              onNavigate={handleProfileNavigate}
              onBack={handleProfileBack}
            />
          </View>
        )}
      </View>

      {/* Global Floating Bottom Navigation Dock Bar with auto-hide on scroll */}
      {activeTab !== 'profile' && (
        <FloatingBottomNav
          visible={!isAddCardOpen && isNavVisible}
          activeTab={TAB_INDEX_MAP[activeTab] ?? 0}
          onTabPress={(idx) => handleTabPress(INDEX_TAB_MAP[idx] || 'home')}
          onActionSelect={(action) => {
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
            } else if (act === 'support' || act === 'help center') {
              router.push('/(main)/help-support' as any);
            } else if (act === 'about cikka' || act === 'terms') {
              router.push('/(main)/profile' as any);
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
          }}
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
