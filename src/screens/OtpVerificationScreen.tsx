import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hitSlopFor } from '@/constants/touch';

export interface OtpVerificationScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function OtpVerificationScreen({ onNavigate, onBack, data }: OtpVerificationScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#050507', '#050507', 'rgba(124, 58, 237, 0.14)']}
        locations={[0, 0.82, 1.0]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        {onBack ? (
          <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(40)} onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
        <Text style={styles.headerTitle}>Bank OTP Verification</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scrollBody, { paddingBottom: Math.max(insets.bottom + 24, 32) }]} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.contentCard}>
          <View style={styles.iconCircle}>
            <CikkaIcon name="Sparkles" color="#A78BFA" size={32} />
          </View>
          <Text style={styles.cardTitle}>Bank OTP Verification</Text>
          <Text style={styles.cardDesc}>
            Screen ID: #otp-verification - Complete Cikka interface matching finalscreen2.html
          </Text>
        </GlassCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050507',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.3,
  },
  scrollBody: {
    padding: 20,
    paddingBottom: 40,
  },
  contentCard: {
    padding: 24,
    borderRadius: 24,
    alignItems: 'center',
    textAlign: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  cardDesc: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 18,
  },
});
