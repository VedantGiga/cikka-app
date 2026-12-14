hdfc regalia gold -
svg_content = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <!-- Card Base Rounded Clip -->
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34"/>
    </clipPath>

    <!-- Rich Dark Espresso / Matte Black Base Gradient -->
    <linearGradient id="darkBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#221912"/>
      <stop offset="50%" stop-color="#1B130D"/>
      <stop offset="100%" stop-color="#140D09"/>
    </linearGradient>

    <!-- Subtle Warm Satin Sheen Across Dark Surface -->
    <radialGradient id="darkSheen" cx="38%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#3A2B1F" stop-opacity="0.38"/>
      <stop offset="65%" stop-color="#201710" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#0E0906" stop-opacity="0"/>
    </radialGradient>

    <!-- Brushed Metallic Gold Chevron Wing Gradient (Matching Original Light Sweep) -->
    <linearGradient id="goldChevronGrad" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#B88E40"/>
      <stop offset="28%" stop-color="#D7AF5E"/>
      <stop offset="52%" stop-color="#F1D38B"/>
      <stop offset="76%" stop-color="#D2A754"/>
      <stop offset="100%" stop-color="#A67C32"/>
    </linearGradient>

    <!-- Subtle Vertical Specular Highlight on Gold Chevron -->
    <linearGradient id="goldHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFF4CC" stop-opacity="0.05"/>
      <stop offset="48%" stop-color="#FFF5D6" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#8A6320" stop-opacity="0.15"/>
    </linearGradient>

    <!-- Subtle Edge Vignette -->
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#090503" stop-opacity="0.35"/>
    </radialGradient>
  </defs>

  <!-- Main Card Container -->
  <g clip-path="url(#cardClip)">
    <!-- Base Deep Espresso-Black Background -->
    <rect x="0" y="0" width="856" height="540" fill="url(#darkBaseGrad)"/>

    <!-- Subtle Warm Satin Surface Glow -->
    <rect x="0" y="0" width="856" height="540" fill="url(#darkSheen)"/>

    <!-- Right-Side Metallic Gold Angled Chevron Wing (Exact Geometry from Original) -->
    <polygon points="622,0 856,0 856,540 622,540 732,270" fill="url(#goldChevronGrad)"/>

    <!-- Metallic Specular Sheen Overlay on Gold Wing -->
    <polygon points="622,0 856,0 856,540 622,540 732,270" fill="url(#goldHighlight)"/>

    <!-- Subtle Crisp Edge Line Along Chevron Seam -->
    <polyline points="622,0 732,270 622,540" fill="none" stroke="#F6DC9B" stroke-width="1.2" opacity="0.45"/>

    <!-- Subtle Edge Vignette -->
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>

    <!-- Contactless NFC Symbol (Dark Espresso-Black on Gold Wing, Exact Placement) -->
    <g transform="translate(768, 238)" fill="none" stroke="#1E150E" stroke-width="4.8" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36"/>
      <path d="M 13.5 14.5 A 22 22 0 0 1 13.5 43.5"/>
      <path d="M 22 7 A 32 32 0 0 1 22 51"/>
      <path d="M 30.5 -0.5 A 42 42 0 0 1 30.5 58.5"/>
    </g>

    <!-- Subtle Inner Rim Border -->
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#E6C275" stroke-width="1.2" opacity="0.18"/>
  </g>
</svg>'''

with open("regalia-gold-theme-no-chip.svg", "w", encoding="utf-8") as f:
    f.write(svg_content)

print("Saved regalia-gold-theme-no-chip.svg successfully!")

hdfc moneyback - 
svg_content = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <!-- Card Base Rounded Clip -->
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34"/>
    </clipPath>

    <!-- Vibrant Sky/Cyan Blue Base Gradient -->
    <linearGradient id="skyBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#19A3DF"/>
      <stop offset="50%" stop-color="#1598D4"/>
      <stop offset="100%" stop-color="#0E85C2"/>
    </linearGradient>

    <!-- Subtle Ambient Top-Center Glow -->
    <radialGradient id="ambientGlow" cx="45%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#5CC8F7" stop-opacity="0.28"/>
      <stop offset="65%" stop-color="#19A3DF" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#0A6FA6" stop-opacity="0"/>
    </radialGradient>

    <!-- Subtle Edge Vignette -->
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#063F63" stop-opacity="0.22"/>
    </radialGradient>

    <!-- Fine Diagonal Pinstripe Pattern -->
    <pattern id="diagonalStripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#0C78B3" stroke-width="2.6" opacity="0.45"/>
    </pattern>

    <!-- Deep Navy Blue Right-Pointing Chevron Gradient -->
    <linearGradient id="navyChevronGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#124585"/>
      <stop offset="100%" stop-color="#0A336B"/>
    </linearGradient>

    <!-- Vibrant Crimson Red Left-Pointing Chevron Gradient -->
    <linearGradient id="redChevronGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EE2624"/>
      <stop offset="100%" stop-color="#D41917"/>
    </linearGradient>
  </defs>

  <!-- Main Card Container -->
  <g clip-path="url(#cardClip)">
    <!-- Base Vibrant Sky-Blue Background -->
    <rect x="0" y="0" width="856" height="540" fill="url(#skyBaseGrad)"/>

    <!-- Fine Diagonal Line Texture Overlay -->
    <rect x="0" y="0" width="856" height="540" fill="url(#diagonalStripes)"/>

    <!-- Ambient Light Glow -->
    <rect x="0" y="0" width="856" height="540" fill="url(#ambientGlow)"/>

    <!-- Deep Navy Blue Right-Pointing Chevron (Lower-Left Interlocking) -->
    <path d="M 358 175 Q 370 163 382 175 L 542 335 Q 554 347 542 359 L 408 493 Q 396 505 384 493 L 348 457 Q 336 445 348 433 L 434 347 L 312 225 Q 300 213 312 201 Z" fill="url(#navyChevronGrad)"/>

    <!-- Vibrant Red Left-Pointing Chevron (Upper-Right Interlocking) -->
    <path d="M 656 47 Q 668 35 680 47 L 716 83 Q 728 95 716 107 L 630 193 L 752 315 Q 764 327 752 339 L 706 385 Q 694 397 682 385 L 522 225 Q 510 213 522 201 Z" fill="url(#redChevronGrad)"/>

    <!-- Subtle Edge Vignette -->
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>

    <!-- Contactless NFC Symbol (Crisp White on Right Edge) -->
    <g transform="translate(768, 240)" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36"/>
      <path d="M 14 14 A 22 22 0 0 1 14 44"/>
      <path d="M 23 6 A 32 32 0 0 1 23 52"/>
      <path d="M 32 -2 A 42 42 0 0 1 32 60"/>
    </g>

    <!-- Subtle Inner Rim Border -->
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#8CE0FF" stroke-width="1.2" opacity="0.28"/>
  </g>
</svg>'''

with open("moneyback-plus-theme-no-chip.svg", "w", encoding="utf-8") as f:
    f.write(svg_content)

print("Saved moneyback-plus-theme-no-chip.svg successfully!")

tata neu infinity card - import os
import zipfile

# Create a structured folder in the current working directory (since we run in an isolated sandbox, we cannot directly touch the user's local Desktop, so we will build the exact folder structure and zip it for download!)
base_folder = "Credit_Card_SVG_Themes"
bank_folder = os.path.join(base_folder, "HDFC_Bank")
os.makedirs(bank_folder, exist_ok=True)

# 1. Millennia (Tightly Packed Lifestyle Pattern, No Chip)
millennia_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClip"><rect x="0" y="0" width="856" height="540" rx="34" ry="34"/></clipPath>
    <linearGradient id="bgGrad" x1="0%" y1="35%" x2="100%" y2="65%">
      <stop offset="0%" stop-color="#14294A"/><stop offset="48%" stop-color="#193A6E"/>
      <stop offset="82%" stop-color="#1C509A"/><stop offset="100%" stop-color="#1B5CB5"/>
    </linearGradient>
    <radialGradient id="ambientGlow" cx="88%" cy="42%" r="60%">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.22"/><stop offset="60%" stop-color="#1D4ED8" stop-opacity="0.06"/><stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="72%">
      <stop offset="65%" stop-color="#000000" stop-opacity="0"/><stop offset="100%" stop-color="#071124" stop-opacity="0.32"/>
    </radialGradient>
    <linearGradient id="nfcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC"/><stop offset="50%" stop-color="#DCE4EE"/><stop offset="100%" stop-color="#B6C3D4"/>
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
  <g clip-path="url(#cardClip)">
    <rect x="0" y="0" width="856" height="540" fill="url(#bgGrad)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#lifestylePattern)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#ambientGlow)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>
    <g transform="translate(744, 224)" fill="none" stroke="url(#nfcGrad)" stroke-width="5.6" stroke-linecap="round">
      <path d="M 6 26 A 14 14 0 0 1 6 42"/><path d="M 16 17 A 26 26 0 0 1 16 51"/>
      <path d="M 26 8 A 38 38 0 0 1 26 60"/><path d="M 36 -1 A 50 50 0 0 1 36 69"/>
    </g>
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#93C5FD" stroke-width="1.5" opacity="0.22"/>
  </g>
