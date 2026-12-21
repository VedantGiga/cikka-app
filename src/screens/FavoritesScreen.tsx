import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

import { hitSlopFor } from '@/constants/touch';

export interface FavoritesScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const INITIAL_FAVS: Array<{
  id: string;
  name: string;
  price: string;
  iconName: string;
  bg: readonly [string, string];
}> = [];

export default function FavoritesScreen({ onNavigate, onBack }: FavoritesScreenProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [favs, setFavs] = useState(INITIAL_FAVS);
  const favCardWidth = Math.max(132, Math.floor((width - 44) / 2));

  const removeFav = (id: string) => {
    setFavs(favs.filter((f) => f.id !== id));
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['rgba(124,58,237,0.15)', '#050507', '#050507']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(38)} style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Favorites</Text>
        <View style={{ width: 40 }} />
      </View>

      {favs.length === 0 ? (
        /* Empty State */
        <View style={styles.emptyState}>
          <CikkaIcon name="Heart" color="rgba(255,255,255,0.2)" size={64} />
          <Text style={styles.emptyText}>You haven't saved any favorites yet. 💔</Text>
        </View>
      ) : (
        /* Favorites Grid */
        <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 32) }]} showsVerticalScrollIndicator={false}>
          <View style={styles.grid}>
            {favs.map((item) => (
              <View key={item.id} style={[styles.favCard, { width: favCardWidth }]}>
                <TouchableOpacity accessibilityLabel="Open product"
                  style={styles.heroBox}
                  onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(item) })}
                  activeOpacity={0.85}
                >
                  <LinearGradient colors={item.bg} style={StyleSheet.absoluteFill} />
                  <CikkaIcon name={item.iconName} color="rgba(255,255,255,0.3)" size={48} />
                </TouchableOpacity>

                <View style={styles.infoBox}>
                  <Text style={styles.itemTitle} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.itemPrice}>{item.price}</Text>
                </View>

                <View style={styles.actionsRow}>
                  <TouchableOpacity hitSlop={hitSlopFor(34)}
                    style={styles.cartBtn}
                    onPress={() => onNavigate?.('cart')}
                    activeOpacity={0.85}
                  >
                    <CikkaIcon name="ShoppingBag" color="#fff" size={14} />
                    <Text style={styles.cartBtnText}>Cart</Text>
                  </TouchableOpacity>

                  <TouchableOpacity hitSlop={hitSlopFor(34)}
                    style={styles.removeBtn}
                    onPress={() => removeFav(item.id)}
                    activeOpacity={0.85}
                  >
                    <CikkaIcon name="Trash2" color="#F43F5E" size={14} />
                    <Text style={styles.removeBtnText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyText: { color: 'rgba(255,255,255,0.4)', fontSize: 14, textAlign: 'center', marginTop: 16 },

  scrollContent: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 40 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  favCard: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20, padding: 10,
  },
  heroBox: {
    height: 120, borderRadius: 14, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', marginBottom: 10, position: 'relative',
  },
  infoBox: { marginBottom: 10, paddingHorizontal: 2 },
  itemTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 2 },
  itemPrice: { fontSize: 13, fontWeight: '700', color: '#A78BFA' },

  actionsRow: { gap: 6 },
  cartBtn: {
    height: 34, borderRadius: 10, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  cartBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  removeBtn: {
    height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  removeBtnText: { color: '#F43F5E', fontSize: 11, fontWeight: '700' },
});
