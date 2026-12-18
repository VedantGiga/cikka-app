// Card Atelier surface layers (finish, texture, mark) for React Native.
// Ported from card-atelier CardVisual + styles.css card-finish-* / card-pattern-*.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Circle,
  Path,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  angleToPoints,
  CardArtStyle,
  CardEmblem,
  CardPalette,
  getPalette,
} from '@/constants/cardAtelier';

/* ───────────────────────── Marks ───────────────────────── */

export function AtelierEmblem({
  emblem,
  color,
  scale = 1,
}: {
  emblem: CardEmblem;
  color: string;
  scale?: number;
}) {
  if (emblem === 'bolt') {
    return (
      <Svg width={20 * scale} height={24 * scale} viewBox="0 0 20 24" fill="none">
        <Path d="M11.6 1.2L2.5 13.4H9.4L8.1 22.8L17.5 10.4H10.5L11.6 1.2Z" fill={color} />
      </Svg>
    );
  }
  if (emblem === 'bloom') {
    return (
      <Svg width={24 * scale} height={24 * scale} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 12C12 8.2 14.2 4.8 18.2 4C17.4 8 15.2 11.2 12 12ZM12 12C12 8.2 9.8 4.8 5.8 4C6.6 8 8.8 11.2 12 12ZM12 12C12 15.8 14.2 19.2 18.2 20C17.4 16 15.2 12.8 12 12ZM12 12C12 15.8 9.8 19.2 5.8 20C6.6 16 8.8 12.8 12 12Z"
          fill={color}
          fillOpacity={0.88}
        />
      </Svg>
    );
  }
  if (emblem === 'chip') {
    return (
      <Svg width={34 * scale} height={25 * scale} viewBox="0 0 34 25" fill="none">
        <Rect x="1" y="1" width="32" height="23" rx="5" stroke={color} strokeOpacity={0.65} strokeWidth={1.25} />
        <Path
          d="M1 9H11.5M22.5 9H33M1 16H11.5M22.5 16H33M12 1V24M22 1V24"
          stroke={color}
          strokeOpacity={0.45}
          strokeWidth={1.1}
        />
      </Svg>
    );
  }
  return null;
}

/* ───────────────────────── Base gradient ───────────────────────── */

export function AtelierBaseGradient({ palette }: { palette: CardPalette }) {
  const { start, end } = angleToPoints(palette.angle);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={palette.colors as unknown as [string, string, ...string[]]}
      locations={palette.locations as unknown as [number, number, ...number[]]}
      start={start}
      end={end}
      style={StyleSheet.absoluteFill}
    />
  );
}

/* ───────────────────────── Finish + texture overlays ───────────────────────── */

let overlayIdCounter = 0;

/** Deterministic grain dots for the matte powder-coat micro texture (8×8 tile). */
const GRAIN_DOTS: readonly [number, number, number, boolean][] = [
  [0.7, 1.1, 0.45, true], [3.4, 0.6, 0.4, false], [5.9, 2.2, 0.5, true], [1.8, 3.5, 0.4, false],
  [4.6, 4.1, 0.45, true], [7.2, 4.9, 0.4, false], [0.9, 6.3, 0.5, false], [3.1, 7.2, 0.4, true],
  [6.1, 6.8, 0.45, false], [2.5, 2.4, 0.35, true], [5.2, 0.2, 0.35, false], [7.6, 7.6, 0.35, true],
];

/**
 * Deterministic horizontal micro-brush strokes for machined metal grain (120×24 tile).
 * Varying x-offsets, lengths, and opacities eliminate flat repeating stripes.
 */
const METAL_STREAKS: readonly { x: number; y: number; len: number; light: boolean; o: number; sw: number }[] = Array.from(
  { length: 42 },
  (_, i) => {
    const seed = (i * 73 + 19) % 97;
    const seed2 = (i * 41 + 7) % 89;
    const seed3 = (i * 29 + 13) % 53;
    return {
      x: (seed / 97) * 120,
      y: ((i * 24) / 42) + ((seed2 % 5) - 2) * 0.12,
      len: 22 + (seed2 / 89) * 58,
      light: i % 2 === 0,
      o: 0.028 + (seed3 / 53) * 0.055,
      sw: seed3 % 3 === 0 ? 0.75 : 0.45,
    };
  },
);

/**
 * Realistic anodized brushed-metal plate:
 * - Single-axis metallic sheen (no crossing bands)
 * - Fine horizontal micro-brush grain
 * - Smooth parallel specular highlight ribbon that glides with tilt/touch light
 * - Crisp CNC-chamfered perimeter edge
 */
