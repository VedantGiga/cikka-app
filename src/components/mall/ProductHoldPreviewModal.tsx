import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import MallShareModal from '@/components/mall/MallShareModal';
import { getCIPointsForPrice } from '@/data/mallCatalog';
import type { MallProduct } from '@/screens/MallScreen';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image as RNImage,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import Reanimated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line, Path, Polygon, Polyline } from 'react-native-svg';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const getDefaultRatio = (item: MallProduct | null) => {
  if (!item) return 0.8;
  const cat = (item.category || '').toLowerCase();
  if (cat.includes('electr') || cat.includes('gadget') || cat.includes('tech')) return 1.0;
  if (cat.includes('sneaker') || cat.includes('footwear') || cat.includes('shoe')) return 1.0;
  return 0.8; // Fashion, apparel, catalog standard 4:5
};

export interface OriginLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProductHoldPreviewModalProps {
  visible: boolean;
  product: MallProduct | null;
  originLayout?: OriginLayout | null;
  onClose: () => void;
  isFav?: boolean;
  isRewardStore?: boolean;
  onToggleWishlist?: () => void;
  onPressProduct?: (product: MallProduct) => void;
  onAddToCart?: (product: MallProduct) => void;
}

export const ProductHoldPreviewModal: React.FC<ProductHoldPreviewModalProps> = ({
  visible,
  product,
  originLayout,
  onClose,
  isFav = false,
  isRewardStore = false,
  onToggleWishlist,
  onPressProduct,
}) => {
  const [modalMode, setModalMode] = useState<'preview' | 'share'>('preview');
  const [activeProduct, setActiveProduct] = useState<MallProduct | null>(product);
  const [imageRatio, setImageRatio] = useState<number>(() => getDefaultRatio(product));
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const isClosingRef = useRef(false);
  const pendingCallbackRef = useRef<(() => void) | null>(null);
  const imageScrollRef = useRef<ScrollView | null>(null);

  // Responsive card width (fits inside screen comfortably, max 348)
  const cardWidth = Math.min(SCREEN_W - 44, 348);
  const maxImageHeight = Math.min(440, Math.round(SCREEN_H * 0.50));
  const minImageHeight = 300;
  const dynamicImageHeight = Math.max(
    minImageHeight,
    Math.min(maxImageHeight, Math.round(cardWidth / (imageRatio || 0.8)))
  );

  // Reanimated shared values running 100% on GPU/UI thread
  const backdropOpacity = useSharedValue(0);
  const previewScale = useSharedValue(0.7);
  const previewTranslateX = useSharedValue(0);
  const previewTranslateY = useSharedValue(0);
  const previewOpacity = useSharedValue(0);
  const shareMorphProgress = useSharedValue(0);

  useEffect(() => {
    if (visible && product) {
      isClosingRef.current = false;
      setActiveProduct(product);
      setModalMode('preview');
      setActiveImageIdx(0);
      requestAnimationFrame(() => {
        imageScrollRef.current?.scrollTo({ x: 0, animated: false });
      });
      const defRatio = getDefaultRatio(product);
      setImageRatio(defRatio);

      const url = product.image || (product.images && product.images[0]) || '';
      if (url) {
                if (Platform.OS === 'web' && typeof window !== 'undefined') {
                  const img = new (window as any).Image();
                  img.src = url;
                  img.onload = () => {
                    if (img.naturalWidth && img.naturalHeight && img.naturalHeight > 0) {
                      const r = img.naturalWidth / img.naturalHeight;
                      if (r > 0.45 && r < 2.5) setImageRatio(r);
                    }
                  };
                } else {
                  RNImage.getSize(
                    url,
                    (w, h) => {
                      if (w > 0 && h > 0) {
                        const r = w / h;
                        if (r > 0.45 && r < 2.5) {
                          setImageRatio(r);
                        }
                      }
      },
      () => { }
          );
}
      }

// Fluid 60fps Apple Peek & Pop spring running on GPU thread
previewScale.value = 0.88;
previewOpacity.value = 0;
backdropOpacity.value = 0;
shareMorphProgress.value = 0;

backdropOpacity.value = withTiming(1, { duration: 160 });
previewOpacity.value = withTiming(1, { duration: 130 });
previewScale.value = withSpring(1, { damping: 20, stiffness: 340, mass: 0.7 });
    }
  }, [visible, product]);

const p = activeProduct || product;
const productImages = useMemo(() => {
  if (!p) return [];
  const list: string[] = [];
  const primary = p.image || (p as any)?.imageUrl || (p as any)?.img;
  if (primary && typeof primary === 'string' && primary.trim()) {
    list.push(primary);
  }
  if (Array.isArray(p.images)) {
    for (const uri of p.images) {
      if (typeof uri === 'string' && uri.trim() && !list.includes(uri)) {
        list.push(uri);
      }
    }
  }
  if (list.length === 0) {
    list.push('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80');
  }
  return list;
}, [p]);

const handleFinishClose = () => {
  isClosingRef.current = false;
  onClose();
  setModalMode('preview');
  const cb = pendingCallbackRef.current;
  pendingCallbackRef.current = null;
  if (typeof cb === 'function') {
    try {
      cb();
    } catch (err) {
      console.error('Error executing preview close callback:', err);
    }
  }
};

const closeWithAnimation = (onDone?: unknown) => {
  if (isClosingRef.current) return;
  isClosingRef.current = true;
  pendingCallbackRef.current = typeof onDone === 'function' ? (onDone as () => void) : null;
  backdropOpacity.value = withTiming(0, { duration: 140 });
  previewOpacity.value = withTiming(0, { duration: 120 });
  previewScale.value = withTiming(0.92, { duration: 140 }, (finished) => {
    if (finished) {
      runOnJS(handleFinishClose)();
    }
  });
};

const handleOpenShare = () => {
  try {
    Vibration.vibrate(20);
} catch (_) { }
    shareMorphProgress.value = 0;
    setModalMode('share');
    requestAnimationFrame(() => {
      shareMorphProgress.value = withSpring(1, {
        damping: 24,
        stiffness: 280,
        mass: 0.75,
      });
    });
  };

const handleOpenProduct = () => {
  closeWithAnimation(() => {
    if (onPressProduct && p) {
      onPressProduct(p);
    }
  });
};

const handleImageScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
  const offsetX = event.nativeEvent.contentOffset.x;
  const idx = Math.round(offsetX / Math.max(1, cardWidth));
  if (idx !== activeImageIdx && idx >= 0 && idx < productImages.length) {
    // PERF: low-priority so the re-render never blocks the swipe gesture mid-flight
    React.startTransition(() => setActiveImageIdx(idx));
  }
};

