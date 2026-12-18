import type { TextStyle } from 'react-native';
import type { CardPalette } from '@/constants/cardAtelier';

export const DARK_CARD_INK = '#0F172A';
export const DARK_CARD_INK_SOFT = 'rgba(15, 23, 42, 0.74)';
export const LIGHT_CARD_INK = '#FFFFFF';
export const LIGHT_CARD_INK_SOFT = 'rgba(255, 255, 255, 0.78)';

/**
 * Preset card-art skins whose primary surface (top-left + bottom-left + overall)
 * has high relative luminance (WCAG L >= 0.36), requiring dark ink instead of white.
 * Audited across all 198 rasterized/SVG card arts in the library.
 */
export const LIGHT_CARD_ARTS = new Set<string>([
  'bob_bobcard_prime',
  'hdfc_indianoil',
  'hdfc_pixel_ice_blue',
  'hdfc_pixel_yellow',
  'idfc_first_business',
  'kotak_corporate_gold',
  'kotak_kotak_infinite',
  'kotak_urbane_gold',
  'kotak_white_credit_card',
  'kotak_white_reserve',
  'rbl_cookies',
  'rbl_lumiere',
  'rbl_popcorn',
  'sbi_sbi_card_miles',
  'sbi_sbi_card_miles_elite',
  'sbi_sbi_card_miles_prime',
]);

/**
 * Split-color card arts where one specific corner has opposite luminance from the main surface.
 */
export interface CardCornerInkOverrides {
  topLeft?: string;
  topRight?: string;
  bottomLeft?: string;
  bottomRight?: string;
}

export const CARD_ART_CORNER_INK: Record<string, CardCornerInkOverrides> = {
  // Dark brown left 75%, bright gold chevron right 25%
  hdfc_regalia_gold: { topRight: '#1E150E', bottomRight: '#1E150E' },
  // Dark/mid magenta top, bright orange-yellow-pink bottom
  hdfc_tata_neu_plus: { bottomLeft: '#111827', bottomRight: '#111827' },
  // Dark navy top/left, bright bottom-right accent
  bob_bobcard_scapia: { bottomRight: '#111827' },
  // Mid blue body with bright sky top-right corner
  kotak_kotak_air_plus: { topRight: DARK_CARD_INK },
  kotak_kotak_air_plus_prime: { topRight: DARK_CARD_INK },
  // Golden cookie card with dark chocolate top-right corner
  rbl_cookies: { topRight: LIGHT_CARD_INK },
  // Bright silver/sky body with dark navy bottom-right corner
  sbi_sbi_card_miles: { bottomRight: LIGHT_CARD_INK },
  sbi_sbi_card_miles_elite: { bottomRight: LIGHT_CARD_INK },
  sbi_sbi_card_miles_prime: { bottomRight: LIGHT_CARD_INK },
};

/**
 * Dark-main card arts that still contain a bright corner or graphic band;
 * full-card multi-field overlays (e.g. statement summary) benefit from a subtle scrim.
 */
export const SPLIT_BRIGHT_CARD_ARTS = new Set<string>([
  'bob_bobcard_scapia',
  'hdfc_regalia_gold',
  'hdfc_tata_neu_plus',
  'idfc_first_select',
  'idfc_first_wow',
  'kotak_kotak_air_plus',
  'kotak_kotak_air_plus_prime',
  'kotak_kotak_private',
]);

export function isLightCardArt(artId?: string | null): boolean {
  return Boolean(artId && LIGHT_CARD_ARTS.has(artId));
}

export function hasSplitBrightCardArt(artId?: string | null): boolean {
  return Boolean(artId && SPLIT_BRIGHT_CARD_ARTS.has(artId));
}

