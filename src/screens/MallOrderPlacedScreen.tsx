import React from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface MallOrderPlacedScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallOrderPlacedScreen({ onNavigate, data }: MallOrderPlacedScreenProps) {
  const orderId = 'CK-' + Date.now().toString().slice(-6);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Box Icon Glow */}
        <View style={styles.iconWrap}>
          <LinearGradient colors={['#22C55E', '#15803D']} style={styles.iconCircle}>
            <CikkaIcon name="Package" color="#fff" size={36} />
          </LinearGradient>
        </View>

        <Text style={styles.title}>Order Placed!</Text>
        <Text style={styles.orderId}>Order ID: #{orderId}</Text>
        <Text style={styles.etaText}>Arriving by Fri, 24 Nov</Text>

        {/* Tracking Card */}
        <View style={styles.trackingCard}>
          {/* Step 1: Confirmed */}
          <View style={styles.stepRow}>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, { backgroundColor: '#22C55E' }]} />
              <View style={styles.stepLine} />
            </View>
            <View style={styles.stepMeta}>
              <Text style={styles.stepTitleActive}>Order Confirmed</Text>
              <Text style={styles.stepSubActive}>Today, 10:30 AM</Text>
            </View>
          </View>

          {/* Step 2: Shipped */}
          <View style={styles.stepRow}>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, { backgroundColor: '#333' }]} />
              <View style={styles.stepLine} />
            </View>
            <View style={styles.stepMeta}>
              <Text style={styles.stepTitleInactive}>Shipped</Text>
              <Text style={styles.stepSubInactive}>Pending</Text>
            </View>
          </View>

          {/* Step 3: Out for Delivery */}
          <View style={styles.stepRow}>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, { backgroundColor: '#333' }]} />
            </View>
            <View style={styles.stepMeta}>
              <Text style={styles.stepTitleInactive}>Out for Delivery</Text>
              <Text style={styles.stepSubInactive}>Pending</Text>
            </View>
          </View>
        </View>

        {/* Claim Rewards Button */}
        <TouchableOpacity
          style={styles.claimBtnWrap}
          onPress={() => onNavigate?.('mall')}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#F97316', '#F59E0B']}
            style={styles.claimBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.claimBtnText}>Claim Rewards</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24, paddingBottom: 40,
  },

  iconWrap: { marginBottom: 24, alignItems: 'center', justifyContent: 'center' },
  iconCircle: {
    width: 84, height: 84, borderRadius: 42,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#22C55E', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 16, elevation: 8,
  },

  title: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 6 },
  orderId: { fontSize: 13, color: '#888', marginBottom: 10 },
  etaText: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 28 },

  trackingCard: {
    width: '100%', backgroundColor: '#161616',
    borderRadius: 18, padding: 20, marginBottom: 32,
    borderWidth: 1, borderColor: '#222',
  },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  stepIndicator: { alignItems: 'center', width: 12 },
  stepDot: { width: 11, height: 11, borderRadius: 6, marginTop: 3 },
  stepLine: { width: 2, height: 36, backgroundColor: '#2A2A2A', marginVertical: 4 },
  stepMeta: { flex: 1 },
  stepTitleActive: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  stepSubActive: { fontSize: 11, color: '#666' },
  stepTitleInactive: { fontSize: 14, fontWeight: '700', color: '#555', marginBottom: 2 },
  stepSubInactive: { fontSize: 11, color: '#444' },

  claimBtnWrap: { width: '100%' },
  claimBtn: {
    height: 52, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  claimBtnText: { fontSize: 16, fontWeight: '800', color: '#000', letterSpacing: 0.2 },
});