</svg>'''

# 2. Regalia Gold
regalia_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClip"><rect x="0" y="0" width="856" height="540" rx="34" ry="34"/></clipPath>
    <linearGradient id="darkBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#221912"/><stop offset="50%" stop-color="#1B130D"/><stop offset="100%" stop-color="#140D09"/>
    </linearGradient>
    <radialGradient id="darkSheen" cx="38%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#3A2B1F" stop-opacity="0.38"/><stop offset="65%" stop-color="#201710" stop-opacity="0.1"/><stop offset="100%" stop-color="#0E0906" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldChevronGrad" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#B88E40"/><stop offset="28%" stop-color="#D7AF5E"/><stop offset="52%" stop-color="#F1D38B"/><stop offset="76%" stop-color="#D2A754"/><stop offset="100%" stop-color="#A67C32"/>
    </linearGradient>
    <linearGradient id="goldHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FFF4CC" stop-opacity="0.05"/><stop offset="48%" stop-color="#FFF5D6" stop-opacity="0.32"/><stop offset="100%" stop-color="#8A6320" stop-opacity="0.15"/>
    </linearGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0"/><stop offset="100%" stop-color="#090503" stop-opacity="0.35"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect x="0" y="0" width="856" height="540" fill="url(#darkBaseGrad)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#darkSheen)"/>
    <polygon points="622,0 856,0 856,540 622,540 732,270" fill="url(#goldChevronGrad)"/>
    <polygon points="622,0 856,0 856,540 622,540 732,270" fill="url(#goldHighlight)"/>
    <polyline points="622,0 732,270 622,540" fill="none" stroke="#F6DC9B" stroke-width="1.2" opacity="0.45"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>
    <g transform="translate(768, 238)" fill="none" stroke="#1E150E" stroke-width="4.8" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36"/><path d="M 13.5 14.5 A 22 22 0 0 1 13.5 43.5"/>
      <path d="M 22 7 A 32 32 0 0 1 22 51"/><path d="M 30.5 -0.5 A 42 42 0 0 1 30.5 58.5"/>
    </g>
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#E6C275" stroke-width="1.2" opacity="0.18"/>
  </g>
</svg>'''

# 3. MoneyBack+
moneyback_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClip"><rect x="0" y="0" width="856" height="540" rx="34" ry="34"/></clipPath>
    <linearGradient id="skyBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#19A3DF"/><stop offset="50%" stop-color="#1598D4"/><stop offset="100%" stop-color="#0E85C2"/>
    </linearGradient>
    <radialGradient id="ambientGlow" cx="45%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#5CC8F7" stop-opacity="0.28"/><stop offset="65%" stop-color="#19A3DF" stop-opacity="0.06"/><stop offset="100%" stop-color="#0A6FA6" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0"/><stop offset="100%" stop-color="#063F63" stop-opacity="0.22"/>
    </radialGradient>
    <pattern id="diagonalStripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#0C78B3" stroke-width="2.6" opacity="0.45"/>
    </pattern>
    <linearGradient id="navyChevronGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#124585"/><stop offset="100%" stop-color="#0A336B"/>
    </linearGradient>
    <linearGradient id="redChevronGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EE2624"/><stop offset="100%" stop-color="#D41917"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect x="0" y="0" width="856" height="540" fill="url(#skyBaseGrad)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#diagonalStripes)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#ambientGlow)"/>
    <path d="M 358 175 Q 370 163 382 175 L 542 335 Q 554 347 542 359 L 408 493 Q 396 505 384 493 L 348 457 Q 336 445 348 433 L 434 347 L 312 225 Q 300 213 312 201 Z" fill="url(#navyChevronGrad)"/>
    <path d="M 656 47 Q 668 35 680 47 L 716 83 Q 728 95 716 107 L 630 193 L 752 315 Q 764 327 752 339 L 706 385 Q 694 397 682 385 L 522 225 Q 510 213 522 201 Z" fill="url(#redChevronGrad)"/>
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>
    <g transform="translate(768, 240)" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36"/><path d="M 14 14 A 22 22 0 0 1 14 44"/>
      <path d="M 23 6 A 32 32 0 0 1 23 52"/><path d="M 32 -2 A 42 42 0 0 1 32 60"/>
    </g>
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#8CE0FF" stroke-width="1.2" opacity="0.28"/>
  </g>
</svg>'''

# 4. Tata Neu Infinity (Vertical)
tata_neu_vert_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 856" width="540" height="856">
  <defs>
    <clipPath id="cardClip"><rect x="0" y="0" width="540" height="856" rx="34" ry="34"/></clipPath>
    <linearGradient id="purpleBaseGrad" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#1A0A33"/><stop offset="28%" stop-color="#2D1157"/><stop offset="62%" stop-color="#260D4B"/><stop offset="100%" stop-color="#17072E"/>
    </linearGradient>
    <linearGradient id="diagonalSheen" x1="100%" y1="12%" x2="0%" y2="88%">
      <stop offset="0%" stop-color="#7B3FE4" stop-opacity="0.38"/><stop offset="24%" stop-color="#4A1D8C" stop-opacity="0.12"/><stop offset="52%" stop-color="#6D32D6" stop-opacity="0.32"/><stop offset="78%" stop-color="#351269" stop-opacity="0.10"/><stop offset="100%" stop-color="#783CE0" stop-opacity="0.35"/>
    </linearGradient>
    <radialGradient id="centerGlow" cx="50%" cy="50%" r="52%">
      <stop offset="0%" stop-color="#6930C3" stop-opacity="0.36"/><stop offset="55%" stop-color="#3C1673" stop-opacity="0.14"/><stop offset="100%" stop-color="#17072E" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="65%" stop-color="#000000" stop-opacity="0"/><stop offset="100%" stop-color="#0B0318" stop-opacity="0.42"/>
    </radialGradient>
    <linearGradient id="emblemGrad" x1="20%" y1="15%" x2="80%" y2="85%">
      <stop offset="0%" stop-color="#9B5DF7"/><stop offset="50%" stop-color="#8944EB"/><stop offset="100%" stop-color="#7632DB"/>
    </linearGradient>
    <filter id="emblemShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="14" flood-color="#100424" flood-opacity="0.45"/>
    </filter>
  </defs>
  <g clip-path="url(#cardClip)">
    <rect x="0" y="0" width="540" height="856" fill="url(#purpleBaseGrad)"/>
    <rect x="0" y="0" width="540" height="856" fill="url(#diagonalSheen)"/>
    <rect x="0" y="0" width="540" height="856" fill="url(#centerGlow)"/>
    <g filter="url(#emblemShadow)">
      <path d="M 122 496 C 108 490, 108 470, 118 446 L 174 304 C 188 268, 232 272, 244 310 L 270 398 L 322 280 C 344 230, 412 232, 424 282 C 430 308, 420 338, 398 372 L 292 536 C 262 582, 204 574, 194 522 L 172 414 L 142 484 C 136 498, 129 500, 122 496 Z" fill="url(#emblemGrad)"/>
    </g>
    <rect x="0" y="0" width="540" height="856" fill="url(#vignette)"/>
    <g transform="translate(470, 112)" fill="none" stroke="#FFFFFF" stroke-width="4.6" stroke-linecap="round">
      <path d="M 4 18 A 10 10 0 0 1 4 30"/><path d="M 12 11 A 19 19 0 0 1 12 37"/>
      <path d="M 20 4 A 28 28 0 0 1 20 44"/><path d="M 28 -3 A 37 37 0 0 1 28 51"/>
    </g>
    <rect x="1" y="1" width="538" height="854" rx="33" ry="33" fill="none" stroke="#B784FF" stroke-width="1.2" opacity="0.22"/>
  </g>
</svg>'''