function MetallicFinish({
  id,
  lightShift,
}: {
  id: string;
  lightShift?: Animated.AnimatedInterpolation<number>;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w, h } = size;

  const ribbonH = Math.ceil(Math.max(w, h) * 1.9);
  const ribbonTop = -((ribbonH - h) / 2);
  const sweepW = Math.ceil(w * 0.72);

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const nw = e.nativeEvent.layout.width;
        const nh = e.nativeEvent.layout.height;
        if (nw !== w || nh !== h) setSize({ w: nw, h: nh });
      }}
    >
      {/* 1. Single-axis anodized metallic tone (parallel to the moving reflection) */}
      <LinearGradient
        colors={[
          'rgba(255,255,255,0.20)',
          'rgba(255,255,255,0.04)',
          'rgba(0,0,0,0.08)',
          'rgba(255,255,255,0.14)',
          'rgba(0,0,0,0.14)',
        ]}
        locations={[0, 0.24, 0.5, 0.72, 1]}
        start={{ x: 0, y: 0.18 }}
        end={{ x: 1, y: 0.82 }}
        style={StyleSheet.absoluteFill}
      />

      {w > 0 ? (
        <>
          {/* 2. Fine horizontal micro-brush grain */}
          <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <Pattern id={`${id}-mgrain`} patternUnits="userSpaceOnUse" width="120" height="24">
                {METAL_STREAKS.map((s, i) => {
                  const stroke = s.light ? '#FFFFFF' : '#000000';
                  const opacity = s.light ? s.o * 0.85 : s.o * 0.45;
                  const overflow = s.x + s.len - 120;
                  return (
                    <React.Fragment key={i}>
                      <Line
                        x1={s.x}
                        y1={s.y}
                        x2={Math.min(120, s.x + s.len)}
                        y2={s.y}
                        stroke={stroke}
                        strokeOpacity={opacity}
                        strokeWidth={s.sw}
                      />
                      {overflow > 0 ? (
                        <Line
                          x1={0}
                          y1={s.y}
                          x2={overflow}
                          y2={s.y}
                          stroke={stroke}
                          strokeOpacity={opacity}
                          strokeWidth={s.sw}
                        />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </Pattern>
            </Defs>
            <Rect width={w} height={h} fill={`url(#${id}-mgrain)`} />
          </Svg>

          {/* 3. Clean parallel specular metal sheen (glides with light, no dark crossing troughs) */}
          <Animated.View
            style={{
              position: 'absolute',
              top: ribbonTop,
              left: (w - sweepW) / 2,
              width: sweepW,
              height: ribbonH,
              transform: [
                {
                  translateX: lightShift
                    ? lightShift.interpolate({
                        inputRange: [-1, 1],
                        outputRange: [-w * 0.45, w * 0.45],
                      })
                    : -w * 0.08,
                },
                { rotate: '20deg' },
              ],
            }}
          >
            <LinearGradient
              colors={[
                'rgba(255,255,255,0)',
                'rgba(255,255,255,0.08)',
                'rgba(255,255,255,0.32)',
                'rgba(255,255,255,0.12)',
                'rgba(255,255,255,0)',
              ]}
              locations={[0, 0.28, 0.5, 0.7, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          {/* 4. CNC-chamfered specular perimeter bevel */}
          <LinearGradient
            colors={['rgba(255,255,255,0.52)', 'rgba(255,255,255,0.04)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.18)']}
            locations={[0, 0.025, 0.94, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.14)']}
            locations={[0, 0.02, 0.98, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: Math.round(w * 0.062),
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.22)',
              },
            ]}
          />
        </>
      ) : null}
    </View>
  );
}

/**
 * Realistic matte: zero gloss, soft diffuse top light, powder-coat grain and a
 * gentle edge fall-off so the surface absorbs rather than reflects light.
 */
function MatteFinish({ id }: { id: string }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.02)', 'rgba(0,0,0,0.06)', 'rgba(0,0,0,0.14)']}
        locations={[0, 0.35, 0.75, 1]}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern id={`${id}-grain`} patternUnits="userSpaceOnUse" width="8" height="8">
            {GRAIN_DOTS.map(([cx, cy, r, light], i) => (
              <Circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill={light ? '#FFFFFF' : '#000000'}
                fillOpacity={light ? 0.07 : 0.09}
              />
            ))}
          </Pattern>
          <RadialGradient id={`${id}-falloff`} cx="50%" cy="45%" rx="75%" ry="95%">
            <Stop offset="0.6" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.14} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}-grain)`} />
        <Rect width="100%" height="100%" fill={`url(#${id}-falloff)`} />
      </Svg>
    </View>
  );
}

export function AtelierOverlays({
  art,
  lightShift,
}: {
  art: Pick<CardArtStyle, 'finish' | 'pattern'>;
  /** Optional -1..1 light position; metal reflection bands travel with it. */
  lightShift?: Animated.AnimatedInterpolation<number>;
}) {
  const idRef = useRef(`atl${++overlayIdCounter}`);
  const id = idRef.current;
  const satin = angleToPoints(130);
  const prism = angleToPoints(135);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {art.finish === 'matte' ? <MatteFinish id={id} /> : null}
      {art.finish === 'metallic' ? <MetallicFinish id={id} lightShift={lightShift} /> : null}
      {/* Finish layer */}
      {art.finish === 'satin' ? (
        <LinearGradient
          colors={['rgba(255,255,255,0.26)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.12)']}
          locations={[0, 0.38, 0.54, 1]}
          start={satin.start}
          end={satin.end}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {art.finish === 'iridescent' ? (
        <LinearGradient
          colors={[
            'rgba(255,214,196,0.34)',
            'rgba(255,236,170,0.28)',
            'rgba(170,222,255,0.26)',
            'rgba(255,190,232,0.30)',
            'rgba(255,214,196,0.30)',
          ]}
          locations={[0, 0.25, 0.5, 0.75, 1]}
          start={prism.start}
          end={prism.end}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      {art.finish === 'brushed' || art.pattern !== 'none' ? (
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern
              id={`${id}-brushed`}
              patternUnits="userSpaceOnUse"
              width="3"
              height="3"
              patternTransform="rotate(15)"
            >
              <Line x1="0.5" y1="0" x2="0.5" y2="3" stroke="#FFFFFF" strokeOpacity={0.05} strokeWidth={1} />
            </Pattern>
            <Pattern
              id={`${id}-weave`}
              patternUnits="userSpaceOnUse"
              width="11"
              height="11"
              patternTransform="rotate(45)"
            >
              <Line x1="0.5" y1="0" x2="0.5" y2="11" stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={1} />
            </Pattern>
            <RadialGradient id={`${id}-glow`} cx="82%" cy="18%" rx="64%" ry="100%" fx="82%" fy="18%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
              <Stop offset="0.53" stopColor="#FFFFFF" stopOpacity={0.06} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`${id}-silkA`} cx="20%" cy="80%" rx="45%" ry="72%" fx="20%" fy="80%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.18} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`${id}-silkB`} cx="85%" cy="20%" rx="50%" ry="80%" fx="85%" fy="20%">
              <Stop offset="0" stopColor="#000000" stopOpacity={0.16} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {art.finish === 'brushed' ? <Rect width="100%" height="100%" fill={`url(#${id}-brushed)`} /> : null}
          {art.pattern === 'radial' ? <Rect width="100%" height="100%" fill={`url(#${id}-glow)`} /> : null}
          {art.pattern === 'lines' ? <Rect width="100%" height="100%" fill={`url(#${id}-weave)`} /> : null}
          {art.pattern === 'mesh' ? (
            <>
              <Rect width="100%" height="100%" fill={`url(#${id}-silkA)`} />
              <Rect width="100%" height="100%" fill={`url(#${id}-silkB)`} />
            </>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}

/* ───────────────────────── One-shot specular sheen ───────────────────────── */

export function AtelierSheen({ sheenKey, width }: { sheenKey: number | string; width: number }) {
  const progress = useState(() => new Animated.Value(0))[0];
  const [primed, setPrimed] = useState(false);

  useEffect(() => {
    if (!width) return;
    setPrimed(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 1250,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();
  }, [sheenKey, width, progress]);

  if (!primed || !width) return null;
  const bandW = width * 0.48;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          width: bandW,
          opacity: progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.45, 0] }),
          transform: [
            {
              translateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-1.4 * bandW, 2.4 * bandW],
              }),
            },
            { skewX: '-22deg' },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

/** Convenience: full atelier skin (base + overlays) for a given art style. */
export function AtelierSkin({ art }: { art: CardArtStyle }) {
  const palette = getPalette(art.paletteId);
  return (
    <>
      <AtelierBaseGradient palette={palette} />
      <AtelierOverlays art={art} />
    </>
  );
}
