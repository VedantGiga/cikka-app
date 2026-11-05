import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import HomeScreen from '../../../screens/HomeScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';

interface HomeRouteProps {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  isAddCardOpen?: boolean;
  onToggleAddCard?: (isOpen: boolean) => void;
}

function HomeRoute({
  onSelectTab,
  isActive = true,
  isAddCardOpen,
  onToggleAddCard,
}: HomeRouteProps) {
  const router = useRouter();

  const handleNavigate = useCallback((screen: string, data?: any) => {
    switch (screen) {
      case 'notifications':
        router.push('/(main)/notifications');
        break;
      case 'profile':
        setGlobalLastActiveTab('profile');
        if (onSelectTab) onSelectTab('profile');
        router.push({ pathname: '/(main)/(tabs)/profile', params: data } as any);
        break;
      case 'wallet':
        router.push('/(main)/wallet');
        break;
      case 'pay':
        setGlobalLastActiveTab('pay');
        if (onSelectTab) onSelectTab('pay');
        else router.push('/(main)/(tabs)/pay');
        break;
      case 'mall':
        setGlobalLastActiveTab('mall');
        if (onSelectTab) onSelectTab('mall');
        else router.push('/(main)/(tabs)/mall');
        break;
      case 'rewards':
        setGlobalLastActiveTab('rewards');
        if (onSelectTab) onSelectTab('rewards');
        else router.push('/(main)/(tabs)/rewards');
        break;
      case 'add-card':
        if (onToggleAddCard) {
          onToggleAddCard(true);
        } else {
          router.push('/(main)/add-card');
        }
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
      showBottomNav={!onSelectTab}
      isActive={isActive}
      isAddCardOpen={isAddCardOpen}
      onToggleAddCard={onToggleAddCard}
    />
  );
}

export default React.memo(HomeRoute);
