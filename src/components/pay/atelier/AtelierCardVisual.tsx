import { Image as BankArtImage } from 'react-native';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
// Card Atelier card face for React Native (ported from card-atelier CardVisual).
import React, { useState } from 'react';
import { Animated, StyleSheet, Text, View, ViewStyle, StyleProp } from 'react-native';
import { CardArtStyle, getPalette } from '@/constants/cardAtelier';
import {
  DARK_CARD_INK,
  LIGHT_CARD_INK,
  isLightCardArt,
  resolveCardContrast,
  textHaloForInk,
} from '@/utils/cardContrast';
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
  /** Force the face text to white and hide the emblem (official bank artwork). */
  whiteText?: boolean;
  /** Official bank design shown inside this preview (auto-selects dark vs white ink). */
  bankArtId?: string;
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
  whiteText,
  bankArtId,
  last4,
  elevation = 'hero',
  sheenKey,
  children,
  style,
  lightShift,
}: AtelierCardVisualProps) {
  const palette = getPalette(art.paletteId);
  const hasBankArt = Boolean(bankArtId || whiteText);
  const bankContrast = bankArtId ? resolveCardContrast({ artId: bankArtId }) : null;
  const ink = bankContrast
    ? bankContrast.topLeftInk
    : whiteText
      ? LIGHT_CARD_INK
      : palette.ink;
  const numberInk = bankContrast ? bankContrast.bottomLeftInk : ink;
  // Metal: letters read as debossed into the plate (light lip below, shade inside).
  const deboss =
    hasBankArt
      ? textHaloForInk(ink)
      : art.finish === 'metallic'
        ? {
            textShadowColor: palette.lightSurface ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 0.5,
            opacity: 0.82,
          }
        : null;
  const numberDeboss = hasBankArt ? textHaloForInk(numberInk) : deboss;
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
                style={[styles.title, { color: ink, fontSize: Math.max(13, width * 0.05) }, deboss]}
              >
                {title}
              </Text>
            ) : (
              <View />
            )}
            {hasBankArt ? <View /> : <AtelierEmblem emblem={art.emblem} color={palette.accent} scale={Math.max(1, width / 340)} />}
          </View>
          <View style={styles.row}>
            {last4 ? (
              <Text style={[styles.number, { color: numberInk, fontSize: Math.max(12, width * 0.042) }, numberDeboss]}>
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

/** Back of an Atelier card: same finish as the front, with stripe, signature panel and last 4. */
export function AtelierCardBack({
  art,
  width,
  last4,
  elevation = 'hero',
  lightShift,
  style,
  bankArtId,
}: {
  art: CardArtStyle;
  width: number;
  last4?: string;
  /** Official bank design: its artwork is the back's base instead of the atelier palette. */
  bankArtId?: string;
  elevation?: AtelierElevation;
  lightShift?: Animated.AnimatedInterpolation<number>;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = getPalette(art.paletteId);
  const isLightBankBack = bankArtId ? isLightCardArt(bankArtId) : false;
  const backInk = bankArtId
    ? isLightBankBack
      ? DARK_CARD_INK
      : LIGHT_CARD_INK
    : palette.ink;
  const height = width / ATELIER_CARD_RATIO;
  const radius = Math.round(width * 0.062);
  const pad = Math.round(width * 0.055);
  return (
    <View style={[{ width, height, borderRadius: radius }, ELEVATION[elevation], style]}>
      <View style={[styles.clip, { borderRadius: radius }]}>
        {bankArtId ? (
          <>
            {CARD_ART_THUMBS[bankArtId] ? (
              <BankArtImage source={CARD_ART_THUMBS[bankArtId]} style={{ width, height, transform: [{ scaleX: -1 }] }} resizeMode="cover" fadeDuration={0} />
            ) : (
              <CardArtLayer artId={bankArtId} width={width} height={height} />
            )}
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: isLightBankBack ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.22)' },
              ]}
            />
          </>
        ) : (
          <>
            <AtelierBaseGradient palette={palette} />
            <AtelierOverlays art={art} lightShift={lightShift} />
          </>
        )}
        {/* Magnetic stripe */}
        <View style={[backStyles.stripe, { top: height * 0.13, height: height * 0.2 }]} />
        {/* Signature panel + CVV box */}
        <View style={[backStyles.sigRow, { top: height * 0.44, left: pad, right: pad, height: height * 0.15 }]}>
          <View style={backStyles.sigPanel} />
          <View style={backStyles.cvvBox}>
            <Text style={[backStyles.cvvText, { fontSize: Math.max(9, width * 0.032) }]}>•••</Text>
          </View>
        </View>
        <View style={[backStyles.footer, { left: pad, right: pad, bottom: pad }]}>
          <Text
            style={[
              styles.number,
              { color: backInk, fontSize: Math.max(11, width * 0.038) },
              bankArtId ? textHaloForInk(backInk) : null,
            ]}
          >
            {last4 ? `••••  ${last4}` : ''}
          </Text>
          {bankArtId ? (
            <View />
          ) : (
            <AtelierEmblem emblem={art.emblem} color={palette.accent} scale={Math.max(0.8, width / 420)} />
          )}
        </View>
      </View>
    </View>
  );
}

const backStyles = StyleSheet.create({
  stripe: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(12, 12, 16, 0.88)',
  },
  sigRow: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  sigPanel: {
    flex: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
  },
  cvvBox: {
    width: '18%',
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cvvText: {
    color: '#111827',
    fontWeight: '700',
    letterSpacing: 1,
  },
  footer: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
});
