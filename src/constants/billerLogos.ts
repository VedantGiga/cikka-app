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
  // Major OTT & Media
  amazonPrime: require('../../assets/images/ott/amazon-prime.jpg'),
  jioHotstar: require('../../assets/images/ott/jio-hotstar.jpg'),
  sonyLiv: require('../../assets/images/ott/sony-liv.jpg'),
  zee5: require('../../assets/images/ott/zee5.jpg'),
  sunNxt: require('../../assets/images/ott/sun-nxt.png'),
  aha: require('../../assets/images/ott/aha.png'),
  hoichoi: require('../../assets/images/ott/hoichoi.png'),
  chaupal: require('../../assets/images/ott/chaupal.png'),
  stage: require('../../assets/images/ott/stage.png'),
  shemaroo: require('../../assets/images/ott/shemaroo.png'),
  hungama: require('../../assets/images/ott/hungama.png'),
  lionsgate: require('../../assets/images/ott/lionsgate.png'),
  discoveryPlus: require('../../assets/images/ott/discovery-plus.png'),
  pocketFm: require('../../assets/images/ott/pocket-fm.png'),
  kukuFm: require('../../assets/images/ott/kuku-fm.png'),
  gaana: require('../../assets/images/ott/gaana.png'),
  spotify: require('../../assets/images/ott/spotify.png'),
  airtelXstream: require('../../assets/images/ott/airtel-xstream.png'),
  wynkMusic: require('../../assets/images/ott/wynk-music.png'),
  manoramaMax: require('../../assets/images/ott/manorama-max.png'),
  kableone: require('../../assets/images/ott/kableone.png'),

  // News & Media
  hindustanTimes: require('../../assets/images/ott/hindustan-times.png'),
  htDigital: require('../../assets/images/ott/ht-digital.png'),
  indianExpress: require('../../assets/images/ott/indian-express.png'),

  // Lifestyle & Rentals
  cityfurnish: require('../../assets/images/ott/cityfurnish.png'),

  // Health, Fitness & Doctor Care
  apollo247: require('../../assets/images/ott/apollo-247.png'),
  fitpass: require('../../assets/images/ott/fitpass.png'),
  medibuddy: require('../../assets/images/ott/medibuddy.png'),
  bajajHealth: require('../../assets/images/ott/bajaj-health.png'),
  myupchar: require('../../assets/images/ott/myupchar.png'),

  // Protection & Device Care
  oneassist: require('../../assets/images/ott/oneassist.png'),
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
 * Returns the authentic brand/bank/product/biller logo image source if an exact
 * name match exists, or null when no logo is available (never falling back to
 * category guesses or the CI Points coin).
 */