# 5. Tata Neu Infinity (Horizontal 90deg)
tata_neu_horiz_svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClip"><rect x="0" y="0" width="856" height="540" rx="34" ry="34"/></clipPath>
    <linearGradient id="purpleBaseGrad" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#1A0A33"/><stop offset="28%" stop-color="#2D1157"/><stop offset="62%" stop-color="#260D4B"/><stop offset="100%" stop-color="#17072E"/>
    </linearGradient>
    <linearGradient id="diagonalSheen" x1="100%" y1="12%" x2="0%" y2="88%">
      <stop offset="0%" stop-color="#7B3FE4" stop-opacity="0.38"/><stop offset="24%" stop-color="#4A1D8C" stop-opacity="0.12"/><stop offset="52%" stop-color="#6D32D6" stop-opacity="0.32"/><stop offset="78%" stop-color="#351269" stop-opacity="0.10"/><stop offset="100%" stop-color="#783CE0" stop-opacity="0.35"/>
    </linearGradient>
    <radialGradient id="centerGlow" cx="50%" cy="50%" r="52%">
      <stop offset="0%" stop-color="#6930C3" stop-opacity="0.36"/><stop offset="55%" stop-color="#3C1673" stop-opacity="0.14"/><stop offset="100%" stop-color="#17072E" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="65%" stop-color="#000000" stop-opacity="0"/><stop offset="100%" stop-color="#0B0318" stop-opacity="0.42"/>
    </radialGradient>
    <linearGradient id="emblemGrad" x1="20%" y1="15%" x2="80%" y2="85%">
      <stop offset="0%" stop-color="#9B5DF7"/><stop offset="50%" stop-color="#8944EB"/><stop offset="100%" stop-color="#7632DB"/>
    </linearGradient>
    <filter id="emblemShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="8" stdDeviation="14" flood-color="#100424" flood-opacity="0.45"/>
    </filter>
  </defs>
  <g clip-path="url(#cardClip)">
    <g transform="translate(856, 0) rotate(90)">
      <rect x="0" y="0" width="540" height="856" fill="url(#purpleBaseGrad)"/>
      <rect x="0" y="0" width="540" height="856" fill="url(#diagonalSheen)"/>
      <rect x="0" y="0" width="540" height="856" fill="url(#centerGlow)"/>
      <g filter="url(#emblemShadow)">
        <path d="M 122 496 C 108 490, 108 470, 118 446 L 174 304 C 188 268, 232 272, 244 310 L 270 398 L 322 280 C 344 230, 412 232, 424 282 C 430 308, 420 338, 398 372 L 292 536 C 262 582, 204 574, 194 522 L 172 414 L 142 484 C 136 498, 129 500, 122 496 Z" fill="url(#emblemGrad)"/>
      </g>
      <rect x="0" y="0" width="540" height="856" fill="url(#vignette)"/>
      <g transform="translate(470, 112)" fill="none" stroke="#FFFFFF" stroke-width="4.6" stroke-linecap="round">
        <path d="M 4 18 A 10 10 0 0 1 4 30"/><path d="M 12 11 A 19 19 0 0 1 12 37"/>
        <path d="M 20 4 A 28 28 0 0 1 20 44"/><path d="M 28 -3 A 37 37 0 0 1 28 51"/>
      </g>
    </g>
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#B784FF" stroke-width="1.2" opacity="0.22"/>
  </g>
</svg>'''

cards = {
    "01_Millennia_Theme": millennia_svg,
    "02_Regalia_Gold_Theme": regalia_svg,
    "03_MoneyBack_Plus_Theme": moneyback_svg,
    "04_Tata_Neu_Infinity_Vertical": tata_neu_vert_svg,
    "05_Tata_Neu_Infinity_Horizontal_90deg": tata_neu_horiz_svg,
}

# Save both .svg (photo/vector) and .txt (code) versions inside HDFC_Bank folder
for name, code in cards.items():
    svg_path = os.path.join(bank_folder, f"{name}.svg")
    txt_path = os.path.join(bank_folder, f"{name}_CODE.txt")
    with open(svg_path, "w", encoding="utf-8") as f:
        f.write(code)
    with open(txt_path, "w", encoding="utf-8") as f:
        f.write(code)

# Also include an HTML preview gallery inside the folder so you can view all SVGs + copy code in 1 click!
html_gallery = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Credit Card SVG Themes — HDFC Bank</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #0b0f19; color: #f8fafc; padding: 32px; max-width: 1100px; margin: auto; }
  h1 { font-size: 24px; margin-bottom: 6px; }
  p { color: #94a3b8; margin-bottom: 32px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 28px; }
  .card-box { background: #131a2a; border: 1px solid #1e293b; border-radius: 16px; padding: 20px; }
  .card-box h2 { font-size: 16px; margin: 0 0 14px; color: #e2e8f0; }
  .preview { display: flex; justify-content: center; align-items: center; background: #090d16; padding: 16px; border-radius: 12px; margin-bottom: 14px; }
  .preview img { max-width: 100%; max-height: 280px; border-radius: 12px; }
  textarea { width: 100%; height: 110px; background: #090d16; color: #93c5fd; border: 1px solid #1e293b; border-radius: 8px; padding: 10px; font-family: monospace; font-size: 11px; resize: vertical; box-sizing: border-box; }
</style>
</head>
<body>
  <h1>Credit Card SVG Themes — HDFC Bank</h1>
  <p>Clean, chip-free, text-free vector card skins (.svg + raw XML code).</p>
  <div class="grid">
'''

for name, code in cards.items():
    html_gallery += f'''
    <div class="card-box">
      <h2>{name.replace("_", " ")}</h2>
      <div class="preview"><img src="{name}.svg" alt="{name}"></div>
      <textarea readonly>{code}</textarea>
    </div>
'''

html_gallery += '''
  </div>
</body>
</html>'''

with open(os.path.join(bank_folder, "Preview_All_Cards.html"), "w", encoding="utf-8") as f:
    f.write(html_gallery)

# Zip the entire folder for download
zip_filename = "Credit_Card_SVG_Themes.zip"
with zipfile.ZipFile(zip_filename, "w", zipfile.ZIP_DEFLATED) as zf:
    for root, dirs, files in os.walk(base_folder):
        for file in files:
            full_path = os.path.join(root, file)
            rel_path = os.path.relpath(full_path, ".")
            zf.write(full_path, rel_path)

