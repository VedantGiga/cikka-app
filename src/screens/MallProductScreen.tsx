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
  Share,
  Platform,
} from 'react-native';
import Svg, { Path, Line, Circle, Polyline } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { MALL_PRODUCTS, MallProduct, getCIPointsForPrice } from './MallScreen';
import MallShareModal from '@/components/mall/MallShareModal';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';

const { width: SCREEN_W } = Dimensions.get('window');

export interface MallProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallProductScreen({ onNavigate, onBack, data }: MallProductScreenProps) {
  const { isFavorite, toggleWishlist } = useWishlist();
  const { addToCart, cartCount, isInCart } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const [helpfulVote, setHelpfulVote] = useState<'yes' | 'no' | null>(null);

  // Resolve Product Data
  const product: MallProduct = useMemo(() => {
    if (data?.id) {
      const found = MALL_PRODUCTS.find((p) => p.id === data.id);
      if (found) return found;
    }
    if (data?.product) {
      if (typeof data.product === 'string') {
        try {
          return JSON.parse(data.product);
        } catch (_) {}
      } else {
        return data.product;
      }
    }
    return MALL_PRODUCTS[0];
  }, [data]);

  const defaultSizes = product.sizes && product.sizes.length > 0 ? product.sizes : ['XS', 'S', 'M', 'L', 'XL'];
  const [selectedSize, setSelectedSize] = useState<string>(defaultSizes[0]);

  const isAddedToBag = justAdded || isInCart(product.id, selectedSize) || isInCart(product.id);
  const ciPts = getCIPointsForPrice(product.price, 1);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const handleShare = () => {
    setIsShareModalOpen(true);
  };

  const handleAddToCart = () => {
    addToCart(product, 1, selectedSize);
    setJustAdded(true);
  };

  const handleSimilarProductPress = (simProduct: MallProduct) => {
    onNavigate?.('mall-product', { id: simProduct.id, product: JSON.stringify(simProduct) });
  };

