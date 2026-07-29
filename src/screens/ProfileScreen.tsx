import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

export interface ProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function ProfileScreen({ onNavigate, onBack }: ProfileScreenProps) {
  const menu = [
    { label: 'My Saved Cards', icon: 'CreditCard', target: 'saved-cards' },
    { label: 'Order History', icon: 'ShoppingBag', target: 'orders' },
    { label: 'Notifications', icon: 'Bell', target: 'notifications' },
    { label: 'Help & Customer Support', icon: 'HelpCircle', target: 'help-support' },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile & Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <GlassCard style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>SP</Text>
          </View>
          <Text style={styles.userName}>Sujal P</Text>
          <Text style={styles.userPhone}>+91 98765 43210</Text>
        </GlassCard>

        <View style={styles.menuList}>
          {menu.map((m, i) => (
            <TouchableOpacity key={i} onPress={() => onNavigate?.(m.target)} activeOpacity={0.85}>
              <GlassCard style={styles.menuItem}>
                <View style={styles.menuLeft}>
                  <CikkaIcon name={m.icon} color="#A78BFA" size={20} />
                  <Text style={styles.menuLabel}>{m.label}</Text>
                </View>
                <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.4)" size={18} />
              </GlassCard>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 52, paddingHorizontal: 20, paddingBottom: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  scrollBody: { padding: 20, paddingBottom: 60 },
  profileCard: { padding: 24, borderRadius: 24, alignItems: 'center', marginBottom: 24 },
  avatarCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(124,58,237,0.2)', borderWidth: 1, borderColor: '#A78BFA', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 20, fontWeight: '800', color: '#A78BFA' },
  userName: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 4 },
  userPhone: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  menuList: { gap: 12 },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  menuLabel: { fontSize: 14, fontWeight: '600', color: '#fff' }
});
