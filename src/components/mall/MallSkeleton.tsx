import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Animated,
  Easing,
  Platform,
  StatusBar,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Set when the tabs layout showed MallSkeleton as a stand-in while the real Mall screen was being
 * built. MallScreen then reveals its content straight away instead of showing a second skeleton.
 */
let mallPlaceholderShown = false;
export const markMallPlaceholderShown = () => { mallPlaceholderShown = true; };
export const wasMallPlaceholderShown = () => mallPlaceholderShown;

export interface MallSkeletonProps {
  topInset?: number;
  isActive?: boolean;
}

export const MallSkeleton: React.FC<MallSkeletonProps> = React.memo(({ topInset = 24, isActive = true }) => {
  const pulseAnim = useState(() => new Animated.Value(0.4))[0];

  useEffect(() => {
    // Mall is pre-mounted in the background; don't pulse while its tab is hidden.
    if (!isActive) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.95,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => loop.stop();
  }, [isActive, pulseAnim]);

  return (
    <View style={styles.container}>
      {isActive && <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />}
      <View style={[styles.safeAreaTop, { height: topInset }]} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      >
        {/* ── 1. HEADER SKELETON ── */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Animated.View style={[styles.skeletonBone, styles.headerTitle, { opacity: pulseAnim }]} />
            <Animated.View style={[styles.skeletonBone, styles.headerSubtitle, { opacity: pulseAnim }]} />
          </View>
          <View style={styles.headerRight}>
            <Animated.View style={[styles.skeletonBone, styles.circleBtn, { opacity: pulseAnim }]} />
            <Animated.View style={[styles.skeletonBone, styles.circleBtn, { opacity: pulseAnim }]} />
          </View>
        </View>

        {/* ── 2. SEARCH BAR SKELETON ── */}
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchBarInner}>
            <Animated.View style={[styles.skeletonBone, styles.searchIconPlaceholder, { opacity: pulseAnim }]} />
            <Animated.View style={[styles.skeletonBone, styles.searchPlaceholderLine, { opacity: pulseAnim }]} />
            <Animated.View style={[styles.skeletonBone, styles.filterBtnPlaceholder, { opacity: pulseAnim }]} />
          </View>
        </View>

        {/* ── 3. HERO BANNER CAROUSEL SKELETON ── */}
        <Animated.View style={[styles.heroBannerCard, { opacity: pulseAnim }]}>
          <LinearGradient
            colors={['#F1F5F9', '#E2E8F0', '#F1F5F9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.bannerContentCol}>
            <View style={styles.bannerBadge} />
            <View style={styles.bannerTitleLine1} />
            <View style={styles.bannerTitleLine2} />
            <View style={styles.bannerSubLine} />
          </View>
          <View style={styles.bannerImageSilhouette} />
        </Animated.View>

        {/* ── 4. CATEGORY PILLS SKELETON ROW ── */}
        <View style={styles.categoriesRow}>
          {[1, 2, 3, 4].map((item) => (
            <Animated.View key={item} style={[styles.categoryPill, { opacity: pulseAnim }]}>
              <View style={styles.categoryPillTop}>
                <View style={styles.categoryPillLabel} />
                <View style={styles.categoryPillDiscount} />
              </View>
              <View style={styles.categoryPillCircle} />
            </Animated.View>
          ))}
        </View>

        {/* ── 5. FEATURED PRIVILEGES SECTION HEADER ── */}
        <View style={styles.sectionHeaderRow}>
          <Animated.View style={[styles.skeletonBone, styles.sectionTitle, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.skeletonBone, styles.sectionViewAll, { opacity: pulseAnim }]} />
        </View>

        {/* ── 6. 2-COLUMN PRODUCT GRID SKELETON ── */}
        <View style={styles.gridRow}>
          {[1, 2].map((card) => (
            <View key={card} style={styles.productCard}>
              <Animated.View style={[styles.productImagePlaceholder, { opacity: pulseAnim }]}>
                <View style={styles.imageInnerGlow} />
              </Animated.View>
              <View style={styles.cardInfoWrap}>
                <View style={styles.cardBrandRow}>
                  <Animated.View style={[styles.skeletonBone, styles.cardBrandTag, { opacity: pulseAnim }]} />
                  <Animated.View style={[styles.skeletonBone, styles.cardRatingTag, { opacity: pulseAnim }]} />
                </View>
                <Animated.View style={[styles.skeletonBone, styles.cardTitleLine, { opacity: pulseAnim }]} />
                <Animated.View style={[styles.skeletonBone, styles.cardSubtitleLine, { opacity: pulseAnim }]} />
                <View style={styles.cardPriceRow}>
                  <Animated.View style={[styles.skeletonBone, styles.cardPriceTag, { opacity: pulseAnim }]} />
                  <Animated.View style={[styles.skeletonBone, styles.cardPointsBadge, { opacity: pulseAnim }]} />
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* ── 7. THEMED STRIPE SKELETON ── */}
        <Animated.View style={[styles.curatedStripeCard, { opacity: pulseAnim }]}>
          <View style={styles.curatedStripeHeader}>
            <View style={styles.curatedStripeTitle} />
            <View style={styles.curatedStripeLink} />
          </View>
          <View style={styles.curatedBrandsRow}>
            {[1, 2, 3].map((b) => (
              <View key={b} style={styles.curatedBrandTile} />
            ))}
          </View>
        </Animated.View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
});

export default MallSkeleton;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  safeAreaTop: {
    backgroundColor: '#ffffff',
    width: '100%',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  skeletonBone: {
    backgroundColor: '#E2E8F0',
    borderRadius: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    gap: 6,
  },
  headerTitle: {
    width: 140,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  headerSubtitle: {
    width: 170,
    height: 12,
    borderRadius: 5,
    backgroundColor: '#EEF2F6',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchBarWrapper: {
    marginBottom: 16,
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  searchIconPlaceholder: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#CBD5E1',
  },
  searchPlaceholderLine: {
    flex: 1,
    height: 14,
    borderRadius: 6,
    backgroundColor: '#EEF2F6',
  },
  filterBtnPlaceholder: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E2E8F0',
  },
  heroBannerCard: {
    width: '100%',
    height: 155,
    borderRadius: 24,
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  bannerContentCol: {
    flex: 1,
    gap: 8,
    justifyContent: 'center',
  },
  bannerBadge: {
    width: 76,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#CBD5E1',
  },
  bannerTitleLine1: {
    width: 160,
    height: 18,
    borderRadius: 6,
    backgroundColor: '#94A3B8',
  },
  bannerTitleLine2: {
    width: 120,
    height: 18,
    borderRadius: 6,
    backgroundColor: '#94A3B8',
  },
  bannerSubLine: {
    width: 140,
    height: 11,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
    marginTop: 4,
  },
  bannerImageSilhouette: {
    width: 110,
    height: 110,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  categoriesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  categoryPill: {
    flex: 1,
    height: 70,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryPillTop: {
    width: '100%',
    gap: 4,
  },
  categoryPillLabel: {
    width: '75%',
    height: 9,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  categoryPillDiscount: {
    width: '55%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  categoryPillCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E2E8F0',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    width: 150,
    height: 16,
    borderRadius: 6,
    backgroundColor: '#CBD5E1',
  },
  sectionViewAll: {
    width: 60,
    height: 12,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  productCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  productImagePlaceholder: {
    width: '100%',
    height: 145,
    backgroundColor: '#EEF2F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageInnerGlow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  cardInfoWrap: {
    padding: 10,
    gap: 6,
    backgroundColor: '#ffffff',
  },
  cardBrandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardBrandTag: {
    width: 65,
    height: 9,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  cardRatingTag: {
    width: 32,
    height: 9,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  cardTitleLine: {
    width: '90%',
    height: 12,
    borderRadius: 5,
    backgroundColor: '#94A3B8',
  },
  cardSubtitleLine: {
    width: '60%',
    height: 10,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  cardPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  cardPriceTag: {
    width: 55,
    height: 14,
    borderRadius: 5,
    backgroundColor: '#64748B',
  },
  cardPointsBadge: {
    width: 42,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  curatedStripeCard: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 12,
    marginBottom: 20,
  },
  curatedStripeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  curatedStripeTitle: {
    width: 140,
    height: 14,
    borderRadius: 5,
    backgroundColor: '#94A3B8',
  },
  curatedStripeLink: {
    width: 70,
    height: 11,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  curatedBrandsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  curatedBrandTile: {
    width: (SCREEN_WIDTH - 64) / 3,
    height: 110,
    borderRadius: 14,
    backgroundColor: '#EEF2F6',
  },
});
