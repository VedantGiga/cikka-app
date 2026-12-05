import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

export const RewardStoreSkeleton: React.FC = () => {
  const pulseAnim = useState(() => new Animated.Value(0.35))[0];

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.85,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => animation.stop();
  }, [pulseAnim]);

  const renderCardSkeleton = (key: string | number) => (
    <View key={key} style={styles.cardCol}>
      <Animated.View style={[styles.tileImagePlaceholder, { opacity: pulseAnim }]}>
        <View style={styles.tileInnerGlow} />
      </Animated.View>
      <Animated.View style={[styles.titleLine, { opacity: pulseAnim }]} />
      <Animated.View style={[styles.subtitleLine, { opacity: pulseAnim }]} />
    </View>
  );

  const renderGridRow = (rowKey: string | number) => (
    <View key={rowKey} style={styles.gridRow}>
      {renderCardSkeleton(1)}
      {renderCardSkeleton(2)}
      {renderCardSkeleton(3)}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* 1. Header Section Skeleton */}
      <View style={styles.headerWrap}>
        <Animated.View style={[styles.headerTitleLine, { opacity: pulseAnim }]} />
        <Animated.View style={[styles.headerSubtitleLine, { opacity: pulseAnim }]} />
      </View>

      {/* 2. Grid Row 1 & 2 (6 Brand Cards) */}
      {renderGridRow('row_1')}
      {renderGridRow('row_2')}

      {/* 3. Featured Spotlight Banner Card Skeleton */}
      <View style={styles.spotlightCard}>
        <View style={styles.spotlightTopRow}>
          <Animated.View style={[styles.spotlightBadge, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.spotlightSeeAll, { opacity: pulseAnim }]} />
        </View>
        <Animated.View style={[styles.spotlightTitle, { opacity: pulseAnim }]} />
        <Animated.View style={[styles.spotlightSub, { opacity: pulseAnim }]} />

        {/* 3 Mini Spotlight Brand Tiles */}
        <View style={styles.spotlightMiniRow}>
          <Animated.View style={[styles.spotlightMiniTile, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.spotlightMiniTile, { opacity: pulseAnim }]} />
          <Animated.View style={[styles.spotlightMiniTile, { opacity: pulseAnim }]} />
        </View>
      </View>

      {/* 4. Second Header Section Skeleton */}
      <View style={styles.headerWrap}>
        <Animated.View style={[styles.headerTitleLine, { width: 120, opacity: pulseAnim }]} />
        <Animated.View style={[styles.headerSubtitleLine, { width: 170, opacity: pulseAnim }]} />
      </View>

      {/* 5. Grid Row 3 & 4 (6 Brand Cards) */}
      {renderGridRow('row_3')}
      {renderGridRow('row_4')}
    </View>
  );
};

export default RewardStoreSkeleton;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingTop: 6,
    paddingBottom: 40,
  },
  headerWrap: {
    marginBottom: 16,
    marginTop: 6,
  },
  headerTitleLine: {
    width: 135,
    height: 18,
    borderRadius: 7,
    backgroundColor: '#231d3d',
    marginBottom: 7,
  },
  headerSubtitleLine: {
    width: 195,
    height: 11,
    borderRadius: 5,
    backgroundColor: '#1a152e',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  cardCol: {
    flex: 1,
    alignItems: 'flex-start',
  },
  tileImagePlaceholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    backgroundColor: '#151224',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.14)',
    overflow: 'hidden',
    marginBottom: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileInnerGlow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
  },
  titleLine: {
    width: '78%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#221c3b',
    marginBottom: 5,
  },
  subtitleLine: {
    width: '52%',
    height: 10,
    borderRadius: 5,
    backgroundColor: '#19152b',
  },
  spotlightCard: {
    width: '100%',
    borderRadius: 24,
    backgroundColor: '#16112a',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.22)',
    padding: 16,
    marginVertical: 14,
  },
  spotlightTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  spotlightBadge: {
    width: 68,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
  },
  spotlightSeeAll: {
    width: 48,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#241b3f',
  },
  spotlightTitle: {
    width: 140,
    height: 16,
    borderRadius: 6,
    backgroundColor: '#2a1f4d',
    marginBottom: 6,
  },
  spotlightSub: {
    width: 185,
    height: 11,
    borderRadius: 5,
    backgroundColor: '#1e1638',
  },
  spotlightMiniRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  spotlightMiniTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 14,
    backgroundColor: '#21173d',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.12)',
  },
});
