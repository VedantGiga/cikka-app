import '@/utils/applyGlobalFont';
import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  Dimensions,
  Modal,
  Share,
} from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path, Rect, Line, Polyline, Circle, Polygon, G } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '../context/WalletContext';
import { formatLedgerEntry, maskLedgerRef } from '@/utils/ledgerDisplay';
import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { MALL_PRODUCTS } from '@/data/mallCatalog';

const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface CiLedgerEntry {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  type: 'CREDITED' | 'DEBITED';
  amount: number;
  balanceAfter: number;
  refId: string;
  dateStr: string;
  timeStr: string;
  monthGroup: string;
  iconType: 'bill' | 'mall' | 'voucher' | 'refund' | 'upi' | 'bonus' | 'travel';
}

const BANK_MATCHERS: [RegExp, keyof typeof BANK_IMAGE_MAP][] = [
  [/\bhdfc\b/i, 'hdfc'],
  [/\bicici\b/i, 'icici'],
  [/\baxis\b/i, 'axis'],
  [/\b(?:sbi|state bank)\b/i, 'sbi'],
  [/\bkotak\b/i, 'kotak'],
  [/\bidfc\b/i, 'idfc'],
  [/\brbl\b/i, 'rbl'],
  [/\bindusind\b/i, 'indusind'],
  [/\byes\s*bank\b/i, 'yes'],
  [/\bfederal\b/i, 'federal'],
  [/\b(?:bank of baroda|baroda|bob)\b/i, 'bob'],
  [/\bcanara\b/i, 'canara'],
  [/\bunion\s*bank\b/i, 'union'],
  [/\b(?:pnb|punjab national)\b/i, 'pnb'],
  [/\b(?:boi|bank of india)\b/i, 'boi'],
  [/\b(?:amex|american express)\b/i, 'amex'],
  [/\bhsbc\b/i, 'hsbc'],
  [/\b(?:scb|standard chartered)\b/i, 'scb'],
  [/\bau\s*(?:small|bank)\b/i, 'au'],
  [/\b(?:sib|south indian)\b/i, 'sib'],
];

const getLedgerBankLogo = (title: string, subtitle?: string) => {
  const combined = `${title} ${subtitle || ''}`;
  for (const [pattern, bankId] of BANK_MATCHERS) {
    if (pattern.test(combined)) {
      return BANK_IMAGE_MAP[bankId] || null;
    }
  }
  return null;
};

const getLedgerProductImage = (title: string, subtitle?: string): string | null => {
  const t = title.toLowerCase();
  const s = (subtitle || '').toLowerCase();
  const text = `${t} ${s}`;

  // Voucher-specific brand entries use bespoke brand SVGs unless an actual hardware product is named
  const isAppleDevice = /\b(?:iphone|macbook|ipad|airpods|apple watch)\b/.test(text);
  if (text.includes('apple') && !isAppleDevice) {
    return null;
  }

  for (const prod of MALL_PRODUCTS) {
    if (prod.image && t.includes(prod.title.toLowerCase())) {
      return prod.image;
    }
  }
  for (const prod of MALL_PRODUCTS) {
    const pBrand = prod.brand.toLowerCase();
    if (pBrand.length >= 4 && t.includes(pBrand) && prod.image) {
      if (pBrand === 'apple' && !isAppleDevice) continue;
      return prod.image;
    }
  }

  if (text.includes('dyson') || text.includes('airwrap')) {
    const dyson = MALL_PRODUCTS.find((p) => p.brand.toLowerCase() === 'dyson');
    if (dyson?.image) return dyson.image;
  }
  if (isAppleDevice) {
    const needle = text.includes('macbook') ? 'macbook' : 'iphone';
    const appleProd = MALL_PRODUCTS.find((p) => p.title.toLowerCase().includes(needle));
    if (appleProd?.image) return appleProd.image;
  }

  return null;
};

