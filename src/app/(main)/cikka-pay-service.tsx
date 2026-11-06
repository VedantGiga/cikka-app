import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;

// Fallback for Pay tab services without their own route: opens Setu's BillPay screens.
export default function CikkaPayServiceRoute() {
  const params = useLocalSearchParams<{ category?: string; title?: string }>();
  const category = one(params.category);
  return <BillpayWebviewRoute category={category} title={one(params.title) || category} />;
}
