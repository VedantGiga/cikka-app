import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

export interface RewardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function RewardsScreen({ onNavigate, onBack }: RewardsScreenProps) {
  const vouchers = [
    { brand: 'Amazon Pay Gift Card', value: '₹500 Voucher', pts: '4,000 CI Points' },
    { brand: 'Flipkart Voucher', value: '₹1,000 Voucher', pts: '8,000 CI Points' },
    { brand: 'Swiggy Money', value: '₹250 Voucher', pts: '2,000 CI Points' },
    { brand: 'Starbucks Card', value: '₹500 Voucher', pts: '4,000 CI Points' },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rewards Hub</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Spin Wheel Banner */}
        <GlassCard style={styles.spinCard}>
          <View style={styles.spinIcon}>
            <CikkaIcon name="Sparkles" color="#34D399" size={28} />
          </View>
          <Text style={styles.spinTitle}>Daily Spin & Win</Text>
          <Text style={styles.spinSub}>Spin the wheel to earn up to 5,000 bonus CI Points every day!</Text>
          <TouchableOpacity style={styles.spinBtn}>
            <Text style={styles.spinBtnText}>Spin Now</Text>
          </TouchableOpacity>
        </GlassCard>

        {/* Gift Vouchers */}
        <Text style={styles.sectionTitle}>GIFT CARDS & VOUCHERS</Text>
        {vouchers.map((v, i) => (
          <TouchableOpacity key={i} onPress={() => onNavigate?.('coupon-detail', v)} activeOpacity={0.85}>
            <GlassCard style={styles.voucherItem}>
              <View style={styles.voucherLeft}>
                <View style={styles.vIcon}>
                  <CikkaIcon name="Gift" color="#A78BFA" size={22} />
                </View>
                <View>
                  <Text style={styles.vBrand}>{v.brand}</Text>
                  <Text style={styles.vValue}>{v.value}</Text>
                </View>
              </View>
              <Text style={styles.vPts}>{v.pts}</Text>
            </GlassCard>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 52, paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  scrollBody: { padding: 20, paddingBottom: 60 },
  spinCard: { padding: 20, alignItems: 'center', borderRadius: 20, marginBottom: 24, backgroundColor: 'rgba(52,211,153,0.15)' },
  spinIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(52,211,153,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  spinTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 4 },
  spinSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginBottom: 16, lineHeight: 16 },
  spinBtn: { backgroundColor: '#34D399', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  spinBtnText: { color: '#050507', fontWeight: '800', fontSize: 14 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 16 },
  voucherItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, marginBottom: 12 },
  voucherLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  vIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(124,58,237,0.15)', alignItems: 'center', justifyContent: 'center' },
  vBrand: { fontSize: 14, fontWeight: '700', color: '#fff' },
  vValue: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  vPts: { fontSize: 12, fontWeight: '700', color: '#A78BFA' }
});
