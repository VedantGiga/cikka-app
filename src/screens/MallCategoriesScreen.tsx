import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react-native';
import { CATEGORY_ITEMS, optimizeImageUrl } from '@/data/mallCatalog';
import { useMallProducts } from '@/hooks/useMallProducts';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';

export interface MallCategoriesScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const COSMETICS_LOCAL_IMAGE = require('../../assets/images/cosmetics-category.png');

interface DisplayCategoryCard {
  id: string;
  label: string;
  discount: string;
  topBgColor: string;
  titleColor?: string;
  bottomImage: string;
  imageSource?: any;
  isSplit?: boolean;
  splitLeftImage?: string;
  splitRightImage?: string;
  productCount: number;
}

const EXTRA_CURATED_CATEGORIES: Omit<DisplayCategoryCard, 'productCount'>[] = [
  {
    id: 'Electronics',
    label: 'Electronics',
    discount: 'UP TO 40% REWARDS',
    topBgColor: '#EEF2FF',
    titleColor: '#3730A3',
    bottomImage: optimizeImageUrl(
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
      450
    ),
  },
  {
    id: 'Watches',
    label: 'Watches',
    discount: 'UP TO 35% REWARDS',
    topBgColor: '#FEF3C7',
    titleColor: '#92400E',
    bottomImage: optimizeImageUrl(
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
      450
    ),
  },
  {
    id: 'Perfume',
    label: 'Perfumes',
    discount: 'UP TO 45% REWARDS',
    topBgColor: '#FCE7F3',
    titleColor: '#9D174D',
    bottomImage: optimizeImageUrl(
      'https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&q=80',
      450
    ),
  },
  {
    id: 'Beauty',
    label: 'Beauty & Care',
    discount: 'UP TO 40% REWARDS',
    topBgColor: '#ECFDF5',
    titleColor: '#065F46',
    bottomImage: optimizeImageUrl(
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80',
      450
    ),
  },
];

const DYNAMIC_PASTEL_PALETTES = [
  { topBgColor: '#F3E8FF', titleColor: '#6B21A8' },
  { topBgColor: '#E0F2FE', titleColor: '#075985' },
  { topBgColor: '#FEF9C3', titleColor: '#854D0E' },
  { topBgColor: '#FFE4E6', titleColor: '#9F1239' },
  { topBgColor: '#DCFCE7', titleColor: '#166534' },
];