const LedgerCornerSvgBadge: React.FC<{
  kind: 'credit' | 'mall' | 'voucher' | 'travel' | 'bonus' | 'refund';
  badgeSize: number;
}> = ({ kind, badgeSize }) => {
  const iconSize = Math.round(badgeSize * 0.56);
  const bg = kind === 'credit' || kind === 'refund' ? '#16a34a' : '#0f172a';
  return (
    <View
      style={[
        styles.cornerBadge,
        {
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: bg,
        },
      ]}
      pointerEvents="none"
    >
      {kind === 'credit' && (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
          <Polyline points="7 17 17 7" />
          <Polyline points="7 7 17 7 17 17" />
        </Svg>
      )}
      {kind === 'refund' && (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
          <Polyline points="20 6 9 17 4 12" />
        </Svg>
      )}
      {kind === 'mall' && (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <Line x1="3" y1="6" x2="21" y2="6" />
        </Svg>
      )}
      {kind === 'voucher' && (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
        </Svg>
      )}
      {kind === 'travel' && (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3.5c-.5-.5-2.5 0-4 1.5L13.5 8.5 5.3 6.7c-.7-.1-1.3.4-1.3 1.1 0 .4.2.8.5 1.1l4.5 4.5-2.5 2.5-2.5-.5c-.3-.1-.7 0-.9.3l-.8.8c-.3.3-.3.8 0 1.1l3.2 3.2c.3.3.8.3 1.1 0l.8-.8c.3-.3.4-.6.3-.9l-.5-2.5 2.5-2.5 4.5 4.5c.3.3.7.5 1.1.5.7 0 1.2-.6 1.1-1.3z" />
        </Svg>
      )}
      {kind === 'bonus' && (
        <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </Svg>
      )}
    </View>
  );
};

