import React from 'react';
import { Tabs } from 'expo-router';
import { BottomTabBar } from '../../../components/CikkaComponents';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => {
        const { state, navigation } = props;
        const activeRoute = state.routes[state.index];
        const activeTab = activeRoute.name;

        const handleTabPress = (tabName: string) => {
          navigation.navigate(tabName);
        };

        return <BottomTabBar activeTab={activeTab} onTabPress={handleTabPress} />;
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="pay" options={{ title: 'Pay' }} />
      <Tabs.Screen name="mall" options={{ title: 'Mall' }} />
      <Tabs.Screen name="rewards" options={{ title: 'Rewards' }} />
    </Tabs>
  );
}
