import { apiRequest } from '@/api/client';
import { CikkaIcon } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import CouponDetailScreen from './CouponDetailScreen';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Clipboard,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Svg, { Path } from 'react-native-svg';

import { runTryAsync } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';
import LoadErrorNotice from '@/components/common/LoadErrorNotice';

export interface UserVoucherItem {
  id: string;
  orderReference?: string;
  productId?: string;
  brandTitle: string;
  brandCategory?: string;
  brandLogo?: string;
  cardNumber: string;
  cardPin?: string | null;
  denomination: number;
  pointsBurned?: number;
  validTill?: string | null;
  cardType?: string;
  globalSerialNumber?: number;
  status: 'ACTIVE' | 'REDEEMED' | 'EXPIRED';
  createdAt?: string;
  redeemedAt?: string | null;
}

export interface BrandGroup {
  brandTitle: string;
  brandLogo?: string | null;
  brandCategory?: string | null;
  voucherCount: number;
  activeCount: number;
  totalValue: number;
  activeValue: number;
  vouchers: UserVoucherItem[];
}

export interface MyCouponsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const DEV_MOCK_VOUCHERS: UserVoucherItem[] = [
  {
    id: 'mock-amazon-1',
    brandTitle: 'Amazon',
    brandLogo: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Amazon_icon.svg',
    cardNumber: 'AMZN-9284-7712-3019',
    cardPin: '4829',
    denomination: 500,
    validTill: '2026-12-23',
    status: 'ACTIVE',
  },
  {
    id: 'mock-airbnb-1',
    brandTitle: 'Airbnb',
    brandLogo: 'https://upload.wikimedia.org/wikipedia/commons/6/69/Airbnb_Logo_B%C3%A9lo.svg',
    cardNumber: 'ABNB-4410-8832-1190',
    cardPin: '9104',
    denomination: 1500,
    validTill: '2026-12-24',
    status: 'ACTIVE',
  },
  {
    id: 'mock-mcdonalds-1',
    brandTitle: 'McDonalds',
    brandLogo: 'https://upload.wikimedia.org/wikipedia/commons/3/36/McDonald%27s_Golden_Arches.svg',
    cardNumber: 'MCDP-7721-5530-8812',
    cardPin: '3321',
    denomination: 250,
    validTill: '2026-12-23',
    status: 'ACTIVE',
  },
  {
    id: 'mock-starbucks-1',
    brandTitle: 'Starbucks',
    brandLogo: 'https://upload.wikimedia.org/wikipedia/en/d/d3/Starbucks_Corporation_Logo_2011.svg',
    cardNumber: 'SBUX-6620-1194-7743',
    cardPin: '7741',
    denomination: 300,
    validTill: '2026-12-23',
    status: 'ACTIVE',
  },
  {
    id: 'mock-kfc-1',
    brandTitle: 'KFC',
    brandLogo: 'https://cdn.worldvectorlogo.com/logos/kfc-4.svg',
    cardNumber: 'KFCI-1129-9940-3821',
    cardPin: '5512',
    denomination: 400,
    validTill: '2026-12-24',
    status: 'ACTIVE',
  },
  {
    id: 'mock-nike-1',
    brandTitle: 'Nike',
    brandLogo: 'https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_NIKE.svg',
    cardNumber: 'NIKE-5541-2290-6618',
    cardPin: '8820',
    denomination: 1000,
    validTill: '2026-12-22',
    status: 'ACTIVE',
  },
];

