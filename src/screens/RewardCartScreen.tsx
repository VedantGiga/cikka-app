import { CachedImage as Image } from '../components/ui/CachedImage';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';
import { useRewardCart } from '@/context/RewardCartContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isDbProductId } from '@/services/mallPricing';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface RewardCartScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

// Placeholder shape only; an empty C-Cart shows the empty state (no demo product).
const DEFAULT_ITEM = {
  id: '',
  cat: '',
  brand: '',
  title: '',
  pts: '',
  ptsNum: 0,
  cash: '₹0 CASH',
  image: '',
};

export default function RewardCartScreen({ onNavigate, onBack, data }: RewardCartScreenProps) {
  const { cartItem, removeFromCart } = useRewardCart();
  const insets = useSafeAreaInsets();
  const [removed, setRemoved] = useState(false);
  const hasItem = !!cartItem || !!data?.item;

  let item = cartItem || DEFAULT_ITEM;
  if (data?.item) {
    try {
      const parsed = typeof data.item === 'string' ? JSON.parse(data.item) : data.item;
      if (parsed && typeof parsed === 'object') {
        item = {
          ...DEFAULT_ITEM,
          ...parsed,
          brand: parsed.brand || parsed.cat || DEFAULT_ITEM.brand,
          title: parsed.title || DEFAULT_ITEM.title,
          pts: parsed.pts || DEFAULT_ITEM.pts,
          image: parsed.image || (parsed.images && parsed.images[0]) || DEFAULT_ITEM.image,
        };
      }
    } catch (_e) {}
  }

  // Only rewards backed by a database product can be redeemed.
  const canRedeem = hasItem && !removed && isDbProductId((item as any)?.id);

  const handleRedeem = () => {
    if (!canRedeem) return;
    onNavigate?.('reward-checkout', {
      item: typeof item === 'object' ? JSON.stringify(item) : item,
    });
  };

  const handleClose = () => {
    if (onBack) {
      onBack();
    } else {
      onNavigate?.('rewards');
    }
  };

  return (
    <View style={styles.container}>
      {/* ── HEADER: < C-Cart (Reward Store)   ✕ (Exact to Image 3) ── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={handleClose}
          activeOpacity={0.8}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <CikkaIcon name="ArrowLeft" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>C-Cart (Reward Store)</Text>

        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={handleClose}
          activeOpacity={0.8}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <CikkaIcon name="X" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 110, 130) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── CART ITEM CARD (Exact to Image 3) ── */}
        {!removed && hasItem ? (
          <>
            <View style={styles.itemCard}>
              <View style={styles.thumbnailWrap}>
                <Image source={{ uri: item.image }} style={styles.thumbnailImg} resizeMode="cover" />
              </View>

              <View style={styles.itemInfo}>
                <View style={styles.itemHeaderRow}>
                  <Text style={styles.brandText}>{item.brand.toUpperCase()}</Text>
                  <TouchableOpacity
                    onPress={() => { setRemoved(true); removeFromCart(); }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    activeOpacity={0.7}
                  >
                    <CikkaIcon name="X" size={16} color="rgba(255, 255, 255, 0.45)" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.itemTitle} numberOfLines={1}>
                  {item.title}
                </Text>

                <View style={styles.itemMetaRow}>
                  <Text style={styles.itemPtsText}>{item.pts}</Text>
                  <Text style={styles.dotSeparator}>•</Text>
                  <View style={styles.cashWrap}>
                    <View style={styles.greenDot} />
                    <Text style={styles.zeroCashText}>₹0 CASH</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* ── SINGLE PRODUCT LIMIT NOTICE ── */}
            <Text style={styles.limitNoticeText}>
              Only 1 product can be added to C-Cart or redeemed at a time.
            </Text>
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <CikkaIcon name="ShoppingBag" size={48} color="rgba(255, 255, 255, 0.2)" />
            <Text style={styles.emptyText}>Your C-Cart is empty</Text>
            <Text style={styles.emptySubText}>Only 1 reward product can be added at a time to redeem with CI Points.</Text>
            <TouchableOpacity style={styles.browseBtn} onPress={() => onNavigate?.('rewards')} activeOpacity={0.85}>
              <Text style={styles.browseBtnText}>Explore Reward Store</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* ── FIXED BOTTOM STICKY BAR: TOTAL C-CART COST & Redeem → (Exact to Image 3) ── */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24) }]}>
        <View style={styles.bottomTotalCol}>
          <Text style={styles.totalLabel}>TOTAL C-CART COST</Text>
          <Text style={styles.totalPts}>{removed || !hasItem ? '0 Pts' : item.pts}</Text>
          {hasItem && !removed && !canRedeem ? (
            <Text style={styles.totalLabel}>This item is a preview and cannot be redeemed</Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.redeemBtn, !canRedeem && styles.redeemBtnDisabled]}
          activeOpacity={0.88}
          onPress={handleRedeem}
          disabled={!canRedeem}
        >
          <Text style={styles.redeemBtnText}>Redeem</Text>
          <CikkaIcon name="ArrowRight" size={16} color="#09090B" style={{ marginLeft: 6 }} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0713',
  },

  /* Header */
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 40,
    paddingHorizontal: 20,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0A0713',
  },
  circleIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(25, 20, 36, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },

  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 110,
  },

  /* Item Card (Exact to Image 3) */
  itemCard: {
    backgroundColor: '#140F22',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  thumbnailWrap: {
    width: 76,
    height: 76,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#1E1730',
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  itemHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  brandText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 0.8,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemPtsText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#C084FC',
  },
  dotSeparator: {
    marginHorizontal: 8,
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
  },
  cashWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  greenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  zeroCashText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Single Item Limit Notice */
  limitNoticeText: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.45)',
    marginTop: 14,
    marginHorizontal: 4,
    lineHeight: 18,
  },

  /* Empty Cart View */
  emptyContainer: {
    paddingTop: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 6,
  },
  emptySubText: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
    lineHeight: 18,
  },
  browseBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  browseBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Fixed Sticky Bottom Bar (Shifted Upwards Slightly) */
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0A0713',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 32 : 18,
  },
  bottomTotalCol: {
    justifyContent: 'center',
  },
  totalLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  totalPts: {
    fontSize: 20,
    fontWeight: '900',
    color: '#C084FC',
    letterSpacing: -0.2,
  },
  redeemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 28,
    height: 48,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  redeemBtnDisabled: {
    opacity: 0.5,
  },
  redeemBtnText: {
    color: '#09090B',
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
});
