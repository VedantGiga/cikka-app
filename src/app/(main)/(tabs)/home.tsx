import { useRouter } from 'expo-router';
import React from 'react';
import HomeScreen from '../../../screens/HomeScreen';

export default function HomeRoute({
  onSelectTab,
  isActive = true,
  isAddCardOpen,
  onToggleAddCard,
}: {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  isAddCardOpen?: boolean;
  onToggleAddCard?: (isOpen: boolean) => void;
}) {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    switch (screen) {
      case 'notifications':
        router.push('/(main)/notifications');
        break;
      case 'profile':
        if (onSelectTab) onSelectTab('profile');
        else router.push('/(main)/profile');
        break;
      case 'wallet':
        router.push('/(main)/wallet');
        break;
      case 'pay':
        if (onSelectTab) onSelectTab('pay');
        else router.push('/(main)/(tabs)/pay');
        break;
      case 'mall':
        if (onSelectTab) onSelectTab('mall');
        else router.push('/(main)/(tabs)/mall');
        break;
      case 'rewards':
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
      default:
        router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
        break;
    }
  };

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
