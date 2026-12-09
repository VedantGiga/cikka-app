import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '../api/client';
import { CikkaIcon } from '../components/CikkaComponents';
import { BrandItem } from '../components/HubbleCouponsSection';
import { setGlobalLastActiveTab } from '../utils/activeTabState';
import { getCachedHubbleBrands, setCachedHubbleBrands } from '../utils/hubbleCatalogCache';
import { smartSearchCoupons } from '../utils/smartCouponSearch';

const CARD_FRAME_COLORS: [string, string, string] = [
  'rgba(182, 222, 255, 0.96)',
  'rgba(128, 196, 252, 0.96)',
  'rgba(92, 178, 250, 0.98)',
];
const CARD_FRAME_LOCATIONS: [number, number, number] = [0, 0.55, 1];

const CATEGORY_PILLS = [
  'New Brands',
  'Grocery',
  'One Stop',
  'Travel',
  'Dining',
  'Fashion',
  'Gaming',
  'Hot Deals',
] as const;

const mapApiBrand = (b: any): BrandItem => ({
  id: String(b.id || b.productId || b.brandId || Math.random()),
  title: b.title || b.name || b.brandName || 'Partner Voucher',
  brandDescription: b.brandDescription || b.description || '',
  category: b.category || b.categories?.[0] || 'OTHERS',
  subCategory: b.subCategory || '',
  categories: Array.isArray(b.categories) ? b.categories : [],
  tags: Array.isArray(b.tags) ? b.tags : [],
  cardType: b.cardType,
  redemptionType: b.redemptionType,
  voucherExpiryInMonths: b.voucherExpiryInMonths,
  logoUrl: b.logoUrl || b.iconImageUrl || b.thumbnailUrl || b.image,
  iconImageUrl: b.iconImageUrl || b.logoUrl || b.thumbnailUrl || b.image,
  thumbnailUrl: b.thumbnailUrl || b.logoUrl || b.iconImageUrl || b.image,
  defaultDenomination: b.defaultDenomination || 100,
  discountPercentage: b.discountPercentage || 0,
  termsAndConditions: Array.isArray(b.termsAndConditions) ? b.termsAndConditions : [],
  howToUseInstructions: b.howToUseInstructions,
  usageInstructions: b.usageInstructions,
  tncDetailed: b.tncDetailed,
});

const filterBrandsByCategory = (pool: BrandItem[], categoryName: string): BrandItem[] => {
  const cat = categoryName.toUpperCase().trim();
  if (!cat || cat === 'NEW BRANDS' || cat === 'ALL CATEGORIES') return pool;

  if (cat === 'HOT DEALS') {
    return pool.filter((b) => {
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (b.discountPercentage || 0) >= 3 || tags.some((t) => ['HOT', 'TRENDING', 'POPULAR', 'DEAL'].includes(t));
    });
  }
  if (cat === 'GROCERY') {
    return pool.filter((b) => {
      const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (
        cats.some((c) => ['GROCERY', 'SUPERMARKET', 'INSTAMART'].includes(c)) ||
        tags.some((t) => ['GROCERY', 'SUPERMARKET', 'INSTAMART', 'DAILY'].includes(t))
      );
    });
  }
  if (cat === 'ONE STOP') {
    return pool.filter((b) => {
      const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (
        cats.some((c) => ['ONE_STOP_SHOPS', 'SHOPPING', 'RETAIL', 'ELECTRONICS', 'FURNISHING'].includes(c)) ||
        tags.some((t) => ['SHOPPING', 'ELECTRONICS', 'FURNISHING', 'MEGASTORE'].includes(t))
      );
    });
  }
  if (cat === 'TRAVEL') {
    return pool.filter((b) => {
      const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (
        cats.some((c) => ['TRAVEL', 'TRAVEL_AND_TRANSPORT', 'TRANSPORT', 'HOTELS'].includes(c)) ||
        tags.some((t) => ['TRAVEL', 'FLIGHTS', 'HOTELS', 'COMMUTE'].includes(t))
      );
    });
  }
  if (cat === 'DINING' || cat === 'BEVERAGES' || cat === 'FOOD') {
    return pool.filter((b) => {
      const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (
        cats.some((c) => ['FOOD', 'BEVERAGES', 'DINING', 'RESTAURANTS', 'FOOD_AND_DINING'].includes(c)) ||
        tags.some((t) => ['FOOD', 'BEVERAGES', 'DINING', 'COFFEE'].includes(t))
      );
    });
  }
  if (cat === 'FASHION') {
    return pool.filter((b) => {
      const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (
        cats.some((c) => ['FASHION', 'FOOTWEAR', 'BEAUTY', 'JEWELLERY'].includes(c)) ||
        tags.some((t) => ['FASHION', 'CLOTHING', 'BEAUTY'].includes(t))
      );
    });
  }
  if (cat === 'GAMING') {
    return pool.filter((b) => {
      const cats = [b.category, ...(b.categories || [])].map((c) => String(c).toUpperCase());
      const tags = (b.tags || []).map((t) => String(t).toUpperCase());
      return (
        cats.some((c) => ['GAMING', 'ENTERTAINMENT'].includes(c)) ||
        tags.some((t) => ['GAMING', 'GAMES', 'PLAYSTATION', 'STEAM'].includes(t))
      );
    });
  }
  return pool;
};

