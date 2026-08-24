import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Animated, Dimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface PaymentSuccessScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function PaymentSuccessScreen({ onNavigate, data }: PaymentSuccessScreenProps) {
  const slideAnim = useRef(new Animated.Value(60)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1E1040', '#050507']} style={StyleSheet.absoluteFill} />

      {/* Confetti Background Shapes */}
      <View style={[styles.dot, { backgroundColor: '#34d399', top: '15%', left: '15%', width: 6, height: 6 }]} />
      <View style={[styles.dot, { backgroundColor: '#7C3AED', top: '25%', right: '15%', width: 8, height: 8 }]} />
      <View style={[styles.dot, { backgroundColor: '#FBBF24', top: '10%', right: '30%', width: 4, height: 4 }]} />
      <View style={[styles.dot, { backgroundColor: '#FBBF24', bottom: '30%', left: '20%', width: 5, height: 5 }]} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: opacityAnim, transform: [{ translateY: slideAnim }], width: '100%', alignItems: 'center' }}>
          
          {/* Icon */}
          <View style={styles.iconContainer}>
            <CikkaIcon name="CheckCircle2" color="#34D399" size={36} />
          </View>

          {/* Header */}
          <Text style={styles.txnLabel}>TRANSACTION SUCCESSFUL</Text>
          <Text style={styles.txnTitle}>Paid via UPI</Text>

          {/* Rewards Section */}
          <LinearGradient colors={['rgba(30,16,64,0.6)', 'rgba(15,15,20,0.8)']} style={styles.rewardsCard}>
            <CikkaIcon name="Sparkles" color="rgba(250,204,21,0.1)" size={60} style={styles.bgSparkles} />
            <Text style={styles.rewardsLabel}>REWARDS EARNED</Text>
            
            <View style={styles.rewardsRow}>
              {/* Cashback */}
              <View style={styles.rewardBoxCash}>
                <View style={styles.rewardBoxHeader}>
                  <CikkaIcon name="Wallet" color="#34D399" size={14} />
                  <Text style={styles.rewardBoxTitle}>Cashback</Text>
                </View>
                <Text style={styles.rewardAmountCash}>₹40</Text>
              </View>

              {/* CI Points */}
              <View style={styles.rewardBoxPoints}>
                <View style={styles.rewardBoxHeader}>
                  <CikkaIcon name="Star" color="#A78BFA" size={14} />
                  <Text style={styles.rewardBoxTitle}>CI Points</Text>
                </View>
                <Text style={styles.rewardAmountPoints}>528</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Unlocked Offers */}
          <View style={styles.offersContainer}>
            <Text style={styles.offersLabel}>Unlocked Offers</Text>

            <View style={styles.offerTile}>
              <View style={[styles.offerIconWrap, { backgroundColor: '#fff' }]}>
                {/* Fallback to simple icon since we might not have 'sony' brand icon */}
                <CikkaIcon name="Headphones" color="#000" size={20} />
              </View>
              <View style={styles.offerDetails}>
                <Text style={styles.offerTitle}>Sony Audio</Text>
                <Text style={styles.offerSub}>Extra 15% Off</Text>
              </View>
              <TouchableOpacity style={styles.claimBtn}>
                <Text style={styles.claimBtnText}>Claim</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.offerTile}>
              <View style={[styles.offerIconWrap, { backgroundColor: '#006241' }]}>
                <CikkaIcon name="Coffee" color="#fff" size={20} />
              </View>
              <View style={styles.offerDetails}>
                <Text style={styles.offerTitle}>Starbucks</Text>
                <Text style={styles.offerSub}>Free Size Upgrade</Text>
              </View>
              <TouchableOpacity style={styles.claimBtn}>
                <Text style={styles.claimBtnText}>Claim</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Explore Cikka Button */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.exploreBtn} onPress={() => onNavigate?.('home')} activeOpacity={0.8}>
          <Text style={styles.exploreBtnText}>Explore Cikka</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050507',
  },
  scrollContent: {
    paddingTop: 80,
    paddingBottom: 100,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  dot: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.7,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: 'rgba(52,211,153,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  txnLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  txnTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 32,
  },
  rewardsCard: {
    width: '100%',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.3)',
    marginBottom: 32,
    overflow: 'hidden',
  },
  bgSparkles: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  rewardsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
    marginBottom: 16,
  },
  rewardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  rewardBoxCash: {
    flex: 1,
    backgroundColor: 'rgba(52,211,153,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.2)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  rewardBoxPoints: {
    flex: 1,
    backgroundColor: 'rgba(167,139,250,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.2)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  rewardBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  rewardBoxTitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
  },
  rewardAmountCash: {
    fontSize: 24,
    fontWeight: '800',
    color: '#34D399',
  },
  rewardAmountPoints: {
    fontSize: 24,
    fontWeight: '800',
    color: '#A78BFA',
  },
  offersContainer: {
    width: '100%',
    marginBottom: 32,
  },
  offersLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.4)',
    marginBottom: 12,
    marginLeft: 4,
  },
  offerTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  offerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerDetails: {
    flex: 1,
  },
  offerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  offerSub: {
    fontSize: 12,
    color: '#A78BFA',
  },
  claimBtn: {
    height: 30,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'transparent',
  },
  exploreBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#000',
  },
});