print("Created Credit_Card_SVG_Themes.zip successfully!")
tata neu vertical - svg_vert = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 856" width="540" height="856">
  <defs>
    <!-- Vertical Card Base Rounded Clip -->
    <clipPath id="cardClip">
      <rect x="0" y="0" width="540" height="856" rx="34" ry="34"/>
    </clipPath>

    <!-- Base Vibrant Sky-Blue to Deep Violet Diagonal Gradient -->
    <linearGradient id="neuPlusBaseGrad" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#22A4F0"/>
      <stop offset="32%" stop-color="#357CE3"/>
      <stop offset="68%" stop-color="#4A36A8"/>
      <stop offset="100%" stop-color="#321B78"/>
    </linearGradient>

    <!-- Upper-Right Deep Violet Corner Shadow -->
    <radialGradient id="topRightViolet" cx="85%" cy="8%" r="55%">
      <stop offset="0%" stop-color="#3B1A82" stop-opacity="0.92"/>
      <stop offset="60%" stop-color="#49279C" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#357CE3" stop-opacity="0"/>
    </radialGradient>

    <!-- Left-Center Translucent Cobalt-Violet Wave Ribbon -->
    <linearGradient id="leftWaveGrad" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#2952BA" stop-opacity="0.72"/>
      <stop offset="48%" stop-color="#4E2B9E" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#3D1F85" stop-opacity="0.95"/>
    </linearGradient>

    <!-- Right-Side Glowing Cyan-Aqua Ribbon Sweep -->
    <linearGradient id="rightCyanRibbonGrad" x1="75%" y1="5%" x2="25%" y2="95%">
      <stop offset="0%" stop-color="#60D5FF"/>
      <stop offset="22%" stop-color="#87ECFF"/>
      <stop offset="52%" stop-color="#38B2F6"/>
      <stop offset="82%" stop-color="#288CE6"/>
      <stop offset="100%" stop-color="#3662CF"/>
    </linearGradient>

    <!-- Bottom-Left Sharp Cyan-Teal Geometric Peak -->
    <linearGradient id="bottomLeftPeakGrad" x1="30%" y1="10%" x2="70%" y2="95%">
      <stop offset="0%" stop-color="#6FE3FF"/>
      <stop offset="45%" stop-color="#2BB5F7"/>
      <stop offset="100%" stop-color="#1E8EE0"/>
    </linearGradient>

    <!-- Soft Specular Highlight Overlay -->
    <radialGradient id="cyanHighlight" cx="76%" cy="22%" r="36%">
      <stop offset="0%" stop-color="#B8F7FF" stop-opacity="0.55"/>
      <stop offset="65%" stop-color="#5CE1FF" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#22A4F0" stop-opacity="0"/>
    </radialGradient>

    <!-- Subtle Edge Vignette -->
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#140A3D" stop-opacity="0.28"/>
    </radialGradient>
  </defs>

  <!-- Main Vertical Card Container -->
  <g clip-path="url(#cardClip)">
    <!-- 1. Base Sky-Blue to Violet Background -->
    <rect x="0" y="0" width="540" height="856" fill="url(#neuPlusBaseGrad)"/>

    <!-- 2. Top-Right Deep Purple Corner Wash -->
    <rect x="0" y="0" width="540" height="856" fill="url(#topRightViolet)"/>

    <!-- 3. Large Swooping Ribbon "N" Wave (Left Arch + Diagonal Bridge + Right Cyan Sweep) -->
    <path d="M -20 430
             L 38 225
             C 56 162, 134 162, 156 225
             L 270 545
             L 392 140
             C 414 68, 488 22, 560 22
             L 560 876
             L 190 876
             L 110 620
             L -20 620 Z"
          fill="url(#leftWaveGrad)"/>

    <!-- 4. Bright Cyan-Blue Right Wing Sweeping from Top-Right Down-Left -->
    <path d="M 555 24
             C 472 24, 412 72, 386 154
             L 254 576
             L 172 876
             L 555 876 Z"
          fill="url(#rightCyanRibbonGrad)"/>

    <!-- 5. Crisp Bottom-Left Cyan Triangular Peak Cutting Upward -->
    <polygon points="-10,866 112,482 228,866" fill="url(#bottomLeftPeakGrad)"/>

    <!-- Subtle Diagonal Rim Highlight Along Left Edge of Peak -->
    <line x1="-10" y1="866" x2="112" y2="482" stroke="#9DF0FF" stroke-width="1.8" opacity="0.55"/>

    <!-- 6. Luminous Cyan Glow near Top-Right Curve -->
    <rect x="0" y="0" width="540" height="856" fill="url(#cyanHighlight)"/>

    <!-- 7. Subtle Edge Vignette -->
    <rect x="0" y="0" width="540" height="856" fill="url(#vignette)"/>

    <!-- 8. Contactless NFC Symbol (Crisp White at Top-Right, Exact Placement) -->
    <g transform="translate(470, 112)" fill="none" stroke="#FFFFFF" stroke-width="4.6" stroke-linecap="round">
      <path d="M 4 18 A 10 10 0 0 1 4 30"/>
      <path d="M 12 11 A 19 19 0 0 1 12 37"/>
      <path d="M 20 4 A 28 28 0 0 1 20 44"/>
      <path d="M 28 -3 A 37 37 0 0 1 28 51"/>
    </g>

    <!-- Subtle Inner Glass Rim Border -->
    <rect x="1" y="1" width="538" height="854" rx="33" ry="33" fill="none" stroke="#9CEBFF" stroke-width="1.2" opacity="0.28"/>
  </g>
</svg>'''

svg_horiz = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClipH">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34"/>
    </clipPath>
    <linearGradient id="neuPlusBaseGrad" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#22A4F0"/>
      <stop offset="32%" stop-color="#357CE3"/>
      <stop offset="68%" stop-color="#4A36A8"/>
      <stop offset="100%" stop-color="#321B78"/>
    </linearGradient>
    <radialGradient id="topRightViolet" cx="85%" cy="8%" r="55%">
      <stop offset="0%" stop-color="#3B1A82" stop-opacity="0.92"/>
      <stop offset="60%" stop-color="#49279C" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#357CE3" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="leftWaveGrad" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#2952BA" stop-opacity="0.72"/>
      <stop offset="48%" stop-color="#4E2B9E" stop-opacity="0.88"/>
      <stop offset="100%" stop-color="#3D1F85" stop-opacity="0.95"/>
    </linearGradient>
    <linearGradient id="rightCyanRibbonGrad" x1="75%" y1="5%" x2="25%" y2="95%">
      <stop offset="0%" stop-color="#60D5FF"/>
      <stop offset="22%" stop-color="#87ECFF"/>
      <stop offset="52%" stop-color="#38B2F6"/>
      <stop offset="82%" stop-color="#288CE6"/>
      <stop offset="100%" stop-color="#3662CF"/>
    </linearGradient>
    <linearGradient id="bottomLeftPeakGrad" x1="30%" y1="10%" x2="70%" y2="95%">
      <stop offset="0%" stop-color="#6FE3FF"/>
      <stop offset="45%" stop-color="#2BB5F7"/>
      <stop offset="100%" stop-color="#1E8EE0"/>
    </linearGradient>
    <radialGradient id="cyanHighlight" cx="76%" cy="22%" r="36%">
      <stop offset="0%" stop-color="#B8F7FF" stop-opacity="0.55"/>
      <stop offset="65%" stop-color="#5CE1FF" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#22A4F0" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#140A3D" stop-opacity="0.28"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClipH)">
    <g transform="translate(856, 0) rotate(90)">
      <rect x="0" y="0" width="540" height="856" fill="url(#neuPlusBaseGrad)"/>
      <rect x="0" y="0" width="540" height="856" fill="url(#topRightViolet)"/>
      <path d="M -20 430 L 38 225 C 56 162, 134 162, 156 225 L 270 545 L 392 140 C 414 68, 488 22, 560 22 L 560 876 L 190 876 L 110 620 L -20 620 Z" fill="url(#leftWaveGrad)"/>
      <path d="M 555 24 C 472 24, 412 72, 386 154 L 254 576 L 172 876 L 555 876 Z" fill="url(#rightCyanRibbonGrad)"/>
      <polygon points="-10,866 112,482 228,866" fill="url(#bottomLeftPeakGrad)"/>
      <line x1="-10" y1="866" x2="112" y2="482" stroke="#9DF0FF" stroke-width="1.8" opacity="0.55"/>
      <rect x="0" y="0" width="540" height="856" fill="url(#cyanHighlight)"/>
      <rect x="0" y="0" width="540" height="856" fill="url(#vignette)"/>
      <g transform="translate(470, 112)" fill="none" stroke="#FFFFFF" stroke-width="4.6" stroke-linecap="round">
        <path d="M 4 18 A 10 10 0 0 1 4 30"/>
        <path d="M 12 11 A 19 19 0 0 1 12 37"/>
        <path d="M 20 4 A 28 28 0 0 1 20 44"/>
        <path d="M 28 -3 A 37 37 0 0 1 28 51"/>
      </g>
    </g>
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#9CEBFF" stroke-width="1.2" opacity="0.28"/>
  </g>
</svg>'''

with open("06_Tata_Neu_Plus_Vertical.svg", "w", encoding="utf-8") as f:
    f.write(svg_vert)

with open("07_Tata_Neu_Plus_Horizontal_90deg.svg", "w", encoding="utf-8") as f:
    f.write(svg_horiz)