const CouponGridCard = React.memo(
  ({
    brand,
    cardWidth,
    imageHeight,
    onPress,
  }: {
    brand: BrandItem;
    cardWidth: number;
    imageHeight: number;
    onPress: (brand: BrandItem) => void;
  }) => {
    const imageUri = brand.thumbnailUrl || brand.logoUrl || brand.iconImageUrl;
    const initials = (brand.title || 'CI')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 2)
      .toUpperCase();

    return (
      <TouchableOpacity
        style={[styles.couponCardOuter, { width: cardWidth }]}
        activeOpacity={0.9}
        onPress={() => onPress(brand)}
      >
        <LinearGradient
          colors={CARD_FRAME_COLORS}
          locations={CARD_FRAME_LOCATIONS}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.couponCardFrame}
        >
          <View style={[styles.couponImageBox, { height: imageHeight }]}>
            {imageUri ? (
              <>
                <ExpoImage
                  source={{ uri: imageUri }}
                  style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.3 }] }]}
                  contentFit="cover"
                  blurRadius={45}
                  cachePolicy="memory-disk"
                />
                <ExpoImage
                  source={{ uri: imageUri }}
                  style={StyleSheet.absoluteFillObject}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </>
            ) : (
              <View style={styles.couponFallbackBox}>
                <Text style={styles.couponFallbackText}>{initials}</Text>
              </View>
            )}
          </View>
          <View style={styles.couponFooter}>
            <Text style={styles.couponTitle} numberOfLines={1}>
              {brand.title}
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }
);

