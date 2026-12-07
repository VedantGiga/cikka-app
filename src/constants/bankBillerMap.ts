/**
 * Mapping between Cikka Bank IDs (from BankPickerModal / CIKKA_BANKS)
 * and NPCI Bharat Connect / Setu BBPS Biller IDs for Credit Card bill payment.
 * Verified against Setu live production COU Credit Card biller database.
 */

export interface BankBillerMeta {
  billerId: string;
  name: string;
  mobileParamName: string;
  cardParamName: string;
  paramName: string; // legacy compatibility
  paramKey: string;
}

const entry = (
  billerId: string,
  name: string,
  mobileParamName: string,
  cardParamName: string
): BankBillerMeta => ({
  billerId,
  name,
  mobileParamName,
  cardParamName,
  paramName: cardParamName,
  paramKey: 'last4',
});

export const BANK_BILLER_MAP: Record<string, BankBillerMeta> = {
  hdfc: entry('HDFC00000NATW1', 'HDFC Credit Card', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
  hdfc_pixel: entry('HDFC00000NATBH', 'HDFC Bank Pixel Credit Card', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
  sbi: entry('SBIC00000NATDN', 'SBI Card', 'Mobile Number', 'Last 4 digit of primary credit card number'),
  icici: entry('ICIC00000NATSI', 'ICICI Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  axis: entry('AXIS00000NATKF', 'Axis Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  idfc: entry('IDFC00000NATFQ', 'IDFC FIRST Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
  kotak: entry('KOTA00000NATED', 'Kotak Mahindra Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  rbl: entry('RBLB00000NATN3', 'RBL Bank Credit Card', 'Registered Mobile Number', 'Last 4 digit of Primary Credit Card Number'),
  bob: entry('BANK00000NATKB', 'BoB Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  yes: entry('YESB00000NAT8U', 'YES Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
  indusind: entry('INDU00000NATL1', 'IndusInd Credit Card', 'Registered Mobile Number', 'Last 4 digits of primary creditcard'),
  federal: entry('FEDE00000NATDL', 'Federal Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card'),
  canara: entry('CANA00000NATDO', 'Canara Credit Card', 'Mobile number', 'Last 4 Digits Of Credit Card'),
  au: entry('AUBA00000NAT3Q', 'AU Bank Credit Card', 'Registered Mobile No', 'Last 4 Digits of Credit Card'),
  pnb: entry('PUNJ00000NATEY', 'Punjab National Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  hsbc: entry('HSBC00000NAT4M', 'HSBC Credit Card', 'Registered Mobile Number', 'Last 4 Digit of Primary Credit Card Number'),
  sbm: entry('SBMB00000NATX5', 'SBM Bank India Limited', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
  union: entry('UNIO00000NATG9', 'Union Bank of India Credit Card', 'Mobile Number', 'Last 4 Digits of Primary Credit Card'),
  dbs: entry('DBSB00000NATPR', 'DBS Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
  indian: entry('INDI00000NATFA', 'Indian Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  iob: entry('IOBC00000NATI3', 'IOB Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  csb_one: entry('CSBO00026NATWL', 'CSB One Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  boi: entry('BANK00026NATRG', 'Bank of India Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  idbi: entry('IDBI00000NAT7G', 'IDBI Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Credit Card Number'),
  bandhan: entry('BAND00010NATWS', 'Bandhan Bank Credit Card', 'Registered Mobile Number', 'Last 4 digits of Primary Credit Card Number'),
};

// Sort keys longest-first so compound keys (e.g. hdfc_pixel, csb_one) match before base prefixes
const SORTED_BANK_KEYS = Object.keys(BANK_BILLER_MAP).sort((a, b) => b.length - a.length);

export const getBillerForBank = (bankId: string): BankBillerMeta => {
  const normalized = (bankId || '').toLowerCase().trim();
  if (BANK_BILLER_MAP[normalized]) {
    return BANK_BILLER_MAP[normalized];
  }

  // Exact biller name or billerId match first
  const byNameOrId = Object.values(BANK_BILLER_MAP).find(
    (m) => m.name.toLowerCase() === normalized || m.billerId.toLowerCase() === normalized
  );
  if (byNameOrId) return byNameOrId;

  // Common display-name aliases (most specific first)
  if (normalized.includes('pixel')) return BANK_BILLER_MAP.hdfc_pixel;
  if (normalized.includes('csb')) return BANK_BILLER_MAP.csb_one;
  if (normalized.includes('bank of baroda') || normalized.includes('bobcard')) return BANK_BILLER_MAP.bob;
  if (normalized.includes('indian overseas') || normalized.includes('iob')) return BANK_BILLER_MAP.iob;
  if (normalized.includes('bank of india')) return BANK_BILLER_MAP.boi;

  const matchedKey = SORTED_BANK_KEYS.find((key) => normalized.includes(key));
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
