import type { BillpayRedirectTo } from '@/api/billpay';
import { getSetuCategoryName } from '@/constants/billpayCategories';
import BillpayWebviewScreen from '@/screens/BillpayWebviewScreen';
import { setGlobalLastActiveTab } from '@/utils/activeTabState';
import { notifyBillpayClosed } from '@/utils/billpayEvents';
import { exitFlowToMainTab, handleMainNavigate } from '@/utils/mainNavigation';
import { useRouter } from 'expo-router';
import React, { useCallback } from 'react';

export interface BillpayWebviewRouteProps {
  /** App category name as used by the Pay tab tiles (e.g. "Electricity"); mapped to Setu's name */
  category?: string;
  title?: string;
  billerId?: string;
  redirectTo?: BillpayRedirectTo;
  transactionRef?: string;
  cardId?: string;
  mobileNumber?: string;
  last4?: string;
  targetBankName?: string;
  autoPayAmount?: string;
  autoFetchToQR?: boolean;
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
  cardId,
  mobileNumber,
  last4,
  targetBankName,
  autoPayAmount,
  autoFetchToQR,
}: BillpayWebviewRouteProps) {
  const router = useRouter();

  const handleClose = useCallback(() => {
    // A payment or complaint may have happened inside Setu: let history screens refresh.
    notifyBillpayClosed();
    // Switch the tabs layout to Pay NOW, while this (white) screen still covers it, so the Pay tab
    // is already drawn underneath. Popping straight away revealed an empty dark layer for a moment.
    setGlobalLastActiveTab('pay');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => exitFlowToMainTab(router, 'pay'), 40);
      });
    });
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
      cardId={cardId}
      mobileNumber={mobileNumber}
      last4={last4}
      targetBankName={targetBankName}
      autoPayAmount={autoPayAmount}
      autoFetchToQR={autoFetchToQR}
      onClose={handleClose}
      onNavigate={handleNavigate}
    />
  );
}
