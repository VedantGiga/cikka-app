import '../../../utils/applyGlobalFont';
import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { usePathname, useRouter, useLocalSearchParams } from 'expo-router';
import { FloatingBottomNav } from '../../../components/home/FloatingBottomNav';
import HomeRoute from './home';
import PayRoute from './pay';
import MallRoute from './mall';
import RewardsRoute from './rewards';
import ProfileScreen from '../../../screens/ProfileScreen';
import { getGlobalLastActiveTab, setGlobalLastActiveTab, subscribeGlobalActiveTab } from '../../../utils/activeTabState';
export { getGlobalLastActiveTab, setGlobalLastActiveTab, subscribeGlobalActiveTab };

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
    path.includes('help-support') ||
    path.includes('help-center')
  ) {
    return null;
  }
  if (path.includes('profile')) return 'profile';
  if (path.includes('pay') || path.includes('upi')) return 'pay';
  if (path.includes('mall')) return 'mall';
  if (path.includes('rewards') || path.includes('reward') || path.includes('coupon')) return 'rewards';
  if (path.includes('home')) return 'home';
  return null;
};

function TabsLayoutInner() {
  const pathname = usePathname();
  const router = useRouter();
  const localParams = useLocalSearchParams<{ tab?: string }>();
  const { isNavVisible, resetNavScroll } = useNavVisibility();

  const [activeTab, setActiveTab] = useState(() => {
    const fromPath = getTabFromPath(pathname, localParams?.tab);
    return fromPath || getGlobalLastActiveTab() || 'home';
  });
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);

  // Lazy mounting: mount initial tab immediately, then warm up remaining tabs in background
  const [mountedTabs, setMountedTabs] = useState<Record<string, boolean>>(() => {
    const initialTab =
      getTabFromPath(pathname, localParams?.tab) ??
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

  // Pre-warm remaining tab layers so tab and page switching is completely instantaneous with zero mount delay
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setMountedTabs((prev) => {
        if (prev.home && prev.pay && prev.mall && prev.rewards && prev.profile) return prev;
        return {
          home: true,
          pay: true,
          mall: true,
          rewards: true,
          profile: true,
        };
      });
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  const [payInitialAction, setPayInitialAction] = useState<string | null>(null);
  const [rewardsInitialAction, setRewardsInitialAction] = useState<string | null>(null);

  // Synchronous refs to prevent stale closures and keep callbacks stable across renders
  const activeTabRef = React.useRef(activeTab);
  const addCardOpenRef = React.useRef(isAddCardOpen);
  const previousTabRef = React.useRef('home');

  React.useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  React.useEffect(() => {
    addCardOpenRef.current = isAddCardOpen;
  }, [isAddCardOpen]);

  // Global reactive tab listener: automatically reacts when ANY link, button, or card is clicked
  React.useEffect(() => {
    const unsubscribe = subscribeGlobalActiveTab((targetTab) => {
      if (['home', 'pay', 'mall', 'rewards', 'profile'].includes(targetTab)) {
        setMountedTabs((prev) => (prev[targetTab] ? prev : { ...prev, [targetTab]: true }));
        if (targetTab !== activeTabRef.current) {
          activeTabRef.current = targetTab;
          setActiveTab(targetTab);
          resetNavScroll();
        }
      }
    });
    return unsubscribe;
  }, [resetNavScroll]);

  React.useEffect(() => {
    const currentTab = getTabFromPath(pathname, localParams?.tab);
    if (currentTab) {
      setGlobalLastActiveTab(currentTab);
      setMountedTabs((prev) => (prev[currentTab] ? prev : { ...prev, [currentTab]: true }));
      if (currentTab !== activeTabRef.current) {
        activeTabRef.current = currentTab;
        setActiveTab(currentTab);
        resetNavScroll();
      }
    } else {
      // When returning from an excluded modal route like payment-options:
      const rawTarget = getGlobalLastActiveTab();
      const target = (rawTarget && ['home', 'pay', 'mall', 'rewards', 'profile'].includes(rawTarget)) ? rawTarget : 'home';
      if (target !== activeTabRef.current) {
        activeTabRef.current = target;
        setMountedTabs((prev) => (prev[target] ? prev : { ...prev, [target]: true }));
        setActiveTab(target);
      }
    }
  }, [pathname, localParams?.tab, resetNavScroll]);

  const handleTabPress = React.useCallback((tabName: string) => {
    resetNavScroll();
    setMountedTabs((prev) => (prev[tabName] ? prev : { ...prev, [tabName]: true }));

    if (tabName !== 'rewards') {
      setRewardsInitialAction(null);
    }
    if (tabName !== 'pay') {
      setPayInitialAction(null);
    }

    if (activeTabRef.current === tabName) {
      if (tabName === 'home' && addCardOpenRef.current) {
        addCardOpenRef.current = false;
        setIsAddCardOpen(false);
      }
      return;
    }

    if (activeTabRef.current !== 'profile') {
      previousTabRef.current = activeTabRef.current;
    }

    activeTabRef.current = tabName;
    setGlobalLastActiveTab(tabName);
    setActiveTab(tabName);
  }, [resetNavScroll]);

  const handleToggleAddCard = React.useCallback((isOpen: boolean) => {
    addCardOpenRef.current = isOpen;
    setIsAddCardOpen(isOpen);
  }, []);

  const handleClearPayAction = React.useCallback(() => {
    setPayInitialAction(null);
  }, []);

  const handleClearRewardsAction = React.useCallback(() => {
    setRewardsInitialAction(null);
  }, []);

  const handleProfileNavigate = React.useCallback((screen: string, data?: any) => {
    if (['home', 'pay', 'mall', 'rewards'].includes(screen)) {
      handleTabPress(screen);
      // e.g. Profile → "Exchange" opens Cikka Mall with the order to replace (exchangeContext)
      if (screen === 'mall' && data && Object.keys(data).length > 0) {
        router.setParams(data);
      }
    } else if (screen === 'auth') {
      router.replace('/(auth)/onboarding');
    } else {
      router.push({ pathname: `/(main)/${screen}` as any, params: { ...data, from: 'profile' } } as any);
    }
  }, [handleTabPress, router]);

  const handleProfileBack = React.useCallback(() => {
    handleTabPress('home');
  }, [handleTabPress]);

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
  }, [handleTabPress, router]);

  const isHomeVisible = activeTab === 'home' || activeTab === 'profile';

  return (
    <View style={styles.container}>
      {/* Active Screen Container — Zero Flicker Coordinated Stages */}
      <View style={styles.screenContainer}>
        {/* Layer 0: Home Screen */}
        {mountedTabs.home && (
          <View
            style={[
              styles.stageLayer,
              {
                zIndex: activeTab === 'home' ? 10 : activeTab === 'profile' ? 1 : 0,
                opacity: isHomeVisible ? 1 : 0,
                display: isHomeVisible ? 'flex' : 'none',
              },
            ]}
            pointerEvents={activeTab === 'home' ? 'auto' : 'none'}
          >
            <HomeRoute
              onSelectTab={handleTabPress}
              isActive={activeTab === 'home'}
              isAddCardOpen={isAddCardOpen}
              onToggleAddCard={handleToggleAddCard}
            />
          </View>
        )}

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
            <PayRoute
              onSelectTab={handleTabPress}
              isActive={activeTab === 'pay'}
              action={payInitialAction}
              onClearAction={handleClearPayAction}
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
            <MallRoute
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
            <RewardsRoute
              onSelectTab={handleTabPress}
              isActive={activeTab === 'rewards'}
              action={rewardsInitialAction}
              onClearAction={handleClearRewardsAction}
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
            <ProfileScreen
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
