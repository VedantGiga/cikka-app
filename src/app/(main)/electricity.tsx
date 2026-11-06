import React from 'react';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

// Opens Setu's pre-built BillPay screens pre-filtered to this category.
export default function ElectricityRoute() {
  return <BillpayWebviewRoute category="Electricity" title="Electricity Bill" />;
}
