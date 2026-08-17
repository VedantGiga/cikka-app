import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface MallCategoryScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const CATEGORY_PRODUCTS = [
  {
    name: 'Summer Floral Dress',
    brand: 'Zara Official',
    price: '₹3,990',
    rating: '4.8',
    iconName: 'Shirt',
    bgGradient: ['rgba(139,92,246,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: false,
  },
  {
    name: 'Oversized Hoodie',
    brand: 'H&M Basics',
    price: '₹2,490',
    rating: '4.8',
    iconName: 'Shirt',
    bgGradient: ['rgba(239,68,68,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: true,
  },
  {
    name: 'Sony WH-1000XM5',
    brand: 'Sony',
    price: '₹28,990',
    rating: '4.9',
    iconName: 'Headphones',
    bgGradient: ['rgba(59,130,246,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: true,
  },
  {
    name: 'Classic Denim Jacket',
    brand: "Levi's",
    price: '₹5,490',
    rating: '4.5',
    iconName: 'Shirt',
    bgGradient: ['rgba(59,130,246,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: false,
  },
];

export default function MallCategoryScreen({ onNavigate, onBack, data }: MallCategoryScreenProps) {
  const [activeTab, setActiveTab] = useState('All');
  const categoryTitle = data?.category || 'Fashion';

  const tabs = ['All', 'New In', 'Clothing', 'Shoes', 'Accessories'];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{categoryTitle}</Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('favorites')} activeOpacity={0.8}>
            <CikkaIcon name="Heart" color="#fff" size={17} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.8}>
            <CikkaIcon name="Filter" color="#fff" size={17} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
        style={{ flexGrow: 0, marginBottom: 16 }}
      >
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabChip, activeTab === tab && styles.tabChipActive]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Product Grid */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.productGrid}>
          {CATEGORY_PRODUCTS.map((prod, i) => (
            <TouchableOpacity
              key={i}
              style={styles.productCard}
              onPress={() => onNavigate?.('mall-product', { product: prod })}
              activeOpacity={0.85}
            >
              <LinearGradient colors={prod.bgGradient} style={styles.productHero}>
                <CikkaIcon name={prod.iconName} color="rgba(255,255,255,0.2)" size={52} />
                <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                  <CikkaIcon name="Heart" color="#fff" size={13} />
                </TouchableOpacity>
                {prod.sale && (
                  <View style={styles.saleBadge}>
                    <Text style={styles.saleBadgeText}>SALE</Text>
                  </View>
                )}
              </LinearGradient>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                <Text style={styles.productBrand}>{prod.brand}</Text>
                <View style={styles.productPriceRow}>
                  <Text style={styles.productPrice}>{prod.price}</Text>
                  <Text style={styles.productRating}>★ {prod.rating}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  headerRight: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  tabsRow: { paddingHorizontal: 20, gap: 8 },
  tabChip: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  tabChipActive: { backgroundColor: '#fff', borderColor: '#fff' },
  tabText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },
  tabTextActive: { color: '#000', fontWeight: '700' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  productCard: {
    width: (width - 50) / 2,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden',
  },
  productHero: {
    height: 140, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  wishlistBtn: {
    position: 'absolute', top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  saleBadge: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: '#EF4444', borderRadius: 5,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  saleBadgeText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  productInfo: { padding: 10 },
  productName: { fontSize: 12, fontWeight: '600', color: '#fff', marginBottom: 2 },
  productBrand: { fontSize: 10, color: 'rgba(255,255,255,0.35)', marginBottom: 6 },
  productPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 13, fontWeight: '700', color: '#fff' },
  productRating: { fontSize: 10, color: '#FBBF24', fontWeight: '600' },
});
