import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Dimensions,
  Image,
  Modal,
  Pressable,
  Vibration,
} from 'react-native';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import { MALL_PRODUCTS, MallProduct } from './MallScreen';

const { width: SCREEN_W } = Dimensions.get('window');

export interface RatingsReviewsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

interface ReviewItem {
  id: string;
  name: string;
  verified: boolean;
  date: string;
  rating: number;
  comment: string;
  helpfulYes: number;
  helpfulNo: number;
  hasPhoto?: boolean;
  photos?: string[];
}

const getProductCustomerReviews = (product: MallProduct): ReviewItem[] => {
  const pImg = product?.image || 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&q=80';
  const cat = (product?.category || '').toLowerCase();

  let unboxingPhoto1 = 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&q=80';
  let unboxingPhoto2 = 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=600&q=80';
  let unboxingPhoto3 = 'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=600&q=80';

  if (cat.includes('shoe') || cat.includes('footwear')) {
    unboxingPhoto1 = 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80';
    unboxingPhoto2 = 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=80';
    unboxingPhoto3 = 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=600&q=80';
  } else if (cat.includes('cosmetic') || cat.includes('beauty')) {
    unboxingPhoto1 = 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&q=80';
    unboxingPhoto2 = 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&q=80';
    unboxingPhoto3 = 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=600&q=80';
  }

  return [
    {
      id: 'r1',
      name: 'Ananya R.',
      verified: true,
      date: '2 days ago',
      rating: 5,
      comment: 'Excellent quality product with great fitting and finish. Completely worth the purchase!',
      helpfulYes: 14,
      helpfulNo: 0,
      hasPhoto: true,
      photos: [pImg, unboxingPhoto1],
    },
    {
      id: 'r2',
      name: 'Vikram S.',
      verified: true,
      date: '4 days ago',
      rating: 5,
      comment: 'Superior luxury feel! Arrived in immaculate condition within 2 days. Highly recommended.',
      helpfulYes: 28,
      helpfulNo: 1,
      hasPhoto: true,
      photos: [unboxingPhoto2, pImg],
    },
    {
      id: 'r3',
      name: 'Pooja M.',
      verified: true,
      date: '1 week ago',
      rating: 5,
      comment: '100% genuine product. Battery life and camera are breathtaking. CI points earned made this a fantastic deal!',
      helpfulYes: 19,
      helpfulNo: 0,
      hasPhoto: false,
    },
    {
      id: 'r4',
      name: 'Rohan K.',
      verified: true,
      date: '2 weeks ago',
      rating: 4,
      comment: 'Worth every rupee spent. Exceptional craftsmanship, super fast delivery and seamless checkout.',
      helpfulYes: 12,
      helpfulNo: 2,
      hasPhoto: false,
    },
    {
      id: 'r5',
      name: 'Priyanka D.',
      verified: true,
      date: '3 weeks ago',
      rating: 5,
      comment: '100% genuine item, fits perfectly. Cikka points offer made it an unbelievable deal.',
      helpfulYes: 31,
      helpfulNo: 0,
      hasPhoto: true,
      photos: [pImg, unboxingPhoto3],
    },
    {
      id: 'r6',
      name: 'Aditya V.',
      verified: true,
      date: '1 month ago',
      rating: 5,
      comment: 'Unbeatable performance and premium luxury aesthetics. The customer support also assisted with delivery tracking flawlessly.',
      helpfulYes: 24,
      helpfulNo: 1,
      hasPhoto: false,
    },
    {
      id: 'r7',
      name: 'Tanvi K.',
      verified: true,
      date: '1 month ago',
      rating: 5,
      comment: 'Arrived nicely packaged in official branding box with warranty documents. Exceeded expectations!',
      helpfulYes: 16,
      helpfulNo: 0,
      hasPhoto: true,
      photos: [unboxingPhoto1],
    },
  ];
};