export default function MyCouponsScreen({ onNavigate, onBack, data }: MyCouponsScreenProps) {
  const { user } = useAuth();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const gridCardWidth = Math.max(132, Math.floor((screenWidth - 52) / 2));
  const offscreenH = Math.max(screenHeight, 800);
  const [filterTab, setFilterTab] = useState<'active' | 'used'>(
    data?.tab === 'used' ? 'used' : 'active'
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState(false);
  const [vouchers, setVouchers] = useState<UserVoucherItem[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<BrandGroup | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const later = useSafeTimeout();
  const [revealedPins, setRevealedPins] = useState<{ [id: string]: boolean }>({});

  const blurDropAnim = useRef(new Animated.Value(-offscreenH)).current;
  const blurOpacityAnim = useRef(new Animated.Value(0)).current;
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const sheetAnim = useRef(new Animated.Value(offscreenH)).current;

  const openBrandModal = (group: BrandGroup) => {
    setSelectedBrand(group);
    setModalVisible(true);
    blurDropAnim.setValue(-offscreenH);
    blurOpacityAnim.setValue(0);
    sheetAnim.setValue(offscreenH);

    Animated.parallel([
      Animated.timing(blurDropAnim, {
        toValue: 0,
        duration: 320,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      Animated.timing(blurOpacityAnim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(sheetAnim, {
        toValue: 0,
        damping: 26,
        stiffness: 220,
        mass: 0.9,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeBrandModal = () => {
    Animated.parallel([
      Animated.timing(blurDropAnim, {
        toValue: -offscreenH,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(blurOpacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(sheetAnim, {
        toValue: offscreenH,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setModalVisible(false);
      setSelectedBrand(null);
    });
  };

  const fetchVouchers = useCallback(async () => {
    return await runTryAsync(async () => {
      setLoading(true);
      setLoadError(false);
      const queryParam = user?.phone ? `?phone=${encodeURIComponent(user.phone)}` : '';
      const res = await apiRequest<{
        success: boolean;
        vouchers: UserVoucherItem[];
        brandGroups?: BrandGroup[];
      }>(`/user/vouchers${queryParam}`);

      if (res && res.success && Array.isArray(res.vouchers)) {
        setVouchers(res.vouchers.length > 0 ? res.vouchers : (__DEV__ ? DEV_MOCK_VOUCHERS : []));
      } else if (__DEV__) {
        setVouchers(DEV_MOCK_VOUCHERS);
      }
    }, async (err: any) => {
      console.warn('[MyCouponsScreen] Fetch notice:', err.message);
      setLoadError(true);
      if (__DEV__) {
        setVouchers(DEV_MOCK_VOUCHERS);
      }
    }, async () => {
      setLoading(false);
    });
  }, [user?.phone]);

  useEffect(() => {
    fetchVouchers();
  }, [fetchVouchers]);

  // Group vouchers by brand
  const brandGroups = useMemo<BrandGroup[]>(() => {
    const map = new Map<string, BrandGroup>();

    for (const v of vouchers) {
      const isTargetTab = filterTab === 'active' ? v.status === 'ACTIVE' : v.status !== 'ACTIVE';
      if (!isTargetTab) continue;

      const title = v.brandTitle || 'Brand Voucher';
      if (!map.has(title)) {
        map.set(title, {
          brandTitle: title,
          brandLogo: v.brandLogo,
          brandCategory: v.brandCategory,
          voucherCount: 0,
          activeCount: 0,
          totalValue: 0,
          activeValue: 0,
          vouchers: [],
        });
      }

      const group = map.get(title)!;
      group.voucherCount++;
      group.totalValue += Number(v.denomination) || 0;
      if (v.status === 'ACTIVE') {
        group.activeCount++;
        group.activeValue += Number(v.denomination) || 0;
      }
      group.vouchers.push(v);
    }

    return Array.from(map.values()).sort((a, b) => b.voucherCount - a.voucherCount);
  }, [vouchers, filterTab]);

  useEffect(() => {
    if (data?.tab === 'used' || data?.tab === 'active') {
      setFilterTab(data.tab);
    }
  }, [data?.tab]);

  const handledFocusRef = useRef<string | null>(null);
  useEffect(() => {
    if (loading || vouchers.length === 0) return;
    const targetVoucherId = typeof data?.voucherId === 'string' ? data.voucherId.trim() : '';
    const targetBrandTitle = typeof data?.brandTitle === 'string' ? data.brandTitle.trim().toLowerCase() : '';
    const focusKey = `${targetVoucherId}|${targetBrandTitle}`;
    if (!targetVoucherId && !targetBrandTitle) return;
    if (handledFocusRef.current === focusKey) return;

    const matchingVoucher = vouchers.find(
      (v) =>
        (targetVoucherId && (v.id === targetVoucherId || v.orderReference === targetVoucherId)) ||
        (targetBrandTitle && String(v.brandTitle || '').toLowerCase() === targetBrandTitle)
    );
    if (!matchingVoucher) return;

    const desiredTab: 'active' | 'used' = matchingVoucher.status === 'REDEEMED' ? 'used' : 'active';
    if (filterTab !== desiredTab) {
      setFilterTab(desiredTab);
      return;
    }

    const group = brandGroups.find(
      (g) =>
        g.vouchers.some((v) => v.id === matchingVoucher.id) ||
        (targetBrandTitle && g.brandTitle.toLowerCase() === targetBrandTitle)
    );
    if (group) {
      handledFocusRef.current = focusKey;
      openBrandModal(group);
    }
  }, [loading, vouchers, brandGroups, filterTab, data?.voucherId, data?.brandTitle]);

  const activeVouchersCount = useMemo(() => {
    return vouchers.filter((v) => v.status === 'ACTIVE').length;
  }, [vouchers]);

  const activeTotalValue = useMemo(() => {
    return vouchers
      .filter((v) => v.status === 'ACTIVE')
      .reduce((sum, v) => sum + (Number(v.denomination) || 0), 0);
  }, [vouchers]);

  const copyToClipboard = async (text: string, key: string) => {
    try {
      if (Clipboard && typeof Clipboard.setString === 'function') {
        Clipboard.setString(text);
      } else if (typeof navigator !== 'undefined' && (navigator as any).clipboard?.writeText) {
        await (navigator as any).clipboard.writeText(text);
      }
      setCopiedKey(key);
      later(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback
    }
  };

  const togglePinReveal = (id: string) => {
    setRevealedPins((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleVoucherStatus = async (voucher: UserVoucherItem) => {
    if (voucher.status === 'EXPIRED') return; // expired vouchers can't be changed
    const nextStatus = voucher.status === 'ACTIVE' ? 'REDEEMED' : 'ACTIVE';
    try {
      // Optimistic update
      setVouchers((prev) =>
        prev.map((v) => (v.id === voucher.id ? { ...v, status: nextStatus } : v))
      );

      if (selectedBrand) {
        setSelectedBrand((prev) =>
          prev
            ? {
              ...prev,
              vouchers: prev.vouchers.map((v) =>
                v.id === voucher.id ? { ...v, status: nextStatus } : v
              ),
            }
            : null
        );
      }

      await apiRequest(`/user/vouchers/${voucher.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (err: any) {
      console.warn('[MyCouponsScreen] Status update failed:', err.message);
      fetchVouchers();
    }
  };

  const renderBrandGroupCard = (group: BrandGroup) => {
    const firstValidTill = group.vouchers[0]?.validTill;
    const validLabel = firstValidTill
      ? (() => {
        const d = new Date(firstValidTill);
        const formatted = isNaN(d.getTime())
          ? firstValidTill
          : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        return `Valid until: ${formatted}`;
      })()
      : `${group.vouchers.length} ${group.vouchers.length === 1 ? 'Voucher' : 'Vouchers'}`;

    const voucherCountLabel = `${group.vouchers.length} ${group.vouchers.length === 1 ? 'Voucher' : 'Vouchers'}`;
    const subtitleLabel = firstValidTill ? `${validLabel} · ${voucherCountLabel}` : voucherCountLabel;

    return (
      <TouchableOpacity
        key={group.brandTitle}
        style={[styles.gridCard, { width: gridCardWidth }]}
        activeOpacity={0.9}
        onPress={() => openBrandModal(group)}
      >
        {/* Top Light Brand Stage */}
        <View style={styles.gridLogoStage}>
          {group.brandLogo && !failedLogos[group.brandTitle] ? (
            <ExpoImage
              source={{ uri: group.brandLogo }}
              style={styles.brandLogoImg}
              contentFit="contain"
              transition={0}
              onError={() =>
                setFailedLogos((prev) => ({ ...prev, [group.brandTitle]: true }))
              }
            />
          ) : (
            <View style={styles.brandLogoFallback}>
              <Text style={styles.brandLogoFallbackText}>
                {group.brandTitle.slice(0, 2).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {/* Smooth Dark Bottom Gradient Scrim */}
        <LinearGradient
          colors={[
            'rgba(15, 23, 42, 0)',
            'rgba(15, 23, 42, 0.12)',
            'rgba(15, 23, 42, 0.56)',
            'rgba(15, 23, 42, 0.82)',
          ]}
          locations={[0, 0.45, 0.72, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />

        {/* Bottom Title & Meta */}
        <View style={styles.gridBottomContent}>
          <Text style={styles.gridValueAmount} numberOfLines={2}>
            {group.brandTitle} Voucher
          </Text>
          <Text style={styles.gridDateMeta} numberOfLines={2}>
            {subtitleLabel}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (modalVisible && selectedBrand) {
    return (
      <CouponDetailScreen
        group={selectedBrand}
        onBack={() => {
          setModalVisible(false);
          setSelectedBrand(null);
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
        locations={[0, 0.2, 0.42, 0.72]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity accessibilityLabel="Go back"
          style={styles.backBtn}
          onPress={onBack ? onBack : () => onNavigate?.('profile')}
          activeOpacity={0.8}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CikkaIcon name="ArrowLeft" size={18} color="#0F172A" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Coupons</Text>

        <View style={{ width: 38 }} />
      </View>

      {/* METRICS & FILTER BAR */}
      <View style={styles.metricsBar}>
        <View style={styles.metricsCenter}>
          <Text style={styles.metricsLabel}>Total Active Value</Text>
          <Text style={styles.metricsValue}>₹{activeTotalValue.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* FILTER TABS (Active vs Used) */}
      <View style={styles.filterTabsContainer}>
        <View style={styles.filterTabsRow}>
          <TouchableOpacity
            style={[styles.filterTab, filterTab === 'active' && styles.filterTabActive]}
            onPress={() => setFilterTab('active')}
            activeOpacity={0.8}
          >
            <Text style={[styles.filterTabText, filterTab === 'active' && styles.filterTabTextActive]}>
              Active Coupons
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filterTab === 'used' && styles.filterTabActive]}
            onPress={() => setFilterTab('used')}
            activeOpacity={0.8}
          >
            <Text style={[styles.filterTabText, filterTab === 'used' && styles.filterTabTextActive]}>
              Used
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MAIN CONTENT LIST */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#A855F7" />
        </View>
      ) : brandGroups.length === 0 && loadError ? (
        <LoadErrorNotice message="Couldn't load your coupons." onRetry={fetchVouchers} />
      ) : brandGroups.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth={1.8}>
              <Path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" />
              <Path d="M13 5v2" />
              <Path d="M13 17v2" />
              <Path d="M13 11v2" />
            </Svg>
          </View>
          <Text style={styles.emptyTitle}>
            {filterTab === 'active' ? 'No Active Coupons' : 'No Used Coupons'}
          </Text>
          <Text style={styles.emptySub}>
            {filterTab === 'active'
              ? 'Redeem your CI Points in the Reward Store for instant brand gift cards.'
              : 'Coupons you mark as redeemed will appear here for reference.'}
          </Text>
          {filterTab === 'active' && (
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => onNavigate?.('rewards')}
              activeOpacity={0.85}
            >
              <Text style={styles.exploreBtnText}>Explore Reward Store</Text>
              <CikkaIcon name="ArrowRight" size={14} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, styles.gridScrollContent]}
          showsVerticalScrollIndicator={false}
        >
          {brandGroups.map((group) => renderBrandGroupCard(group))}
        </ScrollView>
      )}

      {/* BRAND EXPANSION MODAL (Shows all individual vouchers for the selected brand) */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={closeBrandModal}
        statusBarTranslucent={true}
      >
        {/* Soft frosted blur gently drops in from the upwards of the screen */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateY: blurDropAnim }],
              opacity: blurOpacityAnim,
            },
          ]}
        >
          <CikkaBlurBackdrop
            blurIntensity={4}
            blurRadius={2.5}
            darkness="rgba(15, 23, 42, 0.12)"
            onPress={closeBrandModal}
          />
        </Animated.View>

        <View style={styles.modalOverlay} pointerEvents="box-none">
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeBrandModal}
          />

          <Animated.View
            style={[
              styles.modalContent,
              { transform: [{ translateY: sheetAnim }] },
            ]}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalLogoWrap}>
                  {selectedBrand?.brandLogo ? (
                    <ExpoImage
                      source={{ uri: selectedBrand.brandLogo }}
                      style={styles.modalLogoImg}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.brandLogoFallback}>
                      <Text style={styles.brandLogoFallbackText}>
                        {selectedBrand?.brandTitle.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                  )}
                </View>
                <View>
                  <Text style={styles.modalBrandTitle}>{selectedBrand?.brandTitle}</Text>
                  <Text style={styles.modalSubTitle}>
                    {selectedBrand?.vouchers.length}{' '}
                    {selectedBrand?.vouchers.length === 1 ? 'Voucher' : 'Vouchers'} Available
                  </Text>
                </View>
              </View>

              <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
                style={styles.closeBtn}
                onPress={closeBrandModal}
                activeOpacity={0.7}
              >
                <CikkaIcon name="X" size={18} color="#0F172A" />
              </TouchableOpacity>
            </View>

            {/* Vouchers List */}
            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {selectedBrand?.vouchers.map((v, idx) => {
                const isRevealed = revealedPins[v.id];
                const isCopied = copiedKey === `code_${v.id}`;
                const isPinCopied = copiedKey === `pin_${v.id}`;

                return (
                  <View key={v.id || idx} style={styles.voucherCard}>
                    {/* Voucher Top Row */}
                    <View style={styles.voucherTopRow}>
                      <View style={styles.voucherDenomCol}>
                        <Text style={styles.voucherDenomLabel}>VOUCHER AMOUNT</Text>
                        <Text style={styles.voucherDenomValue}>
                          ₹{Number(v.denomination).toLocaleString('en-IN')}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={[
                          styles.statusToggleBtn,
                          v.status === 'REDEEMED' && styles.statusToggleBtnRedeemed,
                        ]}
                        onPress={() => toggleVoucherStatus(v)}
                        activeOpacity={0.8}
                      >
                        {v.status === 'REDEEMED' && (
                          <CikkaIcon
                            name="Check"
                            size={12}
                            color="#10B981"
                            style={{ marginRight: 4 }}
                          />
                        )}
                        <Text
                          style={[
                            styles.statusToggleText,
                            v.status === 'REDEEMED' && styles.statusToggleTextRedeemed,
                          ]}
                        >
                          {v.status === 'REDEEMED' ? 'Marked Used' : v.status === 'EXPIRED' ? 'Expired' : 'Active'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Voucher Code Box */}
                    <View style={styles.codeContainer}>
                      <View style={styles.codeCol}>
                        <Text style={styles.codeLabel}>VOUCHER CODE</Text>
                        <Text style={styles.codeValue} numberOfLines={1}>
                          {v.cardNumber}
                        </Text>
                      </View>

                      <TouchableOpacity
                        style={[styles.copyBtn, isCopied && styles.copyBtnSuccess]}
                        onPress={() => copyToClipboard(v.cardNumber, `code_${v.id}`)}
                        activeOpacity={0.8}
                      >
                        <CikkaIcon
                          name={isCopied ? 'Check' : 'Copy'}
                          size={13}
                          color={isCopied ? '#10B981' : '#FFFFFF'}
                          style={{ marginRight: 5 }}
                        />
                        <Text
                          style={[styles.copyBtnText, isCopied && styles.copyBtnTextSuccess]}
                        >
                          {isCopied ? 'Copied' : 'Copy'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Voucher PIN (if provided) */}
                    {v.cardPin ? (
                      <View style={styles.pinContainer}>
                        <View style={styles.pinCol}>
                          <Text style={styles.codeLabel}>SECURITY PIN</Text>
                          <Text style={styles.pinValue}>
                            {isRevealed ? v.cardPin : '••••••'}
                          </Text>
                        </View>

                        <View style={styles.pinActionsRow}>
                          <TouchableOpacity
                            style={styles.revealBtn}
                            onPress={() => togglePinReveal(v.id)}
                            activeOpacity={0.7}
                          >
                            <CikkaIcon
                              name={isRevealed ? 'EyeOff' : 'Eye'}
                              size={13}
                              color="#64748B"
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.revealBtnText}>
                              {isRevealed ? 'Hide' : 'Reveal'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[styles.copyBtn, isPinCopied && styles.copyBtnSuccess]}
                            onPress={() => copyToClipboard(v.cardPin!, `pin_${v.id}`)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.copyBtnText,
                                isPinCopied && styles.copyBtnTextSuccess,
                              ]}
                            >
                              {isPinCopied ? 'Copied' : 'Copy PIN'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : null}

                    {/* Voucher Expiry Footer */}
                    <View style={styles.voucherFooter}>
                      <CikkaIcon
                        name="Infinity"
                        size={12}
                        color="#94A3B8"
                        style={{ marginRight: 5 }}
                      />
                      <Text style={styles.expiryText}>No Expiry · Valid Forever</Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  header: {
    paddingTop: Platform.OS === 'ios' ? 54 : 42,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },

  /* METRICS BAR */
  metricsBar: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 16,
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  metricsCenter: {
    alignItems: 'center',
    gap: 2,
  },
  metricsLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  metricsValue: {
    fontSize: 34,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.8,
  },
  metricsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
  },
  metricsPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7C3AED',
  },

  /* FILTER TABS (Segmented Control) */
  filterTabsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'transparent',
  },
  filterTabsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },

  /* SCROLL CONTENT */
  scroll: { flex: 1, backgroundColor: 'transparent' },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 12,
  },
  gridScrollContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  /* GRID VIEW CARD */
  gridCard: {
    width: '48%',
    height: 224,
    backgroundColor: '#F1F5F9',
    borderRadius: 24,
    marginBottom: 14,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    position: 'relative',
  },
  gridLogoStage: {
    ...StyleSheet.absoluteFillObject,
    bottom: '34%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingTop: 18,
  },
  brandLogoImg: {
    width: '100%',
    height: '78%',
  },
  brandLogoFallback: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoFallbackText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  gridBottomContent: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    zIndex: 2,
  },
  gridValueAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 20,
    marginBottom: 4,
  },
  gridDateMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.78)',
    lineHeight: 14,
  },

  /* EMPTY STATE */
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    backgroundColor: 'transparent',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  exploreBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalContent: {
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalLogoWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  modalLogoImg: {
    width: '100%',
    height: '100%',
  },
  modalBrandTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    paddingHorizontal: 20,
  },
  modalScrollContent: {
    paddingTop: 16,
    paddingBottom: 20,
    gap: 14,
  },

  /* INDIVIDUAL VOUCHER CARD */
  voucherCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  voucherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  voucherDenomCol: {
    gap: 2,
  },
  voucherDenomLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  voucherDenomValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  statusToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    backgroundColor: 'transparent',
  },
  statusToggleBtnRedeemed: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  statusToggleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.2,
  },
  statusToggleTextRedeemed: {
    color: '#059669',
  },

  /* CODE BOX */
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 8,
  },
  codeCol: {
    flex: 1,
    marginRight: 10,
  },
  codeLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  codeValue: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  copyBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  copyBtnTextSuccess: {
    color: '#FFFFFF',
  },

  /* PIN BOX */
  pinContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 8,
  },
  pinCol: {
    flex: 1,
  },
  pinValue: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 1.5,
  },
  pinActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  revealBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },

  /* VOUCHER FOOTER */
  voucherFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
  },
  expiryText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
});
