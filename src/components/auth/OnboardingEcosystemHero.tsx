import { BANK_IMAGE_MAP, OTT_IMAGE_MAP } from '@/constants/billerLogos';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

const CI_COIN_IMG = require('../../../assets/images/ci-coin.png');
const CASHBACK_IMG = require('../../../assets/images/cashback-note.png');

interface EcosystemCardSpec {
  id: string;
  title: string;
  subtitle: string;
  logo: any;
  gradientColors: [string, string, string];
  gradientStart: { x: number; y: number };
  gradientEnd: { x: number; y: number };
  borderColor: string;
  rotateDeg: string;
  top: number;
  left?: number;
  right?: number;
  width: number;
  height: number;
  opacity: number;
  zIndex: number;
  floatAmp: number;
  iconBg?: string;
  iconSizePct?: number;
  iconCover?: boolean;
}

export function OnboardingEcosystemHero() {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const [boxSize, setBoxSize] = useState({
    width: winWidth,
    height: Math.round(winHeight * 0.56),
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

  const stageW = Math.min(boxSize.width, isTablet ? 520 : 410);
  const stageH = boxSize.height;
  const scale = Math.min(stageW / 360, stageH / 380);

  const floatA = useRef(new Animated.Value(0)).current;
  const floatB = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(floatA, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatA, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(floatB, {
          toValue: 1,
          duration: 3500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatB, {
          toValue: 0,
          duration: 3500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loopA.start();
    loopB.start();
    return () => {
      loopA.stop();
      loopB.stop();
    };
  }, [floatA, floatB]);

  const cards: EcosystemCardSpec[] = [
    // Row 1 (Upper faded cards softly blending into dark upper sky)
    {
      id: 'icici',
      title: 'ICICI Bank',
      subtitle: 'Bill Pay',
      logo: BANK_IMAGE_MAP.icici,
      gradientColors: ['rgba(34, 42, 114, 0.36)', 'rgba(46, 56, 140, 0.42)', 'rgba(18, 24, 68, 0.16)'],
      gradientStart: { x: 0, y: 0 },
      gradientEnd: { x: 1, y: 1 },
      borderColor: 'rgba(165, 180, 252, 0.16)',
      rotateDeg: '-8deg',
      top: stageH * 0.135,
      left: stageW * 0.045,
      width: stageW * 0.48,
      height: stageH * 0.26,
      opacity: 0.48,
      zIndex: 1,
      floatAmp: 2.5,
      iconBg: 'rgba(255, 255, 255, 0.90)',
      iconSizePct: 72,
    },
    {
      id: 'cashback',
      title: 'Cashback',
      subtitle: 'Instant',
      logo: CASHBACK_IMG,
      gradientColors: ['rgba(28, 48, 104, 0.32)', 'rgba(38, 66, 132, 0.38)', 'rgba(16, 28, 66, 0.16)'],
      gradientStart: { x: 0, y: 0 },
      gradientEnd: { x: 1, y: 1 },
      borderColor: 'rgba(147, 197, 253, 0.16)',
      rotateDeg: '1deg',
      top: stageH * 0.145,
      right: stageW * 0.035,
      width: stageW * 0.46,
      height: stageH * 0.25,
      opacity: 0.46,
      zIndex: 1,
      floatAmp: -2.5,
      iconBg: 'rgba(255, 255, 255, 0.16)',
      iconSizePct: 82,
    },
    // Row 2 (Mid bigger overlapped cards matching Slack & Notion angles)
    {
      id: 'axis',
      title: 'Axis Bank',
      subtitle: 'Connect',
      logo: BANK_IMAGE_MAP.axis,
      gradientColors: ['rgba(48, 56, 130, 0.52)', 'rgba(74, 86, 174, 0.68)', 'rgba(116, 128, 224, 0.54)'],
      gradientStart: { x: 0, y: 0 },
      gradientEnd: { x: 0.9, y: 1 },
      borderColor: 'rgba(199, 210, 254, 0.30)',
      rotateDeg: '-10deg',
      top: stageH * 0.315,
      left: stageW * 0.05,
      width: stageW * 0.48,
      height: stageH * 0.27,
      opacity: 0.92,
      zIndex: 3,
      floatAmp: 3.5,
      iconBg: '#FFFFFF',
      iconSizePct: 72,
    },
    {
      id: 'ci-points',
      title: 'CI Points',
      subtitle: 'Rewards',
      logo: CI_COIN_IMG,
      gradientColors: ['rgba(28, 56, 98, 0.46)', 'rgba(54, 132, 184, 0.62)', 'rgba(84, 178, 224, 0.64)'],
      gradientStart: { x: 0.1, y: 0 },
      gradientEnd: { x: 1, y: 1 },
      borderColor: 'rgba(186, 230, 253, 0.32)',
      rotateDeg: '17deg',
      top: stageH * 0.305,
      right: stageW * 0.03,
      width: stageW * 0.48,
      height: stageH * 0.27,
      opacity: 0.94,
      zIndex: 4,
      floatAmp: -3.5,
      iconBg: 'transparent',
      iconSizePct: 100,
    },
    // Row 3 (Hero bigger foreground cards: Spotify in front on right so logo & title are 100% visible)
    {
      id: 'hdfc',
      title: 'HDFC Bank',
      subtitle: '• Connected',
      logo: BANK_IMAGE_MAP.hdfc,
      gradientColors: ['rgba(128, 140, 235, 0.74)', 'rgba(164, 176, 248, 0.88)', 'rgba(222, 230, 255, 0.96)'],
      gradientStart: { x: 0.05, y: 0.1 },
      gradientEnd: { x: 0.95, y: 0.95 },
      borderColor: 'rgba(255, 255, 255, 0.50)',
      rotateDeg: '-14deg',
      top: stageH * 0.565,
      left: stageW * 0.04,
      width: stageW * 0.495,
      height: stageH * 0.29,
      opacity: 1,
      zIndex: 6,
      floatAmp: 3.5,
      iconBg: '#FFFFFF',
      iconSizePct: 70,
    },
    {
      id: 'spotify',
      title: 'Spotify',
      subtitle: 'Coupons',
      logo: OTT_IMAGE_MAP.spotify,
      gradientColors: ['rgba(216, 242, 255, 0.94)', 'rgba(146, 202, 245, 0.82)', 'rgba(98, 162, 226, 0.62)'],
      gradientStart: { x: 0.05, y: 0.9 },
      gradientEnd: { x: 0.95, y: 0.1 },
      borderColor: 'rgba(255, 255, 255, 0.50)',
      rotateDeg: '2deg',
      top: stageH * 0.615,
      right: stageW * 0.03,
      width: stageW * 0.495,
      height: stageH * 0.285,
      opacity: 1,
      zIndex: 7,
      floatAmp: -3.5,
      iconBg: '#000000',
      iconSizePct: 100,
      iconCover: true,
    },
  ];

  const waveHeight = Math.max(40, Math.round(stageH * 0.105));

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {/* Deep midnight navy backdrop fading into royal blue down the center */}
      <LinearGradient
        colors={['#0A0B1D', '#0D1038', '#14205B', '#1B3478']}
        locations={[0, 0.34, 0.72, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Atmospheric center royal blue + blazing center-bottom horizon bloom */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="heroCenterRoyal" cx="50%" cy="32%" rx="58%" ry="46%">
            <Stop offset="0%" stopColor="#263B9E" stopOpacity={0.55} />
            <Stop offset="60%" stopColor="#12184E" stopOpacity={0.22} />
            <Stop offset="100%" stopColor="#0A0B1D" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="heroHorizonCore" cx="50%" cy="94%" rx="62%" ry="38%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
            <Stop offset="28%" stopColor="#E6F6FF" stopOpacity={0.94} />
            <Stop offset="56%" stopColor="#93C5FD" stopOpacity={0.56} />
            <Stop offset="85%" stopColor="#3B82F6" stopOpacity={0.16} />
            <Stop offset="100%" stopColor="#0D1038" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#heroCenterRoyal)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#heroHorizonCore)" />
      </Svg>

      {/* Tilted Frosted Cards Collage */}
      <View style={[styles.collageStage, { width: stageW, height: stageH }]}>
        {cards.map((card, index) => {
          const anim = index % 2 === 0 ? floatA : floatB;
          const translateY = anim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, card.floatAmp],
          });
          const badgeDim = Math.round(28 * scale);
          const logoDim = Math.round((badgeDim * (card.iconSizePct ?? 72)) / 100);

          return (
            <Animated.View
              key={card.id}
              style={[
                styles.cardShell,
                {
                  top: card.top,
                  left: card.left,
                  right: card.right,
                  width: card.width,
                  height: card.height,
                  opacity: card.opacity,
                  zIndex: card.zIndex,
                  borderColor: card.borderColor,
                  borderRadius: Math.round(16 * scale),
                  transform: [{ rotate: card.rotateDeg }, { translateY }],
                },
                Platform.OS === 'web'
                  ? ({
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                    } as any)
                  : null,
              ]}
            >
              <LinearGradient
                colors={card.gradientColors}
                locations={[0, 0.5, 1]}
                start={card.gradientStart}
                end={card.gradientEnd}
                style={StyleSheet.absoluteFill}
              />
              <View
                style={[
                  styles.cardInner,
                  {
                    paddingHorizontal: Math.round(13 * scale),
                    paddingVertical: Math.round(10 * scale),
                  },
                ]}
              >
                <View
                  style={[
                    styles.cardIconWrap,
                    {
                      width: badgeDim,
                      height: badgeDim,
                      borderRadius: Math.round(badgeDim / 2),
                      backgroundColor: card.iconBg || '#FFFFFF',
                    },
                  ]}
                >
                  <Image
                    source={card.logo}
                    style={{
                      width: logoDim,
                      height: logoDim,
                    }}
                    resizeMode={card.iconCover ? 'cover' : 'contain'}
                  />
                </View>

                <View>
                  <Text
                    style={[
                      styles.cardTitle,
                      { fontSize: Math.round(14 * scale) },
                    ]}
                    numberOfLines={1}
                  >
                    {card.title}
                  </Text>
                  <Text
                    style={[
                      styles.cardSubtitle,
                      { fontSize: Math.round(10.5 * scale), marginTop: Math.round(1 * scale) },
                    ]}
                    numberOfLines={1}
                  >
                    {card.subtitle}
                  </Text>
                </View>
              </View>
            </Animated.View>
          );
        })}
      </View>

      {/* Soft top-edge darkness fade so top cards blend effortlessly into upper sky */}
      <LinearGradient
        colors={['#090A1A', 'rgba(9, 10, 26, 0.72)', 'rgba(9, 10, 26, 0)']}
        locations={[0, 0.42, 1]}
        style={styles.topMistFade}
        pointerEvents="none"
      />

      {/* Left/right subtle edge fade */}
      <LinearGradient
        colors={['rgba(10, 11, 28, 0.72)', 'rgba(10, 11, 28, 0)', 'rgba(10, 11, 28, 0.72)']}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Exact Partition Wave Cutout matching reference (flat shoulders + smooth center bowl) */}
      <View style={[styles.waveCutoutWrap, { height: waveHeight }]} pointerEvents="none">
        <Svg
          width="100%"
          height={waveHeight}
          viewBox="0 0 400 60"
          preserveAspectRatio="none"
        >
          <Path
            d="M0,26 Q6,14 26,14 L92,14 C122,14 148,38 200,38 C252,38 278,14 308,14 L374,14 Q394,14 400,26 L400,60 L0,60 Z"
            fill="#0D0C12"
          />
          <Path
            d="M0,26 Q6,14 26,14 L92,14 C122,14 148,38 200,38 C252,38 278,14 308,14 L374,14 Q394,14 400,26"
            fill="none"
            stroke="rgba(186, 208, 255, 0.16)"
            strokeWidth={1}
          />
        </Svg>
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
  },
  collageStage: {
    position: 'relative',
  },
  cardShell: {
    position: 'absolute',
    overflow: 'hidden',
    borderWidth: 1,
    shadowColor: '#04081A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.34,
    shadowRadius: 16,
    elevation: 6,
  },
  cardInner: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    color: 'rgba(255, 255, 255, 0.84)',
    fontWeight: '500',
  },
  topMistFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '34%',
    zIndex: 8,
  },
  waveCutoutWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    zIndex: 15,
  },
});
