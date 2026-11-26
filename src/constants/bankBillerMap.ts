/**
 * Mapping between Cikka Bank IDs (from BankPickerModal / CIKKA_BANKS)
 * and NPCI Bharat Connect / Setu BBPS Biller IDs for Credit Card bill payment.
 * Verified with Setu live production COU biller database.
 */

export interface BankBillerMeta {
  billerId: string;
  name: string;
  mobileParamName: string;
  cardParamName: string;
  paramName: string; // legacy compatibility
  paramKey: string;
}

export const BANK_BILLER_MAP: Record<string, BankBillerMeta> = {
  hdfc: {
    billerId: 'HDFC00000NATW1',
    name: 'HDFC Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Primary Credit Card Number',
    paramName: 'Last 4 digits of Primary Credit Card Number',
    paramKey: 'last4',
  },
  sbi: {
    billerId: 'SBIC00000NATDN',
    name: 'SBI Card',
    mobileParamName: 'Mobile Number',
    cardParamName: 'Last 4 digit of primary credit card number',
    paramName: 'Last 4 digit of primary credit card number',
    paramKey: 'last4',
  },
  icici: {
    billerId: 'ICIC00000NATSI',
    name: 'ICICI Credit card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
  axis: {
    billerId: 'AXIS00000NATKF',
    name: 'Axis Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
  kotak: {
    billerId: 'KOTA00000NATED',
    name: 'Kotak Mahindra Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
  idfc: {
    billerId: 'IDFC00000NATFQ',
    name: 'IDFC FIRST Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Primary Credit Card Number',
    paramName: 'Last 4 digits of Primary Credit Card Number',
    paramKey: 'last4',
  },
  bob: {
    billerId: 'BANK00000NATKB',
    name: 'BoB Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
  rbl: {
    billerId: 'RBLB00000NATN3',
    name: 'RBL Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digit of Primary Credit Card Number',
    paramName: 'Last 4 digit of Primary Credit Card Number',
    paramKey: 'last4',
  },
  indusind: {
    billerId: 'INDU00000NATL1',
    name: 'IndusInd Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of primary creditcard',
    paramName: 'Last 4 digits of primary creditcard',
    paramKey: 'last4',
  },
  au: {
    billerId: 'AUBA00000NAT3Q',
    name: 'AU Bank Credit Card',
    mobileParamName: 'Registered Mobile No',
    cardParamName: 'Last 4 Digits of Credit Card',
    paramName: 'Last 4 Digits of Credit Card',
    paramKey: 'last4',
  },
  federal: {
    billerId: 'FEDE00000NATDL',
    name: 'Federal Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card',
    paramName: 'Last 4 digits of Credit Card',
    paramKey: 'last4',
  },
  yes: {
    billerId: 'YESB00000NAT8U',
    name: 'Yes Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Primary Credit Card Number',
    paramName: 'Last 4 digits of Primary Credit Card Number',
    paramKey: 'last4',
  },
  hsbc: {
    billerId: 'HSBC00000NAT4M',
    name: 'HSBC Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 Digit of Primary Credit Card Number',
    paramName: 'Last 4 Digit of Primary Credit Card Number',
    paramKey: 'last4',
  },
  canara: {
    billerId: 'CANA00000NATDO',
    name: 'Canara Credit Card',
    mobileParamName: 'Mobile number',
    cardParamName: 'Last 4 Digits Of Credit Card',
    paramName: 'Last 4 Digits Of Credit Card',
    paramKey: 'last4',
  },
  pnb: {
    billerId: 'PUNJ00000NATEY',
    name: 'Punjab National Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
  union: {
    billerId: 'UNIO00000NATG9',
    name: 'Union Bank of India Credit Card',
    mobileParamName: 'Mobile Number',
    cardParamName: 'Last 4 Digits of Primary Credit Card',
    paramName: 'Last 4 Digits of Primary Credit Card',
    paramKey: 'last4',
  },
  boi: {
    billerId: 'BANK00026NATRG',
    name: 'Bank of India Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
  slice: {
    billerId: 'SLIC00016NAT9L',
    name: 'SLICE Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'last 4 digits of card',
    paramName: 'last 4 digits of card',
    paramKey: 'last4',
  },
  sib: {
    billerId: 'SOUT00000NAT68',
    name: 'SIB One Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Primary Credit Card Number',
    paramName: 'Last 4 digits of Primary Credit Card Number',
    paramKey: 'last4',
  },
  bandhan: {
    billerId: 'BAND00010NATWS',
    name: 'Bandhan Bank Credit Card',
    mobileParamName: 'Registered Mobile Number',
    cardParamName: 'Last 4 digits of Primary Credit Card Number',
    paramName: 'Last 4 digits of Primary Credit Card Number',
    paramKey: 'last4',
  },
  dbs: {
    billerId: 'DBSB00000NATPR',
    name: 'DBS Bank Credit Card',
    mobileParamName: 'Mobile Number',
    cardParamName: 'Last 4 digits of Credit Card Number',
    paramName: 'Last 4 digits of Credit Card Number',
    paramKey: 'last4',
  },
};

export const getBillerForBank = (bankId: string): BankBillerMeta => {
  const normalized = (bankId || '').toLowerCase().trim();
  const matchedKey =
    BANK_BILLER_MAP[normalized]
      ? normalized
      : Object.keys(BANK_BILLER_MAP).find((key) => normalized.includes(key));
  return (
    (matchedKey ? BANK_BILLER_MAP[matchedKey] : undefined) || {
      billerId: 'HDFC00000NATW1',
      name: 'Credit Card Bill',
      mobileParamName: 'Registered Mobile Number',
      cardParamName: 'Last 4 digits of Primary Credit Card Number',
      paramName: 'Last 4 digits of Primary Credit Card Number',
      paramKey: 'last4',
    }
  );
};

export const getCardBillParams = (
  bankIdOrBillerId: string,
  mobile: string,
  last4: string
): { name: string; value: string }[] => {
  const meta =
    Object.values(BANK_BILLER_MAP).find((m) => m.billerId === bankIdOrBillerId) ||
    getBillerForBank(bankIdOrBillerId);

  const cleanPhone = (mobile || '').replace(/\D/g, '').slice(-10);
  const cleanLast4 = (last4 || '').replace(/\D/g, '').slice(-4);

  const params: { name: string; value: string }[] = [];
  if (cleanPhone) {
    params.push({ name: meta.mobileParamName, value: cleanPhone });
  }
  if (cleanLast4) {
    params.push({ name: meta.cardParamName, value: cleanLast4 });
  }
  return params;
};
