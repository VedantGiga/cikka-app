/**
 * Mapping between Cikka Bank IDs (from BankPickerModal / CIKKA_BANKS)
 * and NPCI Bharat Connect / Setu BBPS Biller IDs for Credit Card bill payment.
 */

export interface BankBillerMeta {
  billerId: string;
  name: string;
  paramName: string;
  paramKey: string;
}

export const BANK_BILLER_MAP: Record<string, BankBillerMeta> = {
  hdfc: {
    billerId: 'HDFC00000CC001',
    name: 'HDFC Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  sbi: {
    billerId: 'SBIC00000CC001',
    name: 'SBI Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  icici: {
    billerId: 'ICIC00000CC001',
    name: 'ICICI Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  axis: {
    billerId: 'AXIS00000CC001',
    name: 'Axis Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  kotak: {
    billerId: 'KOTK00000CC001',
    name: 'Kotak Mahindra Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  idfc: {
    billerId: 'IDFB00000CC001',
    name: 'IDFC FIRST Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  bob: {
    billerId: 'BARB00000CC001',
    name: 'BOB Financial (Bank of Baroda Credit Card)',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  rbl: {
    billerId: 'RATN00000CC001',
    name: 'RBL Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  indusind: {
    billerId: 'INDB00000CC001',
    name: 'IndusInd Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  au: {
    billerId: 'AUBL00000CC001',
    name: 'AU Small Finance Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  yes: {
    billerId: 'YESB00000CC001',
    name: 'YES Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  canara: {
    billerId: 'CNRB00000CC001',
    name: 'Canara Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  pnb: {
    billerId: 'PUNB00000CC001',
    name: 'Punjab National Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  federal: {
    billerId: 'FDRL00000CC001',
    name: 'Federal Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  union: {
    billerId: 'UBIN00000CC001',
    name: 'Union Bank of India Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  boi: {
    billerId: 'BKID00000CC001',
    name: 'Bank of India Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  amex: {
    billerId: 'AMEX00000CC001',
    name: 'American Express Credit Card',
    paramName: 'Card Number',
    paramKey: 'last4',
  },
  hsbc: {
    billerId: 'HSBC00000CC001',
    name: 'HSBC Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  scb: {
    billerId: 'SCBL00000CC001',
    name: 'Standard Chartered Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
  sib: {
    billerId: 'SIBL00000CC001',
    name: 'South Indian Bank Credit Card',
    paramName: 'Last 4 Digits',
    paramKey: 'last4',
  },
};

export const getBillerForBank = (bankId: string): BankBillerMeta => {
  const normalized = (bankId || '').toLowerCase().trim();
  return (
    BANK_BILLER_MAP[normalized] || {
      billerId: 'HDFC00000CC001',
      name: 'Credit Card Bill',
      paramName: 'Last 4 Digits',
      paramKey: 'last4',
    }
  );
};

