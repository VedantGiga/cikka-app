import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Modal, Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface PaymentOptionsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const PAYMENT_METHODS = [
  {
    id: 'gpay',
    icon: 'Smartphone',
    color: '#22C55E',
    bg: 'rgba(34,197,94,0.12)',
    title: 'Google Pay',
    sub: 'Instant 1-Click Checkout',
    badge: 'FASTEST',
    badgeColor: '#22C55E',
  },
  {
    id: 'phonepe',
    icon: 'Smartphone',
    color: '#8B5CF6',
    bg: 'rgba(139,92,246,0.12)',
    title: 'PhonePe UPI',
    sub: 'Direct App Transfer',
    badge: 'POPULAR',
    badgeColor: '#8B5CF6',
  },
  {
    id: 'paytm',
    icon: 'Wallet',
    color: '#00B9F1',
    bg: 'rgba(0,185,241,0.12)',
    title: 'Paytm UPI',
    sub: 'UPI & Wallet Transfer',
    badge: '',
    badgeColor: '',
  },
];

export default function PaymentOptionsScreen({ onNavigate, onBack, data }: PaymentOptionsScreenProps) {
  const [selectedMethod, setSelectedMethod] = useState('gpay');
  const [paying, setPaying] = useState(false);
  const amount = data?.amount || '₹24,890';
  const bank = data?.bank || 'HDFC Regalia';

  const handlePay = () => {
    setPaying(true);
    // Simulate processing
    setTimeout(() => {
      setPaying(false);
      onNavigate?.('payment-success', { amount, bank, method: selectedMethod });
    }, 2000);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(124,58,237,0.08)', '#050507', '#050507']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <CikkaIcon name="X" color="#fff" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Options</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Amount summary with sharp gradient */}
        <View style={styles.amountCard}>
          <LinearGradient
            colors={['#8B5CF6', '#6D28D9', '#2E1065']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.amountCardGlow} />
          <Text style={styles.amountLabel}>Amount Due</Text>
          <Text style={styles.amountValue}>{amount}</Text>
          <View style={styles.bankPill}>
            <CikkaIcon name="CreditCard" color="rgba(255,255,255,0.8)" size={14} />
            <Text style={styles.amountBank}>{bank} • **** 4291</Text>
          </View>
        </View>

        {/* Payment methods */}
        <Text style={styles.sectionLabel}>CHOOSE PAYMENT METHOD</Text>
        <View style={styles.methodList}>
          {PAYMENT_METHODS.map((method) => (
            <TouchableOpacity
              key={method.id}
              style={[styles.methodRow, selectedMethod === method.id && styles.methodRowActive]}
              onPress={() => setSelectedMethod(method.id)}
              activeOpacity={0.8}
            >
              {method.id === 'gpay' && (
                <View style={styles.upiLogoBlackCircle}>
                  <Text style={styles.gpayLogoText}>GPay</Text>
                </View>
              )}
              {method.id === 'phonepe' && (
                <View style={styles.upiLogoPurpleCircle}>
                  <Text style={styles.phonePeLogoText}>पे</Text>
                </View>
              )}
              {method.id === 'paytm' && (
                <View style={styles.upiLogoCyanCircle}>
                  <Text style={styles.paytmLogoText}>Paytm</Text>
                </View>
              )}
              <View style={styles.methodInfo}>
                <Text style={styles.methodTitle}>{method.title}</Text>
                <Text style={styles.methodSub}>{method.sub}</Text>
              </View>
              <View style={[styles.radioOuter, selectedMethod === method.id && styles.radioOuterActive]}>
                {selectedMethod === method.id && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Pay CTA */}
      <View style={styles.payFooter}>
        <TouchableOpacity
          style={[styles.payBtn, paying && styles.payBtnDisabled]}
          onPress={handlePay}
          disabled={paying}
          activeOpacity={0.85}
        >
          {paying ? (
            <Text style={styles.payBtnText}>Processing...</Text>
          ) : (
            <>
              <CikkaIcon name="Zap" color="#fff" size={18} />
              <Text style={styles.payBtnText}>Pay {amount}</Text>
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.paySecureText}>🔒 256-bit SSL Encrypted & Secured</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 120 },

  amountCard: {
    borderRadius: 24, paddingVertical: 26, paddingHorizontal: 24, alignItems: 'center',
    marginBottom: 28, overflow: 'hidden', position: 'relative',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 12,
  },
  amountCardGlow: {
    position: 'absolute', top: -50, right: -50, width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  amountLabel: {
    fontSize: 11, color: 'rgba(255,255,255,0.75)',
    textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: '800', marginBottom: 6,
  },
  amountValue: {
    fontSize: 42, fontWeight: '900', color: '#FFFFFF',
    letterSpacing: -1.5, marginBottom: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  bankPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  amountBank: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },

  sectionLabel: {
    fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 14,
  },
  methodList: { gap: 10, marginBottom: 20 },
  methodRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18, padding: 16, gap: 16,
  },
  methodRowActive: { borderColor: '#7C3AED', backgroundColor: 'rgba(124,58,237,0.08)' },
  upiLogoBlackCircle: {
    width: 50, height: 50, borderRadius: 16, backgroundColor: '#000000',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
  },
  gpayLogoText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13, letterSpacing: -0.5 },

  upiLogoPurpleCircle: {
    width: 50, height: 50, borderRadius: 16, backgroundColor: '#5F259F',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  phonePeLogoText: { color: '#FFFFFF', fontWeight: '900', fontSize: 20 },

  upiLogoCyanCircle: {
    width: 50, height: 50, borderRadius: 16, backgroundColor: '#002E6E',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#00B9F1',
  },
  paytmLogoText: { color: '#00B9F1', fontWeight: '900', fontSize: 12, letterSpacing: -0.3 },

  methodInfo: { flex: 1 },
  methodTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  methodSub: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 },

  radioOuter: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  radioOuterActive: { borderColor: '#7C3AED' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7C3AED' },

  payFooter: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingBottom: 32, paddingTop: 16,
    backgroundColor: 'rgba(5,5,7,0.95)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
  },
  payBtn: {
    height: 56, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    marginBottom: 10,
  },
  payBtnDisabled: { opacity: 0.6 },
  payBtnText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  paySecureText: { textAlign: 'center', fontSize: 12, color: 'rgba(255,255,255,0.3)' },
});
