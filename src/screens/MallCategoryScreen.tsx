import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Dimensions, Image, StatusBar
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
    sale: false,
    image: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
    category: 'Clothing',
    isNew: true,
  },
  {
    name: 'Oversized Hoodie',
    brand: 'H&M Basics',
    price: '₹2,490',
    oldPrice: '₹3,999',
    rating: '4.8',
    sale: true,
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80',
    category: 'Clothing',
    isNew: true,
  },
  {
    name: 'Silk Blouse',
    brand: 'Premium Co.',
    price: '₹7,290',
    rating: '4.7',
    sale: false,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
    category: 'Clothing',
    isNew: false,
  },
  {
    name: 'Classic Denim Jacket',
    brand: "Levi's",
    price: '₹5,490',
    rating: '4.5',
    sale: false,
    image: 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
    category: 'Clothing',
    isNew: false,
  },
  {
    name: 'Linen Co-ord Set',
    brand: 'Fabindia',
    price: '₹4,199',
    rating: '4.6',
    sale: false,
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    category: 'Clothing',
    isNew: true,
  },
  {
    name: 'Sneakers Pro',
    brand: 'Nike India',
    price: '₹8,995',
    oldPrice: '₹11,999',
    rating: '4.8',
    sale: true,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    category: 'Shoes',
    isNew: true,
  },
  {
    name: 'Leather Crossbody Bag',
    brand: 'Gucci India',
    price: '₹14,990',
    rating: '4.9',
    sale: false,
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
    category: 'Accessories',
    isNew: true,
  },
  {
    name: 'Minimalist Belt & Wallet',
    brand: 'Tommy Hilfiger',
    price: '₹2,990',
    rating: '4.7',
    sale: false,
    image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&q=80',
    category: 'Accessories',
    isNew: false,
  },
];

export default function MallCategoryScreen({ onNavigate, onBack, data }: MallCategoryScreenProps) {
  const [activeTab, setActiveTab] = useState('All');
  const categoryTitle = data?.category || 'Fashion';

  const tabs = ['All', 'New In', 'Clothing', 'Shoes', 'Accessories'];

  const filteredProducts = CATEGORY_PRODUCTS.filter((prod) => {
    if (activeTab === 'All') return true;
    if (activeTab === 'New In') return prod.isNew;
    if (activeTab === 'Clothing') return prod.category === 'Clothing';
    if (activeTab === 'Shoes') return prod.category === 'Shoes';
    if (activeTab === 'Accessories') return prod.category === 'Accessories';
    return true;
  });

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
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
            <Text
              style={[styles.tabText, activeTab === tab && styles.tabTextActive]}
              numberOfLines={1}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Product Grid */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.productGrid}>
          {filteredProducts.map((prod, i) => (
            <TouchableOpacity
              key={i}
              style={styles.productCard}
              onPress={() => onNavigate?.('mall-product', { product: JSON.stringify(prod) })}
              activeOpacity={0.85}
            >
              <View style={styles.productHero}>
                <Image source={{ uri: prod.image }} style={styles.productHeroImg} resizeMode="cover" />
                <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                  <CikkaIcon name="Heart" color="#fff" size={13} />
                </TouchableOpacity>
                {prod.sale && (
                  <View style={styles.saleBadge}>
                    <Text style={styles.saleBadgeText}>SALE</Text>
                  </View>
                )}
              </View>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                <Text style={styles.productBrand}>{prod.brand}</Text>
                <View style={styles.productPriceRow}>
                  <Text style={styles.productPrice}>{prod.price}</Text>
                  <View style={styles.pointsBadge}>
                    <Text style={styles.pointsBadgeText}>
                      +{Math.round(parseInt((prod.price || '').replace(/[^0-9]/g, ''), 10) * 0.1 || 250)} Pts
                    </Text>
                  </View>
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
    paddingHorizontal: 20, paddingTop: 54, paddingBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },

  headerRight: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  tabsRow: { paddingHorizontal: 20, gap: 8, alignItems: 'center', paddingVertical: 4 },
  tabChip: {
    height: 38, paddingHorizontal: 18, borderRadius: 22,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
  },
  tabChipActive: { backgroundColor: '#ffffff', borderColor: '#ffffff' },
  tabText: {
    fontSize: 12, color: 'rgba(255,255,255,0.55)', fontWeight: '600',
    lineHeight: 18, includeFontPadding: false, textAlignVertical: 'center',
  },
  tabTextActive: { color: '#09070C', fontWeight: '800' },

  scrollContent: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 },

  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  productCard: {
    width: (width - 50) / 2,
    backgroundColor: '#15131A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden', marginBottom: 6,
  },
  productHero: {
    height: 190, width: '100%', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
  },
  productHeroImg: {
    width: '100%', height: '100%',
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
  productName: { fontSize: 13, fontWeight: '700', color: '#fff', lineHeight: 18, marginBottom: 2 },
  productBrand: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6 },
  productPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 14, fontWeight: '800', color: '#fff' },
  pointsBadge: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.3)',
    borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2,
  },
  pointsBadgeText: { color: '#A78BFA', fontSize: 10, fontWeight: '800' },

  /* Bottom Bar */
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 72, backgroundColor: '#080612',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 8,
  },
  bottomTab: { alignItems: 'center', justifyContent: 'center', gap: 4, flex: 1 },
  bottomTabText: { fontSize: 10, fontWeight: '500', color: 'rgba(255,255,255,0.6)' },
  divider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.1)' },
});
