import { useFocusEffect, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useRef } from 'react';
import HomeScreen from '../../../screens/HomeScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';
import { navigateToMainTab, resetPushGuard, shouldAllowPush } from '../../../utils/mainNavigation';

interface HomeRouteProps {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  isAddCardOpen?: boolean;
  onToggleAddCard?: (isOpen: boolean) => void;
  fromWelcome?: boolean;
}

function HomeRoute({
  onSelectTab,
  isActive = true,
  isAddCardOpen,
  onToggleAddCard,
  fromWelcome = false,
}: HomeRouteProps) {
  const router = useRouter();
  const segments = useSegments();
  const isTabsTop = Array.isArray(segments) && (segments as string[]).includes('(tabs)');
  const isTabsTopRef = useRef(isTabsTop);
  isTabsTopRef.current = isTabsTop;

  useFocusEffect(
    useCallback(() => {
      resetPushGuard();
    }, [])
  );

  const handleNavigate = useCallback((screen: string, data?: any) => {
    switch (screen) {
      case 'home':
      case 'profile':
      case 'pay':
      case 'mall':
      case 'rewards':
        setGlobalLastActiveTab(screen, data);
        if (onSelectTab) onSelectTab(screen);
        else navigateToMainTab(router, screen, data);
        return;
      case 'statements':
        setGlobalLastActiveTab('profile', { openDrawer: 'statements', from: 'home' });
        if (onSelectTab) onSelectTab('profile');
        else navigateToMainTab(router, 'profile', { openDrawer: 'statements', from: 'home' });
        return;
      case 'add-card':
        if (onToggleAddCard) {
          onToggleAddCard(true);
          return;
        }
        break;
    }

    if (!isTabsTopRef.current) return;
    const pushKey = data && typeof data === 'object'
      ? `${screen}:${(data as any).id || (data as any).category || (data as any).slug || ''}`
      : screen;
    if (!shouldAllowPush(pushKey)) return;

    switch (screen) {
      case 'notifications':
        router.push('/(main)/notifications');
        break;
      case 'wallet':
        router.push('/(main)/wallet');
        break;
      case 'add-card-screen':
      case 'add-card':
        router.push({ pathname: '/(main)/add-card', params: { from: 'home' } } as any);
        break;
      case 'history':
        router.push('/(main)/payment-history');
        break;
      case 'payment-options':
        setGlobalLastActiveTab('home');
        router.push({ pathname: '/(main)/payment-options', params: { from: 'home', ...data } } as any);
        break;
      case 'help-support':
      case 'support':
        router.push('/(main)/help-support');
        break;
      case 'help-center':
        router.push('/(main)/help-center');
        break;
      default:
        router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
        break;
    }
  }, [onSelectTab, onToggleAddCard, router]);

  return (
    <HomeScreen
      onNavigate={handleNavigate}
      showBottomNav={false}
      isActive={isActive}
      isAddCardOpen={isAddCardOpen}
      onToggleAddCard={onToggleAddCard}
      fromWelcome={fromWelcome}
    />
  );
}

export default React.memo(HomeRoute);