export const getExactBillerLogo = (name?: string): any | null => {
  const n = (name || '').toLowerCase().trim();
  if (!n) return null;

  // 1. Bank Credit Cards & Accounts
  if (n.includes('hdfc') || n.includes('infinia') || n.includes('regalia') || n.includes('millennia') || n.includes('diners')) return BANK_IMAGE_MAP.hdfc;
  if (n.includes('icici') || n.includes('sapphiro') || n.includes('emeralde') || n.includes('rubyx') || n.includes('coral')) return BANK_IMAGE_MAP.icici;
  if (n.includes('axis') || n.includes('magnus') || n.includes('atlas') || n.includes('myzone')) return BANK_IMAGE_MAP.axis;
  if (n.includes('standard chartered') || /\bscb\b/.test(n)) return BANK_IMAGE_MAP.scb;
  if (n.includes('sbi') || n.includes('state bank') || n.includes('aurum') || n.includes('simplyclick')) return BANK_IMAGE_MAP.sbi;
  if (n.includes('kotak') || n.includes('white reserve')) return BANK_IMAGE_MAP.kotak;
  if (n.includes('idfc') || n.includes('first wealth')) return BANK_IMAGE_MAP.idfc;
  if (/\brbl\b/.test(n)) return BANK_IMAGE_MAP.rbl;
  if (n.includes('indusind') || n.includes('pinnacle')) return BANK_IMAGE_MAP.indusind;
  if (n.includes('yes bank') || n.includes('yes marquee') || /\byes\b/.test(n)) return BANK_IMAGE_MAP.yes;
  if (n.includes('federal')) return BANK_IMAGE_MAP.federal;
  if (n.includes('baroda') || /\bbob\b/.test(n)) return BANK_IMAGE_MAP.bob;
  if (n.includes('canara')) return BANK_IMAGE_MAP.canara;
  if (n.includes('union bank')) return BANK_IMAGE_MAP.union;
  if (/\bpnb\b/.test(n) || n.includes('punjab national')) return BANK_IMAGE_MAP.pnb;
  if (/\bboi\b/.test(n) || n.includes('bank of india')) return BANK_IMAGE_MAP.boi;
  if (n.includes('amex') || n.includes('american express') || n.includes('centurion') || n.includes('platinum travel')) return BANK_IMAGE_MAP.amex;
  if (n.includes('hsbc')) return BANK_IMAGE_MAP.hsbc;
  if (/\bau\s*(small|bank|finance)\b/.test(n) || n === 'au') return BANK_IMAGE_MAP.au;
  if (/\bsib\b/.test(n) || n.includes('south indian bank')) return BANK_IMAGE_MAP.sib;

  // 2. Products, Luxury Mall Brands & Vouchers
  if (n.includes('apple') || n.includes('iphone') || n.includes('macbook') || n.includes('airpods')) return BRAND_IMAGE_MAP.apple;
  if (n.includes('dyson') || n.includes('airwrap')) return BRAND_IMAGE_MAP.dyson;
  if (/\btaj\b/.test(n) || n.includes('ihcl') || n.includes('vivanta')) return BRAND_IMAGE_MAP.taj;
  if (n.includes('emirates') || n.includes('airline') || n.includes('flight')) return BRAND_IMAGE_MAP.emirates;
  if (/\bupi\b/.test(n) || n.includes('p2m') || n.includes('scan & pay')) return BRAND_IMAGE_MAP.upi;

  // 3. Cikka Loyalty, Refund & Bonus Programs
  if (n.includes('cikka') || n.includes('welcome') || n.includes('onboarding') || n.includes('cancellation') || n.includes('restor')) return BRAND_IMAGE_MAP.cikka;
  if (n.includes('pro annual') || n.includes('milestone') || n.includes('bonus') || n.includes('accelerator')) return BRAND_IMAGE_MAP.coin;

  // 4. OTT, Subscriptions, News, Health & Protection (check specific names before generic telecom/brand words)
  if (n.includes('amazon') || n.includes('prime')) return OTT_IMAGE_MAP.amazonPrime;
  if (n.includes('hotstar') || n.includes('disney')) return OTT_IMAGE_MAP.jioHotstar;
  if (n.includes('sony') || n.includes('sonyliv')) return OTT_IMAGE_MAP.sonyLiv;
  if (n.includes('zee')) return OTT_IMAGE_MAP.zee5;
  if (n.includes('sun nxt') || n.includes('sunnxt')) return OTT_IMAGE_MAP.sunNxt;
  if (/\baha\b/.test(n)) return OTT_IMAGE_MAP.aha;
  if (n.includes('hoichoi')) return OTT_IMAGE_MAP.hoichoi;
  if (n.includes('chaupal')) return OTT_IMAGE_MAP.chaupal;
  if (/\bstage\b/.test(n)) return OTT_IMAGE_MAP.stage;
  if (n.includes('shemaroo')) return OTT_IMAGE_MAP.shemaroo;
  if (n.includes('hungama')) return OTT_IMAGE_MAP.hungama;
  if (n.includes('lionsgate') || n.includes('lions gate')) return OTT_IMAGE_MAP.lionsgate;
  if (n.includes('discovery')) return OTT_IMAGE_MAP.discoveryPlus;
  if (n.includes('pocket fm') || n.includes('pocketfm')) return OTT_IMAGE_MAP.pocketFm;
  if (n.includes('kuku')) return OTT_IMAGE_MAP.kukuFm;
  if (n.includes('gaana')) return OTT_IMAGE_MAP.gaana;
  if (n.includes('spotify')) return OTT_IMAGE_MAP.spotify;
  if (n.includes('xstream')) return OTT_IMAGE_MAP.airtelXstream;
  if (n.includes('wynk')) return OTT_IMAGE_MAP.wynkMusic;
  if (n.includes('manorama')) return OTT_IMAGE_MAP.manoramaMax;
  if (n.includes('kable')) return OTT_IMAGE_MAP.kableone;
  if (n.includes('ht digital')) return OTT_IMAGE_MAP.htDigital;
  if (n.includes('hindustan times') || n === 'ht') return OTT_IMAGE_MAP.hindustanTimes;
  if (n.includes('indian express')) return OTT_IMAGE_MAP.indianExpress;
  if (n.includes('cityfurnish')) return OTT_IMAGE_MAP.cityfurnish;
  if (n.includes('apollo')) return OTT_IMAGE_MAP.apollo247;
  if (n.includes('fitpass')) return OTT_IMAGE_MAP.fitpass;
  if (n.includes('medibuddy')) return OTT_IMAGE_MAP.medibuddy;
  if (n.includes('bajaj health') || n.includes('bajaj finserv health')) return OTT_IMAGE_MAP.bajajHealth;
  if (n.includes('myupchar')) return OTT_IMAGE_MAP.myupchar;
  if (n.includes('oneassist') || n.includes('screen protect') || n.includes('across assist')) return OTT_IMAGE_MAP.oneassist;

  // 5. Utilities, Telecom, Broadband, Insurance & Transit Billers
  if (n.includes('torrent')) return BILLER_IMAGE_MAP.torrentpower;
  if (n.includes('adani') || n.includes('aeml') || n.includes('seepz')) return BILLER_IMAGE_MAP.adani;
  if (n.includes('tata power') || n.includes('tpddl') || n.includes('tpnodl') || n.includes('tpsodl') || n.includes('tpwodl') || n.includes('tpcodl') || /\btata\b/.test(n)) return BILLER_IMAGE_MAP.tatapower;
  if (/\blic\b/.test(n) || n.includes('life insurance corporation')) return BILLER_IMAGE_MAP.lic;
  if (n.includes('airtel') || n.includes('bharti')) return BILLER_IMAGE_MAP.airtel;
  if (/\bact\b/.test(n) || n.includes('act fibernet') || n.includes('atria')) return BILLER_IMAGE_MAP.act;
  if (/\bjio\b/.test(n) || n.includes('reliance jio')) return BILLER_IMAGE_MAP.jio;
  if (/\bvi\b/.test(n) || n.includes('vodafone') || /\bidea\b/.test(n)) return BILLER_IMAGE_MAP.vi;
  if (n.includes('fastag')) return BILLER_IMAGE_MAP.fastag;
  if (n.includes('bharat connect') || n.includes('bharatconnect')) return BILLER_IMAGE_MAP.bharatconnect;
  if (n.includes('bbps') || n.includes('bharat billpay')) return BILLER_IMAGE_MAP.bbps;

  return null;
};

