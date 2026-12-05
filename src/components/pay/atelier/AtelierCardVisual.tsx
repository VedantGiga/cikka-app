// Card Atelier card face for React Native (ported from card-atelier CardVisual).
import React, { useState } from 'react';
import { Animated, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { CardArtStyle, getPalette } from '@/constants/cardAtelier';
import {
  AtelierBaseGradient,
  AtelierEmblem,
  AtelierOverlays,
  AtelierSheen,
} from './AtelierCardSurface';

export type AtelierElevation = 'stack' | 'hero' | 'float';

interface AtelierCardVisualProps {
  art: CardArtStyle;
  width: number;
  title?: string;
  last4?: string;
  elevation?: AtelierElevation;
  sheenKey?: number;
  /** Extra layer rendered above the finish (e.g. pointer glare). */
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** -1..1 light position — the Metal finish reflection follows it. */
  lightShift?: Animated.AnimatedInterpolation<number>;
}

export const ATELIER_CARD_RATIO = 1.586;

const ELEVATION: Record<AtelierElevation, ViewStyle> = {
  stack: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 6,
  },
  hero: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 22 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 12,
  },
  float: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 34 },
    shadowOpacity: 0.26,
    shadowRadius: 44,
    elevation: 18,
  },
};

export function AtelierCardVisual({
  art,
  width,
  title,
  last4,
  elevation = 'hero',
  sheenKey,
  children,
  style,
  lightShift,
}: AtelierCardVisualProps) {
  const palette = getPalette(art.paletteId);
  // Metal: letters read as debossed into the plate (light lip below, shade inside).
  const deboss =
    art.finish === 'metallic'
      ? {
          textShadowColor: palette.lightSurface ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 0.5,
          opacity: 0.82,
        }
      : null;
  const height = width / ATELIER_CARD_RATIO;
  const radius = Math.round(width * 0.062);
  const [measuredW, setMeasuredW] = useState(0);

  return (
    <View style={[{ width, height, borderRadius: radius }, ELEVATION[elevation], style]}>
      <View
        onLayout={(e) => setMeasuredW(e.nativeEvent.layout.width)}
        style={[
          styles.clip,
          { borderRadius: radius },
        ]}
      >
        <AtelierBaseGradient palette={palette} />
        <AtelierOverlays art={art} lightShift={lightShift} />
        {children}
        {sheenKey !== undefined ? <AtelierSheen sheenKey={sheenKey} width={measuredW} /> : null}

        {/* Card face */}
        <View style={[styles.face, { padding: Math.round(width * 0.055) }]}>
          <View style={styles.row}>
            {title ? (
              <Text
                numberOfLines={1}
                style={[styles.title, { color: palette.ink, fontSize: Math.max(13, width * 0.05) }, deboss]}
              >
                {title}
              </Text>
            ) : (
              <View />
            )}
            <AtelierEmblem emblem={art.emblem} color={palette.accent} scale={Math.max(1, width / 340)} />
          </View>
          <View style={styles.row}>
            {last4 ? (
              <Text style={[styles.number, { color: palette.ink, fontSize: Math.max(12, width * 0.042) }, deboss]}>
                ••••  {last4}
              </Text>
            ) : (
              <View />
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  face: {
    flex: 1,
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.4,
    maxWidth: '72%',
  },
  number: {
    fontWeight: '600',
    letterSpacing: 2,
    opacity: 0.88,
  },
});
