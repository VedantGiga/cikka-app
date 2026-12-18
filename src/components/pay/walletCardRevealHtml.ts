import { resolveCardContrast, withAlpha } from '@/utils/cardContrast';

export interface WalletRevealHtmlCardParams {
  bankId?: string;
  bankName?: string;
  last4?: string;
  cardholder?: string;
  expiry?: string;
  network?: string;
  bgGradient?: readonly string[];
  logoUri?: string;
  /** Card art identifier for contrast resolution. */
  artId?: string;
  /** Card art SVG markup (test cards). */
  artSvg?: string;
  /** Card art bitmap as a data URI (test cards). */
  artImageUri?: string;
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBankLogoSvg(bankIdRaw?: string, bankNameRaw?: string): string {
  const id = (bankIdRaw || '').toLowerCase();
  const name = (bankNameRaw || '').toLowerCase();
  const key = id || name;

  if (key.includes('hdfc')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" fill="#ED232A"/><rect x="5.5" y="5.5" width="13" height="13" fill="#FFFFFF"/><rect x="9" y="9" width="6" height="6" fill="#004C8F"/><rect x="11" y="2" width="2" height="3.5" fill="#FFFFFF"/><rect x="11" y="18.5" width="2" height="3.5" fill="#FFFFFF"/><rect x="2" y="11" width="3.5" height="2" fill="#FFFFFF"/><rect x="18.5" y="11" width="3.5" height="2" fill="#FFFFFF"/></svg>`;
  }
  if (key.includes('sbi')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#1C63B8"/><circle cx="12" cy="10.2" r="2.6" fill="#FFFFFF"/><rect x="10.8" y="12.2" width="2.4" height="9.8" fill="#FFFFFF"/></svg>`;
  }
  if (key.includes('icici')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#F37E20"/><path d="M12 6.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm-1.6 5.5h3.2v6h-3.2v-6z" fill="#9A1B1F"/></svg>`;
  }
  if (key.includes('axis')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M12 3L3 20h4.5l4.5-8.8L16.5 20H21L12 3z" fill="#97144D"/><path d="M9.6 15.2h4.8l1.4 2.8H8.2l1.4-2.8z" fill="#97144D"/></svg>`;
  }
  if (key.includes('kotak')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#ED1C24"/><path d="M7.5 8.5c2 0 3.2 2.2 4.5 3.5 1.3-1.3 2.5-3.5 4.5-3.5 1.7 0 3 1.5 3 3.5s-1.3 3.5-3 3.5c-2 0-3.2-2.2-4.5-3.5-1.3 1.3-2.5 3.5-4.5 3.5-1.7 0-3-1.5-3-3.5s1.3-3.5 3-3.5z" fill="#003366"/></svg>`;
  }
  if (key.includes('idfc')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="3" fill="#9D1D27"/><rect x="6" y="7" width="12" height="2.6" fill="#FFFFFF"/><rect x="6" y="11" width="9" height="2.6" fill="#FFFFFF"/><rect x="6" y="15" width="6" height="2.6" fill="#FFFFFF"/></svg>`;
  }
  if (key.includes('hsbc')) {
    return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none"><polygon points="6,7 12,12 6,17" fill="#DB0011"/><polygon points="18,7 12,12 18,17" fill="#DB0011"/><polygon points="6,7 18,7 12,2" fill="#DB0011"/><polygon points="6,17 18,17 12,22" fill="#DB0011"/></svg>`;
  }
  if (key.includes('amex')) {
    return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none"><rect x="2" y="4" width="20" height="16" rx="3" fill="#006FCF"/><text x="12" y="14.5" text-anchor="middle" font-size="6.2" font-weight="900" font-family="Arial,sans-serif" fill="#FFFFFF">AMEX</text></svg>`;
  }
  if (key.includes('federal')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="3" width="20" height="18" rx="3" fill="#005596"/><rect x="2" y="15.5" width="20" height="5.5" rx="1.5" fill="#FDB913"/><text x="12" y="13" text-anchor="middle" font-size="8.5" font-weight="900" font-family="Arial,sans-serif" fill="#FFFFFF">F</text></svg>`;
  }
  if (key.includes('rbl')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="3" width="20" height="18" rx="3" fill="#21317D"/><rect x="2" y="16" width="20" height="5" rx="1.5" fill="#E31E24"/><text x="12" y="13" text-anchor="middle" font-size="7.2" font-weight="900" font-family="Arial,sans-serif" fill="#FFFFFF">RBL</text></svg>`;
  }
  if (key.includes('indus')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#8C1919"/><path d="M8 15c2-4 6-4 8 0" stroke="#F7C948" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="9" r="1.8" fill="#F7C948"/></svg>`;
  }
  if (key.includes('yes')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="3" width="20" height="18" rx="3" fill="#00529C"/><path d="M6 12l4 4 8-8" stroke="#E31837" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  if (key.includes('bob') || key.includes('baroda')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="4" fill="#F26522"/><path d="M7 9c0-1.5 1.2-2.5 3-2.5h4c1.8 0 3 1 3 2.5 0 1.2-.8 2-2 2.3 1.4.4 2.2 1.3 2.2 2.6 0 1.7-1.3 2.8-3.2 2.8H10c-1.8 0-3-1.1-3-2.7" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  if (key.includes('canara')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#009CDE"/><path d="M6 12h12" stroke="#FFD100" stroke-width="3"/><path d="M12 6v12" stroke="#FFD100" stroke-width="3"/></svg>`;
  }
  if (key.includes('union')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="4" fill="#D9232A"/><path d="M8 7v7a4 4 0 0 0 8 0V7" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }
  if (key.includes('pnb')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="4" fill="#A20A3A"/><rect x="6" y="6" width="12" height="12" rx="2" stroke="#FBBF24" stroke-width="2"/><text x="12" y="14.5" text-anchor="middle" font-size="7" font-weight="900" font-family="Arial,sans-serif" fill="#FBBF24">PNB</text></svg>`;
  }
  if (key.includes('boi')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="#F37021"/><polygon points="12,5 14.2,9.6 19,10.2 15.5,13.6 16.4,18.4 12,16 7.6,18.4 8.5,13.6 5,10.2 9.8,9.6" fill="#00529B"/></svg>`;
  }
  if (key.includes('scb')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M8 6c4-2 8 0 8 4 0 3-4 4-4 6 0 2 2 3 4 2" stroke="#0072AA" stroke-width="3" stroke-linecap="round"/><path d="M16 18c-4 2-8 0-8-4 0-3 4-4 4-6 0-2-2-3-4-2" stroke="#21AA47" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  if (key.includes('au')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="4" fill="#5B246D"/><text x="12" y="15" text-anchor="middle" font-size="9" font-weight="900" font-family="Arial,sans-serif" fill="#F97316">AU</text></svg>`;
  }
  if (key.includes('sib')) {
    return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="4" fill="#C4161C"/><text x="12" y="14.5" text-anchor="middle" font-size="7.5" font-weight="900" font-family="Arial,sans-serif" fill="#FFFFFF">SIB</text></svg>`;
  }

  const initial = escapeHtml((bankNameRaw || 'C').trim().charAt(0).toUpperCase() || 'C');
  return `<span class="card-logo-fallback">${initial}</span>`;
}

// Pure GPU-compositor CSS @keyframes version of the wallet card reveal animation (zero GSAP JS overhead, 60fps on all devices)
export function buildWalletCardRevealHtml(params?: WalletRevealHtmlCardParams): string {
  const bankName = escapeHtml((params?.bankName || 'HDFC Bank').trim());
  const rawLast4 = (params?.last4 || '4820').replace(/\D/g, '').slice(-4);
  const last4 = escapeHtml((rawLast4 || '4820').padEnd(4, '•').slice(0, 4));
  const cardholder = escapeHtml((params?.cardholder || 'CIKKA MEMBER').trim().toUpperCase());
  const expiry = escapeHtml((params?.expiry || '12/28').trim());
  const network = escapeHtml((params?.network || 'VISA').trim().toUpperCase());
  const grad = params?.bgGradient && params.bgGradient.length >= 2
    ? params.bgGradient
    : ['#1c1c24', '#0f0f14', '#181820'];
  const c0 = escapeHtml(grad[0]);
  const c1 = escapeHtml(grad[1] || grad[0]);
  const c2 = escapeHtml(grad[2] || grad[1] || grad[0]);
  const logoUri = params?.logoUri ? escapeHtml(params.logoUri) : '';
  const fallbackLogoHtml = getBankLogoSvg(params?.bankId, params?.bankName);
  // Card art: the art carries its own look, so the logo, expiry and network mark are hidden.
  const artSvg = params?.artSvg
    ? params.artSvg.replace(/<svg/, '<svg preserveAspectRatio="xMidYMid slice"')
    : '';
  const artImageUri = params?.artImageUri ? escapeHtml(params.artImageUri) : '';
  const hasArt = !!(artSvg || artImageUri);
  const contrast = resolveCardContrast({
    artId: hasArt ? params?.artId : undefined,
    colors: grad,
  });
  const cardInk = contrast.inkColor;
  const cardInkStrong = withAlpha(contrast.inkColor, 0.96);
  const cardInkMuted = withAlpha(contrast.inkColor, contrast.isLight ? 0.68 : 0.64);
  const cardTextShadow = hasArt
    ? contrast.isLight
      ? '0 0.5px 1.5px rgba(255,255,255,0.52)'
      : '0 1px 2.5px rgba(0,0,0,0.36)'
    : 'none';
  const artHtml = artSvg
    ? `<div class="card-art">${artSvg}</div>`
    : artImageUri
      ? `<div class="card-art"><img src="${artImageUri}" alt="" /></div>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Wallet Card Reveal</title>
  <style>
    :root {
      --stage: oklch(0.16 0.005 260);
      --sheet: oklch(1 0 0);
      --sheet-close: oklch(0.94 0.004 260);
      --sheet-close-fg: oklch(0.45 0.01 260);
      --title: oklch(0.55 0.005 260);
      --cta: #111827;
      --cta-fg: #ffffff;
      /* Black full-grain leather wallet (grain + tan stitching + snap) */
      --folder-out: radial-gradient(rgba(255,255,255,0.045) 0.6px, transparent 1px) 0 0 / 3px 3px, radial-gradient(rgba(0,0,0,0.35) 0.6px, transparent 1px) 1.5px 1.5px / 3px 3px, linear-gradient(180deg, #2a2a2d 0%, #1b1b1e 55%, #111113 100%);
      --folder-rainbow: radial-gradient(rgba(255,255,255,0.045) 0.6px, transparent 1px) 0 0 / 3px 3px, radial-gradient(rgba(0,0,0,0.35) 0.6px, transparent 1px) 1.5px 1.5px / 3px 3px, linear-gradient(170deg, #303034 0%, #1f1f22 50%, #141416 100%);
      --folder-rainbow-low: radial-gradient(rgba(255,255,255,0.045) 0.6px, transparent 1px) 0 0 / 3px 3px, radial-gradient(rgba(0,0,0,0.35) 0.6px, transparent 1px) 1.5px 1.5px / 3px 3px, linear-gradient(175deg, #29292c 0%, #1a1a1d 55%, #0e0e10 100%);
      --card-ti: linear-gradient(135deg, #f8f9fb 0%, #e4e7ec 32%, #f4f5f7 56%, #d5d9e0 82%, #eceef2 100%);
      --chip: linear-gradient(135deg, oklch(0.9 0.005 260), oklch(0.72 0.008 260) 50%, oklch(0.88 0.005 260));
      --shadow-card: 0 18px 40px -16px oklch(0 0 0 / 0.28), 0 2px 6px oklch(0 0 0 / 0.08);
    }

    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .wallet-stage { background: var(--stage); }
    .wallet-sheet { background: var(--sheet); }
    .folder-out { background: var(--folder-out); }
    .folder-rainbow { background: var(--folder-rainbow); }
    .folder-rainbow-low { background: var(--folder-rainbow-low); }
    .card-ti {
      background: linear-gradient(135deg, ${c0} 0%, ${c1} 52%, ${c2} 100%);
      box-shadow: var(--shadow-card), inset 0 0 0 1px rgba(255, 255, 255, 0.16);
    }
    .chip { background: var(--chip); }
    .sheet-close { background: var(--sheet-close); color: var(--sheet-close-fg); }
    .sheet-title { color: var(--title); }
    .sheet-cta { background: var(--cta); color: var(--cta-fg); }
    .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
    .preserve-3d { transform-style: preserve-3d; -webkit-transform-style: preserve-3d; }
    .sheet-heading { color: oklch(0.18 0.005 260); }

    .reveal-root {
      position: relative;
      flex-shrink: 0;
      width: min(520px, 92vw);
      height: 500px;
      user-select: none;
      -webkit-user-select: none;
      overflow: visible;
      transform-origin: center center;
      -webkit-transform-origin: center center;
    }

    .title {
      position: absolute;
      top: 36px;
      left: 0;
      width: 100%;
      text-align: center;
      font-size: 34px;
      letter-spacing: -0.025em;
      font-weight: 400;
      line-height: 1.15;
      margin: 0;
      opacity: 0;
      transform: translate3d(0, 12px, 0);
      will-change: transform, opacity;
      animation: animTitle 4.1s linear forwards;
    }

    .perspective-wrap {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      perspective: 1200px;
      -webkit-perspective: 1200px;
    }

    .folder {
      position: relative;
      width: 250px;
      height: 290px;
      transform: translate3d(0, 10px, 0) scale(1.28) rotateX(18deg);
      will-change: transform;
      animation: animFolder 4.1s linear forwards;
    }

    .folder-body {
      position: absolute;
      inset: 0;
      will-change: transform, opacity;
      animation: animFolderBody 4.1s linear forwards;
    }

    .folder-bottom {
      position: absolute;
      left: 0;
      top: 145px;
      width: 250px;
      height: 145px;
      border-bottom-left-radius: 14px;
      border-bottom-right-radius: 14px;
      overflow: hidden;
    }

    .folder-activate-text {
      position: absolute;
      left: 24px;
      right: 24px;
      top: 54px;
      text-align: center;
      font-size: 6px;
      font-weight: 600;
      color: oklch(1 0 0 / 0.85);
      line-height: 1.25;
    }

    .folder-activate-sub {
      font-weight: 400;
      opacity: 0.8;
    }

    .folder-hold-circle {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      bottom: 16px;
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      border: 1px solid oklch(1 0 0 / 0.8);
      display: grid;
      place-items: center;
    }

    .folder-hold-inner {
      width: 12px;
      height: 14px;
      border-radius: 3px;
      border: 1px solid oklch(1 0 0 / 0.8);
    }

    .flap {
      position: absolute;
      left: 0;
      top: 0;
      width: 250px;
      height: 145px;
      transform-origin: 50% 100%;
      -webkit-transform-origin: 50% 100%;
      transform: rotateX(-180deg);
      will-change: transform;
      animation: animFlap 4.1s linear forwards;
    }

    .flap-inner {
      position: absolute;
      inset: 0;
      border-top-left-radius: 14px;
      border-top-right-radius: 14px;
      box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.1), inset 0 -10px 18px -10px rgba(0,0,0,0.7);
    }

    .flap-outer {
      position: absolute;
      inset: 0;
      border-bottom-left-radius: 14px;
      border-bottom-right-radius: 14px;
      display: grid;
      place-items: center;
      transform: rotateX(180deg);
      -webkit-transform: rotateX(180deg);
      box-shadow: 0 14px 30px -14px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.1);
    }

    /* ── Leather details: stitching, pocket lip, snap button ── */
    .flap-inner::after, .flap-outer::after, .folder-bottom::after {
      content: '';
      position: absolute;
      inset: 7px;
      border: 1.4px dashed rgba(201, 170, 120, 0.55);
      border-radius: 9px;
      pointer-events: none;
    }
    .folder-bottom {
      box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06), 0 16px 30px -16px rgba(0,0,0,0.6);
    }
    /* pocket lip across the top of the bottom panel */
    .folder-bottom::before {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 0;
      height: 30px;
      background: linear-gradient(180deg, rgba(255,255,255,0.09), rgba(255,255,255,0.02) 60%, rgba(0,0,0,0.35));
      border-bottom: 1.4px dashed rgba(201, 170, 120, 0.45);
      box-shadow: 0 2px 6px rgba(0,0,0,0.45);
      z-index: 1;
    }
    /* metal snap on the outside of the flap */
    .flap-outer::before {
      content: '';
      position: absolute;
      left: 50%;
      bottom: 18px;
      width: 22px;
      height: 22px;
      margin-left: -11px;
      border-radius: 9999px;
      background: radial-gradient(circle at 35% 30%, #f4f4f5 0%, #b8b8bd 35%, #6b6b72 70%, #3a3a3f 100%);
      box-shadow: 0 2px 4px rgba(0,0,0,0.6), inset 0 -1px 2px rgba(0,0,0,0.4);
    }
    .folder-activate-text, .folder-hold-circle { display: none; }

    .card-slot {
      position: absolute;
      left: 50%;
      top: 85px;
      margin-left: -210px;
      opacity: 0;
      transform-origin: center center;
      -webkit-transform-origin: center center;
      transform: translate3d(0, 0, 1px) scale(0.45);
      will-change: transform, opacity;
      animation: animCardSlot 4.1s linear forwards;
    }

    .card-el {
      position: relative;
      width: 420px;
      height: 264px;
      border-radius: 26px;
      overflow: hidden;
      padding: 24px 28px 22px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      -webkit-font-smoothing: antialiased;
      transform: translateZ(0);
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
    }

    .card-art {
      position: absolute;
      inset: 0;
      z-index: 0;
      pointer-events: none;
    }
    .card-art svg, .card-art img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }
    .card-el > :not(.card-art):not(.card-sheen) {
      position: relative;
      z-index: 1;
    }
    .card-sheen {
      position: absolute;
      inset: 0;
      opacity: 0.22;
      pointer-events: none;
      background: radial-gradient(120% 80% at 15% 0%, rgba(255, 255, 255, 0.6), transparent 58%);
    }

    .card-top-row {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .card-bank-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
      flex: 1;
    }

    .card-logo-box {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
    }

    .card-logo-img {
      width: 28px;
      height: 28px;
      object-fit: contain;
    }

    .card-logo-fallback {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      line-height: 1;
    }

    .card-bank-name {
      font-size: 19px;
      font-weight: 700;
      color: ${cardInk};
      text-shadow: ${cardTextShadow};
      letter-spacing: -0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .card-chip-row {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      margin-top: 4px;
    }

    .emv-chip {
      width: 48px;
      height: 34px;
      border-radius: 7px;
      background: linear-gradient(135deg, #f5dfa3 0%, #d4af37 52%, #9c7810 100%);
      padding: 4px;
      position: relative;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.25);
    }

    .emv-chip-inner {
      width: 100%;
      height: 100%;
      border-radius: 4px;
      border: 1px solid rgba(92, 68, 12, 0.45);
      position: relative;
    }

    .emv-chip-line-h {
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 1px;
      background: rgba(92, 68, 12, 0.45);
    }

    .emv-chip-line-v {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 50%;
      width: 1px;
      background: rgba(92, 68, 12, 0.45);
    }

    .card-number-row {
      position: relative;
      z-index: 2;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 21px;
      font-weight: 700;
      color: ${cardInkStrong};
      text-shadow: ${cardTextShadow};
      letter-spacing: 0.08em;
      white-space: nowrap;
    }

    .card-bottom-row {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
    }

    .card-meta-col {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .card-meta-label {
      font-size: 10.5px;
      font-weight: 600;
      color: ${cardInkMuted};
      text-shadow: ${cardTextShadow};
      letter-spacing: 0.07em;
      text-transform: uppercase;
      margin-bottom: 2px;
    }

    .card-meta-value {
      font-size: 15px;
      font-weight: 700;
      color: ${cardInk};
      text-shadow: ${cardTextShadow};
      letter-spacing: 0.02em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 190px;
    }

    .card-network-text {
      font-size: 18px;
      font-weight: 800;
      font-style: italic;
      color: ${cardInkStrong};
      text-shadow: ${cardTextShadow};
      letter-spacing: 0.04em;
    }

    .pocket-front {
      position: absolute;
      left: 0;
      top: 237px;
      width: 250px;
      height: 1px;
      background: rgba(201, 170, 120, 0.35);
      will-change: opacity;
      animation: animPocketFront 4.1s linear forwards;
    }

    .cta {
      position: absolute;
      left: 50%;
      margin-left: -150px;
      width: 300px;
      bottom: 30px;
      height: 60px;
      box-shadow: 0 10px 24px -10px rgba(17, 24, 39, 0.55);
      border-radius: 9999px;
      display: grid;
      place-items: center;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.2px;
      border: none;
      cursor: pointer;
      outline: none;
      opacity: 0;
      transform: translate3d(0, 12px, 0);
      will-change: transform, opacity;
      animation: animCta 4.1s linear forwards;
    }

    .cta-text {
      opacity: 0.6;
      will-change: opacity;
      animation: animCtaText 4.1s linear forwards;
    }

    .cta:active {
      transform: scale(0.97);
    }

    /* ── GPU Compositor Keyframes (4.1s timeline, 100% off JS thread) ── */
    @keyframes animFolder {
      0%, 7.3% {
        transform: translate3d(0, 10px, 0) scale(1.28) rotateX(18deg);
        animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
      }
      34.1% {
        transform: translate3d(0, 0, 0) scale(1) rotateX(0deg);
        animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
      }
      61%, 100% {
        transform: translate3d(0, 14px, 0) scale(0.82) rotateX(0deg);
      }
    }

    @keyframes animFlap {
      0%, 8.5% {
        transform: rotateX(-180deg);
        animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
      }
      37.8%, 100% {
        transform: rotateX(0deg);
      }
    }

    @keyframes animCardSlot {
      0%, 18.3% {
        opacity: 0;
        transform: translate3d(0, 0, 1px) scale(0.45);
        animation-timing-function: linear;
      }
      24.4%, 51.2% {
        opacity: 1;
        transform: translate3d(0, 0, 1px) scale(0.45);
        animation-timing-function: cubic-bezier(0.45, 0, 0.55, 1);
      }
      72% {
        opacity: 1;
        transform: translate3d(0, -60px, 1px) scale(0.55);
        animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
      }
      93.9%, 100% {
        opacity: 1;
        transform: translate3d(0, -100px, 1px) scale(1);
      }
    }

    @keyframes animPocketFront {
      0%, 52.4% { opacity: 1; }
      59.8%, 100% { opacity: 0; }
    }

    @keyframes animFolderBody {
      0%, 72% {
        opacity: 1;
        transform: scale(1);
        animation-timing-function: cubic-bezier(0.42, 0, 1, 1);
      }
      89%, 100% {
        opacity: 0;
        transform: scale(0.9);
      }
    }

    @keyframes animTitle {
      0%, 36.6% {
        opacity: 0;
        transform: translate3d(0, 12px, 0);
        animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
      }
      56.1%, 100% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes animCta {
      0%, 39% {
        opacity: 0;
        transform: translate3d(0, 12px, 0);
        animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
      }
      58.5%, 100% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes animCtaText {
      0%, 85.4% { opacity: 0.35; }
      100% { opacity: 1; }
    }
  </style>
</head>
<body>
  <div class="reveal-root">
    <h2 class="title sheet-heading">Your card is ready</h2>

    <div class="perspective-wrap">
      <div class="folder preserve-3d">
        <div class="folder-body preserve-3d">
          <!-- bottom panel -->
          <div class="folder-rainbow-low folder-bottom">
            <div class="folder-activate-text">
              Activate Your Card<br /><span class="folder-activate-sub">Hold iPhone and hold here</span>
            </div>
            <div class="folder-hold-circle">
              <div class="folder-hold-inner"></div>
            </div>
          </div>
          <!-- flap hinged on the fold line -->
          <div class="flap preserve-3d">
            <div class="folder-rainbow backface-hidden flap-inner"></div>
            <div class="folder-out backface-hidden flap-outer"></div>
          </div>
        </div>
        <!-- card sitting in pocket -->
        <div class="card-slot">
          <div class="card-ti card-el">
            ${artHtml}
            <div class="card-sheen"></div>
            <div class="card-top-row">
              <div class="card-bank-wrap">
                <div class="card-logo-box" ${hasArt ? 'style="display:none"' : ''}>
                  ${logoUri ? `<img class="card-logo-img" src="${logoUri}" alt="${bankName}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span class="card-logo-svg-wrap" style="display:none;align-items:center;justify-content:center;">${fallbackLogoHtml}</span>` : `<span class="card-logo-svg-wrap" style="display:flex;align-items:center;justify-content:center;">${fallbackLogoHtml}</span>`}
                </div>
                <div class="card-bank-name">${bankName}</div>
              </div>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="2" ${hasArt ? 'style="visibility:hidden"' : ''}>
                <path d="M8.5 16.5a5 5 0 0 1 0-9" stroke-linecap="round" />
                <path d="M12 19a8.5 8.5 0 0 1 0-14" stroke-linecap="round" />
                <path d="M15.5 21.5a12 12 0 0 1 0-19" stroke-linecap="round" />
              </svg>
            </div>

            <div class="card-chip-row">
              <div class="emv-chip">
                <div class="emv-chip-inner">
                  <div class="emv-chip-line-h"></div>
                  <div class="emv-chip-line-v"></div>
                </div>
              </div>
            </div>

            <div class="card-number-row">•••• •••• •••• ${last4}</div>

            <div class="card-bottom-row">
              <div class="card-meta-col">
                <span class="card-meta-label">CARDHOLDER</span>
                <span class="card-meta-value">${cardholder}</span>
              </div>
              <div class="card-meta-col" style="align-items:center;${hasArt ? 'visibility:hidden;' : ''}">
                <span class="card-meta-label">EXPIRES</span>
                <span class="card-meta-value">${expiry}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="pocket-front"></div>
      </div>
    </div>

    <button id="wallet-cta-btn" type="button" class="cta sheet-cta">
      <span class="cta-text">Got it</span>
    </button>
  </div>

  <script>
    (function () {
      function postMsg(type) {
        var payload = JSON.stringify({ type: type });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(payload);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(payload, '*');
        }
      }

      function applyResponsiveScale() {
        var root = document.querySelector('.reveal-root');
        if (!root) return;
        var vw = window.innerWidth || 360;
        var vh = window.innerHeight || 260;
        var scale = Math.min(1, Math.max(0.35, Math.min((vh - 4) / 500, (vw - 12) / 370)));
        root.style.transform = 'scale(' + scale + ') translateZ(0)';
      }

      document.getElementById('wallet-cta-btn').addEventListener('click', function () {
        postMsg('GOT_IT_CLICKED');
      });

      window.addEventListener('resize', applyResponsiveScale);
      applyResponsiveScale();

      setTimeout(function () {
        postMsg('ANIMATION_COMPLETE');
      }, 4100);
    })();
  </script>
</body>
</html>`;
}

export const WALLET_CARD_REVEAL_HTML: string = buildWalletCardRevealHtml();
