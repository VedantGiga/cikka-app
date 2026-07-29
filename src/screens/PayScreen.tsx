import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

export interface PayScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function PayScreen({ onNavigate, onBack }: PayScreenProps) {
  const cards = [
    { name: 'HDFC Bank Regalia Gold', num: '•••• 4291', due: '₹33,090', date: 'Due in 3 days', color: ['#7C3AED', '#4C1D95'] },
    { name: 'ICICI Bank Emerald', num: '•••• 8812', due: '₹14,500', date: 'Due in 8 days', color: ['#2563EB', '#1E40AF'] },
    { name: 'Axis Bank Atlas', num: '•••• 1054', due: '₹8,210', date: 'Due in 15 days', color: ['#DC2626', '#991B1B'] },
    { name: 'SBI Cashback Card', num: '•••• 9901', due: '₹5,400', date: 'Due in 20 days', color: ['#059669', '#065F46'] },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cikka Pay</Text>
        <TouchableOpacity onPress={() => onNavigate?.('add-card')} style={styles.addBtn}>
          <CikkaIcon name="Plus" color="#A78BFA" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>YOUR CREDIT CARDS</Text>

        {cards.map((c, i) => (
          <GlassCard key={i} style={styles.cardItem}>
            <LinearGradient colors={c.color as any} style={styles.cardGradient}>
              <View style={styles.cardTop}>
                <Text style={styles.cardName}>{c.name}</Text>
                <Text style={styles.cardNum}>{c.num}</Text>
              </View>
              <View style={styles.cardBottom}>
                <View>
                  <Text style={styles.dueLabel}>TOTAL DUE</Text>
                  <Text style={styles.dueVal}>{c.due}</Text>
                </View>
                <TouchableOpacity onPress={() => onNavigate?.('payment-options')} style={styles.payNowBtn}>
                  <Text style={styles.payNowText}>Pay Now</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </GlassCard>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 52, paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(124,58,237,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  scrollBody: { padding: 20, paddingBottom: 60 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 16 },
  cardItem: { marginBottom: 16, borderRadius: 20, overflow: 'hidden' },
  cardGradient: { padding: 18, borderRadius: 20 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  cardName: { fontSize: 15, fontWeight: '700', color: '#fff' },
  cardNum: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  dueLabel: { fontSize: 9, color: 'rgba(255,255,255,0.6)', letterSpacing: 0.8 },
  dueVal: { fontSize: 24, fontWeight: '800', color: '#fff' },
  payNowBtn: { backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  payNowText: { color: '#050507', fontWeight: '700', fontSize: 13 }
});
