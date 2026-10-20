import { useRouter } from 'expo-router';
import React from 'react';
import PayScreen from '../../../screens/PayScreen';
import { setGlobalLastActiveTab } from '../../../utils/activeTabState';

export default function PayRoute({
  onSelectTab,
  isActive = false,
  action,
  onClearAction,
}: {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  action?: string | null;
  onClearAction?: () => void;
}) {
  const router = useRouter();

  const handleNavigate = (screen: string, data?: any) => {
    if (['home', 'pay', 'mall', 'rewards', 'profile'].includes(screen)) {
      if (onSelectTab) onSelectTab(screen);
      else router.push(`/(main)/(tabs)/${screen}` as any);
      return;
    }
    if (screen === 'payment-options') {
      setGlobalLastActiveTab('pay');
      router.push({ pathname: '/(main)/payment-options', params: { from: 'pay', ...data } } as any);
      return;
    }
    router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
  };

  return (
    <PayScreen
      onNavigate={handleNavigate}
      onBack={() => (onSelectTab ? onSelectTab('home') : router.back())}
      isActive={isActive}
      action={action}
      onClearAction={onClearAction}
    />
  );
}
