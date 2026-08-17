import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface RewardCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCheckoutScreen({ onNavigate, onBack, data }: RewardCheckoutScreenProps) {
  const [redeeming, setRedeeming] = useState(false);

  const item = data?.item || {
    title: 'Sony WH-1000XM5 Headphones',
    pts: '2,499 pts',
  };

  const handleConfirmRedeem = () => {
    setRedeeming(true);
    setTimeout(() => {
      setRedeeming(false);
      onNavigate?.('mall-order-placed', { total: '0 pts' });
    }, 1500);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['rgba(124,58,237,0.15)', '#050507', '#050507']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Redemption</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Delivery Address */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>DELIVERY ADDRESS</Text>
          <View style={styles.addrRow}>
            <CikkaIcon name="MapPin" color="#A78BFA" size={24} />
            <View>
              <Text style={styles.addrName}>Home</Text>
              <Text style={styles.addrText}>123, Sample Street, Mumbai – 400001</Text>
            </View>
          </View>
        </View>

        {/* Summary Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>REDEMPTION SUMMARY</Text>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Item</Text>
            <Text style={styles.rowVal}>{item.title}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>CI Points</Text>
            <Text style={[styles.rowVal, { color: '#A78BFA' }]}>{item.pts}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Shipping</Text>
            <Text style={[styles.rowVal, { color: '#4ADE80' }]}>FREE</Text>
          </View>

          <View style={styles.dividerDashed} />

          <View style={styles.rowGrand}>
            <Text style={styles.grandLabel}>Total Payment</Text>
            <Text style={styles.grandVal}>₹0.00 (FREE)</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.confirmBtn, redeeming && styles.confirmBtnDisabled]}
          onPress={handleConfirmRedeem}
          disabled={redeeming}
          activeOpacity={0.85}
        >
          <CikkaIcon name="CheckCircle" color="#fff" size={18} />
          <Text style={styles.confirmBtnText}>
            {redeeming ? 'Redeeming...' : 'Confirm Free Redemption'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },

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
    backgroundColor: '#13111C', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  cardSectionLabel: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12,
  },

  addrRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  addrName: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  addrText: { fontSize: 12, color: 'rgba(255,255,255,0.4)', lineHeight: 18 },

  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  rowLabel: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  rowVal: { fontSize: 13, fontWeight: '600', color: '#fff' },
  dividerDashed: { height: 1, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderStyle: 'dashed', marginVertical: 12 },

  rowGrand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grandLabel: { fontSize: 15, fontWeight: '800', color: '#fff' },
  grandVal: { fontSize: 16, fontWeight: '800', color: '#4ADE80' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#050507', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 24,
  },
  confirmBtn: {
    height: 52, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
