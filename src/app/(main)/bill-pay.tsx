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
  const params = useLocalSearchParams<{ category?: string; billerId?: string; redirectTo?: string; title?: string }>();
  const redirect = one(params.redirectTo);
  const redirectTo: BillpayRedirectTo | undefined =
    redirect === 'transactions' || redirect === 'disputes' ? redirect : undefined;

  return (
    <BillpayWebviewRoute
      category={one(params.category)}
      billerId={one(params.billerId)}
      redirectTo={redirectTo}
      title={one(params.title) || (redirectTo === 'disputes' ? 'Complaints' : redirectTo === 'transactions' ? 'Bill payments' : 'Pay bills')}
    />
  );
}
