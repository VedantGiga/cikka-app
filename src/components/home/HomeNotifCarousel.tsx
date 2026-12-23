import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Polyline } from 'react-native-svg';

export interface HomeNotifSlide {
  id: string;
  title: string;
  meta: string;
  screen?: string;
  /** Passed to onNavigate (e.g. { brandId } for a reward-store offer). */
  data?: any;
}

export interface HomeNotifCarouselProps {
  slides: HomeNotifSlide[];
  isActive: boolean;
  onPressSlide: (slide: HomeNotifSlide) => void;
}

const SLIDE_EASING = Easing.bezier(0.22, 1, 0.36, 1);

export const HomeNotifCarousel = React.memo(function HomeNotifCarousel({
  slides,
  isActive,
  onPressSlide,
}: HomeNotifCarouselProps) {
  const [viewportWidth, setViewportWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const translateX = useSharedValue(0);
  const dragStartX = useSharedValue(0);
  const total = slides.length;
  const viewportWidthSV = useSharedValue(0);
  const totalSV = useSharedValue(total);
  const indexSV = useSharedValue(0);

  useEffect(() => {
    viewportWidthSV.value = viewportWidth;
  }, [viewportWidth, viewportWidthSV]);

  useEffect(() => {
    totalSV.value = total;
  }, [total, totalSV]);

  useEffect(() => {
    indexSV.value = index;
  }, [index, indexSV]);

  useEffect(() => {
    if (index >= total && total > 0) {
      setIndex(0);
      translateX.value = 0;
    }
  }, [index, total, translateX]);

  useEffect(() => {
    if (viewportWidth <= 0) return;
    translateX.value = withTiming(-index * viewportWidth, {
      duration: 350,
      easing: SLIDE_EASING,
    });
  }, [index, viewportWidth, translateX]);

  useEffect(() => {
    if (!isActive || isDragging || total <= 1 || viewportWidth <= 0) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 3500);
    return () => clearInterval(timer);
  }, [isActive, isDragging, total, viewportWidth]);

  const commitSlide = useCallback((nextIdx: number) => {
    setIndex(nextIdx);
    setIsDragging(false);
  }, []);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-10, 10])
        .failOffsetY([-10, 10])
        .onStart(() => {
          dragStartX.value = -indexSV.value * viewportWidthSV.value;
          runOnJS(setIsDragging)(true);
        })
        .onUpdate((e) => {
          const vw = viewportWidthSV.value;
          const cnt = totalSV.value;
          if (vw <= 0 || cnt <= 1) return;
          translateX.value = dragStartX.value + e.translationX;
        })
        .onEnd((e) => {
          const vw = viewportWidthSV.value;
          const cnt = totalSV.value;
          if (vw <= 0 || cnt <= 1) {
            runOnJS(setIsDragging)(false);
            return;
          }
          const threshold = 32;
          let next = indexSV.value;
          if (e.translationX < -threshold || e.velocityX < -300) {
            next = (indexSV.value + 1) % cnt;
          } else if (e.translationX > threshold || e.velocityX > 300) {
            next = (indexSV.value - 1 + cnt) % cnt;
          }
          translateX.value = withTiming(-next * vw, {
            duration: 320,
            easing: SLIDE_EASING,
          });
          runOnJS(commitSlide)(next);
        }),
    [commitSlide, dragStartX, indexSV, totalSV, translateX, viewportWidthSV]
  );

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View style={styles.bannerOuter}>
      <LinearGradient
        colors={['#f8f8ff', '#f1f1fc']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.bannerGrad}
      >
        <GestureDetector gesture={panGesture}>
          <View
            style={styles.viewport}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              if (w > 0 && w !== viewportWidth) setViewportWidth(w);
            }}
          >
            <Animated.View
              style={[
                styles.track,
                viewportWidth > 0 ? { width: viewportWidth * Math.max(1, total) } : null,
                trackStyle,
              ]}
            >
              {slides.map((slide) => (
                <Pressable
                  key={slide.id}
                  onPress={() => onPressSlide(slide)}
                  style={[styles.slide, viewportWidth > 0 ? { width: viewportWidth } : styles.slideFallback]}
                >
                  <View style={styles.slideTextWrap}>
                    <Text style={styles.eventTitle} numberOfLines={1}>
                      {slide.title}
                    </Text>
                    <Text style={styles.eventMeta} numberOfLines={1}>
                      {slide.meta}
                    </Text>
                  </View>
                  <View style={styles.chevron}>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                      <Polyline
                        points="9 18 15 12 9 6"
                        stroke="#6c6d7a"
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                  </View>
                </Pressable>
              ))}
            </Animated.View>
          </View>
        </GestureDetector>
      </LinearGradient>
    </View>
  );
});

const styles = StyleSheet.create({
  bannerOuter: {
    marginHorizontal: 18,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    shadowColor: '#120c28',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  bannerGrad: {
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  viewport: {
    width: '100%',
    overflow: 'hidden',
  },
  track: {
    flexDirection: 'row',
  },
  slide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    flexShrink: 0,
  },
  slideFallback: {
    width: '100%',
  },
  slideTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  eventTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
    color: '#1b1b24',
    marginBottom: 3,
  },
  eventMeta: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    fontWeight: '400',
    color: '#6a6b79',
  },
  chevron: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

