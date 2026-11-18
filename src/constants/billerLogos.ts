import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';

export { BANK_IMAGE_MAP };

export const BILLER_IMAGE_MAP: Record<string, any> = {
  tatapower: require('../../assets/images/billers/tatapower.png'),
  torrentpower: require('../../assets/images/billers/torrent-power.png'),
  bharatconnect: require('../../assets/images/billers/bharat-connect.jpg'),
  lic: require('../../assets/images/billers/lic.png'),
  airtel: require('../../assets/images/billers/airtel.png'),
  adani: require('../../assets/images/billers/adani.png'),
  act: require('../../assets/images/billers/act.png'),
  jio: require('../../assets/images/billers/jio.png'),
  vi: require('../../assets/images/billers/vi.png'),
  fastag: require('../../assets/images/billers/fastag.png'),
  bbps: require('../../assets/images/billers/bbps.png'),
};

export const OTT_IMAGE_MAP: Record<string, any> = {
  amazonPrime: require('../../assets/images/ott/amazon-prime.jpg'),
  jioHotstar: require('../../assets/images/ott/jio-hotstar.jpg'),
  sonyLiv: require('../../assets/images/ott/sony-liv.jpg'),
  zee5: require('../../assets/images/ott/zee5.jpg'),
};

export const BRAND_IMAGE_MAP: Record<string, any> = {
  apple: require('../../assets/images/brands/apple.png'),
  dyson: require('../../assets/images/brands/dyson.png'),
  taj: require('../../assets/images/brands/taj.png'),
  emirates: require('../../assets/images/brands/emirates.png'),
  upi: require('../../assets/images/brands/upi.png'),
  cikka: require('../../assets/images/cikka-logo.png'),
  coin: require('../../assets/images/ci-coin.png'),
};

/**
 * Returns the authentic brand/bank/product logo image source (never generic SVGs)
 * for any bank, product, voucher, or biller agent name and category.
 */
