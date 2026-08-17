import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface AddCardScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function AddCardScreen({ onBack }: AddCardScreenProps) {
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [nameOnCard, setNameOnCard] = useState('');

  const formatLast4 = (v: string) => {
    return v.replace(/\D/g, '').slice(0, 4);
  };

  const formatExpiry = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerSub}>CREDIT CARD</Text>
            <Text style={styles.headerTitle}>Add New Card</Text>
          </View>
        </View>

        {/* ── Card Preview (Screenshot 5) ── */}
        <View style={styles.cardPreview}>
          <View style={styles.cardPreviewTop}>
            {/* Chip */}
            <View style={styles.chip}>
              <View style={styles.chipH} />
              <View style={[styles.chipH, { top: '65%' as any }]} />
              <View style={styles.chipV} />
            </View>
            {/* VISA Logo */}
            <Text style={styles.visaLogo}>VISA</Text>
          </View>

          {/* Card Number Dots */}
          <Text style={styles.cardDots}>
            * * * *   * * * *   * * * *
          </Text>

          {/* Last 4 underline preview */}
          <Text style={styles.cardLast4Text}>
            {last4 ? last4.split('').join(' ') : '— — — —'}
          </Text>

          {/* Card Bottom Row */}
          <View style={styles.cardBottomRow}>
            <View>
              <Text style={styles.cardMetaLabel}>CARD HOLDER</Text>
              <Text style={styles.cardMetaValue}>{nameOnCard.toUpperCase() || 'SUJAL  P'}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.cardMetaLabel}>EXP. DATE</Text>
              <Text style={styles.cardMetaValue}>{expiry || 'MM/YY'}</Text>
            </View>
          </View>
        </View>

        {/* ── Form Fields ── */}
        <Text style={styles.fieldLabel}>LAST 4 DIGITS</Text>
        <TextInput
          style={[styles.input, styles.monoInput]}
          value={last4}
          onChangeText={v => setLast4(formatLast4(v))}
          placeholder="0 0 0 0"
          placeholderTextColor="rgba(255,255,255,0.25)"
          keyboardType="number-pad"
          maxLength={4}
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>EXPIRY</Text>
            <TextInput
              style={styles.input}
              value={expiry}
              onChangeText={v => setExpiry(formatExpiry(v))}
              placeholder="MM/YY"
              placeholderTextColor="rgba(255,255,255,0.25)"
              keyboardType="number-pad"
              maxLength={5}
            />
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
              <Text style={styles.fieldLabelNoMargin}>CVV</Text>
              <CikkaIcon name="Info" color="rgba(255,255,255,0.4)" size={12} />
            </View>
            <TextInput
              style={styles.input}
              value={cvv}
              onChangeText={v => setCvv(v.replace(/\D/g, '').slice(0, 3))}
              placeholder="CVV"
              placeholderTextColor="rgba(255,255,255,0.25)"
              keyboardType="number-pad"
              maxLength={3}
              secureTextEntry
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>NAME ON CARD</Text>
        <TextInput
          style={styles.input}
          value={nameOnCard}
          onChangeText={setNameOnCard}
          placeholder="YOUR NAME"
          placeholderTextColor="rgba(255,255,255,0.25)"
          autoCapitalize="characters"
        />

        {/* ── Add Card CTA Button ── */}
        <TouchableOpacity style={styles.addBtn} activeOpacity={0.85} onPress={onBack}>
          <CikkaIcon name="ShieldCheck" color="#fff" size={18} />
          <Text style={styles.addBtnText}>Add Card Securely</Text>
        </TouchableOpacity>

        {/* Footer info */}
        <Text style={styles.footerNote}>256-bit SSL encrypted • RBI compliant</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 40 },

  /* Header */
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 24,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTextWrap: { flex: 1 },
  headerSub: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5, marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },

  /* Card Preview (Screenshot 5) */
  cardPreview: {
    height: 185, borderRadius: 20,
    backgroundColor: '#1C1929',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    padding: 20, marginBottom: 28, justifyContent: 'space-between',
  },
  cardPreviewTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  chip: {
    width: 36, height: 26, borderRadius: 5,
    backgroundColor: '#D1D5DB', overflow: 'hidden', position: 'relative',
  },
  chipH: { position: 'absolute', top: '30%', width: '100%', height: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  chipV: { position: 'absolute', left: '35%', height: '100%', width: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  visaLogo: { fontSize: 22, fontWeight: '900', color: '#3B82F6', fontStyle: 'italic', letterSpacing: 1 },

  cardDots: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 16, color: 'rgba(255,255,255,0.7)', letterSpacing: 2,
  },
  cardLast4Text: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 16, color: '#fff', letterSpacing: 3, fontWeight: '700', marginTop: -6,
  },

  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardMetaLabel: {
    fontSize: 9, color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4, fontWeight: '700',
  },
  cardMetaValue: { fontSize: 13, fontWeight: '700', color: '#fff', letterSpacing: 1 },

  /* Form */
  fieldLabel: {
    fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8,
  },
  fieldLabelNoMargin: {
    fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1, textTransform: 'uppercase',
  },
  input: {
    height: 52, backgroundColor: '#110F1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14, paddingHorizontal: 16,
    fontSize: 15, color: '#fff', marginBottom: 20, fontWeight: '600',
  },
  monoInput: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 4, fontSize: 16,
  },
  row: { flexDirection: 'row' },

  addBtn: {
    height: 54, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 8, marginBottom: 14,
  },
  addBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },

  footerNote: {
    textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.3)', fontWeight: '500',
  },
});
