import { useFocusEffect, useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import MallScreen from '../../../screens/MallScreen';
import { isMainTab, setGlobalLastActiveTab } from '../../../utils/activeTabState';
import { navigateToMainTab, resetPushGuard, shouldAllowPush } from '../../../utils/mainNavigation';

interface MallRouteProps {
  onSelectTab?: (tab: string) => void;
  isActive?: boolean;
  routeData?: any;
  onClearRouteData?: () => void;
}

function MallRoute({
  onSelectTab,
  isActive = true,
  routeData,
}: MallRouteProps) {
  const router = useRouter();
  const segments = useSegments();
  const params = useLocalSearchParams();
  const isTabsTop = Array.isArray(segments) && (segments as string[]).includes('(tabs)');
  const isTabsTopRef = useRef(isTabsTop);
  isTabsTopRef.current = isTabsTop;

  useFocusEffect(
    useCallback(() => {
      resetPushGuard();
    }, [])
  );

  useEffect(() => {
    if (isActive) {
      setGlobalLastActiveTab('mall');
    }
  }, [isActive]);

  const mergedData = useMemo(
    () => (routeData && typeof routeData === 'object' ? { ...params, ...routeData } : params),
    [params, routeData]
  );

  const handleNavigate = useCallback((screen: string, data?: any) => {
    if (isMainTab(screen)) {
      setGlobalLastActiveTab(screen, data);
      if (onSelectTab) {
        onSelectTab(screen);
      } else {
        navigateToMainTab(router, screen, data);
      }
      return;
    }
    if (!isTabsTopRef.current) {
      return;
    }

    const pushKey = data && typeof data === 'object'
      ? `${screen}:${(data as any).id || (data as any).category || (data as any).slug || ''}`
      : screen;
    if (!shouldAllowPush(pushKey)) {
      return;
    }

    switch (screen) {
      case 'cart':
      case 'mall-cart':
        setGlobalLastActiveTab('mall');
        router.push({ pathname: '/(main)/cart' as any, params: { from: 'mall' } } as any);
        break;
      case 'favorites':
      case 'favourites':
      case 'wishlist':
        setGlobalLastActiveTab('mall');
        router.push({ pathname: '/(main)/mall-category' as any, params: { category: 'wishlist' } } as any);
        break;
      case 'orders':
      case 'track-order':
        router.push('/(main)/orders' as any);
        break;
      case 'mall-categories':
        setGlobalLastActiveTab('mall');
        router.push('/(main)/mall-categories' as any);
        break;
      case 'mall-category': {
        const cleanParams: Record<string, any> = {};
        if (data && typeof data === 'object') {
          for (const [k, v] of Object.entries(data)) {
            if (v !== undefined && v !== null && v !== 'undefined' && v !== 'null') {
              if (Array.isArray(v)) {
                cleanParams[k] = JSON.stringify(v);
              } else {
                cleanParams[k] = String(v);
              }
            }
          }
        }
        router.push({ pathname: '/(main)/mall-category' as any, params: cleanParams } as any);
        break;
      }
      case 'mall-product':
        router.push({ pathname: '/(main)/mall-product' as any, params: data } as any);
        break;
      case 'mall-checkout':
        router.push({ pathname: '/(main)/mall-checkout' as any, params: data } as any);
        break;
      default:
        break;
    }
  }, [onSelectTab, router]);

  const handleBack = useCallback(() => {
    setGlobalLastActiveTab('home');
    if (onSelectTab) {
      onSelectTab('home');
    } else {
      navigateToMainTab(router, 'home');
    }
  }, [onSelectTab, router]);

  return (
    <MallScreen
      onNavigate={handleNavigate}
      onSelectTab={onSelectTab}
      onBack={handleBack}
      isActive={isActive}
      data={mergedData}
    />
  );
}

export default React.memo(MallRoute);
