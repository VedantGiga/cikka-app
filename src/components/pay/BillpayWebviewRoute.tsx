import type { BillpayRedirectTo } from '@/api/billpay';
import { getSetuCategoryName } from '@/constants/billpayCategories';
import BillpayWebviewScreen from '@/screens/BillpayWebviewScreen';
import { setGlobalLastActiveTab } from '@/utils/activeTabState';
import { notifyBillpayClosed } from '@/utils/billpayEvents';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';

export interface BillpayWebviewRouteProps {
  /** App category name as used by the Pay tab tiles (e.g. "Electricity"); mapped to Setu's name */
  category?: string;
  title?: string;
  billerId?: string;
  redirectTo?: BillpayRedirectTo;
}

/**
 * Shared expo-router wrapper for every bill-pay route (bill-pay and the per-category
 * routes such as electricity, dth...): opens Setu's pre-built BillPay screens.
 */
export default function BillpayWebviewRoute({ category, title, billerId, redirectTo }: BillpayWebviewRouteProps) {
  const router = useRouter();

  const handleClose = useCallback(() => {
    // A payment or complaint may have happened inside Setu: let history screens refresh.
    notifyBillpayClosed();
    setGlobalLastActiveTab('pay');
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/(tabs)/pay' as any);
    }
  }, [router]);

  const handleNavigate = useCallback(
    (screen: string, data?: any) => {
      if (screen === 'auth') {
        router.replace('/(auth)/mobile' as any);
      } else if (['home', 'pay', 'mall', 'rewards', 'profile'].includes(screen)) {
        setGlobalLastActiveTab(screen);
        router.replace(`/(main)/(tabs)/${screen}` as any);
      } else {
        router.push({ pathname: `/(main)/${screen}` as any, params: data } as any);
      }
    },
    [router]
  );

  return (
    <BillpayWebviewScreen
      title={title || category || 'Pay bills'}
      setuCategory={getSetuCategoryName(category)}
      billerId={billerId}
      redirectTo={redirectTo}
      onClose={handleClose}
      onNavigate={handleNavigate}
    />
  );
}