function srgbChannelToLinear(channel255: number): number {
  const v = Math.max(0, Math.min(255, channel255)) / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function parseColorRgb(raw?: string | null): [number, number, number] | null {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s === 'transparent') return null;

  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (/^[0-9a-fA-F]{3,4}$/.test(hex)) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      return [r, g, b];
    }
    if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return [r, g, b];
    }
    return null;
  }

  const rgbMatch = s.match(/^rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

/** WCAG 2.1 relative luminance in [0, 1] (0 = black, 1 = white). */
export function getColorLuminance(color?: string | null): number | null {
  const rgb = parseColorRgb(color);
  if (!rgb) return null;
  const [r, g, b] = rgb;
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

export function getColorsLuminance(
  colors?: readonly (string | undefined | null)[] | null
): number | null {
  if (!colors || colors.length === 0) return null;
  const lums: number[] = [];
  for (const c of colors) {
    const l = getColorLuminance(c);
    if (l !== null) lums.push(l);
  }
  if (lums.length === 0) return null;
  return lums.reduce((acc, v) => acc + v, 0) / lums.length;
}

export function getContrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function withAlpha(color: string, alpha: number): string {
  const rgb = parseColorRgb(color);
  if (!rgb) return color;
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${clamped})`;
}

export function textHaloForInk(inkColor: string): Pick<
  TextStyle,
  'textShadowColor' | 'textShadowOffset' | 'textShadowRadius'
> {
  const inkLum = getColorLuminance(inkColor);
  const isDarkInk = inkLum !== null && inkLum < 0.35;
  return isDarkInk
    ? {
        textShadowColor: 'rgba(255, 255, 255, 0.52)',
        textShadowOffset: { width: 0, height: 0.5 },
        textShadowRadius: 1.5,
      }
    : {
        textShadowColor: 'rgba(0, 0, 0, 0.36)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2.5,
      };
}

export interface ResolvedCardContrast {
  isLight: boolean;
  hasSplitBrightZone: boolean;
  inkColor: string;
  inkSoftColor: string;
  topLeftInk: string;
  topRightInk: string;
  bottomLeftInk: string;
  bottomRightInk: string;
  /** Subtle protective scrim over card artwork (never darkens light card designs). */
  artScrimColor: string | null;
  textShadow: Pick<TextStyle, 'textShadowColor' | 'textShadowOffset' | 'textShadowRadius'> | null;
}

/**
 * Single source of truth for card text contrast across all card views:
 * evaluates Atelier palette -> preset SVG/bitmap card art -> bank/custom gradient/solid color,
 * and guarantees high-contrast ink in every corner of the card.
 */
export function resolveCardContrast(params: {
  artId?: string | null;
  palette?: CardPalette | null;
  colors?: readonly (string | undefined | null)[] | null;
  color?: string | null;
  preferredInk?: string | null;
}): ResolvedCardContrast {
  const { artId, palette, colors, color, preferredInk } = params;

  // 1. Custom Card Atelier palette
  if (palette) {
    const palLum = getColorsLuminance(palette.colors);
    const isLight = Boolean(palette.lightSurface || (palLum !== null && palLum >= 0.36));
    let inkColor = palette.ink || (isLight ? DARK_CARD_INK : LIGHT_CARD_INK);
    const inkLum = getColorLuminance(inkColor);
    if (palLum !== null && inkLum !== null && getContrastRatio(palLum, inkLum) < 3.2) {
      inkColor = isLight ? DARK_CARD_INK : LIGHT_CARD_INK;
    }
    const inkSoftColor = withAlpha(inkColor, isLight ? 0.74 : 0.78);
    return {
      isLight,
      hasSplitBrightZone: false,
      inkColor,
      inkSoftColor,
      topLeftInk: inkColor,
      topRightInk: inkColor,
      bottomLeftInk: inkColor,
      bottomRightInk: inkColor,
      artScrimColor: null,
      textShadow: null,
    };
  }

  // 2. Official / preset SVG or bitmap card art
  if (artId) {
    const isLight = isLightCardArt(artId);
    const hasSplitBrightZone = hasSplitBrightCardArt(artId);
    const inkColor = isLight ? DARK_CARD_INK : LIGHT_CARD_INK;
    const inkSoftColor = isLight ? DARK_CARD_INK_SOFT : LIGHT_CARD_INK_SOFT;
    const overrides = CARD_ART_CORNER_INK[artId];
    return {
      isLight,
      hasSplitBrightZone,
      inkColor,
      inkSoftColor,
      topLeftInk: overrides?.topLeft ?? inkColor,
      topRightInk: overrides?.topRight ?? inkColor,
      bottomLeftInk: overrides?.bottomLeft ?? inkColor,
      bottomRightInk: overrides?.bottomRight ?? inkColor,
      artScrimColor: isLight ? null : 'rgba(0, 0, 0, 0.14)',
      textShadow: textHaloForInk(inkColor),
    };
  }

  // 3. Solid color or bank gradient surface
  const bgLum =
    getColorsLuminance(colors) ??
    getColorLuminance(color) ??
    0.04;
  const isLight = bgLum >= 0.34;
  let inkColor = isLight ? DARK_CARD_INK : LIGHT_CARD_INK;

  if (preferredInk) {
    const prefLum = getColorLuminance(preferredInk);
    if (prefLum !== null && getContrastRatio(bgLum, prefLum) >= 3.5) {
      inkColor = preferredInk;
    }
  }

  const inkSoftColor = withAlpha(inkColor, isLight ? 0.74 : 0.78);
  return {
    isLight,
    hasSplitBrightZone: false,
    inkColor,
    inkSoftColor,
    topLeftInk: inkColor,
    topRightInk: inkColor,
    bottomLeftInk: inkColor,
    bottomRightInk: inkColor,
    artScrimColor: null,
    textShadow: null,
  };
}
