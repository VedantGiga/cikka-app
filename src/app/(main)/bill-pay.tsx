import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';
import type { BillpayRedirectTo } from '@/api/billpay';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;

/**
 * Setu BillPay webview. Params: category? (app category name, e.g. "Electricity"),
 * billerId?, redirectTo? ('transactions' | 'disputes'), title?.
 */
export default function BillPayRoute() {
  const params = useLocalSearchParams<{
    category?: string;
    billerId?: string;
    redirectTo?: string;
    title?: string;
    transactionRef?: string;
    cardId?: string;
    mobileNumber?: string;
    last4?: string;
    targetBankName?: string;
    autoPayAmount?: string;
    autoFetchToQR?: string;
  }>();
  const redirect = one(params.redirectTo);
  const redirectTo: BillpayRedirectTo | undefined =
    redirect === 'transactions' || redirect === 'disputes' ? redirect : undefined;

  return (
    <BillpayWebviewRoute
      category={one(params.category)}
      billerId={one(params.billerId)}
      redirectTo={redirectTo}
      transactionRef={one(params.transactionRef)}
      title={one(params.title) || (redirectTo === 'disputes' ? 'Dispute Center' : redirectTo === 'transactions' ? 'Bill payments' : 'Pay bills')}
      cardId={one(params.cardId)}
      mobileNumber={one(params.mobileNumber)}
      last4={one(params.last4)}
      targetBankName={one(params.targetBankName)}
      autoPayAmount={one(params.autoPayAmount)}
      autoFetchToQR={one(params.autoFetchToQR) === 'true'}
    />
  );
}
