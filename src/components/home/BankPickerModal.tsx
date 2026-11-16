import React, { useState, useRef, useEffect } from 'react';
import '@/utils/applyGlobalFont';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  TouchableWithoutFeedback,
  Image,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import Svg, { Rect, Circle, Path, Polygon } from 'react-native-svg';
import { CikkaIcon } from '../CikkaComponents';
import CikkaBlurBackdrop from '../common/CikkaBlurBackdrop';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface BankItem {
  id: string;
  name: string;
  network: 'VISA' | 'MASTERCARD' | 'RUPAY' | 'AMEX';
  bgGradient: [string, string, string];
  logoComponent: React.ReactNode;
  logoSource?: any;
}

// ── Official Authentic Bank Logo Asset Map ──
export const BANK_IMAGE_MAP: Record<string, any> = {
  hdfc: require('../../../assets/images/banks/hdfc.png'),
  sbi: require('../../../assets/images/banks/sbi.png'),
  icici: require('../../../assets/images/banks/icici.png'),
  axis: require('../../../assets/images/banks/axis.png'),
  kotak: require('../../../assets/images/banks/kotak.png'),
  idfc: require('../../../assets/images/banks/idfc.png'),
  rbl: require('../../../assets/images/banks/rbl.png'),
  indusind: require('../../../assets/images/banks/indusind.png'),
  yes: require('../../../assets/images/banks/yes.png'),
  federal: require('../../../assets/images/banks/federal.png'),
  bob: require('../../../assets/images/banks/baroda.png'),
  canara: require('../../../assets/images/banks/canara.png'),
  union: require('../../../assets/images/banks/union.png'),
  pnb: require('../../../assets/images/banks/pnb.png'),
  boi: require('../../../assets/images/banks/boi.png'),
  amex: require('../../../assets/images/banks/amex.png'),
  hsbc: require('../../../assets/images/banks/hsbc.png'),
  scb: require('../../../assets/images/banks/scb.png'),
  au: require('../../../assets/images/banks/au.png'),
  sib: require('../../../assets/images/banks/sib.png'),
};

export const RealBankLogo: React.FC<{
  bankId: string;
  size?: number;
  style?: any;
}> = ({ bankId, size = 26, style }) => {
  const source = BANK_IMAGE_MAP[bankId];
  if (!source) return null;
  return (
    <Image
      source={source}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
    />
  );
};

