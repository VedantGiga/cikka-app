import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Animated, ScrollView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface PaymentSuccessScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function PaymentSuccessScreen({ onNavigate, data }: PaymentSuccessScreenProps) {
  const insets = useSafeAreaInsets();
  // Staggered Entrance Animation Values
  const bgOpacity = useState(() => new Animated.Value(0))[0];
  const checkScale = useState(() => new Animated.Value(0))[0];
  
  const headerY = useState(() => new Animated.Value(24))[0];
  const headerOpacity = useState(() => new Animated.Value(0))[0];

  const cardY = useState(() => new Animated.Value(36))[0];
  const cardScale = useState(() => new Animated.Value(0.92))[0];
  const cardOpacity = useState(() => new Animated.Value(0))[0];

  const offersY = useState(() => new Animated.Value(30))[0];
  const offersOpacity = useState(() => new Animated.Value(0))[0];

  const btnY = useState(() => new Animated.Value(24))[0];
  const btnOpacity = useState(() => new Animated.Value(0))[0];

  const dotFloatAnim = useState(() => new Animated.Value(0))[0];

  const paymentMethod = data?.paymentMethod || 'HDFC Regalia Credit card';
  const cashbackVal = data?.cashback || (data?.cashback_earned !== undefined ? `₹${data.cashback_earned}` : '₹10');
  const ciPointsVal = data?.ciPoints || (data?.ci_points_earned !== undefined ? `${data.ci_points_earned}` : '68');

  useEffect(() => {
    // 1. Full-screen Gradient & Staggered Reveal Sequence
    Animated.sequence([
      Animated.timing(bgOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.parallel([
        // Pop Checkmark Icon
        Animated.spring(checkScale, {
          toValue: 1,
          friction: 5,
          tension: 140,
          useNativeDriver: true,
        }),
        // Staggered Entrance Cascade
        Animated.stagger(100, [
          Animated.parallel([
            Animated.timing(headerOpacity, { toValue: 1, duration: 320, useNativeDriver: true }),
            Animated.timing(headerY, { toValue: 0, duration: 320, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(cardOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
            Animated.timing(cardY, { toValue: 0, duration: 380, useNativeDriver: true }),
            Animated.spring(cardScale, { toValue: 1, friction: 6, tension: 100, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(offersOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
            Animated.timing(offersY, { toValue: 0, duration: 350, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(btnOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
            Animated.timing(btnY, { toValue: 0, duration: 350, useNativeDriver: true }),
          ]),
        ]),
      ]),
    ]).start();

    // 2. Floating dots continuous animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(dotFloatAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(dotFloatAnim, {
          toValue: 0,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const dotY1 = dotFloatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const dotY2 = dotFloatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });
  const dotScale = dotFloatAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.3, 1] });

  return (
    <Animated.View style={[styles.container, { opacity: bgOpacity }]}>
      {/* ── CINEMATIC CONTINUOUS AMBIENT GLOW SYSTEM (NO SHARP EDGES) ── */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Base Layer: Deep Ambient Base */}
        <LinearGradient
          colors={['#1F1138', '#140A28', '#0C0816', '#09070C']}
          locations={[0, 0.35, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Top-Center Soft Purple Glow (Full Width Vertical Fade) */}
        <LinearGradient
          colors={[
            'rgba(91, 33, 182, 0.38)',
            'rgba(67, 24, 138, 0.22)',
            'rgba(30, 10, 60, 0.08)',
            'transparent'
          ]}
          locations={[0, 0.22, 0.55, 1]}
          style={styles.topSpotlightLayer}
        />

        {/* Full-Width Soft Side Vignette (Horizontal Fade: Dark Edges -> Transparent Center) */}
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          colors={[
            'rgba(9, 7, 12, 0.75)',
            'rgba(9, 7, 12, 0.3)',
            'transparent',
            'transparent',
            'rgba(9, 7, 12, 0.3)',
            'rgba(9, 7, 12, 0.75)'
          ]}
          locations={[0, 0.15, 0.35, 0.65, 0.85, 1]}
          style={styles.fullWidthSideVignette}
        />

        {/* Dark Bottom Anchor Gradient */}
        <LinearGradient
          colors={['transparent', 'rgba(9, 7, 12, 0.88)', '#09070C']}
          locations={[0, 0.55, 1]}
          style={styles.bottomAnchorGradient}
        />
      </View>

      {/* Floating Animated Dots / Confetti */}
      <Animated.View style={[styles.dot, {
        backgroundColor: '#34D399', top: 72, left: 75, width: 7, height: 7,
        transform: [{ translateY: dotY1 }, { scale: dotScale }]
      }]} />
      <Animated.View style={[styles.dot, {
        backgroundColor: '#FBBF24', top: 60, right: 120, width: 6, height: 6,
        transform: [{ translateY: dotY2 }]
      }]} />
      <Animated.View style={[styles.dot, {
        backgroundColor: '#7C3AED', top: 245, right: 85, width: 14, height: 14,
        transform: [{ translateY: dotY1 }, { scale: dotScale }]
      }]} />
      <Animated.View style={[styles.dot, {
        backgroundColor: '#EAB308', top: 575, left: 88, width: 8, height: 8,
        transform: [{ translateY: dotY2 }]
      }]} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top > 0 ? insets.top + 24 : 60,
            paddingBottom: Math.max(insets.bottom + 24, Platform.OS === 'android' ? 44 : 36),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', alignItems: 'center' }}>
          
          {/* Header Checkmark Squircle (Scale/Pop Entrance) */}
          <Animated.View style={[styles.checkSquircleWrap, { transform: [{ scale: checkScale }] }]}>
            <View style={styles.checkGreenCircle}>
              <CikkaIcon name="Check" color="#000" size={20} />
            </View>
          </Animated.View>

          {/* Staggered Header Text Entrance */}
          <Animated.View style={{ opacity: headerOpacity, transform: [{ translateY: headerY }], alignItems: 'center', width: '100%' }}>
            <Text style={styles.txnSuccessLabel}>TRANSACTION SUCCESSFUL</Text>
            
            {paymentMethod.includes('Regalia') ? (
              <>
                <Text style={styles.paidTitle}>Paid via HDFC Regalia</Text>
                <Text style={styles.paidTitle}>Credit card</Text>
              </>
            ) : (
              <Text style={styles.paidTitle}>Paid via {paymentMethod}</Text>
            )}
          </Animated.View>

          {/* Staggered Rewards Earned Card Entrance */}
          <Animated.View style={[styles.rewardsCard, { opacity: cardOpacity, transform: [{ translateY: cardY }, { scale: cardScale }] }]}>
            {/* Background Sparkles Watermark */}
            <CikkaIcon name="Sparkles" color="#523F1E" size={44} style={styles.cardWatermarkSparkle} />

            <Text style={styles.rewardsCardLabel}>REWARDS EARNED</Text>

            <View style={styles.rewardsGrid}>
              {/* Card 1: Cashback */}
              <View style={styles.cashbackBox}>
                <View style={styles.rewardGridBoxHeader}>
                  <CikkaIcon name="Wallet" color="#34D399" size={16} />
                  <Text style={styles.rewardGridBoxLabel}>Cashback</Text>
                </View>
                <Text style={styles.cashbackVal}>{cashbackVal}</Text>
              </View>

              {/* Card 2: CI Points */}
              <View style={styles.ciPointsBox}>
                <View style={styles.rewardGridBoxHeader}>
                  <CikkaIcon name="Sparkles" color="#A78BFA" size={16} />
                  <Text style={styles.rewardGridBoxLabel}>CI Points</Text>
                </View>
                <Text style={styles.ptsVal}>{ciPointsVal}</Text>
              </View>
            </View>
          </Animated.View>

          {/* Staggered Unlocked Offers Entrance */}
          <Animated.View style={[styles.unlockedSection, { opacity: offersOpacity, transform: [{ translateY: offersY }] }]}>
            <Text style={styles.unlockedSectionTitle}>Unlocked Offers</Text>

            {/* Offer 1 */}
            <View style={styles.unlockedOfferCard}>
              <View style={styles.brandLogoBoxWhite}>
                <Text style={styles.brandLogoText}>SONY</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.unlockedOfferTitle}>Sony Audio</Text>
                <Text style={styles.unlockedOfferSub}>Extra 15% Off</Text>
              </View>
              <TouchableOpacity style={styles.claimPillBtn} activeOpacity={0.8}>
                <Text style={styles.claimPillBtnText}>Claim</Text>
              </TouchableOpacity>
            </View>

            {/* Offer 2 */}
            <View style={styles.unlockedOfferCard}>
              <View style={styles.brandLogoBoxStarbucks}>
                <CikkaIcon name="Coffee" color="#fff" size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.unlockedOfferTitle}>Starbucks</Text>
                <Text style={styles.unlockedOfferSub}>Free Size Upgrade</Text>
              </View>
              <TouchableOpacity style={styles.claimPillBtn} activeOpacity={0.8}>
                <Text style={styles.claimPillBtnText}>Claim</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Staggered Explore Cikka Button Entrance */}
          <Animated.View style={{ opacity: btnOpacity, transform: [{ translateY: btnY }], width: '100%' }}>
            <TouchableOpacity style={styles.exploreCikkaBtn} onPress={() => onNavigate?.('home')} activeOpacity={0.85}>
              <Text style={styles.exploreCikkaBtnText}>Explore Cikka</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },
  topSpotlightLayer: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 480, zIndex: 0,
  },
  fullWidthSideVignette: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 420, zIndex: 0,
  },
  bottomAnchorGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 160, zIndex: 0,
  },
  dot: { position: 'absolute', borderRadius: 999, zIndex: 2 },

  scrollContent: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 50, alignItems: 'center', zIndex: 10 },
  
  checkSquircleWrap: {
    width: 78, height: 78, borderRadius: 26,
    backgroundColor: 'rgba(15, 40, 42, 0.7)', borderWidth: 1.5, borderColor: '#194A44',
    alignItems: 'center', justifyContent: 'center', marginBottom: 18,
  },
  checkGreenCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#22C55E', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#22C55E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },

  txnSuccessLabel: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1.5, marginBottom: 8 },
  paidTitle: { fontSize: 28, fontWeight: '900', color: '#fff', textAlign: 'center', lineHeight: 36, letterSpacing: -0.5 },

  rewardsCard: {
    width: '100%', backgroundColor: '#120C1F', borderRadius: 28,
    padding: 22, borderWidth: 1.5, borderColor: '#261B42',
    marginVertical: 26, position: 'relative', overflow: 'hidden',
  },
  cardWatermarkSparkle: { position: 'absolute', top: 16, right: 16, opacity: 0.6 },
  rewardsCardLabel: { fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.45)', letterSpacing: 1.2, marginBottom: 16 },

  rewardsGrid: { flexDirection: 'row', gap: 14 },
  cashbackBox: {
    flex: 1, backgroundColor: '#131B22', borderWidth: 1.5, borderColor: '#1D3B33',
    borderRadius: 20, padding: 16,
  },
  ciPointsBox: {
    flex: 1, backgroundColor: '#1B142D', borderWidth: 1.5, borderColor: '#37295B',
    borderRadius: 20, padding: 16,
  },
  rewardGridBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  rewardGridBoxLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  cashbackVal: { fontSize: 32, fontWeight: '900', color: '#22C55E', marginTop: 8 },
  ptsVal: { fontSize: 32, fontWeight: '900', color: '#A78BFA', marginTop: 8 },

  unlockedSection: { width: '100%', marginBottom: 36 },
  unlockedSectionTitle: { fontSize: 14, fontWeight: '800', color: 'rgba(255,255,255,0.55)', marginBottom: 14, marginLeft: 4 },

  unlockedOfferCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#14101F', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 22, padding: 16, marginBottom: 12,
  },
  brandLogoBoxWhite: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  brandLogoBoxStarbucks: {
    width: 50, height: 50, borderRadius: 16,
    backgroundColor: '#006241', alignItems: 'center', justifyContent: 'center',
  },
  brandLogoText: { fontSize: 12, fontWeight: '900', color: '#000', letterSpacing: 0.5 },
  unlockedOfferTitle: { fontSize: 16, fontWeight: '900', color: '#fff', marginBottom: 2 },
  unlockedOfferSub: { fontSize: 13, color: '#A78BFA', fontWeight: '600' },
  
  claimPillBtn: {
    backgroundColor: '#2A2438', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10,
  },
  claimPillBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },

  exploreCikkaBtn: {
    width: '100%', height: 56, borderRadius: 20,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    marginTop: 84, marginBottom: 56,
  },
  exploreCikkaBtnText: { fontSize: 17, fontWeight: '900', color: '#000000' },
});