export default function MallCategoriesScreen({
  onNavigate,
  onBack,
}: MallCategoriesScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const { products: catalogProducts } = useMallProducts({ autoFetch: true });

  const [searchQuery, setSearchQuery] = useState('');

  const allCategories = useMemo<DisplayCategoryCard[]>(() => {
    const countByCat = new Map<string, number>();
    const imageByCat = new Map<string, string>();

    catalogProducts.forEach((p) => {
      const rawCat = (p.sellerBusinessCategory || p.category || '').trim();
      if (!rawCat || rawCat.toLowerCase() === 'credit_card') return;
      const key = rawCat.toLowerCase();
      countByCat.set(key, (countByCat.get(key) || 0) + 1);
      if (!imageByCat.has(key) && p.image) {
        imageByCat.set(key, p.image);
      }
    });

    const getMatchCount = (catId: string, label: string): number => {
      const idKey = catId.toLowerCase();
      const labelKey = label.toLowerCase();
      let total = countByCat.get(idKey) || 0;
      if (labelKey !== idKey) {
        total += countByCat.get(labelKey) || 0;
      }
      if (idKey === 'shoeswear') total += countByCat.get('shoes') || 0;
      if (idKey === 'cosmetic') total += countByCat.get('cosmetics') || 0;
      if (idKey === 'watches') total += countByCat.get('watch') || 0;
      if (idKey === 'perfume') total += countByCat.get('perfumes') || 0;
      return total;
    };

    const seenKeys = new Set<string>([
      'cosmetic',
      'cosmetics',
      'fashion',
      'bags',
      'shoeswear',
      'shoes',
      'electronics',
      'watches',
      'watch',
      'perfume',
      'perfumes',
      'beauty',
      'credit_card',
      'all',
    ]);

    const primaryCards: DisplayCategoryCard[] = CATEGORY_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      discount: item.discount,
      topBgColor: item.topBgColor,
      titleColor: item.titleColor,
      imageSource: item.id.toLowerCase() === 'cosmetic' ? COSMETICS_LOCAL_IMAGE : undefined,
      bottomImage: item.isSplit
        ? item.splitLeftImage ||
        optimizeImageUrl(
          'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80',
          400
        )
        : item.bottomImage,
      isSplit: false,
      productCount: getMatchCount(item.id, item.label),
    }));

    const extraCards: DisplayCategoryCard[] = EXTRA_CURATED_CATEGORIES.map((item) => ({
      ...item,
      productCount: getMatchCount(item.id, item.label),
    }));

    // Include any dynamic seller-added categories from live catalog
    const dynamicCards: DisplayCategoryCard[] = [];
    let paletteIdx = 0;
    catalogProducts.forEach((p) => {
      const rawCat = (p.sellerBusinessCategory || p.category || '').trim();
      if (!rawCat) return;
      const key = rawCat.toLowerCase();
      if (seenKeys.has(key)) return;
      seenKeys.add(key);

      const palette = DYNAMIC_PASTEL_PALETTES[paletteIdx % DYNAMIC_PASTEL_PALETTES.length];
      paletteIdx += 1;
      const displayLabel = rawCat.charAt(0).toUpperCase() + rawCat.slice(1);
      dynamicCards.push({
        id: rawCat,
        label: displayLabel,
        discount: 'EXCLUSIVE REWARDS',
        topBgColor: palette.topBgColor,
        titleColor: palette.titleColor,
        bottomImage:
          imageByCat.get(key) ||
          optimizeImageUrl(
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&q=80',
            400
          ),
        productCount: countByCat.get(key) || 1,
      });
    });

    return [...primaryCards, ...extraCards, ...dynamicCards];
  }, [catalogProducts]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allCategories;
    return allCategories.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.discount.toLowerCase().includes(q)
    );
  }, [allCategories, searchQuery]);

  const handleOpenCategory = (categoryId: string) => {
    onNavigate?.('mall-category', { category: categoryId, from: 'mall' });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <LinearGradient
        colors={['#D8CCFA', '#EAE5F5', '#F8F7FC', '#FFFFFF']}
        locations={[0, 0.18, 0.36, 0.55]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 14 : 12) + 8 },
        ]}
      >
        <TouchableOpacity accessibilityLabel="Go back"
          style={styles.backBtn}
          onPress={onBack}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ChevronLeft size={20} color="#09090B" />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>All Categories</Text>
          <Text style={styles.headerSub}>
            {allCategories.length} curated collections on Cikka Mall
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Search size={16} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search categories (e.g. Fashion, Watches)..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity accessibilityLabel="Clear search"
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={16} color="#64748B" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 2-Column Categories Grid */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filteredCategories.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No categories found</Text>
            <Text style={styles.emptySub}>
              Try another keyword or browse all Cikka Mall products.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredCategories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.card}
                activeOpacity={0.82}
                onPress={() => handleOpenCategory(cat.id)}
              >
                <View style={styles.circleImageWrap}>
                  <Image
                    source={cat.imageSource || { uri: cat.bottomImage }}
                    style={styles.circleImage}
                    contentFit={cat.imageSource ? 'contain' : 'cover'}
                    transition={0}
                    cachePolicy="memory-disk"
                  />
                </View>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Browse All Products CTA */}
        <TouchableOpacity
          style={styles.browseAllBtn}
          activeOpacity={0.85}
          onPress={() => handleOpenCategory('All')}
        >
          <Text style={styles.browseAllText}>Browse All Products</Text>
          <ChevronRight size={18} color="#7C3AED" />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(9, 9, 11, 0.08)',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.4,
  },
  headerSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#4C1D95',
    marginTop: 1,
  },
  searchWrap: {
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(9, 9, 11, 0.08)',
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#09090B',
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    rowGap: 22,
    columnGap: '3.5%',
    paddingTop: 6,
  },
  card: {
    width: '31%',
    alignItems: 'center',
  },
  circleImageWrap: {
    width: 88,
    height: 88,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleImage: {
    width: '100%',
    height: '100%',
  },
  cardTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  browseAllBtn: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F5F3FF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDD6FE',
    paddingVertical: 14,
  },
  browseAllText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
});