export default function RatingsReviewsScreen({ onNavigate, onBack, data }: RatingsReviewsScreenProps) {
  // Resolve Product Data
  const product: MallProduct = useMemo(() => {
    const rawId = Array.isArray(data?.id) ? data.id[0] : data?.id;
    if (rawId) {
      const found = MALL_PRODUCTS.find((p) => p.id === rawId);
      if (found) return found;
    }
    const rawProduct = Array.isArray(data?.product) ? data.product[0] : data?.product;
    if (rawProduct) {
      if (typeof rawProduct === 'string') {
        try {
          return JSON.parse(rawProduct);
        } catch (_) {}
      } else {
        return rawProduct;
      }
    }
    return MALL_PRODUCTS[0];
  }, [data]);

  const totalReviews = product.reviews || 2840;
  const ratingScore = product.rating || 4.9;

  const [activeFilter, setActiveFilter] = useState<'all' | '5' | '4' | 'photos'>('all');
  const [votes, setVotes] = useState<Record<string, 'yes' | 'no' | null>>({});
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const reviewsList = useMemo(() => getProductCustomerReviews(product), [product]);

  const handleVote = (reviewId: string, type: 'yes' | 'no') => {
    try {
      Vibration.vibrate(10);
    } catch (_) {}
    setVotes((prev) => ({
      ...prev,
      [reviewId]: prev[reviewId] === type ? null : type,
    }));
  };

  const filteredReviews = useMemo(() => {
    if (activeFilter === '5') {
      return reviewsList.filter((r) => r.rating === 5);
    }
    if (activeFilter === '4') {
      return reviewsList.filter((r) => r.rating === 4);
    }
    if (activeFilter === 'photos') {
      return reviewsList.filter((r) => r.hasPhoto);
    }
    return reviewsList;
  }, [activeFilter, reviewsList]);

  const fiveStarCount = Math.round(totalReviews * 0.85);
  const fourStarCount = Math.round(totalReviews * 0.10);
  const photosCount = 19;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <View style={styles.safeAreaTop} />

      {/* ── TOP HEADER (Back Button + Title + Close Button) ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.headerCircleBtn}
          activeOpacity={0.8}
          accessibilityLabel="Back"
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M15 18l-6-6 6-6" />
          </Svg>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Verified Customer Reviews</Text>

        <TouchableOpacity
          onPress={onBack}
          style={styles.headerCircleBtn}
          activeOpacity={0.8}
          accessibilityLabel="Close"
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="18" y1="6" x2="6" y2="18" />
            <Line x1="6" y1="6" x2="18" y2="18" />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* ── SCROLLABLE REVIEWS BODY ── */}
      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. 🛍️ Product Context Card */}
        <View style={styles.productContextCard}>
          <View style={styles.productThumbWrap}>
            <Image
              source={{ uri: product.image }}
              style={styles.productThumb}
              resizeMode="cover"
            />
          </View>
          <View style={styles.productMeta}>
            <Text style={styles.productTitle} numberOfLines={1}>
              {product.title}
            </Text>
            <View style={styles.productRatingRow}>
              <Text style={styles.productStar}>★</Text>
              <Text style={styles.productRatingNum}>{ratingScore}</Text>
              <Text style={styles.productDot}>·</Text>
              <Text style={styles.productVerifiedCount}>
                {totalReviews.toLocaleString('en-IN')} Verified Ratings
              </Text>
            </View>
          </View>
        </View>

        {/* 2. 📊 Overall Rating & Breakdown Card */}
        <View style={styles.breakdownCard}>
          <View style={styles.scoreCol}>
            <Text style={styles.bigRatingText}>{ratingScore}</Text>
            <View style={styles.starsRow}>
              <Text style={styles.starIcon}>★</Text>
              <Text style={styles.starIcon}>★</Text>
              <Text style={styles.starIcon}>★</Text>
              <Text style={styles.starIcon}>★</Text>
              <Text style={styles.starIcon}>★</Text>
            </View>
            <Text style={styles.overallRatingLabel}>Overall Rating</Text>
          </View>

          <View style={styles.scoreDivider} />

          <View style={styles.barsCol}>
            {/* 5 Star */}
            <View style={styles.barItem}>
              <Text style={styles.barStarLabel}>5★</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: '85%' }]} />
              </View>
              <Text style={styles.barPercentText}>85%</Text>
            </View>
            {/* 4 Star */}
            <View style={styles.barItem}>
              <Text style={styles.barStarLabel}>4★</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: '10%' }]} />
              </View>
              <Text style={styles.barPercentText}>10%</Text>
            </View>
            {/* 3 Star */}
            <View style={styles.barItem}>
              <Text style={styles.barStarLabel}>3★</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: '5%' }]} />
              </View>
              <Text style={styles.barPercentText}>5%</Text>
            </View>
          </View>
        </View>

        {/* 3. 🏷️ Filter Pills (Horizontal Scroll) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
        >
          <TouchableOpacity
            style={[styles.filterPill, activeFilter === 'all' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.filterPillText, activeFilter === 'all' && styles.filterPillTextActive]}>
              All ({totalReviews})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, activeFilter === '5' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('5')}
          >
            <Text style={[styles.filterPillText, activeFilter === '5' && styles.filterPillTextActive]}>
              5 Star ({fiveStarCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, activeFilter === '4' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('4')}
          >
            <Text style={[styles.filterPillText, activeFilter === '4' && styles.filterPillTextActive]}>
              4 Star ({fourStarCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, activeFilter === 'photos' && styles.filterPillActive]}
            activeOpacity={0.8}
            onPress={() => setActiveFilter('photos')}
          >
            <Text style={[styles.filterPillText, activeFilter === 'photos' && styles.filterPillTextActive]}>
              With Photos ({photosCount})
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* 4. 📝 Verified Reviews List */}
        <View style={styles.reviewsList}>
          {filteredReviews.map((rev) => {
            const currentVote = votes[rev.id];
            const yesCount = rev.helpfulYes + (currentVote === 'yes' ? 1 : 0);
            const noCount = rev.helpfulNo + (currentVote === 'no' ? 1 : 0);

            return (
              <View key={rev.id} style={styles.reviewCard}>
                {/* Header: Name + Verified Badge + Date */}
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewerMeta}>
                    <Text style={styles.reviewerName}>{rev.name}</Text>
                    {rev.verified && (
                      <View style={styles.verifiedBadge}>
                        <Text style={styles.verifiedBadgeText}>✓ Verified Buyer</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.reviewDate}>{rev.date}</Text>
                </View>

                {/* Star Rating */}
                <View style={styles.reviewStarsRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Text
                      key={s}
                      style={[
                        styles.reviewStarIcon,
                        s <= rev.rating ? styles.starFilled : styles.starEmpty,
                      ]}
                    >
                      ★
                    </Text>
                  ))}
                </View>

                {/* Comment Text */}
                <Text style={styles.reviewComment}>"{rev.comment}"</Text>

                {/* 📸 Customer Review Photos */}
                {rev.photos && rev.photos.length > 0 && (
                  <View style={styles.reviewPhotosRow}>
                    {rev.photos.map((photoUri, pIdx) => (
                      <TouchableOpacity
                        key={pIdx}
                        activeOpacity={0.88}
                        onPress={() => setSelectedPhoto(photoUri)}
                        style={styles.reviewPhotoWrap}
                      >
                        <Image
                          source={{ uri: photoUri }}
                          style={styles.reviewPhotoThumb}
                          resizeMode="cover"
                        />
                        <View style={styles.reviewPhotoZoomBadge}>
                          <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4}>
                            <Circle cx="11" cy="11" r="8" />
                            <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                          </Svg>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Helpful Voting Row */}
                <View style={styles.helpfulRow}>
                  <Text style={styles.helpfulPrompt}>Was this helpful?</Text>
                  <TouchableOpacity
                    style={[
                      styles.votePill,
                      currentVote === 'yes' && styles.votePillActiveYes,
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    activeOpacity={0.7}
                    onPress={() => handleVote(rev.id, 'yes')}
                  >
                    <Text style={[styles.votePillText, currentVote === 'yes' && styles.votePillTextActiveYes]}>
                      👍 Yes ({yesCount})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.votePill,
                      currentVote === 'no' && styles.votePillActiveNo,
                      Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                    ]}
                    activeOpacity={0.7}
                    onPress={() => handleVote(rev.id, 'no')}
                  >
                    <Text style={[styles.votePillText, currentVote === 'no' && styles.votePillTextActiveNo]}>
                      👎 No ({noCount})
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── FULL SCREEN CUSTOMER REVIEW PHOTO VIEWER LIGHTBOX ── */}
      <Modal
        visible={!!selectedPhoto}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <Pressable
          style={styles.photoLightboxOverlay}
          onPress={() => setSelectedPhoto(null)}
        >
          <View style={styles.photoLightboxCard}>
            <TouchableOpacity
              style={styles.photoLightboxCloseBtn}
              onPress={() => setSelectedPhoto(null)}
              activeOpacity={0.8}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
            {selectedPhoto && (
              <Image
                source={{ uri: selectedPhoto }}
                style={styles.photoLightboxImage}
                resizeMode="contain"
              />
            )}
            <Text style={styles.photoLightboxCaption}>Verified Customer Unboxing Photo</Text>
          </View>
        </Pressable>
      </Modal>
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

  /* ── TOP HEADER ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },

  /* ── SCROLL BODY ── */
  scrollBody: {
    flex: 1,
    backgroundColor: '#fbfcfd',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },

  /* ── PRODUCT CONTEXT CARD ── */
  productContextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  productThumbWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#09090b',
  },
  productThumb: {
    width: '100%',
    height: '100%',
  },
  productMeta: {
    flex: 1,
    gap: 3,
  },
  productTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  productRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  productStar: {
    fontSize: 12,
    color: '#f59e0b',
  },
  productRatingNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f59e0b',
  },
  productDot: {
    fontSize: 12,
    color: '#64748b',
  },
  productVerifiedCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7c3aed',
  },

  /* ── BREAKDOWN CARD ── */
  breakdownCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  scoreCol: {
    alignItems: 'center',
    paddingRight: 6,
    minWidth: 85,
  },
  bigRatingText: {
    fontSize: 38,
    fontWeight: '900',
    color: '#0f172a',
    lineHeight: 40,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
    marginVertical: 4,
  },
  starIcon: {
    fontSize: 12,
    color: '#f59e0b',
  },
  overallRatingLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  scoreDivider: {
    width: 1,
    height: '80%',
    backgroundColor: '#e2e8f0',
  },
  barsCol: {
    flex: 1,
    gap: 8,
  },
  barItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barStarLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
    width: 20,
  },
  barTrack: {
    flex: 1,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: 3.5,
  },
  barPercentText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748b',
    width: 32,
    textAlign: 'right',
  },

  /* ── FILTER PILLS ROW ── */
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  filterPillActive: {
    backgroundColor: '#09090b',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },

  /* ── REVIEWS LIST ── */
  reviewsList: {
    gap: 12,
    paddingTop: 4,
  },
  reviewCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewerName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  verifiedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#d1fae5',
  },
  verifiedBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#047857',
  },
  reviewDate: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94a3b8',
  },
  reviewStarsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewStarIcon: {
    fontSize: 12,
  },
  starFilled: {
    color: '#f59e0b',
  },
  starEmpty: {
    color: '#cbd5e1',
  },
  reviewComment: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
    fontWeight: '500',
  },
  reviewPhotosRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  reviewPhotoWrap: {
    width: 72,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  reviewPhotoThumb: {
    width: '100%',
    height: '100%',
  },
  reviewPhotoZoomBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpfulRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  helpfulPrompt: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  votePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  votePillActiveYes: {
    backgroundColor: '#ede9fe',
    borderColor: '#c4b5fd',
  },
  votePillActiveNo: {
    backgroundColor: '#fee2e2',
    borderColor: '#fca5a5',
  },
  votePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  votePillTextActiveYes: {
    color: '#7c3aed',
    fontWeight: '800',
  },
  votePillTextActiveNo: {
    color: '#dc2626',
    fontWeight: '800',
  },
  photoLightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  photoLightboxCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0f172a',
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    position: 'relative',
    paddingBottom: 16,
  },
  photoLightboxCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  photoLightboxImage: {
    width: '100%',
    height: 340,
    backgroundColor: '#0f172a',
  },
  photoLightboxCaption: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
  },
});
