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
    bgGradient: ['rgba(139,92,246,0.18)', '#15131A'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
  },
  {
    name: 'Oversized Hoodie',
    brand: 'H&M Basics',
    price: '₹2,490',
    oldPrice: '₹3,999',
    iconName: '',
    bgGradient: ['rgba(239,68,68,0.15)', '#15131A'] as const,
    sale: true,
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&q=80',
  },
  {
    name: 'Silk Blouse',
    brand: 'Premium Co.',
    price: '₹7,290',
    rating: '4.7',
    iconName: 'Activity',
    bgGradient: ['rgba(217,70,239,0.12)', '#15131A'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
  },
  {
    name: 'Classic Denim Jacket',
    brand: "Levi's",
    price: '₹5,490',
    rating: '4.5',
    iconName: '',
    bgGradient: ['rgba(59,130,246,0.15)', '#15131A'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
  },
  {
    name: 'Green T-Shirt',
    brand: 'Nike',
    price: '₹1,990',
    rating: '4.6',
    iconName: 'Shirt',
    bgGradient: ['rgba(16,185,129,0.12)', '#15131A'] as const,
    sale: false,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80',
  },
  {
    name: 'Sports Wear',
    brand: 'Puma',
    price: '₹2,990',
    oldPrice: '₹4,500',
    iconName: 'User',
    bgGradient: ['rgba(245,158,11,0.15)', '#15131A'] as const,
    sale: true,
    image: 'https://images.unsplash.com/photo-1518894781321-630e638d0742?w=800&q=80',
  }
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
                  {prod.oldPrice ? (
                    <Text style={styles.productOldPrice}>{prod.oldPrice}</Text>
                  ) : (
                    <Text style={styles.productRating}>★ {prod.rating}</Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Custom Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.bottomTab} onPress={onBack}>
          <CikkaIcon name="ArrowLeft" size={20} color="rgba(255,255,255,0.6)" />
          <Text style={styles.bottomTabText}>Back</Text>
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.bottomTab} onPress={() => onNavigate?.('cart')}>
          <CikkaIcon name="ShoppingBag" size={20} color="rgba(255,255,255,0.6)" />
          <Text style={styles.bottomTabText}>Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomTab}>
          <CikkaIcon name="Store" size={20} color="#fff" />
          <Text style={[styles.bottomTabText, { color: '#fff' }]}>Mall</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomTab} onPress={() => onNavigate?.('rewards')}>
          <CikkaIcon name="Gift" size={20} color="rgba(255,255,255,0.6)" />
          <Text style={styles.bottomTabText}>Rewards</Text>
        </TouchableOpacity>
      </View>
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

  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },

  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  productCard: {
    width: (width - 50) / 2,
    backgroundColor: '#15131A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden', marginBottom: 6,
  },
  productHero: {
    height: 155, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  wishlistBtn: {
    position: 'absolute', top: 12, right: 12,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  saleBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: '#EF4444', borderRadius: 4,
    paddingHorizontal: 6, paddingVertical: 3,
  },
  saleBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  productInfo: { padding: 12 },
  productName: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 3 },
  productBrand: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 8 },
  productPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 14, fontWeight: '800', color: '#fff' },
  productOldPrice: { fontSize: 11, color: 'rgba(255,255,255,0.3)', textDecorationLine: 'line-through', fontWeight: '500' },
  productRating: { fontSize: 11, color: '#FBBF24', fontWeight: '700' },

  /* Bottom Bar */
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 72, backgroundColor: 'rgba(8, 6, 18, 0.96)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 8,
  },
  bottomTab: { alignItems: 'center', justifyContent: 'center', gap: 4, flex: 1 },
  bottomTabText: { fontSize: 10, fontWeight: '500', color: 'rgba(255,255,255,0.6)' },
  divider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.1)' },
});
