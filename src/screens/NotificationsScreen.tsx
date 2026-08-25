import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Switch
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface NotificationsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function NotificationsScreen({ onNavigate, onBack }: NotificationsScreenProps) {
  const [paymentAlerts, setPaymentAlerts] = useState(true);
  const [offerUpdates, setOfferUpdates] = useState(false);

  return (
    <View style={styles.container}>
      {/* Subtle Ambient Top Glow Gradient */}
      <LinearGradient
        colors={['#1A102E', '#0E091B', '#07060A']}
        locations={[0, 0.18, 0.45]}
        style={StyleSheet.absoluteFill}
      />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notifications</Text>
        </View>
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.markAllRead}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Toggles (Tightly Spaced) ── */}
        <View style={styles.toggleContainer}>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Payment Alerts</Text>
            <Switch
              value={paymentAlerts}
              onValueChange={setPaymentAlerts}
              trackColor={{ false: '#262033', true: '#8B5CF6' }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Offer Updates</Text>
            <Switch
              value={offerUpdates}
              onValueChange={setOfferUpdates}
              trackColor={{ false: '#262033', true: '#8B5CF6' }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* ── TODAY ── */}
        <Text style={styles.sectionHeader}>TODAY</Text>

        {/* Card 1: Bill Due */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(99, 29, 39, 0.45)' }]}>
              <CikkaIcon name="Bell" color="#F87171" size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.cardTitle}>Bill Due Reminder</Text>
                <Text style={styles.timeText}>2h</Text>
              </View>
              <Text style={styles.cardDesc}>
                Your HDFC Credit Card bill of ₹24,890 is due in 3 days.
              </Text>
              <TouchableOpacity
                style={styles.payNowBtn}
                onPress={() => onNavigate?.('payment-options', { amount: '₹24,890', bank: 'HDFC Regalia' })}
                activeOpacity={0.85}
              >
                <Text style={styles.payNowText}>Pay Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Card 2: Order Delivered */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(15, 50, 35, 0.5)' }]}>
              <CikkaIcon name="CheckCircle" color="#22C55E" size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.cardTitle}>Order Delivered</Text>
                <Text style={styles.timeText}>5h</Text>
              </View>
              <Text style={styles.cardDesc}>
                Your order #8291 has been delivered successfully.
              </Text>
            </View>
          </View>
        </View>

        {/* ── YESTERDAY ── */}
        <Text style={styles.sectionHeader}>YESTERDAY</Text>

        {/* Card 3: Reward Earned */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(75, 50, 15, 0.5)' }]}>
              <CikkaIcon name="Gift" color="#F59E0B" size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.cardTitle}>Reward Earned!</Text>
                <Text style={styles.timeText}>1d</Text>
              </View>
              <Text style={styles.cardDesc}>
                You earned 500 CI Points on your last bill payment.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07060A' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  markAllRead: { fontSize: 13, color: '#8B5CF6', fontWeight: '600' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  toggleContainer: { marginTop: 0, marginBottom: 8 },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 1, height: 38,
  },
  toggleLabel: { fontSize: 16, fontWeight: '700', color: '#fff' },

  sectionHeader: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.35)',
    letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 22, marginBottom: 12,
  },

  card: {
    backgroundColor: '#121019',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20, padding: 18, marginBottom: 14,
  },
  cardHeader: { flexDirection: 'row', gap: 14 },
  iconBadge: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  timeText: { fontSize: 12, color: 'rgba(255,255,255,0.35)' },
  cardDesc: { fontSize: 13.5, color: 'rgba(255,255,255,0.5)', lineHeight: 20, marginTop: 2, marginBottom: 4 },

  payNowBtn: {
    backgroundColor: '#fff',
    borderRadius: 12, paddingHorizontal: 22, paddingVertical: 9,
    alignSelf: 'flex-start', marginTop: 10,
  },
  payNowText: { fontSize: 14, fontWeight: '800', color: '#000' },
});
