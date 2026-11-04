import '@/utils/applyGlobalFont';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
  BackHandler,
} from 'react-native';
import Svg, { Path, Rect, Line, Polyline, Circle, Polygon } from 'react-native-svg';
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getBbpsBillers,
  validateBbpsCustomer,
  fetchBbpsBill,
  BbpsBiller,
  BbpsBillDetails,
} from '@/api/cikkaPay';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface BbpsServiceScreenProps {
  category: string;
  title?: string;
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// ─────────────────────────────────────────────────────────────────────────────
// SERVICE CATEGORY ICONS
// ─────────────────────────────────────────────────────────────────────────────

function renderServiceIcon(categoryName: string, size: number = 26, color: string = '#0F172A') {
  const norm = categoryName.toLowerCase();

  if (norm.includes('mobile')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="6" y="2" width="12" height="20" rx="3" />
        <Line x1="12" y1="18" x2="12.01" y2="18" strokeWidth={2.5} />
      </Svg>
    );
  }
  if (norm.includes('electric')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Polygon points="13 2 4 13 11 13 10 22 20 11 13 11 14 2" />
      </Svg>
    );
  }
  if (norm.includes('dth')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 11a9 9 0 0 1 9 9" />
        <Path d="M4 4a16 16 0 0 1 16 16" />
        <Circle cx="5" cy="19" r="1.2" fill={color} stroke={color} strokeWidth={1} />
      </Svg>
    );
  }
  if (norm.includes('cable')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="3" y="7" width="18" height="14" rx="3" />
        <Polyline points="8 2 12 7 16 2" />
      </Svg>
    );
  }
  if (norm.includes('fastag')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="4" y="4" width="16" height="16" rx="3" />
        <Line x1="8" y1="9" x2="16" y2="9" />
        <Line x1="8" y1="13" x2="13" y2="13" />
      </Svg>
    );
  }
  if (norm.includes('gas') || norm.includes('piped')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 3.5c-2.4 3.8-4.2 6.2-4.2 9a4.2 4.2 0 0 0 8.4 0c0-2.8-1.8-5.2-4.2-9z" />
      </Svg>
    );
  }
  if (norm.includes('water')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 2.5C12 2.5 5.5 10 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" />
      </Svg>
    );
  }
  if (norm.includes('cylinder') || norm.includes('lpg')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="7.5" y="6" width="9" height="15" rx="3.5" />
        <Path d="M9.5 6V3.5h5V6" />
        <Line x1="10" y1="3.5" x2="14" y2="3.5" />
      </Svg>
    );
  }
  if (norm.includes('insur')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </Svg>
    );
  }
  if (norm.includes('loan')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="2" y="6" width="20" height="12" rx="2.5" />
        <Circle cx="12" cy="12" r="2" />
        <Line x1="6" y1="12" x2="6.01" y2="12" strokeWidth={2.5} />
        <Line x1="18" y1="12" x2="18.01" y2="12" strokeWidth={2.5} />
      </Svg>
    );
  }
  if (norm.includes('tax')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <Polyline points="14 2 14 8 20 8" />
        <Line x1="9" y1="12" x2="15" y2="12" />
        <Line x1="9" y1="15.5" x2="15" y2="15.5" />
      </Svg>
    );
  }
  if (norm.includes('gst')) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M7 20V10a5 5 0 0 1 10 0v10" />
        <Line x1="4" y1="20" x2="20" y2="20" />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x="2" y="4" width="20" height="16" rx="3" />
      <Line x1="2" y1="10" x2="22" y2="10" />
    </Svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SHORT NAME HELPER FOR 4-COLUMN COMPACT GRID
// ─────────────────────────────────────────────────────────────────────────────

function getBillerShortName(billerName: string, category: string): string {
  const norm = billerName.toLowerCase();

  // Mobile / Telecom
  if (norm.includes('jio')) return 'Jio';
  if (norm.includes('airtel')) return 'Airtel';
  if (norm.includes('vodafone') || norm.includes('vi')) return 'Vi';
  if (norm.includes('bsnl')) return 'BSNL';

  // Electricity
  if (norm.includes('bescom')) return 'BESCOM';
  if (norm.includes('tata power')) return 'Tata Power';
  if (norm.includes('adani')) return 'Adani Power';
  if (norm.includes('bses rajdhani')) return 'BSES\nRajdhani';
  if (norm.includes('bses yamuna')) return 'BSES\nYamuna';
  if (norm.includes('msedcl') || norm.includes('mahavitaran')) return 'MSEDCL';
  if (norm.includes('uppcl')) return 'UPPCL';
  if (norm.includes('tangedco') || norm.includes('tneb')) return 'TANGEDCO';
  if (norm.includes('cesc')) return 'CESC';
  if (norm.includes('torrent')) return 'Torrent';

  // DTH
  if (norm.includes('tata play') || norm.includes('tata sky')) return 'Tata Play';
  if (norm.includes('airtel') && category.toLowerCase().includes('dth')) return 'Airtel DTH';
  if (norm.includes('dish tv')) return 'Dish TV';
  if (norm.includes('sun direct')) return 'Sun Direct';
  if (norm.includes('d2h')) return 'D2H';

  // FASTag
  if (norm.includes('icici')) return 'ICICI';
  if (norm.includes('hdfc')) return 'HDFC';
  if (norm.includes('sbi') || norm.includes('state bank')) return 'SBI';
  if (norm.includes('paytm')) return 'Paytm';
  if (norm.includes('axis')) return 'Axis';
  if (norm.includes('kotak')) return 'Kotak';
  if (norm.includes('idfc')) return 'IDFC';

  // Gas & Cylinder
  if (norm.includes('igl')) return 'IGL';
  if (norm.includes('mgl')) return 'MGL';
  if (norm.includes('indane')) return 'Indane';
  if (norm.includes('bharat gas')) return 'Bharat Gas';
  if (norm.includes('hp gas')) return 'HP Gas';

  // Water
  if (norm.includes('djb') || norm.includes('delhi jal')) return 'DJB';
  if (norm.includes('bwssb')) return 'BWSSB';
  if (norm.includes('mcgm') || norm.includes('bmc')) return 'BMC';

  // Loans & Finance
  if (norm.includes('bajaj')) return 'Bajaj';
  if (norm.includes('muthoot')) return 'Muthoot';
  if (norm.includes('tata capital')) return 'Tata Capital';

  // Insurance
  if (norm.includes('lic')) return 'LIC';
  if (norm.includes('hdfc life')) return 'HDFC Life';
  if (norm.includes('sbi life')) return 'SBI Life';
  if (norm.includes('icici pru')) return 'ICICI Pru';

  // Taxes
  if (norm.includes('mcd')) return 'MCD';
  if (norm.includes('bbmp')) return 'BBMP';
  if (norm.includes('gst')) return 'GST';

  // Acronym inside parentheses if present e.g. (BESCOM), (AEML)
  const paren = billerName.match(/\(([A-Z0-9\s&]+)\)/);
  if (paren && paren[1].length <= 8) return paren[1];

  const words = billerName.split(' ');
  if (words.length >= 2 && words[0].length <= 8) {
    return `${words[0]} ${words[1]}`;
  }
  return billerName.length > 12 ? billerName.slice(0, 10) + '...' : billerName;
}

