import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, TextInput, Dimensions, Image, Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

/* ── AD CAROUSEL SLIDES ── */
const AD_SLIDES = [
  {
    img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    tag: 'PRESTIGE TIMEPIECES',
    tagColor: '#E2E8F0',
    title: 'Time is the\nRarest Luxury.',
    btnText: 'Discover →',
    btnBg: 'rgba(255,255,255,0.12)',
    btnBorder: 'rgba(255,255,255,0.4)',
  },
  {
    img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    tag: 'AUDIO TECH',
    tagColor: '#A78BFA',
    title: 'Pure Sound.\nZero Limits.',
    btnText: 'Pre-Order →',
    btnBg: '#7C3AED',
    btnBorder: '#7C3AED',
  },
  {
    img: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    tag: 'NOIR COLLECTION 2025',
    tagColor: '#D4A853',
    title: 'Elevate Your\nWardrobe.',
    btnText: 'Explore →',
    btnBg: 'rgba(255,255,255,0.15)',
    btnBorder: 'rgba(255,255,255,0.35)',
  },
  {
    img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    tag: 'LIMITED DROP',
    tagColor: '#3B82F6',
    title: 'The Drop.\nApril 25.',
    btnText: 'Get Notified →',
    btnBg: '#3B82F6',
    btnBorder: '#3B82F6',
  },
  {
    img: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',
    tag: 'BEAUTY BY SCIENCE',
    tagColor: '#F59E0B',
    title: 'Radiance\nRitual.',
    btnText: 'Shop Now →',
    btnBg: 'rgba(255,255,255,0.15)',
    btnBorder: 'rgba(255,255,255,0.35)',
  },
];

/* ── CATEGORIES ── */
const CATEGORIES = [
  { label: 'Cosmetic', icon: 'Sparkles' },
  { label: 'Electronics', icon: 'Smartphone' },
  { label: 'Fashion', icon: 'Shirt' },
  { label: 'Retail', icon: 'ShoppingBag' },
];

