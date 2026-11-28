import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;

// Fallback for Pay tab services without their own route: opens Setu's BillPay screens.
export default function CikkaPayServiceRoute() {
  const params = useLocalSearchParams<{
    category?: string;
    title?: string;
    billerId?: string;
    serviceId?: string;
    targetBankName?: string;
  }>();
  const category = one(params.category);
  const title = one(params.title);
  const billerId = one(params.billerId);
  const targetBankName = one(params.targetBankName);

  return (
    <BillpayWebviewRoute
      category={category}
      title={title || category}
      billerId={billerId}
      targetBankName={targetBankName}
    />
  );
}
