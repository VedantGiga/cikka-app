import React from 'react';
import BillpayWebviewRoute from '@/components/pay/BillpayWebviewRoute';

// Opens Setu's pre-built BillPay screens pre-filtered to this category.
export default function GstPaymentRoute() {
  return <BillpayWebviewRoute category="GST Payment" title="GST Payment" />;
}
