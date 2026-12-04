import { useRouter } from 'expo-router';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import HelpCenterScreen from '../../screens/HelpCenterScreen';
import { goBackOrToTab, handleMainNavigate } from '../../utils/mainNavigation';

export default function HelpCenterScreenRoute() {
  const router = useRouter();

  const handleBack = () => {
    goBackOrToTab(router, 'home');
  };

  const handleNavigate = (screen: string, data?: any) => {
    if (screen === 'help-support' || screen === 'support') {
      router.push('/(main)/help-support' as any);
    } else if (screen === 'utility-bills') {
      router.push('/(main)/pay-see-all' as any);
    } else {
      handleMainNavigate(router, screen, data);
    }
  };

    return (
      <View style={styles.container}>
        <HelpCenterScreen onBack={handleBack} onNavigate={handleNavigate} />
      </View>
    );
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#000000',
    },
  });
