// Card Atelier surface layers (finish, texture, mark) for React Native.
// Ported from card-atelier CardVisual + styles.css card-finish-* / card-pattern-*.
import React, { useEffect, useMemo, useRef, useState } from 'react';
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

/** Spun-metal reflection: 2-lobe "bowtie" intensity around the spin centre. */
const SPIN_SLICES = 144; // 2.5° wedges — smooth enough to read as a conic gradient
function spinWedges(R: number) {
  const out: { d: string; fill: string; opacity: number }[] = [];
  const step = (Math.PI * 2) / SPIN_SLICES;
  for (let i = 0; i < SPIN_SLICES; i++) {
    const a0 = i * step - step * 0.02;
    const a1 = (i + 1) * step + step * 0.02; // tiny overlap hides seams
    const mid = (a0 + a1) / 2;
    // Bright lobes on the top-right / bottom-left diagonal, shade on the cross axis
    const v = Math.cos(2 * (mid + Math.PI / 4));
    const soft = Math.sign(v) * Math.pow(Math.abs(v), 1.6);
    const x0 = R + R * Math.cos(a0);
    const y0 = R + R * Math.sin(a0);
    const x1 = R + R * Math.cos(a1);
    const y1 = R + R * Math.sin(a1);
    out.push({
      d: `M${R} ${R}L${x0.toFixed(2)} ${y0.toFixed(2)}L${x1.toFixed(2)} ${y1.toFixed(2)}Z`,
      fill: soft >= 0 ? '#FFFFFF' : '#2A2C30',
      opacity: soft >= 0 ? 0.5 * soft : 0.24 * -soft,
    });
  }
  return out;
}

/**
 * Realistic spun (concentric-brushed) metal, like a machined steel card:
 * circular hairlines around a spin centre, a conic "bowtie" reflection that
 * pivots with the light, a soft centre hotspot and machined edge catch-light.
 */
function MetallicFinish({ lightShift }: { id: string; lightShift?: Animated.AnimatedInterpolation<number> }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w, h } = size;
  const cx = w / 2;
  const cy = h * 0.47;
  const R = Math.ceil(Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))) + 2;
  const wedges = useMemo(() => (R > 2 ? spinWedges(R) : []), [R]);
  const rings = useMemo(() => {
    const list: { r: number; light: boolean; o: number }[] = [];
    // Deterministic jitter so the hairlines feel machined, not printed
    for (let r = 1.2, i = 0; r < R; r += 1.35, i++) {
      const j = ((i * 37) % 11) / 11;
      list.push({ r, light: i % 2 === 0, o: 0.05 + j * 0.06 });
    }
    return list;
  }, [R]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {w > 0 ? (
        <>
          {/* Conic reflection — rotates with the light like a real spun plate */}
          <Animated.View
            style={{
              position: 'absolute',
              left: cx - R,
              top: cy - R,
              width: R * 2,
              height: R * 2,
              transform: lightShift
                ? [{ rotate: lightShift.interpolate({ inputRange: [-1, 1], outputRange: ['-38deg', '38deg'] }) }]
                : [],
            }}
          >
            <Svg width={R * 2} height={R * 2}>
              {wedges.map((s, i) => (
                <Path key={i} d={s.d} fill={s.fill} fillOpacity={s.opacity} />
              ))}
            </Svg>
          </Animated.View>

          {/* Concentric spin hairlines + centre hotspot */}
          <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="spinHot" cx={cx} cy={cy} r={R * 0.55} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} />
                <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0.08} />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {rings.map((c, i) => (
              <Circle
                key={i}
                cx={cx}
                cy={cy}
                r={c.r}
                fill="none"
                stroke={c.light ? '#FFFFFF' : '#000000'}
                strokeOpacity={c.light ? c.o : c.o * 0.8}
                strokeWidth={0.55}
              />
            ))}
            <Rect width={w} height={h} fill="url(#spinHot)" />
          </Svg>

          {/* Machined edge: bright top bevel, soft shaded lower lip */}
          <LinearGradient
            colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.14)']}
            locations={[0, 0.035, 0.93, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.10)']}
            locations={[0, 0.025, 0.975, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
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