const backdropAnimatedStyle = useAnimatedStyle(() => ({
  opacity: backdropOpacity.value,
}));

const previewCardAnimatedStyle = useAnimatedStyle(() => ({
  opacity: previewOpacity.value,
  transform: [
    { translateX: previewTranslateX.value },
    { translateY: previewTranslateY.value },
    { scale: previewScale.value },
  ],
}));

const shareModalAnimatedStyle = useAnimatedStyle(() => ({
  opacity: shareMorphProgress.value,
  transform: [
    { scale: interpolate(shareMorphProgress.value, [0, 1], [0.93, 1]) },
    { translateY: interpolate(shareMorphProgress.value, [0, 1], [14, 0]) },
  ],
}));

if (!visible && !activeProduct) return null;
if (!p) return null;

const brandName = p.brand ? p.brand.toUpperCase() : 'OFFICIAL STORE';
const formattedRating = p.rating ? p.rating.toFixed(1) : '4.9';
const specsText =
  p.specs && p.specs.length > 0
    ? p.specs.join(' • ')
    : 'Premium Quality • Official Cikka Mall';

const isReward = isRewardStore || Boolean((p as any).ptsNum);
const ciPts = getCIPointsForPrice(p.price, 1);
const requiredCIPoints = (p as any).ptsNum
  ? Math.round(Number((p as any).ptsNum)).toLocaleString('en-IN')
  : Math.round((p.price || 0) * 6).toLocaleString('en-IN');

              return (
            <Modal
              visible={visible}
              transparent
              animationType="none"
              onRequestClose={() => closeWithAnimation()}
              statusBarTranslucent
            >
              <View style={styles.modalRoot}>
                {/* Buttery-smooth blurred backdrop running on UI thread */}
                <Reanimated.View style={[StyleSheet.absoluteFill, backdropAnimatedStyle]} pointerEvents="box-none">
                  {Platform.OS === 'web' ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: 'rgba(5, 5, 12, 0.65)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                } as any,
              ]}
            />
              ) : Platform.OS === 'ios' ? (
              <>
                <BlurView
                  intensity={28}
                  tint="dark"
                  style={StyleSheet.absoluteFill}
                />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5, 5, 12, 0.42)' }]} />
              </>
              ) : (
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: 'rgba(8, 10, 16, 0.82)' },
                ]}
              />
          )}
              <Pressable style={StyleSheet.absoluteFill} onPress={() => closeWithAnimation()} />
            </Reanimated.View>

                  {/* Mode 1: Product Preview Peek & Pop Card showing 100% full uncropped image */}
                  {modalMode === 'preview' && (
                    <Reanimated.View
                      style={[styles.previewCardOuter, { width: cardWidth }, previewCardAnimatedStyle]}
                      pointerEvents="box-none"
                    >
            <View style={styles.previewCardBox}>
              <View style={[styles.previewCard, isReward && styles.previewCardReward]}>
                {/* Hero Product Image Carousel: swipable right-to-left */}
                <View
                  style={[
                    styles.previewImageWrap,
                    { height: dynamicImageHeight },
                    isReward && styles.previewImageWrapReward,
                  ]}
                >
                  <ScrollView
                    ref={imageScrollRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    bounces={false}
                    overScrollMode="never"
                    nestedScrollEnabled={true}
                    scrollEventThrottle={16}
                    onScroll={handleImageScroll}
                    onMomentumScrollEnd={handleImageScroll}
                    style={{ width: cardWidth, height: dynamicImageHeight }}
                  >
                    {productImages.map((uri, idx) => (
                      <Pressable
                        key={`${uri}-${idx}`}
                        onPress={handleOpenProduct}
                        style={{ width: cardWidth, height: dynamicImageHeight }}
                      >
                        <Image
                          source={{ uri }}
                          style={styles.previewImage}
                          contentFit="cover"
                          contentPosition="center"
                          transition={0}
                          onLoad={
                            idx === 0
                              ? (e) => {
                                  const w = e.source?.width;
                                  const h = e.source?.height;
                                  if (w && h && h > 0) {
                                    const r = w / h;
                                    if (r > 0.45 && r < 2.5) {
                                      setImageRatio(r);
                                    }
                                  }
                                }
                              : undefined
                          }
                        />
                      </Pressable>
                    ))}
                  </ScrollView>

                  {productImages.length > 1 && (
                    <View style={styles.previewDotsWrap} pointerEvents="none">
                      {productImages.map((_, idx) => (
                        <View
                          key={`dot-${idx}`}
                          style={[
                            styles.previewDot,
                            idx === activeImageIdx && styles.previewDotActive,
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </View>

          {/* Card Meta & Info */}
          <TouchableOpacity
            activeOpacity={0.96}
            onPress={handleOpenProduct}
            style={[styles.previewBody, isReward && styles.previewBodyReward]}
          >
            <View style={styles.previewBrandRow}>
              <Text style={[styles.previewBrandText, isReward && styles.previewBrandTextReward]}>
                {brandName}
              </Text>
              <View style={styles.previewRatingWrap}>
                <Text style={styles.previewStar}>★</Text>
                <Text style={[styles.previewRatingScore, isReward && styles.previewRatingScoreReward]}>
                  {formattedRating}
                </Text>
              </View>
            </View>

          <Text style={[styles.previewTitle, isReward && styles.previewTitleReward]} numberOfLines={2}>
            {p.title}
          </Text>

          <Text style={[styles.previewSubtitle, isReward && styles.previewSubtitleReward]} numberOfLines={1}>
            {specsText}
          </Text>

                {isReward ? (
                  <View style={styles.previewPriceRow}>
                    <View style={styles.previewRewardPtsWrap}>
                      <Image
                        source={require('../../../assets/images/ci-coin.png')}
                        style={{ width: 18, height: 18 }}
                        contentFit="contain"
                      />
                      <Text style={styles.previewRewardPtsValue}>
                        {requiredCIPoints} Pts
                      </Text>
                    </View>
                  </View>
                ) : (
                <View style={styles.previewPriceRow}>
                  <View>
                    <Text style={styles.previewPriceLabel}>EXCLUSIVE PRICE</Text>
                    <Text style={styles.previewPriceValue}>
                      ₹{p.price.toLocaleString('en-IN')}
                    </Text>
                  </View>

                    <View style={styles.previewOfferPill}>
                      <Text style={styles.previewOfferPillText}>
                        +{ciPts} CI Pts
                      </Text>
                    </View>
                  </View>
          )}
          </TouchableOpacity>
    </View>

  {/* Solid white circular wishlist button over top right of image */ }
{
  onToggleWishlist && !isReward && (
    <AnimatedHeartButton
      isFav={isFav}
      onPress={onToggleWishlist}
      size={18}
      buttonSize={38}
      backgroundColor="rgba(255, 255, 255, 0.95)"
      activeColor="#F43F5E"
      inactiveStroke="#1E293B"
      style={styles.previewHeartBtn}
    />
  )
}
            </View >

        {/* Direct Share Action Row Below Card */}
            <View style={styles.previewShareCenterWrap}>
        <TouchableOpacity
          style={styles.previewShareCircleBtn}
          activeOpacity={0.8}
          onPress={handleOpenShare}
          accessibilityLabel="Share Product"
          accessibilityRole="button"
        >
<Svg
  width={22}
  height={22}
  viewBox="0 0 24 24"
  fill="none"
  stroke="#FFFFFF"
  strokeWidth={2.2}
  strokeLinecap="round"
  strokeLinejoin="round"
>
  <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
  <Polyline points="16 6 12 2 8 6" />
  <Line x1="12" y1="2" x2="12" y2="15" />
</Svg>
              </TouchableOpacity >
            </View >
          </Reanimated.View >
        )}

{/* Mode 2: Direct Share Modal */ }
{
  modalMode === 'share' && (
    <Reanimated.View
      style={[styles.previewCardOuter, shareModalAnimatedStyle]}
      pointerEvents="box-none"
    >
      <MallShareModal
        visible={true}
        product={p}
        onClose={() => closeWithAnimation()}
        isDirectContent={true}
        isRewardStore={isReward}
      />
    </Reanimated.View>
  )
}
      </View >
    </Modal >
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 20,
  },
  previewCardOuter: {
    width: '100%',
    maxWidth: 348,
    alignItems: 'center',
  },
  previewCardBox: {
    width: '100%',
    position: 'relative',
    borderRadius: 24,
  },
  previewCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 0,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: Platform.OS === 'android' ? 6 : 0,
    ...(Platform.OS === 'web' ? ({ outline: 'none', border: 'none' } as any) : {}),
  },
  previewCardReward: {
    backgroundColor: '#120E1C',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.22)',
  },
  previewImageWrap: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImageWrapReward: {
    backgroundColor: '#120E1C',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewDotsWrap: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  previewDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  previewDotActive: {
    width: 14,
    backgroundColor: '#FFFFFF',
  },
  previewHeartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 25,
  },
  previewBody: {
    padding: 18,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  previewBodyReward: {
    backgroundColor: '#120E1C',
  },
  previewBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewBrandText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  previewBrandTextReward: {
    color: '#DDD6FE',
  },
  previewRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewStar: {
    color: '#F59E0B',
    fontSize: 13,
  },
  previewRatingScore: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#09090B',
  },
  previewRatingScoreReward: {
    color: '#E9D5FF',
  },
  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090B',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewTitleReward: {
    color: '#FFFFFF',
  },
  previewSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 16,
  },
  previewSubtitleReward: {
    color: 'rgba(233, 213, 255, 0.7)',
  },
  previewPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  previewPriceLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  previewPriceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#09090B',
  },
  previewOfferPill: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  previewOfferPillText: {
    color: '#7E22CE',
    fontSize: 12,
    fontWeight: '800',
  },
  previewRewardPtsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewRewardPtsValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#C084FC',
  },
  previewSpecialBadge: {
    marginLeft: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.22)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(96, 165, 250, 0.5)',
  },
  previewSpecialBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: 0.3,
  },
  previewShareCenterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    width: '100%',
  },
  previewShareCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        cursor: 'pointer',
      } as any)
      : {}),
  },
});

export default ProductHoldPreviewModal;
