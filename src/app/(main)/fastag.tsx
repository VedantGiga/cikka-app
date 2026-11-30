import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;

// Opens Setu's pre-built BillPay screens pre-filtered to this category or specific biller.
export default function FastagRoute() {
  const params = useLocalSearchParams<{
    title?: string;
    billerId?: string;
    targetBankName?: string;
  }>();
  return (
    <BillpayWebviewRoute
      category="FASTag"
      title={one(params.title) || 'FASTag Recharge'}
      billerId={one(params.billerId)}
      targetBankName={one(params.targetBankName)}
    />
  );
}
