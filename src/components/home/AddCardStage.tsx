import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import Svg, { Path } from 'react-native-svg';
import { CikkaIcon } from '../CikkaComponents';
import { BankItem, BankPickerModal, CIKKA_BANKS } from './BankPickerModal';

export interface AddCardStageProps {
  onBack: () => void;
  onSuccess: (cardData: any) => void;
}

export const AddCardStage: React.FC<AddCardStageProps> = ({ onBack, onSuccess }) => {
  const { width: winWidth } = useWindowDimensions();
  const cardWidth = Math.min(316, Math.max(248, Math.min(winWidth || 390, 440) - 48));
  const cardHeight = cardWidth / 1.586; // Exact ISO/IEC 7810 ID-1 aspect ratio
  const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
  const [showBankPicker, setShowBankPicker] = useState(false);

  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardholder, setCardholder] = useState('CIKKA MEMBER');

  const handleLast4Change = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 4);
    setLast4(cleaned);
  };

  const handleExpiryChange = (val: string) => {
    let cleaned = val.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length >= 3) {
      cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    setExpiry(cleaned);
  };

  const handleSubmit = () => {
    // Only ever create the card from what the user really entered.
    if (!/^\d{4}$/.test(last4)) return;
    onSuccess({
      bank: selectedBank.name,
      last4,
      expiry,
      cardholder,
    });
  };

  return (
    <View style={styles.container}>
      {/* ── TOP BLACK HEADER & PREVIEW CARD ── */}
      <View style={styles.topStage}>
        {/* Header bar */}
        <View style={styles.stageHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
            <CikkaIcon name="ChevronLeft" size={18} color="#fff" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.stageTitle}>Link Credit Card</Text>
          <View style={styles.securityBadge}>
            <View style={styles.securityDot} />
            <Text style={styles.securityText}>256-Bit SSL</Text>
          </View>
        </View>

        {/* REAL-LIFE ID-1 RECTANGLE CREDIT CARD (1.586 : 1 Ratio) */}
        <View style={[styles.cardContainer, { width: cardWidth, height: cardHeight }]}>
          <LinearGradient
            colors={
              selectedBank?.id === 'federal' || /federal/i.test(selectedBank?.name || '')
                ? ['#0d9488', '#083344', '#042f2e']
                : ['#1c1c24', '#0f0f14', '#181820']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Row 1: Bank Logo & Contactless Wave */}
          <View style={styles.cardRow1}>
            <View style={styles.bankTag}>
              <View style={styles.cardLogoBox}>{selectedBank.logoComponent}</View>
              <Text style={styles.cardBankName}>{selectedBank.name}</Text>
            </View>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.9">
              <Path d="M8.5 16.5a5 5 0 0 1 0-9" />
              <Path d="M12 19a8.5 8.5 0 0 1 0-14" />
              <Path d="M15.5 21.5a12 12 0 0 1 0-19" />
            </Svg>
          </View>

          {/* Row 2: Brass EMV Smart Chip */}
          <View style={styles.chipRow}>
            <LinearGradient
              colors={['#f5dfa3', '#d4af37', '#9c7810']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emvChip}
            >
              <View style={styles.chipInner}>
                <View style={styles.chipLineH} />
                <View style={styles.chipLineV1} />
                <View style={styles.chipLineV2} />
                <View style={styles.chipCircle} />
              </View>
            </LinearGradient>
          </View>

          {/* Row 3: Embossed Number */}
          <View style={styles.cardNumRow}>
            <Text style={styles.cardNumText}>
              •••• •••• •••• {last4.padEnd(4, '•').slice(0, 4)}
            </Text>
          </View>

          {/* Row 4: Cardholder & Expiry */}
          <View style={styles.cardRow4}>
            <View>
              <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
              <Text style={styles.cardMetaVal}>{cardholder || 'CIKKA MEMBER'}</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.cardMetaLabel}>EXPIRES</Text>
              <Text style={styles.cardMetaVal}>{expiry || '••/••'}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* ── LOWER FORM SECTION ── */}
      <View style={styles.formSection}>
        {/* 1. Bank Issuer Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>SELECT BANK ISSUER</Text>
          <TouchableOpacity
            style={styles.bankPickerBtn}
            onPress={() => setShowBankPicker(true)}
            activeOpacity={0.8}
          >
            <View style={styles.pickerLeft}>
              <View style={styles.pickerLogoBox}>{selectedBank.logoComponent}</View>
              <Text style={styles.pickerBankName}>{selectedBank.name}</Text>
            </View>
            <View style={styles.pickerRight}>
              <Text style={styles.pickerChangeText}>Change</Text>
              <CikkaIcon name="ChevronRight" size={16} color="#999" />
            </View>
          </TouchableOpacity>
        </View>

        {/* 2. Last 4 Digits */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>LAST 4 DIGITS OF CARD</Text>
          <View style={styles.inputRow}>
            <Text style={styles.dotsPrefix}>•••• •••• ••••</Text>
            <TextInput
              style={styles.last4Input}
              value={last4}
              onChangeText={handleLast4Change}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="••••"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        {/* 3. Expiry & CVV */}
        <View style={styles.gridRow}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.inputLabel}>EXPIRY DATE</Text>
            <TextInput
              style={styles.textInputField}
              value={expiry}
              onChangeText={handleExpiryChange}
              keyboardType="number-pad"
              maxLength={5}
              placeholder="MM/YY"
              placeholderTextColor="#999"
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={styles.inputLabel}>CVV</Text>
            <TextInput
              style={styles.textInputField}
              value={cvv}
              onChangeText={(v) => setCvv(v.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              placeholder="•••"
              placeholderTextColor="#999"
            />
          </View>
        </View>

        {/* 4. Cardholder Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>CARDHOLDER NAME</Text>
          <TextInput
            style={styles.textInputField}
            value={cardholder}
            onChangeText={(v) => setCardholder(v.toUpperCase())}
            placeholder="NAME ON CARD"
            placeholderTextColor="#999"
            autoCapitalize="characters"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          activeOpacity={0.85}
        >
          <Text style={styles.submitBtnText}>Link Card &amp; Fetch Bills</Text>
          <CikkaIcon name="ArrowRight" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Bank Picker Modal */}
      <BankPickerModal
        visible={showBankPicker}
        selectedBankId={selectedBank.id}
        onSelectBank={setSelectedBank}
        onClose={() => setShowBankPicker(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topStage: {
    backgroundColor: '#09090b',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    alignItems: 'center',
  },
  stageHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ccc',
  },
  stageTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  securityText: {
    fontSize: 11,
    color: '#888',
    fontWeight: '600',
  },
  cardContainer: {
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.7,
    shadowRadius: 28,
    elevation: 12,
    overflow: 'hidden',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardLogoBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cardBankName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  chipRow: {
    marginVertical: 2,
  },
  emvChip: {
    width: 36,
    height: 26,
    borderRadius: 5,
    padding: 1.5,
  },
  chipInner: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    borderRadius: 3,
    position: 'relative',
  },
  chipLineH: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV1: {
    position: 'absolute',
    left: '33%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV2: {
    position: 'absolute',
    right: '33%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipCircle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    top: 7,
    left: 12,
  },
  cardNumRow: {
    marginVertical: 4,
  },
  cardNumText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: '#fff',
    letterSpacing: 2.5,
  },
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cardMetaLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1,
    marginBottom: 2,
  },
  cardMetaVal: {
    fontSize: 11.5,
    fontFamily: 'Inter_700Bold',
    color: '#fff',
  },
  cardNetworkText: {
    fontSize: 14,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#fff',
  },
  formSection: {
    flex: 1,
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#888',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  bankPickerBtn: {
    height: 48,
    backgroundColor: '#f2f3f7',
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  pickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerLogoBox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    overflow: 'hidden',
  },
  pickerBankName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#111',
  },
  pickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pickerChangeText: {
    fontSize: 12,
    color: '#888',
    fontWeight: '500',
  },
  inputRow: {
    height: 48,
    backgroundColor: '#f2f3f7',
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  dotsPrefix: {
    fontSize: 14,
    color: '#888',
    fontFamily: 'Inter_500Medium',
    letterSpacing: 2,
  },
  last4Input: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    color: '#111',
    letterSpacing: 2,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  textInputField: {
    height: 48,
    backgroundColor: '#f2f3f7',
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  submitBtn: {
    height: 52,
    backgroundColor: '#09090b',
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
