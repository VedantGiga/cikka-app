import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  LayoutChangeEvent,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const CARD_HEIGHT = 168;
const CARD_GAP = 14;

export interface RewardStoreAdCarouselProps {
  onNavigate?: (screen: string, data?: any) => void;
  onExplorePress?: (item: AdBannerItem) => void;
  style?: any;
  /** PERF: autoplay pauses while the Rewards tab is hidden (nobody can see it). */
  isActive?: boolean;
}

export interface AdBannerItem {
  id: string;
  tag: string;
  titleLine1: string;
  titleLine2: string;
  accentColor: string;
  gradientColors: readonly [string, string, ...string[]];
  borderColor: string;
  primaryImage: string;
  secondaryImage?: string;
  primaryStyle?: any;
  secondaryStyle?: any;
  categoryParam?: string;
  action: (onNavigate?: (screen: string, data?: any) => void) => void;
}

const AD_BANNERS: AdBannerItem[] = [
  // 1. MOBILES & LAPTOPS (Exact match to User Reference Image)
  {
    id: 'banner_mobiles_laptops',
    tag: 'NEWLY LAUNCHED',
    titleLine1: 'Mobiles',
    titleLine2: '& Laptops',
    accentColor: '#B8B2FF',
    gradientColors: ['#182348', '#131D3D', '#0F1731'],
    borderColor: 'rgba(184, 178, 255, 0.22)',
    // Sleek Laptop with colorful screen
    secondaryImage: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=85',
    // Flagship smartphone standing in foreground
    primaryImage: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&q=85',
    categoryParam: 'Electronics',
    secondaryStyle: {
      width: 135,
      height: 98,
      top: 18,
      right: 22,
    },
    primaryStyle: {
      width: 86,
      height: 130,
      bottom: 8,
      right: 4,
    },
    action: (onNavigate) => {
      onNavigate?.('mall-category', { category: 'Electronics' });
    },
  },

  // 2. SMART WATCHES & AUDIO (Emerald Green theme)
  {
    id: 'banner_watches_audio',
    tag: 'BEST SELLERS',
    titleLine1: 'Smart Watches',
    titleLine2: '& Audio',
    accentColor: '#6EE7B7',
    gradientColors: ['#0E382A', '#0B2D22', '#08231A'],
    borderColor: 'rgba(110, 231, 183, 0.22)',
    // Premium wireless ANC headphones
    secondaryImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=85',
    // Luxury Smart Watch
    primaryImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=85',
    categoryParam: 'Watch',
    secondaryStyle: {
      width: 120,
      height: 105,
      top: 14,
      right: 24,
    },
    primaryStyle: {
      width: 90,
      height: 118,
      bottom: 8,
      right: 8,
    },
    action: (onNavigate) => {
      onNavigate?.('mall-category', { category: 'Watch' });
    },
  },

  // 3. FLIGHTS & GETAWAYS (Royal Indigo theme - Vouchers / Travel)
  {
    id: 'banner_flights_hotels',
    tag: 'ZERO CONVENIENCE FEE',
    titleLine1: 'Flights &',
    titleLine2: 'Hotels',
    accentColor: '#93C5FD',
    gradientColors: ['#152D5A', '#102449', '#0C1C3B'],
    borderColor: 'rgba(147, 197, 253, 0.22)',
    // Airplane wing over scenic clouds
    primaryImage: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=700&q=85',
    categoryParam: 'Travel',
    primaryStyle: {
      width: 155,
      height: 122,
      bottom: 12,
      right: 6,
      borderRadius: 14,
    },
    action: (onNavigate) => {
      onNavigate?.('mall-category', { category: 'Travel' });
    },
  },

  // 4. FASHION & LUXURY EDIT (Plum / Rose Gold theme)
  {
    id: 'banner_fashion_luxury',
    tag: 'TRENDING DROPS',
    titleLine1: 'Fashion &',
    titleLine2: 'Apparel',
    accentColor: '#F9A8D4',
    gradientColors: ['#3B1333', '#2F0F29', '#240C20'],
    borderColor: 'rgba(249, 168, 212, 0.22)',
    // High-fashion lifestyle model & designer accessories
    primaryImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=700&q=85',
    categoryParam: 'Fashion',
    primaryStyle: {
      width: 140,
      height: 135,
      bottom: 8,
      right: 8,
      borderRadius: 14,
    },
    action: (onNavigate) => {
      onNavigate?.('mall-category', { category: 'Fashion' });
    },
  },
];

