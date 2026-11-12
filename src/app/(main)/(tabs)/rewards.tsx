import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import RewardsScreen from '../../../screens/RewardsScreen';
import { isMainTab, setGlobalLastActiveTab } from '../../../utils/activeTabState';
import { navigateToMainTab } from '../../../utils/mainNavigation';

interface RewardsRouteProps {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  action?: string | null;
  onClearAction?: () => void;
  routeData?: any;
  onClearRouteData?: () => void;
}

function RewardsRoute({
  onSelectTab,
  isActive = true,
  action,
  onClearAction,
  routeData,
  onClearRouteData: _onClearRouteData,
}: RewardsRouteProps) {
  const router = useRouter();
  const { tab: paramTab, brandId: paramBrandId } = useLocalSearchParams<{ tab?: string; brandId?: string }>();

  const normalizeTab = (raw?: string | null): 'real' | 'coupons' | undefined => {
    if (!raw) return undefined;
    if (raw === 'real' || raw === 'products' || raw === 'real-products') return 'real';
    if (raw === 'coupons') return 'coupons';
    return undefined;
  };

  const initialTab = normalizeTab(action) || normalizeTab(paramTab) || 'coupons';
  const [currentTab, setCurrentTab] = React.useState<'real' | 'coupons'>(initialTab);

  React.useEffect(() => {
    const target = normalizeTab(action);
    if (target) {
      setCurrentTab(target);
      onClearAction?.();
    }
  }, [action, onClearAction]);

  React.useEffect(() => {
    const target = normalizeTab(paramTab);
    if (target) {
      setCurrentTab(target);
    }
  }, [paramTab]);

  const handleNavigate = useCallback((screen: string, data?: any) => {
    switch (screen) {
      case 'coupon-detail':
        router.push({
          pathname: '/(main)/coupon-detail',
          params: data ? { ...data } : {},
        });
        break;
      case 'reward-product':
        router.push({
          pathname: '/(main)/reward-product',
          params: data?.item
            ? { ...data, item: typeof data.item === 'string' ? data.item : JSON.stringify(data.item) }
            : (data || {}),
        });
        break;
      case 'reward-cart':
        router.push('/(main)/reward-cart');
        break;
      default:
        if (isMainTab(screen)) {
          setGlobalLastActiveTab(screen, data);
          if (onSelectTab) onSelectTab(screen);
          else navigateToMainTab(router, screen, data);
        } else {
          router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
        }
        break;
    }
  }, [onSelectTab, router]);

  const handleBack = useCallback(() => {
    setGlobalLastActiveTab('home');
    if (onSelectTab) onSelectTab('home');
    else navigateToMainTab(router, 'home');
  }, [onSelectTab, router]);

  const routeTab = typeof routeData?.tab === 'string' && routeData.tab ? routeData.tab : undefined;
  const routeBrandId = typeof routeData?.brandId === 'string' && routeData.brandId ? routeData.brandId : undefined;
  const screenData = useMemo(
    () => ({
      ...(routeData || {}),
      tab: routeTab || currentTab,
      ...(routeBrandId || paramBrandId ? { brandId: routeBrandId || paramBrandId } : {}),
    }),
    [routeData, routeTab, currentTab, routeBrandId, paramBrandId]
  );

  return (
    <RewardsScreen
      data={screenData}
      isActive={isActive}
      onNavigate={handleNavigate}
      onBack={handleBack}
    />
  );
}

export default React.memo(RewardsRoute);
