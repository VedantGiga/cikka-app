import { CachedImage as Image } from '../ui/CachedImage';
import React, { useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Polygon, Stop, Text as SvgText } from 'react-native-svg';

const HERO_HEIGHT = 220;
const BELT_ANGLE = 22; // degrees – belt runs top-left → bottom-right
const RAD = (BELT_ANGLE * Math.PI) / 180;
const TRAVEL = 280;
const DX = Math.cos(RAD) * TRAVEL;
const DY = Math.sin(RAD) * TRAVEL;
const BOX = 152;
// Belt centre line in the hero; the box base (y≈100 of the 120 viewBox) rides exactly on it.
const BELT_CENTER_Y = HERO_HEIGHT / 2 + 27;
const BOX_BASE_OFFSET = ((100 - 60) / 120) * BOX;

// Cube geometry (viewBox 0 0 120 120): big front-left face, narrow right face, taped top.
const TOP = '18,44 58,28 102,40 62,58';
const FRONT = '18,44 62,58 62,108 18,92';
const SIDE = '62,58 102,40 102,88 62,108';

function BoxFaces() {
  return (
    <>
      <Defs>
        <SvgGradient id="front" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FBFDFF" />
          <Stop offset="1" stopColor="#E6EFF8" />
        </SvgGradient>
        <SvgGradient id="side" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#EAF2FB" />
          <Stop offset="1" stopColor="#D6E5F3" />
        </SvgGradient>
      </Defs>
      <Polygon points={FRONT} fill="url(#front)" />
      <Polygon points={SIDE} fill="url(#side)" />
      {/* soft white edges */}
      <Path d="M62 58 L62 108" stroke="#FFFFFF" strokeWidth={1.2} />
      {/* subtle bottom contact shadow */}
      <Polygon points="18,92.5 62,108.5 102,88.5 102,91.5 62,111.5 18,95.5" fill="#9BB5D0" opacity={0.45} />
      <Path d="M18 44 L18 92 L62 108 L102 88 L102 40" stroke="#FFFFFF" strokeWidth={0.8} fill="none" opacity={0.9} />
      <Path d="M18 92 L62 108 L102 88" stroke="#A7BFD8" strokeWidth={1.1} fill="none" opacity={0.95} />
      {/* tape running down the front */}
      <Polygon points="35,49.5 45,52.6 45,67 35,63.8" fill="#D3E2F1" opacity={0.85} />
      {/* centered cikka wordmark on the side face */}
      <SvgText x="82" y="79" textAnchor="middle" fontSize="11" fontWeight="700" fontStyle="italic" fill="#9BB5D0" transform="rotate(-24 82 79)">
        cikka
      </SvgText>
    </>
  );
}

/** Box with the lid open (interior visible). */
function OpenBox() {
  return (
    <Svg width={BOX} height={BOX} viewBox="0 0 120 120">
      <Polygon points={TOP} fill="#C3D6EA" />
      <Polygon points="18,44 58,28 58,38 24,50" fill="#B0C7DF" />
      <Polygon points="58,28 102,40 96,46 58,38" fill="#A6BFD9" />
      <BoxFaces />
    </Svg>
  );
}

/** Closed top with the tape strip; drops onto the box. */
function Lid() {
  return (
    <Svg width={BOX} height={BOX} viewBox="0 0 120 120">
      <Polygon points={TOP} fill="#F6FAFE" />
      <Path d="M18 44 L58 28 L102 40" stroke="#FFFFFF" strokeWidth={1.2} fill="none" />
      <Path d="M18 44 L62 58 L102 40" stroke="#DCE7F3" strokeWidth={0.8} fill="none" />
      <Polygon points="35,49.5 45,52.6 85,35.6 75,32.5" fill="#D3E2F1" />
    </Svg>
  );
}

/** Wide conveyor band with curved wave lines and glossy rails. */
const BELT_W = 760;
const BELT_H = 110;
function BeltPattern() {
  const lines = [];
  for (let x = -60; x < BELT_W + 60; x += 46) {
    lines.push(
      <Path
        key={x}
        d={`M${x} 6 C${x + 26} 45 ${x - 18} 100 ${x + 10} ${BELT_H - 6}`}
        stroke="#FFFFFF"
        strokeWidth={1.6}
        fill="none"
        opacity={0.95}
      />
    );
  }
  return (
    <Svg width={BELT_W + 120} height={BELT_H} style={{ marginLeft: -60 }}>
      {lines}
    </Svg>
  );
}

