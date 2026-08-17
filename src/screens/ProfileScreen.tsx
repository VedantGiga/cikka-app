import { CikkaIcon } from '@/components/CikkaComponents';
import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet, Text,
  TouchableOpacity,
  View
} from 'react-native';

export interface ProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function ProfileScreen({ onNavigate, onBack }: ProfileScreenProps) {
  return (
    <View style={styles.container}>
      {/* Top purple glow */}
      <View style={styles.bgGlow} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Header Back Button ── */}
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>

        {/* ── Profile Header Info ── */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrap}>
            <Image
              source={{ uri: 'https://ui-avatars.com/api/?name=Sujal+P&background=27272a&color=fff' }}
              style={styles.avatarImg}
            />
            <TouchableOpacity style={styles.cameraBadge} activeOpacity={0.8}>
              <CikkaIcon name="Camera" color="#fff" size={12} />
            </TouchableOpacity>
          </View>

          <Text style={styles.userName}>Sujal P</Text>
          <Text style={styles.userPhone}>+91 98765 43210</Text>

          <View style={styles.kycBadge}>
            <CikkaIcon name="CheckCircle" color="#22C55E" size={12} />
            <Text style={styles.kycText}>KYC Verified</Text>
          </View>
        </View>

        {/* ── Main Menu Group ── */}
        <View style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigate?.('saved-cards')}
            activeOpacity={0.7}
          >
            <CikkaIcon name="CreditCard" color="rgba(255,255,255,0.6)" size={20} />
            <Text style={styles.menuText}>Saved Cards</Text>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.2)" size={16} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigate?.('wallet')}
            activeOpacity={0.7}
          >
            <CikkaIcon name="History" color="rgba(255,255,255,0.6)" size={20} />
            <Text style={styles.menuText}>Transaction History</Text>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.2)" size={16} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigate?.('wallet')}
            activeOpacity={0.7}
          >
            <CikkaIcon name="Star" color="rgba(255,255,255,0.6)" size={20} />
            <Text style={styles.menuText}>CI Points History</Text>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.2)" size={16} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigate?.('orders')}
            activeOpacity={0.7}
          >
            <CikkaIcon name="ShoppingBag" color="rgba(255,255,255,0.6)" size={20} />
            <Text style={styles.menuText}>Orders</Text>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.2)" size={16} />
          </TouchableOpacity>
        </View>

        {/* ── Support Section ── */}
        <Text style={styles.sectionHeader}>SUPPORT</Text>

        <View style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigate?.('help-support')}
            activeOpacity={0.7}
          >
            <CikkaIcon name="HelpCircle" color="rgba(255,255,255,0.6)" size={20} />
            <Text style={styles.menuText}>Help & Support</Text>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.2)" size={16} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => { }}
            activeOpacity={0.7}
          >
            <CikkaIcon name="FileText" color="rgba(255,255,255,0.6)" size={20} />
            <Text style={styles.menuText}>Terms & Privacy</Text>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.2)" size={16} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  bgGlow: {
    position: 'absolute', top: -50, left: '20%',
    width: 240, height: 240, borderRadius: 120,
    backgroundColor: 'rgba(124,58,237,0.15)',
  },
  scrollContent: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 40 },

  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },

  profileHeader: { alignItems: 'center', marginBottom: 28 },
  avatarWrap: { width: 80, height: 80, borderRadius: 40, marginBottom: 14, position: 'relative' },
  avatarImg: { width: '100%', height: '100%', borderRadius: 40, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#7C3AED', borderWidth: 2, borderColor: '#050507',
    alignItems: 'center', justifyContent: 'center',
  },
  userName: { fontSize: 20, fontWeight: '700', color: '#fff', marginBottom: 4 },
  userPhone: { fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 12 },
  kycBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  kycText: { fontSize: 11, color: '#4ADE80', fontWeight: '600' },

  menuCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18, overflow: 'hidden', marginBottom: 20,
  },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 16, paddingVertical: 16,
  },
  menuText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#fff' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)' },

  sectionHeader: {
    fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.35)',
    letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4,
  },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    height: 52, borderRadius: 16,
    backgroundColor: '#0A0A0D',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
    marginTop: 10,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#EF4444' },
});
