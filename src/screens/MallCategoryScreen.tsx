import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import { HoldableCard } from '@/components/mall/HoldableCard';
import MallShareModal from '@/components/mall/MallShareModal';
import { ProductHoldPreviewModal, type OriginLayout } from '@/components/mall/ProductHoldPreviewModal';
import { useWishlist } from '@/context/WishlistContext';
import {
  MALL_PRODUCTS,
  MallProduct,
  getCIPointsForPrice,
  getProductDiscount,
  isSpecialSellerBrand,
  isSpecialSellerProduct
} from '@/data/mallCatalog';
import { useMallProducts } from '@/hooks/useMallProducts';
import { isDbProductId } from '@/services/mallPricing';
import { getInMemoryCatalog } from '@/services/mallService';
import '@/utils/applyGlobalFont';
import { buildProductShareMessage } from '@/utils/shareLinks';
import { Image } from 'expo-image';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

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

interface MallCategoryProductCardProps {
  item: MallProduct;
  isFav: boolean;
  index: number;
  isSpecialZone?: boolean;
  onPress: (p: MallProduct) => void;
  onHold: (p: MallProduct, origin: OriginLayout | null) => void;
  onShare: (p: MallProduct) => void;
  onToggleWishlist: (id: string) => void;
}

const MallCategoryProductCard = React.memo(({
  item,
  isFav,
  index,
  isSpecialZone = false,
  onPress,
  onHold,
  onShare,
  onToggleWishlist,
}: MallCategoryProductCardProps) => {
  const isSpecial = isSpecialZone || isSpecialSellerProduct(item);
  const ciPts = getCIPointsForPrice(item.price, 1, isSpecial);
  const discount = getProductDiscount(item.id, item.title);
  const isLeft = index % 2 === 0;

  return (
    <View
      collapsable={false}
      style={{
        flex: 1,
        maxWidth: '50%',
        paddingLeft: isLeft ? 0 : 7,
        paddingRight: isLeft ? 7 : 0,
        marginBottom: 14,
        position: 'relative',
      }}
    >
      <HoldableCard
        style={[
          styles.cardContainer,
          isSpecial ? styles.specialCardContainer : styles.normalCardContainer,
        ]}
        onPress={() => onPress(item)}
        onHold={(origin) => onHold(item, origin)}
      >
        {/* Card Image Container */}
        <View style={styles.cardImageWrap}>
          <Image
            source={{ uri: item.image }}
            style={styles.cardImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={150}
          />
          {/* In Special Colourful Zone: Prominent discount tag (20% OFF, 25% OFF, 30% OFF, 40% OFF) */}
          {isSpecial && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>{discount}% OFF</Text>
            </View>
          )}
        </View>

        {/* Card Info Container with Tinted Background */}
        <View style={[styles.cardInfoWrap, !isSpecial && styles.normalCardInfoWrap]}>
          {/* Brand & Star Rating Row */}
          <View style={styles.cardBrandRow}>
            <Text style={styles.cardBrandText} numberOfLines={1}>
              {item.brand?.toUpperCase() || 'OFFICIAL'}
            </Text>
            <View style={styles.cardRatingWrap}>
              <Text style={styles.cardStar}>★</Text>
              <Text style={styles.cardRatingScore}>{item.rating ? item.rating.toFixed(1) : '4.9'}</Text>
            </View>
          </View>

          {/* Product Title */}
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>

          {/* Price & CI Points Badge Row */}
          <View style={styles.cardPriceRow}>
            <Text style={styles.cardPriceText}>
              ₹{item.price.toLocaleString('en-IN')}
            </Text>
            <View style={styles.cardPointsBadge}>
              <Text style={styles.cardPointsBadgeText}>
                +{ciPts}
              </Text>
            </View>
          </View>
        </View>
      </HoldableCard>

      {/* Wishlist Button floating top-right (Exact MallScreen Style) */}
      <AnimatedHeartButton
        isFav={isFav}
        onPress={() => onToggleWishlist(String(item.id))}
        size={17}
        buttonSize={36}
        style={styles.cardHeartBtn}
      />
    </View>
  );
});

