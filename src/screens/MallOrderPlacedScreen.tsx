import React, { useEffect, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface MallOrderPlacedScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallOrderPlacedScreen({ onNavigate, onBack }: MallOrderPlacedScreenProps) {
  const orderId = 'CIR' + Math.floor(100050 + Math.random() * 899900);

  // Ripple Wave Animations
  const waveAnim1 = useRef(new Animated.Value(0)).current;
  const waveAnim2 = useRef(new Animated.Value(0)).current;
  const waveAnim3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createWaveLoop = (anim: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2200,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const animation = Animated.parallel([
      createWaveLoop(waveAnim1, 0),
      createWaveLoop(waveAnim2, 700),
      createWaveLoop(waveAnim3, 1400),
    ]);
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        
        {/* CONTINUOUS RIPPLE WAVE ICON */}
        <View style={styles.rippleContainer}>
          {/* Wave 3 */}
          <Animated.View style={[styles.waveCircle, {
            transform: [{ scale: waveAnim3.interpolate({ inputRange: [0, 1], outputRange: [1, 2.5] }) }],
            opacity: waveAnim3.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.3, 0.15, 0] })
          }]} />
          {/* Wave 2 */}
          <Animated.View style={[styles.waveCircle, {
            transform: [{ scale: waveAnim2.interpolate({ inputRange: [0, 1], outputRange: [1, 2.0] }) }],
            opacity: waveAnim2.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.4, 0.2, 0] })
          }]} />
          {/* Wave 1 */}
          <Animated.View style={[styles.waveCircle, {
            transform: [{ scale: waveAnim1.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
            opacity: waveAnim1.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.5, 0.25, 0] })
          }]} />

          {/* CENTER GREEN BADGE */}
          <View style={styles.centerGreenBadge}>
            <CikkaIcon name="Package" color="#fff" size={32} />
          </View>
        </View>

        {/* TITLES */}
        <Text style={styles.title}>Order Placed!</Text>
        <Text style={styles.orderId}>Order ID: #{orderId}</Text>
        <Text style={styles.etaText}>Arriving by Mon, 31 Aug</Text>

        {/* LARGER TRACKING CARD MATCHING SCREENSHOT */}
        <View style={styles.trackingCard}>
          {/* Step 1: Confirmed */}
          <View style={styles.stepRow}>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, { backgroundColor: '#10B981' }]} />
              <View style={styles.stepLine} />
            </View>
            <View style={styles.stepMeta}>
              <Text style={styles.stepTitleActive}>Order Confirmed</Text>
              <Text style={styles.stepSubActive}>Today, 08:54 am</Text>
            </View>
          </View>

          {/* Step 2: Shipped */}
          <View style={styles.stepRow}>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, { backgroundColor: 'rgba(255,255,255,0.18)' }]} />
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
              <View style={[styles.stepDot, { backgroundColor: 'rgba(255,255,255,0.18)' }]} />
            </View>
            <View style={styles.stepMeta}>
              <Text style={styles.stepTitleInactive}>Out for Delivery</Text>
              <Text style={styles.stepSubInactive}>Pending</Text>
            </View>
          </View>
        </View>

        {/* ACTION BUTTON MATCHING SCREENSHOT */}
        <TouchableOpacity
          style={styles.actionBtnWrap}
          onPress={() => onNavigate ? onNavigate('rewards') : onBack?.()}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            style={styles.actionBtnGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.actionBtnText}>Awesome, thanks!</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050309' },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 24, paddingBottom: 34, paddingTop: 40,
  },

  rippleContainer: {
    width: 120, height: 120, alignItems: 'center', justifyContent: 'center',
    marginBottom: 24, position: 'relative',
  },
  waveCircle: {
    position: 'absolute', width: 90, height: 90, borderRadius: 45,
    backgroundColor: '#10B981',
  },
  centerGreenBadge: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center',
    elevation: 10, shadowColor: '#10B981', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4, shadowRadius: 12, zIndex: 10,
  },

  title: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 6, textAlign: 'center' },
  orderId: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.45)', marginBottom: 6, textAlign: 'center' },
  etaText: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 32, textAlign: 'center' },

  trackingCard: {
    width: '100%', backgroundColor: '#121016',
    borderRadius: 24, padding: 24, marginBottom: 32,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  stepIndicator: { alignItems: 'center', width: 14 },
  stepDot: { width: 14, height: 14, borderRadius: 7, marginTop: 3 },
  stepLine: { width: 2, height: 44, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 4 },
  stepMeta: { flex: 1 },
  stepTitleActive: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 3 },
  stepSubActive: { fontSize: 13, color: 'rgba(255,255,255,0.4)' },
  stepTitleInactive: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.35)', marginBottom: 3 },
  stepSubInactive: { fontSize: 13, color: 'rgba(255,255,255,0.2)' },

  actionBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  actionBtnGradient: {
    height: 56, width: '100%', alignItems: 'center', justifyContent: 'center',
    borderRadius: 16,
  },
  actionBtnText: { fontSize: 16, fontWeight: '700', color: '#fff', includeFontPadding: false },
});