  const similarProducts = useMemo(() => {
    return MALL_PRODUCTS.filter((item) => item.id !== product.id).slice(0, 5);
  }, [product.id]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f6fa" />
      <View style={styles.safeAreaTop} />

      <View style={styles.contentWrap}>
        {/* ── SCROLLABLE PRODUCT BODY ── */}
        <ScrollView style={styles.mainScroll} showsVerticalScrollIndicator={false}>
          
          {/* 1. 🖼️ Visual Hero Carousel & Top Bar */}
          <LinearGradient
            colors={['#f5f6fa', '#eef0f7', '#ffffff']}
            style={styles.heroSection}
          >
            {/* Floating Glass Top Nav: Back Button (←), Share (<icon>), Wishlist Heart (♡) */}
            <View style={styles.heroTopBar}>
              <TouchableOpacity
                style={styles.floatingGlassBtn}
                activeOpacity={0.8}
                onPress={onBack}
                accessibilityLabel="Back"
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </Svg>
              </TouchableOpacity>

              <View style={styles.heroTopRight}>
                <TouchableOpacity
                  style={styles.floatingGlassBtn}
                  activeOpacity={0.8}
                  onPress={handleShare}
                  accessibilityLabel="Share Product"
                >
                  <Svg width={18} height={18} fill="none" stroke="#334155" strokeWidth={2.2} viewBox="0 0 24 24">
                    <Circle cx="18" cy="5" r="3" />
                    <Circle cx="6" cy="12" r="3" />
                    <Circle cx="18" cy="19" r="3" />
                    <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                    <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </Svg>
                </TouchableOpacity>

                <AnimatedHeartButton
                  isFav={isFavorite(product.id)}
                  onPress={() => toggleWishlist(product.id)}
                  size={18}
                  buttonSize={40}
                  style={styles.floatingGlassBtn}
                  backgroundColor="rgba(255, 255, 255, 0.72)"
                />

                {/* Shopping Bag Button (Image 2 style with live badge) */}
                <TouchableOpacity
                  style={styles.floatingGlassBtn}
                  activeOpacity={0.8}
                  onPress={() => onNavigate?.('cart')}
                  accessibilityLabel="Shopping Bag"
                >
                  <Svg
                    width={20}
                    height={20}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <Line x1="3" y1="6" x2="21" y2="6" />
                    <Path d="M16 10a4 4 0 0 1-8 0" />
                  </Svg>
                  {cartCount > 0 && (
                    <View style={styles.bagBadge}>
                      <Text style={styles.bagBadgeText}>{cartCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Background Orbit Ring Accent */}
            <View style={styles.orbitRingAccentWrap} pointerEvents="none">
              <View style={styles.orbitRing} />
            </View>

            {/* Full-bleed High-Res Hero Media */}
            <Image
              source={{ uri: product.image }}
              style={styles.heroImage}
              resizeMode="contain"
            />

            {/* Hero Carousel Swipe Dot Indicators */}
            <View style={styles.heroDotsWrap}>
              <View style={styles.heroDotActive} />
              <View style={styles.heroDot} />
              <View style={styles.heroDot} />
            </View>
          </LinearGradient>

          {/* ── BOTTOM CANVAS: PRODUCT DETAILS, SIZES, TRUST BADGES & REVIEWS ── */}
          <View style={styles.bottomSheetCanvas}>
            
            {/* 2. 🏷️ Core Product Info & Pricing */}
            <View style={styles.coreInfoSection}>
              <View style={styles.brandRow}>
                <View style={styles.brandBadge}>
                  <Text style={styles.brandBadgeText}>{product.brand || 'LUXURY EDIT'}</Text>
                </View>
                <View style={styles.multiplierBadge}>
                  <Text style={styles.multiplierBadgeText}>{product.multiplier || 10}X Points</Text>
                </View>
              </View>

              <Text style={styles.productTitle}>{product.title}</Text>

              {/* Price & Rating Summary */}
              <View style={styles.priceRatingRow}>
                <View style={styles.priceContainer}>
                  <Text style={styles.priceValue}>₹{product.price.toLocaleString('en-IN')}</Text>
                  <Text style={styles.pointsText}>● +{ciPts} Pts</Text>
                </View>
                <View style={styles.ratingBox}>
                  <Text style={styles.starIcon}>★</Text>
                  <Text style={styles.ratingScore}>{product.rating || 4.8}</Text>
                  <Text style={styles.reviewsCount}>({product.reviews || 65} Reviews)</Text>
                </View>
              </View>
            </View>

            {/* 3. 📝 Product Description & Highlights */}
            <View style={styles.descriptionSection}>
              <Text style={styles.descriptionText}>
                {product.specs && product.specs.length > 0
                  ? product.specs.join(' · ') + '. Designed for elite comfort, premium craftsmanship, and luxury exclusivity.'
                  : 'Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.'}
              </Text>
            </View>

            {/* 4. 📐 Size Selector & Fitting Tools */}
            <View style={styles.sizeSection}>
              <View style={styles.sizeHeaderRow}>
                <Text style={styles.sizeHeading}>Select Size</Text>
                <TouchableOpacity activeOpacity={0.7}>
                  <Text style={styles.sizeGuideLink}>Size Guide →</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.sizesRow}
              >
                {defaultSizes.map((sz) => {
                  const isSel = selectedSize === sz;
                  return (
                    <TouchableOpacity
                      key={sz}
                      style={[styles.sizeBtn, isSel && styles.sizeBtnSelected]}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedSize(sz);
                        setJustAdded(false);
                      }}
                    >
                      <Text style={[styles.sizeBtnText, isSel && styles.sizeBtnTextSelected]}>
                        {sz}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 6. 🛡️ Trust & Verification Badges */}
            <View style={styles.trustBadgesGrid}>
              <View style={styles.trustBadgeItem}>
                <View style={[styles.trustIconCircle, { backgroundColor: '#d1fae5' }]}>
                  <Svg width={18} height={18} fill="none" stroke="#047857" strokeWidth={2.2} viewBox="0 0 24 24">
                    <Path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043A3.746 3.746 0 0112 21z" />
                  </Svg>
                </View>
                <Text style={styles.trustTitle}>Verified Seller</Text>
                <Text style={styles.trustSubtitle}>Official Partner</Text>
              </View>

              <View style={styles.trustBadgeItem}>
                <View style={[styles.trustIconCircle, { backgroundColor: '#dbeafe' }]}>
                  <Svg width={18} height={18} fill="none" stroke="#1d4ed8" strokeWidth={2.2} viewBox="0 0 24 24">
                    <Path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                  </Svg>
                </View>
                <Text style={styles.trustTitle}>7 Days Return</Text>
                <Text style={styles.trustSubtitle}>Easy Pickup</Text>
              </View>

              <View style={styles.trustBadgeItem}>
                <View style={[styles.trustIconCircle, { backgroundColor: '#f3e8ff' }]}>
                  <Svg width={18} height={18} fill="none" stroke="#7e22ce" strokeWidth={2.2} viewBox="0 0 24 24">
                    <Path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </Svg>
                </View>
                <Text style={styles.trustTitle}>100% Original</Text>
                <Text style={styles.trustSubtitle}>Quality Checked</Text>
              </View>
            </View>

            {/* 7. ⭐ Ratings, Reviews & Recommendations */}
            <View style={styles.ratingsSection}>
              <View style={styles.ratingsHeaderRow}>
                <Text style={styles.ratingsHeading}>Ratings &amp; Reviews</Text>
                <Text style={styles.ratingsSubCount}>{product.reviews || 65} Reviews</Text>
              </View>

              {/* Rating Card Score Breakdown */}
              <View style={styles.ratingScoreCard}>
                <View style={styles.scoreLeft}>
                  <Text style={styles.bigScoreText}>{product.rating || 4.8}</Text>
                  <Text style={styles.fiveStars}>★★★★★</Text>
                  <Text style={styles.scoreLabel}>Overall Rating</Text>
                </View>

                <View style={styles.barsRight}>
                  {/* 5 Star */}
                  <View style={styles.barRow}>
                    <Text style={styles.barLabel}>5★</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: '85%' }]} />
                    </View>
                    <Text style={styles.barPercent}>85%</Text>
                  </View>
                  {/* 4 Star */}
                  <View style={styles.barRow}>
                    <Text style={styles.barLabel}>4★</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: '10%' }]} />
                    </View>
                    <Text style={styles.barPercent}>10%</Text>
                  </View>
                  {/* 3 Star */}
                  <View style={styles.barRow}>
                    <Text style={styles.barLabel}>3★</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: '5%' }]} />
                    </View>
                    <Text style={styles.barPercent}>5%</Text>
                  </View>
                </View>
              </View>

              {/* Verified Buyer Review Item */}
              <View style={styles.reviewItemCard}>
                <View style={styles.reviewItemHeader}>
                  <View style={styles.reviewerInfo}>
                    <Text style={styles.reviewerName}>Ananya R.</Text>
                    <View style={styles.verifiedBuyerTag}>
                      <Text style={styles.verifiedBuyerText}>✓ Verified Buyer</Text>
                    </View>
                  </View>
                  <Text style={styles.reviewDate}>2 days ago</Text>
                </View>
                <Text style={styles.reviewComment}>
                  "Excellent quality product with great fitting and finish. Completely worth the purchase!"
                </Text>
                <View style={styles.helpfulRow}>
                  <Text style={styles.helpfulPrompt}>Was this helpful?</Text>
                  <TouchableOpacity
                    style={[styles.voteBtn, helpfulVote === 'yes' && styles.voteBtnActive]}
                    onPress={() => setHelpfulVote(helpfulVote === 'yes' ? null : 'yes')}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.voteBtnText, helpfulVote === 'yes' && styles.voteBtnTextActive]}>
                      👍 Yes (14)
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.voteBtn, helpfulVote === 'no' && styles.voteBtnActive]}
                    onPress={() => setHelpfulVote(helpfulVote === 'no' ? null : 'no')}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.voteBtnText, helpfulVote === 'no' && styles.voteBtnTextActive]}>
                      👎 No (1)
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Recommendation Rail (Similar Products You'll Love) */}
              <View style={styles.similarSection}>
                <View style={styles.similarHeaderRow}>
                  <Text style={styles.similarHeading}>Similar Products You'll Love</Text>
                  <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'all' })}>
                    <Text style={styles.viewAllSimilar}>View All →</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.similarScroll}
                >
                  {similarProducts.map((sim) => (
                    <TouchableOpacity
                      key={sim.id}
                      style={styles.similarCard}
                      activeOpacity={0.88}
                      onPress={() => handleSimilarProductPress(sim)}
                    >
                      <View style={styles.similarImageWrap}>
                        <Image source={{ uri: sim.image }} style={styles.similarImage} />
                      </View>
                      <Text style={styles.similarBrand} numberOfLines={1}>{sim.brand}</Text>
                      <Text style={styles.similarTitle} numberOfLines={1}>{sim.title}</Text>
                      <Text style={styles.similarPrice}>₹{sim.price.toLocaleString('en-IN')}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            <View style={{ height: 40 }} />
          </View>
        </ScrollView>

        {/* 5. 🛒 FIXED / STABLE FLOATING BOTTOM ACTION BAR (PINNED TO SCREEN BOTTOM) */}
        <View style={styles.bottomFixedBar}>
          {/* CI Points Earned (No Price) */}
          <View style={styles.pointsEarnedBlock}>
            <View style={styles.purplePulseDot} />
            <View style={styles.pointsTextBlock}>
              <Text style={styles.livePointsValue}>+{ciPts} Pts</Text>
              <Text style={styles.pointsSubLabel}>EARNED ON PURCHASE</Text>
            </View>
          </View>

          {/* Add to Cart Primary Dark CTA Button */}
          {isAddedToBag ? (
            <TouchableOpacity
              style={styles.addedToBagBtn}
              activeOpacity={0.88}
              onPress={() => onNavigate?.('cart')}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8}>
                <Polyline points="20 6 9 17 4 12" />
              </Svg>
              <Text style={styles.addedToBagText}>Added to Bag • View Cart</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.addToBagCTA}
              activeOpacity={0.92}
              onPress={handleAddToCart}
            >
              <Text style={styles.addToBagCTAText}>Add to Bag</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── CUSTOM SHARE PRIVILEGE PRODUCT MODAL (Exact match to Screens.html) ── */}
      <MallShareModal
        visible={isShareModalOpen}
        product={product}
        onClose={() => setIsShareModalOpen(false)}
      />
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
    backgroundColor: '#f5f6fa',
  },
  contentWrap: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  mainScroll: {
    flex: 1,
    backgroundColor: '#f3f4f8',
  },

  /* ── HERO SECTION ── */
  heroSection: {
    width: '100%',
    height: 320,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  heroTopBar: {
    position: 'absolute',
    top: 14,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 30,
  },
  heroTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  floatingGlassBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  orbitRingAccentWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.4,
  },
  orbitRing: {
    width: 300,
    height: 150,
    borderRadius: 150,
    borderWidth: 2,
    borderColor: 'rgba(192, 132, 252, 0.4)',
    transform: [{ rotate: '-12deg' }],
  },
  heroImage: {
    width: '75%',
    height: '75%',
    zIndex: 10,
  },
  heroDotsWrap: {
    position: 'absolute',
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 20,
  },
  heroDotActive: {
    width: 16,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0f172a',
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#cbd5e1',
  },

  /* ── BOTTOM SHEET CANVAS ── */
  bottomSheetCanvas: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 22,
    paddingTop: 24,
    marginTop: -8,
    gap: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.06,
    shadowRadius: 32,
    elevation: 6,
  },
  coreInfoSection: {
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBadge: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
    backgroundColor: '#f3e8ff',
  },
  brandBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#7e22ce',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  multiplierBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 14,
    backgroundColor: '#fef3c7',
  },
  multiplierBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#92400e',
  },
  productTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  priceRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
  },
  pointsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7c3aed',
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  starIcon: {
    color: '#f59e0b',
    fontSize: 12,
  },
  ratingScore: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1e293b',
  },
  reviewsCount: {
    fontSize: 11,
    color: '#94a3b8',
  },
  descriptionSection: {
    paddingTop: 2,
  },
  descriptionText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  sizeSection: {
    gap: 10,
    paddingTop: 2,
  },
  sizeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sizeHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  sizeGuideLink: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7c3aed',
    textDecorationLine: 'underline',
  },
  sizesRow: {
    gap: 8,
    paddingVertical: 2,
  },
  sizeBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeBtnSelected: {
    backgroundColor: '#09090b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  sizeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  sizeBtnTextSelected: {
    color: '#ffffff',
  },

  /* ── 3 TRUST BADGES ── */
  trustBadgesGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
    marginVertical: 4,
  },
  trustBadgeItem: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    gap: 2,
  },
  trustIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  trustTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  trustSubtitle: {
    fontSize: 9.5,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
  },

  /* ── RATINGS & REVIEWS ── */
  ratingsSection: {
    gap: 12,
  },
  ratingsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingsHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  ratingsSubCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  ratingScoreCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  scoreLeft: {
    alignItems: 'center',
    paddingRight: 14,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
  },
  bigScoreText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    lineHeight: 34,
  },
  fiveStars: {
    color: '#f59e0b',
    fontSize: 12,
    marginVertical: 3,
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
  },
  barsRight: {
    flex: 1,
    gap: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    width: 20,
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: 3,
  },
  barPercent: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    width: 32,
    textAlign: 'right',
  },
  reviewItemCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    gap: 6,
  },
  reviewItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewerName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  verifiedBuyerTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#d1fae5',
  },
  verifiedBuyerText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#047857',
  },
  reviewDate: {
    fontSize: 11,
    color: '#94a3b8',
  },
  reviewComment: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
  },
  helpfulRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 4,
  },
  helpfulPrompt: {
    fontSize: 11,
    color: '#64748b',
  },
  voteBtn: {
    paddingVertical: 2,
  },
  voteBtnActive: {
    opacity: 0.9,
  },
  voteBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  voteBtnTextActive: {
    color: '#7c3aed',
    fontWeight: '700',
  },

  /* ── SIMILAR PRODUCTS ── */
  similarSection: {
    gap: 10,
    paddingTop: 12,
  },
  similarHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  similarHeading: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  viewAllSimilar: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7c3aed',
  },
  similarScroll: {
    gap: 10,
    paddingBottom: 4,
  },
  similarCard: {
    width: 145,
    borderRadius: 16,
    backgroundColor: 'rgba(241, 245, 249, 0.9)',
    padding: 10,
    justifyContent: 'space-between',
  },
  similarImageWrap: {
    width: '100%',
    height: 95,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    marginBottom: 6,
  },
  similarImage: {
    width: '100%',
    height: '100%',
  },
  similarBrand: {
    fontSize: 9,
    fontWeight: '800',
    color: '#7c3aed',
    textTransform: 'uppercase',
  },
  similarTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 1,
  },
  similarPrice: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0f172a',
    marginTop: 4,
  },

  /* ── FIXED BOTTOM ACTION BAR ── */
  bottomFixedBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 12,
  },
  pointsEarnedBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  purplePulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7c3aed',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 3,
  },
  pointsTextBlock: {
    flexDirection: 'column',
  },
  livePointsValue: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#7c3aed',
    lineHeight: 18,
  },
  pointsSubLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  addToBagCTA: {
    height: 44,
    paddingHorizontal: 24,
    borderRadius: 22,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  addToBagCTAText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  addedToBagBtn: {
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 22,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addedToBagText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  bagBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  bagBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
});
