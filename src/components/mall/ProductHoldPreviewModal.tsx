import React, { useEffect, useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  Platform,
  Pressable,
  TouchableOpacity,
  Vibration,
  Dimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import Svg, { Path, Polyline, Line } from 'react-native-svg';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
  Easing as ReanimatedEasing,
} from 'react-native-reanimated';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import MallShareModal from '@/components/mall/MallShareModal';
import type { MallProduct } from '@/screens/MallScreen';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

function getCIPointsForPrice(price: number, qty: number = 1): number {
  return Math.max(10, Math.round(price * qty * 0.05));
}

export interface OriginLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProductHoldPreviewModalProps {
  visible: boolean;
  product: MallProduct | null;
  originLayout: OriginLayout | null;
  onClose: () => void;
  isFav?: boolean;
  onToggleWishlist?: () => void;
  onPressProduct?: (product: MallProduct) => void;
}

export const ProductHoldPreviewModal: React.FC<ProductHoldPreviewModalProps> = ({
  visible,
  product,
  originLayout,
  onClose,
  isFav = false,
  onToggleWishlist,
  onPressProduct,
}) => {
  const [modalMode, setModalMode] = useState<'preview' | 'share'>('preview');
  const [activeProduct, setActiveProduct] = useState<MallProduct | null>(product);
  const isClosingRef = useRef(false);
  const originMetricsRef = useRef({ deltaX: 0, deltaY: 0, initialScale: 0.85 });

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

      const targetCardWidth = Math.min(SCREEN_W - 44, 356);
      const targetCenterX = SCREEN_W / 2;
      const targetCenterY = SCREEN_H / 2;

      const originCenterX = originLayout ? originLayout.x + originLayout.width / 2 : targetCenterX;
      const originCenterY = originLayout ? originLayout.y + originLayout.height / 2 : targetCenterY + 30;
      const deltaX = originCenterX - targetCenterX;
      const deltaY = originCenterY - targetCenterY;
      const initialScale = originLayout
        ? Math.max(0.42, Math.min(0.85, originLayout.width / targetCardWidth))
        : 0.82;

      originMetricsRef.current = { deltaX, deltaY, initialScale };

      // Initialize animation state at card origin
      previewScale.value = initialScale;
      previewTranslateX.value = deltaX;
      previewTranslateY.value = deltaY;
      previewOpacity.value = 0;
      backdropOpacity.value = 0;
      shareMorphProgress.value = 0;

      // Butter-smooth iOS Peek & Pop spring curves
      backdropOpacity.value = withTiming(1, {
        duration: 220,
        easing: ReanimatedEasing.bezier(0.16, 1, 0.3, 1),
      });

      previewOpacity.value = withTiming(1, {
        duration: 150,
        easing: ReanimatedEasing.out(ReanimatedEasing.quad),
      });

      // Snappy, silky spring with subtle natural settle
      previewScale.value = withSpring(1, {
        damping: 22,
        stiffness: 260,
        mass: 0.72,
      });

      previewTranslateX.value = withSpring(0, {
        damping: 22,
        stiffness: 260,
        mass: 0.72,
      });

      previewTranslateY.value = withSpring(0, {
        damping: 22,
        stiffness: 260,
        mass: 0.72,
      });
    }
  }, [visible, product, originLayout]);

  const handleFinishClose = (callback?: () => void) => {
    isClosingRef.current = false;
    onClose();
    setModalMode('preview');
    if (callback) {
      callback();
    }
  };

  const closeWithAnimation = (onDone?: () => void) => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const { deltaX: targetX, deltaY: targetY, initialScale: targetScale } = originMetricsRef.current;
    const EXIT_DURATION = 180;
    const exitEasing = ReanimatedEasing.bezier(0.2, 0, 0, 1);

    // Synchronously fade out backdrop without stuttering
    backdropOpacity.value = withTiming(0, {
      duration: EXIT_DURATION,
      easing: exitEasing,
    });

    // Fade out card opacity in locked synchronization
    previewOpacity.value = withTiming(0, {
      duration: 150,
      easing: exitEasing,
    });

    // Shrink and glide seamlessly back into the original card coordinates
    previewTranslateX.value = withTiming(targetX, {
      duration: EXIT_DURATION,
      easing: exitEasing,
    });

    previewTranslateY.value = withTiming(targetY, {
      duration: EXIT_DURATION,
      easing: exitEasing,
    });

    previewScale.value = withTiming(
      targetScale,
      {
        duration: EXIT_DURATION,
        easing: exitEasing,
      },
      (finished) => {
        if (finished) {
          runOnJS(handleFinishClose)(onDone);
        }
      }
    );
  };

  const handleOpenShare = () => {
    try {
      Vibration.vibrate(20);
    } catch (_) {}
    setModalMode('share');
    shareMorphProgress.value = 0;
    shareMorphProgress.value = withSpring(1, {
      damping: 22,
      stiffness: 250,
      mass: 0.75,
    });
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
  const p = activeProduct || product;
  if (!p) return null;

  const imageUrl =
    p.image ||
    (p as any).imageUrl ||
    (p as any).img ||
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80';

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
            // On Android: Solid high-performance dark glass layer without expensive per-frame blur buffer invalidation
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: 'rgba(8, 10, 16, 0.82)' },
              ]}
            />
          )}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => closeWithAnimation()} />
        </Reanimated.View>

        {/* Mode 1: Product Preview Peek & Pop Card */}
        {modalMode === 'preview' && (
          <Reanimated.View
            style={[styles.previewCardOuter, previewCardAnimatedStyle]}
            pointerEvents="box-none"
          >
            <TouchableOpacity
              style={styles.previewCardTouchable}
              activeOpacity={0.96}
              onPress={() => {
                closeWithAnimation(() => {
                  if (onPressProduct && p) {
                    onPressProduct(p);
                  }
                });
              }}
            >
              <View style={styles.previewCard}>
                {/* Hero Product Image */}
                <View style={styles.previewImageWrap}>
                  <Image
                    source={{ uri: imageUrl }}
                    style={styles.previewImage}
                    contentFit="cover"
                    transition={150}
                  />

                  {onToggleWishlist && (
                    <AnimatedHeartButton
                      isFav={isFav}
                      onPress={onToggleWishlist}
                      size={18}
                      buttonSize={38}
                      style={styles.previewHeartBtn}
                    />
                  )}
                </View>

                {/* Card Meta & Info */}
                <View style={styles.previewBody}>
                  <View style={styles.previewBrandRow}>
                    <Text style={styles.previewBrandText}>
                      {p.brand?.toUpperCase() || 'OFFICIAL STORE'}
                    </Text>
                    <View style={styles.previewRatingWrap}>
                      <Text style={styles.previewStar}>★</Text>
                      <Text style={styles.previewRatingScore}>
                        {p.rating ? p.rating.toFixed(1) : '4.9'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.previewTitle} numberOfLines={2}>
                    {p.title}
                  </Text>

                  <Text style={styles.previewSubtitle} numberOfLines={1}>
                    {p.specs?.join(' • ') || 'Premium Quality • Official Cikka Mall'}
                  </Text>

                  <View style={styles.previewPriceRow}>
                    <View>
                      <Text style={styles.previewPriceLabel}>EXCLUSIVE PRICE</Text>
                      <Text style={styles.previewPriceValue}>
                        ₹{p.price.toLocaleString('en-IN')}
                      </Text>
                    </View>

                    <View style={styles.previewOfferPill}>
                      <Text style={styles.previewOfferPillText}>
                        +{getCIPointsForPrice(p.price, 1)} CI Pts
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Circular Direct Share Button */}
              <View style={styles.previewShareCenterWrap}>
                <TouchableOpacity
                  style={styles.previewShareCircleBtn}
                  activeOpacity={0.8}
                  onPress={handleOpenShare}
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
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Reanimated.View>
        )}

        {/* Mode 2: Direct Share Modal */}
        {modalMode === 'share' && (
          <Reanimated.View
            style={[styles.previewCardOuter, shareModalAnimatedStyle]}
            pointerEvents="box-none"
          >
            <MallShareModal
              visible={true}
              product={p}
              onClose={() => closeWithAnimation()}
              isDirectContent={true}
            />
          </Reanimated.View>
        )}
      </View>
    </Modal>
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
    maxWidth: 356,
    alignItems: 'center',
  },
  previewCardTouchable: {
    width: '100%',
    alignItems: 'center',
  },
  previewCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: Platform.OS === 'android' ? 6 : 0,
  },
  previewImageWrap: {
    width: '100%',
    height: 246,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewHeartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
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
  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090B',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 16,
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
  previewShareCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    width: '100%',
  },
  previewShareCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
});

export default ProductHoldPreviewModal;