/* ── FEATURED PRODUCTS ── */
const FEATURED_PRODUCTS = [
  {
    name: 'Summer Floral Dress',
    brand: 'Zara Official',
    price: '₹3,990',
    rating: '4.8',
    iconName: 'Shirt',
    bgGradient: ['rgba(139,92,246,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: false,
  },
  {
    name: 'Sony WH-1000XM5',
    brand: 'Electronics',
    price: '₹28,990',
    rating: '4.9',
    iconName: 'Headphones',
    bgGradient: ['rgba(59,130,246,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: true,
  },
  {
    name: 'Premium Leather Wallet',
    brand: "Levi's",
    price: '₹1,499',
    rating: '4.6',
    iconName: 'Wallet',
    bgGradient: ['rgba(245,158,11,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: false,
  },
  {
    name: 'Smart Fitness Watch',
    brand: 'Electronics',
    price: '₹4,999',
    rating: '4.7',
    iconName: 'Watch',
    bgGradient: ['rgba(16,185,129,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: true,
  },
];

/* ── BRANDS ── */
const BRANDS = [
  { name: 'Apple', icon: 'Smartphone' },
  { name: 'Nike', icon: 'Footprints' },
  { name: 'Sony', icon: 'Tv' },
  { name: 'Zara', icon: 'Sparkles' },
  { name: 'Samsung', icon: 'Tablet' },
  { name: "Levi's", icon: 'Shirt' },
  { name: 'H&M', icon: 'ShoppingBag' },
  { name: 'Puma', icon: 'Zap' },
];

/* ── TRENDING PRODUCTS ── */
const TRENDING_PRODUCTS = [
  {
    name: 'AirPods Pro',
    brand: 'Apple',
    price: '₹24,900',
    rating: '4.9',
    iconName: 'Headphones',
    bgGradient: ['rgba(255,255,255,0.1)', 'rgba(18,17,24,1)'] as const,
    sale: false,
  },
  {
    name: 'Classic Denim Jacket',
    brand: "Levi's",
    price: '₹5,490',
    rating: '4.5',
    iconName: 'Shirt',
    bgGradient: ['rgba(59,130,246,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: true,
  },
];

/* ── YOUR INTEREST ── */
const INTEREST_PRODUCTS = [
  {
    name: 'Silk Blouse',
    price: '₹7,290',
    iconName: 'Shirt',
    bgGradient: ['rgba(236,72,153,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: false,
  },
  {
    name: 'Oversized Hoodie',
    price: '₹2,490',
    iconName: 'Shirt',
    bgGradient: ['rgba(244,63,94,0.2)', 'rgba(18,17,24,1)'] as const,
    sale: true,
  },
];

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function MallScreen({ onNavigate }: MallScreenProps) {
  const [search, setSearch] = useState('');
  const [adIndex, setAdIndex] = useState(0);
  const adScrollRef = useRef<ScrollView>(null);

  // Auto carousel slide timer
  useEffect(() => {
    const timer = setInterval(() => {
      setAdIndex((prev) => {
        const next = (prev + 1) % AD_SLIDES.length;
        adScrollRef.current?.scrollTo({ x: next * width, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        {/* ── STICKY HEADER (Cikka Mall + Search Bar) ── */}
        <View style={styles.stickyHeader}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Cikka Mall</Text>
              <Text style={styles.headerSub}>Credit Card Exclusive</Text>
            </View>
            <View style={styles.headerIcons}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => onNavigate?.('favorites')}
                activeOpacity={0.8}
              >
                <CikkaIcon name="Heart" color="#F43F5E" size={17} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => onNavigate?.('cart')}
                activeOpacity={0.8}
              >
                <CikkaIcon name="ShoppingBag" color="#A78BFA" size={17} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Search bar */}
          <View style={styles.searchWrap}>
            <CikkaIcon name="Search" color="rgba(255,255,255,0.3)" size={15} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search for products, brands, categories..."
              placeholderTextColor="rgba(255,255,255,0.35)"
            />
          </View>
        </View>

        {/* ── TOP AD CAROUSEL (400px height poster slider) ── */}
        <View style={styles.adCarouselWrap}>
          <ScrollView
            ref={adScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setAdIndex(idx);
            }}
          >
            {AD_SLIDES.map((slide, i) => (
              <View key={i} style={styles.adSlide}>
                <Image source={{ uri: slide.img }} style={styles.adImg} resizeMode="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(9,7,12,0.95)']}
                  style={styles.adOverlay}
                />
                <View style={styles.adContent}>
                  <Text style={[styles.adTag, { color: slide.tagColor }]}>{slide.tag}</Text>
                  <Text style={styles.adTitle}>{slide.title}</Text>
                  <TouchableOpacity
                    style={[styles.adBtn, { backgroundColor: slide.btnBg, borderColor: slide.btnBorder }]}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.adBtnText}>{slide.btnText}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Dots Indicator */}
          <View style={styles.adDots}>
            {AD_SLIDES.map((_, i) => (
              <View
                key={i}
                style={[styles.adDot, i === adIndex ? styles.adDotActive : styles.adDotInactive]}
              />
            ))}
          </View>
        </View>

        <View style={styles.sectionBody}>
          {/* ── CATEGORIES ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Categories</Text>
            <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'All' })}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.categoriesGrid}>
            {CATEGORIES.map((cat, i) => (
              <TouchableOpacity
                key={i}
                style={styles.categoryItem}
                onPress={() => onNavigate?.('mall-category', { category: cat.label })}
                activeOpacity={0.8}
              >
                <View style={styles.categoryIconWrap}>
                  <CikkaIcon name={cat.icon} color="rgba(255,255,255,0.6)" size={22} />
                </View>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── FEATURED PRODUCTS ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Featured</Text>
            <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'Featured' })}>
              <Text style={styles.viewAllText}>Explore All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.productGrid}>
            {FEATURED_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.productCard}
                onPress={() => onNavigate?.('mall-product', { product: prod })}
                activeOpacity={0.85}
              >
                <LinearGradient colors={prod.bgGradient} style={styles.productHero}>
                  <CikkaIcon name={prod.iconName} color="rgba(255,255,255,0.2)" size={52} />
                  <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                    <CikkaIcon name="Heart" color="#fff" size={13} />
                  </TouchableOpacity>
                  {prod.sale && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </LinearGradient>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                  <Text style={styles.productBrand}>{prod.brand}</Text>
                  <View style={styles.productPriceRow}>
                    <Text style={styles.productPrice}>{prod.price}</Text>
                    <Text style={styles.productRating}>★ {prod.rating}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── ADVERTISEMENT POSTER 1 ── */}
        <View style={styles.posterWrap}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80' }}
            style={styles.posterImg}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['#050507', 'transparent', 'rgba(9,7,12,0.9)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.posterContent}>
            <View style={styles.posterSubtitleRow}>
              <View style={styles.posterLine} />
              <Text style={styles.posterSubtitle}>SUMMER COLLECTION</Text>
            </View>
            <Text style={styles.posterTitle}>Elevate Your{'\n'}Wardrobe.</Text>
            <TouchableOpacity style={styles.posterBtn} activeOpacity={0.85}>
              <Text style={styles.posterBtnText}>Explore Now</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionBody}>
          {/* ── SEARCH BY BRANDS ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Search by Brands</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brandsRow}
            style={{ marginBottom: 24, marginLeft: -20, paddingLeft: 20 }}
          >
            {BRANDS.map((b, i) => (
              <TouchableOpacity
                key={i}
                style={styles.brandItem}
                onPress={() => onNavigate?.('mall-category', { category: b.name })}
                activeOpacity={0.8}
              >
                <View style={styles.brandCircle}>
                  <CikkaIcon name={b.icon} color="#fff" size={24} />
                </View>
                <Text style={styles.brandName}>{b.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* ── TRENDING 🔥 ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Trending 🔥</Text>
          </View>

          <View style={styles.productGrid}>
            {TRENDING_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.productCard}
                onPress={() => onNavigate?.('mall-product', { product: prod })}
                activeOpacity={0.85}
              >
                <LinearGradient colors={prod.bgGradient} style={styles.productHero}>
                  <CikkaIcon name={prod.iconName} color="rgba(255,255,255,0.2)" size={52} />
                  <TouchableOpacity style={styles.wishlistBtn} activeOpacity={0.8}>
                    <CikkaIcon name="Heart" color="#fff" size={13} />
                  </TouchableOpacity>
                  {prod.sale && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </LinearGradient>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                  <Text style={styles.productBrand}>{prod.brand}</Text>
                  <View style={styles.productPriceRow}>
                    <Text style={styles.productPrice}>{prod.price}</Text>
                    <Text style={styles.productRating}>★ {prod.rating}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── ADVERTISEMENT POSTER 2 ── */}
        <View style={styles.posterWrap}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800&q=80' }}
            style={styles.posterImg}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['#050507', 'transparent', 'rgba(9,7,12,0.9)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.posterContent}>
            <View style={styles.posterSubtitleRow}>
              <View style={[styles.posterLine, { backgroundColor: '#38BDF8' }]} />
              <Text style={[styles.posterSubtitle, { color: '#38BDF8' }]}>NEW AUDIO TECH</Text>
            </View>
            <Text style={styles.posterTitle}>Immerse in{'\n'}Sound.</Text>
            <TouchableOpacity
              style={[styles.posterBtn, { backgroundColor: '#38BDF8', borderWidth: 0 }]}
              activeOpacity={0.85}
            >
              <Text style={[styles.posterBtnText, { color: '#0F172A' }]}>Pre-order</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── YOUR INTEREST ── */}
        <View style={styles.sectionBody}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Your Interest</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.interestRow}
            style={{ marginLeft: -20, paddingLeft: 20 }}
          >
            {INTEREST_PRODUCTS.map((prod, i) => (
              <TouchableOpacity
                key={i}
                style={styles.interestCard}
                onPress={() => onNavigate?.('mall-product', { product: prod })}
                activeOpacity={0.85}
              >
                <LinearGradient colors={prod.bgGradient} style={styles.interestHero}>
                  <CikkaIcon name={prod.iconName} color="rgba(255,255,255,0.2)" size={42} />
                  {prod.sale && (
                    <View style={styles.saleBadgeSmall}>
                      <Text style={styles.saleBadgeText}>SALE</Text>
                    </View>
                  )}
                </LinearGradient>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={1}>{prod.name}</Text>
                  <Text style={styles.productPrice}>{prod.price}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070c' },
  scroll: { flex: 1, backgroundColor: '#09070c' },
  scrollContent: { paddingBottom: 88 },

  /* Sticky Header */
  stickyHeader: {
    backgroundColor: '#09070c',
    paddingHorizontal: 20, paddingTop: 48, paddingBottom: 16,
    zIndex: 50,
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.5, marginBottom: 2 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.38)' },
  headerIcons: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 12, height: 42, paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, color: '#fff', fontSize: 13 },

  /* Top Ad Carousel */
  adCarouselWrap: { height: 400, position: 'relative', marginBottom: 20 },
  adSlide: { width, height: 400, position: 'relative' },
  adImg: { width: '100%', height: '100%' },
  adOverlay: { position: 'absolute', inset: 0 },
  adContent: { position: 'absolute', bottom: 28, left: 24, right: 24 },
  adTag: { fontSize: 9, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 8 },
  adTitle: { fontSize: 26, fontWeight: '800', color: '#fff', lineHeight: 30, letterSpacing: -0.5, marginBottom: 14 },
  adBtn: {
    paddingHorizontal: 22, paddingVertical: 10, borderRadius: 30,
    borderWidth: 1, alignSelf: 'flex-start',
  },
  adBtnText: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },

  adDots: { position: 'absolute', bottom: 16, right: 24, flexDirection: 'row', gap: 5 },
  adDot: { height: 3, borderRadius: 2 },
  adDotActive: { width: 16, backgroundColor: '#fff' },
  adDotInactive: { width: 5, backgroundColor: 'rgba(255,255,255,0.3)' },

  /* Sections */
  sectionBody: { paddingHorizontal: 20 },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 12, marginTop: 4,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
  viewAllText: { fontSize: 11, fontWeight: '600', color: '#A78BFA' },

  /* Categories */
  categoriesGrid: {
    flexDirection: 'row', gap: 10, marginBottom: 24,
  },
  categoryItem: { flex: 1, alignItems: 'center', gap: 6 },
  categoryIconWrap: {
    width: '100%', aspectRatio: 1, borderRadius: 14,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
  },
  categoryLabel: { fontSize: 10, color: 'rgba(255,255,255,0.45)', fontWeight: '500' },

  /* Product Cards Grid */
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  productCard: {
    width: (width - 50) / 2,
    backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, overflow: 'hidden',
  },
  productHero: {
    height: 140, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  wishlistBtn: {
    position: 'absolute', top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center', justifyContent: 'center',
  },
  saleBadge: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: '#EF4444', borderRadius: 5,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  saleBadgeSmall: {
    position: 'absolute', top: 6, left: 6,
    backgroundColor: '#EF4444', borderRadius: 4,
    paddingHorizontal: 4, paddingVertical: 2,
  },
  saleBadgeText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  productInfo: { padding: 10 },
  productName: { fontSize: 12, fontWeight: '600', color: '#fff', marginBottom: 2 },
  productBrand: { fontSize: 10, color: 'rgba(255,255,255,0.35)', marginBottom: 6 },
  productPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 13, fontWeight: '700', color: '#fff' },
  productRating: { fontSize: 10, color: '#FBBF24', fontWeight: '600' },

  /* Posters */
  posterWrap: {
    width: '100%', height: 452, marginBottom: 24, position: 'relative', overflow: 'hidden', backgroundColor: '#000',
  },
  posterImg: { width: '100%', height: '100%', opacity: 0.85 },
  posterContent: {
    position: 'absolute', bottom: 0, left: 0, right: 0, padding: 32, paddingHorizontal: 24,
  },
  posterSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  posterLine: { width: 24, height: 1, backgroundColor: '#A78BFA' },
  posterSubtitle: { fontSize: 10, fontWeight: '800', color: '#A78BFA', letterSpacing: 3, textTransform: 'uppercase' },
  posterTitle: { fontSize: 36, fontWeight: '800', color: '#fff', lineHeight: 40, letterSpacing: -1, marginBottom: 16 },
  posterBtn: {
    alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 30, paddingHorizontal: 28, paddingVertical: 12,
  },
  posterBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  /* Brands Row */
  brandsRow: { gap: 12, paddingRight: 20 },
  brandItem: { alignItems: 'center' },
  brandCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  brandName: { fontSize: 10, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },

  /* Interest Row */
  interestRow: { gap: 12, paddingRight: 20, paddingBottom: 10 },
  interestCard: {
    width: 140, borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  interestHero: {
    height: 110, alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
});
