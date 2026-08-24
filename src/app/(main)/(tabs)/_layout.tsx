import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { BottomTabBar } from '../../../components/CikkaComponents';
import HomeRoute from './home';
import PayRoute from './pay';
import MallRoute from './mall';
import RewardsRoute from './rewards';
import ProfileScreen from '../../../screens/ProfileScreen';

let globalLastActiveTab = 'rewards';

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
    return fromPath || globalLastActiveTab || 'rewards';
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

      {/* Global Bottom Tab Bar with sliding top line */}
      <BottomTabBar activeTab={activeTab === 'profile' ? 'home' : activeTab} onTabPress={handleTabPress} />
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
