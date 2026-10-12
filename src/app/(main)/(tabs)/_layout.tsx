import '../../../utils/applyGlobalFont';
import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { FloatingBottomNav } from '../../../components/home/FloatingBottomNav';
import HomeRoute from './home';
import PayRoute from './pay';
import MallRoute from './mall';
import RewardsRoute from './rewards';
import ProfileScreen from '../../../screens/ProfileScreen';

let globalLastActiveTab = 'home';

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
  const { isNavVisible, setNavVisible, resetNavScroll } = useNavVisibility();

  const getTabFromPath = (path: string) => {
    if (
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
    if (path.includes('home')) return 'home';
    return null;
  };

  const [activeTab, setActiveTab] = useState(() => {
    const fromPath = getTabFromPath(pathname);
    return fromPath || globalLastActiveTab || 'home';
  });
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);

  useEffect(() => {
    const currentTab = getTabFromPath(pathname);
    if (currentTab) {
      globalLastActiveTab = currentTab;
      if (currentTab !== activeTab) {
        setActiveTab(currentTab);
        resetNavScroll();
      }
    }
  }, [pathname]);

  const [previousTab, setPreviousTab] = useState('home');
  const [payInitialAction, setPayInitialAction] = useState<string | null>(null);

  const handleTabPress = (tabName: string) => {
    resetNavScroll();
    if (activeTab === tabName) {
      if (tabName === 'home' && isAddCardOpen) {
        setIsAddCardOpen(false);
      }
      return;
    }
    if (activeTab !== 'profile') {
      setPreviousTab(activeTab);
    }
    globalLastActiveTab = tabName;
    setActiveTab(tabName);
  };

  return (
    <View style={styles.container}>
      {/* Active Screen Container — Zero Flicker Coordinated Stages */}
      <View style={styles.screenContainer}>
        {/* Layer 0: Home Screen (kept mounted for seamless crossfade/slide with Pay) */}
        <View
          style={[
            styles.stageLayer,
            {
              zIndex: activeTab === 'home' ? 2 : (activeTab === 'profile' && previousTab === 'home') ? 2 : 1,
              opacity: (activeTab === 'pay' || (activeTab === 'profile' && previousTab === 'pay')) ? 0 : 1,
            },
          ]}
          pointerEvents={activeTab === 'home' ? 'auto' : 'none'}
        >
          <HomeRoute
            onSelectTab={handleTabPress}
            isActive={activeTab === 'home' || (activeTab === 'profile' && previousTab === 'home')}
            isAddCardOpen={isAddCardOpen}
            onToggleAddCard={setIsAddCardOpen}
          />
        </View>

        {/* Layer 1: Pay Screen (kept mounted for seamless crossfade/slide with Home) */}
        <View
          style={[
            styles.stageLayer,
            {
              zIndex: activeTab === 'pay' ? 2 : (activeTab === 'profile' && previousTab === 'pay') ? 2 : 0,
              opacity: (activeTab === 'pay' || (activeTab === 'profile' && previousTab === 'pay')) ? 1 : 0,
            },
          ]}
          pointerEvents={activeTab === 'pay' ? 'auto' : 'none'}
        >
          <PayRoute
            onSelectTab={handleTabPress}
            isActive={activeTab === 'pay' || (activeTab === 'profile' && previousTab === 'pay')}
            action={payInitialAction}
            onClearAction={() => setPayInitialAction(null)}
          />
        </View>

        {/* Layer 2: Mall Subpage (kept mounted for instant zero-latency silky transition) */}
        <View
          style={[
            styles.stageLayer,
            { zIndex: activeTab === 'mall' ? 5 : 0 },
          ]}
          pointerEvents={activeTab === 'mall' ? 'auto' : 'none'}
        >
          <MallRoute
            onSelectTab={handleTabPress}
            isActive={activeTab === 'mall' || (activeTab === 'profile' && previousTab === 'mall')}
          />
        </View>

        {/* Layer 3: Rewards Subpage */}
        {activeTab === 'rewards' && (
          <View style={[styles.stageLayer, { zIndex: 10 }]}>
            <RewardsRoute onSelectTab={handleTabPress} />
          </View>
        )}

        {/* Layer 4: Profile Subpage */}
        {activeTab === 'profile' && (
          <View style={[styles.stageLayer, { zIndex: 10 }]}>
            <ProfileScreen
              onNavigate={(screen, data) => {
                if (['home', 'pay', 'mall', 'rewards'].includes(screen)) {
                  handleTabPress(screen);
                } else {
                  router.push({ pathname: `/(main)/${screen}` as any, params: { ...data, from: 'profile' } } as any);
                }
              }}
              onBack={() => handleTabPress(previousTab || 'home')}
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
              handleTabPress('pay');
              setPayInitialAction('cards');
            } else if (act === 'due' || act === 'dues') {
              handleTabPress('pay');
              setPayInitialAction('due');
            } else if (act === 'card-art' || act === 'card art') {
              handleTabPress('pay');
              setPayInitialAction('card-art');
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
