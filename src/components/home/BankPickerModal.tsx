import React, { useState } from 'react';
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
} from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Rect, Circle, Path, Polygon } from 'react-native-svg';
import { CikkaIcon } from '../CikkaComponents';

export interface BankItem {
  id: string;
  name: string;
  network: 'VISA' | 'MASTERCARD' | 'RUPAY' | 'AMEX';
  bgGradient: [string, string, string];
  logoComponent: React.ReactNode;
}

export const CIKKA_BANKS: BankItem[] = [
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    network: 'VISA',
    bgGradient: ['#07152b', '#004c8f', '#031b38'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#004c8f" />
        <Rect x="4" y="4" width="24" height="24" rx="3" fill="#ed232a" />
        <Rect x="10" y="10" width="12" height="12" fill="#004c8f" />
        <Rect x="13" y="4" width="6" height="24" fill="#ffffff" />
        <Rect x="4" y="13" width="24" height="6" fill="#ffffff" />
        <Rect x="12" y="12" width="8" height="8" fill="#004c8f" />
      </Svg>
    ),
  },
  {
    id: 'sbi',
    name: 'SBI Card',
    network: 'MASTERCARD',
    bgGradient: ['#091a33', '#1e4b85', '#0c2340'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#0091df" />
        <Circle cx="16" cy="16" r="11" fill="#ffffff" />
        <Circle cx="16" cy="16" r="6.5" fill="#0091df" />
        <Rect x="14.5" y="16" width="3" height="9" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    network: 'VISA',
    bgGradient: ['#2b0b08', '#a32a19', '#40100c'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#a82315" />
        <Circle cx="16" cy="9" r="3" fill="#f58220" />
        <Path d="M13 15h6v12h-6z" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    network: 'MASTERCARD',
    bgGradient: ['#280816', '#861f41', '#3b091e'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#861f41" />
        <Path d="M6 25L16 7l10 18h-6l-4-8-4 8z" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    network: 'VISA',
    bgGradient: ['#210909', '#c41212', '#3b0b0b'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#e31837" />
        <Circle cx="16" cy="16" r="8" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'idfc',
    name: 'IDFC FIRST Bank',
    network: 'VISA',
    bgGradient: ['#29080c', '#80101f', '#3d0a10'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#80101f" />
        <Path d="M12 9h4v14h-4z" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'rbl',
    name: 'RBL Bank',
    network: 'MASTERCARD',
    bgGradient: ['#0c182b', '#17386d', '#0a172e'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#002d62" />
        <Path d="M8 22V10h7a6 6 0 0 1 0 12zm4-4h3a2 2 0 0 0 0-4h-3z" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'indusind',
    name: 'IndusInd Bank',
    network: 'VISA',
    bgGradient: ['#240b08', '#7d1c13', '#360f0a'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#6d1b19" />
        <Circle cx="16" cy="16" r="7" fill="#f8a51d" />
      </Svg>
    ),
  },
  {
    id: 'yes',
    name: 'YES Bank',
    network: 'MASTERCARD',
    bgGradient: ['#0a1b33', '#0d448a', '#082044'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#003974" />
        <Path d="M8 12h5l3 7 3-7h5l-6 12h-4z" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    network: 'VISA',
    bgGradient: ['#1f1a08', '#695213', '#292009'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#0a2540" />
        <Circle cx="16" cy="16" r="8" fill="#f2a900" />
      </Svg>
    ),
  },
  {
    id: 'bob',
    name: 'Bank of Baroda (BOBCARD)',
    network: 'RUPAY',
    bgGradient: ['#2e1206', '#c45508', '#381607'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#f26522" />
        <Circle cx="16" cy="16" r="10" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    network: 'RUPAY',
    bgGradient: ['#0a1e30', '#0e5c94', '#082136'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#0091da" />
        <Path d="M8 12l8 12 8-12z" fill="#fdb813" />
      </Svg>
    ),
  },
  {
    id: 'union',
    name: 'Union Bank of India',
    network: 'RUPAY',
    bgGradient: ['#260c14', '#8a1f38', '#330b17'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#d71920" />
        <Circle cx="16" cy="16" r="7" fill="#005a9c" />
      </Svg>
    ),
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank (PNB)',
    network: 'RUPAY',
    bgGradient: ['#2b0b14', '#91183c', '#3d0c1b'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#a20034" />
        <Circle cx="16" cy="16" r="9" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'boi',
    name: 'Bank of India (BOI)',
    network: 'RUPAY',
    bgGradient: ['#241408', '#945314', '#381d09'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#e66812" />
        <Circle cx="16" cy="16" r="8" fill="#003865" />
      </Svg>
    ),
  },
  {
    id: 'amex',
    name: 'American Express (AmEx)',
    network: 'AMEX',
    bgGradient: ['#111827', '#1f2937', '#030712'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#006fcf" />
        <Circle cx="16" cy="16" r="8" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'hsbc',
    name: 'HSBC India',
    network: 'VISA',
    bgGradient: ['#1f0b0d', '#94131d', '#2e090b'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#db0011" />
        <Path d="M16 8L24 16L16 24L8 16Z" fill="#ffffff" />
      </Svg>
    ),
  },
  {
    id: 'scb',
    name: 'Standard Chartered Bank',
    network: 'MASTERCARD',
    bgGradient: ['#091c21', '#0e5b66', '#072026'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#001428" />
        <Circle cx="16" cy="16" r="7" fill="#00a54f" />
      </Svg>
    ),
  },
  {
    id: 'au',
    name: 'AU Small Finance Bank',
    network: 'VISA',
    bgGradient: ['#240b28', '#771a8a', '#360a3d'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#58237b" />
        <Circle cx="16" cy="16" r="8" fill="#f37021" />
      </Svg>
    ),
  },
  {
    id: 'sib',
    name: 'South Indian Bank',
    network: 'VISA',
    bgGradient: ['#290a12', '#87162b', '#360913'],
    logoComponent: (
      <Svg viewBox="0 0 32 32" width={28} height={28}>
        <Rect width="32" height="32" rx="6" fill="#9e1b32" />
        <Circle cx="16" cy="16" r="7" fill="#f6a800" />
      </Svg>
    ),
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

  const filteredBanks = CIKKA_BANKS.filter(
    (b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.network.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <BlurView
            intensity={Platform.OS === 'ios' ? 40 : 25}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        </TouchableWithoutFeedback>

        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Select Bank Issuer</Text>
              <Text style={styles.subtitle}>20 major banks supported for bill tracking</Text>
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
                    <View style={styles.logoWrap}>{bank.logoComponent}</View>
                    <View>
                      <Text style={styles.bankName}>{bank.name}</Text>
                      <Text style={styles.bankNetwork}>{bank.network} SUPPORTED</Text>
                    </View>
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

          {/* Done CTA Button */}
          <TouchableOpacity
            style={styles.doneBtn}
            onPress={onClose}
            activeOpacity={0.88}
          >
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    height: '78%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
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
    fontSize: 17,
    fontWeight: '700',
    color: '#09090b',
  },
  subtitle: {
    fontSize: 12,
    color: '#888',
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
    fontSize: 14,
    color: '#111',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  bankName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
  },
  bankNetwork: {
    fontSize: 10,
    color: '#888',
    marginTop: 2,
    fontWeight: '600',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  doneBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
});
