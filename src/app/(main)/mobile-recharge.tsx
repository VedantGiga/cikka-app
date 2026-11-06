import React from 'react';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

// Opens Setu's pre-built BillPay screens pre-filtered to this category.
export default function MobileRechargeRoute() {
  return <BillpayWebviewRoute category="Mobile Recharge" title="Mobile Recharge" />;
}
