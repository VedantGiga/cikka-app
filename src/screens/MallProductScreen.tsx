import { CachedImage as Image } from '../components/ui/CachedImage';
import { useRewardsConfig } from '@/services/rewardsConfig';
import { apiRequest } from '@/api/client';
import { AddReviewModal } from '@/components/mall/AddReviewModal';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import MallShareModal from '@/components/mall/MallShareModal';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import {
  MallProduct,
  getCIPointsForPrice,
  getRedemptionPointsForPrice,
  isSpecialSellerProduct
} from '@/data/mallCatalog';
import { isDbProductId } from '@/services/mallPricing';
import { fetchProductById, getInMemoryCatalog } from '@/services/mallService';
import { trackInterest } from '@/services/interestTracker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import {
  BackHandler,
  InteractionManager,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProfileCompletion } from '@/api/profileCompletion';
import { getReturnPolicyInfo } from '@/constants/returnPolicy';

import { hitSlopFor } from '@/constants/touch';
const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');

export interface MallProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function MallProductScreen({ onNavigate, onBack, data }: MallProductScreenProps) {
  useRewardsConfig(); // re-render when the dashboard publishes new reward settings
  let router: any = null;
  try {
    router = useRouter();
  } catch (_) { }

  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const screenWidth = windowWidth > 0 ? windowWidth : 390;
  const screenHeight = windowHeight > 0 ? windowHeight : 844;
  const heroImageHeight = Math.round(screenHeight * (screenHeight < 720 ? 0.50 : 0.58));
  const safeBottomPadding = Math.max(
    insets.bottom,
    Platform.OS === 'ios' ? 34 : (Platform.OS === 'android' ? 36 : 16)
  ) + 8;
  const maxExpandedHeroHeight = screenHeight - (safeBottomPadding + 68);

