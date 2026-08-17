import React, { useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface PaymentSuccessScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function PaymentSuccessScreen({ onNavigate, onBack, data }: PaymentSuccessScreenProps) {
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const detailsOpacity = useRef(new Animated.Value(0)).current;

  const amount = data?.amount || '₹24,890';
  const bank = data?.bank || 'HDFC Regalia';
  const txId = 'CKA' + Date.now().toString().slice(-8);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 60, friction: 7 }),
        Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
      Animated.delay(300),
      Animated.timing(detailsOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(34,197,94,0.08)', '#050507', '#050507']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <View style={styles.content}>
        {/* Success icon */}
        <Animated.View style={[styles.iconWrap, { transform: [{ scale }], opacity }]}>
          <LinearGradient colors={['#22C55E', '#16A34A']} style={styles.iconGradient}>
            <CikkaIcon name="Check" color="#fff" size={44} />
          </LinearGradient>
        </Animated.View>

        <Animated.View style={{ opacity }}>
          <Text style={styles.title}>Payment Successful!</Text>
          <Text style={styles.sub}>Your payment has been processed</Text>
        </Animated.View>

        {/* Details card */}
        <Animated.View style={[styles.detailsCard, { opacity: detailsOpacity }]}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Amount Paid</Text>
            <Text style={[styles.detailValue, { color: '#22C55E' }]}>{amount}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Card</Text>
            <Text style={styles.detailValue}>{bank} •• 4291</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Transaction ID</Text>
            <Text style={styles.detailValue}>{txId}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status</Text>
            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Completed</Text>
            </View>
          </View>

          {/* CI Points earned */}
          <View style={styles.pointsEarned}>
            <CikkaIcon name="Star" color="#FBBF24" size={18} />
            <Text style={styles.pointsText}>
              <Text style={{ color: '#FBBF24', fontWeight: '800' }}>+249 CI Points</Text> credited to your account!
            </Text>
          </View>
        </Animated.View>

        {/* Actions */}
        <Animated.View style={[styles.actions, { opacity: detailsOpacity }]}>
          <TouchableOpacity
            style={styles.homeBtn}
            onPress={() => onNavigate?.('home')}
          >
            <Text style={styles.homeBtnText}>Back to Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareBtn}>
            <CikkaIcon name="Share2" color="#A78BFA" size={18} />
            <Text style={styles.shareBtnText}>Share Receipt</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24,
  },
  iconWrap: { marginBottom: 24 },
  iconGradient: {
    width: 96, height: 96, borderRadius: 48,
    alignItems: 'center', justifyContent: 'center',
  },
  title: {
    fontSize: 26, fontWeight: '800', color: '#fff',
    textAlign: 'center', letterSpacing: -0.5, marginBottom: 6,
  },
  sub: { fontSize: 14, color: 'rgba(255,255,255,0.4)', textAlign: 'center', marginBottom: 32 },
  detailsCard: {
    width: '100%', backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20, padding: 20, marginBottom: 24,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  detailLabel: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  detailValue: { fontSize: 13, fontWeight: '600', color: '#fff' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' },
  statusText: { fontSize: 13, fontWeight: '600', color: '#22C55E' },
  pointsEarned: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'rgba(251,191,36,0.08)',
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.2)',
    borderRadius: 12, padding: 12, marginTop: 12,
  },
  pointsText: { fontSize: 13, color: 'rgba(255,255,255,0.7)', flex: 1 },
  actions: { width: '100%', gap: 12 },
  homeBtn: {
    height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  homeBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  shareBtn: {
    height: 48, borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(167,139,250,0.3)',
    backgroundColor: 'rgba(124,58,237,0.06)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  shareBtnText: { fontSize: 15, fontWeight: '600', color: '#A78BFA' },
});
