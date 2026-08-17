import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface MallProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallProductScreen({ onNavigate, onBack, data }: MallProductScreenProps) {
  const [isFav, setIsFav] = useState(false);

  const product = data?.product || {
    name: 'Sony WH-1000XM5',
    brand: 'Electronics',
    price: '₹28,990',
    rating: '4.9',
    iconName: 'Headphones',
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── HERO IMAGE HEADER ── */}
        <View style={styles.heroWrap}>
          <LinearGradient
            colors={['rgba(124,58,237,0.3)', '#13111C']}
            style={StyleSheet.absoluteFill}
          />
          <CikkaIcon name={product.iconName || 'ShoppingBag'} color="rgba(255,255,255,0.2)" size={96} />

          {/* Bottom fade into dark */}
          <LinearGradient
            colors={['transparent', '#050507']}
            style={styles.heroBottomFade}
          />

          {/* Top buttons */}
          <View style={styles.topButtonsRow}>
            <TouchableOpacity style={styles.glassBtn} onPress={onBack} activeOpacity={0.8}>
              <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.glassBtn}
              onPress={() => setIsFav(!isFav)}
              activeOpacity={0.8}
            >
              <CikkaIcon name="Heart" color={isFav ? '#F43F5E' : '#fff'} size={18} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── PRODUCT DETAILS ── */}
        <View style={styles.detailsBody}>
          <View style={styles.titlePriceRow}>
            <Text style={styles.prodName}>{product.name}</Text>
            <Text style={styles.prodPrice}>{product.price}</Text>
          </View>

          {/* Ratings & Brand */}
          <View style={styles.ratingRow}>
            <View style={styles.starsRow}>
              <CikkaIcon name="Star" color="#FBBF24" size={14} />
              <CikkaIcon name="Star" color="#FBBF24" size={14} />
              <CikkaIcon name="Star" color="#FBBF24" size={14} />
              <CikkaIcon name="Star" color="#FBBF24" size={14} />
              <CikkaIcon name="Star" color="#FBBF24" size={14} />
            </View>
            <Text style={styles.ratingText}>{product.rating} (128 Reviews)</Text>
          </View>

          {/* Description */}
          <Text style={styles.descText}>
            Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.
          </Text>

          {/* Trust Badges Row */}
          <View style={styles.trustRow}>
            <View style={styles.trustBadge}>
              <CikkaIcon name="CheckCircle" color="#4ADE80" size={22} />
              <Text style={styles.trustTitle}>Verified Seller</Text>
              <Text style={styles.trustSub}>{product.brand || 'Brand Official'}</Text>
            </View>

            <View style={styles.trustBadge}>
              <CikkaIcon name="Package" color="#A78BFA" size={22} />
              <Text style={styles.trustTitle}>7 Days Return</Text>
              <Text style={styles.trustSub}>Easy pickup</Text>
            </View>

            <View style={styles.trustBadge}>
              <CikkaIcon name="Shield" color="#FBBF24" size={22} />
              <Text style={styles.trustTitle}>100% Original</Text>
              <Text style={styles.trustSub}>Quality checked</Text>
            </View>
          </View>

          {/* Ratings Breakdown */}
          <Text style={styles.sectionTitle}>RATINGS & REVIEWS</Text>
          <View style={styles.reviewsCard}>
            <View style={styles.reviewsLeft}>
              <Text style={styles.ratingBig}>{product.rating || '4.8'}</Text>
              <View style={{ flexDirection: 'row', gap: 2, marginVertical: 4 }}>
                <CikkaIcon name="Star" color="#FBBF24" size={12} />
                <CikkaIcon name="Star" color="#FBBF24" size={12} />
                <CikkaIcon name="Star" color="#FBBF24" size={12} />
                <CikkaIcon name="Star" color="#FBBF24" size={12} />
                <CikkaIcon name="Star" color="#FBBF24" size={12} />
              </View>
              <Text style={styles.ratingsCount}>128 Ratings</Text>
            </View>

            <View style={styles.reviewsRight}>
              <View style={styles.barRow}>
                <Text style={styles.barStarNum}>5</Text>
                <View style={styles.barBg}>
                  <View style={[styles.barFill, { width: '80%' }]} />
                </View>
              </View>
              <View style={styles.barRow}>
                <Text style={styles.barStarNum}>4</Text>
                <View style={styles.barBg}>
                  <View style={[styles.barFill, { width: '15%' }]} />
                </View>
              </View>
              <View style={styles.barRow}>
                <Text style={styles.barStarNum}>3</Text>
                <View style={styles.barBg}>
                  <View style={[styles.barFill, { width: '5%' }]} />
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ── BOTTOM CTA BAR ── */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.addToCartBtn}
          onPress={() => onNavigate?.('cart')}
          activeOpacity={0.85}
        >
          <CikkaIcon name="ShoppingBag" color="#fff" size={18} />
          <Text style={styles.addToCartText}>Add to Cart</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollContent: { paddingBottom: 100 },

  /* Hero */
  heroWrap: {
    height: 320, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  heroBottomFade: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 60,
  },
  topButtonsRow: {
    position: 'absolute', top: 48, left: 20, right: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    zIndex: 50,
  },
  glassBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(20,20,28,0.6)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Details */
  detailsBody: { paddingHorizontal: 20, paddingTop: 10 },
  titlePriceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 8, gap: 12,
  },
  prodName: { flex: 1, fontSize: 22, fontWeight: '800', color: '#fff', lineHeight: 28 },
  prodPrice: { fontSize: 20, fontWeight: '800', color: '#A78BFA' },

  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  starsRow: { flexDirection: 'row', gap: 2 },
  ratingText: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },

  descText: { fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 20, marginBottom: 20 },

  /* Trust Badges */
  trustRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  trustBadge: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14, padding: 12, alignItems: 'center', gap: 4,
  },
  trustTitle: { fontSize: 10, fontWeight: '700', color: '#fff', textTransform: 'uppercase', textAlign: 'center' },
  trustSub: { fontSize: 10, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },

  /* Reviews */
  sectionTitle: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12,
  },
  reviewsCard: {
    flexDirection: 'row', gap: 20, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18, padding: 16,
  },
  reviewsLeft: { alignItems: 'center', flexShrink: 0 },
  ratingBig: { fontSize: 36, fontWeight: '900', color: '#fff', lineHeight: 38 },
  ratingsCount: { fontSize: 10, color: 'rgba(255,255,255,0.4)' },

  reviewsRight: { flex: 1, gap: 8 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barStarNum: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.6)', width: 10 },
  barBg: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#FBBF24', borderRadius: 3 },

  /* Bottom Bar */
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#050507', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 20, paddingVertical: 14, paddingBottom: 24,
  },
  addToCartBtn: {
    height: 52, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  addToCartText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