export interface OrderShipHeroProps {
  productImage?: string;
  pillLabel: string;
  onPillPress?: () => void;
}

export default function OrderShipHero({ productImage, pillLabel, onPillPress }: OrderShipHeroProps) {
  // Static scene (no animation): closed box resting on the belt.
  const boxX = useRef(new Animated.Value(0)).current;
  const boxY = useRef(new Animated.Value(0)).current;
  const boxOpacity = useRef(new Animated.Value(1)).current;
  const boxSquash = useRef(new Animated.Value(1)).current;
  const prodY = useRef(new Animated.Value(0)).current;
  const prodScale = useRef(new Animated.Value(1)).current;
  const prodOpacity = useRef(new Animated.Value(0)).current;
  const lidY = useRef(new Animated.Value(0)).current;
  const lidOpacity = useRef(new Animated.Value(1)).current;
  const belt = useRef(new Animated.Value(0)).current;



  const beltShift = belt.interpolate({ inputRange: [0, 1], outputRange: [0, 46] });

  return (
    <View style={styles.hero}>
      <LinearGradient colors={['#F7FAFD', '#EEF4FA']} style={StyleSheet.absoluteFillObject} />

      {/* Conveyor belt */}
      <View style={styles.beltWrap} pointerEvents="none">
        <LinearGradient
          colors={['#DCE9F6', '#EEF5FC', '#F7FBFF', '#EEF5FC', '#DCE9F6']}
          locations={[0, 0.2, 0.5, 0.8, 1]}
          style={styles.belt}
        >
          <Animated.View style={{ transform: [{ translateX: beltShift }] }}>
            <BeltPattern />
          </Animated.View>
        </LinearGradient>
        <LinearGradient colors={['#FFFFFF', '#D2E2F2']} style={[styles.beltRail, { top: -6, height: 8 }]} />
        <LinearGradient colors={['#DCE9F6', '#B9D0E8']} style={[styles.beltRail, { bottom: -11, height: 13 }]} />
      </View>

      {/* Box + lid + product */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.boxWrap,
          {
            opacity: boxOpacity,
            transform: [{ translateX: boxX }, { translateY: boxY }, { rotate: '6deg' }, { scaleY: boxSquash }],
          },
        ]}
      >
        <OpenBox />
        <Animated.View
          style={[StyleSheet.absoluteFillObject, { opacity: lidOpacity, transform: [{ translateY: lidY }] }]}
        >
          <Lid />
        </Animated.View>
      </Animated.View>

      {/* Product falls into box (rendered above the box) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.product,
          { opacity: prodOpacity, transform: [{ translateY: prodY }, { scale: prodScale }] },
        ]}
      >
        {productImage ? (
          <Image source={{ uri: productImage }} style={styles.productImg} resizeMode="cover" />
        ) : (
          <View style={[styles.productImg, { backgroundColor: '#E2E8F0' }]} />
        )}
      </Animated.View>

    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    height: HERO_HEIGHT,
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  beltWrap: {
    position: 'absolute',
    width: BELT_W,
    height: BELT_H,
    top: BELT_CENTER_Y - BELT_H / 2,
    transform: [{ rotate: `${BELT_ANGLE}deg` }],
  },
  belt: { flex: 1, overflow: 'hidden' },
  beltRail: {
    position: 'absolute', left: 0, right: 0, height: 10, borderRadius: 5,
    shadowColor: '#7FA3C9', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4,
  },
  boxWrap: {
    position: 'absolute',
    width: BOX,
    height: BOX,
    top: BELT_CENTER_Y - BOX / 2 - BOX_BASE_OFFSET + 8,
  },
  boxShadow: {
    position: 'absolute',
    bottom: 8,
    left: 20,
    width: BOX - 40,
    height: 22,
    borderRadius: 40,
    backgroundColor: 'rgba(100,130,170,0.18)',
  },
  product: {
    position: 'absolute',
    top: BELT_CENTER_Y - BOX / 2 - BOX_BASE_OFFSET + 2,
    width: 58,
    height: 58,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  productImg: { width: '100%', height: '100%' },
  pill: {
    position: 'absolute',
    top: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingLeft: 8,
    paddingRight: 14,
    paddingVertical: 7,
    borderRadius: 999,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  pillCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillCheckMark: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  pillText: { fontSize: 13, fontWeight: '600', color: '#475569' },
});
