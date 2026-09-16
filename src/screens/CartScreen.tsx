import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Image, Switch, Modal, Animated, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { CikkaIcon } from '@/components/CikkaComponents';
import { getCartItems, addToCart, updateCartQty, removeFromCart, CartItem } from '@/utils/cartHelper';

export interface CartScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function CartScreen({ onNavigate, onBack, data }: CartScreenProps) {
  const parseProductToCartItem = (raw: any) => {
    let p = raw;
    if (typeof p === 'string') {
      try {
        p = JSON.parse(p);
      } catch (e) {
        p = { name: raw };
      }
    }
    if (!p || typeof p !== 'object' || p === '[object Object]') {
      p = data;
    }

    const name = p?.name || p?.productName || data?.name || (typeof data?.addedProduct === 'string' && !data?.addedProduct.startsWith('{') ? data.addedProduct : undefined);
    if (!name && !data?.name && !p?.price) {
      return null;
    }

    const finalName = name || 'Cikka Mall Product';
    const priceVal = p?.price || data?.price || '3990';
    const numPrice = p?.rawPrice || parseInt(String(priceVal).replace(/[^0-9]/g, ''), 10) || 3990;
    const brand = p?.brand || data?.brand || 'Cikka Mall';
    const image = p?.image || p?.heroImage || data?.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&q=80';
    const pincode = p?.pincode || data?.pincode || '122008';
    const id = p?.id || (finalName ? String(finalName).toLowerCase().replace(/\s+/g, '-') : `item-${Date.now()}`);

    return {
      id,
      name: finalName,
      sub: `${brand} • Pickup ${pincode}`,
      price: numPrice,
      qty: 1,
      image,
      pincode,
    };
  };

  const [items, setItems] = useState<any[]>(() => {
    if (data?.cartItems && Array.isArray(data.cartItems)) {
      return data.cartItems;
    }
    if (data?.items && Array.isArray(data.items)) {
      return data.items;
    }
    if (data?.addedProduct) {
      const item = parseProductToCartItem(data.addedProduct);
      return item ? [item] : [];
    }
    return [];
  });

  // Sync with persistent cart storage on mount and when new product is added
  useEffect(() => {
    const syncCart = async () => {
      let stored = await getCartItems();
      if (data?.cartItems && Array.isArray(data.cartItems) && data.cartItems.length > 0) {
        setItems(data.cartItems);
        return;
      }
      if (data?.addedProduct || data?.name) {
        const rawObj = data?.addedProduct || data;
        const parsed = typeof rawObj === 'string' ? JSON.parse(rawObj) : rawObj;
        stored = await addToCart(parsed);
      }
      setItems(stored);
    };

    syncCart();
  }, [data?.addedProduct, data?.name, data?.cartItems]);

  const [redeemCashback, setRedeemCashback] = useState(true);

  // Delivery option state
  const [deliveryMode, setDeliveryMode] = useState<'standard' | 'express'>('standard');
  const [deliverySheetVisible, setDeliverySheetVisible] = useState(false);
  const deliverySheetAnim = useRef(new Animated.Value(500)).current;

