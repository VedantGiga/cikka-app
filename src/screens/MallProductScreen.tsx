import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Dimensions, Image, TextInput, StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import { addToCart } from '@/utils/cartHelper';

const { width } = Dimensions.get('window');

export interface MallProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallProductScreen({ onNavigate, onBack, data }: MallProductScreenProps) {
  const [isFav, setIsFav] = useState(false);

  let product: any = null;
  if (data) {
    if (data.product) {
      if (typeof data.product === 'string') {
        try {
          product = JSON.parse(data.product);
        } catch (e) {
          product = { name: data.product };
        }
      } else {
        product = data.product;
      }
    } else if (data.item) {
      if (typeof data.item === 'string') {
        try {
          product = JSON.parse(data.item);
        } catch (e) {
          product = { name: data.item };
        }
      } else {
        product = data.item;
      }
    } else if (data.name) {
      product = data;
    } else {
      product = data;
    }
  }

  const name = product?.name || 'Summer Floral Dress';
  const brand = product?.brand || 'Zara Official';
  const price = product?.price || '₹3,990';
  const rating = product?.rating || '4.8';
  const originalPrice = product?.originalPrice || product?.oldPrice || product?.mrp || null;

  const PRODUCT_IMAGE_MAP: Record<string, string> = {
    'Matte Lipstick Set': 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80',
    'Minimalist Backpack': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
    'Running Shoes': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    'Summer Floral Dress': 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
    'Oversized Hoodie': 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80',
    'Silk Blouse': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
    'Classic Denim Jacket': 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
    'Linen Co-ord Set': 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    'Sneakers Pro': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    'Sony WH-1000XM5': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    'Premium Leather Wallet': 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&q=80',
    'Smart Fitness Watch': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    'AirPods Pro': 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=800&q=80',
    'Classic Jacket': 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
    'Summer Dress': 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    'Casual Tee': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80',
  };

  const heroImage =
    product?.image ||
    product?.img ||
    PRODUCT_IMAGE_MAP[name] ||
    'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80';

  const [activeImgIndex, setActiveImgIndex] = useState(0);