export const getBankOrBillerLogo = (name?: string, category?: string): any => {
  const n = (name || '').toLowerCase();
  const cat = (category || '').toLowerCase();

  // 1. Bank Credit Cards & Accounts
  if (n.includes('hdfc') || n.includes('infinia') || n.includes('regalia') || n.includes('millennia') || n.includes('diners')) return BANK_IMAGE_MAP.hdfc;
  if (n.includes('icici') || n.includes('sapphiro') || n.includes('emeralde') || n.includes('rubyx') || n.includes('coral')) return BANK_IMAGE_MAP.icici;
  if (n.includes('axis') || n.includes('magnus') || n.includes('atlas') || n.includes('myzone')) return BANK_IMAGE_MAP.axis;
  if (n.includes('standard chartered') || n.includes('scb') || n.includes('stan')) return BANK_IMAGE_MAP.scb;
  if (n.includes('sbi') || n.includes('state bank') || n.includes('aurum') || n.includes('simplyclick')) return BANK_IMAGE_MAP.sbi;
  if (n.includes('kotak') || n.includes('white reserve')) return BANK_IMAGE_MAP.kotak;
  if (n.includes('idfc') || n.includes('first wealth')) return BANK_IMAGE_MAP.idfc;
  if (n.includes('rbl')) return BANK_IMAGE_MAP.rbl;
  if (n.includes('indusind') || n.includes('pinnacle')) return BANK_IMAGE_MAP.indusind;
  if (n.includes('yes bank') || n.includes('yes marquee') || n.includes('yes ') || n === 'yes') return BANK_IMAGE_MAP.yes;
  if (n.includes('federal')) return BANK_IMAGE_MAP.federal;
  if (n.includes('baroda') || n.includes('bob')) return BANK_IMAGE_MAP.bob;
  if (n.includes('canara')) return BANK_IMAGE_MAP.canara;
  if (n.includes('union')) return BANK_IMAGE_MAP.union;
  if (n.includes('pnb') || n.includes('punjab')) return BANK_IMAGE_MAP.pnb;
  if (n.includes('boi') || n.includes('bank of india')) return BANK_IMAGE_MAP.boi;
  if (n.includes('amex') || n.includes('american express') || n.includes('centurion') || n.includes('platinum travel')) return BANK_IMAGE_MAP.amex;
  if (n.includes('hsbc')) return BANK_IMAGE_MAP.hsbc;
  if (n.includes('au small') || n.includes('au bank') || n.includes('au ')) return BANK_IMAGE_MAP.au;
  if (n.includes('sib') || n.includes('south indian')) return BANK_IMAGE_MAP.sib;

  // 2. Products, Luxury Mall Brands & Vouchers
  if (n.includes('apple') || n.includes('iphone') || n.includes('macbook') || n.includes('airpods')) return BRAND_IMAGE_MAP.apple;
  if (n.includes('dyson') || n.includes('airwrap')) return BRAND_IMAGE_MAP.dyson;
  if (n.includes('taj') || n.includes('ihcl') || n.includes('vivanta')) return BRAND_IMAGE_MAP.taj;
  if (n.includes('emirates') || n.includes('airline') || n.includes('flight')) return BRAND_IMAGE_MAP.emirates;
  if (n.includes('upi') || n.includes('p2m') || n.includes('scan & pay') || cat.includes('upi')) return BRAND_IMAGE_MAP.upi;

  // 3. Cikka Loyalty, Refund & Bonus Programs
  if (n.includes('cikka') || n.includes('welcome') || n.includes('onboarding') || n.includes('cancellation') || n.includes('restor')) return BRAND_IMAGE_MAP.cikka;
  if (n.includes('pro annual') || n.includes('milestone') || n.includes('bonus') || n.includes('accelerator')) return BRAND_IMAGE_MAP.coin;

  // 4. Bills Agents / Utilities / Telecom / Broadband / Gas / Insurance / OTT
  if (n.includes('amazon') || n.includes('prime')) return OTT_IMAGE_MAP.amazonPrime;
  if (n.includes('hotstar') || n.includes('disney') || (n.includes('jio') && n.includes('hotstar'))) return OTT_IMAGE_MAP.jioHotstar;
  if (n.includes('sony') || n.includes('liv')) return OTT_IMAGE_MAP.sonyLiv;
  if (n.includes('zee') || n.includes('zee5')) return OTT_IMAGE_MAP.zee5;
  if (n.includes('torrent')) return BILLER_IMAGE_MAP.torrentpower;
  if (n.includes('lic') || n.includes('insurance') || n.includes('policy')) return BILLER_IMAGE_MAP.lic;
  if (n.includes('tata') || n.includes('tpddl') || n.includes('power')) return BILLER_IMAGE_MAP.tatapower;
  if (n.includes('airtel') || n.includes('bharti')) return BILLER_IMAGE_MAP.airtel;
  if (n.includes('adani') || n.includes('aeml') || n.includes('seepz')) return BILLER_IMAGE_MAP.adani;
  if (n.includes('act') || n.includes('atria')) return BILLER_IMAGE_MAP.act;
  if (n.includes('jio') || n.includes('reliance')) return BILLER_IMAGE_MAP.jio;
  if (n.includes('vi ') || n.includes('vi.') || n.includes('vodafone') || n.includes('idea')) return BILLER_IMAGE_MAP.vi;
  if (n.includes('fastag') || cat.includes('fastag')) return BILLER_IMAGE_MAP.fastag;
  if (n.includes('bharat connect') || n.includes('bharatconnect')) return BILLER_IMAGE_MAP.bharatconnect;
  if (n.includes('bbps') || n.includes('bharat billpay')) return BILLER_IMAGE_MAP.bbps;

  // 5. Fallback by Category
  if (cat.includes('card')) return BANK_IMAGE_MAP.hdfc;
  if (cat.includes('electric') || cat.includes('power')) return BILLER_IMAGE_MAP.tatapower;
  if (cat.includes('gas') || cat.includes('cylinder') || cat.includes('lpg')) return BILLER_IMAGE_MAP.adani;
  if (cat.includes('broadband') || cat.includes('fiber') || cat.includes('wifi')) return BILLER_IMAGE_MAP.act;
  if (cat.includes('mob') || cat.includes('recharge') || cat.includes('postpaid') || cat.includes('prepaid')) return BILLER_IMAGE_MAP.airtel;
  if (cat.includes('mall') || cat.includes('voucher') || cat.includes('order')) return BRAND_IMAGE_MAP.apple;
  if (cat.includes('travel')) return BRAND_IMAGE_MAP.emirates;
  if (cat.includes('refund')) return BRAND_IMAGE_MAP.cikka;

  // 6. Default Authentic Points Coin
  return BRAND_IMAGE_MAP.coin;
};
