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
    id: 'cashback',
    icon: 'Wallet',
    color: '#22C55E',
    bg: 'rgba(34,197,94,0.1)',
    title: 'Cikka Cashback',
    sub: '₹12,450 available',
    badge: 'INSTANT',
    badgeColor: '#22C55E',
  },
  {
    id: 'upi',
    icon: 'Smartphone',
    color: '#A78BFA',
    bg: 'rgba(124,58,237,0.1)',
    title: 'UPI Payment',
    sub: 'PhonePe / GPay / Paytm',
    badge: '',
    badgeColor: '',
  },
  {
    id: 'netbanking',
    icon: 'Building2',
    color: '#60A5FA',
    bg: 'rgba(96,165,250,0.1)',
    title: 'Net Banking',
    sub: 'HDFC / SBI / ICICI',
    badge: '',
    badgeColor: '',
  },
  {
    id: 'debit',
    icon: 'CreditCard',
    color: '#F97316',
    bg: 'rgba(249,115,22,0.1)',
    title: 'Debit Card',
    sub: 'Visa / Mastercard / RuPay',
    badge: '',
    badgeColor: '',
  },
];

export default function PaymentOptionsScreen({ onNavigate, onBack, data }: PaymentOptionsScreenProps) {
  const [selectedMethod, setSelectedMethod] = useState('cashback');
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
        {/* Amount summary */}
        <View style={styles.amountCard}>
          <View style={styles.amountCardGlow} />
          <Text style={styles.amountLabel}>Amount Due</Text>
          <Text style={styles.amountValue}>{amount}</Text>
          <Text style={styles.amountBank}>{bank} • **** 4291</Text>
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
              <View style={[styles.methodIcon, { backgroundColor: method.bg }]}>
                <CikkaIcon name={method.icon} color={method.color} size={22} />
              </View>
              <View style={styles.methodInfo}>
                <View style={styles.methodTitleRow}>
                  <Text style={styles.methodTitle}>{method.title}</Text>
                  {method.badge ? (
                    <View style={[styles.methodBadge, { borderColor: method.badgeColor + '66', backgroundColor: method.badgeColor + '22' }]}>
                      <Text style={[styles.methodBadgeText, { color: method.badgeColor }]}>{method.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.methodSub}>{method.sub}</Text>
              </View>
              <View style={[styles.radioOuter, selectedMethod === method.id && styles.radioOuterActive]}>
                {selectedMethod === method.id && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Cashback earning notice */}
        <View style={styles.earnNotice}>
          <CikkaIcon name="Star" color="#FBBF24" size={16} />
          <Text style={styles.earnNoticeText}>
            You'll earn <Text style={{ color: '#FBBF24', fontWeight: '700' }}>+249 CI Points</Text> on this payment
          </Text>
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
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20, padding: 24, alignItems: 'center',
    marginBottom: 28, overflow: 'hidden',
  },
  amountCardGlow: {
    position: 'absolute', top: -40, width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(124,58,237,0.15)',
  },
  amountLabel: {
    fontSize: 12, color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8,
  },
  amountValue: {
    fontSize: 38, fontWeight: '800', color: '#fff',
    letterSpacing: -1, marginBottom: 8,
  },
  amountBank: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },

  sectionLabel: {
    fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 14,
  },
  methodList: { gap: 10, marginBottom: 20 },
  methodRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, padding: 14, gap: 14,
  },
  methodRowActive: { borderColor: '#7C3AED', backgroundColor: 'rgba(124,58,237,0.06)' },
  methodIcon: {
    width: 48, height: 48, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  methodInfo: { flex: 1 },
  methodTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
  methodTitle: { fontSize: 15, fontWeight: '600', color: '#fff' },
  methodBadge: {
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 6, borderWidth: 1,
  },
  methodBadgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  methodSub: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  radioOuter: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  radioOuterActive: { borderColor: '#7C3AED' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7C3AED' },

  earnNotice: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'rgba(251,191,36,0.08)',
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.2)',
    borderRadius: 12, padding: 12,
  },
  earnNoticeText: { fontSize: 13, color: 'rgba(255,255,255,0.6)', flex: 1 },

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
