// Card Atelier — premium card customization (ported from card-atelier).
// Palettes, finishes, textures and marks + per-card persistence.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CardFinish = 'matte' | 'satin' | 'metallic' | 'brushed' | 'iridescent';
export type CardPattern = 'none' | 'radial' | 'lines' | 'mesh';
export type CardEmblem = 'bolt' | 'bloom' | 'chip' | 'none';

export interface CardArtStyle {
  paletteId: string;
  finish: CardFinish;
  pattern: CardPattern;
  emblem: CardEmblem;
}

export interface CardPalette {
  id: string;
  label: string;
  /** CSS-style gradient angle in degrees (0 = to top, 90 = to right). */
  angle: number;
  colors: string[];
  locations: number[];
  swatch: [string, string];
  ink: string;
  accent: string;
  lightSurface?: boolean;
}

export const CARD_PALETTES: readonly CardPalette[] = [
  {
    id: 'sunset-coral',
    label: 'Solar',
    angle: 155,
    colors: ['#FF5A1F', '#FF481C', '#F32744'],
    locations: [0, 0.52, 1],
    swatch: ['#FF5A1F', '#F32744'],
    ink: '#FFFFFF',
    accent: '#FFFFFF',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    angle: 160,
    colors: ['#242426', '#171719'],
    locations: [0, 1],
    swatch: ['#1C1C1E', '#1C1C1E'],
    ink: '#FF521B',
    accent: '#FF521B',
  },
  {
    id: 'silver',
    label: 'Silver',
    angle: 135,
    colors: ['#D7D9DC', '#C4C7CB', '#B3B6BB', '#C9CCD0'],
    locations: [0, 0.4, 0.75, 1],
    swatch: ['#E2E4E7', '#A9ACB1'],
    ink: '#4A4D52',
    accent: '#55585D',
    lightSurface: true,
  },
  {
    id: 'graphite',
    label: 'Graphite',
    angle: 165,
    colors: ['#3A3A3E', '#2B2B2F'],
    locations: [0, 1],
    swatch: ['#323236', '#323236'],
    ink: '#E7E7EC',
    accent: '#D5D5DC',
  },
  {
    id: 'pearl-gold',
    label: 'Pearl',
    angle: 108,
    colors: ['#FBF7F5', '#F8E5D8', '#F6BE84', '#F6D8A8', '#FDF9F0'],
    locations: [0, 0.24, 0.56, 0.82, 1],
    swatch: ['#FBF7F5', '#F6BE84'],
    ink: '#3B3734',
    accent: '#5A534E',
    lightSurface: true,
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    angle: 150,
    colors: ['#0082F3', '#006CE0', '#0058C4'],
    locations: [0, 0.58, 1],
    swatch: ['#0082F3', '#0058C4'],
    ink: '#FFFFFF',
    accent: '#FFFFFF',
  },
  {
    id: 'champagne',
    label: 'Titanium',
    angle: 145,
    colors: ['#E7DFD3', '#CFC4B4', '#B5A794'],
    locations: [0, 0.52, 1],
    swatch: ['#E7DFD3', '#B5A794'],
    ink: '#23201C',
    accent: '#23201C',
    lightSurface: true,
  },
  {
    id: 'emerald-noir',
    label: 'Emerald',
    angle: 155,
    colors: ['#133C33', '#0A251F', '#061814'],
    locations: [0, 0.6, 1],
    swatch: ['#16493E', '#071B17'],
    ink: '#D9F2E6',
    accent: '#7FE0B8',
  },
  {
    id: 'rose-quartz',
    label: 'Quartz',
    angle: 145,
    colors: ['#F3DFE3', '#E4BDC7', '#D5A3B1'],
    locations: [0, 0.55, 1],
    swatch: ['#F3DFE3', '#D5A3B1'],
    ink: '#2B1E22',
    accent: '#2B1E22',
    lightSurface: true,
  },
];

export const FINISH_OPTIONS: readonly { id: CardFinish; label: string }[] = [
  { id: 'matte', label: 'Matte' },
  { id: 'satin', label: 'Satin' },
  { id: 'metallic', label: 'Metal' },
  { id: 'brushed', label: 'Brushed' },
  { id: 'iridescent', label: 'Prism' },
];

export const PATTERN_OPTIONS: readonly { id: CardPattern; label: string }[] = [
  { id: 'none', label: 'Pure' },
  { id: 'radial', label: 'Glow' },
  { id: 'lines', label: 'Weave' },
  { id: 'mesh', label: 'Silk' },
];

export const EMBLEM_OPTIONS: readonly { id: CardEmblem; label: string }[] = [
  { id: 'bolt', label: 'Bolt' },
  { id: 'bloom', label: 'Bloom' },
  { id: 'chip', label: 'Chip' },
  { id: 'none', label: 'Clean' },
];

export const DEFAULT_CARD_ART: CardArtStyle = {
  paletteId: 'obsidian',
  finish: 'satin',
  pattern: 'none',
  emblem: 'bolt',
};

export function getPalette(paletteId: string): CardPalette {
  return CARD_PALETTES.find((p) => p.id === paletteId) ?? CARD_PALETTES[0]!;
}

/** Convert a CSS gradient angle into expo-linear-gradient start/end points. */
export function angleToPoints(angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.sin(rad) / 2;
  const dy = -Math.cos(rad) / 2;
  return {
    start: { x: 0.5 - dx, y: 0.5 - dy },
    end: { x: 0.5 + dx, y: 0.5 + dy },
  };
}

export function isSameArt(a?: CardArtStyle | null, b?: CardArtStyle | null) {
  if (!a || !b) return a === b;
  return (
    a.paletteId === b.paletteId &&
    a.finish === b.finish &&
    a.pattern === b.pattern &&
    a.emblem === b.emblem
  );
}

const STORAGE_KEY = 'cikka.cardAtelier.v1';

export type CardArtMap = Record<string, CardArtStyle>;

export async function loadCardArtMap(): Promise<CardArtMap> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as CardArtMap) : {};
  } catch {
    return {};
  }
}

export async function saveCardArtMap(map: CardArtMap): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage failures
  }
}
