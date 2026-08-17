import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface MallCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallCheckoutScreen({ onNavigate, onBack, data }: MallCheckoutScreenProps) {
  const [paying, setPaying] = useState(false);
  const grandTotal = data?.grandTotal || 32989;

  const handlePay = () => {
    setPaying(true);
    setTimeout(() => {
      setPaying(false);
      onNavigate?.('mall-order-placed', { total: `₹${grandTotal.toLocaleString('en-IN')}` });
    }, 1500);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Delivery Address */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>DELIVERY ADDRESS</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.purpleLink}>Add/Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.addrRow}>
            <CikkaIcon name="MapPin" color="#A78BFA" size={24} style={styles.mapIcon} />
            <View>
              <Text style={styles.addrName}>Home</Text>
              <Text style={styles.addrText}>123, Sample Street, Mumbai – 400001</Text>
            </View>
          </View>
        </View>

        {/* Payment Method */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>PAYMENT METHOD</Text>
            <TouchableOpacity onPress={() => onNavigate?.('add-card')} activeOpacity={0.7}>
              <Text style={styles.purpleLink}>Add new</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.payMethodRow}>
            <View style={styles.visaBox}>
              <Text style={styles.visaText}>VISA</Text>
            </View>
            <View>
              <Text style={styles.cardName}>HDFC Regalia</Text>
              <Text style={styles.cardNumber}>**** 4291</Text>
            </View>
          </View>
        </View>

        {/* Bill Details */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>BILL DETAILS</Text>

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Item Total</Text>
            <Text style={styles.billVal}>₹{(grandTotal + 500).toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Delivery Fee</Text>
            <Text style={[styles.billVal, { color: '#4ADE80' }]}>Free</Text>
          </View>

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Discount</Text>
            <Text style={[styles.billVal, { color: '#4ADE80' }]}>-₹500</Text>
          </View>

          <View style={styles.dividerDashed} />

          <View style={styles.billRowGrand}>
            <Text style={styles.grandLabel}>Grand Total</Text>
            <Text style={styles.grandVal}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.payBtn, paying && styles.payBtnDisabled]}
          onPress={handlePay}
          disabled={paying}
          activeOpacity={0.85}
        >
          <CikkaIcon name="Zap" color="#fff" size={18} />
          <Text style={styles.payBtnText}>
            {paying ? 'Processing...' : `Pay ₹${grandTotal.toLocaleString('en-IN')}`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  scrollContent: { paddingHorizontal: 16, paddingBottom: 100, gap: 16 },

  card: {
    backgroundColor: '#161616', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#222',
  },
  cardHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  cardSectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#888',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12,
  },
  purpleLink: { fontSize: 11, fontWeight: '700', color: '#A78BFA' },

  addrRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  mapIcon: { marginTop: 2 },
  addrName: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  addrText: { fontSize: 12, color: '#888', lineHeight: 18 },

  payMethodRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  visaBox: {
    width: 40, height: 26, borderRadius: 6,
    backgroundColor: '#1E1B2E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  visaText: { fontSize: 12, fontWeight: '900', color: '#3B82F6', fontStyle: 'italic' },
  cardName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  cardNumber: { fontSize: 12, color: '#888', fontFamily: 'monospace' },

  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  billLabel: { fontSize: 13, color: '#ccc' },
  billVal: { fontSize: 13, fontWeight: '600', color: '#fff' },
  dividerDashed: { height: 1, borderTopWidth: 1, borderColor: '#333', borderStyle: 'dashed', marginVertical: 12 },
  billRowGrand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grandLabel: { fontSize: 15, fontWeight: '800', color: '#fff' },
  grandVal: { fontSize: 18, fontWeight: '800', color: '#fff' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#111', borderTopWidth: 1, borderTopColor: '#222',
    paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 24,
  },
  payBtn: {
    height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  payBtnDisabled: { opacity: 0.6 },
  payBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