const LedgerEntryVisual: React.FC<{
  entry: CiLedgerEntry;
  size?: 'sm' | 'lg';
}> = React.memo(({ entry, size = 'sm' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const boxSize = size === 'lg' ? 56 : 44;
  const radius = size === 'lg' ? 16 : 13;
  const imgSize = size === 'lg' ? 36 : 28;
  const svgSize = size === 'lg' ? 26 : 21;
  const badgeSize = size === 'lg' ? 21 : 17;

  const titleLower = entry.title.toLowerCase();
  const combinedLower = `${titleLower} ${entry.subtitle.toLowerCase()}`;

  const bankLogo = getLedgerBankLogo(entry.title, entry.subtitle);
  const productImage = !bankLogo ? getLedgerProductImage(entry.title, entry.subtitle) : null;

  const badgeKind: 'credit' | 'mall' | 'voucher' | 'travel' | 'bonus' | 'refund' =
    entry.iconType === 'refund'
      ? 'refund'
      : entry.iconType === 'travel'
        ? 'travel'
        : entry.iconType === 'voucher'
          ? 'voucher'
          : entry.iconType === 'bonus'
            ? 'bonus'
            : entry.type === 'CREDITED'
              ? 'credit'
              : entry.iconType === 'mall'
                ? 'mall'
                : 'voucher';

  const renderInnerContent = () => {
    // 1. Bank card bill settlements -> authentic bank logo image
    if (bankLogo) {
      return {
        bg: '#ffffff',
        border: '#e2e8f0',
        content: (
          <Image
            source={bankLogo}
            style={{ width: imgSize, height: imgSize }}
            contentFit="contain"
          />
        ),
      };
    }

    // 2. Physical Mall / Rewards products -> real product photograph
    if (productImage && !imgFailed) {
      return {
        bg: '#f1f5f9',
        border: '#e2e8f0',
        content: (
          <Image
            source={{ uri: productImage }}
            style={{ width: boxSize, height: boxSize }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
            onError={() => setImgFailed(true)}
          />
        ),
      };
    }

    // 3. Apple Store Voucher -> iconic Apple vector logo on dark titanium frame
    if (combinedLower.includes('apple')) {
      return {
        bg: '#111827',
        border: '#1e293b',
        content: (
          <Svg width={Math.round(svgSize * 0.88)} height={svgSize} viewBox="0 0 170 170" fill="#ffffff">
            <Path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.08-7.71-7.94-12.04-14.58-6.19-9.5-11.06-20.17-14.61-32.02-3.56-11.85-5.34-23.01-5.34-33.49 0-14.07 3.52-25.75 10.56-35.03 7.04-9.28 16.03-14.04 26.97-14.28 4.9.12 10.35 1.41 16.36 3.86 6.01 2.45 9.94 3.74 11.78 3.86 1.7.12 5.73-1.25 12.08-4.1 6.35-2.86 11.96-4.09 16.82-3.7 12.44.97 22.25 5.56 29.43 13.78-10.83 6.54-16.14 15.65-15.93 27.34.22 9.09 3.75 16.82 10.59 23.18 6.84 6.36 15.11 10.05 24.81 11.08-2.07 6.42-4.66 13.1-7.78 20.03zM119.22 33.64c0-7.23 2.62-13.9 7.85-20.03 5.23-6.13 11.83-10.15 19.8-12.06.33 1.1.49 2.14.49 3.12 0 7.23-2.72 14.06-8.15 20.48-5.43 6.42-12.05 10.23-19.86 11.44-.09-.98-.13-1.96-.13-2.95z" />
          </Svg>
        ),
      };
    }

    // 4. Taj Hotels Luxury Stay -> warm champagne heritage palace dome SVG
    if (combinedLower.includes('taj') || combinedLower.includes('hotel') || combinedLower.includes('hospitality')) {
      return {
        bg: '#fffbeb',
        border: '#fde68a',
        content: (
          <Svg width={svgSize + 2} height={svgSize + 2} viewBox="0 0 24 24" fill="none">
            <Path d="M12 2.5C12 2.5 14.5 5 14.5 7.5H9.5C9.5 5 12 2.5 12 2.5Z" fill="#d97706" />
            <Path d="M7 9.5C7 8.4 9.2 7.5 12 7.5C14.8 7.5 17 8.4 17 9.5V19H7V9.5Z" fill="#f59e0b" fillOpacity={0.2} stroke="#b45309" strokeWidth={1.7} strokeLinejoin="round" />
            <Path d="M3.5 12H7V19H3.5V12ZM17 12H20.5V19H17V12Z" fill="#f59e0b" fillOpacity={0.14} stroke="#b45309" strokeWidth={1.5} strokeLinejoin="round" />
            <Path d="M10.2 19V15.2C10.2 14.2 11 13.4 12 13.4C13 13.4 13.8 14.2 13.8 15.2V19" stroke="#b45309" strokeWidth={1.7} strokeLinecap="round" />
            <Line x1="2.5" y1="19.5" x2="21.5" y2="19.5" stroke="#92400e" strokeWidth={1.7} strokeLinecap="round" />
          </Svg>
        ),
      };
    }

    // 5. Emirates / Airline Travel -> signature crimson aviation SVG emblem
    if (combinedLower.includes('emirates') || entry.iconType === 'travel') {
      return {
        bg: '#fef2f2',
        border: '#fecaca',
        content: (
          <Svg width={svgSize + 1} height={svgSize + 1} viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="9.5" fill="#dc2626" fillOpacity={0.1} />
            <Path
              d="M19.8 4.2C20.3 4.7 19.6 6.6 17.5 8.7L15 11.2L17.1 19.3C17.2 19.8 16.7 20.2 16.2 20L12.5 14.6L9.4 17.7L9.8 19.8C9.9 20.1 9.7 20.4 9.5 20.5L8.6 21C8.3 21.1 8 20.9 7.8 20.6L6.6 17.4L3.4 16.2C3.1 16 2.9 15.7 3 15.4L3.5 14.5C3.6 14.3 3.9 14.1 4.2 14.2L6.3 14.6L9.4 11.5L4 7.8C3.8 7.3 4.2 6.8 4.7 6.9L12.8 9L15.3 6.5C17.4 4.4 19.3 3.7 19.8 4.2Z"
              fill="#b91c1c"
            />
          </Svg>
        ),
      };
    }

    // 6. Cikka Pro / Welcome Bonus Grants -> official Cikka CI coin image
    if (entry.iconType === 'bonus' || combinedLower.includes('cikka') || combinedLower.includes('milestone')) {
      return {
        bg: '#0f172a',
        border: '#1e293b',
        content: (
          <Image
            source={CI_COIN_IMAGE}
            style={{ width: imgSize, height: imgSize }}
            contentFit="contain"
          />
        ),
      };
    }

    // 7. UPI Instant Cashback -> crisp emerald flash SVG
    if (entry.iconType === 'upi' || combinedLower.includes('upi')) {
      return {
        bg: '#ecfdf5',
        border: '#a7f3d0',
        content: (
          <Svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="#10b981" fillOpacity={0.2} stroke="#059669" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </Svg>
        ),
      };
    }

    // 8. Point Restoration / Refunds -> emerald circular restore SVG
    if (entry.iconType === 'refund') {
      return {
        bg: '#f0fdf4',
        border: '#bbf7d0',
        content: (
          <Svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="1 4 1 10 7 10" />
            <Path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </Svg>
        ),
      };
    }

    // 9. Styled Category SVGs fallback
    switch (entry.iconType) {
      case 'mall':
        return {
          bg: '#f8fafc',
          border: '#e2e8f0',
          content: (
            <Svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="#0f172a" fillOpacity={0.08} stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <Line x1="3" y1="6" x2="21" y2="6" />
              <Path d="M16 10a4 4 0 0 1-8 0" />
            </Svg>
          ),
        };
      case 'voucher':
        return {
          bg: '#f5f3ff',
          border: '#ddd6fe',
          content: (
            <Svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="#7c3aed" fillOpacity={0.12} stroke="#6d28d9" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <G>
                <Path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2Z" />
                <Line x1="9" y1="9" x2="9.01" y2="9" />
                <Line x1="15" y1="15" x2="15.01" y2="15" />
                <Line x1="15" y1="9" x2="9" y2="15" />
              </G>
            </Svg>
          ),
        };
      case 'bill':
      default:
        return {
          bg: '#f8fafc',
          border: '#e2e8f0',
          content: (
            <Svg width={svgSize} height={svgSize} viewBox="0 0 24 24" fill="#0f172a" fillOpacity={0.08} stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="2" y="5" width="20" height="14" rx="2" />
              <Line x1="2" y1="10" x2="22" y2="10" />
            </Svg>
          ),
        };
    }
  };

  const { bg, border, content } = renderInnerContent();

  return (
    <View style={{ width: boxSize, height: boxSize, position: 'relative' }}>
      <View
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: radius,
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: border,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {content}
      </View>
      <LedgerCornerSvgBadge kind={badgeKind} badgeSize={badgeSize} />
    </View>
  );
});

const DEFAULT_LEDGER_ENTRIES: CiLedgerEntry[] = [
  {
    id: 'ci-1',
    title: 'HDFC Infinia Bill Settlement',
    subtitle: 'Card Bill Payment Reward • 5X Accelerator',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 2500,
    balanceAfter: 14850,
    refId: 'CI-892401',
    dateStr: '02 Nov 2026',
    timeStr: '04:15 PM',
    monthGroup: 'TODAY',
    iconType: 'bill',
  },
  {
    id: 'ci-2',
    title: 'Apple Store Voucher Redemption',
    subtitle: 'Mall Voucher Voucher • Cikka Mall',
    category: 'Mall Redemption',
    type: 'DEBITED',
    amount: 5000,
    balanceAfter: 12350,
    refId: 'CI-891924',
    dateStr: '02 Nov 2026',
    timeStr: '11:30 AM',
    monthGroup: 'TODAY',
    iconType: 'mall',
  },
  {
    id: 'ci-3',
    title: 'Axis Bank Magnus Bill Settlement',
    subtitle: 'Credit Card Settlement Instant Cashback',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 1850,
    balanceAfter: 17350,
    refId: 'CI-889312',
    dateStr: '01 Nov 2026',
    timeStr: '07:20 PM',
    monthGroup: 'YESTERDAY',
    iconType: 'bill',
  },
  {
    id: 'ci-4',
    title: 'Dyson Airwrap Mall Order',
    subtitle: 'Mall Luxury Purchase Points Debit',
    category: 'Mall Redemption',
    type: 'DEBITED',
    amount: 10500,
    balanceAfter: 15500,
    refId: 'CI-887102',
    dateStr: '01 Nov 2026',
    timeStr: '01:10 PM',
    monthGroup: 'YESTERDAY',
    iconType: 'mall',
  },
  {
    id: 'ci-5',
    title: 'Order Cancellation Point Restoration',
    subtitle: 'Full 100% Instant CI Points Restored',
    category: 'Point Refund',
    type: 'CREDITED',
    amount: 3200,
    balanceAfter: 26000,
    refId: 'CI-885409',
    dateStr: '01 Nov 2026',
    timeStr: '10:05 AM',
    monthGroup: 'YESTERDAY',
    iconType: 'refund',
  },
  {
    id: 'ci-6',
    title: 'Taj Hotels Luxury Stay Voucher',
    subtitle: 'Dining & Hospitality Privileges',
    category: 'Voucher Privilege',
    type: 'DEBITED',
    amount: 8000,
    balanceAfter: 22800,
    refId: 'CI-879410',
    dateStr: '28 Oct 2026',
    timeStr: '06:45 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'voucher',
  },
  {
    id: 'ci-7',
    title: 'ICICI Emeralde Bill Payment',
    subtitle: 'Card Settlement Milestone Privilege',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 1200,
    balanceAfter: 30800,
    refId: 'CI-875201',
    dateStr: '25 Oct 2026',
    timeStr: '02:15 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'bill',
  },
  {
    id: 'ci-8',
    title: 'UPI Instant Merchant Cashback',
    subtitle: 'Zero Markup P2M Scan & Pay Reward',
    category: 'UPI Transaction',
    type: 'CREDITED',
    amount: 650,
    balanceAfter: 29600,
    refId: 'CI-871142',
    dateStr: '21 Oct 2026',
    timeStr: '12:40 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'upi',
  },
  {
    id: 'ci-9',
    title: 'Emirates Business Class Discount',
    subtitle: 'Airline Voucher Points Debit',
    category: 'Travel Redemption',
    type: 'DEBITED',
    amount: 4000,
    balanceAfter: 28950,
    refId: 'CI-868019',
    dateStr: '18 Oct 2026',
    timeStr: '09:20 AM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'travel',
  },
  {
    id: 'ci-10',
    title: 'Standard Chartered Bill Reward',
    subtitle: 'Credit Card Statement Settlement',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 2100,
    balanceAfter: 32950,
    refId: 'CI-864502',
    dateStr: '15 Oct 2026',
    timeStr: '05:30 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'bill',
  },
  {
    id: 'ci-11',
    title: 'Pro Annual Milestone Bonus',
    subtitle: 'Annual VIP Tier Accelerator Grant',
    category: 'Privilege Bonus',
    type: 'CREDITED',
    amount: 15000,
    balanceAfter: 30850,
    refId: 'CI-851000',
    dateStr: '10 Sep 2026',
    timeStr: '11:00 AM',
    monthGroup: 'SEPTEMBER 2026',
    iconType: 'bonus',
  },
  {
    id: 'ci-12',
    title: 'Cikka Welcome Privilege Grant',
    subtitle: 'Onboarding Milestone Reward Points',
    category: 'Welcome Bonus',
    type: 'CREDITED',
    amount: 5000,
    balanceAfter: 15850,
    refId: 'CI-840001',
    dateStr: '01 Sep 2026',
    timeStr: '10:00 AM',
    monthGroup: 'SEPTEMBER 2026',
    iconType: 'bonus',
  },
];

export interface CiRewardsLedgerScreenProps {
  onBack?: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

export default function CiRewardsLedgerScreen({ onBack, onNavigate }: CiRewardsLedgerScreenProps) {
  const insets = useSafeAreaInsets();
  const walletContext = useWallet();

  // Search & Filters
  const [filterType, setFilterType] = useState<'ALL' | 'CREDITED' | 'DEBITED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<CiLedgerEntry | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Balance calculation (use authoritative context balance if positive, fallback to 14,850)
  const currentBalance = useMemo(() => {
    if (walletContext?.wallet?.ciPoints && walletContext.wallet.ciPoints > 0) {
      return walletContext.wallet.ciPoints;
    }
    return 14850;
  }, [walletContext?.wallet?.ciPoints]);

  // Merge real server ledger entries if available with defaults
  const allEntries = useMemo(() => {
    const defaultList = [...DEFAULT_LEDGER_ENTRIES];
    if (walletContext?.ledger && walletContext.ledger.length > 0) {
      const serverEntries: CiLedgerEntry[] = walletContext.ledger
        .filter((item) => item.points_delta !== 0)
        .map((item, idx) => {
          const isCredited = item.points_delta >= 0;
          const absPoints = Math.abs(item.points_delta);
          const { title, subtitleType } = formatLedgerEntry(
            item.description,
            item.tx_type,
            isCredited
          );
          return {
            id: item.id || `server-ledger-${idx}`,
            title,
            subtitle: `${subtitleType} • Cikka Ledger`,
            category: isCredited ? 'Points Grant' : 'Redemption',
            type: isCredited ? 'CREDITED' : 'DEBITED',
            amount: absPoints,
            balanceAfter: item.balance_after_points || currentBalance,
            refId: maskLedgerRef(item.order_id),
            dateStr: item.created_at ? new Date(item.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recent',
            timeStr: item.created_at ? new Date(item.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '12:00 PM',
            monthGroup: 'RECENT ACTIVITY',
            iconType: isCredited ? 'bill' : 'mall',
          };
        });
      return [...serverEntries, ...defaultList];
    }
    return defaultList;
  }, [walletContext?.ledger, currentBalance]);

  // Summary Metrics
  const summaryStats = useMemo(() => {
    let lifetimeEarned = 42350;
    let lifetimeRedeemed = 27500;
    if (walletContext?.wallet?.lifetimeEarnedPoints) {
      lifetimeEarned = walletContext.wallet.lifetimeEarnedPoints;
    }
    if (walletContext?.wallet?.lifetimeRedeemedPoints) {
      lifetimeRedeemed = walletContext.wallet.lifetimeRedeemedPoints;
    }
    return { lifetimeEarned, lifetimeRedeemed };
  }, [walletContext?.wallet]);

  // Filter & Search
  const filteredEntries = useMemo(() => {
    return allEntries.filter((item) => {
      if (filterType === 'CREDITED' && item.type !== 'CREDITED') return false;
      if (filterType === 'DEBITED' && item.type !== 'DEBITED') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesCategory = item.category.toLowerCase().includes(q);
        const matchesRef = item.refId.toLowerCase().includes(q);
        const matchesSub = item.subtitle.toLowerCase().includes(q);
        return matchesTitle || matchesCategory || matchesRef || matchesSub;
      }
      return true;
    });
  }, [allEntries, filterType, searchQuery]);

  // Group by month
  const groupedEntries = useMemo(() => {
    const groups: { [key: string]: CiLedgerEntry[] } = {};
    filteredEntries.forEach((item) => {
      const groupKey = item.monthGroup;
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(item);
    });
    return groups;
  }, [filteredEntries]);

  const handleShareReceipt = async (item: CiLedgerEntry) => {
    try {
      const msg = `Cikka CI Rewards Ledger Receipt\nReference ID: ${item.refId}\nTitle: ${item.title}\nType: ${item.type}\nAmount: ${item.type === 'CREDITED' ? '+' : '-'}${item.amount.toLocaleString()} CI\nDate: ${item.dateStr} at ${item.timeStr}\nClosing Balance: ${item.balanceAfter.toLocaleString()} CI\n\nVerified on Cikka Private Ledger.`;
      await Share.share({ message: msg });
    } catch (e) {
      // Ignored
    }
  };

  return (
    <View style={styles.container}>
      {/* ── Top Navigation Bar ── */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 16) }]}>
        <TouchableOpacity
          style={styles.circleNavBtn}
          onPress={() => onBack?.()}
          activeOpacity={0.7}
          accessibilityLabel="Back"
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>

        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>CI Rewards Ledger</Text>
          <Text style={styles.topBarSubtitle}>Official Points Passbook</Text>
        </View>

        <View style={{ width: 40 }} />
      </View>

      {/* ── Toast Notification ── */}
      {toastMessage && (
        <View style={styles.toastCard}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero Balance Card (White Luxury Professional Card) ── */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View style={styles.badgeRow}>
              <View style={styles.goldDot} />
              <Text style={styles.badgeText}>AVAILABLE REWARD BALANCE</Text>
            </View>
            <View style={styles.proTag}>
              <Text style={styles.proTagText}>PRO ACCELERATED</Text>
            </View>
          </View>

          <View style={styles.balanceRow}>
            <Text style={styles.balanceNumber}>
              {currentBalance.toLocaleString()}
            </Text>
            <Text style={styles.balanceUnit}>CI</Text>
          </View>

          <Text style={styles.valuationText}>
            ≈ ₹{currentBalance.toLocaleString()} redemption value across luxury partners
          </Text>

          <View style={styles.heroDivider} />

          {/* Quick Metrics Row */}
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>LIFETIME EARNED</Text>
              <Text style={styles.metricEarnedVal}>
                +{summaryStats.lifetimeEarned.toLocaleString()} CI
              </Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>TOTAL REDEEMED</Text>
              <Text style={styles.metricRedeemedVal}>
                -{summaryStats.lifetimeRedeemed.toLocaleString()} CI
              </Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>EXPIRATION</Text>
              <Text style={styles.metricExpiryVal}>1 Year</Text>
            </View>
          </View>
        </View>

        {/* ── Search & Filter Controls ── */}
        <View style={styles.controlsSection}>
          {/* Search Input */}
          <View style={styles.searchBar}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="11" cy="11" r="8" />
              <Line x1="21" y1="21" x2="16.65" y2="16.65" />
            </Svg>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by merchant, voucher, or Ref ID..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            )}
          </View>

          {/* Segmented Filter Buttons */}
          <View style={styles.filterPillsRow}>
            <TouchableOpacity
              style={[styles.filterPill, filterType === 'ALL' && styles.filterPillActive]}
              onPress={() => setFilterType('ALL')}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterPillText, filterType === 'ALL' && styles.filterPillTextActive]}>
                All Transactions ({allEntries.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, filterType === 'CREDITED' && styles.filterPillActive]}
              onPress={() => setFilterType('CREDITED')}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterPillText, filterType === 'CREDITED' && styles.filterPillTextActive]}>
                Credited (+)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, filterType === 'DEBITED' && styles.filterPillActive]}
              onPress={() => setFilterType('DEBITED')}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterPillText, filterType === 'DEBITED' && styles.filterPillTextActive]}>
                Debited (-)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Transaction History Grouped ── */}
        <View style={styles.historySection}>
          {Object.keys(groupedEntries).length === 0 ? (
            <View style={styles.emptyCard}>
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Circle cx="12" cy="12" r="10" />
                <Line x1="12" y1="8" x2="12" y2="12" />
                <Line x1="12" y1="16" x2="12.01" y2="16" />
              </Svg>
              <Text style={styles.emptyTitle}>No Transactions Found</Text>
              <Text style={styles.emptySub}>Try adjusting your search query or filter</Text>
            </View>
          ) : (
            Object.keys(groupedEntries).map((groupKey) => (
              <View key={groupKey} style={styles.groupContainer}>
                <View style={styles.groupHeaderRow}>
                  <Text style={styles.groupHeaderText}>{groupKey}</Text>
                  <Text style={styles.groupCountText}>
                    {groupedEntries[groupKey].length} {groupedEntries[groupKey].length === 1 ? 'Entry' : 'Entries'}
                  </Text>
                </View>

                <View style={styles.ledgerCard}>
                  {groupedEntries[groupKey].map((item, idx) => {
                    const isCredited = item.type === 'CREDITED';
                    const isLast = idx === groupedEntries[groupKey].length - 1;

                    return (
                      <View key={item.id}>
                        <TouchableOpacity
                          style={styles.txRow}
                          activeOpacity={0.7}
                          onPress={() => setSelectedEntry(item)}
                        >
                          {/* Bank / Product Image with SVG Badge */}
                          <View style={styles.txIconBox}>
                            <LedgerEntryVisual entry={item} size="sm" />
                          </View>

                          {/* Middle Details */}
                          <View style={styles.txMainCol}>
                            <Text style={styles.txTitleText} numberOfLines={1}>
                              {item.title}
                            </Text>
                            <Text style={styles.txSubText} numberOfLines={1}>
                              {item.subtitle}
                            </Text>
                            <Text style={styles.txMetaText}>
                              {item.timeStr} • {item.refId}
                            </Text>
                          </View>

                          {/* Right Amount Col */}
                          <View style={styles.txRightCol}>
                            {/* Credited in GREEN, Debited in BLACK */}
                            <Text
                              style={[
                                styles.txAmountText,
                                isCredited ? styles.txAmountCredited : styles.txAmountDebited,
                              ]}
                            >
                              {isCredited ? `+${item.amount.toLocaleString()} CI` : `-${item.amount.toLocaleString()} CI`}
                            </Text>

                            <Text style={styles.txBalanceAfterText}>
                              Bal: {item.balanceAfter.toLocaleString()} CI
                            </Text>
                          </View>
                        </TouchableOpacity>

                        {!isLast && <View style={styles.txDivider} />}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </View>

        {/* Security / Verification Footer */}
        <View style={styles.footerNote}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </Svg>
          <Text style={styles.footerNoteText}>
            All CI reward points are cryptographically recorded and verified on Cikka Private Ledger.
          </Text>
        </View>
      </ScrollView>

      {/* ── Transaction Receipt Modal Drawer ── */}
      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEntry(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setSelectedEntry(null)}
          />

          <View style={[styles.receiptSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHandle} />

            {selectedEntry && (
              <>
                <View style={styles.receiptTopHeader}>
                  <View style={styles.receiptIconCircle}>
                    <LedgerEntryVisual entry={selectedEntry} size="lg" />
                  </View>
                  <Text style={styles.receiptSheetTitle}>{selectedEntry.title}</Text>
                  <Text style={styles.receiptSheetCategory}>{selectedEntry.category}</Text>

                  {/* Big Points Display */}
                  <View style={styles.receiptPointsRow}>
                    <Text
                      style={[
                        styles.receiptPointsLarge,
                        selectedEntry.type === 'CREDITED'
                          ? styles.receiptPointsCredited
                          : styles.receiptPointsDebited,
                      ]}
                    >
                      {selectedEntry.type === 'CREDITED'
                        ? `+${selectedEntry.amount.toLocaleString()} CI`
                        : `-${selectedEntry.amount.toLocaleString()} CI`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusPill,
                      selectedEntry.type === 'CREDITED' ? styles.statusPillGreen : styles.statusPillNeutral,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        selectedEntry.type === 'CREDITED'
                          ? styles.statusPillTextGreen
                          : styles.statusPillTextNeutral,
                      ]}
                    >
                      {selectedEntry.type === 'CREDITED' ? 'Points Credited • Confirmed' : 'Points Redeemed • Settled'}
                    </Text>
                  </View>
                </View>

                {/* Receipt Details Box */}
                <View style={styles.receiptDetailsBox}>
                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Transaction Reference</Text>
                    <Text style={styles.receiptFieldValueBold}>{selectedEntry.refId}</Text>
                  </View>

                  <View style={styles.receiptRowDivider} />

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Date &amp; Timestamp</Text>
                    <Text style={styles.receiptFieldValue}>
                      {selectedEntry.dateStr} at {selectedEntry.timeStr}
                    </Text>
                  </View>

                  <View style={styles.receiptRowDivider} />

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Closing Balance</Text>
                    <Text style={styles.receiptFieldValueBold}>
                      {selectedEntry.balanceAfter.toLocaleString()} CI
                    </Text>
                  </View>

                  <View style={styles.receiptRowDivider} />

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Verification Status</Text>
                    <Text style={[styles.receiptFieldValue, { color: '#16a34a', fontWeight: '700' }]}>
                      Authoritative
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.receiptActionsRow}>
                  <TouchableOpacity
                    style={styles.shareBtn}
                    onPress={() => handleShareReceipt(selectedEntry)}
                    activeOpacity={0.8}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Circle cx="18" cy="5" r="3" />
                      <Circle cx="6" cy="12" r="3" />
                      <Circle cx="18" cy="19" r="3" />
                      <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </Svg>
                    <Text style={styles.shareBtnText}>Share Receipt</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.closeSheetBtn}
                    onPress={() => setSelectedEntry(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.closeSheetBtnText}>Done</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  /* ── Top Navigation Bar ── */
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  topBarCenter: {
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  topBarSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 1,
  },
  circleNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
  },

  /* ── Hero Balance Card ── */
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  goldDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#eab308',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  proTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },
  proTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.5,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  balanceNumber: {
    fontSize: 36,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  balanceUnit: {
    fontSize: 18,
    fontWeight: '800',
    color: '#eab308',
  },
  valuationText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 3,
  },
  heroDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  metricEarnedVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#16a34a', // Emerald Green for earned
    fontVariant: ['tabular-nums'],
  },
  metricRedeemedVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a', // Solid Black for debited
    fontVariant: ['tabular-nums'],
  },
  metricExpiryVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#f1f5f9',
    marginHorizontal: 8,
  },

  /* ── Search & Filter Controls ── */
  controlsSection: {
    marginBottom: 20,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    paddingVertical: 0,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
  },
  filterPillActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },

  /* ── Grouped History Section ── */
  historySection: {
    gap: 20,
  },
  groupContainer: {
    gap: 10,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  groupHeaderText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  groupCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  ledgerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  txIconBox: {
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.16,
    shadowRadius: 2,
    elevation: 2,
  },
  txMainCol: {
    flex: 1,
    paddingRight: 10,
  },
  txTitleText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  txSubText: {
    fontSize: 11.5,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 2,
  },
  txMetaText: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '500',
  },
  txRightCol: {
    alignItems: 'flex-end',
  },
  txAmountText: {
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
  txAmountCredited: {
    color: '#16a34a', // Emerald Green for credited
  },
  txAmountDebited: {
    color: '#0f172a', // Solid Black for debited/removed
  },
  txBalanceAfterText: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  txDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 71,
  },

  /* Empty state */
  emptyCard: {
    padding: 40,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },

  /* Footer Note */
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    paddingHorizontal: 16,
  },
  footerNoteText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
    textAlign: 'center',
    flex: 1,
    lineHeight: 16,
  },

  /* Toast Notification */
  toastCard: {
    position: 'absolute',
    top: 90,
    left: 20,
    right: 20,
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    zIndex: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },

  /* ── Modal Drawer & Details Sheet ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  receiptSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 10,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  receiptTopHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  receiptIconCircle: {
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptSheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },
  receiptSheetCategory: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  receiptPointsRow: {
    marginTop: 10,
  },
  receiptPointsLarge: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  receiptPointsCredited: {
    color: '#16a34a',
  },
  receiptPointsDebited: {
    color: '#0f172a',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 10,
  },
  statusPillGreen: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  statusPillNeutral: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextGreen: {
    color: '#16a34a',
  },
  statusPillTextNeutral: {
    color: '#0f172a',
  },

  /* Details Box */
  receiptDetailsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 20,
  },
  receiptDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  receiptFieldLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  receiptFieldValue: {
    fontSize: 12.5,
    color: '#0f172a',
    fontWeight: '600',
  },
  receiptFieldValueBold: {
    fontSize: 12.5,
    color: '#0f172a',
    fontWeight: '800',
  },
  receiptRowDivider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 12,
  },

  /* Actions Row */
  receiptActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  shareBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  closeSheetBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0f172a',
  },
  closeSheetBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },

  /* ── Export Dialog Box ── */
  exportDialogBox: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 24,
    marginHorizontal: 28,
    marginBottom: 'auto',
    marginTop: 'auto',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  exportIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  exportTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 6,
  },
  exportSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  exportPrimaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  exportPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  exportCancelBtn: {
    paddingVertical: 8,
  },
  exportCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
});
