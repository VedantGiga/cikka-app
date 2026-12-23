import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import PayScreen from '../../../screens/PayScreen';
import { isMainTab, setGlobalLastActiveTab } from '../../../utils/activeTabState';
import { navigateToMainTab } from '../../../utils/mainNavigation';

interface PayRouteProps {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  action?: string | null;
  onClearAction?: () => void;
  onToggleAddCard?: (isOpen: boolean, fromTab?: string) => void;
}

function PayRoute({
  onSelectTab,
  isActive = false,
  action,
  onClearAction,
}: PayRouteProps) {
  const router = useRouter();

  const handleNavigate = useCallback((screen: string, data?: any) => {
    if (screen === 'add-card') {
      setGlobalLastActiveTab('pay');
      router.push({ pathname: '/(main)/add-card', params: { from: 'pay' } } as any);
      return;
    }
    if (isMainTab(screen)) {
      setGlobalLastActiveTab(screen, data);
      if (onSelectTab) onSelectTab(screen);
      else navigateToMainTab(router, screen, data);
      return;
    }
    if (screen === 'payment-options') {
      setGlobalLastActiveTab('pay');
      router.push({ pathname: '/(main)/payment-options', params: { from: 'pay', ...data } } as any);
      return;
    }
    router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
  }, [onSelectTab, router]);

  const handleBack = useCallback(() => {
    setGlobalLastActiveTab('home');
    if (onSelectTab) onSelectTab('home');
    else navigateToMainTab(router, 'home');
  }, [onSelectTab, router]);

  return (
    <View style={styles.container}>
      <PayScreen
        onNavigate={handleNavigate}
        onBack={handleBack}
        isActive={isActive}
        action={action}
        onClearAction={onClearAction}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
});

export default React.memo(PayRoute);

