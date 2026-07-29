import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Dimensions, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard, TopHeader } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface HomeScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function HomeScreen({ onNavigate, onBack }: HomeScreenProps) {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#130F26', '#050507']} style={StyleSheet.absoluteFill} />
      
      {/* Header */}
      <TopHeader
        totalCash={12450}
        totalPoints={8204}
        onNotificationPress={() => onNavigate?.('notifications')}
        onProfilePress={() => onNavigate?.('profile')}
        onHomePress={() => onNavigate?.('home')}
        onSavedCardsPress={() => onNavigate?.('wallet')}
      />

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        
        {/* Total Due Hero Card */}
        <TouchableOpacity activeOpacity={0.9} onPress={() => onNavigate?.('pay')} style={styles.heroCard}>
          <LinearGradient colors={['#18122B', '#131118']} style={StyleSheet.absoluteFill} />
          <View style={styles.heroTop}>
            <View style={styles.badgeRow}>
              <View style={styles.redDot} />
              <Text style={styles.badgeText}>3 DAYS LEFT</Text>
            </View>
            <Text style={styles.dueLabel}>TOTAL DUE</Text>
            <Text style={styles.dueAmount}>₹33,090</Text>
          </View>
          
          <View style={styles.cardPreviewStack}>
            <View style={[styles.miniCard, styles.miniCardBack]} />
            <View style={[styles.miniCard, styles.miniCardMid]} />
            <LinearGradient colors={['#7C3AED', '#5B21B6']} style={[styles.miniCard, styles.miniCardFront]}>
              <Text style={styles.miniCardBrand}>MASTERCARD</Text>
              <Text style={styles.miniCardNum}>•••• 4291</Text>
            </LinearGradient>
          </View>

          <View style={styles.heroActions}>
            <TouchableOpacity onPress={() => onNavigate?.('payment-options')} style={styles.payBtn} activeOpacity={0.8}>
              <CikkaIcon name="CreditCard" color="#fff" size={16} />
              <Text style={styles.payBtnText}>Pay Now</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={() => onNavigate?.('schedule-options')} style={styles.scheduleBtn} activeOpacity={0.8}>
              <CikkaIcon name="Clock" color="rgba(255,255,255,0.8)" size={16} />
              <Text style={styles.scheduleBtnText}>Schedule</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Explore Categories */}
        <Text style={styles.sectionHeader}>EXPLORE</Text>
        
        <View style={styles.exploreGrid}>
          <TouchableOpacity onPress={() => onNavigate?.('pay')} style={styles.exploreCard} activeOpacity={0.85}>
            <GlassCard style={styles.exploreCardInner}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(124, 58, 237, 0.2)' }]}>
                <CikkaIcon name="CreditCard" color="#A78BFA" size={22} />
              </View>
              <View style={styles.exploreTextGroup}>
                <Text style={styles.exploreTitle}>Cikka Pay</Text>
                <Text style={styles.exploreSub}>Pay credit bills & earn CI points</Text>
              </View>
            </GlassCard>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onNavigate?.('mall')} style={styles.exploreCard} activeOpacity={0.85}>
            <GlassCard style={styles.exploreCardInner}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(236, 72, 153, 0.2)' }]}>
                <CikkaIcon name="ShoppingBag" color="#F472B6" size={22} />
              </View>
              <View style={styles.exploreTextGroup}>
                <Text style={styles.exploreTitle}>Cikka Mall</Text>
                <Text style={styles.exploreSub}>Shop top brands with points</Text>
              </View>
            </GlassCard>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onNavigate?.('rewards')} style={styles.exploreCard} activeOpacity={0.85}>
            <GlassCard style={styles.exploreCardInner}>
              <View style={[styles.iconCircle, { backgroundColor: 'rgba(52, 211, 153, 0.2)' }]}>
                <CikkaIcon name="Gift" color="#34D399" size={22} />
              </View>
              <View style={styles.exploreTextGroup}>
                <Text style={styles.exploreTitle}>Rewards Hub</Text>
                <Text style={styles.exploreSub}>Spin wheel, vouchers & perks</Text>
              </View>
            </GlassCard>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <Text style={styles.sectionHeader}>RECENT ACTIVITY</Text>
        
        <GlassCard style={styles.txnCard}>
          <View style={styles.txnRow}>
            <View style={styles.txnIcon}>
              <CikkaIcon name="CheckCircle2" color="#34D399" size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.txnTitle}>HDFC Regalia Bill</Text>
              <Text style={styles.txnDate}>Paid • Yesterday</Text>
            </View>
            <Text style={styles.txnAmount}>+₹250 Cashback</Text>
          </View>
        </GlassCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollBody: { padding: 18, paddingBottom: 100 },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
    overflow: 'hidden',
  },
  heroTop: { marginBottom: 16 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  redDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444', marginRight: 6 },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#EF4444', letterSpacing: 0.5 },
  dueLabel: { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.4)', letterSpacing: 0.8 },
  dueAmount: { fontSize: 32, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  cardPreviewStack: { position: 'relative', height: 64, marginVertical: 12 },
  miniCard: { position: 'absolute', width: 100, height: 60, borderRadius: 12, padding: 8 },
  miniCardBack: { top: 12, right: 24, backgroundColor: '#1E1040', opacity: 0.4 },
  miniCardMid: { top: 6, right: 12, backgroundColor: '#4C1D95', opacity: 0.6 },
  miniCardFront: { top: 0, right: 0, justifyContent: 'space-between' },
  miniCardBrand: { fontSize: 8, fontWeight: '800', color: '#fff' },
  miniCardNum: { fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.8)' },
  heroActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  payBtn: {
    flex: 1, height: 46, borderRadius: 14, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8
  },
  payBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  scheduleBtn: {
    flex: 1, height: 46, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8
  },
  scheduleBtnText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  sectionHeader: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 12 },
  exploreGrid: { gap: 12, marginBottom: 24 },
  exploreCard: { width: '100%' },
  exploreCardInner: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  iconCircle: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  exploreTextGroup: { flex: 1 },
  exploreTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 2 },
  exploreSub: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  txnCard: { padding: 16 },
  txnRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  txnIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(52, 211, 153, 0.15)', alignItems: 'center', justifyContent: 'center' },
  txnTitle: { fontSize: 14, fontWeight: '600', color: '#fff' },
  txnDate: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  txnAmount: { fontSize: 13, fontWeight: '700', color: '#34D399' }
});