  const PRODUCT_GALLERIES: Record<string, string[]> = {
    'Summer Floral Dress': [
      'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
    ],
    'Oversized Hoodie': [
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&q=80',
      'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=800&q=80',
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80',
    ],
    'Silk Blouse': [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
      'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    ],
    'Classic Denim Jacket': [
      'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=800&q=80',
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80',
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80',
    ],
    'Linen Co-ord Set': [
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
      'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
    ],
    'Sneakers Pro': [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
      'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=800&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80',
    ],
    'Sony WH-1000XM5': [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&q=80',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
    ],
    'AirPods Pro': [
      'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=800&q=80',
      'https://images.unsplash.com/photo-1588423771073-b8903fbb85b5?w=800&q=80',
      'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=800&q=80',
    ],
    'Matte Lipstick Set': [
      'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80',
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
      'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
    ],
    'Minimalist Backpack': [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
      'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=800&q=80',
      'https://images.unsplash.com/photo-1546938576-6e6a64f317cc?w=800&q=80',
    ],
  };

  const galleryImages = PRODUCT_GALLERIES[name] || [
    heroImage,
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
    'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
  ];

  const SIMILAR_PRODUCTS = [
    { name: 'Classic Jacket', price: '₹2,499', img: 'https://images.unsplash.com/photo-1551028719-01c1eb5ca8cd?w=500&q=80' },
    { name: 'Silk Blouse', price: '₹1,899', img: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&q=80' },
  ];

  const TRENDING_PRODUCTS = [
    { name: 'Summer Dress', price: '₹1,999', img: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=500&q=80' },
    { name: 'Casual Tee', price: '₹899', img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500&q=80' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── HERO SLIDABLE GALLERY ── */}
        <View style={styles.heroWrap}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImgIndex(idx);
            }}
            style={{ flex: 1 }}
          >
            {galleryImages.map((imgUri, idx) => (
              <View key={idx} style={{ width, height: 440 }}>
                <Image
                  source={{ uri: imgUri }}
                  style={styles.heroImg}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>

          <LinearGradient
            colors={['transparent', '#050507']}
            style={styles.heroBottomFade}
            pointerEvents="none"
          />
          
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
          
          <View style={styles.paginationDots} pointerEvents="none">
            {galleryImages.map((_, idx) => (
              <View
                key={idx}
                style={[
                  idx === activeImgIndex ? styles.dotActive : styles.dotInactive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* ── PRODUCT DETAILS ── */}
        <View style={styles.detailsBody}>
          <View style={styles.titlePriceRow}>
            <Text style={styles.prodName}>{name}</Text>
            <Text style={styles.prodPrice}>{price}</Text>
          </View>

          <View style={styles.ratingRow}>
            <View style={styles.pointsPillDetail}>
              <CikkaIcon name="Gift" color="#A78BFA" size={14} />
              <Text style={styles.pointsPillDetailText}>
                Earn +{Math.round(parseInt((price || '').replace(/[^0-9]/g, ''), 10) * 0.1 || 250)} Reward Points on purchase
              </Text>
            </View>
          </View>

          <Text style={styles.descText}>
            Premium quality {name.toLowerCase()} by {brand}. Designed for maximum comfort, durability, and modern style.
          </Text>

          <View style={styles.trustRow}>
            <View style={styles.trustBadge}>
              <CikkaIcon name="CheckCircle" color="#4ADE80" size={20} />
              <Text style={styles.trustTitle}>VERIFIED SELLER</Text>
              <Text style={styles.trustSub}>{brand}</Text>
            </View>
            <View style={styles.trustBadge}>
              <CikkaIcon name="Package" color="#A78BFA" size={20} />
              <Text style={styles.trustTitle}>7 DAYS RETURN</Text>
              <Text style={styles.trustSub}>Easy pickup</Text>
            </View>
            <View style={styles.trustBadge}>
              <CikkaIcon name="Shield" color="#FBBF24" size={20} />
              <Text style={styles.trustTitle}>100% ORIGINAL</Text>
              <Text style={styles.trustSub}>Quality checked</Text>
            </View>
          </View>

          {/* Seller Pickup & Origin Dispatch Location Details */}
          {(() => {
            const isSneakers = name.toLowerCase().includes('sneaker') || name.toLowerCase().includes('footwear') || brand.toLowerCase().includes('nike');
            const isLinen = name.toLowerCase().includes('linen') || brand.toLowerCase().includes('fabindia');
            const pickupPin = isSneakers ? '122008' : isLinen ? '226005' : (product?.pickupPincode || '122008');
            const pickupCity = isSneakers ? 'Gurgaon, HR' : isLinen ? 'Lucknow, UP' : (product?.pickupCity || 'Seller Dispatch Hub');

            return (
              <View style={{
                backgroundColor: 'rgba(167, 139, 250, 0.08)',
                borderWidth: 1,
                borderColor: 'rgba(167, 139, 250, 0.25)',
                borderRadius: 16,
                padding: 14,
                marginVertical: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}>
                <View style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: 'rgba(167, 139, 250, 0.15)',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <CikkaIcon name="MapPin" color="#A78BFA" size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#A78BFA', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                    SELLER PICKUP &amp; DISPATCH PINCODE
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF', marginTop: 2 }}>
                    Dispatches from {pickupCity} ({pickupPin})
                  </Text>
                  <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 1 }}>
                    Shipway optimal courier SLA calculated from origin PIN {pickupPin}
                  </Text>
                </View>
              </View>
            );
          })()}

          {/* RATINGS & REVIEWS (Summary) */}
          <Text style={styles.sectionTitle}>RATINGS & REVIEWS</Text>
          <View style={styles.reviewsCard}>
            <View style={styles.reviewsLeft}>
              <Text style={styles.ratingBig}>4.9</Text>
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
              {[ {num: '5', w: '80%'}, {num: '4', w: '20%'}, {num: '3', w: '5%'} ].map((b, i) => (
                <View key={i} style={styles.barRow}>
                  <Text style={styles.barStarNum}>{b.num}</Text>
                  <View style={styles.barBg}>
                    <View style={[styles.barFill, { width: b.w as any }]} />
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* INDIVIDUAL REVIEWS */}
          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>RATINGS & REVIEWS</Text>
          <View style={styles.reviewsListCard}>
            <View style={styles.reviewHeaderMain}>
              <Text style={styles.ratingBigList}>4.8</Text>
              <View>
                <View style={{ flexDirection: 'row', gap: 2, marginBottom: 2 }}>
                  <CikkaIcon name="Star" color="#FBBF24" size={14} />
                  <CikkaIcon name="Star" color="#FBBF24" size={14} />
                  <CikkaIcon name="Star" color="#FBBF24" size={14} />
                  <CikkaIcon name="Star" color="#FBBF24" size={14} />
                  <CikkaIcon name="Star" color="#FBBF24" size={14} />
                </View>
                <Text style={styles.ratingsCount}>128 Ratings</Text>
              </View>
            </View>

            <View style={styles.reviewDivider} />

            <View style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <View style={[styles.avatar, { backgroundColor: '#6D28D9' }]}><Text style={styles.avatarText}>A</Text></View>
                <Text style={styles.reviewerName}>Aarav K.</Text>
                <View style={{ flex: 1 }} />
                <View style={styles.starsRowSmall}>
                  {[1,2,3,4,5].map(i => <CikkaIcon key={i} name="Star" color="#FBBF24" size={12} />)}
                </View>
              </View>
              <Text style={styles.reviewText}>Absolutely love the quality! Fits perfectly and the material feels very premium.</Text>
              <View style={styles.reviewHelpful}>
                <Text style={styles.helpfulText}>Helpful?</Text>
                <View style={styles.helpfulAction}><CikkaIcon name="ThumbsUp" size={12} color="rgba(255,255,255,0.4)" /><Text style={styles.helpfulText}>Yes</Text></View>
                <View style={styles.helpfulAction}><CikkaIcon name="ThumbsDown" size={12} color="rgba(255,255,255,0.4)" /><Text style={styles.helpfulText}>No</Text></View>
              </View>
            </View>
            
            <View style={styles.reviewDividerLight} />

            <View style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <View style={[styles.avatar, { backgroundColor: '#2563EB' }]}><Text style={styles.avatarText}>S</Text></View>
                <Text style={styles.reviewerName}>Sneha P.</Text>
                <View style={{ flex: 1 }} />
                <View style={styles.starsRowSmall}>
                  {[1,2,3,4].map(i => <CikkaIcon key={i} name="Star" color="#FBBF24" size={12} />)}
                </View>
              </View>
              <Text style={styles.reviewText}>Great purchase for the price. Delivery was slightly delayed but worth the wait.</Text>
              <View style={styles.reviewHelpful}>
                <Text style={styles.helpfulText}>Helpful?</Text>
                <View style={styles.helpfulAction}><CikkaIcon name="ThumbsUp" size={12} color="rgba(255,255,255,0.4)" /><Text style={styles.helpfulText}>Yes</Text></View>
                <View style={styles.helpfulAction}><CikkaIcon name="ThumbsDown" size={12} color="rgba(255,255,255,0.4)" /><Text style={styles.helpfulText}>No</Text></View>
              </View>
            </View>

            <View style={styles.reviewDividerLight} />

            <View style={styles.reviewItem}>
              <View style={styles.reviewHeader}>
                <View style={[styles.avatar, { backgroundColor: '#059669' }]}><Text style={styles.avatarText}>R</Text></View>
                <Text style={styles.reviewerName}>Rahul M.</Text>
                <View style={{ flex: 1 }} />
                <View style={styles.starsRowSmall}>
                  {[1,2,3,4,5].map(i => <CikkaIcon key={i} name="Star" color="#FBBF24" size={12} />)}
                </View>
              </View>
              <Text style={styles.reviewText}>Highly recommended! True to size and matches the photos exactly.</Text>
              <View style={styles.reviewHelpful}>
                <Text style={styles.helpfulText}>Helpful?</Text>
                <View style={styles.helpfulAction}><CikkaIcon name="ThumbsUp" size={12} color="rgba(255,255,255,0.4)" /><Text style={styles.helpfulText}>Yes</Text></View>
                <View style={styles.helpfulAction}><CikkaIcon name="ThumbsDown" size={12} color="rgba(255,255,255,0.4)" /><Text style={styles.helpfulText}>No</Text></View>
              </View>
            </View>

            <TouchableOpacity style={styles.readAllBtn}>
              <Text style={styles.readAllText}>Read All Reviews</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#A78BFA" />
            </TouchableOpacity>
          </View>

          {/* SIMILAR PRODUCTS */}
          <Text style={[styles.sectionTitle, { marginTop: 32 }]}>SIMILAR PRODUCTS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {SIMILAR_PRODUCTS.map((prod, i) => (
              <View key={i} style={styles.productCard}>
                <View style={styles.productImgWrap}>
                  <Image source={{ uri: prod.img }} style={styles.productImg} />
                  <View style={styles.productWishlist}>
                    <CikkaIcon name="Heart" size={14} color="#fff" />
                  </View>
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productCardName}>{prod.name}</Text>
                  <Text style={styles.productCardPrice}>{prod.price}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* TRENDING */}
          <Text style={[styles.sectionTitle, { marginTop: 32 }]}>TRENDING</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {TRENDING_PRODUCTS.map((prod, i) => (
              <View key={i} style={styles.productCard}>
                <View style={styles.productImgWrap}>
                  <Image source={{ uri: prod.img }} style={styles.productImg} />
                  <View style={styles.productWishlist}>
                    <CikkaIcon name="Heart" size={14} color="#fff" />
                  </View>
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productCardName}>{prod.name}</Text>
                  <Text style={styles.productCardPrice}>{prod.price}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Location & Cikka Pay */}
          <View style={styles.locationInputBox}>
            <CikkaIcon name="MapPin" size={18} color="rgba(255,255,255,0.4)" />
            <TextInput placeholder="Search..." placeholderTextColor="rgba(255,255,255,0.3)" style={styles.locInput} />
            <Text style={styles.locCheckTxt}>Check</Text>
          </View>

          <View style={styles.cikkaPayBanner}>
            <View style={styles.cikkaPayIconWrap}>
               <CikkaIcon name="CreditCard" size={20} color="#fff" />
            </View>
            <View>
              <Text style={styles.cikkaPayTitle}>Pay via Cikka Pay</Text>
              <Text style={styles.cikkaPaySub}>Earn 500 Rewards Points</Text>
            </View>
          </View>

        </View>
      </ScrollView>

      {/* ── BOTTOM CTA BAR ── */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.shareBtn}>
          <CikkaIcon name="Share2" size={22} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.addToCartBtn}
          onPress={async () => {
            const isSneakers = name.toLowerCase().includes('sneaker') || name.toLowerCase().includes('footwear') || brand.toLowerCase().includes('nike');
            const isLinen = name.toLowerCase().includes('linen') || brand.toLowerCase().includes('fabindia');
            const resolvedPin = isSneakers ? '122008' : isLinen ? '226005' : (product?.pickupPincode || '122008');

            const productData = {
              id: product?.id || name.toLowerCase().replace(/\s+/g, '-'),
              name: name,
              brand: brand,
              price: price,
              rawPrice: parseInt((price || '').replace(/[^0-9]/g, ''), 10) || 3990,
              image: heroImage,
              pincode: resolvedPin,
              pickupAddress: `Hub (${resolvedPin})`,
            };
            const updatedItems = await addToCart(productData);
            onNavigate?.('cart', { cartItems: updatedItems });
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.addToCartText}>Add to Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.addToCartBtn, { backgroundColor: '#7C3AED', marginLeft: 8 }]}
          onPress={async () => {
            const isSneakers = name.toLowerCase().includes('sneaker') || name.toLowerCase().includes('footwear') || brand.toLowerCase().includes('nike');
            const isLinen = name.toLowerCase().includes('linen') || brand.toLowerCase().includes('fabindia');
            const resolvedPin = isSneakers ? '122008' : isLinen ? '226005' : (product?.pickupPincode || '122008');
            const numPrice = parseInt((price || '').replace(/[^0-9]/g, ''), 10) || 3990;

            const productData = {
              id: product?.id || name.toLowerCase().replace(/\s+/g, '-'),
              name: name,
              brand: brand,
              price: price,
              rawPrice: numPrice,
              image: heroImage,
              pincode: resolvedPin,
              pickupAddress: `Hub (${resolvedPin})`,
            };
            const updatedItems = await addToCart(productData);
            onNavigate?.('cart', { cartItems: updatedItems });
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.addToCartText}>Buy Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollContent: { paddingBottom: 140 },

  /* Hero */
  heroWrap: {
    height: 440, position: 'relative',
  },
  heroImg: { width: '100%', height: '100%' },
  heroBottomFade: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 140,
  },
  topButtonsRow: {
    position: 'absolute', top: 48, left: 20, right: 20,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    zIndex: 50,
  },
  glassBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  paginationDots: {
    position: 'absolute', bottom: 20, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 6,
  },
  dotActive: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.7)' },
  dotInactive: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },

  /* Details */
  detailsBody: { paddingHorizontal: 20, paddingTop: 4 },
  titlePriceRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 8, gap: 12,
  },
  prodName: { flex: 1, fontSize: 22, fontWeight: '800', color: '#fff', lineHeight: 28 },
  prodPrice: { fontSize: 20, fontWeight: '800', color: '#A78BFA' },

  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  pointsPillDetail: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(167, 139, 250, 0.12)', borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.25)',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
  },
  pointsPillDetailText: { fontSize: 12, color: '#A78BFA', fontWeight: '700' },

  descText: { fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 22, marginBottom: 28 },

  /* Trust Badges */
  trustRow: { flexDirection: 'row', gap: 10, marginBottom: 32 },
  trustBadge: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 6,
  },
  trustTitle: { fontSize: 10, fontWeight: '800', color: '#fff', textTransform: 'uppercase', textAlign: 'center', letterSpacing: 0.5 },
  trustSub: { fontSize: 10, color: 'rgba(255,255,255,0.5)', textAlign: 'center' },

  /* Reviews Summary */
  sectionTitle: {
    fontSize: 13, fontWeight: '800', color: '#fff',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 16,
  },
  reviewsCard: {
    flexDirection: 'row', gap: 24, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20, padding: 20,
  },
  reviewsLeft: { alignItems: 'center', flexShrink: 0 },
  ratingBig: { fontSize: 42, fontWeight: '900', color: '#fff', lineHeight: 46 },
  ratingsCount: { fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 },

  reviewsRight: { flex: 1, gap: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barStarNum: { fontSize: 12, fontWeight: '800', color: '#fff', width: 10 },
  barBg: { flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: '#FBBF24', borderRadius: 3 },

  /* Reviews List */
  reviewsListCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20, padding: 20,
  },
  reviewHeaderMain: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ratingBigList: { fontSize: 36, fontWeight: '900', color: '#fff', lineHeight: 40 },
  reviewDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 20 },
  reviewDividerLight: { height: 1, backgroundColor: 'rgba(255,255,255,0.04)', marginVertical: 20 },
  
  reviewItem: { },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  reviewerName: { fontSize: 14, fontWeight: '700', color: '#fff' },
  starsRowSmall: { flexDirection: 'row', gap: 2 },
  reviewText: { fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 20, marginBottom: 12 },
  reviewHelpful: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  helpfulText: { fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },
  helpfulAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  readAllBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, paddingVertical: 14, marginTop: 20,
  },
  readAllText: { fontSize: 13, fontWeight: '700', color: '#A78BFA' },

  /* Product Cards */
  productCard: {
    width: 150, borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#110F15', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  productImgWrap: { height: 150, position: 'relative' },
  productImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  productWishlist: {
    position: 'absolute', top: 10, right: 10, width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center',
  },
  productInfo: { padding: 12 },
  productCardName: { fontSize: 12, fontWeight: '700', color: '#fff', marginBottom: 4 },
  productCardPrice: { fontSize: 12, fontWeight: '800', color: '#A78BFA' },

  /* Location */
  locationInputBox: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#110F15', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16, paddingHorizontal: 16, height: 56, marginTop: 32, marginBottom: 16,
  },
  locInput: { flex: 1, fontSize: 14, color: '#fff', fontWeight: '500' },
  locCheckTxt: { fontSize: 14, fontWeight: '800', color: '#A78BFA' },

  /* Cikka Pay Banner */
  cikkaPayBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#4C1D95', borderRadius: 16, padding: 16, marginBottom: 20,
  },
  cikkaPayIconWrap: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  cikkaPayTitle: { fontSize: 14, fontWeight: '800', color: '#fff', marginBottom: 2 },
  cikkaPaySub: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '500' },

  /* Bottom Bar */
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#050507', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 20, paddingVertical: 14, paddingBottom: 24,
    flexDirection: 'row', gap: 12,
  },
  shareBtn: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: '#110F15', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  addToCartBtn: {
    flex: 1, height: 56, borderRadius: 16, backgroundColor: '#6D28D9',
    alignItems: 'center', justifyContent: 'center',
  },
  addToCartText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