export default function MallCategoryScreen({ onNavigate, onBack, data }: MallCategoryScreenProps) {
  const sanitizeParam = (val: any): string | undefined => {
    if (val === undefined || val === null) return undefined;
    if (Array.isArray(val)) return sanitizeParam(val[0]);
    const str = String(val).trim();
    if (str === '' || str === 'undefined' || str === 'null') return undefined;
    return str;
  };

  const rawCat = sanitizeParam(data?.category);
  const initialCat = rawCat || 'All';
  const initialBrand = sanitizeParam(data?.brand);
  const initialBgColor = sanitizeParam(data?.bgColor);
  const showcaseBrands = useMemo(() => {
    return (data?.showcaseBrands as string[] | undefined) || [];
  }, [data?.showcaseBrands]);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedSort, setSelectedSort] = useState<string>('popular');
  const [currentBrand, setCurrentBrand] = useState<string | undefined>(initialBrand);
  const { wishlist, wishlistCount, isFavorite, toggleWishlist } = useWishlist();
  const { products: catalogProducts, loading, error, refreshing, refresh } = useMallProducts();

  // Hold / Long Press Preview Modal State (Powered by Reanimated on UI thread)
  const [previewProduct, setPreviewProduct] = useState<MallProduct | null>(null);
  const [originLayout, setOriginLayout] = useState<OriginLayout | null>(null);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [shareProduct, setShareProduct] = useState<MallProduct | null>(null);

  const isWishlistMode = useMemo(() => {
    const s = String(selectedCategory || '').toLowerCase();
    return s === 'wishlist' || s === 'saved' || s === 'favorites';
  }, [selectedCategory]);

  const isAeraaSpecial = Boolean(
    (brandName && isSpecialSellerBrand(brandName)) ||
    (selectedCategory && isSpecialSellerBrand(selectedCategory))
  );

  const isSpecialCategory = useMemo(() => {
    if (isAeraaSpecial) return true;
    if (data?.isSpecial === true || data?.isSpecial === 'true') return true;
    if (data?.isSpecial === false || data?.isSpecial === 'false') return false;
    return Boolean(initialBgColor && initialBgColor !== '#ffffff') || Boolean(initialBrand || (showcaseBrands && showcaseBrands.length > 0));
  }, [isAeraaSpecial, data?.isSpecial, initialBgColor, initialBrand, showcaseBrands]);

  // Special sellers have their assigned special colour (#DBEAFE for AERAA); normal sellers have pure white #ffffff
  const pageBgColor = useMemo(() => {
    if (initialBgColor && initialBgColor !== '#ffffff') return initialBgColor;
    if (isAeraaSpecial) return '#DBEAFE'; // AERAA Special Seller assigned luxury sky tint!
    return '#ffffff'; // Normal sellers: pure white
  }, [initialBgColor, isAeraaSpecial]);

  const categoryLabelShort = useMemo(() => {
    const catLower = (selectedCategory || 'all').toLowerCase();
    if (catLower === 'cosmetic' || catLower === 'beauty') return 'Beauty';
    if (catLower === 'shoeswear' || catLower === 'shoes') return 'Shoes';
    if (catLower === 'fashion') return 'Fashion';
    if (catLower === 'bags') return 'Bags';
    if (catLower === 'perfumes' || catLower === 'perfume') return 'Perfumes';
    return selectedCategory;
  }, [selectedCategory]);

  // Heading format:
  // SPECIAL CATEGORY (from curated strips/partnerships): "BRAND x CIKKA" or "CATEGORY x CIKKA"
  // NORMAL CATEGORY (from the 4 top pills): Clean professional category name only ("Cosmetics", "Fashion", "Bags", "Shoes")
  const headerTitle = useMemo(() => {
    if (isWishlistMode) return 'Favorites';

    // 1. Special Brand Partnership or Strip Curated Group
    if (isSpecialCategory) {
      if (currentBrand) {
        const b = currentBrand.toLowerCase() === 'zara' ? 'AERAA' : currentBrand.toUpperCase();
        return `${b} x CIKKA`;
      }
      const catKey = String(selectedCategory || '').toLowerCase();
      if (catKey && catKey !== 'all') {
        let catLabel = String(selectedCategory).toUpperCase();
        if (catKey === 'cosmetic' || catKey === 'beauty') catLabel = 'BEAUTY';
        else if (catKey === 'shoeswear' || catKey === 'shoes') catLabel = 'SHOES';
        else if (catKey === 'perfumes' || catKey === 'perfume') catLabel = 'PERFUMES';
        return `${catLabel} x CIKKA`;
      }
      return 'CIKKA MALL';
    }

    // 2. Normal Category: clean professional name only (e.g. "Cosmetics", "Fashion", "Bags", "Shoes")
    const catLower = String(selectedCategory || 'all').toLowerCase();
    switch (catLower) {
      case 'cosmetic':
      case 'cosmetics':
      case 'beauty':
        return 'Cosmetics';
      case 'fashion':
        return 'Fashion';
      case 'bags':
      case 'bag':
        return 'Bags';
      case 'shoeswear':
      case 'shoes':
      case 'shoe':
        return 'Shoes';
      case 'electronics':
        return 'Electronics';
      case 'watch':
      case 'watches':
        return 'Watches';
      case 'perfumes':
      case 'perfume':
        return 'Perfumes';
      case 'all':
        return 'All Products';
      default:
        return selectedCategory ? selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1).toLowerCase() : 'All Products';
    }
  }, [isWishlistMode, isSpecialCategory, currentBrand, selectedCategory]);

  const matchesBrand = useCallback((productBrand?: string, productTitle?: string, targetBrand?: string): boolean => {
    if (!targetBrand || targetBrand.trim().length === 0) return true;
    const pB = (productBrand || '').toLowerCase().trim();
    const pT = (productTitle || '').toLowerCase().trim();
    const tB = targetBrand.toLowerCase().trim();

    if (tB === 'mac') {
      return pB === 'mac' || pB === 'm · a · c' || pB === 'm.a.c' || pB.includes('mac') || pT.includes('mac');
    }
    if (tB === 'jordan') {
      return pB.includes('jordan') || pT.includes('jordan');
    }
    if (tB === 'nike') {
      return pB.includes('nike') || pT.includes('nike');
    }
    if (tB === 'h&m') {
      return pB.includes('h&m') || pB.includes('h & m') || pT.includes('h&m') || pT.includes('h & m');
    }
    if (tB === "levi's" || tB === 'levis' || tB === 'levi') {
      return pB.includes('levi') || pT.includes('levi');
    }
    if (tB === 'louis vuitton' || tB === 'lv') {
      return pB.includes('louis vuitton') || pB === 'lv' || pT.includes('louis vuitton') || pT.includes('neverfull') || pT.includes('speedy') || pT.includes('pochette');
    }
    if (tB === 'aeraa' || tB === 'zara') {
      return pB.includes('aeraa') || pB.includes('zara') || pT.includes('aeraa');
    }
    return pB.includes(tB) || pT.includes(tB);
  }, []);

  const matchesCategoryFilter = useCallback((product: MallProduct, cat: string): boolean => {
    if (!product) return false;
    const pCat = (product.category || '').toLowerCase();
    const pBrand = (product.brand || '').toLowerCase();

    const catLower = String(cat || 'all').trim().toLowerCase();
    if (catLower === 'all') return true;
    if (catLower === 'fashion') {
      return pCat.includes('fashion') || pCat.includes('apparel') || pCat.includes('cloth') || pBrand.includes(catLower);
    }
    if (catLower === 'cosmetic' || catLower === 'beauty') {
      return (
        pCat.includes('cosmetic') ||
        pCat.includes('beauty') ||
        pCat.includes('skin') ||
        pBrand.includes(catLower)
      );
    }
    if (catLower === 'perfumes' || catLower === 'perfume') {
      return (
        pCat.includes('perfume') ||
        pCat.includes('fragrance') ||
        pCat.includes('cosmetic')
      );
    }
    if (catLower === 'shoeswear' || catLower === 'shoes') {
      return pCat.includes('shoe') || pCat.includes('footwear') || pBrand.includes(catLower);
    }
    if (catLower === 'bags') {
      return pCat.includes('bag') || pBrand.includes(catLower);
    }
    return pCat.includes(catLower) || pBrand.includes(catLower);
  }, []);

  const filteredProducts = useMemo(() => {
    const rawCatalog = catalogProducts && catalogProducts.length > 0
      ? catalogProducts
      : (getInMemoryCatalog().length > 0 ? getInMemoryCatalog() : MALL_PRODUCTS);
    const baseList = (rawCatalog || []).filter((p) => isDbProductId(p?.id));
    let list: MallProduct[] = [];
    if (isWishlistMode) {
      list = baseList.filter((p) => wishlist.has(p.id));
    } else if (isSpecialCategory) {
      if (currentBrand) {
        list = baseList.filter((p) => matchesBrand(p.brand, p.title, currentBrand));
      } else if (showcaseBrands.length > 0) {
        list = baseList.filter((p) => {
          const matchCat = matchesCategoryFilter(p, selectedCategory);
          const matchAnyBrand = showcaseBrands.some((sb) => matchesBrand(p.brand, p.title, sb));
          return matchCat && matchAnyBrand;
        });
      } else {
        list = baseList.filter((p) => matchesCategoryFilter(p, selectedCategory));
      }
    } else {
      list = baseList.filter((p) => matchesCategoryFilter(p, selectedCategory));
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
  }, [
    selectedCategory,
    currentBrand,
    showcaseBrands,
    isSpecialCategory,
    selectedSort,
    wishlist,
    isWishlistMode,
    catalogProducts,
    matchesBrand,
    matchesCategoryFilter,
  ]);

  const handleProductPress = useCallback((p: MallProduct) => {
    onNavigate?.('mall-product', {
      id: p.id,
      product: JSON.stringify(p),
      from: 'category',
      fromCategory: selectedCategory,
      bgColor: pageBgColor,
    });
  }, [onNavigate, selectedCategory, pageBgColor]);

  const handleProductHold = useCallback((product: MallProduct, layout: OriginLayout | null) => {
    setOriginLayout(layout);
    setPreviewProduct(product);
    setIsPreviewVisible(true);
  }, []);

  const handleClosePreview = useCallback(() => {
    setIsPreviewVisible(false);
  }, []);

  const triggerNativeShare = async (prod: MallProduct) => {
    try {
      const isProdSpecial = isSpecialCategory || isSpecialSellerProduct(prod);
      const ciPts = getCIPointsForPrice(prod.price, 1, isProdSpecial);
      const { url } = buildProductShareMessage({
        id: prod.id,
        title: prod.title,
        brand: prod.brand,
        price: prod.price,
      });
      await Share.share({
        title: `${prod.title} • Cikka Mall`,
        message: `Check out ${prod.title} on Cikka Mall\nPrice: ₹${prod.price.toLocaleString('en-IN')} (+${ciPts} CI Points)\n${url}`,
      });
    } catch (_) { }
  };

  const renderItem = useCallback(
    ({ item, index }: { item: MallProduct; index: number }) => (
      <MallCategoryProductCard
        item={item}
        isFav={isFavorite(item.id)}
        index={index}
        isSpecialZone={isSpecialCategory}
        onPress={handleProductPress}
        onHold={handleProductHold}
        onShare={setShareProduct}
        onToggleWishlist={toggleWishlist}
      />
    ),
    [isFavorite, handleProductPress, handleProductHold, toggleWishlist, isSpecialCategory]
  );

  const keyExtractor = useCallback((item: MallProduct) => `mall_cat_${item.id}`, []);

  const renderHeader = useCallback(() => {
    return (
      <View style={{ paddingTop: 6, paddingBottom: 10 }}>
        {!isWishlistMode ? (
          <View style={styles.sortHeaderWrap}>
            {/* Special Seller Category Brand Filter Chips */}
            {isSpecialCategory && showcaseBrands.length > 0 && (
              <View style={styles.brandChipsWrap}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.brandChipsRow}>
                  <TouchableOpacity
                    style={[styles.brandChip, !currentBrand && styles.brandChipActive]}
                    activeOpacity={0.8}
                    onPress={() => setCurrentBrand(undefined)}
                  >
                    <Text style={[styles.brandChipText, !currentBrand && styles.brandChipTextActive]}>
                      All {categoryLabelShort}
                    </Text>
                  </TouchableOpacity>
                  {showcaseBrands.map((bName) => {
                    const isSelected = currentBrand?.toLowerCase() === bName.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={bName}
                        style={[styles.brandChip, isSelected && styles.brandChipActive]}
                        activeOpacity={0.8}
                        onPress={() => setCurrentBrand(bName)}
                      >
                        <Text style={[styles.brandChipText, isSelected && styles.brandChipTextActive]}>
                          {bName}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <Text style={styles.itemsCountText}>
              {filteredProducts.length} {filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'} AVAILABLE
            </Text>

            <View style={styles.sortRow}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortChipsRow}>
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = selectedSort === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.sortChip, isSelected && styles.sortChipActive]}
                      activeOpacity={0.8}
                      onPress={() => setSelectedSort(opt.id)}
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
        ) : filteredProducts.length > 0 ? (
          <View style={{ marginBottom: 14 }}>
            <Text style={styles.itemsCountText}>
              {filteredProducts.length} {filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'} SAVED
            </Text>
          </View>
        ) : null}
      </View>
    );
  }, [isWishlistMode, isSpecialCategory, showcaseBrands, currentBrand, categoryLabelShort, filteredProducts.length, selectedSort]);

  const renderEmpty = useCallback(() => {
    if (loading && !refreshing) {
      return (
        <View style={styles.emptyStateBox}>
          <ActivityIndicator size="large" color="#7C3AED" style={{ marginBottom: 14 }} />
          <Text style={styles.emptyTitle}>Loading Cikka Mall…</Text>
          <Text style={styles.emptySub}>Fetching verified luxury products from our catalog.</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyStateBox}>
        <View style={styles.emptyIconCircle}>
          <Svg width={28} height={28} fill="#7C3AED" viewBox="0 0 24 24">
            <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </Svg>
        </View>
        <Text style={styles.emptyTitle}>
          {isWishlistMode
            ? 'No Favorites Yet'
            : error
              ? 'Unable to Load Products'
              : 'No Items Found'}
        </Text>
        <Text style={styles.emptySub}>
          {isWishlistMode
            ? 'Tap the heart icon on any product in Cikka Mall to save your personal favorites here.'
            : error
              ? error.message || 'Please check your connection and try again.'
              : 'No products match this filter currently.'}
        </Text>
        <TouchableOpacity
          style={styles.emptyCTA}
          activeOpacity={0.88}
          onPress={() => {
            if (error) {
              refresh();
            } else {
              setSelectedCategory('All');
            }
          }}
        >
          <Text style={styles.emptyCTAText}>
            {error ? 'Retry Loading →' : 'Explore Luxury Mall →'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }, [isWishlistMode, loading, refreshing, error, refresh]);

  return (
    <View style={[styles.container, { backgroundColor: pageBgColor }]}>
      <StatusBar barStyle="dark-content" backgroundColor={pageBgColor} />
      <View style={[styles.safeAreaTop, { backgroundColor: pageBgColor }]} />

      {/* Header Bar */}
      <View style={[styles.headerBar, { backgroundColor: pageBgColor, borderBottomColor: 'rgba(0,0,0,0.06)' }]}>
        <TouchableOpacity style={styles.backBtn} activeOpacity={0.75} onPress={onBack}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{headerTitle}</Text>
        {!isWishlistMode ? (
          <TouchableOpacity
            style={styles.headerWishlistBtn}
            activeOpacity={0.8}
            onPress={() => setSelectedCategory('Wishlist')}
          >
            <Svg
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#09090b"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </Svg>
            {wishlistCount > 0 && (
              <View style={styles.headerWishlistBadge}>
                <Text style={styles.headerWishlistBadgeText}>{wishlistCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.headerRightSpacer} />
        )}
      </View>

      <FlatList
        data={filteredProducts}
        renderItem={renderItem}
        numColumns={2}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          styles.scrollContent,
          filteredProducts.length === 0 && styles.scrollContentEmpty,
        ]}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={refresh}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={filteredProducts.length > 0 ? <View style={{ height: 60 }} /> : null}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
      />

      {/* ── HOLD / LONG-PRESS POP-UP PREVIEW & DIRECT SHARE MODAL ── */}
      <ProductHoldPreviewModal
        visible={isPreviewVisible}
        product={previewProduct}
        originLayout={originLayout}
        onClose={handleClosePreview}
        isFav={previewProduct ? isFavorite(previewProduct.id) : false}
        onToggleWishlist={previewProduct ? () => toggleWishlist(previewProduct.id) : undefined}
        onPressProduct={handleProductPress}
      />

      {/* ── DIRECT 1-TAP SHARE MODAL ── */}
      {shareProduct && (
        <MallShareModal
          visible={!!shareProduct}
          onClose={() => setShareProduct(null)}
          product={shareProduct}
        />
      )}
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.2,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  scrollContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 70,
  },
  filterPillsRow: {
    gap: 8,
    paddingBottom: 16,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPillActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  filterPillText: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: '#334155',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  brandChipsWrap: {
    marginBottom: 10,
  },
  brandChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  brandChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1.2,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  brandChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  brandChipText: {
    fontSize: 12.5,
    fontFamily: 'Inter_600SemiBold',
    color: '#334155',
  },
  brandChipTextActive: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
  },
  sortHeaderWrap: {
    marginBottom: 16,
    gap: 8,
  },
  itemsCountText: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sortRow: {
    gap: 6,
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
    fontFamily: 'Inter_600SemiBold',
    color: '#475569',
  },
  sortChipTextActive: {
    color: '#ffffff',
  },
  gridContainer: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 14,
    marginBottom: 16,
  },
  cardContainer: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  specialCardContainer: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(0,0,0,0.06)',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  normalCardContainer: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    shadowOpacity: 0,
    elevation: 0,
  },
  normalCardInfoWrap: {
    backgroundColor: '#F8FAFC',
  },
  cardImageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 25,
  },
  cardShareBtn: {
    position: 'absolute',
    top: 52,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 25,
  },
  discountBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 7,
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
    elevation: 3,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  headerRightSpacer: {
    width: 36,
    height: 36,
  },
  headerWishlistBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    position: 'relative',
  },
  headerWishlistBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  headerWishlistBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontFamily: 'Inter_800ExtraBold',
  },
  cardInfoWrap: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingTop: 11,
    paddingBottom: 14,
  },
  cardBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardBrandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  cardRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardStar: {
    color: '#F59E0B',
    fontSize: 12,
  },
  cardRatingScore: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
    lineHeight: 19,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  cardPointsBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 10,
  },
  cardPointsBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#9333EA',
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
    marginVertical: 0,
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
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090b',
  },
  emptySub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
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
    fontFamily: 'Inter_700Bold',
    color: '#ffffff',
  },

  /* ── HOLD / LONG-PRESS POP-UP (Exact Profile Blur Effect & Premium Card) ── */
  previewModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  previewCardOuter: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  previewCardTouchable: {
    width: '100%',
    alignItems: 'center',
  },
  previewCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 18,
  },
  previewImageWrap: {
    width: '100%',
    height: 250,
    backgroundColor: '#F1F5F9',
    position: 'relative',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewHeartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  previewBody: {
    padding: 18,
  },
  previewBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewBrandText: {
    fontSize: 11.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  previewRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewStar: {
    color: '#F59E0B',
    fontSize: 13,
  },
  previewRatingScore: {
    fontSize: 12.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090B',
  },
  previewTitle: {
    fontSize: 17,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090B',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewSubtitle: {
    fontSize: 12.5,
    fontFamily: 'Inter_500Medium',
    color: '#64748B',
    marginBottom: 16,
  },
  previewPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  previewPriceLabel: {
    fontSize: 9.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  previewPriceValue: {
    fontSize: 20,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090B',
  },
  previewOfferPill: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  previewOfferPillText: {
    color: '#7E22CE',
    fontSize: 12,
    fontFamily: 'Inter_800ExtraBold',
  },
  previewShareCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    width: '100%',
  },
  previewShareCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
});