print("Saved both vertical and 90-deg horizontal Tata Neu Plus SVGs!")
hdfc infinia -
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34" />
    </clipPath>

    
    <linearGradient id="obsidianBase" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#111318" />
      <stop offset="50%" stop-color="#0C0E12" />
      <stop offset="100%" stop-color="#080A0D" />
    </linearGradient>

    
    <linearGradient id="leftBandGrad" x1="0%" y1="45%" x2="100%" y2="55%">
      <stop offset="0%" stop-color="#1962A8" />
      <stop offset="22%" stop-color="#11467E" />
      <stop offset="68%" stop-color="#0C2D54" />
      <stop offset="100%" stop-color="#091D38" />
    </linearGradient>

    
    <linearGradient id="topLeftDarkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0E14" />
      <stop offset="70%" stop-color="#0E1522" />
      <stop offset="100%" stop-color="#122138" />
    </linearGradient>

    
    <linearGradient id="topValleyGrad" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#0A0E15" />
      <stop offset="65%" stop-color="#0D1624" />
      <stop offset="100%" stop-color="#12243D" />
    </linearGradient>

    
    <linearGradient id="topRightBladeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#123C6E" />
      <stop offset="55%" stop-color="#1A5494" />
      <stop offset="100%" stop-color="#2D78C4" />
    </linearGradient>

    
    <linearGradient id="upperRightWedgeGrad" x1="0%" y1="30%" x2="100%" y2="70%">
      <stop offset="0%" stop-color="#0D315E" />
      <stop offset="55%" stop-color="#11457D" />
      <stop offset="100%" stop-color="#165699" />
    </linearGradient>

    
    <linearGradient id="midRightShadowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#152B52" />
      <stop offset="55%" stop-color="#0E1C36" />
      <stop offset="100%" stop-color="#0A111F" />
    </linearGradient>

    
    <linearGradient id="centerMainSapphireGrad" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#183D70" />
      <stop offset="35%" stop-color="#143563" />
      <stop offset="72%" stop-color="#09234A" />
      <stop offset="100%" stop-color="#0D1C33" />
    </linearGradient>

    
    <linearGradient id="lowerCenterNavyGrad" x1="30%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#0B2242" />
      <stop offset="55%" stop-color="#102E54" />
      <stop offset="100%" stop-color="#183D6B" />
    </linearGradient>

    
    <linearGradient id="lowerRightBladeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#133866" />
      <stop offset="50%" stop-color="#1B508F" />
      <stop offset="100%" stop-color="#296BB8" />
    </linearGradient>

    
    <linearGradient id="ridgeBrightTopRight" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3B7CC4" stop-opacity="0.35" />
      <stop offset="50%" stop-color="#89BFEF" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#D6ECFF" stop-opacity="0.95" />
    </linearGradient>

    <linearGradient id="ridgeBrightLeft" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#75B5F0" stop-opacity="0.82" />
      <stop offset="55%" stop-color="#4588C7" stop-opacity="0.65" />
      <stop offset="100%" stop-color="#28588A" stop-opacity="0.35" />
    </linearGradient>

    <linearGradient id="ridgeBrightBottomRight" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#5AA0E0" stop-opacity="0.78" />
      <stop offset="55%" stop-color="#336BA8" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#18365C" stop-opacity="0.25" />
    </linearGradient>

    
    <pattern id="brushedMetal" width="4" height="4" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="4" y2="0" stroke="#FFFFFF" stroke-width="0.45" opacity="0.02" />
      <line x1="0" y1="2" x2="4" y2="2" stroke="#000000" stroke-width="0.45" opacity="0.035" />
    </pattern>

    
    <linearGradient id="nfcSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D8DEE8" />
      <stop offset="50%" stop-color="#A8B1BF" />
      <stop offset="100%" stop-color="#7D8694" />
    </linearGradient>
  </defs>

  
  <g clip-path="url(#cardClip)">
    
    <rect x="0" y="0" width="856" height="540" fill="url(#obsidianBase)" />

    
    <polygon points="0,0 282,0 282,540 232,540 0,75" fill="url(#leftBandGrad)" />

    
    <polygon points="0,75 232,540 0,540" fill="url(#obsidianBase)" />

    
    <polygon points="0,0 282,0 282,72 0,108" fill="url(#topLeftDarkGrad)" />

    
    <polygon points="282,72 390,94 695,212 732,332 372,540 282,540" fill="url(#centerMainSapphireGrad)" />

    
    <polygon points="282,0 792,0 390,94 282,72" fill="url(#topValleyGrad)" />

    
    <polygon points="390,94 792,0 856,0 856,82" fill="url(#topRightBladeGrad)" />

    
    <polygon points="390,94 856,82 856,168" fill="url(#upperRightWedgeGrad)" />

    
    <polygon points="390,94 856,168 856,282 695,212" fill="url(#midRightShadowGrad)" />

    
    <polygon points="695,212 856,282 732,332" fill="url(#obsidianBase)" />

    
    <polygon points="372,540 732,332 515,540" fill="url(#lowerCenterNavyGrad)" />

    
    <polygon points="515,540 732,332 856,282 856,338 565,540" fill="url(#lowerRightBladeGrad)" />

    
    <polygon points="565,540 856,338 856,540" fill="url(#obsidianBase)" />

    
    <line x1="0" y1="75" x2="232" y2="540" stroke="url(#ridgeBrightLeft)" stroke-width="2.2" />
    <line x1="282" y1="0" x2="282" y2="540" stroke="#22528C" stroke-width="1.1" opacity="0.4" />
    <line x1="390" y1="94" x2="792" y2="0" stroke="url(#ridgeBrightTopRight)" stroke-width="2.4" />
    <line x1="390" y1="94" x2="856" y2="82" stroke="#4686CC" stroke-width="1.1" opacity="0.45" />
    <line x1="390" y1="94" x2="856" y2="168" stroke="#3670B0" stroke-width="1.2" opacity="0.48" />
    <line x1="390" y1="94" x2="695" y2="212" stroke="#2C5E96" stroke-width="1.1" opacity="0.4" />
    <line x1="372" y1="540" x2="732" y2="332" stroke="#3D78B8" stroke-width="1.2" opacity="0.45" />
    <line x1="515" y1="540" x2="856" y2="282" stroke="url(#ridgeBrightBottomRight)" stroke-width="1.8" />

    
    <g transform="translate(768, 224)" fill="none" stroke="url(#nfcSilverGrad)" stroke-width="4.8" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36" />
      <path d="M 13.5 14.5 A 22 22 0 0 1 13.5 43.5" />
      <path d="M 22 7 A 32 32 0 0 1 22 51" />
      <path d="M 30.5 -0.5 A 42 42 0 0 1 30.5 58.5" />
    </g>

    
    <rect x="0" y="0" width="856" height="540" fill="url(#brushedMetal)" />

    
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#75A8E0" stroke-width="1.4" opacity="0.24" />
  </g>
</svg>

hdfc diners club card-attached image make svg for that
10 diners club 
import os
from PIL import Image
import numpy as np
import cv2

# Find the newly uploaded image (image_0e78b1.jpg)
valid_imgs = []
for f in sorted([f for f in os.listdir(".") if f.startswith("input_file_")], key=lambda x: os.path.getmtime(x)):
    try:
        im = Image.open(f)
        valid_imgs.append((f, im.size))
    except Exception:
        pass
print("Valid images:", valid_imgs)

latest = valid_imgs[-1][0]
img = Image.open(latest).convert("RGB")
card = img.resize((856, 540), Image.Resampling.LANCZOS)
card_arr = np.array(card)

r_ch = card_arr[:, :, 0].astype(np.float32)
g_ch = card_arr[:, :, 1].astype(np.float32)
sat_diff = r_ch - g_ch

# Check sat_diff values in ocean vs continents in image_0e78b1.jpg
print("Ocean (300, 440):", sat_diff[440, 300], "Africa (390, 420):", sat_diff[420, 390], "Asia (560, 340):", sat_diff[340, 560], "N.America (140, 330):", sat_diff[330, 140])

# Strictly clip the continents inside the curved globe dome so Asia never spills past the globe horizon!
raw_mask = np.zeros((540, 856), dtype=np.uint8)
for y in range(218, 540):
    for x in range(0, 856):
        # Exact globe horizon curve: peaks at y=220 at x=345, curves down to y=292 at x=0 and y=382 at x=856
        if x < 345:
            hy = 220 + 72 * (((345 - x) / 345.0) ** 2.05)
        else:
            hy = 220 + 162 * (((x - 345) / 511.0) ** 1.95)
        # Keep a strict 6px margin inside the globe horizon so continents stay 100% inside the globe!
        if y < hy + 6:
            continue
        if sat_diff[y, x] >= 46.0:
            raw_mask[y, x] = 255

# Remove thin meridian lines via morphological opening
k_open = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
clean_mask = cv2.morphologyEx(raw_mask, cv2.MORPH_OPEN, k_open, iterations=1)

# Smooth edges slightly with Gaussian blur + threshold
blurred = cv2.GaussianBlur(clean_mask, (5, 5), 0)
_, smooth_mask = cv2.threshold(blurred, 118, 255, cv2.THRESH_BINARY)