// ─────────────────────────────────────────────────────────────────────────────
// RICH BRAND LOGO RESOLVER & COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

interface BrandTheme {
  bg: string;
  fg: string;
  accent: string;
  shortName: string;
  iconType: 'tata' | 'adani' | 'bescom' | 'bses' | 'mseb' | 'jio' | 'airtel' | 'vi' | 'bsnl' | 'sbi' | 'hdfc' | 'icici' | 'axis' | 'kotak' | 'paytm' | 'gas' | 'water' | 'lic' | 'bajaj' | 'muthoot' | 'gst' | 'bolt' | 'flame' | 'generic';
}

function resolveBrandTheme(billerName: string, category: string): BrandTheme {
  const norm = (billerName + ' ' + category).toLowerCase();

  // Electricity
  if (norm.includes('bescom')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#38BDF8', shortName: 'BESCOM', iconType: 'bescom' };
  }
  if (norm.includes('tata power') || norm.includes('tatapwr')) {
    return { bg: '#00539F', fg: '#FFFFFF', accent: '#60A5FA', shortName: 'TATA', iconType: 'tata' };
  }
  if (norm.includes('adani')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#F59E0B', shortName: 'ADANI', iconType: 'adani' };
  }
  if (norm.includes('bses')) {
    return { bg: '#E11D48', fg: '#FFFFFF', accent: '#FDA4AF', shortName: 'BSES', iconType: 'bses' };
  }
  if (norm.includes('msedcl') || norm.includes('mahavitaran') || norm.includes('mseb')) {
    return { bg: '#D97706', fg: '#FFFFFF', accent: '#FDE68A', shortName: 'MAHA', iconType: 'mseb' };
  }
  if (norm.includes('uppcl')) {
    return { bg: '#15803D', fg: '#FFFFFF', accent: '#86EFAC', shortName: 'UPPCL', iconType: 'bolt' };
  }
  if (norm.includes('tangedco') || norm.includes('tneb')) {
    return { bg: '#0F766E', fg: '#FFFFFF', accent: '#5EEAD4', shortName: 'TNEB', iconType: 'bolt' };
  }
  if (norm.includes('torrent')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#38BDF8', shortName: 'TORRENT', iconType: 'bolt' };
  }
  if (norm.includes('cesc')) {
    return { bg: '#BE123C', fg: '#FFFFFF', accent: '#FDA4AF', shortName: 'CESC', iconType: 'bolt' };
  }

  // Telecom / Mobile
  if (norm.includes('jio')) {
    return { bg: '#0A2885', fg: '#FFFFFF', accent: '#38BDF8', shortName: 'Jio', iconType: 'jio' };
  }
  if (norm.includes('airtel')) {
    return { bg: '#E40000', fg: '#FFFFFF', accent: '#FECACA', shortName: 'airtel', iconType: 'airtel' };
  }
  if (norm.includes('vi') || norm.includes('vodafone') || norm.includes('idea')) {
    return { bg: '#ED1B24', fg: '#FFFFFF', accent: '#FDE047', shortName: 'Vi', iconType: 'vi' };
  }
  if (norm.includes('bsnl')) {
    return { bg: '#0054A6', fg: '#FFFFFF', accent: '#FB923C', shortName: 'BSNL', iconType: 'bsnl' };
  }

  // DTH / Cable
  if (norm.includes('tata play') || norm.includes('tata sky')) {
    return { bg: '#681A7D', fg: '#FFFFFF', accent: '#F472B6', shortName: 'TATA Play', iconType: 'tata' };
  }
  if (norm.includes('dish tv') || norm.includes('dishtv')) {
    return { bg: '#E31837', fg: '#FFFFFF', accent: '#FCA5A5', shortName: 'dish tv', iconType: 'generic' };
  }
  if (norm.includes('sun direct')) {
    return { bg: '#EA580C', fg: '#FFFFFF', accent: '#FDE047', shortName: 'SUN', iconType: 'generic' };
  }

  // FASTag / Banking
  if (norm.includes('icici')) {
    return { bg: '#C2410C', fg: '#FFFFFF', accent: '#FDBA74', shortName: 'ICICI', iconType: 'icici' };
  }
  if (norm.includes('hdfc')) {
    return { bg: '#004C8F', fg: '#FFFFFF', accent: '#EF4444', shortName: 'HDFC', iconType: 'hdfc' };
  }
  if (norm.includes('sbi') || norm.includes('state bank')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#BAE6FD', shortName: 'SBI', iconType: 'sbi' };
  }
  if (norm.includes('paytm')) {
    return { bg: '#00BAF2', fg: '#002970', accent: '#002970', shortName: 'Paytm', iconType: 'paytm' };
  }
  if (norm.includes('axis')) {
    return { bg: '#97144D', fg: '#FFFFFF', accent: '#F472B6', shortName: 'AXIS', iconType: 'axis' };
  }
  if (norm.includes('kotak')) {
    return { bg: '#ED1C24', fg: '#FFFFFF', accent: '#FECACA', shortName: 'KOTAK', iconType: 'kotak' };
  }

  // Gas & Cylinder
  if (norm.includes('igl') || norm.includes('indraprastha')) {
    return { bg: '#16A34A', fg: '#FFFFFF', accent: '#86EFAC', shortName: 'IGL', iconType: 'gas' };
  }
  if (norm.includes('mgl') || norm.includes('mahanagar gas')) {
    return { bg: '#2563EB', fg: '#FFFFFF', accent: '#93C5FD', shortName: 'MGL', iconType: 'gas' };
  }
  if (norm.includes('indane') || norm.includes('indian oil')) {
    return { bg: '#EA580C', fg: '#FFFFFF', accent: '#1E3A8A', shortName: 'Indane', iconType: 'flame' };
  }
  if (norm.includes('bharat gas') || norm.includes('bpcl')) {
    return { bg: '#CA8A04', fg: '#FFFFFF', accent: '#1E3A8A', shortName: 'Bharat', iconType: 'flame' };
  }
  if (norm.includes('hp gas') || norm.includes('hpcl')) {
    return { bg: '#1E3A8A', fg: '#FFFFFF', accent: '#EF4444', shortName: 'HP Gas', iconType: 'flame' };
  }

  // Water
  if (norm.includes('djb') || norm.includes('delhi jal')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#7DD3FC', shortName: 'DJB', iconType: 'water' };
  }
  if (norm.includes('bwssb') || norm.includes('bangalore water')) {
    return { bg: '#059669', fg: '#FFFFFF', accent: '#6EE7B7', shortName: 'BWSSB', iconType: 'water' };
  }

  // Loans & Finance
  if (norm.includes('bajaj')) {
    return { bg: '#004B8D', fg: '#FFFFFF', accent: '#60A5FA', shortName: 'BAJAJ', iconType: 'bajaj' };
  }
  if (norm.includes('muthoot')) {
    return { bg: '#B91C1C', fg: '#FFFFFF', accent: '#FDE047', shortName: 'MUTHOOT', iconType: 'muthoot' };
  }

  // Insurance
  if (norm.includes('lic')) {
    return { bg: '#D97706', fg: '#FFFFFF', accent: '#1E3A8A', shortName: 'LIC', iconType: 'lic' };
  }

  // GST & Taxes
  if (norm.includes('gst') || norm.includes('tax')) {
    return { bg: '#1E3A8A', fg: '#FFFFFF', accent: '#10B981', shortName: 'GST', iconType: 'gst' };
  }

  // Category fallbacks
  if (category.toLowerCase().includes('electric')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#FDE047', shortName: billerName.slice(0, 4).toUpperCase(), iconType: 'bolt' };
  }
  if (category.toLowerCase().includes('gas') || category.toLowerCase().includes('cylinder')) {
    return { bg: '#EA580C', fg: '#FFFFFF', accent: '#FDE047', shortName: billerName.slice(0, 4).toUpperCase(), iconType: 'flame' };
  }
  if (category.toLowerCase().includes('water')) {
    return { bg: '#0284C7', fg: '#FFFFFF', accent: '#7DD3FC', shortName: billerName.slice(0, 4).toUpperCase(), iconType: 'water' };
  }

  return {
    bg: '#0F172A',
    fg: '#FFFFFF',
    accent: '#94A3B8',
    shortName: billerName.slice(0, 4).toUpperCase(),
    iconType: 'generic',
  };
}

