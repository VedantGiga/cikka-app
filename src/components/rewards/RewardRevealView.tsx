import { apiRequest } from '@/api/client';
import type { BrandItem } from '@/components/HubbleCouponsSection';
import { rupeesToCiPoints } from '@/constants/rewards';
import {
  MallProduct,
  getCIPointsForPrice,
  getCashbackForPrice,
  optimizeImageUrl,
} from '@/data/mallCatalog';
import { DEV_MOCK_CATALOG, fetchActiveProductsFromApi, getInMemoryCatalog } from '@/services/mallService';
import { getCachedHubbleBrands, setCachedHubbleBrands } from '@/utils/hubbleCatalogCache';
import { handleMainNavigate, exitFlowToMainTab, navigateToMainTab } from '@/utils/mainNavigation';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const GIFT_BOX_IMAGE = require('../../../assets/images/reward-gift-box.jpg');
const PERCENT_JAR_IMAGE = require('../../../assets/images/reward-percent-jar.jpg');
const CAT_OTT_IMAGE = require('../../../assets/images/coupon-ott.jpg');
const CAT_FASHION_IMAGE = require('../../../assets/images/coupon-fashion.jpg');
const CAT_FOOD_IMAGE = require('../../../assets/images/coupon-food.jpg');
const CAT_TRAVEL_IMAGE = require('../../../assets/images/coupon-travel.jpg');
const MALL_BANNER_IMAGE = require('../../../assets/images/cat-one-stop.jpg');

interface CouponBoxItem {
  id: string;
  title: string;
  subtitle: string;
  image: any;
}

const COUPON_BOXES: CouponBoxItem[] = [
  {
    id: 'ott',
    title: 'OTT Subscriptions\nfrom 600 CI',
    subtitle: 'Prime, Hotstar & SonyLIV',
    image: CAT_OTT_IMAGE,
  },
  {
    id: 'fashion',
    title: 'Explore Fashion\nUp to 15% Off',
    subtitle: 'Myntra, Ajio & Nykaa',
    image: CAT_FASHION_IMAGE,
  },
  {
    id: 'food',
    title: 'Save 8% on\nFood & Delivery',
    subtitle: 'Swiggy, Zomato & Eats',
    image: CAT_FOOD_IMAGE,
  },
  {
    id: 'travel',
    title: 'Travel & Stays\nMember Deals',
    subtitle: 'MakeMyTrip, Uber & Taj',
    image: CAT_TRAVEL_IMAGE,
  },
];

