import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

export interface WalletScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function WalletScreen({ onNavigate, onBack }: WalletScreenProps) {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Wallet & Cashback</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.balanceCard}>
          <Text style={styles.balLabel}>TOTAL CASHBACK BALANCE</Text>
          <Text style={styles.balAmount}>₹12,450</Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.transferBtn}>
              <CikkaIcon name="ArrowUpRight" color="#fff" size={16} />
              <Text style={styles.transferText}>Transfer to Bank</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>

        <Text style={styles.sectionTitle}>CASHBACK HISTORY</Text>
        <GlassCard style={styles.histCard}>
          <View style={styles.histRow}>
            <CikkaIcon name="CheckCircle2" color="#34D399" size={20} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.histTitle}>HDFC Bill Payment</Text>
              <Text style={styles.histDate}>28 Jul 2026</Text>
            </View>
            <Text style={styles.histAmt}>+₹250</Text>
          </View>
        </GlassCard>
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
  balanceCard: { padding: 24, borderRadius: 24, marginBottom: 24, alignItems: 'center' },
  balLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 6 },
  balAmount: { fontSize: 36, fontWeight: '800', color: '#fff', marginBottom: 20 },
  actionRow: { width: '100%' },
  transferBtn: { backgroundColor: '#7C3AED', height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  transferText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 16 },
  histCard: { padding: 16 },
  histRow: { flexDirection: 'row', alignItems: 'center' },
  histTitle: { fontSize: 14, fontWeight: '600', color: '#fff' },
  histDate: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  histAmt: { fontSize: 14, fontWeight: '700', color: '#34D399' }
});
