import React, { useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet, Text,
  TouchableOpacity,
  View, Animated, Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface ProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function ProfileScreen({ onNavigate, onBack }: ProfileScreenProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 55,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Top Ambient Purple Gradient Spotlight Overlay */}
      <LinearGradient
        colors={['rgba(124, 58, 237, 0.22)', 'rgba(91, 33, 182, 0.08)', 'transparent']}
        locations={[0, 0.4, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 260 }}
        pointerEvents="none"
      />

      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* ── Header Back Button ── */}
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>

          {/* ── Profile Header Info (Matching media__1787645634027.png 1:1) ── */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarInitials}>SP</Text>
              </View>
              <TouchableOpacity style={styles.cameraBadge} activeOpacity={0.8}>
                <CikkaIcon name="Camera" color="#fff" size={13} />
              </TouchableOpacity>
            </View>

            <Text style={styles.userName}>Sujal P</Text>
            <Text style={styles.userPhone}>+91 98765 43210</Text>

            <View style={styles.kycBadge}>
              <Text style={styles.kycText}>KYC Verified</Text>
            </View>
          </View>

          {/* ── Main Menu Group Card ── */}
          <View style={styles.menuCard}>
            <LinearGradient
              colors={['rgba(255,255,255,0.035)', 'rgba(255,255,255,0.01)']}
              style={StyleSheet.absoluteFill}
            />
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => onNavigate?.('saved-cards')}
              activeOpacity={0.7}
            >
              <CikkaIcon name="CreditCard" color="#fff" size={20} />
              <Text style={styles.menuText}>Saved Cards</Text>
              <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.3)" size={16} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => onNavigate?.('wallet')}
              activeOpacity={0.7}
            >
              <CikkaIcon name="History" color="#fff" size={20} />
              <Text style={styles.menuText}>Transaction History</Text>
              <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.3)" size={16} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => onNavigate?.('wallet')}
              activeOpacity={0.7}
            >
              <CikkaIcon name="Star" color="#fff" size={20} />
              <Text style={styles.menuText}>CI Points History</Text>
              <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.3)" size={16} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => onNavigate?.('orders')}
              activeOpacity={0.7}
            >
              <CikkaIcon name="ShoppingBag" color="#fff" size={20} />
              <Text style={styles.menuText}>Orders</Text>
              <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.3)" size={16} />
            </TouchableOpacity>
          </View>

          {/* ── Support Section ── */}
          <Text style={styles.sectionHeader}>SUPPORT</Text>

          <View style={styles.menuCard}>
            <LinearGradient
              colors={['rgba(255,255,255,0.035)', 'rgba(255,255,255,0.01)']}
              style={StyleSheet.absoluteFill}
            />
            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => onNavigate?.('help-support')}
              activeOpacity={0.7}
            >
              <CikkaIcon name="HelpCircle" color="#fff" size={20} />
              <Text style={styles.menuText}>Help & Support</Text>
              <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.3)" size={16} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.menuRow}
              onPress={() => { }}
              activeOpacity={0.7}
            >
              <CikkaIcon name="FileText" color="#fff" size={20} />
              <Text style={styles.menuText}>Terms & Privacy</Text>
              <CikkaIcon name="ArrowRight" color="rgba(255,255,255,0.3)" size={16} />
            </TouchableOpacity>
          </View>

          {/* ── Logout Button ── */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => onNavigate?.('auth-mobile')}
            activeOpacity={0.8}
          >
            <CikkaIcon name="LogOut" color="#EF4444" size={18} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#06040A' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 54, paddingBottom: 40 },

  backBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#120D1D',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
  },

  profileHeader: { alignItems: 'center', marginBottom: 30 },
  avatarWrap: { width: 94, height: 94, marginBottom: 14, position: 'relative' },
  avatarCircle: {
    width: '100%', height: '100%', borderRadius: 47,
    backgroundColor: '#27272C',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitials: { fontSize: 32, fontWeight: '700', color: '#FFFFFF' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#8B5CF6', borderWidth: 2, borderColor: '#06040A',
    alignItems: 'center', justifyContent: 'center',
  },
  userName: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 4 },
  userPhone: { fontSize: 14, fontWeight: '500', color: 'rgba(255,255,255,0.5)', marginBottom: 14 },
  kycBadge: {
    borderWidth: 1, borderColor: '#10B981',
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 5,
    backgroundColor: 'rgba(16,185,129,0.05)',
  },
  kycText: { fontSize: 12, color: '#10B981', fontWeight: '600' },

  menuCard: {
    backgroundColor: '#0F0C18',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 22, overflow: 'hidden', marginBottom: 22,
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 18, paddingVertical: 18,
  },
  menuText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#fff' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)' },

  sectionHeader: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 12, marginLeft: 4,
  },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    height: 56, borderRadius: 20,
    backgroundColor: '#0B0407',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.22)',
    marginTop: 8,
  },
  logoutText: { fontSize: 16, fontWeight: '800', color: '#EF4444' },
});
