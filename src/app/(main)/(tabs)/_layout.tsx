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

export default function TabsLayout() {
  const pathname = usePathname();
  const router = useRouter();

  const getTabFromPath = (path: string) => {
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

  useEffect(() => {
    const currentTab = getTabFromPath(pathname);
    if (currentTab) {
      globalLastActiveTab = currentTab;
      if (currentTab !== activeTab) {
        setActiveTab(currentTab);
      }
    }
  }, [pathname]);

  const handleTabPress = (tabName: string) => {
    globalLastActiveTab = tabName;
    setActiveTab(tabName);
  };

  return (
    <View style={styles.container}>
      {/* Active Screen Container — Zero Flicker */}
      <View style={styles.screenContainer}>
        {activeTab === 'home' && <HomeRoute onSelectTab={handleTabPress} />}
        {activeTab === 'pay' && <PayRoute onSelectTab={handleTabPress} />}
        {activeTab === 'mall' && <MallRoute onSelectTab={handleTabPress} />}
        {activeTab === 'rewards' && <RewardsRoute onSelectTab={handleTabPress} />}
        {activeTab === 'profile' && (
          <ProfileScreen
            onNavigate={(screen, data) => {
              if (['home', 'pay', 'mall', 'rewards'].includes(screen)) {
                handleTabPress(screen);
              } else {
                router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
              }
            }}
            onBack={() => handleTabPress('home')}
          />
        )}
      </View>

      {/* Global Floating Bottom Navigation Dock Bar */}
      {activeTab !== 'profile' && (
        <FloatingBottomNav
          activeTab={TAB_INDEX_MAP[activeTab] ?? 0}
          onTabPress={(idx) => handleTabPress(INDEX_TAB_MAP[idx] || 'home')}
          onActionSelect={(action) => {
            if (action === 'Cards') {
              router.push('/(main)/add-card');
            } else if (action === 'Support' || action === 'About Cikka' || action === 'Terms' || action === 'History') {
              handleTabPress('profile');
            } else if (action === 'Track Order') {
              handleTabPress('mall');
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070c',
  },
  screenContainer: {
    flex: 1,
    backgroundColor: '#09070c',
  },
});
