import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon, GlassCard } from '@/components/CikkaComponents';

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function MallScreen({ onNavigate, onBack }: MallScreenProps) {
  const products = [
    { title: 'Apple AirPods Max', points: '45,000 CI', price: '₹59,900', category: 'Audio' },
    { title: 'Sony WH-1000XM5', points: '28,000 CI', price: '₹34,990', category: 'Audio' },
    { title: 'iPad Air M2 (128GB)', points: '52,000 CI', price: '₹64,900', category: 'Electronics' },
    { title: 'Bose SoundLink Flex', points: '12,000 CI', price: '₹15,900', category: 'Audio' },
  ];

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#09070C', '#1E1040', '#050507']} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cikka Mall</Text>
        <TouchableOpacity onPress={() => onNavigate?.('cart')} style={styles.cartBtn}>
          <CikkaIcon name="ShoppingBag" color="#F472B6" size={20} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={styles.searchBar}>
          <CikkaIcon name="Search" color="rgba(255,255,255,0.4)" size={18} />
          <TextInput placeholder="Search premium brands & electronics..." placeholderTextColor="rgba(255,255,255,0.4)" style={styles.searchInput} />
        </View>

        {/* Hero Banner */}
        <GlassCard style={styles.bannerCard}>
          <Text style={styles.bannerBadge}>LIMITED OFFER</Text>
          <Text style={styles.bannerTitle}>100% Points Redemption</Text>
          <Text style={styles.bannerSub}>Get up to 40% OFF using your CI points on Apple devices.</Text>
        </GlassCard>

        {/* Products */}
        <Text style={styles.sectionTitle}>FEATURED PRODUCTS</Text>
        <View style={styles.grid}>
          {products.map((p, i) => (
            <TouchableOpacity key={i} onPress={() => onNavigate?.('mall-product', p)} style={styles.prodCard}>
              <GlassCard style={styles.prodCardInner}>
                <View style={styles.prodImgPlaceholder}>
                  <CikkaIcon name="ShoppingBag" color="#A78BFA" size={32} />
                </View>
                <Text style={styles.prodTitle} numberOfLines={1}>{p.title}</Text>
                <Text style={styles.prodPoints}>{p.points}</Text>
                <Text style={styles.prodPrice}>{p.price}</Text>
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
  cartBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(236,72,153,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  scrollBody: { padding: 20, paddingBottom: 60 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 14, paddingHorizontal: 14, height: 48, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  searchInput: { flex: 1, color: '#fff', fontSize: 14, marginLeft: 10 },
  bannerCard: { padding: 20, borderRadius: 20, marginBottom: 24, backgroundColor: 'rgba(124,58,237,0.2)' },
  bannerBadge: { fontSize: 10, fontWeight: '800', color: '#F472B6', letterSpacing: 1, marginBottom: 4 },
  bannerTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 6 },
  bannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)', lineHeight: 16 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  prodCard: { width: '47%' },
  prodCardInner: { padding: 14, alignItems: 'center' },
  prodImgPlaceholder: { width: 64, height: 64, borderRadius: 16, backgroundColor: 'rgba(124,58,237,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  prodTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 4, textAlign: 'center' },
  prodPoints: { fontSize: 12, fontWeight: '700', color: '#A78BFA', marginBottom: 2 },
  prodPrice: { fontSize: 11, color: 'rgba(255,255,255,0.4)' }
});