  const { isFavorite, toggleWishlist } = useWishlist();
  const { addToCart, cartCount, isInCart } = useCart();
  // The page opens with the hero, price and buttons first; the long reviews / trust / recommendations part
  // mounts right after the open animation, so a tap on a product feels instant.
  const [showLowerSections, setShowLowerSections] = useState(false);
  useEffect(() => {
    const h = InteractionManager.runAfterInteractions(() => setShowLowerSections(true));
    const t = setTimeout(() => setShowLowerSections(true), 700);
    return () => {
      h.cancel();
      clearTimeout(t);
    };
  }, []);
  const [justAdded, setJustAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [belowFoldReady, setBelowFoldReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (cancelled) return;
      React.startTransition(() => {
        setBelowFoldReady(true);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);
  // One-time profile boost (paid by the backend on the next Mall / Pay earn): show it if still unused.
  const [boostLabel, setBoostLabel] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getProfileCompletion()
      .then((st) => {
        if (alive && st?.boost?.granted && !st.boost.used) setBoostLabel(st.boost.displayLabel || st.boost.label);
      })
      .catch(() => { });
    return () => {
      alive = false;
    };
  }, []);
  const [helpfulVote, setHelpfulVote] = useState<'yes' | 'no' | null>(null);
  const rawRouteId = Array.isArray(data?.id) ? data.id[0] : data?.id;
  const [resolvedLiveProduct, setResolvedLiveProduct] = useState<MallProduct | null>(null);

  // Interest signal for the notification dashboard (category is resolved server-side from the product id).
  useEffect(() => {
    const idStr = rawRouteId ? String(rawRouteId).trim() : '';
    if (isDbProductId(idStr)) trackInterest({ type: 'VIEW_PRODUCT', productId: idStr });
  }, [rawRouteId]);

  useEffect(() => {
    let active = true;
    const idStr = rawRouteId ? String(rawRouteId).trim() : '';
    if (!idStr) {
      setResolvedLiveProduct(null);
      return;
    }

    const inMem = getInMemoryCatalog().find((p) => p.id === idStr);
    if (inMem) {
      setResolvedLiveProduct(inMem);
      return;
    }

    setResolvedLiveProduct(null);
    fetchProductById(idStr)
      .then((fetched) => {
        if (active && fetched) {
          setResolvedLiveProduct(fetched);
        }
      })
      .catch(() => { });

    return () => {
      active = false;
    };
  }, [rawRouteId]);

  // Resolve Product Data
  const product: MallProduct = useMemo(() => {
    const rawId = rawRouteId ? String(rawRouteId).trim() : '';
    if (rawId) {
      if (resolvedLiveProduct && resolvedLiveProduct.id === rawId) return resolvedLiveProduct;
      const liveCatalog = getInMemoryCatalog();
      const foundInLive = liveCatalog.find((p) => p.id === rawId);
      if (foundInLive) return foundInLive;
    }
    const rawProduct = Array.isArray(data?.product) ? data.product[0] : data?.product;
    if (rawProduct) {
      if (typeof rawProduct === 'string') {
        try {
          return JSON.parse(rawProduct);
        } catch (_) { }
      } else {
        return rawProduct;
      }
    }
    const catalog = getInMemoryCatalog();
    return catalog[0] || ({
      id: rawId || '',
      title: 'Loading product...',
      brand: 'Cikka Mall',
      category: 'Curated',
      price: 0,
      rating: 4.9,
      image: '',
    } as MallProduct);
  }, [data, rawRouteId, resolvedLiveProduct]);

  const heroScrollRef = useRef<ScrollView>(null);
  const mainScrollRef = useRef<ScrollView>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // ── INTERACTIVE PULL-DOWN FULL-IMAGE EXPANSION & ZOOM (UI-Thread Worklet) ──
  const heroHeight = useSharedValue(heroImageHeight);
  const minHeightSV = useSharedValue(heroImageHeight);
  const maxHeightSV = useSharedValue(maxExpandedHeroHeight);
  const isExpandedSV = useSharedValue(false);
  const scrollYSV = useSharedValue(0);
  const startHeroHeightSV = useSharedValue(heroImageHeight);
  const startTransYSV = useSharedValue(0);
  const touchStartXSV = useSharedValue(0);
  const touchStartYSV = useSharedValue(0);
  const touchDecidedSV = useSharedValue(false);
  const isHandleActiveSV = useSharedValue(false);

  const [isImageExpanded, setIsImageExpanded] = useState(false);
  const isExpandedRef = useRef(false);
  const scrollYRef = useRef(0);

  const syncExpandedState = useCallback((expanded: boolean, haptic: boolean) => {
    isExpandedRef.current = expanded;
    setIsImageExpanded(expanded);
    if (haptic) {
      Vibration.vibrate(expanded ? 15 : 10);
    }
  }, []);

  // Sync hero height bounds on orientation/window dimension change
  useEffect(() => {
    minHeightSV.value = heroImageHeight;
    maxHeightSV.value = maxExpandedHeroHeight;
    heroHeight.value = isExpandedRef.current ? maxExpandedHeroHeight : heroImageHeight;
  }, [heroImageHeight, maxExpandedHeroHeight]);

  const collapseImage = useCallback(() => {
    cancelAnimation(heroHeight);
    heroHeight.value = withTiming(minHeightSV.value, {
      duration: 300,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
    isExpandedSV.value = false;
    syncExpandedState(false, true);
  }, [syncExpandedState]);

  const expandImage = useCallback(() => {
    cancelAnimation(heroHeight);
    heroHeight.value = withTiming(maxHeightSV.value, {
      duration: 300,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
    isExpandedSV.value = true;
    syncExpandedState(true, true);
  }, [syncExpandedState]);

  const toggleExpand = useCallback(() => {
    if (isExpandedRef.current) {
      collapseImage();
    } else {
      expandImage();
    }
  }, [collapseImage, expandImage]);

  // Android hardware back collapses full image first
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const onBackPress = () => {
      if (isExpandedRef.current) {
        collapseImage();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [collapseImage]);

  const nativeScrollGesture = useMemo(() => Gesture.Native(), []);

  const handleGesture = useMemo(() => {
    const startDrag = (transY: number) => {
      'worklet';
      cancelAnimation(heroHeight);
      startHeroHeightSV.value = heroHeight.value;
      startTransYSV.value = transY;
    };

    const updateDrag = (transY: number) => {
      'worklet';
      const minH = minHeightSV.value;
      const maxH = maxHeightSV.value;
      const rawH = startHeroHeightSV.value + (transY - startTransYSV.value);
      heroHeight.value = rawH < minH ? minH : rawH > maxH ? maxH : rawH;
    };

    const finishDrag = (deltaY: number, velocityY: number) => {
      'worklet';
      const minH = minHeightSV.value;
      const maxH = maxHeightSV.value;
      const range = Math.max(1, maxH - minH);
      const progress = (heroHeight.value - minH) / range;
      const timingCfg = { duration: 280, easing: Easing.bezier(0.22, 1, 0.36, 1) };

      if (!isExpandedSV.value) {
        if (deltaY > 45 || velocityY > 280 || progress >= 0.35) {
          heroHeight.value = withTiming(maxH, timingCfg);
          isExpandedSV.value = true;
          runOnJS(syncExpandedState)(true, true);
        } else {
          heroHeight.value = withTiming(minH, timingCfg);
          isExpandedSV.value = false;
          runOnJS(syncExpandedState)(false, false);
        }
      } else {
        if (deltaY < -35 || velocityY < -280 || progress <= 0.65) {
          heroHeight.value = withTiming(minH, timingCfg);
          isExpandedSV.value = false;
          runOnJS(syncExpandedState)(false, true);
        } else {
          heroHeight.value = withTiming(maxH, timingCfg);
          isExpandedSV.value = true;
          runOnJS(syncExpandedState)(true, false);
        }
      }
    };

    const handlePan = Gesture.Pan()
      .minDistance(2)
      .activeOffsetY([-2, 2])
      .failOffsetX([-16, 16])
      .shouldCancelWhenOutside(false)
      .blocksExternalGesture(nativeScrollGesture)
      .activeCursor('grab')
      .onTouchesDown(() => {
        'worklet';
        isHandleActiveSV.value = true;
      })
      .onStart((e) => {
        'worklet';
        startDrag(e.translationY);
      })
      .onUpdate((e) => {
        'worklet';
        updateDrag(e.translationY);
      })
      .onEnd((e) => {
        'worklet';
        finishDrag(e.translationY - startTransYSV.value, e.velocityY);
      })
      .onFinalize(() => {
        'worklet';
        isHandleActiveSV.value = false;
      });

    const handleTap = Gesture.Tap()
      .maxDistance(8)
      .onEnd(() => {
        'worklet';
        runOnJS(toggleExpand)();
      });

    return Gesture.Exclusive(handlePan, handleTap);
  }, [nativeScrollGesture, syncExpandedState, toggleExpand]);

  const sheetPanGesture = useMemo(() => {
    return Gesture.Pan()
      .manualActivation(true)
      .shouldCancelWhenOutside(false)
      .blocksExternalGesture(nativeScrollGesture)
      .onTouchesDown((e) => {
        'worklet';
        const t = e.changedTouches[0];
        if (t) {
          touchStartXSV.value = t.absoluteX;
          touchStartYSV.value = t.absoluteY;
          touchDecidedSV.value = false;
        }
      })
      .onTouchesMove((e, stateManager) => {
        'worklet';
        if (touchDecidedSV.value) return;
        if (isHandleActiveSV.value) {
          touchDecidedSV.value = true;
          stateManager.fail();
          return;
        }
        const t = e.allTouches[0] || e.changedTouches[0];
        if (!t) return;
        const dx = t.absoluteX - touchStartXSV.value;
        const dy = t.absoluteY - touchStartYSV.value;
        if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        touchDecidedSV.value = true;
        if (Math.abs(dx) >= Math.abs(dy)) {
          stateManager.fail();
          return;
        }
        if (isExpandedSV.value || (dy > 0 && scrollYSV.value <= 6)) {
          stateManager.activate();
        } else {
          stateManager.fail();
        }
      })
      .onTouchesUp((_e, stateManager) => {
        'worklet';
        if (!touchDecidedSV.value) {
          touchDecidedSV.value = true;
          stateManager.fail();
        }
      })
      .onTouchesCancelled((_e, stateManager) => {
        'worklet';
        if (!touchDecidedSV.value) {
          touchDecidedSV.value = true;
          stateManager.fail();
        }
      })
      .onStart((e) => {
        'worklet';
        cancelAnimation(heroHeight);
        startHeroHeightSV.value = heroHeight.value;
        startTransYSV.value = e.translationY;
      })
      .onUpdate((e) => {
        'worklet';
        const minH = minHeightSV.value;
        const maxH = maxHeightSV.value;
        const rawH = startHeroHeightSV.value + (e.translationY - startTransYSV.value);
        heroHeight.value = rawH < minH ? minH : rawH > maxH ? maxH : rawH;
      })
      .onEnd((e) => {
        'worklet';
        const minH = minHeightSV.value;
        const maxH = maxHeightSV.value;
        const range = Math.max(1, maxH - minH);
        const progress = (heroHeight.value - minH) / range;
        const deltaY = e.translationY - startTransYSV.value;
        const timingCfg = { duration: 280, easing: Easing.bezier(0.22, 1, 0.36, 1) };

        if (!isExpandedSV.value) {
          if (deltaY > 45 || e.velocityY > 280 || progress >= 0.35) {
            heroHeight.value = withTiming(maxH, timingCfg);
            isExpandedSV.value = true;
            runOnJS(syncExpandedState)(true, true);
          } else {
            heroHeight.value = withTiming(minH, timingCfg);
            isExpandedSV.value = false;
            runOnJS(syncExpandedState)(false, false);
          }
        } else {
          if (deltaY < -35 || e.velocityY < -280 || progress <= 0.65) {
            heroHeight.value = withTiming(minH, timingCfg);
            isExpandedSV.value = false;
            runOnJS(syncExpandedState)(false, true);
          } else {
            heroHeight.value = withTiming(maxH, timingCfg);
            isExpandedSV.value = true;
            runOnJS(syncExpandedState)(true, false);
          }
        }
      });
  }, [nativeScrollGesture, syncExpandedState]);

  const animatedHeroStyle = useAnimatedStyle(() => {
    return {
      height: heroHeight.value,
    };
  });

  const animatedHeroImageZoomStyle = useAnimatedStyle(() => {
    const minH = minHeightSV.value;
    const maxH = maxHeightSV.value;
    const range = Math.max(1, maxH - minH);
    const t = Math.min(Math.max((heroHeight.value - minH) / range, 0), 1);
    return {
      transform: [{ scale: 1 + t * 0.06 }],
    };
  });

  const productImages = useMemo(() => {
    if (product.images && Array.isArray(product.images) && product.images.length > 1) {
      return product.images;
    }
    const t = (product.title || '').toLowerCase();
    const b = (product.brand || '').toLowerCase();
    const cat = (product.category || '').toLowerCase();

    if (t.includes('iphone') || b.includes('apple')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&q=80',
        'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80',
        'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&q=80',
      ];
    }
    if (t.includes('neverfull') || t.includes('canvas') || b.includes('louis vuitton')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
        'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
        'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80',
      ];
    }
    if (t.includes('jordan') || b.includes('nike') || t.includes('air max')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
        'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800&q=80',
        'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80',
      ];
    }
    if (t.includes('sony') || t.includes('headphone') || t.includes('wh-1000xm5') || b.includes('volta')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&q=80',
      ];
    }
    if (
      t.includes('sauvage') ||
      t.includes('parfum') ||
      t.includes('perfume') ||
      b.includes('dior') ||
      b.includes('tom ford') ||
      b.includes('chanel') ||
      b.includes('creed') ||
      b.includes('saint laurent') ||
      b.includes('ysl') ||
      b.includes('armani') ||
      b.includes('jo malone') ||
      b.includes('versace') ||
      b.includes('maison')
    ) {
      return [
        product.image || 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
        'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
        'https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=800&q=80',
      ];
    }
    if (t.includes('dyson') || t.includes('airwrap')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
        'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=800&q=80',
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&q=80',
      ];
    }
    if (t.includes('rolex') || t.includes('watch') || t.includes('chronograph') || b.includes('prestige')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
        'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&q=80',
        'https://images.unsplash.com/photo-1547996160-71dfabb1a7b1?w=800&q=80',
      ];
    }
    if (t.includes('samsung') || t.includes('galaxy') || t.includes('fold') || t.includes('oled tv')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800&q=80',
        'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&q=80',
        'https://images.unsplash.com/photo-1565849904461-04a58ad377e0?w=800&q=80',
      ];
    }
    if (t.includes('aviator') || t.includes('sunglasses') || b.includes('ray-ban')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
        'https://images.unsplash.com/photo-1508296695146-257a814070b4?w=800&q=80',
        'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?w=800&q=80',
      ];
    }
    if (t.includes('ring') || t.includes('diamond') || b.includes('finejewel')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80',
        'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?w=800&q=80',
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&q=80',
      ];
    }
    if (t.includes('jacket') || t.includes('trucker') || b.includes('levi')) {
      return [
        product.image || 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80',
        'https://images.unsplash.com/photo-1523381294911-8d3cead13475?w=800&q=80',
        'https://images.unsplash.com/photo-1548883354-7622d03aca27?w=800&q=80',
      ];
    }
    if (t.includes('puma') || t.includes('sneaker') || t.includes('running') || cat === 'shoeswear') {
      return [
        product.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
        'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&q=80',
        'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800&q=80',
      ];
    }
    if (cat === 'bags') {
      return [
        product.image || 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
        'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
        'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80',
      ];
    }
    if (cat === 'cosmetic') {
      return [
        product.image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
        'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
        'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=800&q=80',
      ];
    }
    if (cat === 'electronics') {
      return [
        product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
        'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800&q=80',
        'https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=800&q=80',
      ];
    }

    if (product.image) {
      return [
        product.image,
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
      ];
    }
    return [];
  }, [product]);

  const handleHeroScroll = useCallback(
    (event: any) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / screenWidth);
      if (index >= 0 && index < productImages.length && index !== activeImageIndex) {
        // PERF: low-priority so the re-render never blocks the swipe gesture mid-flight
        React.startTransition(() => setActiveImageIndex(index));
      }
    },
    [screenWidth, productImages.length, activeImageIndex]
  );

  const handleHeroScrollEnd = useCallback(
    (event: any) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / screenWidth);
      if (index >= 0 && index < productImages.length) {
        setActiveImageIndex(index);
      }
    },
    [screenWidth, productImages.length]
  );

  const scrollToImage = useCallback(
    (index: number) => {
      heroScrollRef.current?.scrollTo({ x: index * screenWidth, animated: true });
      setActiveImageIndex(index);
    },
    [screenWidth]
  );

  const defaultSizes = product.sizes && product.sizes.length > 0 ? product.sizes : ['XS', 'S', 'M', 'L', 'XL'];
  const [selectedSize, setSelectedSize] = useState<string>(defaultSizes[0]);
  const defaultColors = product.colors && product.colors.length > 0 ? product.colors : [];
  const [selectedColor, setSelectedColor] = useState<string>(
    product.colors && product.colors.includes('Black Titanium')
      ? 'Black Titanium'
      : defaultColors[0] || 'Black Titanium'
  );

  useEffect(() => {
    if (product.colors && product.colors.length > 0) {
      if (product.colors.includes('Black Titanium')) {
        setSelectedColor('Black Titanium');
      } else {
        setSelectedColor(product.colors[0]);
      }
    }
    if (product.sizes && product.sizes.length > 0) {
      setSelectedSize(product.sizes[0]);
    }
  }, [product]);

  const isAddedToBag = justAdded || isInCart(product.id, selectedSize) || isInCart(product.id);
  const isSpecial =
    Boolean(data?.isSpecial === true || data?.isSpecial === 'true') ||
    Boolean(data?.bgColor && data?.bgColor !== '#ffffff') ||
    isSpecialSellerProduct(product);
  const maxQty = Math.max(1, Math.min(10, typeof product.stockQty === 'number' && product.stockQty > 0 ? product.stockQty : 10));
  const ciPts = getCIPointsForPrice(product.price, quantity, isSpecial);
  const returnPolicyInfo = getReturnPolicyInfo(product.returnPolicy);
  // Dual Calculator Mode 1 redemption points:
  const redemptionPts = getRedemptionPointsForPrice(product.price, isSpecial);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedReviewPhoto, setSelectedReviewPhoto] = useState<string | null>(null);
  const [isAddReviewModalOpen, setIsAddReviewModalOpen] = useState(false);
  const [liveReviewStats, setLiveReviewStats] = useState<{
    total: number;
    average: number;
    breakdown: Record<string, number>;
    photosCount: number;
  } | null>(null);
  const [liveReviews, setLiveReviews] = useState<any[]>([]);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, 'yes' | 'no' | null>>({});

  useEffect(() => {
    let isMounted = true;
    if (!product?.id || !isDbProductId(product.id)) return;
    apiRequest<{
      success: boolean;
      stats?: { total: number; average: number; breakdown: Record<string, number>; photosCount: number };
      reviews?: any[];
      data?: {
        reviews: any[];
        metrics: { totalReviews: number; avgRating: number; breakdown: Record<string, number>; photosCount: number };
      };
    }>(`/products/${product.id}/reviews?limit=3`)
      .then((res) => {
        if (!isMounted || !res?.success) return;
        const stats = res.stats || (res.data?.metrics ? {
          total: res.data.metrics.totalReviews,
          average: res.data.metrics.avgRating,
          breakdown: res.data.metrics.breakdown,
          photosCount: res.data.metrics.photosCount,
        } : null);
        if (stats) setLiveReviewStats(stats);
        const reviews = res.reviews || res.data?.reviews;
        if (reviews && reviews.length > 0) {
          setLiveReviews(reviews);
        }
      })
      .catch((err) => {
        console.warn('[MallProductScreen] Failed to load review stats:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [product?.id]);

  const mockReviewsList = useMemo(() => [
    {
      id: 'mock_rev_1',
      userName: 'Aarav Mehta',
      rating: 5,
      title: `Authentic ${product.brand || 'Official'} product & outstanding quality!`,
      comment: `Received in pristine condition with original brand seal and invoice. The build quality of this ${product.title || 'item'} is exceptional. Super fast delivery via Cikka Mall!`,
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      isVerified: true,
      helpfulYes: 28,
      helpfulNo: 0,
    },
    {
      id: 'mock_rev_2',
      userName: 'Pooja Sharma',
      rating: 5,
      title: 'Worth every single rupee • 10/10 recommend',
      comment: 'Exceeded all my expectations! Premium texture and finish, works seamlessly out of the box. Absolutely love ordering on Cikka.',
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      isVerified: true,
      helpfulYes: 19,
      helpfulNo: 1,
    },
    {
      id: 'mock_rev_3',
      userName: 'Rohan Verma',
      rating: 5,
      title: 'Instant CI Points credited + Flawless packaging',
      comment: 'Super fast dispatch, top-notch protective packaging, and earning reward CI Points on this purchase makes it unbeatable value.',
      createdAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(),
      isVerified: true,
      helpfulYes: 14,
      helpfulNo: 0,
    },
  ], [product.brand, product.title]);

  const reviewsToDisplay = useMemo(() => {
    if (liveReviews && liveReviews.length > 0) return liveReviews;
    return mockReviewsList;
  }, [liveReviews, mockReviewsList]);

  const totalReviewsCount = liveReviewStats ? liveReviewStats.total : (product.reviews || 2840);
  const pct5 = liveReviewStats && liveReviewStats.total > 0
    ? Math.round(((liveReviewStats.breakdown?.['5'] || 0) / liveReviewStats.total) * 100)
    : 85;
  const pct4 = liveReviewStats && liveReviewStats.total > 0
    ? Math.round(((liveReviewStats.breakdown?.['4'] || 0) / liveReviewStats.total) * 100)
    : 10;
  const pct3 = liveReviewStats && liveReviewStats.total > 0
    ? Math.round(((liveReviewStats.breakdown?.['3'] || 0) / liveReviewStats.total) * 100)
    : 5;

  const handleHelpfulVote = (reviewId: string, type: 'yes' | 'no') => {
    try {
      Vibration.vibrate(10);
    } catch (_) { }
    setHelpfulVotes((prev) => ({
      ...prev,
      [reviewId]: prev[reviewId] === type ? null : type,
    }));
  };

  const handleShare = () => {
    setIsShareModalOpen(true);
  };

  const exchangeContext = useMemo(() => {
    if (!data?.exchangeContext) return null;
    try {
      return typeof data.exchangeContext === 'string'
        ? JSON.parse(data.exchangeContext)
        : data.exchangeContext;
    } catch {
      return null;
    }
  }, [data?.exchangeContext]);

  const exchangeDiff = useMemo(() => {
    if (!exchangeContext) return 0;
    const origPrice = Number(exchangeContext.originalOrderPrice || 0);
    return product.price - origPrice;
  }, [exchangeContext, product.price]);

  const handleAddToCart = () => {
    if (exchangeContext) {
      const checkoutPayload = {
        product: JSON.stringify(product),
        items: JSON.stringify([
          {
            id: product.id,
            name: product.title,
            price: product.price,
            qty: quantity,
            image: product.image,
            selectedSize,
            selectedColor,
          },
        ]),
        subtotal: product.price * quantity,
        exchangeContext: JSON.stringify(exchangeContext),
      };

      if (onNavigate) {
        onNavigate('mall-checkout', checkoutPayload);
      } else if (router) {
        router.push({
          pathname: '/(main)/mall-checkout',
          params: checkoutPayload,
        } as any);
      }
      return;
    }

    addToCart(product, quantity, selectedSize, selectedColor || undefined);
    setJustAdded(true);
  };

  const handleSimilarProductPress = (simProduct: MallProduct) => {
    onNavigate?.('mall-product', {
      id: simProduct.id,
      product: JSON.stringify(simProduct),
      bgColor: canvasBgColor,
    });
  };

  const handleOpenReviews = () => {
    if (onNavigate) {
      onNavigate('ratings-reviews', {
        id: product.id,
        product: JSON.stringify(product),
      });
    } else if (router) {
      router.push({
        pathname: '/(main)/ratings-reviews',
        params: { id: product.id, product: JSON.stringify(product) },
      } as any);
    }
  };

  const similarProducts = useMemo(() => {
    const catalog = getInMemoryCatalog();
    return (catalog || [])
      .filter((item) => String(item.id) !== String(product.id))
      .slice(0, 5);
  }, [product.id]);

  const canvasBgColor = (data?.bgColor && data.bgColor !== '#ffffff')
    ? data.bgColor
    : (isSpecial ? '#DBEAFE' : '#ffffff');

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View style={styles.contentWrap}>
        {/* ── SCROLLABLE PRODUCT BODY ── */}
        <GestureDetector gesture={nativeScrollGesture}>
          <ScrollView
            ref={mainScrollRef}
            style={[styles.mainScroll, { backgroundColor: canvasBgColor }]}
            showsVerticalScrollIndicator={false}
            bounces={false}
            nestedScrollEnabled={true}
            scrollEnabled={!isImageExpanded}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              scrollYRef.current = y;
              scrollYSV.value = y;
            }}
            scrollEventThrottle={32}
          >

            {/* 1. 🖼️ Visual Hero Carousel & Top Bar (Expandable via Pull-Down + Zoom) */}
            <Reanimated.View style={[styles.heroSection, animatedHeroStyle]}>
              {/* Horizontal Swipeable Media Carousel (Swipe Left/Right) */}
              <ScrollView
                ref={heroScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                bounces={false}
                nestedScrollEnabled={true}
                decelerationRate="fast"
                snapToInterval={screenWidth}
                snapToAlignment="start"
                disableIntervalMomentum={true}
                onScroll={handleHeroScroll}
                onMomentumScrollEnd={handleHeroScrollEnd}
                scrollEventThrottle={32}
                style={{ width: screenWidth, height: '100%' }}
                contentContainerStyle={{ width: screenWidth * Math.max(productImages.length, 1), height: '100%' }}
              >
                {productImages.map((imgUri, index) => (
                  <View
                    key={`hero-img-${index}`}
                    style={{ width: screenWidth, height: '100%', overflow: 'hidden' }}
                  >
                    <Reanimated.View
                      style={[{ width: '100%', height: '100%' }, animatedHeroImageZoomStyle]}
                    >
                      <Image
                        source={{ uri: imgUri }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    </Reanimated.View>
                  </View>
                ))}
              </ScrollView>

              {/* Subtle Top Vignette for Button Legibility */}
              <LinearGradient
                colors={['rgba(0,0,0,0.42)', 'rgba(0,0,0,0.1)', 'transparent']}
                style={styles.heroTopGradient}
                pointerEvents="none"
              />

              {/* Floating Glass Top Nav: Back Button (←), Share (<icon>), Wishlist Heart (♡) */}
              <View style={[styles.heroTopBar, insets.top > 0 && { top: insets.top + 8 }]}>
                <TouchableOpacity
                  style={styles.floatingGlassBtn}
                  onPress={() => {
                    if (isExpandedRef.current) {
                      collapseImage();
                      return;
                    }
                    if (onBack) {
                      onBack();
                    } else if (onNavigate) {
                      onNavigate('mall');
                    } else if (router) {
                      if (router.canGoBack()) {
                        router.back();
                      } else {
                        router.replace('/(main)/(tabs)/mall' as any);
                      }
                    }
                  }}
                  accessibilityLabel="Back"
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                  </Svg>
                </TouchableOpacity>

                <View style={styles.heroTopRight}>
                  <TouchableOpacity
                    style={styles.floatingGlassBtn}
                    activeOpacity={0.8}
                    onPress={handleShare}
                    accessibilityLabel="Share Product"
                  >
                    <Svg width={18} height={18} fill="none" stroke="#334155" strokeWidth={2.2} viewBox="0 0 24 24">
                      <Circle cx="18" cy="5" r="3" />
                      <Circle cx="6" cy="12" r="3" />
                      <Circle cx="18" cy="19" r="3" />
                      <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </Svg>
                  </TouchableOpacity>

                  <AnimatedHeartButton
                    isFav={isFavorite(product.id)}
                    onPress={() => toggleWishlist(product.id)}
                    size={18}
                    buttonSize={44}
                    style={styles.floatingGlassBtn}
                    backgroundColor="rgba(255, 255, 255, 0.85)"
                  />
                </View>
              </View>

              {/* Hero Carousel Swipe Dot Indicators (Frosted Dark Capsule) */}
              {productImages.length > 1 && (
                <View style={styles.heroDotsWrap}>
                  {productImages.map((_, idx) => (
                    <TouchableOpacity
                      key={`dot-${idx}`}
                      onPress={() => scrollToImage(idx)}
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      style={idx === activeImageIndex ? styles.heroDotActive : styles.heroDot}
                    />
                  ))}
                </View>
              )}
            </Reanimated.View>

            {/* ── BOTTOM CANVAS: PRODUCT DETAILS, SIZES, TRUST BADGES & REVIEWS ── */}
            <GestureDetector gesture={sheetPanGesture}>
              <View style={[styles.bottomSheetCanvas, { backgroundColor: canvasBgColor }]}>
                {/* Drag Handle at Top of White Sheet */}
                <GestureDetector gesture={handleGesture}>
                  <View style={styles.sheetHandleWrap}>
                    <View style={styles.sheetHandlePill} />
                  </View>
                </GestureDetector>

                {/* 2. 🏷️ Core Product Info & Pricing */}
                <View style={styles.coreInfoSection}>
                  {exchangeContext && (
                    <View style={styles.exchangeProductBanner}>
                      <View style={styles.exchangePillBadge}>
                        <Text style={styles.exchangePillBadgeText}>EXCHANGE REPLACEMENT</Text>
                      </View>
                      <Text style={styles.exchangeBannerMainText}>
                        Replacing Order #{exchangeContext.originalOrderId.slice(-6).toUpperCase()}
                      </Text>
                      <Text style={styles.exchangeBannerCreditText}>
                        Credit from Original Item: ₹{Number(exchangeContext.originalOrderPrice || 0).toLocaleString('en-IN')}
                      </Text>
                      <View style={styles.exchangeAdjustmentRow}>
                        <Text style={styles.exchangeAdjustmentLabel}>Net Adjustment:</Text>
                        <Text
                          style={[
                            styles.exchangeAdjustmentVal,
                            exchangeDiff > 0 ? styles.diffPositive : exchangeDiff < 0 ? styles.diffNegative : styles.diffZero,
                          ]}
                        >
                          {exchangeDiff > 0
                            ? `+₹${exchangeDiff.toLocaleString('en-IN')} (Pay Extra)`
                            : exchangeDiff < 0
                              ? `₹${Math.abs(exchangeDiff).toLocaleString('en-IN')} (Instant Refund)`
                              : '₹0 (Even Exchange)'}
                        </Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.brandRow}>
                    <View style={styles.brandBadge}>
                      <Text style={styles.brandBadgeText}>{product.brand || 'LUXURY EDIT'}</Text>
                    </View>
                    <View style={styles.multiplierBadge}>
                      <Text style={styles.multiplierBadgeText}>{product.multiplier || 15}X Points</Text>
                    </View>
                  </View>

                  <Text style={styles.productTitle}>{product.title}</Text>

                  {/* Price & Rating Summary (Clean Photo 1 layout) */}
                  <View style={styles.priceRatingRow}>
                    <View style={styles.priceContainer}>
                      <Text style={styles.priceValue}>₹{product.price.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={styles.ratingBox}>
                      <Text style={styles.starIcon}>★</Text>
                      <Text style={styles.ratingScore}>
                        {liveReviewStats && liveReviewStats.total > 0 ? liveReviewStats.average.toFixed(1) : (product.rating || 4.9)}
                      </Text>
                      <Text style={styles.reviewsCount}>({totalReviewsCount} Reviews)</Text>
                    </View>
                  </View>

                  {/* CI Points Redemption (Dual Calculator Mode 1) */}
                  <View style={styles.pointsRedemptionRow}>
                    <Text style={styles.pointsRedemptionText}>
                      Or redeem with{' '}
                      <Text style={styles.pointsRedemptionHighlight}>
                        {redemptionPts.toLocaleString('en-IN')} CI Pts
                      </Text>
                    </Text>
                  </View>
                </View>

                {/* 3. 📝 Product Description & Highlights */}
                <View style={styles.descriptionSection}>
                  <Text style={styles.descriptionText}>
                    {product.description || (product.specs && product.specs.length > 0
                      ? product.specs.join(' · ') + '. Designed for elite comfort, premium craftsmanship, and luxury exclusivity.'
                      : 'Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.')}
                  </Text>
                </View>

                {/* 4. 🎨 Color Selector (Photo 1 exact design) */}
                {product.colors && product.colors.length > 0 && (
                  <View style={styles.colorSection}>
                    <View style={styles.colorHeaderRow}>
                      <Text style={styles.colorHeading}>
                        Select Color:{' '}
                        <Text style={styles.colorSelectedName}>{selectedColor}</Text>
                      </Text>
                    </View>
                    <View style={styles.colorOptionsRow}>
                      {product.colors.map((colorName) => {
                        const isSel = selectedColor === colorName;
                        const isDark =
                          colorName.toLowerCase().includes('black') ||
                          colorName.toLowerCase().includes('dark') ||
                          colorName.toLowerCase().includes('obsidian');
                        return (
                          <TouchableOpacity
                            key={colorName}
                            style={[
                              styles.colorPillBtn,
                              isSel ? styles.colorPillBtnActive : styles.colorPillBtnInactive,
                            ]}
                            activeOpacity={0.8}
                            onPress={() => setSelectedColor(colorName)}
                          >
                            <View
                              style={[
                                styles.colorDotIndicator,
                                {
                                  backgroundColor: isDark ? '#18181b' : '#94a3b8',
                                  borderWidth: isSel ? 1.5 : 0,
                                  borderColor: isSel ? '#ffffff' : 'transparent',
                                },
                              ]}
                            />
                            <Text
                              style={[
                                styles.colorPillText,
                                isSel ? styles.colorPillTextActive : styles.colorPillTextInactive,
                              ]}
                            >
                              {colorName}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* 5. 📐 Size Selector & Fitting Tools */}
                {product.sizes && product.sizes.length > 0 && (!product.colors || product.colors.length === 0 || product.sizes.length > 1 || product.sizes[0] !== 'Standard') && (
                  <View style={styles.sizeSection}>
                    <View style={styles.sizeHeaderRow}>
                      <Text style={styles.sizeHeading}>Select Size</Text>
                      <TouchableOpacity activeOpacity={0.7}>
                        <Text style={styles.sizeGuideLink}>Size Guide →</Text>
                      </TouchableOpacity>
                    </View>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.sizesRow}
                    >
                      {defaultSizes.map((sz) => {
                        const isSel = selectedSize === sz;
                        return (
                          <TouchableOpacity hitSlop={hitSlopFor(40)}
                            key={sz}
                            style={[styles.sizeBtn, isSel && styles.sizeBtnSelected]}
                            activeOpacity={0.8}
                            onPress={() => {
                              setSelectedSize(sz);
                              setJustAdded(false);
                            }}
                          >
                            <Text style={[styles.sizeBtnText, isSel && styles.sizeBtnTextSelected]}>
                              {sz}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                {/* 5b. Quantity */}
                {!exchangeContext && (
                  <View style={styles.qtySection}>
                    <Text style={styles.sizeHeading}>Quantity</Text>
                    <View style={styles.qtyStepper}>
                      <TouchableOpacity
                        style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
                        activeOpacity={0.7}
                        disabled={quantity <= 1}
                        onPress={() => {
                          setQuantity((q) => Math.max(1, q - 1));
                          setJustAdded(false);
                        }}
                        accessibilityLabel="Decrease quantity"
                      >
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.6} strokeLinecap="round">
                          <Line x1="5" y1="12" x2="19" y2="12" />
                        </Svg>
                      </TouchableOpacity>
                      <Text style={styles.qtyValue}>{quantity}</Text>
                      <TouchableOpacity
                        style={[styles.qtyBtn, quantity >= maxQty && styles.qtyBtnDisabled]}
                        activeOpacity={0.7}
                        disabled={quantity >= maxQty}
                        onPress={() => {
                          setQuantity((q) => Math.min(maxQty, q + 1));
                          setJustAdded(false);
                        }}
                        accessibilityLabel="Increase quantity"
                      >
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.6} strokeLinecap="round">
                          <Line x1="12" y1="5" x2="12" y2="19" />
                          <Line x1="5" y1="12" x2="19" y2="12" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {showLowerSections ? (<>
                {/* 6. 🛡️ Trust & Verification Badges */}
                <View style={styles.trustBadgesGrid}>
                  <View style={styles.trustBadgeItem}>
                    <View style={[styles.trustIconCircle, { backgroundColor: '#d1fae5' }]}>
                      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                        <Path
                          fill="#059669"
                          d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                        />
                        <Path
                          fill="#ffffff"
                          d="M10.54 16.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"
                        />
                      </Svg>
                    </View>
                    <Text style={styles.trustTitle}>Verified Seller</Text>
                    <Text style={styles.trustSubtitle}>Official Partner</Text>
                  </View>

                  <View style={styles.trustBadgeItem}>
                    <View style={[styles.trustIconCircle, { backgroundColor: returnPolicyInfo?.kind === 'none' ? '#fee2e2' : '#dbeafe' }]}>
                      {returnPolicyInfo?.kind === 'none' ? (
                        <Svg width={18} height={18} fill="none" stroke="#b91c1c" strokeWidth={2.2} viewBox="0 0 24 24">
                          <Circle cx="12" cy="12" r="9" />
                          <Line x1="5.6" y1="5.6" x2="18.4" y2="18.4" strokeLinecap="round" />
                        </Svg>
                      ) : (
                        <Svg width={18} height={18} fill="none" stroke="#1d4ed8" strokeWidth={2.2} viewBox="0 0 24 24">
                          <Path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                        </Svg>
                      )}
                    </View>
                    <Text style={styles.trustTitle}>{returnPolicyInfo?.title || 'Return Policy'}</Text>
                    <Text style={styles.trustSubtitle}>{returnPolicyInfo?.subtitle || 'As per seller'}</Text>
                  </View>

                  <View style={styles.trustBadgeItem}>
                    <View style={[styles.trustIconCircle, { backgroundColor: '#f3e8ff' }]}>
                      <Svg width={18} height={18} fill="none" stroke="#7e22ce" strokeWidth={2.2} viewBox="0 0 24 24">
                        <Path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </Svg>
                    </View>
                    <Text style={styles.trustTitle}>100% Original</Text>
                    <Text style={styles.trustSubtitle}>Quality Checked</Text>
                  </View>
                </View>

                {/* 7. ⭐ Ratings, Reviews & Recommendations (deferred 1 frame for instant open) */}
                {belowFoldReady ? (
                <View style={styles.ratingsSection}>
                  <View style={styles.ratingsHeaderRow}>
                    <TouchableOpacity onPress={handleOpenReviews} activeOpacity={0.7}>
                      <Text style={styles.ratingsHeading}>Ratings &amp; Reviews</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleOpenReviews} activeOpacity={0.7}>
                      <Text style={styles.viewAllReviewsLink}>
                        View All ({totalReviewsCount}) →
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Rating Card Score Breakdown */}
                  <TouchableOpacity
                    style={styles.ratingScoreCard}
                    activeOpacity={0.88}
                    onPress={handleOpenReviews}
                  >
                    <View style={styles.scoreLeft}>
                      <Text style={styles.bigScoreText}>
                        {liveReviewStats && liveReviewStats.total > 0 ? liveReviewStats.average.toFixed(1) : (product.rating || 4.9)}
                      </Text>
                      <Text style={styles.fiveStars}>★★★★★</Text>
                      <Text style={styles.scoreLabel}>Overall Rating</Text>
                    </View>

                    <View style={styles.barsRight}>
                      {/* 5 Star */}
                      <View style={styles.barRow}>
                        <Text style={styles.barLabel}>5★</Text>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${pct5}%` }]} />
                        </View>
                        <Text style={styles.barPercent}>{pct5}%</Text>
                      </View>
                      {/* 4 Star */}
                      <View style={styles.barRow}>
                        <Text style={styles.barLabel}>4★</Text>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${pct4}%` }]} />
                        </View>
                        <Text style={styles.barPercent}>{pct4}%</Text>
                      </View>
                      {/* 3 Star */}
                      <View style={styles.barRow}>
                        <Text style={styles.barLabel}>3★</Text>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${pct3}%` }]} />
                        </View>
                        <Text style={styles.barPercent}>{pct3}%</Text>
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* Verified Buyer Reviews List */}
                  <View style={styles.reviewsListWrap}>
                    {reviewsToDisplay.map((rev) => {
                      const currentVote = helpfulVotes[rev.id] || null;
                      const yesCount = (rev.helpfulYes || 0) + (currentVote === 'yes' ? 1 : 0);
                      const noCount = (rev.helpfulNo || 0) + (currentVote === 'no' ? 1 : 0);

                      return (
                        <View key={rev.id} style={styles.reviewItemCard}>
                          <View style={styles.reviewItemHeader}>
                            <View style={styles.reviewerInfo}>
                              <Text style={styles.reviewerName}>{rev.userName || 'Verified Buyer'}</Text>
                              {rev.isVerified !== false && (
                                <View style={styles.verifiedBuyerTag}>
                                  <Text style={styles.verifiedBuyerText}>✓ Verified Buyer</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.reviewDate}>
                              {rev.createdAt
                                ? new Date(rev.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
                                : 'Recently'}
                            </Text>
                          </View>

                          <View style={styles.reviewItemStarsRow}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Text
                                key={s}
                                style={[
                                  styles.reviewItemStar,
                                  { color: s <= (rev.rating || 5) ? '#f59e0b' : '#cbd5e1' },
                                ]}
                              >
                                ★
                              </Text>
                            ))}
                          </View>

                          {Boolean(rev.title) && (
                            <Text style={styles.reviewTitleText}>{rev.title}</Text>
                          )}

                          <Text style={styles.reviewComment}>
                            "{rev.comment}"
                          </Text>

                          {rev.mediaUrls && rev.mediaUrls.length > 0 && (
                            <View style={styles.reviewPhotosRow}>
                              {rev.mediaUrls.map((photoUrl: string, pIdx: number) => (
                                <TouchableOpacity accessibilityLabel="View review photo"
                                  key={pIdx}
                                  style={styles.reviewPhotoWrap}
                                  activeOpacity={0.85}
                                  onPress={() => setSelectedReviewPhoto(photoUrl)}
                                >
                                  <Image source={{ uri: photoUrl }} style={styles.reviewPhotoThumb} resizeMode="cover" />
                                  <View style={styles.reviewPhotoZoomBadge}>
                                    <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4}>
                                      <Circle cx="11" cy="11" r="8" />
                                      <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                                    </Svg>
                                  </View>
                                </TouchableOpacity>
                              ))}
                            </View>
                          )}

                          <View style={styles.helpfulRow}>
                            <Text style={styles.helpfulPrompt}>Was this helpful?</Text>
                            <TouchableOpacity
                              style={[
                                styles.voteBtn,
                                currentVote === 'yes' && styles.voteBtnActiveYes,
                                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                              ]}
                              onPress={() => handleHelpfulVote(rev.id, 'yes')}
                              activeOpacity={0.7}
                            >
                              <Text style={[styles.voteBtnText, currentVote === 'yes' && styles.voteBtnTextActiveYes]}>
                                👍 Yes ({yesCount})
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[
                                styles.voteBtn,
                                currentVote === 'no' && styles.voteBtnActiveNo,
                                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                              ]}
                              onPress={() => handleHelpfulVote(rev.id, 'no')}
                              activeOpacity={0.7}
                            >
                              <Text style={[styles.voteBtnText, currentVote === 'no' && styles.voteBtnTextActiveNo]}>
                                👎 No ({noCount})
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  {/* Action Buttons: View All Reviews (Write a Review button removed as requested) */}
                  <View style={styles.reviewActionsRow}>
                    <TouchableOpacity
                      style={styles.viewAllReviewsBtn}
                      activeOpacity={0.85}
                      onPress={handleOpenReviews}
                    >
                      <Text style={styles.viewAllReviewsBtnText}>
                        View All ({totalReviewsCount}) Reviews →
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Recommendation Rail (Similar Products You'll Love - Exact match to Outside Card Pattern) */}
                  <View style={styles.similarSection}>
                    <View style={styles.similarHeaderRow}>
                      <Text style={styles.similarHeading}>Similar Products You'll Love</Text>
                      <TouchableOpacity onPress={() => onNavigate?.('mall-category', { category: 'all' })}>
                        <Text style={styles.viewAllSimilar}>View All →</Text>
                      </TouchableOpacity>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.similarScroll}
                    >
                      {similarProducts.map((sim) => {
                        const simIsSpecial = isSpecialSellerProduct(sim);
                        const simPoints = getCIPointsForPrice(sim.price, 1, simIsSpecial);
                        const isSimFav = isFavorite(sim.id);

                        return (
                          <View key={sim.id} style={styles.similarCardOuter}>
                            <TouchableOpacity
                              style={styles.similarCard}
                              activeOpacity={0.88}
                              onPress={() => handleSimilarProductPress(sim)}
                            >
                              <View style={styles.similarImageWrap}>
                                <Image source={{ uri: sim.image }} style={styles.similarImage} resizeMode="cover" />
                              </View>

                              <View style={styles.similarInfoWrap}>
                                <View style={styles.similarBrandRow}>
                                  <Text style={styles.similarBrand} numberOfLines={1}>
                                    {sim.brand?.toUpperCase() || 'OFFICIAL'}
                                  </Text>
                                  <View style={styles.similarRatingWrap}>
                                    <Text style={styles.similarStar}>★</Text>
                                    <Text style={styles.similarRatingScore}>
                                      {sim.rating ? sim.rating.toFixed(1) : '4.9'}
                                    </Text>
                                  </View>
                                </View>

                                <Text style={styles.similarTitle} numberOfLines={1}>
                                  {sim.title}
                                </Text>

                                <View style={styles.similarPriceRow}>
                                  <Text style={styles.similarPrice}>
                                    ₹{sim.price.toLocaleString('en-IN')}
                                  </Text>
                                  <View style={styles.similarPointsBadge}>
                                    <Text style={styles.similarPointsBadgeText}>
                                      +{simPoints}
                                    </Text>
                                  </View>
                                </View>
                              </View>
                            </TouchableOpacity>

                            <AnimatedHeartButton
                              isFav={isSimFav}
                              onPress={() => toggleWishlist(sim.id)}
                              size={15}
                              buttonSize={34}
                              style={styles.similarHeartBtn}
                              backgroundColor="rgba(255, 255, 255, 0.95)"
                            />
                          </View>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>
                ) : null}
                </>) : null}

                <View style={{ height: 60 + safeBottomPadding }} />
              </View>
            </GestureDetector>
          </ScrollView>
        </GestureDetector>

        {/* 5. 🛒 FIXED / STABLE FLOATING BOTTOM ACTION BAR (PINNED TO SCREEN BOTTOM) */}
        <View style={[styles.bottomFixedBar, { backgroundColor: canvasBgColor, paddingBottom: safeBottomPadding }]}>
          {/* CI Points Earned (No Price) */}
          <View style={styles.pointsEarnedBlock}>
            <Image
              source={CI_COIN_IMAGE}
              style={styles.pointsCoinIcon}
              resizeMode="contain"
            />
            <View style={styles.pointsTextBlock}>
              <Text style={styles.livePointsValue}>{ciPts}</Text>
              <Text style={styles.pointsSubLabel}>{boostLabel ? `EARNED + ${boostLabel.toUpperCase()} BOOST` : 'EARNED ON PURCHASE'}</Text>
            </View>
          </View>

          {/* Exchange CTA Button or Add to Cart Button */}
          {exchangeContext ? (
            <TouchableOpacity
              style={styles.exchangeConfirmCTA}
              activeOpacity={0.92}
              onPress={handleAddToCart}
            >
              <Text style={styles.exchangeConfirmCTAText}>
                {/* Estimate only: the exact amount comes from the server at checkout */}
                {exchangeDiff > 0
                  ? `Continue • ~₹${exchangeDiff.toLocaleString('en-IN')} extra (est.)`
                  : exchangeDiff < 0
                    ? `Continue • ~₹${Math.abs(exchangeDiff).toLocaleString('en-IN')} refund (est.)`
                    : 'Continue • Even Swap (est.)'}
              </Text>
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4}>
                <Path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>
          ) : isAddedToBag ? (
            <TouchableOpacity
              style={styles.addedToBagBtn}
              activeOpacity={0.88}
              onPress={() => onNavigate?.('cart')}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8}>
                <Polyline points="20 6 9 17 4 12" />
              </Svg>
              <Text style={styles.addedToBagText}>Added to Bag • View Cart</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.addToBagCTA}
              activeOpacity={0.92}
              onPress={handleAddToCart}
            >
              <Text style={styles.addToBagCTAText}>Add to Bag</Text>
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <Line x1="3" y1="6" x2="21" y2="6" />
                <Path d="M16 10a4 4 0 0 1-8 0" />
              </Svg>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── ADD CUSTOMER REVIEW MODAL ── */}
      <AddReviewModal
        visible={isAddReviewModalOpen}
        productId={product.id}
        productTitle={product.title}
        productBrand={product.brand}
        productImage={product.image}
        onClose={() => setIsAddReviewModalOpen(false)}
        onReviewSubmitted={(_newRev) => {
          setIsAddReviewModalOpen(false);
          apiRequest<{
            success: boolean;
            stats?: { total: number; average: number; breakdown: Record<string, number>; photosCount: number };
            reviews?: any[];
            data?: {
              reviews: any[];
              metrics: { totalReviews: number; avgRating: number; breakdown: Record<string, number>; photosCount: number };
            };
          }>(`/products/${product.id}/reviews?limit=3`).then((res) => {
            if (res?.success) {
              const stats = res.stats || (res.data?.metrics ? {
                total: res.data.metrics.totalReviews,
                average: res.data.metrics.avgRating,
                breakdown: res.data.metrics.breakdown,
                photosCount: res.data.metrics.photosCount,
              } : null);
              if (stats) setLiveReviewStats(stats);
              const reviews = res.reviews || res.data?.reviews;
              if (reviews && reviews.length > 0) setLiveReviews(reviews);
            }
          });
        }}
      />

      {/* ── CUSTOM SHARE PRIVILEGE PRODUCT MODAL (Exact match to Screens.html) ── */}
      <MallShareModal
        visible={isShareModalOpen}
        product={product}
        inTree
        onClose={() => setIsShareModalOpen(false)}
      />

      {/* ── FULL SCREEN CUSTOMER REVIEW PHOTO VIEWER LIGHTBOX ── */}
      <Modal
        visible={!!selectedReviewPhoto}
        transparent
        animationType="none"
        onRequestClose={() => setSelectedReviewPhoto(null)}
      >
        <Pressable
          style={styles.photoLightboxOverlay}
          onPress={() => setSelectedReviewPhoto(null)}
        >
          <BottomSlideSheet visible={Boolean(selectedReviewPhoto)} style={styles.photoLightboxCard}>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(36)}
              style={styles.photoLightboxCloseBtn}
              onPress={() => setSelectedReviewPhoto(null)}
              activeOpacity={0.8}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
            {selectedReviewPhoto && (
              <Image
                source={{ uri: selectedReviewPhoto }}
                style={styles.photoLightboxImage}
                resizeMode="contain"
              />
            )}
            <Text style={styles.photoLightboxCaption}>Verified Customer Unboxing Photo</Text>
          </BottomSlideSheet>
        </Pressable>
      </Modal>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050507',
  },
  safeAreaTop: {
    height: 0,
  },
  contentWrap: {
    flex: 1,
    backgroundColor: '#050507',
  },
  mainScroll: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  /* ── HERO SECTION (Full-bleed Fill like Photo 1) ── */
  heroSection: {
    width: '100%',
    height: 480,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#050507',
  },
  heroTopGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 15,
  },
  heroTopBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : (StatusBar.currentHeight ? StatusBar.currentHeight + 12 : 36),
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 30,
  },
  heroTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  floatingGlassBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 0,
  },
  heroSlideImage: {
    width: '100%',
    height: '100%',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  heroDotsWrap: {
    position: 'absolute',
    bottom: 44,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
    zIndex: 20,
  },
  heroDotActive: {
    width: 20,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },

  /* ── BOTTOM SHEET CANVAS ── */
  bottomSheetCanvas: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 4,
    marginTop: -28,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.08,
    shadowRadius: 28,
    elevation: 8,
    zIndex: 15,
  },
  sheetHandleWrap: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 14,
    ...(Platform.OS === 'web'
      ? ({
        cursor: 'grab',
        touchAction: 'none',
        userSelect: 'none',
      } as any)
      : {}),
  },
  sheetHandlePill: {
    width: 44,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#CBD5E1',
  },
  coreInfoSection: {
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
  },
  brandBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  multiplierBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#fef3c7',
  },
  multiplierBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#92400e',
  },

  /* ── COLOR SELECTOR (Photo 1 exact layout) ── */
  colorSection: {
    gap: 10,
    paddingTop: 4,
  },
  colorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  colorSelectedName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9333ea',
  },
  colorOptionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  colorPillBtnActive: {
    backgroundColor: '#09090b',
  },
  colorPillBtnInactive: {
    backgroundColor: '#f1f5f9',
  },
  colorDotIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  colorPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  colorPillTextActive: {
    color: '#ffffff',
  },
  colorPillTextInactive: {
    color: '#1e293b',
  },
  productTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  priceRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  priceValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
  },
  pointsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7c3aed',
  },
  pointsRedemptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    marginBottom: 2,
  },
  pointsRedemptionText: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '500',
  },
  pointsRedemptionHighlight: {
    color: '#7c3aed',
    fontWeight: '800',
  },
  redemptionDiscountBadge: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  specialDiscountBadge: {
    backgroundColor: '#DBEAFE',
  },
  redemptionDiscountText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#6D28D9',
    letterSpacing: 0.2,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  starIcon: {
    color: '#f59e0b',
    fontSize: 12,
  },
  ratingScore: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1e293b',
  },
  reviewsCount: {
    fontSize: 11,
    color: '#94a3b8',
  },
  descriptionSection: {
    paddingTop: 2,
  },
  descriptionText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  sizeSection: {
    gap: 10,
    paddingTop: 2,
  },
  sizeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sizeHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  sizeGuideLink: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7c3aed',
    textDecorationLine: 'underline',
  },
  sizesRow: {
    gap: 8,
    paddingVertical: 2,
  },
  sizeBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeBtnSelected: {
    backgroundColor: '#09090b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  sizeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  sizeBtnTextSelected: {
    color: '#ffffff',
  },

  /* ── 3 TRUST BADGES ── */
  qtySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  qtyBtnDisabled: {
    opacity: 0.4,
  },
  qtyValue: {
    minWidth: 30,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  trustBadgesGrid: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f1f5f9',
    marginVertical: 4,
  },
  trustBadgeItem: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    gap: 2,
  },
  trustIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  trustTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  trustSubtitle: {
    fontSize: 9.5,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
  },

  /* ── RATINGS & REVIEWS ── */
  ratingsSection: {
    gap: 12,
  },
  ratingsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingsHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  ratingsSubCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  ratingScoreCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  scoreLeft: {
    alignItems: 'center',
    paddingRight: 14,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
  },
  bigScoreText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    lineHeight: 34,
  },
  fiveStars: {
    color: '#f59e0b',
    fontSize: 12,
    marginVertical: 3,
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748b',
  },
  barsRight: {
    flex: 1,
    gap: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    width: 20,
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: 3,
  },
  barPercent: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    width: 32,
    textAlign: 'right',
  },
  reviewItemCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    gap: 6,
  },
  reviewItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewerName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  verifiedBuyerTag: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifiedBuyerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  reviewDate: {
    fontSize: 11,
    color: '#94a3b8',
  },
  reviewComment: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
  },
  helpfulRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 4,
  },
  helpfulPrompt: {
    fontSize: 11,
    color: '#64748b',
  },
  reviewItemStarsRow: {
    flexDirection: 'row',
    gap: 2,
    marginVertical: 2,
  },
  reviewItemStar: {
    fontSize: 12,
    color: '#f59e0b',
  },
  reviewPhotosRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  reviewPhotoWrap: {
    width: 68,
    height: 68,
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
  voteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 2,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  voteBtnActiveYes: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  voteBtnActiveNo: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  voteBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  voteBtnTextActiveYes: {
    color: '#7c3aed',
    fontWeight: '700',
  },
  voteBtnTextActiveNo: {
    color: '#dc2626',
    fontWeight: '700',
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
  viewAllReviewsLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9333ea',
  },
  reviewsListWrap: {
    gap: 12,
    marginBottom: 4,
  },
  reviewTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 4,
  },
  reviewActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 8,
  },
  noReviewsNoticeCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    marginVertical: 4,
    gap: 4,
  },
  noReviewsNoticeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  noReviewsNoticeDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 17,
  },
  viewAllReviewsBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#f0f4f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
  },
  viewAllReviewsBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },

  /* ── SIMILAR PRODUCTS ── */
  similarSection: {
    gap: 12,
    paddingTop: 14,
    marginHorizontal: -22,
  },
  similarHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  similarHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  viewAllSimilar: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7c3aed',
  },
  similarScroll: {
    gap: 12,
    paddingBottom: 6,
    paddingHorizontal: 22,
  },
  similarCardOuter: {
    width: 176,
    position: 'relative',
  },
  similarCard: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: '#EDF3F9',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  similarImageWrap: {
    width: '100%',
    height: 155,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
  },
  similarImage: {
    width: '100%',
    height: '100%',
  },
  similarHeartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 25,
  },
  similarInfoWrap: {
    backgroundColor: '#EDF3F9',
    paddingHorizontal: 11,
    paddingTop: 10,
    paddingBottom: 13,
  },
  similarBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  similarBrand: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    flex: 1,
  },
  similarRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  similarStar: {
    color: '#F59E0B',
    fontSize: 11.5,
  },
  similarRatingScore: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  similarTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 7,
    lineHeight: 18,
  },
  similarPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  similarPrice: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  similarPointsBadge: {
    backgroundColor: 'transparent',
  },
  similarPointsBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#9333EA',
  },

  /* ── FIXED BOTTOM ACTION BAR ── */
  bottomFixedBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : (Platform.OS === 'android' ? 36 : 20),
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 12,
  },
  pointsEarnedBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  pointsCoinIcon: {
    width: 28,
    height: 28,
  },
  pointsTextBlock: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  livePointsValue: {
    fontSize: 17.5,
    fontWeight: '900',
    color: '#7c3aed',
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  pointsSubLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  addToBagCTA: {
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 22,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  addToBagCTAText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  addedToBagBtn: {
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 22,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addedToBagText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  bagBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  bagBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '800',
  },
  exchangeConfirmCTA: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#4338ca',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    shadowColor: '#4338ca',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  exchangeConfirmCTAText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  exchangeProductBanner: {
    backgroundColor: '#1e1b4b',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#6366f1',
  },
  exchangePillBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#4338ca',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  exchangePillBadgeText: {
    color: '#e0e7ff',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  exchangeBannerMainText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  exchangeBannerCreditText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#a5b4fc',
    marginTop: 2,
  },
  exchangeAdjustmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  exchangeAdjustmentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#c7d2fe',
  },
  exchangeAdjustmentVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  diffPositive: {
    color: '#fbbf24',
  },
  diffNegative: {
    color: '#34d399',
  },
  diffZero: {
    color: '#ffffff',
  },
});