export default function AllCouponCategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const [catalogBrands, setCatalogBrands] = useState<BrandItem[]>(() => getCachedHubbleBrands());
  const [loading, setLoading] = useState<boolean>(() => getCachedHubbleBrands().length === 0);
  const [selectedCategory, setSelectedCategory] = useState<string>('New Brands');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const listRef = useRef<FlatList<BrandItem> | null>(null);

  useEffect(() => {
    let mounted = true;
    apiRequest('/hubble/brands?limit=1000')
      .then((res) => {
        if (mounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map(mapApiBrand);
          setCatalogBrands(mapped);
          setCachedHubbleBrands(mapped);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSelectBrand = useCallback(
    (brand: BrandItem) => {
      setGlobalLastActiveTab('rewards', { tab: 'coupons', brandId: brand.id });
      router.back();
    },
    [router]
  );

  const handleCategoryPress = useCallback((cat: string) => {
    setSelectedCategory(cat);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const trimmedSearch = searchQuery.trim();
  const isSearching = trimmedSearch.length > 0;

  const { filteredBrands, isRelatedFallback } = useMemo(() => {
    const base =
      selectedCategory === 'New Brands'
        ? catalogBrands
        : filterBrandsByCategory(catalogBrands, selectedCategory);
    if (!isSearching) {
      return { filteredBrands: base, isRelatedFallback: false };
    }
    const res = smartSearchCoupons(base, trimmedSearch);
    // If narrowed by a category pill with no direct/related match, search across full catalog
    if (selectedCategory !== 'New Brands' && res.isRelatedFallback) {
      const globalRes = smartSearchCoupons(catalogBrands, trimmedSearch);
      return {
        filteredBrands: globalRes.results,
        isRelatedFallback: globalRes.isRelatedFallback,
      };
    }
    return {
      filteredBrands: res.results,
      isRelatedFallback: res.isRelatedFallback,
    };
  }, [catalogBrands, selectedCategory, isSearching, trimmedSearch]);

  const cardWidth = Math.max(130, Math.floor((screenWidth - 32 - 12) / 2));
  const cardImageHeight = Math.max(120, Math.round(cardWidth * 0.88));

  const renderCouponItem = useCallback(
    ({ item }: { item: BrandItem }) => (
      <CouponGridCard
        brand={item}
        cardWidth={cardWidth}
        imageHeight={cardImageHeight}
        onPress={handleSelectBrand}
      />
    ),
    [cardWidth, cardImageHeight, handleSelectBrand]
  );

  const keyExtractor = useCallback((item: BrandItem) => item.id, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <LinearGradient
        colors={['#33A1EE', '#6FBDF5', '#B2D9FA', '#62B2ED', '#39A0ED']}
        locations={[0, 0.16, 0.36, 0.76, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Top Search Bar + Category Pills (No Header Chrome, No Bottom Nav Bar) */}
      <View
        style={[
          styles.topControlsWrap,
          { paddingTop: Math.max(insets.top + 8, Platform.OS === 'web' ? 16 : 42) },
        ]}
      >
        <View style={styles.searchRow}>
          <TouchableOpacity
            style={styles.backIconBtn}
            activeOpacity={0.8}
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <CikkaIcon name="ChevronLeft" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.searchPill}>
            <View style={styles.searchIconCircle}>
              <CikkaIcon name="Search" size={15} color="#2B8AE8" />
            </View>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search coupons or categories"
              placeholderTextColor="#64748B"
              cursorColor="#2B8AE8"
              selectionColor="rgba(43, 138, 232, 0.25)"
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.75}
              >
                <CikkaIcon name="X" size={16} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryPillsContent}
        >
          {CATEGORY_PILLS.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryPill, isActive && styles.categoryPillActive]}
                activeOpacity={0.82}
                onPress={() => handleCategoryPress(cat)}
              >
                <Text style={[styles.categoryPillText, isActive && styles.categoryPillTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Continuous 2-Column Coupons Grid (No Outer Group Boxes) */}
      <FlatList
        ref={listRef}
        data={filteredBrands}
        keyExtractor={keyExtractor}
        renderItem={renderCouponItem}
        numColumns={2}
        columnWrapperStyle={styles.twoColRow}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        ListHeaderComponent={
          isSearching && isRelatedFallback && filteredBrands.length > 0 ? (
            <View style={styles.relatedBanner}>
              <CikkaIcon name="Sparkles" size={14} color="#FFFFFF" />
              <Text style={styles.relatedBannerText} numberOfLines={1}>
                No direct coupon for "{trimmedSearch}" · Showing relatable brands
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Loading coupons…</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <CikkaIcon name="Search" size={32} color="#FFFFFF" />
              <Text style={styles.emptyText}>
                No coupons found{isSearching ? ` for "${searchQuery.trim()}"` : ''}
              </Text>
              <TouchableOpacity
                style={styles.clearBtn}
                activeOpacity={0.85}
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory('New Brands');
                }}
              >
                <Text style={styles.clearBtnText}>Reset Filters</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#33A1EE',
  },
  topControlsWrap: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.44)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPill: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 14,
    gap: 10,
  },
  searchIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    paddingVertical: 0,
  },
  categoryPillsContent: {
    gap: 8,
    paddingRight: 16,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.42)',
  },
  categoryPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  categoryPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  categoryPillTextActive: {
    color: '#0A4BFF',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    gap: 12,
  },
  twoColRow: {
    justifyContent: 'space-between',
  },
  couponCardOuter: {
    borderRadius: 20,
  },
  couponCardFrame: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.58)',
    paddingTop: 6,
    paddingHorizontal: 6,
    overflow: 'hidden',
  },
  couponImageBox: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#8E9BAA',
    position: 'relative',
  },
  couponFallbackBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  couponFallbackText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  couponFooter: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  couponTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  relatedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.42)',
    marginBottom: 4,
  },
  relatedBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  clearBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0A4BFF',
  },
});