export const CIKKA_BANKS: BankItem[] = [
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    network: 'VISA',
    bgGradient: ['#07152b', '#004c8f', '#031b38'],
    logoSource: BANK_IMAGE_MAP.hdfc,
    logoComponent: <RealBankLogo bankId="hdfc" size={26} />,
  },
  {
    id: 'sbi',
    name: 'SBI Card',
    network: 'MASTERCARD',
    bgGradient: ['#091a33', '#1e4b85', '#0c2340'],
    logoSource: BANK_IMAGE_MAP.sbi,
    logoComponent: <RealBankLogo bankId="sbi" size={26} />,
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    network: 'VISA',
    bgGradient: ['#2b0b08', '#a32a19', '#40100c'],
    logoSource: BANK_IMAGE_MAP.icici,
    logoComponent: <RealBankLogo bankId="icici" size={26} />,
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    network: 'MASTERCARD',
    bgGradient: ['#280816', '#861f41', '#3b091e'],
    logoSource: BANK_IMAGE_MAP.axis,
    logoComponent: <RealBankLogo bankId="axis" size={26} />,
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    network: 'VISA',
    bgGradient: ['#210909', '#c41212', '#3b0b0b'],
    logoSource: BANK_IMAGE_MAP.kotak,
    logoComponent: <RealBankLogo bankId="kotak" size={26} />,
  },
  {
    id: 'idfc',
    name: 'IDFC FIRST Bank',
    network: 'VISA',
    bgGradient: ['#29080c', '#80101f', '#3d0a10'],
    logoSource: BANK_IMAGE_MAP.idfc,
    logoComponent: <RealBankLogo bankId="idfc" size={26} />,
  },
  {
    id: 'rbl',
    name: 'RBL Bank',
    network: 'MASTERCARD',
    bgGradient: ['#0c182b', '#17386d', '#0a172e'],
    logoSource: BANK_IMAGE_MAP.rbl,
    logoComponent: <RealBankLogo bankId="rbl" size={26} />,
  },
  {
    id: 'indusind',
    name: 'IndusInd Bank',
    network: 'VISA',
    bgGradient: ['#240b08', '#7d1c13', '#360f0a'],
    logoSource: BANK_IMAGE_MAP.indusind,
    logoComponent: <RealBankLogo bankId="indusind" size={26} />,
  },
  {
    id: 'yes',
    name: 'YES Bank',
    network: 'MASTERCARD',
    bgGradient: ['#0a1b33', '#0d448a', '#082044'],
    logoSource: BANK_IMAGE_MAP.yes,
    logoComponent: <RealBankLogo bankId="yes" size={26} />,
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    network: 'VISA',
    bgGradient: ['#1f1a08', '#695213', '#292009'],
    logoSource: BANK_IMAGE_MAP.federal,
    logoComponent: <RealBankLogo bankId="federal" size={26} />,
  },
  {
    id: 'bob',
    name: 'Bank of Baroda (BOBCARD)',
    network: 'RUPAY',
    bgGradient: ['#2e1206', '#c45508', '#381607'],
    logoSource: BANK_IMAGE_MAP.bob,
    logoComponent: <RealBankLogo bankId="bob" size={26} />,
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    network: 'RUPAY',
    bgGradient: ['#0a1e30', '#0e5c94', '#082136'],
    logoSource: BANK_IMAGE_MAP.canara,
    logoComponent: <RealBankLogo bankId="canara" size={26} />,
  },
  {
    id: 'union',
    name: 'Union Bank of India',
    network: 'RUPAY',
    bgGradient: ['#260c14', '#8a1f38', '#330b17'],
    logoSource: BANK_IMAGE_MAP.union,
    logoComponent: <RealBankLogo bankId="union" size={26} />,
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank (PNB)',
    network: 'RUPAY',
    bgGradient: ['#2b0b14', '#91183c', '#3d0c1b'],
    logoSource: BANK_IMAGE_MAP.pnb,
    logoComponent: <RealBankLogo bankId="pnb" size={26} />,
  },
  {
    id: 'boi',
    name: 'Bank of India (BOI)',
    network: 'RUPAY',
    bgGradient: ['#241408', '#945314', '#381d09'],
    logoSource: BANK_IMAGE_MAP.boi,
    logoComponent: <RealBankLogo bankId="boi" size={26} />,
  },
  {
    id: 'amex',
    name: 'American Express (AmEx)',
    network: 'AMEX',
    bgGradient: ['#111827', '#1f2937', '#030712'],
    logoSource: BANK_IMAGE_MAP.amex,
    logoComponent: <RealBankLogo bankId="amex" size={26} />,
  },
  {
    id: 'hsbc',
    name: 'HSBC India',
    network: 'VISA',
    bgGradient: ['#1f0b0d', '#94131d', '#2e090b'],
    logoSource: BANK_IMAGE_MAP.hsbc,
    logoComponent: <RealBankLogo bankId="hsbc" size={26} />,
  },
  {
    id: 'scb',
    name: 'Standard Chartered Bank',
    network: 'MASTERCARD',
    bgGradient: ['#091c21', '#0e5b66', '#072026'],
    logoSource: BANK_IMAGE_MAP.scb,
    logoComponent: <RealBankLogo bankId="scb" size={26} />,
  },
  {
    id: 'au',
    name: 'AU Small Finance Bank',
    network: 'VISA',
    bgGradient: ['#240b28', '#771a8a', '#360a3d'],
    logoSource: BANK_IMAGE_MAP.au,
    logoComponent: <RealBankLogo bankId="au" size={26} />,
  },
  {
    id: 'sib',
    name: 'South Indian Bank',
    network: 'VISA',
    bgGradient: ['#290a12', '#87162b', '#360913'],
    logoSource: BANK_IMAGE_MAP.sib,
    logoComponent: <RealBankLogo bankId="sib" size={26} />,
  },
  {
    id: 'other',
    name: 'Other Bank',
    network: 'VISA',
    bgGradient: ['#18181b', '#27272a', '#09090b'],
    logoSource: null,
    logoComponent: <CikkaIcon name="CreditCard" size={24} color="#FFFFFF" />,
  },
];

