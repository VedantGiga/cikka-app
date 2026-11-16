import React from 'react';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

// Opens Setu's pre-built BillPay screens pre-filtered to Mobile Postpaid category.
export default function MobilePostpaidRoute() {
  return <BillpayWebviewRoute category="Mobile Postpaid" title="Mobile Postpaid" />;
}

