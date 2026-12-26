import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';

// Premium palette: champagne golds, brand violets and soft rose, with a little white sparkle.
const COLORS = ['#F5D77A', '#E8B84A', '#FFF3C4', '#8B5CF6', '#B79CFF', '#FF7AB6', '#FFFFFF', '#5EEAD4'];
const CANNON_PIECES = 46; // per bottom corner
const RAIN_PIECES = 56; // falling from the whole top edge
const STEPS = 10;

type Shape = 'rect' | 'streamer' | 'dot' | 'diamond';

type Piece = {
  color: string;
  shape: Shape;
  w: number;
  h: number;
  /** where it starts */
  anchor: { left?: number; right?: number; top?: number; bottom?: number };
  xs: number[];
  ys: number[];
  spin: number;
  flip: number;
  delay: number;
  duration: number;
};

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function shapeFor(): { shape: Shape; w: number; h: number } {
  const r = Math.random();
  if (r < 0.42) return { shape: 'rect', w: rnd(6, 10), h: rnd(10, 16) };
  if (r < 0.62) return { shape: 'streamer', w: rnd(3, 4.5), h: rnd(22, 36) };
  if (r < 0.82) return { shape: 'dot', w: rnd(5, 8), h: 0 };
  return { shape: 'diamond', w: rnd(6, 9), h: 0 };
}

/** Corner cannon: strong launch up and inward, drag slows it, gravity pulls it down across the full screen. */
function cannonPiece(side: 'left' | 'right', width: number, height: number): Piece {
  const dir = side === 'left' ? 1 : -1;
  const duration = rnd(3000, 4300);
  const sec = duration / 1000;
  const angle = (Math.PI / 180) * rnd(48, 84);
  const speed = rnd(0.7, 1.25) * height * 1.35;
  const vx = Math.cos(angle) * speed * dir * (width / 400);
  const vy = -Math.sin(angle) * speed;
  const g = height * 1.35;
  const k = 1.9;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = (i / STEPS) * sec;
    xs.push((vx / k) * (1 - Math.exp(-k * t)) + Math.sin(t * rnd(3, 6)) * 6);
    ys.push((vy / k) * (1 - Math.exp(-k * t)) + 0.5 * g * t * t * 0.55);
  }
  const s = shapeFor();
  return {
    ...s,
    color: pick(COLORS),
    anchor: { [side]: 10, bottom: 6 } as Piece['anchor'],
    xs,
    ys,
    spin: (Math.random() > 0.5 ? 1 : -1) * rnd(360, 1080),
    flip: rnd(2, 6) * 360,
    delay: rnd(0, 140),
    duration,
  };
}

/** Rain: drifts down from a random point of the top edge with a gentle sway. */
function rainPiece(width: number, height: number): Piece {
  const duration = rnd(3200, 4600);
  const sway = rnd(14, 38);
  const phase = rnd(0, Math.PI * 2);
  const drift = rnd(-30, 30);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const f = i / STEPS;
    xs.push(Math.sin(f * Math.PI * 3 + phase) * sway + drift * f);
    ys.push(f * (height * 1.08));
  }
  const s = shapeFor();
  return {
    ...s,
    color: pick(COLORS),
    anchor: { left: rnd(0, Math.max(0, width - 12)), top: -40 },
    xs,
    ys,
    spin: (Math.random() > 0.5 ? 1 : -1) * rnd(180, 720),
    flip: rnd(2, 5) * 360,
    delay: rnd(250, 1500),
    duration,
  };
}

/**
 * Full-screen celebration: a burst from both bottom corners followed by a confetti rain across the whole
 * page. Pure React Native Animated (no native module, works in Expo Go). Plays whenever `playKey` changes
 * to a positive number; never blocks touches.
 */
export default function PartyPoppers({ playKey }: { playKey: number }) {
  const { width, height } = useWindowDimensions();
  const clock = useRef(new Animated.Value(0)).current;

  const pieces = useMemo(() => {
    if (playKey <= 0) return [];
    return [
      ...Array.from({ length: CANNON_PIECES }, () => cannonPiece('left', width, height)),
      ...Array.from({ length: CANNON_PIECES }, () => cannonPiece('right', width, height)),
      ...Array.from({ length: RAIN_PIECES }, () => rainPiece(width, height)),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey]);

  // Master clock length = the moment the last piece finishes (every per-piece range must fit inside it).
  const TOTAL = useMemo(() => Math.ceil(Math.max(1000, ...pieces.map((q) => q.delay + q.duration))) + 50, [pieces]);

  useEffect(() => {
    if (playKey <= 0) return;
    clock.setValue(0);
    const anim = Animated.timing(clock, { toValue: TOTAL, duration: TOTAL, easing: Easing.linear, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [playKey, clock, TOTAL]);

  if (!pieces.length) return null;
  const input = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => {
        const start = p.delay;
        const end = p.delay + p.duration;
        // per-piece progress 0..1 derived from the shared clock (single native-driven value for all pieces)
        const prog = clock.interpolate({ inputRange: [0, start + 0.01, end, TOTAL], outputRange: [0, 0, 1, 1], extrapolate: 'clamp' });
        const translateX = prog.interpolate({ inputRange: input, outputRange: p.xs });
        const translateY = prog.interpolate({ inputRange: input, outputRange: p.ys });
        const rotate = prog.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] });
        const rotateX = prog.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.flip}deg`] });
        const opacity = clock.interpolate({
          inputRange: [0, start + 0.01, start + 60, end - p.duration * 0.22, end, TOTAL],
          outputRange: [0, 0, 1, 1, 0, 0],
          extrapolate: 'clamp',
        });
        const h = p.shape === 'rect' || p.shape === 'streamer' ? p.h : p.w;
        return (
          <Animated.View
            key={`${playKey}_${i}`}
            style={[
              {
                position: 'absolute',
                width: p.w,
                height: h,
                backgroundColor: p.color,
                borderRadius: p.shape === 'dot' ? p.w / 2 : p.shape === 'streamer' ? p.w / 2 : 1.5,
                opacity,
                transform: [{ perspective: 600 }, { translateX }, { translateY }, { rotate }, { rotateX }, ...(p.shape === 'diamond' ? [{ rotate: '45deg' }] : [])],
              },
              p.anchor,
            ]}
          />
        );
      })}
    </View>
  );
}
