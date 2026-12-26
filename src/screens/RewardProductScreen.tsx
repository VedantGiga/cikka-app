import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import Svg, { Polyline } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';
import MallShareModal from '@/components/mall/MallShareModal';
import { useRewardCart } from '@/context/RewardCartContext';
import { type MallProduct, isSpecialSellerProduct } from '@/data/mallCatalog';
import { isDbProductId } from '@/services/mallPricing';
import {
  rupeesToCiPoints,
  calculateRewardProductPoints,
  calculatePointsBoostPercentage,
  NORMAL_SELLER_COMMISSION_RATE,
  SPECIAL_SELLER_COMMISSION_RATE,
} from '@/constants/rewards';
import { fetchProductById, getInMemoryCatalog } from '@/services/mallService';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface RewardProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const DEFAULT_ITEM = {
  id: 2,
  cat: 'PRESTIGE TIMEPIECES',
  brand: 'PRESTIGE TIMEPIECES',
  title: 'Prestige Chronograph 42mm',
  pts: '22,56,098 Pts',
  ptsNum: 2256098,
  cash: '₹0 CASH',
  rating: 5,
  desc: 'Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.',
  images: [
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=1000&q=95',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=90',
  ],
  colors: [
    { name: 'Midnight Black', hex: '#000000' },
    { name: 'Vintage Indigo', hex: '#3B3670' },
    { name: 'Amethyst Purple', hex: '#7C3AED' },
  ],
  sizes: ['XS', 'S', 'M', 'L', 'XL'],
  isRealProduct: true,
};

const isClothingProduct = (title?: string, cat?: string, brand?: string, desc?: string) => {
  const combined = `${title || ''} ${cat || ''} ${brand || ''} ${desc || ''}`.toLowerCase();
  return (
    combined.includes('shirt') ||
    combined.includes('oxford') ||
    combined.includes('t-shirt') ||
    combined.includes('tee') ||
    combined.includes('polo') ||
    combined.includes('hoodie') ||
    combined.includes('jacket') ||
    combined.includes('coat') ||
    combined.includes('apparel') ||
    combined.includes('clothing') ||
    combined.includes('cotton') ||
    combined.includes('sweater') ||
    combined.includes('sweatshirt') ||
    combined.includes('dress') ||
    combined.includes('pant') ||
    combined.includes('trouser') ||
    combined.includes('jean') ||
    combined.includes('short') ||
    combined.includes('wear') ||
    combined.includes('top')
  );
};

const CLOTHING_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const mapMallProductToRewardItem = (p: MallProduct) => {
  const isSpecial = isSpecialSellerProduct(p);
  const commRate = isSpecial ? SPECIAL_SELLER_COMMISSION_RATE : NORMAL_SELLER_COMMISSION_RATE;
  // Dual Calculator Mode 1: P = ceil( 6 * (1 - c) * V )
  const points = calculateRewardProductPoints(Number(p.price || 0), commRate);
  const couponBaselinePoints = rupeesToCiPoints(Number(p.price || 0));
  const pointsSaved = Math.max(0, couponBaselinePoints - points);
  const boostPercent = calculatePointsBoostPercentage(commRate);

  const isClothing = isClothingProduct(p.title, p.category, p.brand, p.description);
  const resolvedSizes =
    p.sizes && p.sizes.length > 0 && !(p.sizes.length === 1 && p.sizes[0] === 'Standard')
      ? p.sizes
      : isClothing
      ? CLOTHING_SIZES
      : ['Standard'];
  return {
    ...DEFAULT_ITEM,
    id: p.id,
    cat: (p.category || p.brand || 'EXCLUSIVE').toUpperCase(),
    brand: p.brand || 'Cikka Mall',
    title: p.title,
    pts: `${points.toLocaleString('en-IN')} Pts`,
    ptsNum: points,
    mrpPrice: p.price,
    commissionRate: commRate,
    isSpecialSeller: isSpecial,
    couponBaselinePoints,
    pointsSaved,
    boostPercent,
    cash: '₹0 CASH',
    rating: Number(p.reviews) > 0 ? p.rating || 0 : 0,
    desc: p.description || DEFAULT_ITEM.desc,
    images: p.images && p.images.length > 0 ? p.images : [p.image || DEFAULT_ITEM.images[0]],
    colors:
      p.colors && p.colors.length > 0
        ? p.colors.map((c) => ({ name: c, hex: '#18181B' }))
        : [{ name: 'Default', hex: '#000000' }],
    sizes: resolvedSizes,
    variants: p.variants,
    isRealProduct: true,
  };
};

