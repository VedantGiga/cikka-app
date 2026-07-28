import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

interface PaymentSuccessScreenProps {
  onNavigate?: (screen: string) => void;
  onBack?: () => void;
  data?: any;
}

export default function PaymentSuccessScreen({ onNavigate, onBack, data }: PaymentSuccessScreenProps) {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      
      {/* Screen Header */}
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Payment Successful</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.contentCard}>
          <View style={styles.iconCircle}>
            <CikkaIcon name="CheckCircle" color="#A78BFA" size={32} />
          </View>
          <Text style={styles.cardTitle}>Payment Successful</Text>
          <Text style={styles.cardDesc}>
            Intelligent financial experience powered by Cikka.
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