  const openDeliverySheet = () => {
    setDeliverySheetVisible(true);
    Animated.spring(deliverySheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeDeliverySheet = () => {
    Animated.timing(deliverySheetAnim, {
      toValue: 500,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setDeliverySheetVisible(false));
  };

  const selectDelivery = (mode: 'standard' | 'express') => {
    setDeliveryMode(mode);
    closeDeliverySheet();
  };

  // Coupon modal state
  const [couponSheetVisible, setCouponSheetVisible] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; pts: string } | null>(null);
  const couponSheetAnim = useRef(new Animated.Value(600)).current;

  const openCouponSheet = () => {
    setCouponSheetVisible(true);
    Animated.spring(couponSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeCouponSheet = () => {
    Animated.timing(couponSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setCouponSheetVisible(false));
  };

  const handleApplyCoupon = (coupon: { code: string; discount: number; pts: string }) => {
    setAppliedCoupon(coupon);
    closeCouponSheet();
  };

  // Item quantity handlers
  const handleUpdateQty = async (id: string, delta: number) => {
    const updated = await updateCartQty(id, delta);
    setItems(updated);
  };

  const handleRemoveItem = async (id: string) => {
    const updated = await removeFromCart(id);
    setItems(updated);
  };

  const deliveryFee = deliveryMode === 'express' ? 50 : 0;
  const itemTotal = items.reduce((acc, item) => acc + item.price * item.qty, 0);
  const totalCount = items.reduce((acc, item) => acc + item.qty, 0);
  const cashbackDiscount = redeemCashback ? 200 : 0;
  const couponDiscount = appliedCoupon ? appliedCoupon.discount : 500;
  const discount = items.length > 0 ? cashbackDiscount + couponDiscount : 0;
  const grandTotal = Math.max(0, itemTotal + deliveryFee - discount);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {items.length === 0 ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: 24 }}>
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(167, 139, 250, 0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <CikkaIcon name="ShoppingBag" color="#A78BFA" size={36} />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#fff', marginBottom: 8, textAlign: 'center' }}>Your Cart is Empty</Text>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.6)', textAlign: 'center', marginBottom: 28, lineHeight: 20 }}>
              Looks like you haven't added any products yet. Explore Cikka Mall for top deals and rewards!
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: '#7C3AED', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 14 }}
              onPress={() => onNavigate?.('mall')}
              activeOpacity={0.85}
            >
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Explore Cikka Mall</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* ── Delivery Info Card ── */}
            <View style={styles.deliveryCard}>
              <View style={styles.deliveryIconWrap}>
                <CikkaIcon name="Clock" color="#A78BFA" size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.deliveryTitle}>
                  {deliveryMode === 'standard' ? 'Delivery in 4-5 Days' : 'Express Delivery (In 2 Days)'}
                </Text>
                <Text style={styles.deliverySub}>Delivery at Home • Pickup {items[0]?.pincode || '122008'}</Text>
              </View>
              <TouchableOpacity onPress={openDeliverySheet} activeOpacity={0.7}>
                <Text style={styles.changeText}>Change</Text>
              </TouchableOpacity>
            </View>

            {/* ── Items List ── */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionLabel}>ITEMS ({totalCount})</Text>

