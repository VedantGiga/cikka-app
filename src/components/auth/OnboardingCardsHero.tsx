import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export function OnboardingCardsHero() {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const [boxSize, setBoxSize] = useState({
    width: winWidth,
    height: Math.round(winHeight * 0.52),
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setBoxSize((prev) =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height }
      );
    }
  };

  const stageW = Math.min(boxSize.width, isTablet ? 500 : 390);
  const stageH = boxSize.height;
  const scale = Math.min(stageW / 360, stageH / 400);

  const floatBack = useRef(new Animated.Value(0)).current;
  const floatFront = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopBack = Animated.loop(
      Animated.sequence([
        Animated.timing(floatBack, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatBack, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const loopFront = Animated.loop(
      Animated.sequence([
        Animated.timing(floatFront, {
          toValue: 1,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatFront, {
          toValue: 0,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loopBack.start();
    loopFront.start();
    return () => {
      loopBack.stop();
      loopFront.stop();
    };
  }, [floatBack, floatFront]);

  const cardW = Math.round(stageW * 0.59);
  const cardH = Math.min(Math.round(stageH * 0.8), Math.round(cardW * 1.48));
  const cardRadius = Math.round(14 * scale);

  const silverTranslateY = floatBack.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3],
  });
  const blueTranslateY = floatFront.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {/* Upper sky-blue-to-violet glow fading upward into #131313 on the left and below the cards */}
      <LinearGradient
        colors={['#2B84C9', '#1D4D7A', '#151821', '#131313']}
        locations={[0, 0.24, 0.48, 0.68]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.2, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="page2SkyBloom" cx="60%" cy="6%" rx="68%" ry="30%">
            <Stop offset="0%" stopColor="#56C1F7" stopOpacity={0.98} />
            <Stop offset="42%" stopColor="#4FB9EB" stopOpacity={0.68} />
            <Stop offset="76%" stopColor="#2672B0" stopOpacity={0.22} />
            <Stop offset="100%" stopColor="#131313" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="page2PurpleAura" cx="96%" cy="44%" rx="48%" ry="40%">
            <Stop offset="0%" stopColor="#8B12F5" stopOpacity={1} />
            <Stop offset="32%" stopColor="#770EE0" stopOpacity={0.92} />
            <Stop offset="64%" stopColor="#5C12B8" stopOpacity={0.55} />
            <Stop offset="100%" stopColor="#131313" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#page2SkyBloom)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#page2PurpleAura)" />
      </Svg>

      {/* Bottom fade into exact #131313 lower section */}
      <LinearGradient
        colors={['rgba(19, 19, 19, 0)', 'rgba(19, 19, 19, 0.88)', '#131313']}
        locations={[0, 0.45, 1]}
        style={styles.bottomFade}
        pointerEvents="none"
      />

      {/* Overlapping Vertical Cards Stage */}
      <View style={[styles.stage, { width: stageW, height: stageH }]}>
        {/* Back Card: Brushed Silver Metallic VISA Card */}
        <Animated.View
          style={[
            styles.silverCardShadow,
            {
              width: cardW,
              height: cardH,
              borderRadius: cardRadius,
              left: Math.round(stageW * 0.075),
              top: Math.round(stageH * 0.09),
              zIndex: 2,
              transform: [{ translateY: silverTranslateY }],
            },
            Platform.OS === 'web'
              ? ({
                  boxShadow: '-6px 16px 32px rgba(0, 0, 0, 0.56), 0 6px 14px rgba(0, 0, 0, 0.4)',
                } as any)
              : null,
          ]}
        >
          <View style={[styles.cardClip, { borderRadius: cardRadius }]}>
            <LinearGradient
              colors={['#F2F4F6', '#D2D5D9', '#9FA3A8', '#4A4D52']}
              locations={[0, 0.28, 0.68, 1]}
              start={{ x: 0.92, y: 0.04 }}
              end={{ x: 0.08, y: 0.96 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Brushed Left-Edge & Bottom-Edge 3D Metallic Shading */}
            <LinearGradient
              colors={['rgba(0, 0, 0, 0.24)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.36)']}
              locations={[0, 0.32, 1]}
              start={{ x: 0, y: 0.2 }}
              end={{ x: 0.55, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={[styles.silverBorder, { borderRadius: cardRadius }]} pointerEvents="none" />
            {/* Vertical Italic VISA Mark at Top-Right */}
            <View
              style={[
                styles.visaWrap,
                {
                  top: Math.round(22 * scale),
                  right: Math.round(9 * scale),
                },
              ]}
            >
              <Text style={[styles.visaText, { fontSize: Math.round(13 * scale) }]}>VISA</Text>
            </View>
          </View>
        </Animated.View>

        {/* Front Card: Blue-Violet Translucent Geometric Card */}
        <Animated.View
          style={[
            styles.blueCardShadow,
            {
              width: cardW,
              height: cardH,
              borderRadius: cardRadius,
              left: Math.round(stageW * 0.345),
              top: Math.round(stageH * 0.235),
              zIndex: 4,
              transform: [{ translateY: blueTranslateY }],
            },
            Platform.OS === 'web'
              ? ({
                  boxShadow:
                    '10px 20px 34px rgba(0, 0, 0, 0.54), 0 10px 20px rgba(0, 0, 0, 0.42)',
                } as any)
              : null,
          ]}
        >
          <View
            style={[
              styles.cardClip,
              { borderRadius: cardRadius },
              Platform.OS === 'web'
                ? ({
                    backdropFilter: 'blur(14px)',
                    WebkitBackdropFilter: 'blur(14px)',
                  } as any)
                : null,
            ]}
          >
            {/* Rich Cobalt-to-Cyan Base */}
            <LinearGradient
              colors={['#1E78DC', '#1368CA', '#2B9DF2', '#3CB7FA']}
              locations={[0, 0.32, 0.72, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.75, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Tight Top-Left Frosted White Specular Highlight */}
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.94)', 'rgba(210, 232, 252, 0.56)', 'rgba(40, 130, 225, 0)']}
              locations={[0, 0.22, 0.52]}
              start={{ x: 0.02, y: 0.02 }}
              end={{ x: 0.58, y: 0.52 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Concentrated Violet Corner Glow inside Card Bottom-Left */}
            <LinearGradient
              colors={['rgba(110, 88, 235, 0.96)', 'rgba(84, 82, 224, 0.52)', 'rgba(44, 169, 242, 0)']}
              locations={[0, 0.28, 0.6]}
              start={{ x: 0, y: 1 }}
              end={{ x: 0.68, y: 0.45 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Crisp Geometric Facets matching exact reference blue card */}
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 160 240"
              preserveAspectRatio="none"
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              {/* Main bright diagonal ribbon across the card */}
              <Path
                d="M0,56 L160,86 L160,224 L94,174 L0,214 L0,180 L76,144 L0,98 Z"
                fill="rgba(165, 226, 255, 0.36)"
              />
              {/* Left deep-blue wedge */}
              <Path
                d="M0,98 L76,144 L0,180 Z"
                fill="rgba(16, 102, 200, 0.52)"
              />
              {/* Right cyan-blue cutout wedge */}
              <Path
                d="M160,132 L106,132 L160,186 Z"
                fill="rgba(20, 148, 242, 0.54)"
              />
              {/* Bottom-left violet-indigo triangle */}
              <Path
                d="M0,214 L78,176 L32,240 L0,240 Z"
                fill="rgba(104, 82, 228, 0.48)"
              />
              {/* Bottom center rich royal-blue triangle */}
              <Path
                d="M28,240 L102,174 L160,240 Z"
                fill="rgba(18, 118, 224, 0.46)"
              />
            </Svg>

            {/* 3D Bottom & Right Depth Shading */}
            <LinearGradient
              colors={['rgba(0, 0, 0, 0)', 'rgba(6, 16, 44, 0.28)']}
              locations={[0.76, 1]}
              start={{ x: 0.35, y: 0.25 }}
              end={{ x: 0.85, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            {/* Subtle 3D Glass Specular Bevel */}
            <View style={[styles.blueBorder, { borderRadius: cardRadius }]} pointerEvents="none" />

            {/* Top-Right Twin Overlapping Glass Circles */}
            <View
              style={[
                styles.twinCirclesWrap,
                {
                  top: Math.round(14 * scale),
                  right: Math.round(13 * scale),
                },
              ]}
            >
              <Svg width={Math.round(18 * scale)} height={Math.round(28 * scale)} viewBox="0 0 18 28">
                <Circle cx="9" cy="10" r="6.5" fill="rgba(255, 255, 255, 0.56)" />
                <Circle cx="9" cy="18" r="6.5" fill="rgba(255, 255, 255, 0.42)" />
              </Svg>
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#131313',
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '38%',
    zIndex: 1,
  },
  stage: {
    position: 'relative',
    zIndex: 2,
  },
  silverCardShadow: {
    position: 'absolute',
    shadowColor: '#000000',
    shadowOffset: { width: -6, height: 16 },
    shadowOpacity: 0.58,
    shadowRadius: 24,
    elevation: 10,
  },
  blueCardShadow: {
    position: 'absolute',
    shadowColor: '#000000',
    shadowOffset: { width: 8, height: 18 },
    shadowOpacity: 0.56,
    shadowRadius: 24,
    elevation: 16,
  },
  cardClip: {
    flex: 1,
    overflow: 'hidden',
  },
  silverBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.58)',
    borderLeftColor: 'rgba(255, 255, 255, 0.36)',
    borderRightColor: 'rgba(255, 255, 255, 0.22)',
    borderBottomColor: 'rgba(0, 0, 0, 0.36)',
  },
  blueBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.62)',
    borderLeftColor: 'rgba(255, 255, 255, 0.44)',
    borderRightColor: 'rgba(255, 255, 255, 0.18)',
    borderBottomColor: 'rgba(8, 18, 48, 0.42)',
  },
  visaWrap: {
    position: 'absolute',
    transform: [{ rotate: '90deg' }],
  },
  visaText: {
    color: '#1A1C20',
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.3,
  },
  twinCirclesWrap: {
    position: 'absolute',
  },
});