contours, _ = cv2.findContours(smooth_mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
path_parts = []
for cnt in contours:
    area = cv2.contourArea(cnt)
    if area < 25:
        continue
    approx = cv2.approxPolyDP(cnt, 1.1, True)
    if len(approx) >= 3:
        pts = approx.reshape(-1, 2)
        d_cmds = []
        n = len(pts)
        for i in range(n):
            p0 = pts[i]
            p1 = pts[(i + 1) % n]
            mid_x = (p0[0] + p1[0]) / 2.0
            mid_y = (p0[1] + p1[1]) / 2.0
            if i == 0:
                prev = pts[-1]
                start_x = (prev[0] + p0[0]) / 2.0
                start_y = (prev[1] + p0[1]) / 2.0
                d_cmds.append(f"M {start_x:.1f} {start_y:.1f}")
            d_cmds.append(f"Q {p0[0]} {p0[1]} {mid_x:.1f} {mid_y:.1f}")
        d_cmds.append("Z")
        path_parts.append(" ".join(d_cmds))

exact_continents_d = " ".join(path_parts)
print(f"Vectorized {len(path_parts)} clean world-clipped continent paths!")

svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <!-- Card Base Rounded Clip -->
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34"/>
    </clipPath>

    <!-- Upper Card Satin Burgundy-Plum Metallic Gradient -->
    <linearGradient id="upperPlumGrad" x1="0%" y1="0%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#3E1F36"/>
      <stop offset="42%" stop-color="#582E4D"/>
      <stop offset="78%" stop-color="#4A2540"/>
      <stop offset="100%" stop-color="#33172B"/>
    </linearGradient>

    <!-- Top-Left Subtle Diagonal Satin Light Sheen -->
    <linearGradient id="leftLightBeamGrad" x1="0%" y1="0%" x2="100%" y2="80%">
      <stop offset="0%" stop-color="#4B2641"/>
      <stop offset="50%" stop-color="#6A385C"/>
      <stop offset="100%" stop-color="#4B2641"/>
    </linearGradient>

    <!-- Globe Dome Base Gradient (Deep Aubergine-Plum Ocean) -->
    <radialGradient id="globePlumOceanGrad" cx="40%" cy="15%" r="68%">
      <stop offset="0%" stop-color="#3B1D33"/>
      <stop offset="26%" stop-color="#291223"/>
      <stop offset="68%" stop-color="#1E0C19"/>
      <stop offset="100%" stop-color="#140711"/>
    </radialGradient>

    <!-- Strict Globe Horizon Clip Path (Keeps All Continents 100% Inside the World Dome) -->
    <clipPath id="globeClip">
      <path d="M -20 296 Q 345 144 876 386 L 876 560 L -20 560 Z"/>
    </clipPath>

    <!-- Exact Vectorized Continents Mauve-Burgundy Fill -->
    <linearGradient id="continentPlumGrad" x1="25%" y1="10%" x2="75%" y2="90%">
      <stop offset="0%" stop-color="#7D416B" stop-opacity="0.95"/>
      <stop offset="48%" stop-color="#6B355B" stop-opacity="0.90"/>
      <stop offset="100%" stop-color="#522645" stop-opacity="0.84"/>
    </linearGradient>

    <!-- Subtle Embossed 3D Relief Beneath Continents -->
    <filter id="continentRelief" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="1.5" dy="2.5" stdDeviation="2.0" flood-color="#12050E" flood-opacity="0.52"/>
    </filter>

    <!-- Longitude Wireframe Arc Gradient (Soft Rose-Silver) -->
    <linearGradient id="meridianPlumGrad" x1="35%" y1="0%" x2="65%" y2="100%">
      <stop offset="0%" stop-color="#B08FA6" stop-opacity="0.72"/>
      <stop offset="48%" stop-color="#96748B" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#6B4D62" stop-opacity="0.42"/>
    </linearGradient>

    <!-- Brushed Metal Micro-Grain Texture -->
    <pattern id="brushedMetal" width="4" height="4" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="4" y2="0" stroke="#FFFFFF" stroke-width="0.45" opacity="0.025"/>
      <line x1="0" y1="2" x2="4" y2="2" stroke="#000000" stroke-width="0.45" opacity="0.045"/>
    </pattern>

    <!-- Crisp White-Silver Contactless NFC Gradient -->
    <linearGradient id="nfcSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F7F4F6"/>
      <stop offset="50%" stop-color="#DFD7DD"/>
      <stop offset="100%" stop-color="#B8ACB5"/>
    </linearGradient>

    <!-- Subtle Edge Vignette -->
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="66%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#12060F" stop-opacity="0.40"/>
    </radialGradient>
  </defs>

  <!-- Main Card Container -->
  <g clip-path="url(#cardClip)">
    <!-- 1. Base Upper Satin Burgundy-Plum -->
    <rect x="0" y="0" width="856" height="540" fill="url(#upperPlumGrad)"/>

    <!-- 2. Top-Left Diagonal Light Sheen -->
    <polygon points="0,0 198,0 345,218 0,292" fill="url(#leftLightBeamGrad)"/>

    <!-- 3. Curved Aubergine Globe Dome (Strictly Clipped) -->
    <g clip-path="url(#globeClip)">
      <!-- Deep Aubergine Ocean Sphere -->
      <rect x="0" y="185" width="856" height="355" fill="url(#globePlumOceanGrad)"/>

      <!-- Pixel-Exact Smooth Vectorized Continents & Islands (Strictly Inside World Dome) -->
      <path d="{exact_continents_d}" fill="url(#continentPlumGrad)" fill-rule="evenodd" filter="url(#continentRelief)"/>

      <!-- 9 Crisp Rose-Silver Longitude Wireframe Arcs Radiating from Pole Hub (345, 220) -->
      <g fill="none" stroke="url(#meridianPlumGrad)" stroke-width="1.9" stroke-linecap="round">
        <path d="M 345 220 C 222 232, 98 264, -10 320"/>
        <path d="M 345 220 C 240 250, 124 342, 26 542"/>
        <path d="M 345 220 C 276 272, 214 388, 174 542"/>
        <path d="M 345 220 C 322 294, 308 414, 304 542"/>
        <path d="M 345 220 C 368 298, 394 416, 416 542"/>
        <path d="M 345 220 C 412 288, 482 404, 536 542"/>
        <path d="M 345 220 C 456 278, 575 388, 666 542"/>
        <path d="M 345 220 C 502 268, 662 368, 798 542"/>
        <path d="M 345 220 C 535 254, 715 324, 868 448"/>
      </g>
    </g>

    <!-- Crisp Horizon Rim Edge -->
    <path d="M -20 296 Q 345 144 876 386" fill="none" stroke="#96748B" stroke-width="1.4" opacity="0.48"/>

    <!-- 4. Contactless NFC Symbol -->
    <g transform="translate(768, 228)" fill="none" stroke="url(#nfcSilverGrad)" stroke-width="4.8" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36"/>
      <path d="M 13.5 14.5 A 22 22 0 0 1 13.5 43.5"/>
      <path d="M 22 7 A 32 32 0 0 1 22 51"/>
      <path d="M 30.5 -0.5 A 42 42 0 0 1 30.5 58.5"/>
    </g>

    <!-- 5. Fine Brushed Metal Surface Grain -->
    <rect x="0" y="0" width="856" height="540" fill="url(#brushedMetal)"/>

    <!-- 6. Subtle Edge Vignette -->
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)"/>

    <!-- 7. Subtle Metallic Edge Rim Border -->
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#B88FA9" stroke-width="1.4" opacity="0.24"/>
  </g>
