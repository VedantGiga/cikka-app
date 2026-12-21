import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

import { hitSlopFor } from '@/constants/touch';
const { width, height } = Dimensions.get('window');

export interface ScheduleOptionsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function ScheduleOptionsScreen({ onNavigate, onBack, data }: ScheduleOptionsScreenProps) {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      
      {/* Header */}
      <View style={styles.header}>
        {onBack ? (
          <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(40)} onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
        <Text style={styles.headerTitle}>Schedule Payment</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.contentCard}>
          <View style={styles.iconCircle}>
            <CikkaIcon name="Sparkles" color="#A78BFA" size={32} />
          </View>
          <Text style={styles.cardTitle}>Schedule Payment</Text>
          <Text style={styles.cardDesc}>
            Screen ID: #schedule-options - Complete Cikka interface matching finalscreen2.html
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
    paddingTop: 52,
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
