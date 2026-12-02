import React, { useState } from 'react';
import { Image, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const IMG_CONTROLLER = require('../../../assets/onboarding/mall-controller.jpg');
const IMG_WATCH = require('../../../assets/onboarding/mall-watch.jpg');
const IMG_SUNGLASSES = require('../../../assets/onboarding/mall-sunglasses.jpg');
const IMG_TECH = require('../../../assets/onboarding/mall-tech.jpg');

/**
 * GoMart Welcome Screen Top Collage
 * Full-bleed +38deg clockwise rotated rounded tiles aligned at exact 4-way
 * white diamond crosses (14px gutters, 28px corner radius).
 */
export function OnboardingMallHero() {
  const [size, setSize] = useState({ width: 390, height: 560 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== size.width || height !== size.height)) {
      setSize({ width, height });
    }
  };

  const scale = Math.min(size.width / 390, size.height / 560);
  const r = Math.round(28 * scale);

  // Aligned 2x3 grid with 14px gutters so all 4-way crosses meet cleanly
  const stageW = Math.round(680 * scale);
  const stageH = Math.round(470 * scale);

  return (
    <View style={styles.root} onLayout={handleLayout}>
      <View
        style={[
          styles.gridWrap,
          {
            width: stageW,
            height: stageH,
            transform: [
              { translateX: Math.round(6 * scale) },
              { translateY: -Math.round(6 * scale) },
              { rotate: '38deg' },
            ],
          },
        ]}
        pointerEvents="none"
      >
        {/* 1. Top-Left: Dark Matte Tech (-80..225, -80..225) */}
        <View
          style={[
            styles.tile,
            {
              left: -Math.round(80 * scale),
              top: -Math.round(80 * scale),
              width: Math.round(305 * scale),
              height: Math.round(305 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_TECH}
            style={[styles.tileImage, { transform: [{ rotate: '-38deg' }, { scale: 1.45 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 2. Middle-Left: Black Wireless Hardware (-80..225, 239..454) */}
        <View
          style={[
            styles.tile,
            {
              left: -Math.round(80 * scale),
              top: Math.round(239 * scale),
              width: Math.round(305 * scale),
              height: Math.round(215 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_TECH}
            style={[styles.tileImage, { transform: [{ rotate: '-85deg' }, { scale: 1.55 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 3. Upper-Right: Dark Smartwatch (239..454, 20..225) */}
        <View
          style={[
            styles.tile,
            {
              left: Math.round(239 * scale),
              top: Math.round(20 * scale),
              width: Math.round(215 * scale),
              height: Math.round(205 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_WATCH}
            style={[styles.tileImage, { transform: [{ rotate: '-28deg' }, { scale: 1.42 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 3b. Top-Right Corner Filler above Smartwatch (239..454, -180..6) */}
        <View
          style={[
            styles.tile,
            {
              left: Math.round(239 * scale),
              top: -Math.round(180 * scale),
              width: Math.round(215 * scale),
              height: Math.round(186 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_TECH}
            style={[styles.tileImage, { transform: [{ rotate: '-18deg' }, { scale: 1.5 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 4. Center Hero: Audio Controller with Orange LED Accents (239..454, 239..464) */}
        <View
          style={[
            styles.tile,
            {
              left: Math.round(239 * scale),
              top: Math.round(239 * scale),
              width: Math.round(215 * scale),
              height: Math.round(225 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_CONTROLLER}
            style={[styles.tileImage, { transform: [{ rotate: '-58deg' }, { scale: 1.44 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 5. Middle-Right: Muted Gray Tech Block (468..748, 20..225) */}
        <View
          style={[
            styles.tile,
            {
              left: Math.round(468 * scale),
              top: Math.round(20 * scale),
              width: Math.round(280 * scale),
              height: Math.round(205 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_CONTROLLER}
            style={[styles.tileImage, { transform: [{ rotate: '12deg' }, { scale: 1.7 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 5b. Far Top-Right Corner Filler (468..748, -180..6) */}
        <View
          style={[
            styles.tile,
            {
              left: Math.round(468 * scale),
              top: -Math.round(180 * scale),
              width: Math.round(280 * scale),
              height: Math.round(186 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_TECH}
            style={[styles.tileImage, { transform: [{ rotate: '25deg' }, { scale: 1.5 }] }]}
            resizeMode="cover"
          />
        </View>

        {/* 6. Lower-Right: Sunglasses (468..748, 239..454) */}
        <View
          style={[
            styles.tile,
            {
              left: Math.round(468 * scale),
              top: Math.round(239 * scale),
              width: Math.round(280 * scale),
              height: Math.round(215 * scale),
              borderRadius: r,
            },
          ]}
        >
          <Image
            source={IMG_SUNGLASSES}
            style={[styles.tileImage, { transform: [{ rotate: '-42deg' }, { scale: 1.42 }] }]}
            resizeMode="cover"
          />
        </View>
      </View>

      {/* Smooth vertical gradient fading into dark #131313 */}
      <LinearGradient
        colors={['rgba(19, 19, 19, 0)', 'rgba(19, 19, 19, 0.78)', '#131313']}
        locations={[0, 0.52, 1]}
        style={styles.bottomFade}
        pointerEvents="none"
      />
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
    backgroundColor: '#131313',
  },
  gridWrap: {
    position: 'relative',
  },
  tile: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#1E2024',
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '38%',
    zIndex: 4,
  },
});
