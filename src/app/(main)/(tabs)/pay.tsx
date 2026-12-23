import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import AddCardScreen from '../../../screens/AddCardScreen';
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
  onToggleAddCard,
}: PayRouteProps) {
  const router = useRouter();
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);

  const handleCloseAddCard = useCallback(() => {
    Keyboard.dismiss();
    setIsAddCardOpen(false);
    onToggleAddCard?.(false, 'pay');
  }, [onToggleAddCard]);

  useEffect(() => {
    if (!isAddCardOpen) {
      Keyboard.dismiss();
    }
  }, [isAddCardOpen]);

  // Handle hardware back on Android when AddCard is open
  useEffect(() => {
    if (!isAddCardOpen || !isActive) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleCloseAddCard();
      return true;
    });
    return () => sub.remove();
  }, [isAddCardOpen, isActive, handleCloseAddCard]);

  const handleNavigate = useCallback((screen: string, data?: any) => {
    if (screen === 'add-card') {
      setIsAddCardOpen(true);
      onToggleAddCard?.(true, 'pay');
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
  }, [onSelectTab, onToggleAddCard, router]);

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
        isActive={isActive && !isAddCardOpen}
        action={action}
        onClearAction={onClearAction}
      />
      {isAddCardOpen && (
        <View style={StyleSheet.absoluteFill}>
          <AddCardScreen
            onBack={handleCloseAddCard}
            onNavigate={(screen, data) => {
              handleCloseAddCard();
              if (screen === 'pay') return;
              handleNavigate(screen, data);
            }}
          />
        </View>
      )}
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