</svg>'''

with open("10_Diners_Club_Privilege_Theme.svg", "w", encoding="utf-8") as f:
    f.write(svg_content)

print("Saved world-clipped 10_Diners_Club_Privilege_Theme.svg successfully!")
indian oil goldsplash - <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34" />
    </clipPath>

    
    <linearGradient id="amberBaseGrad" x1="0%" y1="30%" x2="100%" y2="70%">
      <stop offset="0%" stop-color="#8F5516" />
      <stop offset="22%" stop-color="#C8812D" />
      <stop offset="48%" stop-color="#F2C88D" />
      <stop offset="76%" stop-color="#EBA84D" />
      <stop offset="100%" stop-color="#DC9236" />
    </linearGradient>

    
    <radialGradient id="centerGlow" cx="48%" cy="46%" r="55%">
      <stop offset="0%" stop-color="#FFF0D6" stop-opacity="0.72" />
      <stop offset="52%" stop-color="#F6CE95" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#B87122" stop-opacity="0" />
    </radialGradient>

    
    <linearGradient id="oilRibbonBody" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#F6C862" />
      <stop offset="28%" stop-color="#FCE49C" />
      <stop offset="52%" stop-color="#D98B1E" />
      <stop offset="78%" stop-color="#FFF2C2" />
      <stop offset="100%" stop-color="#B86B0E" />
    </linearGradient>

    
    <linearGradient id="oilDeepAmber" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#9A5308" />
      <stop offset="45%" stop-color="#C97714" />
      <stop offset="75%" stop-color="#F2B84B" />
      <stop offset="100%" stop-color="#874505" />
    </linearGradient>

    
    <linearGradient id="oilSpecularRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="42%" stop-color="#FFF6D6" />
      <stop offset="75%" stop-color="#FFE08C" />
      <stop offset="100%" stop-color="#FFFFFF" />
    </linearGradient>

    
    <radialGradient id="dropletFill" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#FFF9E6" stop-opacity="0.92" />
      <stop offset="45%" stop-color="#F7C763" stop-opacity="0.78" />
      <stop offset="82%" stop-color="#B86910" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#7D4106" stop-opacity="0.95" />
    </radialGradient>

    
    <filter id="oilShadow" x="-10%" y="-10%" width="125%" height="125%">
      <feDropShadow dx="-4" dy="6" stdDeviation="6" flood-color="#7A3F06" flood-opacity="0.32" />
    </filter>

    
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#5C3107" stop-opacity="0.28" />
    </radialGradient>
  </defs>

  
  <g clip-path="url(#cardClip)">
    
    <rect x="0" y="0" width="856" height="540" fill="url(#amberBaseGrad)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#centerGlow)" />

    
    <g filter="url(#oilShadow)">
      
      <path d="M 244 -6 C 214 28, 198 76, 206 118 C 212 146, 224 162, 232 164 C 235 150, 228 128, 224 102 C 220 68, 236 26, 266 -6 Z" fill="url(#oilDeepAmber)" />
      <path d="M 248 -4 C 222 28, 208 74, 215 114 C 219 136, 226 150, 230 156" fill="none" stroke="url(#oilSpecularRim)" stroke-width="2.6" stroke-linecap="round" />

      
      <path d="M 332 -8 C 324 12, 314 28, 304 42 C 296 52, 302 62, 312 52 C 324 40, 336 28, 346 42 C 368 74, 412 114, 464 162 C 518 212, 558 274, 566 346 C 574 418, 532 486, 386 546 L 612 546 C 656 482, 672 406, 654 328 C 636 250, 578 184, 512 132 C 456 88, 418 42, 412 -8 Z" fill="url(#oilRibbonBody)" />

      
      <path d="M 358 -6 C 364 36, 404 84, 468 138 C 534 194, 588 262, 596 344 C 604 422, 566 492, 468 546 L 548 546 C 612 484, 636 412, 622 336 C 608 260, 554 194, 492 142 C 432 92, 396 42, 392 -6 Z" fill="url(#oilDeepAmber)" opacity="0.82" />

      
      <path d="M 488 184 C 536 234, 566 294, 566 356 C 566 422, 524 486, 414 546 L 454 546 C 548 486, 584 420, 582 354 C 580 292, 546 232, 488 184 Z" fill="url(#oilSpecularRim)" opacity="0.85" />

      
      <path d="M 346 24 C 378 68, 434 118, 492 168 C 552 220, 594 282, 598 354 C 602 424, 566 488, 476 542" fill="none" stroke="url(#oilSpecularRim)" stroke-width="5.5" stroke-linecap="round" opacity="0.9" />
      <path d="M 398 -4 C 406 42, 446 92, 506 142 C 568 194, 624 260, 638 336 C 652 412, 632 482, 584 542" fill="none" stroke="url(#oilSpecularRim)" stroke-width="4.2" stroke-linecap="round" opacity="0.88" />
      <path d="M 382 -4 C 388 38, 424 84, 478 130" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.85" />

      
      <g>
        <path d="M 222 168 C 242 178, 276 188, 284 206 C 290 220, 274 230, 260 222 C 246 214, 234 190, 222 168 Z" fill="url(#dropletFill)" stroke="#9E560A" stroke-width="1.2" />
        <path d="M 244 186 C 258 192, 272 200, 276 210" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.92" />
      </g>

      
      <g>
        <path d="M 234 242 C 248 252, 264 268, 262 284 C 260 296, 244 296, 240 284 C 236 272, 236 256, 234 242 Z" fill="url(#dropletFill)" stroke="#9E560A" stroke-width="1.2" />
        <path d="M 246 258 C 254 266, 256 276, 254 284" fill="none" stroke="#FFFFFF" stroke-width="2.0" stroke-linecap="round" opacity="0.9" />
      </g>

      
      <g>
        <ellipse cx="427" cy="224" rx="10" ry="7.5" transform="rotate(-24 427 224)" fill="url(#dropletFill)" stroke="#8F4C08" stroke-width="1.2" />
        <circle cx="424" cy="222" r="2.2" fill="#FFFFFF" opacity="0.92" />
      </g>

      
      <g>
        <ellipse cx="463" cy="189" rx="10" ry="6.5" transform="rotate(32 463 189)" fill="url(#dropletFill)" stroke="#8F4C08" stroke-width="1.1" />
        <circle cx="461" cy="187" r="2.0" fill="#FFFFFF" opacity="0.9" />
      </g>

      
      <g fill="#B5670E" opacity="0.65">
        <circle cx="456" cy="242" r="2.0" />
        <circle cx="468" cy="258" r="1.6" />
        <circle cx="462" cy="276" r="2.2" />
        <circle cx="476" cy="288" r="1.5" />
        <circle cx="472" cy="308" r="2.0" />
        <circle cx="484" cy="322" r="1.6" />
        <circle cx="480" cy="342" r="1.8" />
      </g>
    </g>

    
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)" />

    
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#FFE2A8" stroke-width="1.4" opacity="0.32" />
  </g>
</svg>
freedon card -<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34" />
    </clipPath>

    
    <linearGradient id="freedomBlueGrad" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#00569E" />
      <stop offset="48%" stop-color="#0062AC" />
      <stop offset="100%" stop-color="#00559B" />
    </linearGradient>

    
    <radialGradient id="ambientGlow" cx="48%" cy="42%" r="60%">
      <stop offset="0%" stop-color="#1982D6" stop-opacity="0.22" />
      <stop offset="65%" stop-color="#0062AC" stop-opacity="0.06" />
      <stop offset="100%" stop-color="#003E75" stop-opacity="0" />
    </radialGradient>

    
    <pattern id="wavyLines" width="120" height="22" patternUnits="userSpaceOnUse">
      <path d="M 0 11 Q 30 5, 60 11 T 120 11" fill="none" stroke="#004885" stroke-width="1.4" opacity="0.52" />
      <path d="M 0 22 Q 30 16, 60 22 T 120 22" fill="none" stroke="#004885" stroke-width="1.4" opacity="0.52" />
      <path d="M 0 0 Q 30 -6, 60 0 T 120 0" fill="none" stroke="#004885" stroke-width="1.4" opacity="0.52" />
    </pattern>

    
    <linearGradient id="crimsonChevronGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#E61C24" />
      <stop offset="55%" stop-color="#DA141C" />
      <stop offset="100%" stop-color="#C41017" />
    </linearGradient>

    
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#00294D" stop-opacity="0.25" />
    </radialGradient>
  </defs>

  
  <g clip-path="url(#cardClip)">
    
    <rect x="0" y="0" width="856" height="540" fill="url(#freedomBlueGrad)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#wavyLines)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#ambientGlow)" />

    
    <polygon points="394,127 536,268 394,409 338,353 423,268 338,183" fill="url(#crimsonChevronGrad)" />

    
    <g transform="translate(768, 240)" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36" />
      <path d="M 14 14 A 22 22 0 0 1 14 44" />
      <path d="M 23 6 A 32 32 0 0 1 23 52" />
      <path d="M 32 -2 A 42 42 0 0 1 32 60" />
    </g>

    
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)" />

    
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#5CB4FA" stroke-width="1.2" opacity="0.26" />
  </g>
</svg>
hdfc pixel yellow - <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClipH"><rect x="0" y="0" width="856" height="540" rx="34" ry="34" /></clipPath>
    <linearGradient id="baseGradH" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#F8F226" />
      <stop offset="52%" stop-color="#F7F020" />
      <stop offset="100%" stop-color="#EFE614" />
    </linearGradient>
    <linearGradient id="satinBandH" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#FFF966" stop-opacity="0" />
      <stop offset="38%" stop-color="#FFF966" stop-opacity="0.24" />
      <stop offset="62%" stop-color="#FFF966" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#FFF966" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="vignetteH" cx="50%" cy="50%" r="74%">
      <stop offset="70%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.08" />
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClipH)">
    <rect x="0" y="0" width="856" height="540" fill="url(#baseGradH)" />
    <rect x="0" y="0" width="856" height="540" fill="url(#satinBandH)" />
    <g transform="translate(762, 241)" fill="none" stroke="#111111" stroke-width="5.6" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36" /><path d="M 14 14 A 22 22 0 0 1 14 44" />
      <path d="M 23 6 A 32 32 0 0 1 23 52" /><path d="M 32 -2 A 42 42 0 0 1 32 60" />
    </g>
    <rect x="0" y="0" width="856" height="540" fill="url(#vignetteH)" />
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#FFF875" stroke-width="1.4" opacity="0.45" />
  </g>
</svg>
hdfc pixel pink -<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClipH"><rect x="0" y="0" width="856" height="540" rx="34" ry="34" /></clipPath>
    <linearGradient id="baseGradH" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#FF5EA8" />
      <stop offset="52%" stop-color="#F74396" />
      <stop offset="100%" stop-color="#E0287D" />
    </linearGradient>
    <linearGradient id="satinBandH" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#FF8CC2" stop-opacity="0" />
      <stop offset="38%" stop-color="#FF8CC2" stop-opacity="0.24" />
      <stop offset="62%" stop-color="#FF8CC2" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#FF8CC2" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="vignetteH" cx="50%" cy="50%" r="74%">
      <stop offset="70%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.08" />
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClipH)">
    <rect x="0" y="0" width="856" height="540" fill="url(#baseGradH)" />
    <rect x="0" y="0" width="856" height="540" fill="url(#satinBandH)" />
    <g transform="translate(762, 241)" fill="none" stroke="#111111" stroke-width="5.6" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36" /><path d="M 14 14 A 22 22 0 0 1 14 44" />
      <path d="M 23 6 A 32 32 0 0 1 23 52" /><path d="M 32 -2 A 42 42 0 0 1 32 60" />
    </g>
    <rect x="0" y="0" width="856" height="540" fill="url(#vignetteH)" />
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#FF99C8" stroke-width="1.4" opacity="0.45" />
  </g>
</svg>
hdfc pixel ice blue -<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    <clipPath id="cardClipH"><rect x="0" y="0" width="856" height="540" rx="34" ry="34" /></clipPath>
    <linearGradient id="baseGradH" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#6BD4FF" />
      <stop offset="52%" stop-color="#48BEFA" />
      <stop offset="100%" stop-color="#26A4EB" />
    </linearGradient>
    <linearGradient id="satinBandH" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="#A3E6FF" stop-opacity="0" />
      <stop offset="38%" stop-color="#A3E6FF" stop-opacity="0.24" />
      <stop offset="62%" stop-color="#A3E6FF" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#A3E6FF" stop-opacity="0" />
    </linearGradient>
    <radialGradient id="vignetteH" cx="50%" cy="50%" r="74%">
      <stop offset="70%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.08" />
    </radialGradient>
  </defs>
  <g clip-path="url(#cardClipH)">
    <rect x="0" y="0" width="856" height="540" fill="url(#baseGradH)" />
    <rect x="0" y="0" width="856" height="540" fill="url(#satinBandH)" />
    <g transform="translate(762, 241)" fill="none" stroke="#111111" stroke-width="5.6" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36" /><path d="M 14 14 A 22 22 0 0 1 14 44" />
      <path d="M 23 6 A 32 32 0 0 1 23 52" /><path d="M 32 -2 A 42 42 0 0 1 32 60" />
    </g>
    <rect x="0" y="0" width="856" height="540" fill="url(#vignetteH)" />
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#ADEAFF" stroke-width="1.4" opacity="0.45" />
  </g>
</svg>
marriot bonvoy card -<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34" />
    </clipPath>

    
    <linearGradient id="marriottBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1D1A1C" />
      <stop offset="48%" stop-color="#231F22" />
      <stop offset="100%" stop-color="#171416" />
    </linearGradient>

    
    <radialGradient id="satinSheen" cx="46%" cy="44%" r="64%">
      <stop offset="0%" stop-color="#332D31" stop-opacity="0.45" />
      <stop offset="62%" stop-color="#221E21" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#120F11" stop-opacity="0" />
    </radialGradient>

    
    <pattern id="brushedMetal" width="4" height="4" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="4" y2="0" stroke="#FFFFFF" stroke-width="0.45" opacity="0.02" />
      <line x1="0" y1="2" x2="4" y2="2" stroke="#000000" stroke-width="0.45" opacity="0.04" />
    </pattern>

    
    <linearGradient id="nfcGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F2D785" />
      <stop offset="50%" stop-color="#D9B65B" />
      <stop offset="100%" stop-color="#B5913B" />
    </linearGradient>

    
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#0A0809" stop-opacity="0.38" />
    </radialGradient>
  </defs>

  
  <g clip-path="url(#cardClip)">
    
    <rect x="0" y="0" width="856" height="540" fill="url(#marriottBaseGrad)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#satinSheen)" />

    
    <g transform="translate(768, 240)" fill="none" stroke="url(#nfcGoldGrad)" stroke-width="5.2" stroke-linecap="round">
      <path d="M 5 22 A 12 12 0 0 1 5 36" />
      <path d="M 14 14 A 22 22 0 0 1 14 44" />
      <path d="M 23 6 A 32 32 0 0 1 23 52" />
      <path d="M 32 -2 A 42 42 0 0 1 32 60" />
    </g>

    
    <rect x="0" y="0" width="856" height="540" fill="url(#brushedMetal)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)" />

    
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#E0C16C" stroke-width="1.2" opacity="0.22" />
  </g>
</svg>
bizblack card - <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 856 540" width="856" height="540">
  <defs>
    
    <clipPath id="cardClip">
      <rect x="0" y="0" width="856" height="540" rx="34" ry="34" />
    </clipPath>

    
    <linearGradient id="bizBlackBaseGrad" x1="0%" y1="15%" x2="100%" y2="85%">
      <stop offset="0%" stop-color="#171B22" />
      <stop offset="48%" stop-color="#1D222B" />
      <stop offset="100%" stop-color="#14181F" />
    </linearGradient>

    
    <radialGradient id="satinGlow" cx="42%" cy="46%" r="64%">
      <stop offset="0%" stop-color="#2D3542" stop-opacity="0.38" />
      <stop offset="62%" stop-color="#1E242E" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#11151C" stop-opacity="0" />
    </radialGradient>

    
    <linearGradient id="slateChevronGrad" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#36465C" />
      <stop offset="52%" stop-color="#2F3E52" />
      <stop offset="100%" stop-color="#263344" />
    </linearGradient>

    
    <pattern id="anodizedGrain" width="4" height="4" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="4" y2="0" stroke="#FFFFFF" stroke-width="0.45" opacity="0.018" />
      <line x1="0" y1="2" x2="4" y2="2" stroke="#000000" stroke-width="0.45" opacity="0.035" />
    </pattern>

    
    <radialGradient id="vignette" cx="50%" cy="50%" r="74%">
      <stop offset="68%" stop-color="#000000" stop-opacity="0" />
      <stop offset="100%" stop-color="#0A0D12" stop-opacity="0.38" />
    </radialGradient>
  </defs>

  
  <g clip-path="url(#cardClip)">
    
    <rect x="0" y="0" width="856" height="540" fill="url(#bizBlackBaseGrad)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#satinGlow)" />

    
    <polygon points="48,0 245,0 164,132 104,72" fill="url(#slateChevronGrad)" />

    
    <polygon points="334,94 618,378 456,540 278,540 440,378 246,184" fill="url(#slateChevronGrad)" />

    
    <polygon points="0,275 118,382 0,492" fill="url(#slateChevronGrad)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#anodizedGrain)" />

    
    <rect x="0" y="0" width="856" height="540" fill="url(#vignette)" />

    
    <rect x="1" y="1" width="854" height="538" rx="33" ry="33" fill="none" stroke="#6E829E" stroke-width="1.2" opacity="0.22" />
  </g>
</svg>
these are all the svgs code of all the hdfc cards you have to make the test cards for all them and give me the test cards list and appply these themes in them cards in the card animation and in cikka pay perfectly , give me the list of cards with names and card numbers use easy card numbers and different for each 