const formatRupees = (val: number) => {
  const safe = Math.max(0, Number(val) || 0);
  const hasDecimals = Math.abs(safe - Math.round(safe)) > 0.001;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

export interface RewardRevealViewProps {
  cashbackAmount: number;
  ciPoints: number;
  orderId?: string;
  ctaLabel?: string;
  statusLabel?: string;
  onContinue: () => void;
  onBack?: () => void;
  onOpenRewardStore?: () => void;
}

interface FeaturedCouponItem {
  id: string;
  title: string;
  category: string;
  discountPercentage: number;
  minDenom: number;
  imageUrl?: string;
  accentColors: [string, string];
  isLiveBrand?: boolean;
}

type DiscoverAdItem =
  | { kind: 'product'; key: string; product: MallProduct }
  | { kind: 'coupon'; key: string; coupon: FeaturedCouponItem };

const STORY_GAP = 10;

const COUPON_GRADIENTS: [string, string][] = [
  ['#1E1B4B', '#0F0D24'],
  ['#0D241C', '#06120D'],
  ['#2A140C', '#140905'],
  ['#11243E', '#08111F'],
];

const FALLBACK_COUPON_ADS: FeaturedCouponItem[] = [
  {
    id: 'swiggy-voucher',
    title: 'Swiggy',
    category: 'Food & Dining',
    discountPercentage: 6,
    minDenom: 100,
    accentColors: ['#431407', '#1C0903'],
  },
  {
    id: 'myntra-voucher',
    title: 'Myntra',
    category: 'Fashion',
    discountPercentage: 8,
    minDenom: 250,
    accentColors: ['#3B0764', '#1E0336'],
  },
  {
    id: 'zepto-voucher',
    title: 'Zepto',
    category: 'Grocery',
    discountPercentage: 5,
    minDenom: 100,
    accentColors: ['#1E1B4B', '#0F0D24'],
  },
  {
    id: 'zomato-voucher',
    title: 'Zomato',
    category: 'Dining',
    discountPercentage: 7,
    minDenom: 100,
    accentColors: ['#450A0A', '#1F0404'],
  },
];

interface RollingDigitProps {
  targetDigit: number;
  cycles: number;
  durationMs: number;
  delayMs: number;
  fontSize: number;
  slotHeight: number;
  color: string;
  reduceMotion: boolean;
  replayKey: number;
}

function RollingDigit({
  targetDigit,
  cycles,
  durationMs,
  delayMs,
  fontSize,
  slotHeight,
  color,
  reduceMotion,
  replayKey,
}: RollingDigitProps) {
  const reelDigits = useMemo(() => {
    const list: number[] = [];
    for (let c = 0; c < cycles; c++) {
      for (let d = 0; d <= 9; d++) {
        list.push(d);
      }
    }
    for (let d = 0; d <= targetDigit; d++) {
      list.push(d);
    }
    return list;
  }, [targetDigit, cycles]);

  const finalOffset = -(reelDigits.length - 1) * slotHeight;
  const translateY = useState(() => new Animated.Value(reduceMotion ? finalOffset : 0))[0];

  useEffect(() => {
    translateY.stopAnimation();
    if (reduceMotion) {
      translateY.setValue(finalOffset);
      return;
    }

    translateY.setValue(0);
    const anim = Animated.timing(translateY, {
      toValue: finalOffset,
      duration: durationMs,
      delay: delayMs,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    });
    anim.start();

    return () => anim.stop();
  }, [finalOffset, durationMs, delayMs, reduceMotion, replayKey, translateY]);

  const digitWidth = Math.ceil(fontSize * 0.62);

  return (
    <View style={{ height: slotHeight, width: digitWidth, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        {reelDigits.map((digit, idx) => (
          <Text
            key={idx}
            style={[
              styles.reelGlyph,
              {
                height: slotHeight,
                lineHeight: slotHeight,
                fontSize,
                color,
              },
            ]}
          >
            {digit}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

interface CasinoRewardCounterProps {
  formattedValue: string;
  hasReward: boolean;
  fontSize: number;
  color: string;
  reduceMotion: boolean;
  replayKey: number;
}

function CasinoRewardCounter({
  formattedValue,
  hasReward,
  fontSize,
  color,
  reduceMotion,
  replayKey,
}: CasinoRewardCounterProps) {
  const slotHeight = Math.round(fontSize * 1.15);
  const chars = useMemo(() => formattedValue.split(''), [formattedValue]);
  const digitIndices = useMemo(
    () => chars.map((ch, idx) => (/[0-9]/.test(ch) ? idx : -1)).filter((idx) => idx >= 0),
    [chars]
  );

  return (
    <View style={[styles.counterRow, { height: slotHeight }]}>
      {chars.map((ch, idx) => {
        if (!/[0-9]/.test(ch)) {
          return (
            <Text
              key={`sym-${idx}`}
              style={[
                styles.reelSymbol,
                {
                  height: slotHeight,
                  lineHeight: slotHeight,
                  fontSize: ch === '₹' ? Math.round(fontSize * 0.9) : fontSize,
                  color,
                },
              ]}
            >
              {ch}
            </Text>
          );
        }

        const digitPos = digitIndices.indexOf(idx);
        const totalDigits = Math.max(1, digitIndices.length);
        const baseCycles = hasReward ? 1 : 0;
        const cycles = baseCycles + (digitPos % 3);
        const staggerRatio = totalDigits > 1 ? digitPos / (totalDigits - 1) : 0;
        const delayMs = Math.round(staggerRatio * 180);
        const durationMs = Math.round(1250 + staggerRatio * 420);

        return (
          <RollingDigit
            key={`dig-${idx}-${totalDigits}`}
            targetDigit={Number(ch)}
            cycles={Math.max(1, cycles)}
            durationMs={durationMs}
            delayMs={delayMs}
            fontSize={fontSize}
            slotHeight={slotHeight}
            color={color}
            reduceMotion={reduceMotion}
            replayKey={replayKey}
          />
        );
      })}
    </View>
  );
}

function getCouponItemsFromBrands(brands: BrandItem[]): FeaturedCouponItem[] {
  const usable = (brands || []).filter((b) => b?.id && b?.title);
  if (usable.length === 0) return FALLBACK_COUPON_ADS;

  return usable.slice(0, 6).map((b, idx) => ({
    id: String(b.id),
    title: b.title,
    category: b.category || b.subCategory || 'Brand Voucher',
    discountPercentage: Math.max(2, Math.round(Number(b.discountPercentage || 0))),
    minDenom: Math.max(50, Math.round(Number(b.defaultDenomination || 100))),
    imageUrl: b.thumbnailUrl || b.iconImageUrl || b.logoUrl,
    accentColors: COUPON_GRADIENTS[idx % COUPON_GRADIENTS.length],
    isLiveBrand: true,
  }));
}

export function RewardRevealView({
  cashbackAmount,
  ciPoints,
  ctaLabel = 'Ok thanks',
  onContinue,
  onOpenRewardStore,
}: RewardRevealViewProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isNarrowPhone = windowWidth < 360;
  const isShortScreen = windowHeight < 700;

  const targetCashback = Math.max(0, Number(cashbackAmount) || 0);
  const targetPoints = Math.max(0, Math.round(Number(ciPoints) || 0));
  const hasAnyReward = targetCashback > 0 || targetPoints > 0;

  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [selectedAd, setSelectedAd] = useState<DiscoverAdItem | null>(null);
  const [featuredProducts, setFeaturedProducts] = useState<MallProduct[]>(() => {
    const live = getInMemoryCatalog().filter((p) => p?.image);
    const merged = [...live, ...DEV_MOCK_CATALOG.filter((m) => !live.some((l) => l.id === m.id))];
    return merged.slice(0, 4);
  });
  const [featuredCoupons, setFeaturedCoupons] = useState<FeaturedCouponItem[]>(() =>
    getCouponItemsFromBrands(getCachedHubbleBrands())
  );

  useEffect(() => {
    let active = true;

    if (getInMemoryCatalog().length === 0) {
      fetchActiveProductsFromApi({ limit: 8 })
        .then((list) => {
          if (!active || !Array.isArray(list) || list.length === 0) return;
          const valid = list.filter((p) => p?.image);
          if (valid.length > 0) {
            const combined = [...valid, ...DEV_MOCK_CATALOG.filter((m) => !valid.some((v) => v.id === m.id))];
            setFeaturedProducts(combined.slice(0, 4));
          }
        })
        .catch(() => { });
    }

    if (getCachedHubbleBrands().length === 0) {
      apiRequest<any>('/hubble/brands?limit=24', { timeoutMs: 8000 })
        .then((res) => {
          if (!active) return;
          const rawBrands: any[] = Array.isArray(res?.data?.brands)
            ? res.data.brands
            : Array.isArray(res?.brands)
              ? res.brands
              : Array.isArray(res?.data)
                ? res.data
                : [];
          const mapped: BrandItem[] = rawBrands
            .filter((b) => b && (b.id || b._id) && (b.name || b.title))
            .map((b) => ({
              id: String(b.id || b._id),
              title: String(b.title || b.name),
              category: String(b.category || b.subCategory || 'Voucher'),
              subCategory: b.subCategory,
              logoUrl: b.logoUrl || b.logo,
              iconImageUrl: b.iconImageUrl || b.icon,
              thumbnailUrl: b.thumbnailUrl || b.bannerUrl || b.image,
              defaultDenomination: Number(b.defaultDenomination || 100),
              discountPercentage: Number(b.discountPercentage || b.discount || 0),
            }));
          if (mapped.length > 0) {
            setCachedHubbleBrands(mapped);
            setFeaturedCoupons(getCouponItemsFromBrands(mapped));
          }
        })
        .catch(() => { });
    }

    return () => {
      active = false;
    };
  }, []);

  const discoverAds: DiscoverAdItem[] = useMemo(() => {
    const items: DiscoverAdItem[] = [];
    const maxCount = Math.max(featuredProducts.length, featuredCoupons.length);
    for (let i = 0; i < maxCount; i++) {
      if (featuredProducts[i]) {
        items.push({ kind: 'product', key: `prod-${featuredProducts[i].id}`, product: featuredProducts[i] });
      }
      if (featuredCoupons[i]) {
        items.push({ kind: 'coupon', key: `coup-${featuredCoupons[i].id}`, coupon: featuredCoupons[i] });
      }
    }
    return items;
  }, [featuredProducts, featuredCoupons]);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => { });

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
      setReduceMotion(Boolean(enabled));
    });

    let mediaQuery: MediaQueryList | null = null;
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setReduceMotion(e.matches);
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduceMotion(mediaQuery.matches);
      mediaQuery.addEventListener?.('change', handleMediaChange);
    }

    return () => {
      mounted = false;
      sub?.remove?.();
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  const handleOpenRewardStore = useCallback(() => {
    if (onOpenRewardStore) {
      onOpenRewardStore();
      return;
    }
    try {
      navigateToMainTab(router, 'rewards');
    } catch { }
  }, [onOpenRewardStore, router]);

  const formattedCashback = formatRupees(targetCashback);
  const formattedPoints = targetPoints.toLocaleString('en-IN');

  const cardHeight = isShortScreen ? 250 : isNarrowPhone ? 268 : 288;
  const cardValueSize = useMemo(() => {
    const longest = Math.max(formattedCashback.length, formattedPoints.length);
    if (longest <= 4) return isNarrowPhone ? 24 : 26;
    if (longest <= 7) return isNarrowPhone ? 20 : 22;
    return 18;
  }, [formattedCashback.length, formattedPoints.length, isNarrowPhone]);

  const storyWidth = isNarrowPhone ? 104 : 112;
  const productAdWidth = storyWidth * 2 + STORY_GAP;
  const storyHeight = isShortScreen ? 138 : 150;

  return (
    <View style={styles.screenRoot}>
      <View style={[styles.phoneFrame, isNarrowPhone && styles.phoneFrameNarrow]}>
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top + 12, isShortScreen ? 16 : 24),
              paddingBottom: 14,
            },
          ]}
        >
          <View>
            {/* Title */}
            <View style={styles.topHeaderWrap}>
              <Text style={[styles.heading, isShortScreen && styles.headingShort]}>
                You earned rewards
              </Text>
            </View>

            {/* Side-by-side Cashback (left) & CI Points (right) Cards */}
            <View style={styles.cardsRow}>
              {/* LEFT CARD: CASHBACK (Blue + Close-Up Glossy % Jar) */}
              <View style={[styles.rewardCard, styles.cashbackJarCard, { height: cardHeight }]}>
                <View style={styles.cardArtworkWrap} pointerEvents="none">
                  <Image
                    source={PERCENT_JAR_IMAGE}
                    style={styles.cardArtworkImg}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['#E8F1FA', 'rgba(232,241,250,0)']}
                    style={styles.cardArtworkFadeTop}
                  />
                </View>

                <View style={styles.cardTopTextWrap}>
                  <Text style={styles.cardTitle}>Cashback</Text>
                  <View style={styles.cardAmountWrap}>
                    <CasinoRewardCounter
                      formattedValue={formattedCashback}
                      hasReward={hasAnyReward}
                      fontSize={cardValueSize}
                      color="#1D4ED8"
                      reduceMotion={reduceMotion}
                      replayKey={0}
                    />
                  </View>
                  <Text style={styles.cardSubtitle} numberOfLines={2}>
                    Instant cashback credited to your wallet
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={onContinue}
                  style={styles.cardPillBtn}
                  accessibilityRole="button"
                >
                  <Text style={styles.cardPillBtnText}>Use Cashback</Text>
                </TouchableOpacity>
              </View>

              {/* RIGHT CARD: CI POINTS (Pink + Close-Up Coral Gift Box) */}
              <View style={[styles.rewardCard, styles.pointsGiftCard, { height: cardHeight }]}>
                <View style={styles.cardArtworkWrap} pointerEvents="none">
                  <Image
                    source={GIFT_BOX_IMAGE}
                    style={styles.cardArtworkImg}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['#FADCDC', 'rgba(250,220,220,0)']}
                    style={styles.cardArtworkFadeTop}
                  />
                </View>

                <View style={styles.cardTopTextWrap}>
                  <Text style={styles.cardTitle}>CI Points</Text>
                  <View style={styles.cardAmountWrap}>
                    <CasinoRewardCounter
                      formattedValue={formattedPoints}
                      hasReward={hasAnyReward}
                      fontSize={cardValueSize}
                      color="#9A3412"
                      reduceMotion={reduceMotion}
                      replayKey={0}
                    />
                  </View>
                  <Text style={styles.cardSubtitle} numberOfLines={2}>
                    Redeem points across 521+ brands & deals
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={handleOpenRewardStore}
                  style={styles.cardPillBtn}
                  accessibilityRole="button"
                >
                  <Text style={styles.cardPillBtnText}>Redeem Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Horizontal Cikka Mall Banner Box */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              try {
                exitFlowToMainTab(router, 'mall');
              } catch {}
            }}
            style={styles.mallBannerCard}
            accessibilityRole="button"
          >
            <Image
              source={MALL_BANNER_IMAGE}
              style={styles.mallBannerBgImg}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(15, 23, 42, 0.78)', 'rgba(15, 23, 42, 0.48)', 'rgba(15, 23, 42, 0.22)']}
              locations={[0, 0.55, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.mallBannerContent}>
              <Text style={styles.mallBannerTitle}>
                Redeem your CI Points{'\n'}in Cikka Mall
              </Text>
              <Text style={styles.mallBannerSub}>
                Shop top brands & unlock instant rewards
              </Text>
              <View style={styles.mallBannerCta}>
                <Text style={styles.mallBannerCtaText}>Explore Mall ›</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* 4 Coupon Boxes (2x2 Grid) */}
          <View style={styles.couponGrid}>
            {COUPON_BOXES.map((box) => (
              <TouchableOpacity
                key={box.id}
                activeOpacity={0.9}
                onPress={handleOpenRewardStore}
                style={styles.couponGridCard}
                accessibilityRole="button"
              >
                <View style={styles.couponGridTopRow}>
                  <Text style={styles.couponGridTitle} numberOfLines={2}>
                    {box.title}
                  </Text>
                  <Text style={styles.couponGridArrow}>→</Text>
                </View>
                <Text style={styles.couponGridSub} numberOfLines={1}>
                  {box.subtitle}
                </Text>

                <View style={styles.couponGridImgWrap}>
                  <Image
                    source={box.image}
                    style={styles.couponGridImg}
                    resizeMode="contain"
                  />
                  <LinearGradient
                    colors={['#FFFFFF', 'rgba(255, 255, 255, 0)']}
                    style={styles.couponImgFadeTop}
                    pointerEvents="none"
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Primary CTA */}
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: Math.max(insets.bottom + 10, 14),
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onContinue}
            style={styles.okThanksBtn}
            accessibilityRole="button"
          >
            <Text style={styles.okThanksBtnText}>{ctaLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Product / Coupon Preview Sheet */}
      <Modal
        visible={!!selectedAd}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedAd(null)}
      >
        <TouchableOpacity
          style={styles.adModalBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedAd(null)}
        >
          <View style={styles.adModalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.adModalHandle} />
            {selectedAd?.kind === 'product' ? (
              <>
                <Text style={styles.adModalTitle}>{selectedAd.product.title}</Text>
                <Text style={styles.adModalSubtitle}>
                  {selectedAd.product.brand} • {formatRupees(selectedAd.product.price)} — Earn{' '}
                  {formatRupees(
                    getCashbackForPrice(
                      selectedAd.product.price,
                      1,
                      Boolean(selectedAd.product.isSpecialSeller)
                    )
                  )}{' '}
                  cashback +{' '}
                  {getCIPointsForPrice(
                    selectedAd.product.price,
                    1,
                    Boolean(selectedAd.product.isSpecialSeller),
                    selectedAd.product.brand
                  )}{' '}
                  CI Points.
                </Text>
                <View style={styles.adModalActions}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.adModalPrimaryBtn}
                    onPress={() => {
                      const prod = selectedAd.product;
                      setSelectedAd(null);
                      try {
                        handleMainNavigate(router, 'mall-product', {
                          id: prod.id,
                          product: JSON.stringify(prod),
                        });
                      } catch { }
                    }}
                  >
                    <Text style={styles.adModalPrimaryText}>View Product</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.adModalCloseBtn}
                    onPress={() => setSelectedAd(null)}
                  >
                    <Text style={styles.adModalCloseText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : selectedAd?.kind === 'coupon' ? (
              <>
                <Text style={styles.adModalTitle}>{selectedAd.coupon.title} Voucher</Text>
                <Text style={styles.adModalSubtitle}>
                  Save {selectedAd.coupon.discountPercentage}% on {selectedAd.coupon.title} gift
                  vouchers. Redeem starting from {rupeesToCiPoints(selectedAd.coupon.minDenom)} CI
                  Points (₹{selectedAd.coupon.minDenom}).
                </Text>
                <View style={styles.adModalActions}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    style={styles.adModalPrimaryBtn}
                    onPress={() => {
                      const coup = selectedAd.coupon;
                      setSelectedAd(null);
                      if (coup.isLiveBrand) {
                        try {
                          handleMainNavigate(router, 'rewards', { brandId: coup.id });
                          return;
                        } catch { }
                      }
                      handleOpenRewardStore();
                    }}
                  >
                    <Text style={styles.adModalPrimaryText}>Redeem Coupon</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.adModalCloseBtn}
                    onPress={() => setSelectedAd(null)}
                  >
                    <Text style={styles.adModalCloseText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: 16,
  },
  phoneFrameNarrow: {
    paddingHorizontal: 12,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  topHeaderWrap: {
    alignItems: 'center',
    marginBottom: 24,
  },
  heading: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.8,
    lineHeight: 34,
    marginTop: 4,
  },
  headingShort: {
    fontSize: 24,
    lineHeight: 30,
    marginTop: 2,
  },
  cardsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  rewardCard: {
    flex: 1,
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
  },
  pointsGiftCard: {
    backgroundColor: '#FADCDC',
  },
  cashbackJarCard: {
    backgroundColor: '#E8F1FA',
  },
  cardArtworkWrap: {
    position: 'absolute',
    bottom: -2,
    left: 0,
    right: 0,
    height: '62%',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  cardArtworkImg: {
    width: '100%',
    height: '100%',
  },
  cardArtworkFadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 22,
  },
  cardTopTextWrap: {
    paddingTop: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    zIndex: 2,
  },
  cardTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  cardAmountWrap: {
    marginTop: 4,
    marginBottom: 4,
    alignItems: 'center',
  },
  cardSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  cardPillBtn: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardPillBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelGlyph: {
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  reelSymbol: {
    fontFamily: 'Inter_700Bold',
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    marginRight: 1,
  },
  adsSection: {
    marginTop: 28,
    paddingTop: 12,
    paddingBottom: 6,
    width: '100%',
  },
  adsSectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 21,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  adsScrollContent: {
    gap: STORY_GAP,
    paddingRight: 4,
  },
  productAdCardOuter: {
    flexDirection: 'row',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#090910',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  productPhotoPane: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    position: 'relative',
  },
  productPhotoImg: {
    width: '100%',
    height: '100%',
  },
  productBrandTag: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(17, 24, 39, 0.78)',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    maxWidth: '86%',
  },
  productBrandTagText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  productOfferPane: {
    flex: 1,
    paddingHorizontal: 9,
    paddingVertical: 9,
    justifyContent: 'space-between',
  },
  productOfferPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#10B981',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  productOfferPillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  productAdTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 15,
    color: '#FFFFFF',
  },
  productPriceBlock: {
    gap: 1,
  },
  productAdPrice: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  productAdPoints: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    fontWeight: '600',
    color: '#FBBF24',
  },
  productShopCta: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  productShopCtaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    fontWeight: '600',
    color: '#F9FAFB',
  },
  couponAdCardOuter: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  couponMediaBox: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    position: 'relative',
  },
  couponPhotoImg: {
    width: '100%',
    height: '100%',
  },
  couponFallbackBg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponFallbackMonogram: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  couponSaveBadge: {
    position: 'absolute',
    top: 7,
    right: 7,
    backgroundColor: '#EC4899',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    zIndex: 3,
  },
  couponSaveText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  couponBottomBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponBrandTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  bottomBar: {
    width: '100%',
    paddingTop: 10,
    backgroundColor: 'transparent',
  },
  okThanksBtn: {
    width: '100%',
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 5,
  },
  okThanksBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  mallBannerCard: {
    width: '100%',
    minHeight: 118,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    marginTop: 22,
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  mallBannerBgImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  mallBannerContent: {
    paddingHorizontal: 16,
    paddingVertical: 15,
    maxWidth: '82%',
    zIndex: 2,
  },
  mallBannerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16.5,
    fontWeight: '700',
    lineHeight: 21,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  mallBannerSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 3,
  },
  mallBannerCta: {
    alignSelf: 'flex-start',
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  mallBannerCtaText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  couponGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 14,
    marginTop: 22,
    marginBottom: 12,
    width: '100%',
  },
  couponGridCard: {
    width: '47.8%',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  couponGridTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  couponGridArrow: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  couponGridTitle: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
    color: '#111827',
    letterSpacing: -0.2,
  },
  couponGridSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#6B7280',
    marginTop: 3,
    marginBottom: 10,
  },
  couponGridImgWrap: {
    width: '100%',
    height: 112,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  couponImgFadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 14,
  },
  couponGridImg: {
    width: '100%',
    height: '100%',
  },
  adModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  adModalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  adModalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 16,
  },
  adModalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  adModalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    color: '#4B5563',
    marginBottom: 18,
  },
  adModalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  adModalPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adModalPrimaryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  adModalCloseBtn: {
    paddingHorizontal: 18,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adModalCloseText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
});