export const RewardStoreAdCarousel: React.FC<RewardStoreAdCarouselProps> = React.memo(({
  onNavigate,
  onExplorePress,
  style,
  isActive = true,
}) => {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const rScale = isTablet
    ? Math.min(1.26, Math.max(1.16, Math.min(winWidth, winHeight) / 620))
    : 1;
  const cardHeight = isTablet ? Math.round(CARD_HEIGHT * rScale) : CARD_HEIGHT;
  const [activeIndex, setActiveIndex] = useState(0);
  const [cardWidth, setCardWidth] = useState<number>(() => {
    const w = Dimensions.get('window').width;
    return w > 0 ? w - 32 : 350;
  });
  const scrollRef = useRef<ScrollView>(null);
  const isInteractingRef = useRef(false);
  const cardWidthRef = useRef(cardWidth);
  cardWidthRef.current = cardWidth;

  const handleContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - cardWidthRef.current) > 1) {
      setCardWidth(w);
      cardWidthRef.current = w;
    }
  }, []);

  // Auto-scroll every 3.8 seconds with wrap-around
  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => {
      if (isInteractingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % AD_BANNERS.length;
        const snapInterval = cardWidthRef.current + CARD_GAP;
        scrollRef.current?.scrollTo({
          x: next * snapInterval,
          animated: true,
        });
        return next;
      });
    }, 3800);

    return () => clearInterval(timer);
  }, [isActive]);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const snapInterval = cardWidthRef.current + CARD_GAP;
    if (snapInterval > 0) {
      const index = Math.round(offsetX / snapInterval);
      if (index >= 0 && index < AD_BANNERS.length) {
        setActiveIndex(index);
      }
    }
  }, []);

  return (
    <View style={[styles.container, style]} onLayout={handleContainerLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + CARD_GAP}
        snapToAlignment="start"
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onTouchStart={() => {
          isInteractingRef.current = true;
        }}
        onTouchEnd={() => {
          isInteractingRef.current = false;
        }}
        contentContainerStyle={styles.scrollContent}
      >
        {AD_BANNERS.map((banner, index) => {
          const isLast = index === AD_BANNERS.length - 1;
          return (
            <TouchableOpacity
              key={banner.id}
              activeOpacity={0.92}
              style={[
                styles.cardOuter,
                {
                  width: cardWidth,
                  height: cardHeight,
                  marginRight: isLast ? 0 : CARD_GAP,
                },
                isTablet && { borderRadius: Math.round(20 * rScale) },
              ]}
              onPress={() => {
                if (onExplorePress) {
                  onExplorePress(banner);
                } else {
                  banner.action(onNavigate);
                }
              }}
            >
              <LinearGradient
                colors={banner.gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.cardGradient,
                  isTablet && { borderRadius: Math.round(20 * rScale) },
                  { borderColor: banner.borderColor },
                ]}
              >
                {/* Left Side: Overline Tag, Big Bold Title, White Explore Button */}
                <View style={[styles.cardLeftContent, isTablet && { paddingLeft: 26, paddingTop: 22, paddingBottom: 22 }]}>
                  <Text style={[styles.cardTag, isTablet && { fontSize: Math.round(10.5 * rScale) }]}>{banner.tag}</Text>

                  <View style={styles.cardTitleWrap}>
                    <Text style={[styles.cardTitleMain, isTablet && { fontSize: Math.round(21 * rScale), lineHeight: Math.round(25 * rScale) }]}>{banner.titleLine1}</Text>
                    <Text style={[styles.cardTitleSub, isTablet && { fontSize: Math.round(21 * rScale), lineHeight: Math.round(25 * rScale) }, { color: banner.accentColor }]}>
                      {banner.titleLine2}
                    </Text>
                  </View>

                  <View style={[styles.exploreBtn, isTablet && { paddingHorizontal: 26, paddingVertical: 10 }]}>
                    <Text style={[styles.exploreBtnText, isTablet && { fontSize: Math.round(13 * rScale) }]}>Explore</Text>
                  </View>
                </View>

                {/* Right Side: Dual Overlapping Devices (Laptop + Phone) */}
                <View style={styles.cardRightVisual} pointerEvents="none">
                  {banner.secondaryImage ? (
                    <Image
                      source={{ uri: banner.secondaryImage }}
                      style={[
                        styles.secondaryDeviceImg,
                        banner.secondaryStyle,
                        isTablet && banner.secondaryStyle && {
                          width: Math.round(banner.secondaryStyle.width * rScale),
                          height: Math.round(banner.secondaryStyle.height * rScale),
                          right: (banner.secondaryStyle.right || 22) + 8,
                        },
                      ]}
                      contentFit="contain"
                      transition={0}
                    />
                  ) : null}

                  <Image
                    source={{ uri: banner.primaryImage }}
                    style={[
                      styles.primaryDeviceImg,
                      banner.primaryStyle,
                      isTablet && banner.primaryStyle && {
                        width: Math.round(banner.primaryStyle.width * rScale),
                        height: Math.round(banner.primaryStyle.height * rScale),
                        right: (banner.primaryStyle.right || 6) + 8,
                      },
                    ]}
                    contentFit="contain"
                    transition={0}
                  />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Mini Progress Dots Indicator */}
      <View style={styles.dotsRow}>
        {AD_BANNERS.map((b, idx) => {
          const isActive = idx === activeIndex;
          return (
            <View
              key={`dot-${b.id}`}
              style={[
                styles.dot,
                isActive ? styles.dotActive : styles.dotInactive,
              ]}
            />
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: 0,
  },
  cardOuter: {
    height: CARD_HEIGHT,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  cardGradient: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
    position: 'relative',
  },
  cardLeftContent: {
    flex: 1.15,
    paddingLeft: 18,
    paddingTop: 18,
    paddingBottom: 18,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  cardTag: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: 'rgba(255, 255, 255, 0.72)',
    textTransform: 'uppercase',
  },
  cardTitleWrap: {
    marginVertical: 2,
  },
  cardTitleMain: {
    fontSize: 21,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    lineHeight: 25,
  },
  cardTitleSub: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
    lineHeight: 25,
  },
  exploreBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: 'flex-start',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  exploreBtnText: {
    color: '#0A0A0E',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  cardRightVisual: {
    flex: 1.05,
    position: 'relative',
    height: '100%',
    overflow: 'hidden',
  },
  secondaryDeviceImg: {
    position: 'absolute',
  },
  primaryDeviceImg: {
    position: 'absolute',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 4,
  },
  dot: {
    height: 4.5,
    borderRadius: 2.5,
  },
  dotActive: {
    width: 18,
    backgroundColor: '#FFFFFF',
  },
  dotInactive: {
    width: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
});

export default RewardStoreAdCarousel;
