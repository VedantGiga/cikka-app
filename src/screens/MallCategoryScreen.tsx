import '@/utils/applyGlobalFont';
import React, { useState, useMemo, useRef } from 'react';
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
  Animated,
  Modal,
  Share,
  Vibration,
  Easing,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Path, Polyline, Line } from 'react-native-svg';
import { MALL_PRODUCTS, MallProduct, getCIPointsForPrice } from './MallScreen';
import MallShareModal from '@/components/mall/MallShareModal';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import { useWishlist } from '@/context/WishlistContext';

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

export default function MallCategoryScreen({ onNavigate, onBack, data }: MallCategoryScreenProps) {
  const initialCat = data?.category || 'All';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [selectedSort, setSelectedSort] = useState<string>('popular');
  const { wishlist, wishlistCount, isFavorite, toggleWishlist } = useWishlist();

  // Hold / Long Press Preview Modal State
  interface OriginLayout {
    x: number;
    y: number;
    width: number;
    height: number;
  }
  const [previewProduct, setPreviewProduct] = useState<MallProduct | null>(null);
  const [modalMode, setModalMode] = useState<'preview' | 'share'>('preview');
  const [originLayout, setOriginLayout] = useState<OriginLayout | null>(null);
  const animProgress = useRef(new Animated.Value(0)).current;
  const shareMorphAnim = useRef(new Animated.Value(0)).current;
  const cardRefs = useRef<Record<string, View | null>>({});

  const isWishlistMode =
    selectedCategory.toLowerCase() === 'wishlist' ||
    selectedCategory.toLowerCase() === 'saved' ||
    selectedCategory.toLowerCase() === 'favorites';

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
    onNavigate?.('mall-product', { id: p.id, product: JSON.stringify(p), from: 'category', fromCategory: selectedCategory });
  };

  const chunkProductsInPairs = <T,>(items: T[]): T[][] => {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += 2) {
      chunks.push(items.slice(i, i + 2));
    }
    return chunks;
  };

  /* ── 2-COLUMN STANDARD PRODUCT CARD (Matching Cikka Mall Box Size & Color Exactly) ── */
  const renderProductCard = (p: MallProduct) => {
    const isFav = isFavorite(p.id);
    const ciPts = getCIPointsForPrice(p.price, 1);

    return (
      <View
        key={p.id}
        ref={(el) => {
          cardRefs.current[p.id] = el;
        }}
        collapsable={false}
        style={{ flex: 1, position: 'relative' }}
      >
        <TouchableOpacity
          style={styles.cardContainer}
          activeOpacity={0.88}
          onPress={() => handleProductPress(p)}
          onLongPress={() => handleProductHold(p, p.id)}
          delayLongPress={220}
        >
          {/* Card Image Container */}
          <View style={styles.cardImageWrap}>
            <Image source={{ uri: p.image }} style={styles.cardImage} resizeMode="cover" />
          </View>

          {/* Card Info Container with Tinted Background */}
          <View style={styles.cardInfoWrap}>
            {/* Brand & Star Rating Row */}
            <View style={styles.cardBrandRow}>
              <Text style={styles.cardBrandText} numberOfLines={1}>
                {p.brand?.toUpperCase() || 'OFFICIAL'}
              </Text>
              <View style={styles.cardRatingWrap}>
                <Text style={styles.cardStar}>★</Text>
                <Text style={styles.cardRatingScore}>{p.rating ? p.rating.toFixed(1) : '4.9'}</Text>
              </View>
            </View>

            {/* Product Title */}
            <Text style={styles.cardTitle} numberOfLines={1}>
              {p.title}
            </Text>

            {/* Price & CI Points Badge Row */}
            <View style={styles.cardPriceRow}>
              <Text style={styles.cardPriceText}>
                ₹{p.price.toLocaleString('en-IN')}
              </Text>
              <View style={styles.cardPointsBadge}>
                <Text style={styles.cardPointsBadgeText}>
                  +{ciPts}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Wishlist Button floating top-right (Exact MallScreen Style) */}
        <AnimatedHeartButton
          isFav={isFav}
          onPress={() => toggleWishlist(p.id)}
          size={17}
          buttonSize={36}
          style={styles.cardHeartBtn}
        />
      </View>
    );
  };

  const handleProductHold = (product: MallProduct, productId?: string) => {
    try {
      Vibration.vibrate(25);
    } catch (_) {}

    const key = productId || product.id;
    const targetRef = cardRefs.current[key];

    const triggerOpen = (layout: OriginLayout | null) => {
      setOriginLayout(layout);
      setModalMode('preview');
      setPreviewProduct(product);
      animProgress.setValue(0);
      shareMorphAnim.setValue(0);

      Animated.spring(animProgress, {
        toValue: 1,
        damping: 20,
        mass: 0.8,
        stiffness: 155,
        useNativeDriver: true,
      }).start();
    };

    if (targetRef && targetRef.measureInWindow) {
      targetRef.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          triggerOpen({ x, y, width, height });
        } else {
          triggerOpen(null);
        }
      });
    } else {
      triggerOpen(null);
    }
  };

  const handleOpenShareDirect = () => {
    try {
      Vibration.vibrate(20);
    } catch (_) {}
    setModalMode('share');
    shareMorphAnim.setValue(0);
    Animated.spring(shareMorphAnim, {
      toValue: 1,
      damping: 20,
      mass: 0.8,
      stiffness: 160,
      useNativeDriver: true,
    }).start();
  };

  const closePreview = () => {
    Animated.timing(animProgress, {
      toValue: 0,
      duration: 200,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start(() => {
      setPreviewProduct(null);
      setOriginLayout(null);
      setModalMode('preview');
      shareMorphAnim.setValue(0);
    });
  };

  const triggerNativeShare = async (prod: MallProduct) => {
    try {
      const ciPts = getCIPointsForPrice(prod.price, 1);
      await Share.share({
        title: `${prod.title} • Cikka Mall`,
        message: `🛍️ Check out ${prod.title} on Cikka Mall!\n💰 Price: ₹${prod.price.toLocaleString('en-IN')}\n🎁 Earn +${ciPts} CI Points!\n\n🔗 https://cikka.club/cikkamall/${prod.id}`,
      });
    } catch (_) {}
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
        <Text style={styles.headerTitle}>{isWishlistMode ? 'Luxury Wishlist' : 'Category & Filter Boutique'}</Text>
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
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sort & Count Header */}
        <View style={styles.sortHeaderWrap}>
          <Text style={styles.itemsCountText}>
            {filteredProducts.length} {filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'} FOUND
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

        {/* Product Grid or Empty State */}
        {filteredProducts.length > 0 ? (
          <View style={styles.gridContainer}>
            {chunkProductsInPairs(filteredProducts).map((pair, rowIndex) => (
              <View key={`row-${rowIndex}`} style={styles.gridRow}>
                {pair.map(renderProductCard)}
                {pair.length === 1 && (
                  <View style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
                )}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyStateBox}>
            <View style={styles.emptyIconCircle}>
              <Svg width={28} height={28} fill="#7C3AED" viewBox="0 0 24 24">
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

      {/* ── HOLD / LONG-PRESS POP-UP PREVIEW & DIRECT SHARE MODAL (Profile Blur & Smooth Origin Morph Animation) ── */}
      {previewProduct && (() => {
        const TARGET_CARD_W = Math.min(SCREEN_W - 40, 360);
        const targetCenterX = SCREEN_W / 2;
        const targetCenterY = SCREEN_H / 2;

        const originCenterX = originLayout ? originLayout.x + originLayout.width / 2 : targetCenterX;
        const originCenterY = originLayout ? originLayout.y + originLayout.height / 2 : targetCenterY + 40;
        const deltaX = originCenterX - targetCenterX;
        const deltaY = originCenterY - targetCenterY;
        const initialScale = originLayout
          ? Math.max(0.35, Math.min(0.85, originLayout.width / TARGET_CARD_W))
          : 0.88;

        const cardScale = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [initialScale, 1],
        });

        const cardTranslateX = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [deltaX, 0],
        });

        const cardTranslateY = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [deltaY, 0],
        });

        const cardOpacity = animProgress.interpolate({
          inputRange: [0, 0.15, 1],
          outputRange: [0, 0.95, 1],
        });

        const backdropOpacity = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        });

        return (
          <Modal
            visible={!!previewProduct}
            transparent
            animationType="none"
            onRequestClose={closePreview}
            statusBarTranslucent
          >
            <View style={styles.previewModalContainer}>
              {/* Stationary Ambient Blur Backdrop (Exact Profile Screen Blur Effect) */}
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  { opacity: backdropOpacity },
                ]}
              >
                <BlurView
                  intensity={Platform.OS === 'ios' ? 18 : 22}
                  tint="dark"
                  experimentalBlurMethod="dimezisBlurView"
                  style={StyleSheet.absoluteFill}
                />
                <TouchableOpacity
                  style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15, 23, 42, 0.40)' }]}
                  activeOpacity={1}
                  onPress={closePreview}
                />
              </Animated.View>

              {/* Mode 1: Product Preview Card with Origin-Based Scale and Fly-Back Animation */}
              {modalMode === 'preview' && (
                <Animated.View
                  style={[
                    styles.previewCardOuter,
                    {
                      opacity: cardOpacity,
                      transform: [
                        { translateX: cardTranslateX },
                        { translateY: cardTranslateY },
                        { scale: cardScale },
                      ],
                    },
                  ]}
                  pointerEvents="box-none"
                >
                  <TouchableOpacity
                    style={styles.previewCardTouchable}
                    activeOpacity={0.96}
                    onPress={closePreview}
                  >
                    {/* Main Card */}
                    <View style={styles.previewCard}>
                      {/* Top Product Image Container */}
                      <View style={styles.previewImageWrap}>
                        <Image
                          key={`preview-img-${previewProduct.id}`}
                          source={{
                            uri:
                              previewProduct.image ||
                              (previewProduct as any).imageUrl ||
                              (previewProduct as any).img ||
                              'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
                          }}
                          style={styles.previewImage}
                          resizeMode="cover"
                        />

                        {/* Wishlist Button floating top-right */}
                        <AnimatedHeartButton
                          isFav={isFavorite(previewProduct.id)}
                          onPress={() => toggleWishlist(previewProduct.id)}
                          size={18}
                          buttonSize={38}
                          style={styles.previewHeartBtn}
                        />
                      </View>

                      {/* Card Body */}
                      <View style={styles.previewBody}>
                        {/* Brand & Star Rating Row */}
                        <View style={styles.previewBrandRow}>
                          <Text style={styles.previewBrandText}>
                            {previewProduct.brand?.toUpperCase() || 'OFFICIAL STORE'}
                          </Text>
                          <View style={styles.previewRatingWrap}>
                            <Text style={styles.previewStar}>★</Text>
                            <Text style={styles.previewRatingScore}>
                              {previewProduct.rating ? previewProduct.rating.toFixed(1) : '4.9'}
                            </Text>
                          </View>
                        </View>

                        {/* Full Product Title */}
                        <Text style={styles.previewTitle} numberOfLines={2}>
                          {previewProduct.title}
                        </Text>

                        {/* Specs / Subtitle */}
                        <Text style={styles.previewSubtitle} numberOfLines={1}>
                          {previewProduct.specs?.join(' • ') || 'Premium Quality • Official Cikka Mall'}
                        </Text>

                        {/* Price and CI Points Offer Row */}
                        <View style={styles.previewPriceRow}>
                          <View>
                            <Text style={styles.previewPriceLabel}>EXCLUSIVE PRICE</Text>
                            <Text style={styles.previewPriceValue}>
                              ₹{previewProduct.price.toLocaleString('en-IN')}
                            </Text>
                          </View>

                          <View style={styles.previewOfferPill}>
                            <Text style={styles.previewOfferPillText}>
                              +{getCIPointsForPrice(previewProduct.price, 1)} CI Pts
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    {/* Circular Share Button Centered in Middle Below Card */}
                    <View style={styles.previewShareCenterWrap}>
                      <TouchableOpacity
                        style={styles.previewShareCircleBtn}
                        activeOpacity={0.8}
                        onPress={handleOpenShareDirect}
                      >
                        <Svg
                          width={22}
                          height={22}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                          <Polyline points="16 6 12 2 8 6" />
                          <Line x1="12" y1="2" x2="12" y2="15" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* Mode 2: Direct Share Modal (Seamlessly mounted in same blur backdrop) */}
              {modalMode === 'share' && (
                <Animated.View
                  style={[
                    styles.previewCardOuter,
                    {
                      opacity: shareMorphAnim,
                      transform: [
                        {
                          scale: shareMorphAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.92, 1],
                          }),
                        },
                        {
                          translateY: shareMorphAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [16, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                  pointerEvents="box-none"
                >
                  <MallShareModal
                    visible={true}
                    product={previewProduct}
                    onClose={closePreview}
                    isDirectContent={true}
                  />
                </Animated.View>
              )}
            </View>
          </Modal>
        );
      })()}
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
    fontSize: 16,
    fontFamily: 'Inter_800ExtraBold',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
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
    backgroundColor: '#EDF3F9',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#EDF3F9',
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
