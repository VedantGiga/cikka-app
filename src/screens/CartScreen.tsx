import { useRouter } from 'expo-router';
import { CachedImage as Image } from '../components/ui/CachedImage';
import { useRewardsConfig } from '@/services/rewardsConfig';
import { CartItem, useCart } from '@/context/CartContext';
import { useWallet } from '@/context/WalletContext';
import {
  getCIPointsForPrice,
  getRedemptionPointsForPrice,
  isSpecialSellerBrand,
  isSpecialSellerProduct,
  type MallProduct,
} from '@/data/mallCatalog';
import { useMallProducts } from '@/hooks/useMallProducts';
import { useMallQuote } from '@/hooks/useMallQuote';
import { getSimilarProductsForCart } from '@/utils/similarProducts';
import {
  buildQuoteItems,
  formatRupees,
  isDbProductId,
  NOT_PURCHASABLE_MESSAGE,
  QuoteRequest,
  resolveVariantId,
} from '@/services/mallPricing';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAddress } from '@/context/AddressContext';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

import { hitSlopFor } from '@/constants/touch';

export interface CartScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export type CartItemType = CartItem;

export default function CartScreen({ onNavigate, onBack, data }: CartScreenProps) {
  const rewardsConfig = useRewardsConfig(); // re-render when the dashboard publishes new reward settings
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { cartItems, addToCart, isInCart, updateQuantity, removeFromCart, clearCart } = useCart();
  const { wallet, refreshWallet } = useWallet();
  const { products: catalogProducts } = useMallProducts({ autoFetch: true });

  const [applyCashback, setApplyCashback] = useState(false);
  // Only standard delivery is offered.
  const deliveryOption = 'standard' as const;

  const similarProducts = React.useMemo(
    () => getSimilarProductsForCart(cartItems, catalogProducts, Math.min(12, Math.max(8, cartItems.length * 4))),
    [cartItems, catalogProducts]
  );

  const handleOpenSimilarProduct = (sim: MallProduct, simIsSpecial: boolean) => {
    onNavigate?.('mall-product', {
      id: sim.id,
      product: JSON.stringify(sim),
      bgColor: simIsSpecial ? '#DBEAFE' : '#ffffff',
    });
  };

  const handleAddSimilarToCart = (sim: MallProduct) => {
    const sizeVariant = sim.variants?.find((v) => v.typeName?.trim().toLowerCase() === 'size');
    const colorVariant = sim.variants?.find((v) => /colou?r/i.test(v.typeName || ''));
    const defaultSize =
      (sim.sizes && sim.sizes.length > 0 ? sim.sizes[0] : undefined) ||
      sizeVariant?.value ||
      (!colorVariant && sim.variants && sim.variants.length > 0 ? sim.variants[0]?.value : undefined);
    const defaultColor =
      (sim.colors && sim.colors.length > 0 ? sim.colors[0] : undefined) ||
      colorVariant?.value;
    addToCart(sim, 1, defaultSize, defaultColor);
  };

  React.useEffect(() => {
    refreshWallet().catch(() => { });
  }, [refreshWallet]);

  // Spendable cashback = MAIN account cash (the server reads it itself; the quote ignores client values).
  const realCashbackBalance = Math.max(0, wallet?.mainCashRupees ?? 0);
  const walletOnlyCashback = Math.max(0, wallet?.cashRupees ?? 0);
  const maxUsableCashback = Math.min(200, Math.floor(realCashbackBalance));
  const hasCashback = realCashbackBalance > 0;

  const userCiPoints = Math.max(0, Math.floor(wallet?.ciPoints ?? 0));
  const primaryCartItem = cartItems.length > 0 ? cartItems[0] : null;
  const totalRedemptionPts = React.useMemo(() => {
    return (cartItems || []).reduce((sum, ci) => {
      const unitPrice = Number(ci.product?.price || 0);
      const special = isSpecialSellerProduct(ci.product) || isSpecialSellerBrand(ci.product?.brand);
      return sum + getRedemptionPointsForPrice(unitPrice, special) * (ci.qty || 1);
    }, 0);
  }, [cartItems]);
  const allCartItemsRedeemable =
    cartItems.length > 0 &&
    cartItems.every((ci) => isDbProductId(ci.product?.id) && Number(ci.product?.price || 0) > 0) &&
    totalRedemptionPts > 0;
  const canRedeemCartWithPoints = allCartItemsRedeemable && userCiPoints >= totalRedemptionPts;
  const ciPointsShortfall = Math.max(0, totalRedemptionPts - userCiPoints);

  const handleRedeemWithCiPoints = () => {
    if (!canRedeemCartWithPoints || !primaryCartItem?.product) return;
    const rewardItems = cartItems.map((ci) => {
      const prod = ci.product;
      const qty = Math.max(1, ci.qty || 1);
      const special = isSpecialSellerProduct(prod) || isSpecialSellerBrand(prod.brand);
      const unitPts = getRedemptionPointsForPrice(Number(prod.price || 0), special);
      return {
        id: prod.id,
        title: prod.title,
        brand: prod.brand,
        cat: prod.category || 'Cikka Mall',
        price: Number(prod.price || 0),
        value: Number(prod.price || 0) * qty,
        qty,
        pts: `${(unitPts * qty).toLocaleString('en-IN')} pts`,
        ptsNum: unitPts * qty,
        unitPts,
        image: prod.image || '',
        images: (prod as any).images || (prod.image ? [prod.image] : []),
        variants: (prod as any).variants,
        selectedSize: ci.size,
        selectedColor: ci.color,
        isSpecialSeller: special,
      };
    });
    onNavigate?.('reward-checkout', {
      item: JSON.stringify(rewardItems[0]),
      items: JSON.stringify(rewardItems),
      totalPts: totalRedemptionPts,
      fromMall: 'true',
    });
  };

  // Auto-disable if balance is 0
  React.useEffect(() => {
    if (!hasCashback && applyCashback) {
      setApplyCashback(false);
    }
  }, [hasCashback, applyCashback]);

  const handleUpdateQty = (index: number, diff: number) => {
    updateQuantity(index, diff);
  };

  const handleRemoveItem = (index: number) => {
    removeFromCart(index);
  };

  const handleClearAll = () => {
    clearCart();
  };

  // ── SERVER PRICING: POST /mall/quote on every cart / delivery / cashback change ──
  const pricingLines = React.useMemo(
    () =>
      cartItems.map((item) => ({
        productId: item.product?.id,
        variantId: item.variantId || resolveVariantId(item.product, item.size, item.color),
        qty: item.qty,
        price: item.product?.price,
        name: item.product?.title,
      })),
    [cartItems]
  );
  const { items: quoteItems, blocked: blockedItems } = React.useMemo(() => buildQuoteItems(pricingLines), [pricingLines]);
  const { addresses: savedAddresses } = useAddress();
  const defaultPincode = (savedAddresses.find((a) => a.isDefault) || savedAddresses[0])?.pincode || null;
  const quoteRequest = React.useMemo<QuoteRequest | null>(
    () =>
      quoteItems.length > 0 && blockedItems.length === 0
        ? {
            items: quoteItems,
            deliveryOption,
            useCashback: applyCashback && hasCashback,
            pincode: defaultPincode,
          }
        : null,
    [quoteItems, blockedItems.length, deliveryOption, applyCashback, hasCashback, defaultPincode]
  );
  const { quote, loading: quoteLoading, stale: quoteStale, error: quoteError, errorCode, refresh } = useMallQuote(quoteRequest);

  // Line totals by product/variant from the quote (the listed price is only a fallback label)
  const lineTotalFor = (item: CartItem): number | null => {
    if (!quote || quoteStale) return null;
    const variantId = item.variantId || resolveVariantId(item.product, item.size, item.color) || null;
    const line = quote.lines.find(
      (l) => l.product_id === item.product?.id && (l.variant_id || null) === variantId
    );
    return line ? line.line_total : null;
  };

  // Display-only estimate of CI Points earned (not used for any amount charged)
  const isCartSpecial = React.useMemo(() => {
    return (cartItems || []).some(
      (ci) =>
        isSpecialSellerProduct(ci.product) ||
        isSpecialSellerBrand(ci.product?.brand) ||
        String(ci.product?.title || '').toLowerCase().includes('aeraa')
    );
  }, [cartItems]);

  // CI Points one cart line earns: same formula as the total below, so the lines always add up to it.
  const ciPtsForItem = (item: any): number => {
    const prod: any = item.product || item;
    const itemSpecial = Boolean(prod?.isSpecialSeller || isSpecialSellerProduct(prod) || isSpecialSellerBrand(prod?.brand));
    return Number(String(getCIPointsForPrice(Number(prod?.price ?? 0), item.qty, itemSpecial)).replace(/,/g, '')) || 0;
  };

  const ciPtsEarned = React.useMemo(() => {
    const totalPts = cartItems.reduce((sum, item) => {
      const prod: any = item.product || item;
      const itemSpecial = Boolean(
        prod?.isSpecialSeller || isSpecialSellerProduct(prod) || isSpecialSellerBrand(prod?.brand)
      );
      const price = Number(prod?.price ?? 0);
      const pts = Number(String(getCIPointsForPrice(price, item.qty, itemSpecial)).replace(/,/g, '')) || 0;
      return sum + pts;
    }, 0);
    return totalPts.toLocaleString('en-IN');
  }, [cartItems, rewardsConfig]);
  const canCheckout = !!quote && !quoteStale && blockedItems.length === 0;

  const handleProceedToCheckout = () => {
    if (!canCheckout || !quote) return;
    onNavigate?.('mall-checkout', {
      cartItems: JSON.stringify(cartItems),
      deliveryOption,
      deliveryMode: deliveryOption,
      applyCashback,
      isSpecial: isCartSpecial,
      // Shown instantly on checkout, which asks the server for a fresh quote anyway
      quote: JSON.stringify(quote),
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f3f4f8" />
      <View style={styles.safeAreaTop} />

      {/* Top Header */}
      <View style={styles.headerBar}>
        <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(36)} style={styles.backBtn} activeOpacity={0.75} onPress={onBack}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cart &amp; Checkout</Text>
        <View style={{ width: 36 }} />
      </View>

      {cartItems.length === 0 ? (
        /* ── EMPTY CART STATE (EXACT MATCH FROM HTML) ── */
        <View style={styles.emptyContainer}>
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Svg width={28} height={28} fill="none" stroke="#64748b" strokeWidth={2} viewBox="0 0 24 24">
                <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <Line x1="3" y1="6" x2="21" y2="6" />
                <Path d="M16 10a4 4 0 0 1-8 0" />
              </Svg>
            </View>
            <Text style={styles.emptyTitle}>Your Shopping Bag is Empty</Text>
            <Text style={styles.emptySubText}>
              Explore Cikka Mall luxury boutique and earn high-yield Cikka Points on every purchase.
            </Text>
            <TouchableOpacity
              style={styles.emptyCTAButton}
              activeOpacity={0.9}
              onPress={() => onNavigate?.('mall')}
            >
              <Text style={styles.emptyCTAButtonText}>Explore Cikka Mall →</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* ── SCROLLABLE CART BODY ── */
        <View style={styles.contentWrap}>
          <ScrollView style={styles.mainScroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Delivery Option Cards (No frame / border, right-side button only on selected option) */}
            <View style={styles.deliveryCardsGap}>
              {/* Standard Delivery */}
              <TouchableOpacity
                style={styles.delOptionCleanCard}
                disabled
                activeOpacity={0.88}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.delOptionTitle}>Standard Delivery (FREE)</Text>
                  <Text style={styles.delOptionSub}>Delivered in 4–5 days (up to 6 in rare cases)</Text>
                </View>
                <View style={styles.delOptionRightGroup}>
                  <Text style={styles.freeBadge}>FREE</Text>
                </View>
              </TouchableOpacity>

            </View>

            {/* Section Header: Shopping Items & Clear All */}
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Shopping Items ({cartItems.length})</Text>

              <TouchableOpacity activeOpacity={0.7} onPress={handleClearAll}>
                <Text style={styles.clearAllBtn}>Clear All</Text>
              </TouchableOpacity>
            </View>

            {/* Cart Items List */}
            <View style={styles.itemsListWrap}>
              {cartItems.map((item, idx) => (
                <View key={item.product.id + idx} style={styles.itemCard}>
                  <Image source={{ uri: item.product.image }} style={styles.itemImage} resizeMode="cover" />
                  <View style={styles.itemDetails}>
                    <View style={styles.itemTopRow}>
                      <Text style={styles.itemBrand}>{item.product.brand}</Text>
                      <TouchableOpacity accessibilityLabel="Remove" activeOpacity={0.7} onPress={() => handleRemoveItem(idx)}>
                        <Svg width={16} height={16} fill="none" stroke="#94a3b8" strokeWidth={2} viewBox="0 0 24 24">
                          <Polyline points="3 6 5 6 21 6" />
                          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </Svg>
                      </TouchableOpacity>
                    </View>

                    <Text style={styles.itemTitle} numberOfLines={1}>{item.product.title}</Text>
                    {item.size ? (
                      <View style={styles.itemSizeBadge}>
                        <Text style={styles.itemSizeText}>Size: {item.size}</Text>
                      </View>
                    ) : null}

                    {!isDbProductId(item.product?.id) ? (
                      <Text style={styles.itemBlockedText}>Preview item — not available to buy. Remove to continue.</Text>
                    ) : null}

                    <View style={styles.itemBottomRow}>
                      {(() => {
                        const serverTotal = lineTotalFor(item);
                        const pts = ciPtsForItem(item);
                        return (
                          <View style={styles.itemPriceCol}>
                            {serverTotal !== null ? (
                              <Text style={styles.itemPrice}>{formatRupees(serverTotal)}</Text>
                            ) : (
                              // Listed price while the server price loads (label only, never charged)
                              <Text style={[styles.itemPrice, { opacity: 0.45 }]}>
                                {formatRupees((item.product.price || 0) * item.qty)}
                              </Text>
                            )}
                            {pts > 0 ? (
                              <Text style={styles.itemCiInline} numberOfLines={1}>+{pts.toLocaleString('en-IN')} CI</Text>
                            ) : null}
                          </View>
                        );
                      })()}

                      {/* In-Place Quantity Stepper */}
                      <View style={styles.qtyStepper}>
                        <TouchableOpacity style={styles.stepperBtn} activeOpacity={0.7} onPress={() => handleUpdateQty(idx, -1)}>
                          <Text style={styles.stepperBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepperQtyVal}>{item.qty}</Text>
                        <TouchableOpacity style={styles.stepperBtn} activeOpacity={0.7} onPress={() => handleUpdateQty(idx, 1)}>
                          <Text style={styles.stepperBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {/* Points Bonus Rewards Banner */}
            <LinearGradient
              colors={['#581c87', '#1e1b4b', '#020617']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.bonusBanner}
            >
              <View style={styles.bonusBannerLeft}>
                <Text style={styles.bonusBannerTag}>REWARD MULTIPLIER ACTIVE</Text>
                <Text style={styles.bonusBannerMain}>
                  Earn <Text style={{ color: '#fcd34d' }}>+{ciPtsEarned} CI Points</Text>
                </Text>
                <Text style={{ color: 'rgba(255, 255, 255, 0.65)', fontSize: 11, fontWeight: '600', marginTop: 2 }}>
                  Credited to your Rewards Wallet on order confirmation
                </Text>
              </View>
              <View style={styles.sparkleBox}>
                <Text style={{ fontSize: 16 }}>✨</Text>
              </View>
            </LinearGradient>

            {/* Cashback Discount Toggle (Uses real available wallet balance) */}
            <View style={styles.ciPointsToggleCard}>
              <View style={styles.toggleLeft}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Text style={styles.toggleTitle}>Apply Cashback</Text>
                  <View style={styles.cashbackBadge}>
                    <Text style={styles.cashbackBadgeText}>
                      MAX {hasCashback ? formatRupees(maxUsableCashback) : '₹200'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.toggleSub} numberOfLines={1}>
                  {`Available ${hasCashback ? formatRupees(realCashbackBalance) : '₹0'} • Max ₹200 redeem`}
                </Text>
              </View>
              <Switch
                value={applyCashback && hasCashback}
                onValueChange={(val) => {
                  if (val && !hasCashback) return;
                  setApplyCashback(val);
                }}
                disabled={!hasCashback}
                trackColor={{ false: '#e2e8f0', true: '#10b981' }}
                thumbColor="#ffffff"
              />
            </View>

            {/* Redeem with CI Points Card (Same theme as Cashback box) */}
            {totalRedemptionPts > 0 ? (
              <TouchableOpacity
                style={styles.ciPointsToggleCard}
                activeOpacity={canRedeemCartWithPoints ? 0.8 : 1}
                disabled={!canRedeemCartWithPoints}
                onPress={handleRedeemWithCiPoints}
              >
                <View style={styles.toggleLeft}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <Text style={styles.toggleTitle}>Redeem with CI Points</Text>
                    <Text style={{ fontSize: 12, fontWeight: '500', color: '#7c3aed' }}>
                      {totalRedemptionPts.toLocaleString('en-IN')} CI PTS
                    </Text>
                  </View>
                  <Text style={styles.toggleSub}>
                    {canRedeemCartWithPoints
                      ? `You have ${userCiPoints.toLocaleString('en-IN')} CI Points • Tap to redeem & continue`
                      : `You have ${userCiPoints.toLocaleString('en-IN')} CI Points • Need ${ciPointsShortfall.toLocaleString('en-IN')} more`}
                  </Text>
                </View>
                {canRedeemCartWithPoints ? (
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      backgroundColor: '#94a3b8',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginLeft: 8,
                    }}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </View>
                ) : (
                  <View style={{ marginLeft: 8, padding: 6 }}>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </Svg>
                  </View>
                )}
              </TouchableOpacity>
            ) : null}

            {/* Similar Products Suggestion Rail (based on items currently in the cart) */}
            {similarProducts.length > 0 ? (
              <View style={styles.similarSection}>
                <View style={styles.similarHeaderRow}>
                  <Text style={styles.similarSectionTitle}>SIMILAR PRODUCTS</Text>
                </View>

                <ScrollView
                  horizontal
                  style={styles.similarScroll}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.similarScrollContent}
                >
                  {similarProducts.map((sim) => {
                    const simSpecial = Boolean(
                      sim.isSpecialSeller || isSpecialSellerProduct(sim) || isSpecialSellerBrand(sim.brand)
                    );
                    const simPts = getCIPointsForPrice(Number(sim.price || 0), 1, simSpecial);
                    const simCardBg = simSpecial ? '#DBEAFE' : '#EDF3F9';
                    const simInCart = isInCart(sim.id);

                    return (
                      <View key={sim.id} style={styles.similarCardOuter}>
                        <TouchableOpacity
                          style={[styles.similarCard, { backgroundColor: simCardBg }]}
                          activeOpacity={0.88}
                          onPress={() => handleOpenSimilarProduct(sim, simSpecial)}
                        >
                          <View style={styles.similarImageWrap}>
                            <Image source={{ uri: sim.image }} style={styles.similarImage} resizeMode="cover" />
                          </View>

                          <View style={[styles.similarInfoWrap, { backgroundColor: simCardBg }]}>
                            <View style={styles.similarBrandRow}>
                              <Text style={styles.similarBrand} numberOfLines={1}>
                                {sim.brand?.toUpperCase() || 'OFFICIAL'}
                              </Text>
                              <View style={[styles.similarRatingWrap, !(Number((sim as any).reviews) > 0) && { display: 'none' }]}>
                                <Text style={styles.similarStar}>★</Text>
                                <Text style={styles.similarRatingScore}>
                                  {sim.rating ? Number(sim.rating).toFixed(1) : ''}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.similarTitle} numberOfLines={1}>
                              {sim.title}
                            </Text>

                            <View style={styles.similarPriceRow}>
                              <Text style={styles.similarPrice}>
                                ₹{Number(sim.price || 0).toLocaleString('en-IN')}
                              </Text>
                              <View style={styles.similarPointsBadge}>
                                <Text style={styles.similarPointsBadgeText}>+{simPts}</Text>
                              </View>
                            </View>
                          </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.similarAddCartBtn, simInCart && styles.similarAddCartBtnAdded]}
                          activeOpacity={0.82}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityRole="button"
                          accessibilityLabel={`Add ${sim.title} to cart`}
                          onPress={() => handleAddSimilarToCart(sim)}
                        >
                          {simInCart ? (
                            <Svg
                              width={15}
                              height={15}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#FFFFFF"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <Polyline points="20 6 9 17 4 12" />
                            </Svg>
                          ) : (
                            <Svg
                              width={15}
                              height={15}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#0F172A"
                              strokeWidth={2.1}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <Circle cx="9" cy="21" r="1.4" />
                              <Circle cx="20" cy="21" r="1.4" />
                              <Path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                              <Line x1="14.5" y1="9" x2="14.5" y2="13" />
                              <Line x1="12.5" y1="11" x2="16.5" y2="11" />
                            </Svg>
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Bill Breakdown Summary Card (server quote) */}
            <View style={styles.breakdownCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.breakdownHeader}>PAYMENT BREAKDOWN</Text>
                {quoteLoading ? <ActivityIndicator size="small" color="#7c3aed" /> : null}
              </View>

              {blockedItems.length > 0 ? (
                <Text style={styles.quoteErrorText}>{NOT_PURCHASABLE_MESSAGE}</Text>
              ) : quoteError ? (
                <View style={{ gap: 6 }}>
                  <Text style={styles.quoteErrorText}>{quoteError}</Text>
                  {errorCode === 'AUTH_REQUIRED_FOR_CASHBACK' ? (
                    <TouchableOpacity onPress={() => setApplyCashback(false)} activeOpacity={0.8}>
                      <Text style={styles.quoteActionText}>Continue without cashback</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={refresh} activeOpacity={0.8}>
                      <Text style={styles.quoteActionText}>Try again</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : null}

              {quote ? (
                <View style={[{ gap: 10 }, quoteStale && { opacity: 0.5 }]}>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Subtotal</Text>
                    <Text style={styles.breakdownValue}>{formatRupees(quote.subtotal)}</Text>
                  </View>

                  {(quote.mrp_savings || 0) > 0 ? (
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>You save vs MRP (already in price)</Text>
                      <Text style={[styles.breakdownValue, { color: '#059669' }]}>{formatRupees(quote.mrp_savings)}</Text>
                    </View>
                  ) : null}

                  {quote.discounts.cashback > 0 ? (
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownLabel, { color: '#059669' }]}>Cashback Discount</Text>
                      <Text style={[styles.breakdownValue, { color: '#059669' }]}>-{formatRupees(quote.discounts.cashback)}</Text>
                    </View>
                  ) : null}

                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Delivery Charge</Text>
                    <Text
                      style={[
                        styles.breakdownValue,
                        { color: '#059669' },
                      ]}
                    >
                      FREE
                    </Text>
                  </View>

                  {(quote.fees.platform_fee_total || quote.fees.platform_fee) > 0 ? (
                    <View style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Platform fee (incl. 18% GST)</Text>
                      <Text style={styles.breakdownValue}>+{formatRupees(quote.fees.platform_fee_total || quote.fees.platform_fee)}</Text>
                    </View>
                  ) : null}

                  {quote.notes.map((note) => (
                    <Text key={note} style={styles.quoteNoteText}>{note}</Text>
                  ))}
                </View>
              ) : !quoteError && blockedItems.length === 0 ? (
                <Text style={styles.quoteNoteText}>Getting the latest prices…</Text>
              ) : null}
            </View>
          </ScrollView>

          {/* ── FIXED BOTTOM ACTION BAR ── */}
          <View
            style={[
              styles.bottomBar,
              {
                paddingBottom: insets.bottom > 0 ? Math.max(insets.bottom, 10) : 12,
              },
            ]}
          >
            <View style={styles.bottomBarLeft}>
              <Text style={styles.bottomTotalLabel}>{quoteStale ? 'UPDATING…' : 'TOTAL PAYABLE'}</Text>
              <Text style={[styles.bottomTotalValue, quoteStale && { opacity: 0.45 }]}>
                {quote ? formatRupees(quote.total) : '—'}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.checkoutBtn, !canCheckout && { opacity: 0.5 }]}
              activeOpacity={0.9}
              onPress={handleProceedToCheckout}
              disabled={!canCheckout}
            >
              <Text style={styles.checkoutBtnText}>Proceed to Checkout →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  itemBlockedText: {
    fontSize: 11,
    color: '#b91c1c',
    fontWeight: '600',
    marginTop: 2,
  },
  quoteErrorText: {
    fontSize: 12,
    color: '#b91c1c',
    fontWeight: '600',
  },
  quoteActionText: {
    fontSize: 12,
    color: '#7c3aed',
    fontWeight: '800',
  },
  quoteNoteText: {
    fontSize: 11,
    color: '#64748b',
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f8',
  },
  safeAreaTop: {
    height: Platform.OS === 'ios' ? 46 : StatusBar.currentHeight || 24,
    backgroundColor: '#f3f4f8',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#f3f4f8',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
  },
  contentWrap: {
    flex: 1,
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 20,
    gap: 14,
  },

  /* ── EMPTY STATE ── */
  emptyContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  emptyCard: {
    paddingVertical: 42,
    paddingHorizontal: 20,
    borderRadius: 28,
    backgroundColor: 'rgba(248, 250, 252, 0.95)',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    gap: 12,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(226, 232, 240, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#09090b',
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 18,
  },
  emptyCTAButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#09090b',
  },
  emptyCTAButtonText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '800',
  },

  /* ── ACTIVE CART LIST ── */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#09090b',
  },
  clearAllBtn: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#f43f5e',
  },
  deliveryToggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E2E8F0',
    borderRadius: 20,
    padding: 2.5,
  },
  deliveryToggleBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deliveryToggleBtnActiveStandard: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  deliveryToggleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
  },
  deliveryToggleTextActiveStandard: {
    color: '#059669',
    fontWeight: '800',
  },
  deliveryCardsGap: {
    gap: 10,
    marginTop: 4,
    marginBottom: 6,
  },
  delOptionCleanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  delOptionRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cashbackBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#e4e4e7',
  },
  cashbackBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: 0.5,
  },
  delOptionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  delOptionActive: {
    borderWidth: 2,
    borderColor: '#7c3aed',
    backgroundColor: 'rgba(245, 243, 255, 0.75)',
  },
  delOptionInactive: {
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  delOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#09090b',
  },
  delOptionSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 3,
  },
  freeBadge: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },
  itemsListWrap: {
    gap: 10,
  },
  itemCard: {
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  itemDetails: {
    flex: 1,
    gap: 2,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemBrand: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#7c3aed',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  itemPriceCol: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  itemCiInline: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7c3aed',
    letterSpacing: 0.1,
  },
  itemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  itemPrice: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#0f172a',
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 2,
  },
  stepperBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  stepperBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
  stepperQtyVal: {
    width: 24,
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0f172a',
  },

  /* ── BONUS BANNER ── */
  bonusBanner: {
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.3)',
  },
  bonusBannerLeft: {
    gap: 3,
  },
  bonusBannerTag: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#d8b4fe',
    letterSpacing: 1.2,
  },
  bonusBannerMain: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  sparkleBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(168, 85, 247, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── CI POINTS TOGGLE ── */
  ciPointsToggleCard: {
    borderRadius: 18,
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#f3e8ff',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleLeft: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  toggleSub: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },

  /* ── BREAKDOWN SUMMARY ── */
  breakdownCard: {
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  breakdownHeader: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  breakdownLabel: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  breakdownValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 2,
  },
  breakdownFinalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  finalLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0f172a',
  },
  finalValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
  },

  /* ── BOTTOM ACTION BAR ── */
  bottomBar: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.9)',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
  },
  bottomBarLeft: {
    gap: 1,
  },
  bottomTotalLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
  },
  bottomTotalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  checkoutBtn: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  checkoutBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  itemSizeBadge: {
    backgroundColor: '#f1f5f9',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 2,
    marginBottom: 4,
  },
  itemSizeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },

  /* ── SIMILAR PRODUCTS RAIL (Exact Cikka Mall Product Card Design) ── */
  similarSection: {
    marginHorizontal: -16,
    backgroundColor: '#e8ecf2',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.85)',
    paddingVertical: 14,
    gap: 10,
  },
  similarHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  similarSectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.8,
  },
  similarScroll: {
    width: '100%',
  },
  similarScrollContent: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 2,
  },
  similarCardOuter: {
    width: 158,
    position: 'relative',
  },
  similarCard: {
    width: '100%',
    borderRadius: 21,
    backgroundColor: '#EDF3F9',
    overflow: 'hidden',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  similarImageWrap: {
    width: '100%',
    height: 148,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
  },
  similarImage: {
    width: '100%',
    height: '100%',
  },
  similarAddCartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 25,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
  },
  similarAddCartBtnAdded: {
    backgroundColor: '#10B981',
  },
  similarInfoWrap: {
    backgroundColor: '#EDF3F9',
    paddingHorizontal: 11,
    paddingTop: 9,
    paddingBottom: 12,
  },
  similarBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  similarBrand: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    flex: 1,
  },
  similarRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  similarStar: {
    color: '#F59E0B',
    fontSize: 11,
  },
  similarRatingScore: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#334155',
  },
  similarTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    lineHeight: 17,
  },
  similarPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  similarPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  similarPointsBadge: {
    backgroundColor: 'transparent',
  },
  similarPointsBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#9333EA',
  },
});