export interface BankPickerModalProps {
  visible: boolean;
  selectedBankId: string;
  onSelectBank: (bank: BankItem) => void;
  onClose: () => void;
}

export const BankPickerModal: React.FC<BankPickerModalProps> = ({
  visible,
  selectedBankId,
  onSelectBank,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const insets = useSafeAreaInsets();
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT || 750)).current;
  const [rendered, setRendered] = useState(visible);

  // Responsive bottom padding ensuring Done button sits cleanly above Android nav bar & iOS home indicator
  const bottomNavPadding = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24);

  const filteredBanks = CIKKA_BANKS.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (visible) {
      setRendered(true);
      sheetAnim.setValue(SCREEN_HEIGHT || 750);
      backdropAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(sheetAnim, {
          toValue: 0,
          damping: 28,
          stiffness: 240,
          mass: 0.85,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: SCREEN_HEIGHT || 750,
          duration: 220,
          easing: Easing.bezier(0.32, 0, 0.67, 0),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
      });
    }
  }, [visible]);

  if (!visible && !rendered) return null;

  return (
    <Modal
      visible={true}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Stationary Ambient Blur Backdrop descending across full screen */}
        <CikkaBlurBackdrop opacityAnim={backdropAnim} onPress={onClose} />
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: sheetAnim }] },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Select Bank Issuer</Text>
              <Text style={styles.subtitle}>Select your credit card issuing bank</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <CikkaIcon name="X" size={18} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.searchBox}>
            <CikkaIcon name="Search" size={16} color="#999" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search bank..."
              placeholderTextColor="#999"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* List */}
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {filteredBanks.map((bank) => {
              const isSelected = bank.id === selectedBankId;
              return (
                <TouchableOpacity
                  key={bank.id}
                  style={[styles.bankItem, isSelected && styles.bankItemSelected]}
                  onPress={() => {
                    onSelectBank(bank);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.bankLeft}>
                    <View style={styles.logoWrap}>
                      {bank.logoSource || BANK_IMAGE_MAP[bank.id] ? (
                        <Image
                          source={bank.logoSource || BANK_IMAGE_MAP[bank.id]}
                          style={styles.bankLogoImg}
                          resizeMode="contain"
                        />
                      ) : (
                        bank.logoComponent || <CikkaIcon name="CreditCard" size={24} color="#18181b" />
                      )}
                    </View>
                    <Text style={styles.bankName} numberOfLines={1}>
                      {bank.name}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
                    ]}
                  >
                    {isSelected && <CikkaIcon name="Check" size={12} color="#fff" />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Done CTA Button with Android Nav Bar Safe Area Padding */}
          <View style={[styles.doneBtnWrap, { paddingBottom: bottomNavPadding }]}>
            <TouchableOpacity
              style={styles.doneBtn}
              onPress={onClose}
              activeOpacity={0.88}
            >
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '78%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#09090b',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f4f4f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f4f4f5',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
    marginVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: '#0f172a',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  list: {
    flex: 1,
  },
  bankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  bankItemSelected: {
    backgroundColor: '#f8fafc',
  },
  bankLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginRight: 12,
  },
  logoWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  bankLogoImg: {
    width: 36,
    height: 36,
  },
  bankName: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    color: '#0f172a',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnWrap: {
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
  },
  doneBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  doneBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#ffffff',
    letterSpacing: 0.2,
  },
});