export function BillerLogo({
  biller,
  size = 40,
}: {
  biller: BbpsBiller;
  size?: number;
}) {
  const theme = useMemo(() => resolveBrandTheme(biller.billerName, biller.category), [biller.billerName, biller.category]);
  const [imageFailed, setImageFailed] = useState(false);

  // Check if biller has a valid external image URL (excluding default ui-avatars)
  const isRealImage = biller.logoUrl && !biller.logoUrl.includes('ui-avatars.com');

  if (isRealImage && !imageFailed) {
    return (
      <View style={[styles.logoWrapper, { width: size, height: size, borderRadius: size * 0.3 }]}>
        <ExpoImage
          source={{ uri: biller.logoUrl! }}
          style={{ width: size, height: size, borderRadius: size * 0.3 }}
          contentFit="contain"
          onError={() => setImageFailed(true)}
        />
      </View>
    );
  }

  // Render stylized SVG Brand Emblem
  return (
    <View
      style={[
        styles.logoWrapper,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: theme.bg,
        },
      ]}
    >
      {/* Brand Specific Graphical Mark */}
      {theme.iconType === 'bescom' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill={theme.accent}>
            <Polygon points="13 2 4 13 11 13 10 22 20 11 13 11 14 2" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.17 }]}>BESCOM</Text>
        </View>
      )}

      {theme.iconType === 'tata' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="4" y1="6" x2="20" y2="6" />
            <Line x1="12" y1="6" x2="12" y2="20" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.17 }]}>TATA</Text>
        </View>
      )}

      {theme.iconType === 'adani' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.46} height={size * 0.35} viewBox="0 0 24 16" fill="none">
            <Path d="M2 14C6 4 18 4 22 14" stroke="#F59E0B" strokeWidth={3} strokeLinecap="round" />
            <Path d="M5 14C8 7 16 7 19 14" stroke="#10B981" strokeWidth={2.5} strokeLinecap="round" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]}>adani</Text>
        </View>
      )}

      {theme.iconType === 'bses' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="#FFFFFF">
            <Polygon points="12 2 15 9 22 9 17 14 19 21 12 17 5 21 7 14 2 9 9 9 12 2" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.18 }]}>BSES</Text>
        </View>
      )}

      {theme.iconType === 'mseb' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill={theme.accent}>
            <Polygon points="13 2 4 13 11 13 10 22 20 11 13 11 14 2" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]}>MSEDCL</Text>
        </View>
      )}

      {theme.iconType === 'jio' && (
        <View style={styles.brandMarkCenter}>
          <Text style={[styles.jioText, { fontSize: size * 0.44 }]}>Jio</Text>
        </View>
      )}

      {theme.iconType === 'airtel' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.4} viewBox="0 0 24 20" fill="none">
            <Path d="M3 17C7 7 17 7 21 17C18 3 6 3 3 17Z" fill="#FFFFFF" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]}>airtel</Text>
        </View>
      )}

      {theme.iconType === 'vi' && (
        <View style={styles.brandMarkCenter}>
          <Text style={[styles.viText, { fontSize: size * 0.44 }]}>
            V<Text style={{ color: '#FDE047' }}>i</Text>
          </Text>
        </View>
      )}

      {theme.iconType === 'sbi' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="#FFFFFF">
            <Circle cx="12" cy="12" r="10" />
            <Circle cx="12" cy="12" r="4.2" fill={theme.bg} />
            <Rect x="10.8" y="12" width="2.4" height="9.5" fill={theme.bg} />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]}>SBI</Text>
        </View>
      )}

      {theme.iconType === 'hdfc' && (
        <View style={styles.brandMarkCol}>
          <View style={[styles.hdfcBox, { width: size * 0.46, height: size * 0.46 }]}>
            <View style={styles.hdfcRedH} />
            <View style={styles.hdfcRedV} />
            <View style={styles.hdfcCenter} />
          </View>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]}>HDFC</Text>
        </View>
      )}

      {theme.iconType === 'icici' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="#FFFFFF">
            <Circle cx="12" cy="6" r="3.2" />
            <Path d="M8 12h8v8H8z" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]}>ICICI</Text>
        </View>
      )}

      {theme.iconType === 'paytm' && (
        <View style={styles.brandMarkCenter}>
          <Text style={[styles.paytmText, { fontSize: size * 0.22 }]}>Paytm</Text>
        </View>
      )}

      {theme.iconType === 'gas' || theme.iconType === 'flame' ? (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 3.5c-2.4 3.8-4.2 6.2-4.2 9a4.2 4.2 0 0 0 8.4 0c0-2.8-1.8-5.2-4.2-9z" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]} numberOfLines={1}>
            {theme.shortName}
          </Text>
        </View>
      ) : null}

      {theme.iconType === 'water' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 2.5C12 2.5 5.5 10 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]} numberOfLines={1}>
            {theme.shortName}
          </Text>
        </View>
      )}

      {theme.iconType === 'bolt' && (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill={theme.accent}>
            <Polygon points="13 2 4 13 11 13 10 22 20 11 13 11 14 2" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]} numberOfLines={1}>
            {theme.shortName}
          </Text>
        </View>
      )}

      {theme.iconType === 'generic' || (!['bescom', 'tata', 'adani', 'bses', 'mseb', 'jio', 'airtel', 'vi', 'sbi', 'hdfc', 'icici', 'paytm', 'gas', 'flame', 'water', 'bolt'].includes(theme.iconType)) ? (
        <View style={styles.brandMarkCol}>
          <Svg width={size * 0.4} height={size * 0.4} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="2" y="4" width="20" height="16" rx="3" />
            <Line x1="2" y1="10" x2="22" y2="10" />
          </Svg>
          <Text style={[styles.brandTextPill, { fontSize: size * 0.16 }]} numberOfLines={1}>
            {theme.shortName}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN SCREEN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

export default function BbpsServiceScreen({
  category,
  title,
  onNavigate,
  onBack,
  data,
}: BbpsServiceScreenProps) {
  const insets = useSafeAreaInsets();
  const screenTitle = title || category;

  // View state: 'biller_selection' | 'customer_form' | 'bill_preview'
  const [step, setStep] = useState<'biller_selection' | 'customer_form' | 'bill_preview'>('biller_selection');
  const [searchQuery, setSearchQuery] = useState('');
  const [billers, setBillers] = useState<BbpsBiller[]>([]);
  const [loadingBillers, setLoadingBillers] = useState(true);
  const [selectedBiller, setSelectedBiller] = useState<BbpsBiller | null>(null);

  // Form input values
  const [customerParams, setCustomerParams] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isVerifying, setIsVerifying] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetched bill details
  const [fetchedBill, setFetchedBill] = useState<BbpsBillDetails | null>(null);

  // Search input focus state
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Layout presentation mode (4-column grid is primary and default)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Handle hardware back
  const handleHardwareBack = useCallback(() => {
    if (step === 'bill_preview') {
      setStep('customer_form');
      return true;
    }
    if (step === 'customer_form') {
      setStep('biller_selection');
      setSelectedBiller(null);
      return true;
    }
    if (onBack) {
      onBack();
      return true;
    }
    return false;
  }, [step, onBack]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => sub.remove();
  }, [handleHardwareBack]);

  // Load billers on mount
  useEffect(() => {
    loadBillers(category);
  }, [category]);

  const loadBillers = async (cat: string, search?: string) => {
    setLoadingBillers(true);
    try {
      const data = await getBbpsBillers(cat, search);
      setBillers(data);
    } catch (_err) {
      setBillers([]);
    } finally {
      setLoadingBillers(false);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    loadBillers(category, text);
  };

  const handleSelectBiller = (biller: BbpsBiller) => {
    setSelectedBiller(biller);
    setCustomerParams({});
    setFormErrors({});
    setFetchError(null);
    setStep('customer_form');
  };

  const handleParamChange = (paramId: string, value: string) => {
    setCustomerParams((prev) => ({ ...prev, [paramId]: value }));
    if (formErrors[paramId]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[paramId];
        return next;
      });
    }
  };

  const handleValidateAndFetch = async () => {
    if (!selectedBiller) return;

    // Validate mandatory fields
    const errors: Record<string, string> = {};
    for (const p of selectedBiller.customerParams) {
      const val = customerParams[p.paramId];
      if (p.isMandatory && (!val || val.trim() === '')) {
        errors[p.paramId] = `${p.paramName} is required`;
      } else if (val && p.minLength && val.length < p.minLength) {
        errors[p.paramId] = `Must be at least ${p.minLength} characters`;
      } else if (val && p.maxLength && val.length > p.maxLength) {
        errors[p.paramId] = `Cannot exceed ${p.maxLength} characters`;
      } else if (val && p.regex) {
        try {
          const reg = new RegExp(p.regex);
          if (!reg.test(val)) {
            errors[p.paramId] = p.hint || `Invalid format for ${p.paramName}`;
          }
        } catch (_e) {}
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsVerifying(true);
    setFetchError(null);

    try {
      // Step A: Pre-validation if supported
      try {
        const validation = await validateBbpsCustomer(selectedBiller.billerId, customerParams);
        if (!validation.isValid && validation.validationStatus === 'INVALID') {
          setFetchError(validation.message || 'Customer details validation failed.');
          setIsVerifying(false);
          return;
        }
      } catch (_valErr) {}

      // Step B: Fetch Bill
      const bill = await fetchBbpsBill(selectedBiller.billerId, customerParams);
      if (!bill || !bill.platformBillId) {
        throw new Error('No outstanding bill found for this account.');
      }

      setFetchedBill(bill);
      setStep('bill_preview');
    } catch (err: any) {
      setFetchError(err.message || 'Unable to fetch bill. Please verify the entered details.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleProceedToPayment = () => {
    if (!fetchedBill || !selectedBiller) return;

    onNavigate?.('payment-options', {
      amount: `₹${fetchedBill.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      platformBillId: fetchedBill.platformBillId,
      billerId: selectedBiller.billerId,
      billerName: selectedBiller.billerName,
      cardName: selectedBiller.billerName,
      dueText: fetchedBill.dueDate ? `Due on ${fetchedBill.dueDate}` : 'Due on verification',
      customerParams,
      customerName: fetchedBill.customerName,
      service: category,
      from: 'pay',
    });
  };

  const placeholderText = useMemo(() => {
    const norm = category.toLowerCase();
    if (norm.includes('electric')) return 'Search electricity board (BESCOM, Tata Power...)...';
    if (norm.includes('mobile')) return 'Search mobile operator (Jio, Airtel, Vi...)...';
    if (norm.includes('dth')) return 'Search DTH provider (Tata Play, Airtel, Dish TV...)...';
    if (norm.includes('fastag')) return 'Search FASTag issuing bank (ICICI, HDFC...)...';
    if (norm.includes('gas') || norm.includes('piped')) return 'Search gas agency (IGL, Mahanagar Gas...)...';
    if (norm.includes('water')) return 'Search water authority (BWSSB, DJB...)...';
    if (norm.includes('cylinder')) return 'Search LPG distributor (Indane, Bharat Gas...)...';
    if (norm.includes('loan')) return 'Search lender or bank (Bajaj Finserv, HDB...)...';
    if (norm.includes('insur')) return 'Search insurance provider (LIC, HDFC Life...)...';
    return `Search ${category} providers...`;
  }, [category]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Safe Area & Navigation Bar */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={styles.headerInner}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={handleHardwareBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="15 18 9 12 15 6" />
            </Svg>
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {screenTitle}
            </Text>
          </View>

          <View style={styles.trustBadge}>
            <Text style={styles.trustBadgeText}>Secure</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* STEP 1: BILLER SELECTION (4 IN ONE ROW WITH SMALL SQUIRCLE BOXES LIKE SECOND PHOTO) */}
          {step === 'biller_selection' && (
            <View style={styles.stepContainer}>
              

              {/* Search Bar */}
              <View style={[styles.searchBox, isSearchFocused && styles.searchBoxFocused]}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Circle cx="11" cy="11" r="8" />
                  <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                </Svg>
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={handleSearchChange}
                  placeholder={placeholderText}
                  placeholderTextColor="#94A3B8"
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  autoCorrect={false}
                  clearButtonMode="while-editing"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => handleSearchChange('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Circle cx="12" cy="12" r="10" />
                      <Line x1="15" y1="9" x2="9" y2="15" />
                      <Line x1="9" y1="9" x2="15" y2="15" />
                    </Svg>
                  </TouchableOpacity>
                )}
              </View>

              {/* Section Header with View Toggle */}
              <View style={styles.sectionTitleRow}>
                <View style={styles.sectionTitleLeft}>
                  <Text style={styles.sectionTitle}>Available Providers</Text>
                  <Text style={styles.billerCountBadge}>{billers.length} Active</Text>
                </View>
                <View style={styles.viewToggleGroup}>
                  <TouchableOpacity
                    style={[styles.toggleBtn, viewMode === 'grid' && styles.toggleBtnActive]}
                    onPress={() => setViewMode('grid')}
                    activeOpacity={0.7}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={viewMode === 'grid' ? '#0F172A' : '#94A3B8'} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="3" y="3" width="7" height="7" rx="1.5" />
                      <Rect x="14" y="3" width="7" height="7" rx="1.5" />
                      <Rect x="14" y="14" width="7" height="7" rx="1.5" />
                      <Rect x="3" y="14" width="7" height="7" rx="1.5" />
                    </Svg>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
                    onPress={() => setViewMode('list')}
                    activeOpacity={0.7}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={viewMode === 'list' ? '#0F172A' : '#94A3B8'} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Line x1="8" y1="6" x2="21" y2="6" />
                      <Line x1="8" y1="12" x2="21" y2="12" />
                      <Line x1="8" y1="18" x2="21" y2="18" />
                      <Line x1="3" y1="6" x2="3.01" y2="6" strokeWidth={3} />
                      <Line x1="3" y1="12" x2="3.01" y2="12" strokeWidth={3} />
                      <Line x1="3" y1="18" x2="3.01" y2="18" strokeWidth={3} />
                    </Svg>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Loading State */}
              {loadingBillers ? (
                <View style={styles.loaderContainer}>
                  <ActivityIndicator size="small" color="#0F172A" />
                  <Text style={styles.loaderText}>Discovering live Setu BBPS billers...</Text>
                </View>
              ) : billers.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <View style={styles.emptyIconCircle}>
                    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Circle cx="11" cy="11" r="8" />
                      <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </Svg>
                  </View>
                  <Text style={styles.emptyTitle}>No Billers Found</Text>
                  <Text style={styles.emptySubtitle}>
                    We couldn&apos;t find any provider matching &quot;{searchQuery}&quot;. Please try another keyword or region name.
                  </Text>
                </View>
              ) : viewMode === 'grid' ? (
                /* ── 4 IN ONE ROW GRID FORMAT (EXACT STYLE OF SECOND PHOTO) ── */
                <View style={styles.grid4CardWrap}>
                  <View style={styles.grid4}>
                    {billers.map((biller) => (
                      <TouchableOpacity
                        key={biller.id || biller.billerId}
                        style={styles.gridItem4}
                        activeOpacity={0.7}
                        onPress={() => handleSelectBiller(biller)}
                      >
                        {/* Squircle Box — 56x56 px with rounded corners and centered logo */}
                        <View style={styles.serviceIconSquircle}>
                          <BillerLogo biller={biller} size={54} />
                        </View>
                        {/* Title Underneath — centered bold text like second photo */}
                        <Text style={styles.serviceItemLabel} numberOfLines={2}>
                          {getBillerShortName(biller.billerName, biller.category || category)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : (
                /* ── LIST FORMAT (OPTIONAL) ── */
                <View style={styles.billerList}>
                  {billers.map((biller) => (
                    <TouchableOpacity
                      key={biller.id || biller.billerId}
                      style={styles.billerCard}
                      activeOpacity={0.7}
                      onPress={() => handleSelectBiller(biller)}
                    >
                      <BillerLogo biller={biller} size={44} />
                      <View style={styles.billerInfoCol}>
                        <Text style={styles.billerName} numberOfLines={2}>
                          {biller.billerName}
                        </Text>
                        <View style={styles.billerMetaRow}>
                          <Text style={styles.billerRegion}>
                            {biller.coverageArea || 'National Provider'}
                          </Text>
                          <View style={styles.metaDot} />
                          <Text style={styles.instantFetchText}>Instant Fetch</Text>
                        </View>
                      </View>
                      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* STEP 2: CUSTOMER PARAMETER FORM */}
          {step === 'customer_form' && selectedBiller && (
            <View style={styles.stepContainer}>
              {/* Selected Provider Card with Real Logo */}
              <View style={styles.selectedBillerCard}>
                <View style={styles.selectedBillerLeft}>
                  <BillerLogo biller={selectedBiller} size={44} />
                  <View style={styles.selectedBillerDetails}>
                    <Text style={styles.selectedBillerName} numberOfLines={1}>
                      {selectedBiller.billerName}
                    </Text>
                    <Text style={styles.selectedBillerCat}>
                      {selectedBiller.category} &bull; {selectedBiller.coverageArea || 'Verified Biller'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.changeBillerBtn}
                  onPress={() => {
                    setStep('biller_selection');
                    setSelectedBiller(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.changeBillerText}>Change</Text>
                </TouchableOpacity>
              </View>

              {/* Instructions banner */}
              <View style={styles.instructionBanner}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Circle cx="12" cy="12" r="10" />
                  <Line x1="12" y1="16" x2="12" y2="12" />
                  <Line x1="12" y1="8" x2="12.01" y2="8" strokeWidth={2.5} />
                </Svg>
                <Text style={styles.instructionText}>
                  Please enter the account or consumer identifier as printed on your recent invoice.
                </Text>
              </View>

              {/* Dynamic Fields */}
              <View style={styles.formContainer}>
                {selectedBiller.customerParams.map((param) => {
                  const error = formErrors[param.paramId];
                  const isNumeric = param.dataType === 'NUMERIC';

                  return (
                    <View key={param.paramId} style={styles.inputGroup}>
                      <View style={styles.inputLabelRow}>
                        <Text style={styles.inputLabel}>
                          {param.paramName}
                          {param.isMandatory && <Text style={styles.requiredStar}> *</Text>}
                        </Text>
                        {param.hint && (
                          <Text style={styles.inputHint}>{param.hint}</Text>
                        )}
                      </View>

                      <TextInput
                        style={[styles.textInput, error ? styles.textInputError : null]}
                        value={customerParams[param.paramId] || ''}
                        onChangeText={(val) => handleParamChange(param.paramId, val)}
                        placeholder={`Enter ${param.paramName}`}
                        placeholderTextColor="#94A3B8"
                        keyboardType={isNumeric ? 'number-pad' : 'default'}
                        autoCapitalize={isNumeric ? 'none' : 'characters'}
                        autoCorrect={false}
                        maxLength={param.maxLength}
                      />

                      {error && (
                        <View style={styles.errorRow}>
                          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                            <Circle cx="12" cy="12" r="10" />
                            <Line x1="12" y1="8" x2="12" y2="12" />
                            <Line x1="12" y1="16" x2="12.01" y2="16" strokeWidth={2.5} />
                          </Svg>
                          <Text style={styles.errorText}>{error}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* Global Fetch Error Banner */}
              {fetchError && (
                <View style={styles.globalErrorBanner}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Circle cx="12" cy="12" r="10" />
                    <Line x1="12" y1="8" x2="12" y2="12" />
                    <Line x1="12" y1="16" x2="12.01" y2="16" strokeWidth={2.5} />
                  </Svg>
                  <Text style={styles.globalErrorText}>{fetchError}</Text>
                </View>
              )}

              {/* Fetch Button */}
              <TouchableOpacity
                style={[styles.primaryButton, isVerifying && styles.primaryButtonDisabled]}
                onPress={handleValidateAndFetch}
                disabled={isVerifying}
                activeOpacity={0.85}
              >
                {isVerifying ? (
                  <View style={styles.buttonLoadingRow}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.primaryButtonText}>Verifying with Bharat BillPay...</Text>
                  </View>
                ) : (
                  <View style={styles.buttonRow}>
                    <Text style={styles.primaryButtonText}>Fetch &amp; View Outstanding Bill</Text>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 3: BILL PREVIEW */}
          {step === 'bill_preview' && fetchedBill && selectedBiller && (
            <View style={styles.stepContainer}>
              {/* Verified Ribbon */}
              <View style={styles.verifiedRibbon}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <Polyline points="22 4 12 14.01 9 11.01" />
                </Svg>
                <Text style={styles.verifiedRibbonText}>
                  Official Bill Verified by Bharat BillPay
                </Text>
              </View>

              {/* Invoice Card with Real Logo */}
              <View style={styles.invoiceCard}>
                <View style={styles.invoiceHeader}>
                  <BillerLogo biller={selectedBiller} size={46} />
                  <View style={styles.invoiceProviderInfo}>
                    <Text style={styles.invoiceProviderName} numberOfLines={1}>
                      {fetchedBill.billerName || selectedBiller.billerName}
                    </Text>
                    <Text style={styles.invoiceCustomerName}>
                      Customer: {fetchedBill.customerName || 'Verified Payer'}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Outstanding Amount Showcase */}
                <View style={styles.amountShowcase}>
                  <Text style={styles.amountLabel}>Total Outstanding Amount</Text>
                  <Text style={styles.amountValue}>
                    ₹{fetchedBill.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  {fetchedBill.dueDate && (
                    <View style={styles.dueDatePill}>
                      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                        <Circle cx="12" cy="12" r="10" />
                        <Polyline points="12 6 12 12 16 14" />
                      </Svg>
                      <Text style={styles.dueDateText}>Due Date: {fetchedBill.dueDate}</Text>
                    </View>
                  )}
                </View>

                {/* Line Items breakdown if available */}
                {fetchedBill.items && fetchedBill.items.length > 0 && (
                  <View style={styles.billBreakdownWrap}>
                    <Text style={styles.breakdownHeader}>Bill Breakdown</Text>
                    {fetchedBill.items.map((item, idx) => (
                      <View key={idx} style={styles.breakdownRow}>
                        <Text style={styles.breakdownItemName}>{item.name}</Text>
                        <Text style={styles.breakdownItemVal}>₹{item.amount.toFixed(2)}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.divider} />

                {/* Account References */}
                <View style={styles.metaKeyValues}>
                  {Object.entries(customerParams).map(([k, v]) => (
                    <View key={k} style={styles.metaRow}>
                      <Text style={styles.metaKey}>{k.toUpperCase().replace(/_/g, ' ')}</Text>
                      <Text style={styles.metaVal}>{v}</Text>
                    </View>
                  ))}
                  <View style={styles.metaRow}>
                    <Text style={styles.metaKey}>PLATFORM BILL ID</Text>
                    <Text style={styles.metaValMono}>{fetchedBill.platformBillId}</Text>
                  </View>
                </View>
              </View>

              {/* Cikka Rewards Callout */}
              <View style={styles.rewardsCallout}>
                <View style={styles.rewardsIconBox}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </Svg>
                </View>
                <View style={styles.rewardsTextCol}>
                  <Text style={styles.rewardsHeading}>Double CI Points &amp; ₹5 Cashback</Text>
                  <Text style={styles.rewardsSub}>
                    Pay securely using UPI, Credit Card, or Netbanking to earn instant Cikka rewards.
                  </Text>
                </View>
              </View>

              {/* Action Buttons */}
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleProceedToPayment}
                activeOpacity={0.85}
              >
                <View style={styles.buttonRow}>
                  <Text style={styles.primaryButtonText}>
                    Proceed to Pay ₹{fetchedBill.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="9 18 15 12 9 6" />
                  </Svg>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setStep('customer_form')}
                activeOpacity={0.7}
              >
                <Text style={styles.secondaryButtonText}>Back to Account Details</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
    zIndex: 10,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  headerSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  bbpsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  trustBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#059669',
  },
  body: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  stepContainer: {
    width: '100%',
  },

  /* ── Hero Banner ── */
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6 },
      android: { elevation: 1 },
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.04)' } as any,
    }),
  },
  heroIconBox: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#EBF4FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  heroTextCol: {
    flex: 1,
  },
  heroHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  heroDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },

  /* ── Search Bar ── */
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 16,
  },
  searchBoxFocused: {
    borderColor: '#0F172A',
    borderWidth: 1.5,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    marginLeft: 10,
    height: '100%',
  },

  /* ── Section Title & View Toggle ── */
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    marginTop: 2,
  },
  sectionTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  billerCountBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  viewToggleGroup: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: '#FFFFFF',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
      android: { elevation: 1 },
      web: { boxShadow: '0 1px 3px rgba(0,0,0,0.08)' } as any,
    }),
  },

  /* ── 4-IN-A-ROW GRID FORMAT (EXACT STYLE OF SECOND PHOTO) ── */
  grid4CardWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 6 },
      android: { elevation: 1 },
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.03)' } as any,
    }),
  },
  grid4: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 22,
    columnGap: '2.6%',
    justifyContent: 'flex-start',
  },
  gridItem4: {
    width: '23%',
    alignItems: 'center',
  },
  serviceIconSquircle: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    ...Platform.select({
      web: { cursor: 'pointer', transition: 'transform 0.15s ease' } as any,
    }),
  },
  serviceItemLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#09090b',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 15,
  },

  /* ── Brand Logo Styling ── */
  logoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  brandMarkCol: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTextPill: {
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
    marginTop: 1,
  },
  jioText: {
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  viText: {
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  paytmText: {
    fontWeight: '900',
    color: '#002970',
    letterSpacing: -0.3,
  },
  hdfcBox: {
    backgroundColor: '#004C8F',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: 4,
  },
  hdfcRedH: {
    position: 'absolute',
    width: '60%',
    height: '22%',
    backgroundColor: '#EF4444',
  },
  hdfcRedV: {
    position: 'absolute',
    width: '22%',
    height: '60%',
    backgroundColor: '#EF4444',
  },
  hdfcCenter: {
    width: '24%',
    height: '24%',
    backgroundColor: '#FFFFFF',
    zIndex: 2,
  },

  /* ── Loader & Empty ── */
  loaderContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 30,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },

  /* ── List Format (Optional View Mode) ── */
  billerList: {
    gap: 10,
  },
  billerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 4 },
      android: { elevation: 1 },
      web: { boxShadow: '0 1px 4px rgba(0,0,0,0.03)' } as any,
    }),
  },
  billerInfoCol: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  billerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    lineHeight: 19,
    marginBottom: 4,
  },
  billerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billerRegion: {
    fontSize: 11,
    color: '#64748B',
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#94A3B8',
    marginHorizontal: 6,
  },
  instantFetchText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
  },

  /* ── STEP 2: Selected Biller Header ── */
  selectedBillerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  selectedBillerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  selectedBillerDetails: {
    flex: 1,
    marginLeft: 12,
  },
  selectedBillerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  selectedBillerCat: {
    fontSize: 11,
    color: '#64748B',
  },
  changeBillerBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  changeBillerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },

  /* ── Instruction Banner ── */
  instructionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
    gap: 10,
  },
  instructionText: {
    flex: 1,
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 16,
  },

  /* ── Form Inputs ── */
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  requiredStar: {
    color: '#EF4444',
  },
  inputHint: {
    fontSize: 11,
    color: '#94A3B8',
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    color: '#0F172A',
  },
  textInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    gap: 5,
  },
  errorText: {
    fontSize: 11,
    color: '#EF4444',
    fontWeight: '500',
  },

  /* ── Global Error Banner ── */
  globalErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  globalErrorText: {
    flex: 1,
    fontSize: 12,
    color: '#B91C1C',
    lineHeight: 16,
  },

  /* ── Primary CTA Button ── */
  primaryButton: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 8 },
      android: { elevation: 2 },
      web: { boxShadow: '0 4px 12px rgba(15,23,42,0.15)' } as any,
    }),
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  /* ── STEP 3: Bill Preview Invoice ── */
  verifiedRibbon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 8,
  },
  verifiedRibbonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065F46',
  },
  invoiceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    marginBottom: 16,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 10px rgba(0,0,0,0.05)' } as any,
    }),
  },
  invoiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  invoiceProviderInfo: {
    flex: 1,
    marginLeft: 14,
  },
  invoiceProviderName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  invoiceCustomerName: {
    fontSize: 12,
    color: '#64748B',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  amountShowcase: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  amountLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  amountValue: {
    fontSize: 34,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  dueDatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  dueDateText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B91C1C',
  },
  billBreakdownWrap: {
    marginTop: 6,
  },
  breakdownHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  breakdownItemName: {
    fontSize: 13,
    color: '#64748B',
  },
  breakdownItemVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  metaKeyValues: {
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaKey: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  metaVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  metaValMono: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: '#64748B',
  },

  /* ── Rewards Callout ── */
  rewardsCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    gap: 12,
  },
  rewardsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardsTextCol: {
    flex: 1,
  },
  rewardsHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 2,
  },
  rewardsSub: {
    fontSize: 11,
    color: '#B45309',
    lineHeight: 15,
  },

  /* ── Secondary Button ── */
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
});
