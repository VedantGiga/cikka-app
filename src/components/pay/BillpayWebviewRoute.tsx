import type { BillpayRedirectTo } from '@/api/billpay';
import { getSetuCategoryName } from '@/constants/billpayCategories';
import BillpayWebviewScreen from '@/screens/BillpayWebviewScreen';
import { setGlobalLastActiveTab } from '@/utils/activeTabState';
import { notifyBillpayClosed } from '@/utils/billpayEvents';
import { handleMainNavigate, navigateToMainTab } from '@/utils/mainNavigation';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';

export interface BillpayWebviewRouteProps {
  /** App category name as used by the Pay tab tiles (e.g. "Electricity"); mapped to Setu's name */
  category?: string;
  title?: string;
  billerId?: string;
  redirectTo?: BillpayRedirectTo;
  transactionRef?: string;
}

/**
 * Shared expo-router wrapper for every bill-pay route (bill-pay and the per-category
 * routes such as electricity, dth...): opens Setu's pre-built BillPay screens.
 */
export default function BillpayWebviewRoute({
  category,
  title,
  billerId,
  redirectTo,
  transactionRef,
}: BillpayWebviewRouteProps) {
  const router = useRouter();

  const handleClose = useCallback(() => {
    // A payment or complaint may have happened inside Setu: let history screens refresh.
    notifyBillpayClosed();
    setGlobalLastActiveTab('pay');
    navigateToMainTab(router, 'pay');
  }, [router]);

  const handleNavigate = useCallback(
    (screen: string, data?: any) => {
      if (screen === 'auth') {
        router.replace('/(auth)/mobile' as any);
      } else {
        handleMainNavigate(router, screen, data);
      }
    },
    [router]
  );

  return (
    <BillpayWebviewScreen
      title={title || category || 'Pay bills'}
      setuCategory={getSetuCategoryName(category || title)}
      billerId={billerId}
      redirectTo={redirectTo}
      transactionRef={transactionRef}
      onClose={handleClose}
      onNavigate={handleNavigate}
    />
  );
}
