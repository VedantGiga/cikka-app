import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  StatusBar,
  Platform,
} from 'react-native';
import Svg, { Path, Polyline, Line, Circle } from 'react-native-svg';
import { MALL_PRODUCTS, MallProduct, getCIPointsForPrice } from './MallScreen';

const { width: SCREEN_W } = Dimensions.get('window');

export interface MallCategoryScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const CATEGORIES_LIST = ['All', 'Wishlist', 'Cosmetic', 'Fashion', 'Bags', 'Shoeswear', 'Electronics', 'Watch'];
const SORT_OPTIONS = [
  { id: 'popular', label: 'Popularity' },
  { id: 'low-high', label: 'Price: Low to High' },
  { id: 'high-low', label: 'Price: High to Low' },
  { id: 'rating', label: 'Highest Rated' },
];

export default function MallCategoryScreen({ onNavigate, onBack, data }: MallCategoryScreenProps) {
  const initialCat = data?.category || 'All';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedSort, setSelectedSort] = useState<string>('popular');
  const [wishlist, setWishlist] = useState<Set<string>>(new Set(['p1', 'p6']));

  const isWishlistMode =
    selectedCategory.toLowerCase() === 'wishlist' ||
    selectedCategory.toLowerCase() === 'saved' ||
    selectedCategory.toLowerCase() === 'favorites';

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredProducts = useMemo(() => {
    let list: MallProduct[] = [];
    if (isWishlistMode) {
      list = MALL_PRODUCTS.filter((p) => wishlist.has(p.id));
    } else if (selectedCategory.toLowerCase() === 'all') {
      list = [...MALL_PRODUCTS];
    } else {
      list = MALL_PRODUCTS.filter(
        (p) =>
          (p.category && p.category.toLowerCase() === selectedCategory.toLowerCase()) ||
          (p.brand && p.brand.toLowerCase().includes(selectedCategory.toLowerCase()))
      );
    }

    if (selectedSort === 'low-high') {
      list.sort((a, b) => a.price - b.price);
    } else if (selectedSort === 'high-low') {
      list.sort((a, b) => b.price - a.price);
    } else if (selectedSort === 'rating') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (selectedSort === 'popular') {
      list.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
    }
    return list;
  }, [selectedCategory, selectedSort, wishlist, isWishlistMode]);

  const handleProductPress = (p: MallProduct) => {
    onNavigate?.('mall-product', { id: p.id, product: JSON.stringify(p) });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <View style={styles.safeAreaTop} />

      {/* Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} activeOpacity={0.75} onPress={onBack}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Category &amp; Filter Boutique</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Category Filter Pills Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
        >
          {CATEGORIES_LIST.map((cat) => {
            const isActive = cat.toLowerCase() === selectedCategory.toLowerCase();
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {cat === 'Wishlist' ? '❤️ Saved Items' : cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sorting & Count Row */}
        <View style={styles.sortRow}>
          <Text style={styles.itemsCountText}>
            {isWishlistMode
              ? `Wishlist Favorites (${filteredProducts.length})`
              : `${filteredProducts.length} Items Found`}
          </Text>

          <View style={styles.sortOptionsWrap}>
            <Text style={styles.sortLabel}>Sort:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortChipsRow}>
              {SORT_OPTIONS.map((opt) => {
                const isSelected = selectedSort === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.sortChip, isSelected && styles.sortChipActive]}
                    onPress={() => setSelectedSort(opt.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.sortChipText, isSelected && styles.sortChipTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>

        {/* Product Grid or Empty State */}
        {filteredProducts.length > 0 ? (
          <View style={styles.productGrid}>
            {filteredProducts.map((p) => {
              const isFav = wishlist.has(p.id);
              const ciPts = getCIPointsForPrice(p.price, 1);
              return (
                <TouchableOpacity
                  key={p.id}
                  style={styles.cardContainer}
                  activeOpacity={0.88}
                  onPress={() => handleProductPress(p)}
                >
                  <View style={styles.cardInnerTop}>
                    <View style={styles.cardImageWrap}>
                      <Image source={{ uri: p.image }} style={styles.cardImage} resizeMode="cover" />
                      <TouchableOpacity
                        style={styles.cardHeartBtn}
                        activeOpacity={0.8}
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleWishlist(p.id);
                        }}
                      >
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill={isFav ? '#f43f5e' : 'none'} stroke={isFav ? '#f43f5e' : '#475569'} strokeWidth={2}>
                          <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </Svg>
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {p.title}
                    </Text>

                    <View style={styles.cardBrandRow}>
                      <Text style={styles.cardBrandText} numberOfLines={1}>
                        {p.brand || 'Official Partner'}
                      </Text>
                      <View style={styles.cardRatingWrap}>
                        <Text style={styles.cardStar}>★</Text>
                        <Text style={styles.cardRatingScore}>{p.rating || '4.8'}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.cardPriceRow}>
                    <Text style={styles.cardPriceText}>
                      ₹{p.price.toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.cardPointsText}>
                      +{ciPts} CI Pts
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyStateBox}>
            <View style={styles.emptyIconCircle}>
              <Svg width={28} height={28} fill="#f43f5e" viewBox="0 0 24 24">
                <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </Svg>
            </View>
            <Text style={styles.emptyTitle}>
              {isWishlistMode ? 'Your Wishlist is Empty' : 'No Items Found'}
            </Text>
            <Text style={styles.emptySub}>
              {isWishlistMode
                ? 'Tap the heart icon on any product in Cikka Mall to save your personal favorites here.'
                : 'No products match this filter currently.'}
            </Text>
            <TouchableOpacity
              style={styles.emptyCTA}
              activeOpacity={0.88}
              onPress={() => setSelectedCategory('All')}
            >
              <Text style={styles.emptyCTAText}>Explore Luxury Mall →</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  safeAreaTop: {
    height: Platform.OS === 'ios' ? 46 : StatusBar.currentHeight || 24,
    backgroundColor: '#ffffff',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  filterPillsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  filterPillActive: {
    backgroundColor: '#09090b',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  sortRow: {
    gap: 6,
  },
  itemsCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sortOptionsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  sortChipsRow: {
    gap: 6,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sortChipActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  sortChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  sortChipTextActive: {
    color: '#ffffff',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  cardContainer: {
    width: (SCREEN_W - 32 - 10) / 2,
    borderRadius: 16,
    backgroundColor: 'rgba(226, 232, 240, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.5)',
    padding: 10,
    justifyContent: 'space-between',
  },
  cardInnerTop: {
    width: '100%',
  },
  cardImageWrap: {
    width: '100%',
    height: 125,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 8,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 16,
  },
  cardBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  cardBrandText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#94a3b8',
    flex: 1,
  },
  cardRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  cardStar: {
    color: '#fbbf24',
    fontSize: 10,
  },
  cardRatingScore: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#475569',
  },
  cardPriceRow: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(203, 213, 225, 0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0f172a',
  },
  cardPointsText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#7c3aed',
    letterSpacing: -0.2,
  },
  emptyStateBox: {
    paddingVertical: 36,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 16,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ffe4e6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 18,
  },
  emptyCTA: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#09090b',
  },
  emptyCTAText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
});
