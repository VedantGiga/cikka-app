import { useRouter } from 'expo-router';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import HelpCenterScreen from '../../screens/HelpCenterScreen';
import { goBackOrToTab } from '../../utils/mainNavigation';

export default function HelpCenterScreenRoute() {
  const router = useRouter();

  const handleBack = () => {
    goBackOrToTab(router, 'home');
  };

    const handleNavigate = (screen: string, data?: any) => {
      if (screen === 'help-support' || screen === 'support') {
        router.push('/(main)/help-support' as any);
      } else if (screen === 'payment-history') {
        router.push('/(main)/payment-history' as any);
      } else if (screen === 'orders') {
        router.push('/(main)/orders' as any);
      } else if (screen === 'wallet') {
        router.push('/(main)/(tabs)/wallet' as any);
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
      backgroundColor: '#ffffff',
    },
  });