export default function RewardProductScreen({ onNavigate, onBack, data }: RewardProductScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const heroHeight = Math.round(winHeight * 0.48) + (winHeight < 720 ? 16 : 42);
  const { cartItem, addToCart } = useRewardCart();
  const rawRouteId = Array.isArray(data?.id) ? data.id[0] : data?.id;
  const [fetchedItem, setFetchedItem] = useState<any | null>(null);

  useEffect(() => {
    let active = true;
    const idStr = rawRouteId ? String(rawRouteId).trim() : '';
    if (data?.item || !idStr) {
      setFetchedItem(null);
      return;
    }

    const memMatch = getInMemoryCatalog().find((p) => p.id === idStr);
    if (memMatch) {
      setFetchedItem(mapMallProductToRewardItem(memMatch));
      return;
    }

    setFetchedItem(null);
    fetchProductById(idStr)
      .then((prod) => {
        if (active && prod) {
          setFetchedItem(mapMallProductToRewardItem(prod));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [data?.item, rawRouteId]);

  const item = useMemo(() => {
    if (data?.item) {
      try {
        const parsed = typeof data.item === 'string' ? JSON.parse(data.item) : data.item;
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_ITEM,
            ...parsed,
            cat: parsed.cat || parsed.brand || DEFAULT_ITEM.cat,
            brand: parsed.brand || parsed.cat || DEFAULT_ITEM.brand,
            images: parsed.images && parsed.images.length > 0 ? parsed.images : [parsed.image || DEFAULT_ITEM.images[0]],
          };
        }
      } catch (_e) {}
    }
    if (fetchedItem) return fetchedItem;
    return DEFAULT_ITEM;
  }, [data?.item, fetchedItem]);

  const normalizedColors = useMemo(
    () =>
      (item.colors && Array.isArray(item.colors) && item.colors.length > 0 ? item.colors : DEFAULT_ITEM.colors).map(
        (c: any, index: number) => {
          if (typeof c === 'string') {
            const lower = c.toLowerCase();
            const hex = lower.includes('indigo')
              ? '#3B3670'
              : lower.includes('white')
              ? '#FFFFFF'
              : lower.includes('gold')
              ? '#EAB308'
              : lower.includes('silver') || lower.includes('platinum')
              ? '#CBD5E1'
              : lower.includes('stone')
              ? '#94A3B8'
              : lower.includes('purple')
              ? '#7C3AED'
              : '#000000';
            return { name: c, hex, id: `color_${index}_${c}` };
          }
          return {
            name: c?.name || `Color ${index + 1}`,
            hex: c?.hex || '#000000',
            id: `color_${index}_${c?.name || index}`,
          };
        }
      ),
    [item.colors]
  );

  const isClothing = useMemo(
    () => isClothingProduct(item.title, item.cat, item.brand, item.desc),
    [item.title, item.cat, item.brand, item.desc]
  );

  const availableSizes = useMemo(() => {
    if (
      item.sizes &&
      Array.isArray(item.sizes) &&
      item.sizes.length > 0 &&
      !(item.sizes.length === 1 && item.sizes[0] === 'Standard')
    ) {
      return item.sizes;
    }
    if (isClothing) {
      return CLOTHING_SIZES;
    }
    return item.sizes && item.sizes.length > 0 ? item.sizes : ['Standard'];
  }, [item.sizes, isClothing]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(normalizedColors[0]?.name || 'Midnight Black');
  const [selectedSize, setSelectedSize] = useState((availableSizes && availableSizes[0]) || 'M');
  const [shareModalVisible, setShareModalVisible] = useState(false);

  useEffect(() => {
    setSelectedColor(normalizedColors[0]?.name || 'Midnight Black');
    setSelectedSize(availableSizes[0] || (isClothing ? 'M' : 'Standard'));
    setActiveImageIdx(0);
  }, [item.id, normalizedColors, availableSizes, isClothing]);

  const handleOpenShare = () => {
    setShareModalVisible(true);
  };

  // Only database products can be redeemed (initiate-redemption needs a DB productId)
  const canRedeem = isDbProductId((item as any)?.id);

  const isAddedToCart = Boolean(
    cartItem &&
      String(cartItem.id) === String(item.id) &&
      (cartItem.selectedColor || '') === (selectedColor || '') &&
      (cartItem.selectedSize || '') === (selectedSize || ''),
  );

  const handleOpenCart = () => {
    const targetItem = cartItem || {
      ...item,
      selectedColor,
      selectedSize,
    };
    onNavigate?.('reward-checkout', {
      item: JSON.stringify(targetItem),
    });
  };

  const handleAddToCart = () => {
    if (isAddedToCart) {
      handleOpenCart();
      return;
    }
    if (!canRedeem) {
      Alert.alert('Not available', 'This item is a preview and cannot be redeemed. Please choose a product from the Reward Store.');
      return;
    }
    const cartPayload = {
      ...item,
      selectedColor,
      selectedSize,
    };
    addToCart(cartPayload);
  };

  const onScrollImages = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / Math.max(1, winWidth));
    if (slide !== activeImageIdx) {
      setActiveImageIdx(slide);
    }
  };


  const renderHeroItem = useCallback(
    ({ item: imgUri }: { item: string }) => (
      <View style={[styles.heroImageWrap, { width: winWidth, height: heroHeight }]}>
        <Image
          source={{ uri: imgUri }}
          style={styles.heroImage}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={0}
        />
      </View>
    ),
    []
  );

  return (
    <View style={styles.container}>
      {/* ── TOP FLOATING NAVIGATION BAR ── */}
      <View style={styles.floatingHeader}>
        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={() => (onBack ? onBack() : onNavigate?.('rewards'))}
          activeOpacity={0.8}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CikkaIcon name="ArrowLeft" size={19} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={handleOpenShare}
          activeOpacity={0.8}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CikkaIcon name="Share2" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* ── SCROLLABLE PRODUCT BODY ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── HERO MEDIA SECTION (Slightly Bigger, Edge-to-Edge Cover Framing) ── */}
        <View style={[styles.heroSection, { width: winWidth, height: heroHeight }]}>
          <FlashList
            data={item.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScrollImages}
            scrollEventThrottle={32}
            keyExtractor={(_, index) => `hero_img_${index}`}
            renderItem={renderHeroItem}
          />

          {/* Pill Carousel Indicator: [ ━  •  • ] */}
          <View style={styles.carouselPillContainer}>
            <View style={styles.carouselPill}>
              {item.images.map((_: any, idx: number) => {
                const isActive = idx === activeImageIdx;
                return (
                  <View
                    key={`carousel_dot_${idx}`}
                    style={[styles.carouselDot, isActive ? styles.carouselDotActive : styles.carouselDotInactive]}
                  />
                );
              })}
            </View>
          </View>
        </View>

        {/* ── PRODUCT DETAILS BOTTOM SHEET CARD (Fills Viewport Beautifully, No Blank Space) ── */}
        <View style={[styles.detailsSheetCard, { minHeight: Math.round(winHeight * 0.52) }]}>
          <View style={styles.detailsTopMeta}>
            {/* Brand */}
            <Text style={styles.brandText}>{item.brand.toUpperCase()}</Text>

            {/* Title */}
            <Text style={styles.titleText}>{item.title}</Text>

            {/* Points (Dual Calculator Mode 1) */}
            <View style={styles.pointsRowWrap}>
              <Text style={styles.pointsText}>{item.pts}</Text>
            </View>

            {/* Description */}
            <Text style={styles.descText} numberOfLines={2}>{item.desc}</Text>
          </View>

          {/* ── COLOR SELECTION SECTION ── */}
          <View style={styles.colorSection}>
            <Text style={styles.colorHeaderTitle}>
              Select Color: <Text style={styles.colorHeaderHighlight}>{selectedColor}</Text>
            </Text>

            <View style={styles.colorsRow}>
              {normalizedColors.map((colorObj: any, idx: number) => {
                const isSelected = selectedColor === colorObj.name;
                return (
                  <TouchableOpacity
                    key={colorObj.id || colorObj.name || `color_${idx}`}
                    style={[styles.colorPill, isSelected ? styles.colorPillSelected : styles.colorPillUnselected]}
                    activeOpacity={0.85}
                    onPress={() => setSelectedColor(colorObj.name)}
                  >
                    <View
                      style={[
                        styles.colorSwatchDot,
                        { backgroundColor: colorObj.hex },
                        isSelected && styles.colorSwatchDotSelected,
                      ]}
                    />
                    <Text style={[styles.colorPillText, isSelected ? styles.colorPillTextSelected : styles.colorPillTextUnselected]}>
                      {colorObj.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── SIZE SELECTION SECTION ── */}
          <View style={styles.sizeSection}>
            <View style={styles.sizeHeaderRow}>
              <Text style={styles.sizeHeaderTitle}>Select Size</Text>
              <TouchableOpacity activeOpacity={0.7}>
                <Text style={styles.sizeGuideText}>Size Guide →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sizesRow}>
              {availableSizes.map((size: string) => {
                const isSelected = selectedSize === size;
                const isSquareBox = size.length <= 4;
                return (
                  <TouchableOpacity
                    key={`size_${size}`}
                    style={[
                      isSquareBox ? styles.sizeBox : styles.sizePill,
                      isSelected && (isSquareBox ? styles.sizeBoxSelected : styles.sizePillSelected),
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedSize(size)}
                  >
                    <Text
                      style={[
                        isSquareBox ? styles.sizeBoxText : styles.sizePillText,
                        isSelected && (isSquareBox ? styles.sizeBoxTextSelected : styles.sizePillTextSelected),
                      ]}
                    >
                      {size}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ── FIXED / STICKY BOTTOM ACTION BAR (RESPONSIVE TO ANDROID NAV BAR) ── */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 12, Platform.OS === 'android' ? 36 : 18) }]}>
        <View style={styles.disclaimerRow}>
          <Text style={styles.disclaimerText}>Reward Store products are not eligible for exchange or return</Text>
        </View>

        <View style={styles.bottomBarRow}>
          <View style={styles.bottomLeftRow}>
            <View style={styles.greenGlowDot} />
            <Text style={styles.zeroCashText}>₹0 CASH</Text>
          </View>

          <TouchableOpacity
            style={[styles.addToCartBtn, isAddedToCart && styles.addedToCartBtn]}
            activeOpacity={0.88}
            onPress={isAddedToCart ? handleOpenCart : handleAddToCart}
          >
            {isAddedToCart ? (
              <View style={styles.addedToCartContent}>
                <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="20 6 9 17 4 12" />
                </Svg>
                <Text style={[styles.addToCartBtnText, styles.addedToCartBtnText]}>Added • C-Cart</Text>
              </View>
            ) : (
              <Text style={styles.addToCartBtnText}>Add to C-Cart</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── SHARE PRIVILEGE PRODUCT MODAL (Centered, Parity with Cikka Mall) ── */}
      <MallShareModal
        visible={shareModalVisible}
        product={{
          id: item.id,
          title: item.title,
          brand: item.brand,
          price: item.mrpPrice || 0,
          ptsNum: item.ptsNum,
          pts: item.pts,
          image: item.images[0],
          isSpecialSeller: item.isSpecialSeller,
        } as any}
        isRewardStore={true}
        onClose={() => setShareModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090610',
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'android' ? 105 : 95,
  },

  /* Floating Header */
  floatingHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 48 : 36,
    left: 20,
    right: 20,
    zIndex: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(25, 20, 35, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },

  /* Hero Media (Slightly Bigger ~48% Height + 50px with Edge-to-Edge Cover Framing) */
  heroSection: {
    width: '100%',
    height: 440,
    position: 'relative',
    backgroundColor: '#ECECEC',
  },
  heroImageWrap: {
    width: '100%',
    height: 440,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },

  /* Pill Carousel Indicator */
  carouselPillContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  carouselPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 12, 22, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  carouselDot: {
    height: 4,
    borderRadius: 2,
  },
  carouselDotActive: {
    width: 22,
    backgroundColor: '#FFFFFF',
  },
  carouselDotInactive: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },

  /* Details Bottom Sheet Card */
  detailsSheetCard: {
    minHeight: 420,
    marginTop: -20,
    backgroundColor: '#161426',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
    gap: 18,
  },
  detailsTopMeta: {
    gap: 2,
  },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  titleText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 6,
    lineHeight: 28,
  },
  pointsRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  pointsText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: -0.2,
  },

  descText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#9CA3AF',
    fontWeight: '400',
    marginBottom: 6,
  },

  /* Color Selector */
  colorSection: {
    marginBottom: 6,
  },
  colorHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  colorHeaderHighlight: {
    color: '#E2E8F0',
    fontWeight: '700',
  },
  colorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  colorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    gap: 8,
  },
  colorPillSelected: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  colorPillUnselected: {
    backgroundColor: '#251F38',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  colorSwatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  colorSwatchDotSelected: {
    borderWidth: 1.5,
    borderColor: '#09090B',
  },
  colorPillText: {
    fontSize: 12.5,
  },
  colorPillTextSelected: {
    color: '#09090B',
    fontWeight: '800',
  },
  colorPillTextUnselected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Size Selector */
  sizeSection: {
    marginBottom: 4,
  },
  sizeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sizeHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sizeGuideText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
  },
  sizesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  sizeBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#251F38',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeBoxSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  sizeBoxText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sizeBoxTextSelected: {
    color: '#09090B',
    fontWeight: '800',
  },
  sizePill: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#251F38',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizePillSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  sizePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sizePillTextSelected: {
    color: '#09090B',
    fontWeight: '800',
  },

  /* Fixed Sticky Bottom Bar */
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0B0714',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    gap: 10,
  },
  disclaimerRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    letterSpacing: 0.1,
    textAlign: 'center',
  },
  bottomBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  bottomLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greenGlowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  zeroCashText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  addToCartBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  addedToCartBtn: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 22,
    shadowOpacity: 0,
    elevation: 0,
  },
  addedToCartContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addToCartBtnText: {
    color: '#09090B',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  addedToCartBtnText: {
    color: '#FFFFFF',
  },
});
