/**
 * "Lifestyle Blue" card art (deep navy → royal blue with a lifestyle doodle pattern).
 * Rendered with SvgXml so the art scales to any card size.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Image } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { HDFC_CARD_ART_XML } from './hdfcCardArts';
import { BANK_CARD_ART_XML } from './bankCardArts';

export const LIFESTYLE_BLUE_ART_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="35%" x2="100%" y2="65%">
      <stop offset="0%" stop-color="#14294A"/>
      <stop offset="48%" stop-color="#193A6E"/>
      <stop offset="82%" stop-color="#1C509A"/>
      <stop offset="100%" stop-color="#1B5CB5"/>
    </linearGradient>
    <radialGradient id="ambientGlow" cx="88%" cy="42%" r="60%">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.22"/>
      <stop offset="60%" stop-color="#1D4ED8" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="72%">
      <stop offset="65%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#071124" stop-opacity="0.32"/>
    </radialGradient>
    <linearGradient id="nfcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="50%" stop-color="#DCE4EE"/>
      <stop offset="100%" stop-color="#B6C3D4"/>
    </linearGradient>
    <pattern id="lifestylePattern" width="380" height="380" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
      <g fill="none" stroke="#6495D6" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" opacity="0.24">
        <g transform="translate(8, 10) rotate(8)"><rect x="4" y="12" width="44" height="30" rx="4"/><path d="M15 12 L19 6 H33 L37 12"/><circle cx="26" cy="27" r="9"/><circle cx="26" cy="27" r="4.5"/><circle cx="40" cy="18" r="2"/></g>
        <g transform="translate(74, 6) rotate(-14)"><path d="M14 8 L4 16 L10 24 L15 20 V46 H37 V20 L42 24 L48 16 L38 8 L31 12 C28 14 24 14 21 12 Z"/><line x1="26" y1="14" x2="26" y2="46"/></g>
        <g transform="translate(142, 8) rotate(10)"><rect x="8" y="14" width="36" height="34" rx="2"/><path d="M12 8 H40"/><circle cx="16" cy="5" r="1.2"/><circle cx="22" cy="5" r="1.2"/><circle cx="28" cy="5" r="1.2"/><circle cx="34" cy="5" r="1.2"/><rect x="14" y="20" width="6" height="6"/><rect x="23" y="20" width="6" height="6"/><rect x="32" y="20" width="6" height="6"/><rect x="14" y="30" width="6" height="6"/><rect x="23" y="30" width="6" height="6"/><rect x="32" y="30" width="6" height="6"/><path d="M22 48 V40 H30 V48"/></g>
        <g transform="translate(206, 12) rotate(16)"><path d="M4 16 L17 12 L31 16 L44 12 V42 L31 46 L17 42 L4 46 Z"/><line x1="17" y1="12" x2="17" y2="42"/><line x1="31" y1="16" x2="31" y2="46"/><path d="M24 4 C19 4 16 8 16 12 C16 18 24 26 24 26 C24 26 32 18 32 12 C32 8 29 4 24 4 Z"/><circle cx="24" cy="12" r="2.5"/></g>
        <g transform="translate(272, 6) rotate(-10)"><path d="M24 4 C12 4 8 15 12 25 C15 31 19 35 19 38 H29 C29 35 33 31 36 25 C40 15 36 4 24 4 Z"/><rect x="19" y="42" width="10" height="7" rx="1"/><line x1="20" y1="38" x2="20" y2="42"/><line x1="28" y1="38" x2="28" y2="42"/><path d="M24 4 V38 M16 7 C14 18 16 29 20 38 M32 7 C34 18 32 29 28 38"/></g>
        <g transform="translate(332, 10) rotate(12)"><path d="M10 20 L14 46 H34 L38 20 C30 24 18 24 10 20 Z"/><path d="M13 20 V8 H17 V21 M19 21 V6 H23 V22 M25 22 V7 H29 V21 M31 21 V10 H35 V20"/></g>
        <g transform="translate(12, 74) rotate(-8)"><line x1="10" y1="24" x2="42" y2="24"/><line x1="26" y1="24" x2="26" y2="46"/><line x1="18" y1="46" x2="34" y2="46"/><path d="M6 18 V46 M6 32 H16 V46"/><path d="M46 18 V46 M46 32 H36 V46"/></g>
        <g transform="translate(76, 72) rotate(14)"><path d="M6 22 C6 10 42 10 42 22 Z"/><path d="M4 26 Q10 23 16 26 T28 26 T40 26 L44 26"/><rect x="6" y="29" width="36" height="5" rx="2.5"/><path d="M7 36 H41 C41 42 35 44 24 44 C13 44 7 42 7 36 Z"/></g>
        <g transform="translate(142, 74) rotate(-18)"><path d="M22 4 L40 44 C28 49 16 49 4 44 Z"/><path d="M6 39 C16 43 28 43 38 39"/><circle cx="22" cy="20" r="3"/><circle cx="17" cy="31" r="2.8"/><circle cx="27" cy="32" r="2.5"/></g>
        <g transform="translate(206, 72) rotate(12)"><rect x="10" y="14" width="24" height="32" rx="3"/><path d="M34 20 H41 C43 20 44 22 44 24 V36 C44 38 43 40 41 40 H34"/><path d="M8 14 C8 9 14 7 19 9 C22 6 28 6 31 9 C35 8 38 11 36 14"/><line x1="16" y1="20" x2="16" y2="40"/><line x1="22" y1="20" x2="22" y2="40"/><line x1="28" y1="20" x2="28" y2="40"/></g>
        <g transform="translate(268, 76) rotate(-25)"><rect x="4" y="16" width="44" height="16" rx="8"/><path d="M8 16 C8 10 44 10 44 16"/><path d="M8 32 C8 38 44 38 44 32"/><path d="M10 24 Q15 20 20 24 T30 24 T40 24"/></g>
        <g transform="translate(332, 72) rotate(18)"><path d="M8 12 H26 L42 28 L26 44 L10 28 V12 Z"/><circle cx="16" cy="20" r="2.5"/><line x1="21" y1="33" x2="31" y2="23"/><circle cx="22" cy="24" r="2"/><circle cx="30" cy="32" r="2"/></g>
        <g transform="translate(10, 136) rotate(15)"><path d="M10 14 H34 L31 46 H13 Z"/><path d="M7 10 H37 V14 H7 Z"/><path d="M11 6 H33 L35 10 H9 Z"/><circle cx="22" cy="30" r="4"/></g>
        <g transform="translate(72, 138) rotate(-12)"><circle cx="12" cy="38" r="6"/><circle cx="38" cy="38" r="6"/><path d="M12 38 L18 22 H28 L34 38"/><path d="M28 22 L32 10 H38"/><path d="M14 22 H26"/></g>
        <g transform="translate(142, 136) rotate(20)"><path d="M6 10 H42 L24 30 Z"/><line x1="24" y1="30" x2="24" y2="48"/><line x1="14" y1="48" x2="34" y2="48"/><line x1="24" y1="22" x2="36" y2="4"/><circle cx="37" cy="10" r="4"/></g>
        <g transform="translate(204, 140) rotate(-16)"><path d="M4 32 C4 25 10 22 18 22 L26 12 L33 17 L44 21 C50 23 52 28 52 34 H4 Z"/><path d="M4 34 H52 V38 H4 Z"/><path d="M22 17 L27 21 M26 14 L31 18"/></g>
        <g transform="translate(270, 138) rotate(14)"><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="8"/><path d="M6 12 V24 M4 12 V18 M8 12 V18 M6 24 V38"/><path d="M42 12 V38 M42 12 C45 15 45 21 42 24"/></g>
        <g transform="translate(330, 136) rotate(-8)"><rect x="8" y="20" width="34" height="26"/><path d="M4 20 L9 10 H41 L46 20 Z"/><path d="M4 20 C4 24 11 24 11 20 C11 24 18 24 18 20 C18 24 25 24 25 20 C25 24 32 24 32 20 C32 24 39 24 39 20 C39 24 46 24 46 20"/><rect x="14" y="28" width="10" height="18"/><rect x="28" y="28" width="8" height="10"/></g>
        <g transform="translate(10, 198) rotate(-10)"><path d="M8 28 C8 15 40 15 40 28 Z"/><circle cx="24" cy="12" r="2.5"/><line x1="4" y1="32" x2="44" y2="32"/><path d="M8 38 L16 44 L34 40"/></g>
        <g transform="translate(74, 200) rotate(8)"><rect x="4" y="14" width="26" height="22" rx="2"/><path d="M30 20 H40 L45 27 V36 H30 Z"/><circle cx="13" cy="38" r="4"/><circle cx="37" cy="38" r="4"/><path d="M12 25 H22 M16 21 L12 25 L16 29"/></g>
        <g transform="translate(140, 202) rotate(-12)"><path d="M8 28 L13 16 H35 L40 28 H45 V38 H4 V28 Z"/><circle cx="13" cy="39" r="4.5"/><circle cx="36" cy="39" r="4.5"/><rect x="20" y="11" width="8" height="5" rx="1"/></g>
        <g transform="translate(208, 198) rotate(18)"><rect x="12" y="6" width="24" height="40" rx="4"/><line x1="20" y1="10" x2="28" y2="10"/><circle cx="24" cy="41" r="1.5"/><rect x="15" y="14" width="18" height="22"/></g>
        <g transform="translate(268, 200) rotate(-14)"><path d="M6 20 H42 L38 42 H10 Z"/><path d="M14 20 L20 8 M34 20 L28 8"/><line x1="17" y1="26" x2="18" y2="36"/><line x1="24" y1="26" x2="24" y2="36"/><line x1="31" y1="26" x2="30" y2="36"/></g>
        <g transform="translate(332, 198) rotate(12)"><rect x="8" y="16" width="32" height="30" rx="3"/><path d="M16 16 V11 C16 6 32 6 32 11 V16"/></g>
        <g transform="translate(8, 262) rotate(14)"><rect x="8" y="16" width="34" height="26" rx="4"/><path d="M18 16 V10 H32 V16"/><line x1="16" y1="16" x2="16" y2="42"/><line x1="34" y1="16" x2="34" y2="42"/></g>
        <g transform="translate(74, 264) rotate(-18)"><path d="M6 34 C6 16 42 16 42 34 Z"/><path d="M8 30 Q14 26 20 30 T32 30 T40 30"/><circle cx="18" cy="24" r="1.5"/><circle cx="26" cy="22" r="1.5"/><circle cx="32" cy="25" r="1.5"/></g>
        <g transform="translate(138, 260) rotate(22)"><path d="M4 22 L20 18 L34 4 L39 8 L29 22 L42 26 L48 22 L51 25 L44 33 L46 42 L42 44 L36 35 L22 39 L19 35 L26 27 L10 26 Z"/></g>
        <g transform="translate(204, 262) rotate(-10)"><path d="M4 10 H11 L16 34 H38 L43 16 H13"/><circle cx="18" cy="41" r="3"/><circle cx="35" cy="41" r="3"/><line x1="18" y1="22" x2="40" y2="22"/><line x1="20" y1="28" x2="39" y2="28"/></g>
        <g transform="translate(268, 260) rotate(16)"><rect x="20" y="16" width="18" height="28"/><path d="M20 16 L25 8 H35 L38 16"/><path d="M30 8 L34 3"/><circle cx="13" cy="36" r="7"/><path d="M13 29 C13 26 16 25 17 26"/></g>
        <g transform="translate(332, 262) rotate(-22)"><circle cx="16" cy="34" r="9"/><circle cx="23" cy="25" r="6"/><line x1="27" y1="21" x2="42" y2="6"/><rect x="40" y="3" width="6" height="6" rx="1"/><circle cx="16" cy="34" r="2.5"/></g>
        <g transform="translate(10, 322) rotate(-14)"><rect x="4" y="10" width="42" height="26" rx="3"/><line x1="31" y1="10" x2="31" y2="36" stroke-dasharray="3 3"/><line x1="10" y1="18" x2="25" y2="18"/><line x1="10" y1="24" x2="22" y2="24"/><line x1="10" y1="30" x2="25" y2="30"/></g>
        <g transform="translate(74, 324) rotate(10)"><path d="M6 42 L19 18 H29 L42 42 Z"/><path d="M19 18 L22 23 L25 19 L28 23 L29 18"/><path d="M21 13 C19 9 23 7 21 4 M27 13 C25 9 29 7 27 4"/></g>
        <g transform="translate(140, 322) rotate(-16)"><circle cx="24" cy="24" r="16"/><polyline points="24,14 24,24 31,28"/><path d="M10 12 L6 8 M38 12 L42 8"/></g>
        <g transform="translate(206, 322) rotate(12)"><circle cx="24" cy="24" r="18"/><ellipse cx="24" cy="24" rx="8" ry="18"/><line x1="6" y1="24" x2="42" y2="24"/><path d="M9 15 C18 18 30 18 39 15"/><path d="M9 33 C18 30 30 30 39 33"/></g>
        <g transform="translate(270, 324) rotate(-12)"><path d="M8 28 V22 C8 12 40 12 40 22 V28"/><rect x="4" y="26" width="8" height="16" rx="4"/><rect x="36" y="26" width="8" height="16" rx="4"/></g>
        <g transform="translate(332, 322) rotate(16)"><path d="M12 26 L16 44 H32 L36 26 Z"/><path d="M10 26 C10 18 18 16 24 16 C30 16 38 18 38 26 Z"/><circle cx="24" cy="12" r="3"/><line x1="20" y1="26" x2="21" y2="44"/><line x1="28" y1="26" x2="27" y2="44"/></g>
      </g>
    </pattern>
  </defs>
  <rect x="0" y="0" width="856" height="540" fill="url(#bgGrad)"/>
  <rect x="0" y="0" width="856" height="540" fill="url(#lifestylePattern)"/>
  <rect x="0" y="0" width="856" height="540" fill="url(#ambientGlow)"/>
  <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>
  <g transform="translate(744, 224)" fill="none" stroke="url(#nfcGrad)" stroke-width="5.6" stroke-linecap="round">
    <path d="M 6 26 A 14 14 0 0 1 6 42"/>
    <path d="M 16 17 A 26 26 0 0 1 16 51"/>
    <path d="M 26 8 A 38 38 0 0 1 26 60"/>
    <path d="M 36 -1 A 50 50 0 0 1 36 69"/>
  </g>
  <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#93C5FD" stroke-width="1.5" opacity="0.22"/>
</svg>`;

export const CARD_ART_XML: Record<string, string> = {
  lifestyle_blue: LIFESTYLE_BLUE_ART_XML,
  ...HDFC_CARD_ART_XML,
  // Axis, BOBCARD, ICICI, IDFC FIRST, Kotak, RBL and SBI (generated from cardsfilesart/).
  ...BANK_CARD_ART_XML,
};

/** Arts that are bitmap images instead of SVG. */
export const CARD_ART_IMAGES: Record<string, any> = {
  hdfc_diners_privilege: require('../../../assets/images/cards/hdfc_diners_privilege.png'),
};