const BILLER_DOMAIN_MAP: Array<[RegExp, string]> = [
  // Electricity Boards & Utilities
  [/\bcesc\b/i, 'cesc.co.in'],
  [/bses\s*rajdhani|bses\s*yamuna|\bbses\b/i, 'bsesdelhi.com'],
  [/bescom/i, 'bescom.karnataka.gov.in'],
  [/msedcl|mahavitaran|mahadiscom/i, 'mahadiscom.in'],
  [/uppcl|uttar pradesh power/i, 'uppcl.org'],
  [/tangedco|tneb/i, 'tangedco.org'],
  [/wbsedcl/i, 'wbsedcl.in'],
  [/kseb/i, 'kseb.in'],
  [/pspcl/i, 'pspcl.in'],
  [/dhbvn/i, 'dhbvn.org.in'],
  [/uhbvn/i, 'uhbvn.org.in'],
  [/jvvnl|jaipur vidyut/i, 'energy.rajasthan.gov.in'],
  [/avvnl|ajmer vidyut/i, 'energy.rajasthan.gov.in'],
  [/jdvvnl|jodhpur vidyut/i, 'energy.rajasthan.gov.in'],
  [/nbpdcl/i, 'nbpdcl.co.in'],
  [/sbpdcl/i, 'sbpdcl.co.in'],
  [/dgvcl/i, 'dgvcl.com'],
  [/mgvcl/i, 'mgvcl.com'],
  [/pgvcl/i, 'pgvcl.com'],
  [/ugvcl/i, 'ugvcl.com'],
  [/noida power|\bnpcl\b/i, 'noidapower.com'],
  [/apepdcl/i, 'apeasternpower.com'],
  [/apspdcl/i, 'apspdcl.in'],
  [/tsspdcl|tgspdcl/i, 'tgsouthernpower.org'],
  [/tsnpdcl|tgnpdcl/i, 'tgnpdcl.in'],
  [/cspdcl/i, 'cspdcl.co.in'],
  [/mpmkvvcl|mppkvvcl|mpez/i, 'mpez.co.in'],
  [/ndmc/i, 'ndmc.gov.in'],
  [/best undertaking|\bbest\b.*electric/i, 'bestundertaking.com'],

  // Loan Repayment & NBFCs
  [/bajaj\s*(finserv|finance|housing)/i, 'bajajfinserv.in'],
  [/tata\s*capital/i, 'tatacapital.com'],
  [/l\s*&\s*t\s*finance|lnt\s*finance/i, 'ltfs.com'],
  [/muthoot/i, 'muthootfinance.com'],
  [/manappuram/i, 'manappuram.com'],
  [/shriram/i, 'shriramfinance.in'],
  [/hdb\s*financial/i, 'hdbfs.com'],
  [/hero\s*fincorp/i, 'herofincorp.com'],
  [/home\s*credit/i, 'homecredit.co.in'],
  [/cholamandalam|chola/i, 'cholamandalam.com'],
  [/mahindra\s*finance/i, 'mahindrafinance.com'],
  [/piramal/i, 'piramalfinance.com'],
  [/aditya\s*birla\s*finance/i, 'abfl.adityabirlacapital.com'],
  [/fullerton|smfg/i, 'smfgindiacredit.com'],
  [/poonawalla/i, 'poonawallafincorp.com'],
  [/navi\s*finserv|\bnavi\b/i, 'navi.com'],
  [/kreditbee/i, 'kreditbee.in'],
  [/moneyview/i, 'moneyview.in'],
  [/cashe/i, 'cashe.co.in'],
  [/fibe|earlysalary/i, 'fibe.in'],
  [/tvs\s*credit/i, 'tvscredit.com'],
  [/sundaram\s*finance/i, 'sundaramfinance.in'],
  [/iifl/i, 'iifl.com'],
  [/indiabulls|sammaan/i, 'sammaancapital.com'],
  [/lic\s*housing/i, 'lichousing.com'],
  [/pnb\s*housing/i, 'pnbhousing.com'],
  [/aavas/i, 'aavas.in'],
  [/aptus/i, 'aptusindia.com'],

  // Insurance Companies
  [/bajaj\s*allianz/i, 'bajajallianz.com'],
  [/max\s*life|axis\s*max\s*life/i, 'maxlifeinsurance.com'],
  [/tata\s*aia/i, 'tataaia.com'],
  [/tata\s*aig/i, 'tataaig.com'],
  [/star\s*health/i, 'starhealth.in'],
  [/care\s*health|religare\s*health/i, 'careinsurance.com'],
  [/niva\s*bupa|max\s*bupa/i, 'nivabupa.com'],
  [/acko/i, 'acko.com'],
  [/digit\s*insurance|go\s*digit/i, 'godigit.com'],
  [/new\s*india\s*assurance/i, 'newindia.co.in'],
  [/oriental\s*insurance/i, 'orientalinsurance.org.in'],
  [/united\s*india\s*insurance/i, 'uiic.co.in'],
  [/national\s*insurance/i, 'nationalinsurance.nic.co.in'],
  [/aditya\s*birla\s*sun\s*life|birla\s*sun\s*life/i, 'lifeinsurance.adityabirlacapital.com'],
  [/pnb\s*metlife/i, 'pnbmetlife.com'],
  [/canara\s*hsbc/i, 'canarahsbclife.com'],
  [/edelweiss/i, 'edelweisslife.in'],
  [/aegon|bandhan\s*life/i, 'bandhanlife.com'],
  [/exide\s*life/i, 'hdfclife.com'],
  [/reliance\s*nippon|reliance\s*general/i, 'reliancenipponlife.com'],
  [/shriram\s*life|shriram\s*general/i, 'shriramlife.com'],
  [/iffco\s*tokio/i, 'iffcotokio.co.in'],
  [/royal\s*sundaram/i, 'royalsundaram.in'],
  [/chola\s*ms/i, 'cholainsurance.com'],
  [/future\s*generali/i, 'futuregenerali.in'],
  [/bharti\s*axa/i, 'bhartiaxa.com'],
  [/pramerica/i, 'pramericalife.in'],
  [/indiafirst/i, 'indiafirstlife.com'],
  [/ageas\s*federal/i, 'ageasfederal.com'],
  [/star\s*union\s*dai-ichi|sud\s*life/i, 'sudlife.in'],
];

/**
 * Returns a high-resolution remote company logo URL for billers that do not
 * have a bundled local asset, so initials are only shown as a last resort.
 */
export const getBillerFallbackLogoUrl = (name?: string): string | null => {
  const n = (name || '').trim();
  if (!n) return null;
  for (const [pattern, domain] of BILLER_DOMAIN_MAP) {
    if (pattern.test(n)) {
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
    }
  }
  return null;
};

/**
 * Returns the authentic brand/bank/product logo image source (never generic SVGs)
 * for any bank, product, voucher, or biller agent name and category.
 */
export const getBankOrBillerLogo = (name?: string, category?: string): any => {
  const exact = getExactBillerLogo(name);
  if (exact) return exact;

  const cat = (category || '').toLowerCase();
  if (cat.includes('upi')) return BRAND_IMAGE_MAP.upi;
  if (cat.includes('fastag')) return BILLER_IMAGE_MAP.fastag;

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