              {items.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <View style={styles.divider} />}
                  <View style={styles.itemRow}>
                    <Image source={{ uri: item.image }} style={styles.itemImg} />
                    <View style={styles.itemMeta}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemSub}>{item.sub}</Text>
                      <Text style={styles.itemPrice}>₹{item.price.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={styles.qtyBox}>
                        <TouchableOpacity
                          onPress={() => handleUpdateQty(item.id, -1)}
                          style={styles.qtyBtn}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.qtyBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.qtyText}>{item.qty}</Text>
                        <TouchableOpacity
                          onPress={() => handleUpdateQty(item.id, 1)}
                          style={styles.qtyBtn}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.qtyBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        onPress={() => handleRemoveItem(item.id)}
                        style={{ padding: 6, borderRadius: 8, backgroundColor: 'rgba(248, 113, 113, 0.12)' }}
                        activeOpacity={0.7}
                      >
                        <CikkaIcon name="Trash2" color="#F87171" size={16} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </React.Fragment>
              ))}
            </View>

        {/* ── Offers & Savings ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>OFFERS & SAVINGS</Text>

          {/* Redeem Cashback Toggle */}
          <LinearGradient colors={['rgba(34,197,94,0.2)', 'rgba(34,197,94,0.08)']} style={styles.redeemBanner}>
            <View style={styles.redeemIconWrap}>
              <CikkaIcon name="Wallet" color="#4ADE80" size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.redeemTitle}>Redeem Cashback</Text>
              <Text style={styles.redeemSub}>Use up to ₹200 cashback</Text>
            </View>
            <Switch
              value={redeemCashback}
              onValueChange={setRedeemCashback}
              trackColor={{ false: 'rgba(255,255,255,0.15)', true: '#22C55E' }}
              thumbColor="#fff"
            />
          </LinearGradient>

          {/* Coupon Row */}
          <TouchableOpacity style={styles.couponRow} onPress={openCouponSheet} activeOpacity={0.8}>
            <View style={styles.couponLeft}>
              <CikkaIcon name="Tag" color="#A78BFA" size={18} />
              <Text style={styles.couponText}>
                {appliedCoupon ? `Coupon Applied (${appliedCoupon.code})` : 'Apply Coupon'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {appliedCoupon && (
                <Text style={styles.appliedBadge}>-₹{appliedCoupon.discount}</Text>
              )}
              <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.3)" size={16} />
            </View>
          </TouchableOpacity>
        </View>

        {/* ── Bill Details ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>BILL DETAILS</Text>

          <View style={styles.billRow}>
            <Text style={styles.billText}>Item Total</Text>
            <Text style={styles.billValue}>₹{itemTotal.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.billRow}>
            <Text style={styles.billText}>Delivery Fee</Text>
            <Text style={[styles.billValue, { color: '#4ADE80' }]}>Free</Text>
          </View>

          {discount > 0 && (
            <View style={styles.billRow}>
              <Text style={styles.billText}>Discount</Text>
              <Text style={[styles.billValue, { color: '#4ADE80' }]}>-₹{discount}</Text>
            </View>
          )}

          <View style={styles.dividerDashed} />

          <View style={styles.billRowGrand}>
            <Text style={styles.grandText}>Grand Total</Text>
            <Text style={styles.grandValue}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>
        </>
        )}
      </ScrollView>

      {/* ── Bottom Sticky Pay Bar ── */}
      {items.length > 0 && (
        <View style={styles.bottomBar}>
          <View style={styles.bottomSavingsRow}>
            <View>
              <Text style={styles.savingsLabel}>Total Savings</Text>
              <Text style={styles.savingsVal}>₹{discount}.00</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.toPayLabel}>To Pay</Text>
              <Text style={styles.toPayVal}>₹{grandTotal.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={() => onNavigate?.('mall-checkout', { grandTotal, items, deliveryMode })}
            activeOpacity={0.85}
          >
            <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
            <CikkaIcon name="ArrowRight" color="#fff" size={18} />
          </TouchableOpacity>
        </View>
      )}

      {/* ── DELIVERY OPTIONS BOTTOM SHEET MODAL ── */}
      <Modal
        visible={deliverySheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeDeliverySheet}
      >
        <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closeDeliverySheet} />

        <Animated.View style={[styles.deliverySheet, { transform: [{ translateY: deliverySheetAnim }] }]}>
          <LinearGradient
            colors={['#231C33', '#161222', '#0A0713']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Handle bar */}
          <View style={styles.sheetHandle} />

          <Text style={styles.deliverySheetTitle}>Delivery Options</Text>

          {/* Option 1: Standard */}
          <TouchableOpacity
            style={[styles.optionCard, deliveryMode === 'standard' && styles.optionCardActive]}
            onPress={() => selectDelivery('standard')}
            activeOpacity={0.85}
          >
            <View style={styles.optionIconBox}>
              <CikkaIcon name="Package" color="#fff" size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionTitle}>Standard</Text>
              <Text style={styles.optionSub}>4-5 Business Days</Text>
            </View>
            <Text style={styles.freeBadge}>Free</Text>
          </TouchableOpacity>

          {/* Option 2: Express */}
          <TouchableOpacity
            style={[styles.optionCard, deliveryMode === 'express' && styles.optionCardActive]}
            onPress={() => selectDelivery('express')}
            activeOpacity={0.85}
          >
            <View style={styles.optionIconBox}>
              <CikkaIcon name="Zap" color="#fff" size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionTitle}>Express</Text>
              <Text style={styles.optionSub}>Within 2 Days</Text>
            </View>
            <Text style={styles.expressBadge}>+₹50</Text>
          </TouchableOpacity>
        </Animated.View>
      </Modal>

      {/* ── AVAILABLE OFFERS / APPLY COUPON BOTTOM SHEET ── */}
      <Modal
        visible={couponSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeCouponSheet}
      >
        <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closeCouponSheet} />

        <Animated.View style={[styles.couponSheet, { transform: [{ translateY: couponSheetAnim }] }]}>
          <LinearGradient
            colors={['#231C33', '#161222', '#0A0713']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Handle bar */}
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={styles.couponSheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.couponSheetTitle}>Available Offers</Text>
              <Text style={styles.couponSheetSub}>Redeem CI Points for instant bill discounts</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={closeCouponSheet} activeOpacity={0.7}>
              <CikkaIcon name="X" color="#fff" size={16} />
            </TouchableOpacity>
          </View>

          {/* Points Banner */}
          <View style={styles.pointsBanner}>
            <View style={styles.pointsBannerLeft}>
              <CikkaIcon name="Sparkles" color="#A78BFA" size={14} />
              <Text style={styles.pointsBannerLabel}>YOUR CI POINTS</Text>
            </View>
            <Text style={styles.pointsBannerVal}>8,204 pts</Text>
          </View>

          <Text style={styles.couponSectionLabel}>POINT REDEMPTION OFFERS</Text>

          {/* Offers List ScrollView */}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
            {/* Offer 1 */}
            <View style={styles.offerCard}>
              <View style={styles.offerCardTop}>
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>SAVE ₹200</Text>
                </View>
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={() => handleApplyCoupon({ code: 'CI200', discount: 200, pts: '500' })}
                  activeOpacity={0.85}
                >
                  <Text style={styles.applyBtnText}>Apply</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.offerTitle}>500 Points → ₹200 Off</Text>
              <Text style={styles.offerDesc}>Redeem 500 CI Points for ₹200 instant discount on your bill payment.</Text>
              <View style={styles.offerFooterRow}>
                <CikkaIcon name="Sparkles" color="#A78BFA" size={12} />
                <Text style={styles.offerFooterText}>500 pts required  •  Min bill ₹1,000</Text>
              </View>
            </View>

            {/* Offer 2 */}
            <View style={styles.offerCard}>
              <View style={styles.offerCardTop}>
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>SAVE ₹500</Text>
                </View>
                <TouchableOpacity
                  style={styles.applyBtn}
                  onPress={() => handleApplyCoupon({ code: 'CI500', discount: 500, pts: '1,000' })}
                  activeOpacity={0.85}
                >
                  <Text style={styles.applyBtnText}>Apply</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.offerTitle}>1,000 Points → ₹500 Off</Text>
              <Text style={styles.offerDesc}>Redeem 1,000 CI Points for ₹500 instant discount on your bill payment.</Text>
              <View style={styles.offerFooterRow}>
                <CikkaIcon name="Sparkles" color="#A78BFA" size={12} />
                <Text style={styles.offerFooterText}>1,000 pts required  •  Min bill ₹2,500</Text>
              </View>
            </View>

            {/* Offer 3: Best Value */}
            <View style={[styles.offerCard, { borderColor: 'rgba(167, 139, 250, 0.4)' }]}>
              <View style={styles.offerCardTop}>
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>SAVE ₹1,200</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <View style={styles.bestValueBadge}>
                    <Text style={styles.bestValueBadgeText}>BEST VALUE</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.applyBtn}
                    onPress={() => handleApplyCoupon({ code: 'CI1200', discount: 1200, pts: '2,000' })}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.applyBtnText}>Apply</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.offerTitle}>2,000 Points → ₹1,200 Off</Text>
              <Text style={styles.offerDesc}>Redeem 2,000 CI Points for ₹1,200 instant discount. Best redemption rate.</Text>
              <View style={styles.offerFooterRow}>
                <CikkaIcon name="Sparkles" color="#A78BFA" size={12} />
                <Text style={styles.offerFooterText}>2,000 pts required  •  Min bill ₹5,000</Text>
              </View>
            </View>

            {/* Offer 4: Locked */}
            <View style={styles.offerCard}>
              <View style={styles.offerCardTop}>
                <View style={styles.saveBadge}>
                  <Text style={styles.saveBadgeText}>SAVE ₹3,000</Text>
                </View>
                <View style={styles.lockedBtn}>
                  <Text style={styles.lockedBtnText}>Locked</Text>
                </View>
              </View>
              <Text style={styles.offerTitle}>5,000 Points → ₹3,000 Off</Text>
              <Text style={styles.offerDesc}>Redeem 5,000 CI Points for ₹3,000 instant discount on large bill payments.</Text>
              <View style={styles.offerFooterRow}>
                <CikkaIcon name="Sparkles" color="rgba(255,255,255,0.4)" size={12} />
                <Text style={styles.offerFooterText}>5,000 pts required  •  Min bill ₹10,000</Text>
              </View>

              {/* Unlock Need Box */}
              <View style={styles.unlockNeedBox}>
                <CikkaIcon name="Lock" color="#F43F5E" size={14} />
                <Text style={styles.unlockNeedText}>Need 796 more points to unlock</Text>
              </View>
            </View>
          </ScrollView>

          {/* Footer Disclaimer */}
          <View style={styles.couponSheetFooter}>
            <Text style={styles.disclaimerText}>Points deducted at checkout. One offer per transaction.</Text>
            <Text style={styles.disclaimerText}>Unused points are retained.</Text>
          </View>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 170, gap: 14 },

  deliveryCard: {
    backgroundColor: '#16131D', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  deliveryIconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: '#2D1F47',
    alignItems: 'center', justifyContent: 'center',
  },
  deliveryTitle: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 2 },
  deliverySub: { fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  changeText: { fontSize: 12, fontWeight: '700', color: '#8B5CF6' },

  sectionCard: {
    backgroundColor: '#14111B', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.45)',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14,
  },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemImg: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#222' },
  itemMeta: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  itemSub: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 4 },
  itemPrice: { fontSize: 14, fontWeight: '800', color: '#fff' },

  qtyBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#22202A', borderRadius: 10, paddingHorizontal: 4, height: 34,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  qtyBtn: { width: 28, height: 34, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },
  qtyText: { fontSize: 13, fontWeight: '800', color: '#fff', width: 20, textAlign: 'center' },

  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 14 },
  dividerDashed: { height: 1, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderStyle: 'dashed', marginVertical: 12 },

  redeemBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 14, padding: 12, marginBottom: 10,
    backgroundColor: 'rgba(34,197,94,0.12)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.25)',
  },
  redeemIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: 'rgba(34,197,94,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  redeemTitle: { fontSize: 13.5, fontWeight: '700', color: '#fff', marginBottom: 2 },
  redeemSub: { fontSize: 11.5, color: '#4ADE80' },

  couponRow: {
    backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  couponLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  couponText: { fontSize: 13, color: '#fff', fontWeight: '600' },

  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  billText: { fontSize: 13, color: 'rgba(255,255,255,0.6)' },
  billValue: { fontSize: 13, fontWeight: '600', color: '#fff' },

  billRowGrand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grandText: { fontSize: 15, fontWeight: '800', color: '#fff' },
  grandValue: { fontSize: 18, fontWeight: '800', color: '#fff' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#0D0B12', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 18, paddingTop: 14, paddingBottom: 28,
  },
  bottomSavingsRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  savingsLabel: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 2 },
  savingsVal: { fontSize: 14, fontWeight: '800', color: '#22C55E' },
  toPayLabel: { fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 2 },
  toPayVal: { fontSize: 20, fontWeight: '800', color: '#fff' },

  checkoutBtn: {
    height: 52, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  checkoutBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },

  /* ── Delivery Options Modal Sheet ── */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 20 },
  deliverySheet: {
    position: 'absolute', bottom: 16, left: 16, right: 16,
    borderRadius: 34, overflow: 'hidden', minHeight: 380,
    paddingHorizontal: 22, paddingBottom: 40, paddingTop: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6, shadowRadius: 24, elevation: 24,
  },
  deliverySheetTitle: {
    fontSize: 20, fontWeight: '800', color: '#fff',
    letterSpacing: -0.3, marginBottom: 24, marginTop: 4,
  },
  optionCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#15121E', borderRadius: 22, padding: 22,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 16,
  },
  optionCardActive: {
    backgroundColor: '#1E1433',
    borderColor: '#7C3AED',
    borderWidth: 1.5,
  },
  optionIconBox: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },
  optionTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 3 },
  optionSub: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  freeBadge: { fontSize: 15, fontWeight: '800', color: '#4ADE80' },
  expressBadge: { fontSize: 15, fontWeight: '800', color: '#F43F5E' },

  /* ── Available Offers Modal Sheet ── */
  couponSheet: {
    position: 'absolute', bottom: 16, left: 16, right: 16,
    borderRadius: 34, overflow: 'hidden', height: '88%',
    paddingHorizontal: 20, paddingBottom: 32, paddingTop: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6, shadowRadius: 24, elevation: 24,
  },
  couponSheetHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 16, marginTop: 4,
  },
  couponSheetTitle: { fontSize: 20, fontWeight: '800', color: '#fff', letterSpacing: -0.3, marginBottom: 3 },
  couponSheetSub: { fontSize: 12.5, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  closeBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  pointsBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(124, 58, 237, 0.12)', borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.25)',
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 20,
  },
  pointsBannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pointsBannerLabel: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.6)', letterSpacing: 0.8 },
  pointsBannerVal: { fontSize: 16, fontWeight: '800', color: '#A78BFA' },

  couponSectionLabel: {
    fontSize: 10.5, fontWeight: '800', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 14,
  },

  offerCard: {
    backgroundColor: '#15121E', borderRadius: 20, padding: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 14, position: 'relative', overflow: 'hidden',
  },
  bestValueBadge: {
    backgroundColor: '#7C3AED', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  bestValueBadgeText: { fontSize: 9, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },

  offerCardTop: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 10,
  },
  saveBadge: {
    backgroundColor: '#2E1E4C', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  saveBadgeText: { fontSize: 10, fontWeight: '800', color: '#A78BFA', letterSpacing: 0.5 },
  applyBtn: {
    backgroundColor: '#7C3AED', borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 8,
  },
  applyBtnText: { fontSize: 13.5, fontWeight: '800', color: '#fff' },

  lockedBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, paddingHorizontal: 18, paddingVertical: 8,
  },
  lockedBtnText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.4)' },

  offerTitle: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 4 },
  offerDesc: { fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 17, marginBottom: 10 },
  offerFooterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offerFooterText: { fontSize: 11, color: '#A78BFA', fontWeight: '600' },

  unlockNeedBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.08)', borderWidth: 1, borderColor: 'rgba(244, 63, 94, 0.25)',
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginTop: 12,
  },
  unlockNeedText: { fontSize: 12, fontWeight: '700', color: '#F43F5E' },

  couponSheetFooter: {
    paddingTop: 14, paddingBottom: 6, alignItems: 'center', justifyContent: 'center',
    borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.06)', marginTop: 8,
  },
  disclaimerText: { fontSize: 11, color: 'rgba(255, 255, 255, 0.35)', textAlign: 'center', lineHeight: 16 },

  appliedBadge: { fontSize: 12, fontWeight: '800', color: '#4ADE80' },
});