export const hasCardArt = (artId?: string | null) => !!artId && (!!CARD_ART_XML[artId] || !!CARD_ART_IMAGES[artId]);

/** Draws a card art. Without width/height it fills its parent. */
function CardArtLayerImpl({ artId, width, height }: { artId: string; width?: number; height?: number }) {
  // Scope SVG <defs> IDs per instance so multiple mounted screens (e.g. PayScreen + CardStatementsScreen)
  // never collide on url(#...) references in the web DOM.
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const w: any = width ?? '100%';
  const h: any = height ?? '100%';
  const img = CARD_ART_IMAGES[artId];
  const xml = CARD_ART_XML[artId];
  const scopedXml = React.useMemo(() => {
    if (!xml) return null;
    const ids = new Set<string>();
    xml.replace(/\bid="([^"]+)"/g, (_, id) => {
      ids.add(id);
      return '';
    });
    // The art's own rounded clip (e.g. rx=20 on 395px) is rounder than the card it sits in, which let
    // the card's base colour show at the corners. The card clips the art to its own corners instead.
    const square = (x: string) =>
      x
        .replace(/(<svg\b[^>]*?)\s+width="[^"]*"/i, '$1')
        .replace(/(<svg\b[^>]*?)\s+height="[^"]*"/i, '$1')
        .replace(/(<clipPath\b[^>]*>\s*<rect\b[^>]*?)\s+rx="[^"]*"/g, '$1')
        .replace(/(<clipPath\b[^>]*>\s*<rect\b[^>]*?)\s+ry="[^"]*"/g, '$1');
    if (ids.size === 0) return square(xml);
    let out = square(xml);
    for (const id of ids) {
      const nextId = `${id}_${uid}`;
      out = out
        .split(`id="${id}"`).join(`id="${nextId}"`)
        .split(`url(#${id})`).join(`url(#${nextId})`)
        .split(`href="#${id}"`).join(`href="#${nextId}"`);
    }
    return out;
  }, [xml, uid]);
  if (img) return <Image source={img} style={{ width: w, height: h }} resizeMode="cover" />;
  if (!scopedXml) return null;
  return <SvgXml xml={scopedXml} width={w} height={h} preserveAspectRatio="xMidYMid slice" />;
}

/** Draws a card art. Memoised: re-rendering a big SVG tree when nothing changed made screens lag. */
export const CardArtLayer = React.memo(CardArtLayerImpl);

/* ── Preset card art saved per linked card (local only, until the card-art API exists) ── */
const PRESET_ART_KEY = 'cikka:presetCardArt:v1';

export const presetArtKey = (card: { name?: string; bankName?: string; last4?: string }) =>
  `${String(card.bankName || card.name || '').toLowerCase().trim()}:${String(card.last4 || '').slice(-4)}`;

export async function loadPresetArtMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(PRESET_ART_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function savePresetArt(key: string, artId: string): Promise<void> {
  const map = await loadPresetArtMap();
  map[key] = artId;
  await AsyncStorage.setItem(PRESET_ART_KEY, JSON.stringify(map)).catch(() => {});
}
