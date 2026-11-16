/* ── CIKKA MALL CATALOG DATA SERVICE & OPTIMIZED CONSTANTS ── */
import { CI_POINTS_PER_RUPEE } from '@/constants/rewards';

export interface MallProduct {
  id: string;
  title: string;
  brand: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews?: number;
  multiplier?: number;
  image: string;
  images?: string[];
  description?: string;
  specs?: string[];
  colors?: string[];
  sizes?: string[];
  sale?: boolean;
  /**
   * Backend ProductVariant rows (live products only). Used to send the real `variantId`
   * for the selected size/colour; prices always come from POST /mall/quote.
   */
  variants?: MallProductVariant[];
}

export interface MallProductVariant {
  id: string;
  typeName: string;
  value: string;
}

export interface CuratedBrandPartner {
  id: string;
  name: string;
  category: string;
  reward: string;
  overlayTitle: string;
  image: string;
}

export interface CuratedEssentialItem {
  id: string;
  rewardBadge: string;
  brand: string;
  title: string;
  price: number;
  ciText: string;
  image: string;
  rating: number;
  category: string;
}

export interface CategoryPillItem {
  id: string;
  name: string;
  label: string;
  discount: string;
  topBgColor: string;
  bottomImage: string;
  isSplit?: boolean;
  splitLeftImage?: string;
  splitRightImage?: string;
  titleColor?: string;
}

export interface SearchBrandItem {
  id: string;
  name: string;
  type: 'apple' | 'nike' | 'sony' | 'zara' | 'rayban' | 'samsung' | 'dyson' | 'lv';
}

/**
 * Optimizes remote Unsplash image URLs to lightweight mobile dimensions (w=450, q=75).
 * Drastically reduces memory usage and eliminates UI thread decode lag.
 */
export const optimizeImageUrl = (url?: string, width = 450, quality = 75): string => {
  if (!url) return '';
  if (url.includes('images.unsplash.com')) {
    return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
  }
  return url;
};

/* ── SEARCH AUTO-TICKER PHRASES ── */
export const MALL_SMART_SEARCH_ITEMS = [
  'style...',
  'trends...',
  'brands...',
  'categories...',
  'points...',
  'fashion...',
  'products...',
  'electronics...',
  'sneakers...',
  'luxury...',
  'watches...',
];

/* ── 18 CORE MALL PRODUCTS ── */
export const MALL_PRODUCTS: MallProduct[] = [
  {
    id: 'p1',
    title: 'iPhone 16 Pro Max 256GB',
    brand: 'Apple',
    category: 'Electronics',
    price: 144900,
    rating: 4.9,
    reviews: 2840,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&q=80', 500),
    description: 'Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.',
    specs: ['Titanium Frame', 'A18 Pro Chip', '48MP Fusion Camera'],
    colors: ['Black Titanium', 'Natural Titanium'],
    sizes: ['256GB', '512GB', '1TB'],
  },
  {
    id: 'p2',
    title: 'Air Jordan 1 Retro High OG',
    brand: 'Nike',
    category: 'Shoeswear',
    price: 21995,
    rating: 4.9,
    reviews: 2450,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
    specs: ['Full Leather Upper', 'Encapsulated Air-Sole'],
    colors: ['Chicago Red/Black/White'],
    sizes: ['UK 8', 'UK 9', 'UK 10'],
  },
  {
    id: 'p3',
    title: 'WH-1000XM5 Wireless Headphones',
    brand: 'Sony',
    category: 'Electronics',
    price: 29990,
    rating: 4.9,
    reviews: 1420,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80', 450),
    specs: ['Industry Leading ANC', '30h Battery Life', 'Auto NC Optimizer'],
    colors: ['Obsidian Black', 'Silver Grey'],
    sizes: ['Standard'],
  },
  {
    id: 'p4',
    title: 'Sauvage Elixir Parfum 100ml',
    brand: 'Dior Beauty',
    category: 'Cosmetic',
    price: 18900,
    rating: 4.9,
    reviews: 890,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
    specs: ['Nightfall Lavender', 'Spicy Cinnamon & Nutmeg', 'Rich Amber Woods'],
    colors: ['Noir Glass'],
    sizes: ['100ml'],
  },
  {
    id: 'p16',
    title: 'Dyson Airwrap Multi-Styler',
    brand: 'Dyson',
    category: 'Cosmetic',
    price: 49900,
    rating: 4.9,
    reviews: 2100,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80', 450),
    specs: ['Coanda Air Styling', 'No Extreme Heat Damage'],
    colors: ['Strawberry Bronze'],
    sizes: ['Complete Long'],
  },
  {
    id: 'p11',
    title: 'Neverfull MM Monogram',
    brand: 'Louis Vuitton',
    category: 'Bags',
    price: 165000,
    rating: 4.9,
    reviews: 620,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
    specs: ['Iconic Monogram Canvas', 'Natural Cowhide Leather'],
    colors: ['Monogram / Rouge'],
    sizes: ['Medium'],
  },
  {
    id: 'p5',
    title: 'Volta Pro Wireless Headphones',
    brand: 'Volta Audio',
    category: 'Electronics',
    price: 24999,
    rating: 4.9,
    reviews: 1420,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80', 450),
    specs: ['Active Noise Cancelling', '40h Battery Life', 'Lossless Spatial Audio'],
    colors: ['Obsidian Black'],
    sizes: ['Standard'],
  },
  {
    id: 'p8',
    title: 'Advanced Night Repair Serum',
    brand: 'Science Beauty',
    category: 'Cosmetic',
    price: 11500,
    rating: 4.8,
    reviews: 760,
    multiplier: 5,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80', 450),
    specs: ['Chronolux Power Signal', 'Anti-Oxidant Protection'],
    colors: ['Default'],
    sizes: ['50ml'],
  },
  {
    id: 'p6',
    title: 'Air Max Limited Edition 2025',
    brand: 'Nike',
    category: 'Shoeswear',
    price: 16995,
    rating: 4.8,
    reviews: 980,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
    specs: ['Max Air Cushioning', 'Breathable Mesh Upper'],
    colors: ['Crimson Red'],
    sizes: ['UK 9'],
  },
  {
    id: 'p19',
    title: 'Smart OLED TV 65" 4K',
    brand: 'Samsung',
    category: 'Electronics',
    price: 149990,
    rating: 4.9,
    reviews: 540,
    multiplier: 12,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&q=80', 500),
    specs: ['Neural Quantum Processor', 'OLED HDR+', 'Dolby Atmos'],
    colors: ['Titan Black'],
    sizes: ['65 Inch'],
  },
  {
    id: 'p17',
    title: 'Aviator Classic Gold Sunglasses',
    brand: 'Ray-Ban',
    category: 'Fashion',
    price: 14290,
    rating: 4.8,
    reviews: 1670,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80', 450),
    specs: ['G-15 Polarized Lenses', 'Arista Gold Frame'],
    colors: ['Gold / Green'],
    sizes: ['Standard 58mm'],
  },
  {
    id: 'p14',
    title: 'Galaxy Z Fold6 5G 512GB',
    brand: 'Samsung',
    category: 'Electronics',
    price: 164999,
    rating: 4.8,
    reviews: 880,
    multiplier: 12,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&q=80', 500),
    specs: ['Foldable Dynamic AMOLED', 'Snapdragon 8 Gen 3'],
    colors: ['Crafted Black'],
    sizes: ['512GB'],
  },
  {
    id: 'p7',
    title: 'Prestige Chronograph 42mm',
    brand: 'Prestige Timepieces',
    category: 'Fashion',
    price: 185000,
    rating: 5.0,
    reviews: 320,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80', 450),
    specs: ['Swiss Movement', 'Sapphire Crystal', '100m Water Resistant'],
    colors: ['Silver & Blue'],
    sizes: ['42mm'],
  },
  {
    id: 'p9',
    title: 'MacBook Pro 16" M4 Max',
    brand: 'Apple',
    category: 'Electronics',
    price: 349900,
    rating: 5.0,
    reviews: 450,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80', 500),
    specs: ['M4 Max Chip', '36GB RAM', 'Liquid Retina XDR'],
    colors: ['Space Black'],
    sizes: ['1TB'],
  },
  {
    id: 'p10',
    title: 'Oyster Perpetual Datejust 36',
    brand: 'Rolex',
    category: 'Fashion',
    price: 780000,
    rating: 5.0,
    reviews: 190,
    multiplier: 20,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80', 450),
    specs: ['Oystersteel & Gold', 'Fluted Bezel'],
    colors: ['Silver & Gold'],
    sizes: ['36mm'],
  },
  {
    id: 'p12',
    title: 'Pure Gold 24K Diamond Ring',
    brand: 'FineJewel',
    category: 'Fashion',
    price: 145000,
    rating: 4.9,
    reviews: 280,
    multiplier: 18,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80', 450),
    specs: ['24K Yellow Gold', 'VVS Diamond Solitaire'],
    colors: ['Gold'],
    sizes: ['Standard'],
  },
  {
    id: 'p15',
    title: 'Denim Heritage Trucker Jacket',
    brand: "Levi's",
    category: 'Fashion',
    price: 12990,
    rating: 4.7,
    reviews: 1050,
    multiplier: 7,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80', 450),
    specs: ['100% Cotton Denim', 'Reinforced Stitching'],
    colors: ['Vintage Blue'],
    sizes: ['M', 'L'],
  },
  {
    id: 'p18',
    title: 'Nitro Pro Marathon Sneakers',
    brand: 'Puma',
    category: 'Shoeswear',
    price: 14999,
    rating: 4.8,
    reviews: 520,
    multiplier: 9,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80', 450),
    specs: ['Nitro Foam Midsole', 'Pumagrip Rubber'],
    colors: ['Electric Blue'],
    sizes: ['UK 9'],
  },
  {
    id: 'p20',
    title: 'Le Chiquito Moyen Leather Bag',
    brand: 'Jacquemus',
    category: 'Bags',
    price: 68500,
    originalPrice: 79000,
    rating: 4.9,
    reviews: 410,
    multiplier: 12,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80', 450),
    description: 'Iconic structured top-handle silhouette crafted from smooth French calfskin with magnetic flap closure and gold-finish lettering.',
    specs: ['Smooth Calfskin Leather', 'Reinforced Handle', 'Removable Shoulder Strap'],
    colors: ['Scarlet Red', 'Ivory White', 'Onyx Black'],
    sizes: ['Moyen (Medium)'],
  },
  {
    id: 'p21',
    title: 'Re-Edition 2005 Re-Nylon Bag',
    brand: 'Prada',
    category: 'Bags',
    price: 135000,
    rating: 4.9,
    reviews: 820,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80', 450),
    description: 'Contemporary archive silhouette combining sustainable regenerated nylon yarn with signature crosshatch Saffiano leather trim.',
    specs: ['Re-Nylon Fabric & Saffiano Trim', 'Detachable Chain Handle', 'Signature Triangle Logo'],
    colors: ['Nero Black', 'Desert Beige'],
    sizes: ['Standard'],
  },
  {
    id: 'p22',
    title: 'Le 5 à 7 Smooth Leather Hobo',
    brand: 'Saint Laurent',
    category: 'Bags',
    price: 185000,
    originalPrice: 210000,
    rating: 4.9,
    reviews: 530,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1591561954557-26941169b49e?w=800&q=80', 450),
    description: 'Understated Parisian elegance with clean sculptural lines, bronze-tone metal hardware, and the iconic Cassandre hook closure.',
    specs: ['Calfskin Leather', 'Bronze-Toned Metal Hardware', 'Cassandre Hook Closure'],
    colors: ['Noir Black', 'Dark Toffee'],
    sizes: ['Small'],
  },
  {
    id: 'p23',
    title: 'Cassette Intreccio Leather Bag',
    brand: 'Bottega Veneta',
    category: 'Bags',
    price: 245000,
    rating: 5.0,
    reviews: 340,
    multiplier: 20,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800&q=80', 450),
    description: 'Signature maxi-weave crossbody crafted from exceptionally soft double-faced nappa leather with magnetic closure.',
    specs: ['Intreccio Nappa Leather', 'Adjustable Shoulder Strap', 'Magnetic Closure'],
    colors: ['Parakeet Green', 'Black'],
    sizes: ['Crossbody'],
  },
  {
    id: 'p24',
    title: 'Tabby 26 Pebble Leather Bag',
    brand: 'Coach',
    category: 'Bags',
    price: 49500,
    originalPrice: 59500,
    rating: 4.8,
    reviews: 920,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1598532163257-ae3c6b2524b6?w=800&q=80', 450),
    description: 'Modern structured reimagination of an archival 1970s Coach design finished with tonal leather-wrapped Signature C hardware.',
    specs: ['Polished Pebble Leather', 'Signature C Hardware', 'Dual Detachable Straps'],
    colors: ['Chalk White', 'Brass Black'],
    sizes: ['26cm'],
  },
  {
    id: 'p25',
    title: 'GG Marmont Small Shoulder Bag',
    brand: 'Gucci',
    category: 'Bags',
    price: 195000,
    rating: 4.9,
    reviews: 770,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
    description: 'Softly structured shape with oversized flap closure and double G hardware in antique gold tones, accented by chevron quilting.',
    specs: ['Matelassé Chevron Leather', 'Antique Gold-Toned Hardware', 'Double G Logo'],
    colors: ['Dusty Pink', 'Black'],
    sizes: ['Small'],
  },
  {
    id: 'p26',
    title: 'Professional 12-Pc Makeup Brush Set',
    brand: 'Sephora Collection',
    category: 'Cosmetic',
    price: 6990,
    originalPrice: 9500,
    rating: 4.8,
    reviews: 1420,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 450),
    description: 'Complete beauty artist set featuring face and eye brushes made with ultra-soft hypoallergenic synthetic bristles and wooden handles.',
    specs: ['Ultra-Soft Vegan Bristles', 'Solid Beechwood Handles', 'Includes Travel Case'],
    colors: ['Blush Nude'],
    sizes: ['12-Piece Set'],
  },
  {
    id: 'p27',
    title: 'Coco Mademoiselle Eau De Parfum 100ml',
    brand: 'Chanel',
    category: 'Cosmetic',
    price: 19500,
    rating: 5.0,
    reviews: 3100,
    multiplier: 12,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&q=80', 450),
    description: 'An oriental fragrance with a bold, determined character. Sparks of vibrant orange immediately awaken the senses followed by pure accords of Grasse Jasmine.',
    specs: ['Fresh Amber Fragrance', 'Vibrant Orange & Grasse Rose', 'Signature Glass Flacon'],
    colors: ['Classic'],
    sizes: ['100ml'],
  },
  {
    id: 'p28',
    title: 'Black Orchid Eau De Parfum 100ml',
    brand: 'Tom Ford',
    category: 'Cosmetic',
    price: 22500,
    rating: 4.9,
    reviews: 1650,
    multiplier: 12,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 450),
    description: 'A luxurious and sensual fragrance of rich, dark accords and an alluring potion of black orchids and spice.',
    specs: ['Rich Dark Accord', 'Black Truffle & Ylang-Ylang', 'Fluted Black Glass Bottle'],
    colors: ['Noir'],
    sizes: ['100ml'],
  },
  {
    id: 'p29',
    title: 'Rouge Pur Couture Satin Lipstick',
    brand: 'Yves Saint Laurent',
    category: 'Cosmetic',
    price: 4200,
    rating: 4.8,
    reviews: 980,
    multiplier: 6,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80', 450),
    description: 'Luxurious rich satin finish lipstick delivering high-intensity colour and up to 16 hours of lasting hydration.',
    specs: ['Pure Color Pigments', 'Hydrating Ceramides', 'Couture Gold Packaging'],
    colors: ['01 Le Rouge', '1966 Rouge Libre'],
    sizes: ['Standard 3.8g'],
  },
  {
    id: 'p30',
    title: 'Magic Cream Instant Turnaround 50ml',
    brand: 'Charlotte Tilbury',
    category: 'Cosmetic',
    price: 8900,
    originalPrice: 10500,
    rating: 4.9,
    reviews: 1850,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80', 450),
    description: 'Award-winning miracle moisturizer loved by supermodels and celebrities, formulated with hyaluronic acid and peptides for immediate radiant plumpness.',
    specs: ['Bionymph Peptide Complex', 'Hyaluronic Acid & Camellia Oil', 'Radiant Glow Primer'],
    colors: ['Default'],
    sizes: ['50ml Jar'],
  },
  {
    id: 'p31',
    title: 'Soft Pinch Liquid Dewy Blush',
    brand: 'Rare Beauty',
    category: 'Cosmetic',
    price: 2990,
    rating: 4.9,
    reviews: 2400,
    multiplier: 5,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80', 450),
    description: 'Weightless, long-lasting liquid blush that blends and builds beautifully for a soft, healthy flush with a dewy finish.',
    specs: ['Weightless Long-Lasting Formula', 'Botanical Blend with Gardenia', 'Dewy Luminous Finish'],
    colors: ['Hope', 'Happy', 'Joy'],
    sizes: ['7.5ml'],
  },
  {
    id: 'p32',
    title: 'Air Max 270 React Crimson Red',
    brand: 'Nike',
    category: 'Shoeswear',
    price: 14995,
    originalPrice: 17995,
    rating: 4.9,
    reviews: 1880,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
    description: 'Engineered with Nike’s largest Max Air unit and resilient Nike React foam for unmatched all-day bounce and crimson styling.',
    specs: ['270 Max Air Unit', 'Nike React Foam Sole', 'Breathable Mesh Knit Upper'],
    colors: ['Gym Red / White', 'Triple Black'],
    sizes: ['UK 8', 'UK 9', 'UK 10', 'UK 11'],
  },
  {
    id: 'p33',
    title: 'Samba OG Classic Leather Sneaker',
    brand: 'Adidas Originals',
    category: 'Shoeswear',
    price: 10999,
    rating: 4.9,
    reviews: 3200,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80', 450),
    description: 'Born on the pitch, this timeless street classic features a full-grain leather upper with gritty suede overlays and classic gum rubber sole.',
    specs: ['Full-Grain Leather Upper', 'Suede T-Toe Overlay', 'Gum Rubber Cupsole'],
    colors: ['Cloud White / Core Black', 'Core Black / White'],
    sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10'],
  },
  {
    id: 'p34',
    title: '9060 Triple Grey Suede Sneaker',
    brand: 'New Balance',
    category: 'Shoeswear',
    price: 18999,
    originalPrice: 21999,
    rating: 4.8,
    reviews: 940,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80', 450),
    description: 'Futuristic expression of Y2K tech runner aesthetics with exaggerated sway bars, dual-density ABZORB cushioning, and premium suede mesh.',
    specs: ['ABZORB & SBS Cushioning', 'Dual-Density Midsole', 'Sculpted Pod Accents'],
    colors: ['Rain Cloud / Castlerock'],
    sizes: ['UK 8', 'UK 9', 'UK 10'],
  },
  {
    id: 'p35',
    title: 'Oversized Calf Leather Sneaker',
    brand: 'Alexander McQueen',
    category: 'Shoeswear',
    price: 52000,
    rating: 4.9,
    reviews: 670,
    multiplier: 15,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&q=80', 450),
    description: 'Iconic chunky platform sneaker crafted from crisp white calf leather with a contrast black suede heel counter and stamped logo.',
    specs: ['Smooth Calf Leather', 'Signature Chunky Rubber Sole', 'Perforated Air Holes'],
    colors: ['White / Black Heel'],
    sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10'],
  },
  {
    id: 'p36',
    title: 'Chuck 70 Vintage Canvas High Top',
    brand: 'Converse',
    category: 'Shoeswear',
    price: 5999,
    rating: 4.8,
    reviews: 2150,
    multiplier: 6,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800&q=80', 450),
    description: 'Premium tribute to the original 1970s basketball icon featuring 12oz organic canvas, winged tongue stitching, and vintage license plate.',
    specs: ['12oz Heavyweight Canvas', 'OrthoLite Insole Cushioning', 'Vintage Heel License Plate'],
    colors: ['Parchment White', 'Black'],
    sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10'],
  },
  {
    id: 'p37',
    title: 'AERAA Italian Wool Slim Fit Blazer',
    brand: 'AERAA',
    category: 'Fashion',
    price: 24990,
    originalPrice: 32000,
    rating: 4.9,
    reviews: 840,
    multiplier: 12,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80', 450),
    description: 'Sartorial single-breasted blazer meticulously tailored from super 120s virgin wool with natural shoulder construction and genuine horn buttons.',
    specs: ['Super 120s Italian Virgin Wool', 'Notch Lapel & Half-Canvas Construction', 'Horn Buttons'],
    colors: ['Midnight Navy', 'Charcoal Grey'],
    sizes: ['38R', '40R', '42R'],
  },
  {
    id: 'p38',
    title: 'AERAA Silk Satin Evening Slip Dress',
    brand: 'AERAA',
    category: 'Fashion',
    price: 18900,
    originalPrice: 24000,
    rating: 4.9,
    reviews: 620,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80', 450),
    description: 'Crafted from luminous mulberry silk satin on the bias for an effortless, figure-skimming drape. Styled with delicate French seams.',
    specs: ['100% Pure Mulberry Silk', 'Bias Cut Fluid Drape', 'Adjustable Spaghetti Straps'],
    colors: ['Emerald Green', 'Champagne Gold', 'Noir Black'],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    id: 'p39',
    title: 'Kensington Heritage Trench Coat',
    brand: 'Burberry',
    category: 'Fashion',
    price: 195000,
    rating: 5.0,
    reviews: 410,
    multiplier: 18,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1539533018447-63fcce667823?w=800&q=80', 450),
    description: 'The definitive British heritage trench, cut to a modern proportions in weather-protective bespoke gabardine with signature check lining.',
    specs: ['Weatherproof Cotton Gabardine', 'Vintage Check Lining', 'Buffalo Horn Buttons'],
    colors: ['Honey Beige', 'Black'],
    sizes: ['IT 48', 'IT 50', 'IT 52'],
  },
  {
    id: 'p40',
    title: 'GG Supreme Reversible Leather Belt',
    brand: 'Gucci',
    category: 'Fashion',
    price: 44000,
    rating: 4.9,
    reviews: 1250,
    multiplier: 10,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=800&q=80', 450),
    description: 'Reversible waist belt with signature GG Supreme canvas on one side and black leather on the other, completed by the Interlocking G buckle.',
    specs: ['GG Supreme Canvas & Smooth Leather', 'Reversible Dual-Tone', 'Interlocking G Buckle'],
    colors: ['Beige/Ebony & Black'],
    sizes: ['85cm', '90cm', '95cm', '100cm'],
  },
  {
    id: 'p41',
    title: 'Classic Fit Garment-Dyed Oxford',
    brand: 'Polo Ralph Lauren',
    category: 'Fashion',
    price: 11900,
    rating: 4.8,
    reviews: 1540,
    multiplier: 8,
    image: optimizeImageUrl('https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&q=80', 450),
    description: 'Essential washed cotton oxford cloth shirt tailored with a split back yoke and box pleat for comfortable ease of movement.',
    specs: ['100% Breathable Cotton Oxford', 'Signature Pony Embroidery', 'Button-Down Point Collar'],
    colors: ['Sky Blue', 'White'],
    sizes: ['S', 'M', 'L', 'XL'],
  },
];

export const SPECIAL_SELLER_BRANDS = new Set(['aeraa', 'zara']);

export const isSpecialSellerBrand = (brand?: string | null): boolean => {
  if (!brand) return false;
  const b = brand.trim().toLowerCase();
  return b.includes('aeraa') || b.includes('zara');
};

  export const isSpecialSellerProduct = (
    product?: { brand?: string; title?: string; name?: string; isSpecialSeller?: boolean } | null
  ): boolean => {
    if (!product) return false;
    if (product.isSpecialSeller === true) return true;
    return isSpecialSellerBrand(product.brand);
    if (isSpecialSellerBrand(product.brand)) return true;
    const name = String(product.title || product.name || '').trim().toLowerCase();
    if (name.includes('aeraa') || name.includes('zara')) return true;
    return false;
  };

  export const getSpecialSellerBgColor = (brand?: string | null): string => {
    if (isSpecialSellerBrand(brand)) {
      return '#DBEAFE'; // AERAA Special Seller assigned luxury sky tint
    }
    return '#ffffff'; // Normal sellers: pure white background
  };

  /* ── HELPER: CIKKA PLATFORM REWARDS & CI POINTS ENGINE ──
   * RULES:
   * 1. ZERO Cashback on Rewards Store Redemptions (strictly points burn).
   * 2. Rewards (Cashback & CI Points) are ONLY offered on Cikka Pay Bill Payments & Cikka Mall purchases.
   * 3. Invariant: 6 CI Points = ₹1 (CI_POINTS_PER_RUPEE = 6).
   *    - Normal Seller: usual 8–9% rewards (~8%) -> total * 0.42-0.48 CI Points.
   *    - Special Seller (e.g. AERAA): 2x rewards / committed 25% reward:
   *      Reward (INR) = price * 0.25 -> CI Points = (price * 0.25) * 6 = price * 1.5.
   */
  export const getCIPointsForPrice = (
    price: number,
    qty = 1,
    isSpecialOrPercent: boolean | number = false
  ): string => {
    const total = (price || 0) * (qty || 1);
    if (total <= 0) return '0';

    let pts = 0;
    if (isSpecialOrPercent === true || isSpecialOrPercent === 25) {
      // Special seller: committed 25% rewards (2x rewards) at 6 CI Points = ₹1 -> total * 1.5
      pts = Math.round(total * 0.25 * (CI_POINTS_PER_RUPEE || 6));
    } else if (typeof isSpecialOrPercent === 'number' && isSpecialOrPercent > 0) {
      pts = Math.round(total * (isSpecialOrPercent / 100) * (CI_POINTS_PER_RUPEE || 6));
    } else {
      // Normal seller: usual 8-9% rewards (~8%)
      let rate = 0.44;
      if (total >= 100000) {
        rate = 0.48;
      } else if (total >= 40000) {
        rate = 0.46;
      } else if (total >= 15000) {
        rate = 0.44;
      } else {
        rate = 0.42;
      }
      pts = Math.round(total * rate);
    }
    return pts.toLocaleString('en-IN');
  };

  export const getProductDiscount = (id: string, title?: string): number => {
    const discounts = [35, 40, 25, 35, 30, 50, 35, 20, 40, 35, 35, 25, 30, 50, 35];
    const str = String(id || title || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 33 + str.charCodeAt(i)) >>> 0;
    }
    return discounts[hash % discounts.length];
  };

  export const getCashbackForPrice = (price: number, qty = 1, isSpecialSeller = false): number => {
    const total = (price || 0) * (qty || 1);
    if (total <= 0) return 0;

    let baseCashback = 2;
    if (total <= 100) {
      baseCashback = 2;
    } else if (total <= 500) {
      baseCashback = 7;
    } else if (total <= 2000) {
      baseCashback = 12;
    } else if (total <= 5000) {
      baseCashback = 21;
    } else {
      baseCashback = 30;
    }

    return isSpecialSeller ? baseCashback * 2 : baseCashback;
  };

  export const getCIPointsForBillPayment = (amount: number): number => {
    return Math.round((Number(amount) || 0) * 0.1);
  };

  export const getCashbackForBillPayment = (amount: number): number => {
    const num = Number(amount) || 0;
    return num > 0 ? Math.min(100, Math.max(15, Math.round(num * 0.0025))) : 0;
  };

  /* ── 5 HERO AD BANNERS ── */
  export const BANNERS = [
    {
      id: 'Watch',
      badge: '✦ PRESTIGE TIMEPIECES',
      title1: 'Time is the',
      titleAccent: 'Rarest Luxury.',
      cta: 'Shop Collection →',
      sub: '25% off · Ends Sunday',
      gradientColors: ['#3A3C40', '#25272A'] as const,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80', 600),
      accentColor: '#EAB308',
      ctaBgColor: '#EAB308',
      ctaTextColor: '#000000',
      badgeBorderColor: 'rgba(234, 179, 8, 0.45)',
      badgeTextColor: '#EAB308',
    },
    {
      id: 'Shoeswear',
      badge: '♦ LIMITED DROP',
      title1: 'Just ',
      titleAccent: 'Do It.',
      cta: 'Grab the Drop →',
      sub: 'Only 48 left · 5X CI Points',
      gradientColors: ['#3A0404', '#150101'] as const,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 600),
      accentColor: '#EF4444',
      ctaBgColor: '#EF4444',
      ctaTextColor: '#FFFFFF',
      badgeBorderColor: 'rgba(239, 68, 68, 0.5)',
      badgeTextColor: '#EF4444',
    },
    {
      id: 'Electronics',
      badge: '⬡ NEW ARRIVAL',
      title1: 'iPhone 16 Pro.',
      titleAccent: 'Titanium.',
      cta: 'Shop Now →',
      sub: '10X Points · Extra 5% off',
      gradientColors: ['#0A1224', '#02050D'] as const,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80', 600),
      accentColor: '#38BDF8',
      ctaBgColor: '#38BDF8',
      ctaTextColor: '#02050D',
      badgeBorderColor: 'rgba(56, 189, 248, 0.5)',
      badgeTextColor: '#38BDF8',
    },
    {
      id: 'Cosmetic',
      badge: '◇ NOIR BEAUTY',
      title1: 'Sensory Elegance. ',
      titleAccent: 'Glow.',
      cta: 'Explore Beauty →',
      sub: 'Free Gift with purchase',
      gradientColors: ['#2C051D', '#0F020A'] as const,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 600),
      accentColor: '#F472B6',
      ctaBgColor: '#F472B6',
      ctaTextColor: '#0F020A',
      badgeBorderColor: 'rgba(244, 114, 182, 0.5)',
      badgeTextColor: '#F472B6',
    },
    {
      id: 'Fashion',
      badge: '✦ LUXURY EDIT',
      title1: 'Curated Trends. ',
      titleAccent: 'Elevate.',
      cta: 'Discover Collection →',
      sub: 'Exclusive access for members',
      gradientColors: ['#1C0B35', '#0A0315'] as const,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80', 600),
      accentColor: '#A78BFA',
      ctaBgColor: '#A78BFA',
      ctaTextColor: '#0A0315',
      badgeBorderColor: 'rgba(167, 139, 250, 0.5)',
      badgeTextColor: '#A78BFA',
    },
  ];

  /* ── 4 LUXURY PILL CATEGORIES ── */
  export const CATEGORY_ITEMS: CategoryPillItem[] = [
    {
      id: 'Cosmetic',
      name: 'Cosmetics',
      label: 'Cosmetics',
      discount: 'UP TO 45% OFF',
      topBgColor: '#F5EBE1',
      bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 400),
    },
    {
      id: 'Fashion',
      name: 'Fashion',
      label: 'Fashion',
      discount: 'UP TO 55% OFF',
      topBgColor: '#E8EEF8',
      bottomImage: '',
      isSplit: true,
      splitLeftImage: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80', 300),
      splitRightImage: optimizeImageUrl('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80', 300),
    },
    {
      id: 'Bags',
      name: 'Bags',
      label: 'Bags',
      discount: 'UP TO 35% OFF',
      topBgColor: '#E2ECE4',
      bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 400),
      titleColor: '#7C3AED',
    },
    {
      id: 'Shoeswear',
      name: 'Shoes',
      label: 'Shoes',
      discount: 'UP TO 50% OFF',
      topBgColor: '#FDF2F4',
      bottomImage: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 400),
    },
  ];

  /* ── CIRCULAR BRANDS ── */
  export const SEARCH_BRANDS: SearchBrandItem[] = [
    { id: 'Apple', name: 'Apple', type: 'apple' },
    { id: 'Nike', name: 'Nike', type: 'nike' },
    { id: 'Sony', name: 'Sony', type: 'sony' },
    { id: 'Zara', name: 'AERAA', type: 'zara' },
    { id: 'Ray-Ban', name: 'Ray-Ban', type: 'rayban' },
    { id: 'Samsung', name: 'Samsung', type: 'samsung' },
    { id: 'Dyson', name: 'Dyson', type: 'dyson' },
    { id: 'Louis Vuitton', name: 'Louis Vuitton', type: 'lv' },
  ];

  /* ── TRENDING PRODUCTS ── */
  export const TRENDING_PRODUCTS: MallProduct[] = [
    MALL_PRODUCTS[4], // Dyson Airwrap
    MALL_PRODUCTS[5], // Louis Vuitton Neverfull
    MALL_PRODUCTS[6], // Volta Audio Volta Pro
    MALL_PRODUCTS[7], // Science Beauty Advanced Night Repair
    MALL_PRODUCTS[8], // Nike Air Max Limited Edition
    MALL_PRODUCTS[9], // Samsung Smart OLED TV 65"
    MALL_PRODUCTS[10], // Ray-Ban Aviator Classic
    MALL_PRODUCTS[11], // Samsung Galaxy Z Fold6
  ];

  /* ── TRENDY PICKS CAROUSEL ── */
  export const TRENDY_PICKS = [
    {
      id: 'tp1',
      brand: 'APPLE',
      title: 'iPhone 16 Pro Max 2...',
      price: 144900,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&q=80', 450),
      category: 'Electronics',
      rating: 4.9,
    },
    {
      id: 'tp2',
      brand: 'NIKE',
      title: 'Air Jordan 1 Retro Hi...',
      price: 21995,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
      category: 'Shoeswear',
      rating: 4.9,
    },
    {
      id: 'tp3',
      brand: 'SONY',
      title: 'WH-1000XM5 Wirel...',
      price: 29990,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80', 450),
      category: 'Electronics',
      rating: 4.9,
    },
    {
      id: 'tp4',
      brand: 'DIOR BEAUTY',
      title: 'Sauvage Elixir Parfu...',
      price: 18900,
      image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
      category: 'Cosmetic',
      rating: 4.9,
    },
  ];

  /* ── 1. BEAUTY CURATED STRIPE ── */
  export const BEAUTY_BRANDS: CuratedBrandPartner[] = [
    {
      id: 'bb0',
      name: 'Nykaa',
      category: 'Beauty',
      reward: 'REWARDS UPTO 32%',
      overlayTitle: 'NYKAA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 450),
    },
    {
      id: 'bb1',
      name: 'Sephora',
      category: 'Beauty',
      reward: 'REWARDS UPTO 35%',
      overlayTitle: 'SEPHORA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80', 450),
    },
    {
      id: 'bb2',
      name: 'MAC',
      category: 'Beauty',
      reward: 'REWARDS UPTO 25%',
      overlayTitle: 'M · A · C',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=80', 450),
    },
    {
      id: 'bb3',
      name: 'Lakmé',
      category: 'Beauty',
      reward: 'REWARDS UPTO 28%',
      overlayTitle: 'LAKMÉ',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80', 450),
    },
    {
      id: 'bb4',
      name: 'Estée',
      category: 'Beauty',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: 'ESTÉE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80', 450),
    },
    {
      id: 'bb5',
      name: 'Clinique',
      category: 'Beauty',
      reward: 'REWARDS UPTO 26%',
      overlayTitle: 'CLINIQUE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=800&q=80', 450),
    },
    {
      id: 'bb6',
      name: 'Rare Beauty',
      category: 'Beauty',
      reward: 'REWARDS UPTO 32%',
      overlayTitle: 'RARE BEAUTY',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=800&q=80', 450),
    },
    {
      id: 'bb7',
      name: 'Charlotte Tilbury',
      category: 'Beauty',
      reward: 'REWARDS UPTO 34%',
      overlayTitle: 'C · TILBURY',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=800&q=80', 450),
    },
  ];

  export const BEAUTY_ESSENTIALS: CuratedEssentialItem[] = [
    {
      id: 'be1',
      rewardBadge: '32% REWARDS',
      brand: 'DYSON',
      title: 'Airwrap Multi-Styler Complete',
      price: 45900,
      ciText: '+22,032 CI',
      ciText: '+68,850 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'be2',
      rewardBadge: '35% REWARDS',
      brand: 'CHARLOTTE TILBURY',
      title: 'Magic Cream Moisturiser 50ml',
      price: 8500,
      ciText: '+4,080 CI',
      ciText: '+12,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'be3',
      rewardBadge: '30% REWARDS',
      brand: 'ESTÉE LAUDER',
      title: 'Advanced Night Repair Serum',
      price: 11500,
      ciText: '+5,520 CI',
      ciText: '+17,250 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80', 450),
      rating: 4.8,
      category: 'Cosmetic',
    },
    {
      id: 'be4',
      rewardBadge: '28% REWARDS',
      brand: 'M · A · C',
      title: 'Studio Fix Fluid SPF 15',
      price: 3600,
      ciText: '+1,728 CI',
      ciText: '+5,400 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=80', 450),
      rating: 4.8,
      category: 'Cosmetic',
    },
    {
      id: 'be5',
      rewardBadge: '26% REWARDS',
      brand: 'CLINIQUE',
      title: 'Moisture Surge 100H Hydrator',
      price: 4200,
      ciText: '+2,016 CI',
      ciText: '+6,300 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'be6',
      rewardBadge: '34% REWARDS',
      brand: 'DIOR BEAUTY',
      title: 'Forever Skin Glow Foundation',
      price: 5900,
      ciText: '+2,832 CI',
      ciText: '+8,850 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'be7',
      rewardBadge: '25% REWARDS',
      brand: 'LANEIGE',
      title: 'Lip Sleeping Mask Intense Care',
      price: 1450,
      ciText: '+696 CI',
      ciText: '+2,175 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80', 450),
      rating: 4.8,
      category: 'Cosmetic',
    },
    {
      id: 'be8',
      rewardBadge: '30% REWARDS',
      brand: 'RARE BEAUTY',
      title: 'Soft Pinch Liquid Blush Hope',
      price: 2900,
      ciText: '+1,392 CI',
      ciText: '+4,350 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
  ];

  /* ── 2. FASHION CURATED STRIPE ── */
  export const FASHION_BRANDS: CuratedBrandPartner[] = [
    {
      id: 'fb1',
      name: 'AERAA',
      category: 'Fashion',
      reward: 'REWARDS UPTO 35%',
      overlayTitle: 'AERAA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80', 450),
    },
    {
      id: 'fb2',
      name: 'H&M',
      category: 'Fashion',
      reward: 'REWARDS UPTO 25%',
      overlayTitle: 'H & M',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80', 450),
    },
    {
      id: 'fb3',
      name: "Levi's",
      category: 'Fashion',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: "LEVI'S",
      image: optimizeImageUrl('https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80', 450),
    },
    {
      id: 'fb4',
      name: 'Gucci',
      category: 'Fashion',
      reward: 'REWARDS UPTO 20%',
      overlayTitle: 'GUCCI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1445205170230-053b83016050?w=800&q=80', 450),
    },
    {
      id: 'fb5',
      name: 'Ralph Lauren',
      category: 'Fashion',
      reward: 'REWARDS UPTO 28%',
      overlayTitle: 'R · LAUREN',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80', 450),
    },
    {
      id: 'fb6',
      name: 'Prada',
      category: 'Fashion',
      reward: 'REWARDS UPTO 24%',
      overlayTitle: 'PRADA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80', 450),
    },
    {
      id: 'fb7',
      name: 'Calvin Klein',
      category: 'Fashion',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: 'CALVIN KLEIN',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80', 450),
    },
    {
      id: 'fb8',
      name: 'Balenciaga',
      category: 'Fashion',
      reward: 'REWARDS UPTO 22%',
      overlayTitle: 'BALENCIAGA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80', 450),
    },
  ];

  export const FASHION_ESSENTIALS: CuratedEssentialItem[] = [
    {
      id: 'fe1',
      rewardBadge: '30% REWARDS',
      brand: 'ROLEX',
      title: 'Oyster Perpetual Datejust 36',
      price: 780000,
      ciText: '+3,74,400 CI',
      ciText: '+11,70,000 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80', 450),
      rating: 5.0,
      category: 'Fashion',
    },
    {
      id: 'fe2',
      rewardBadge: '25% REWARDS',
      brand: "LEVI'S",
      title: 'Heritage Denim Trucker Jacket',
      price: 12990,
      ciText: '+5,716 CI',
      ciText: '+19,485 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80', 450),
      rating: 4.7,
      category: 'Fashion',
    },
    {
      id: 'fe3',
      rewardBadge: '28% REWARDS',
      brand: 'RAY-BAN',
      title: 'Aviator Classic Gold Edition',
      price: 14290,
      ciText: '+6,288 CI',
      ciText: '+21,435 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80', 450),
      rating: 4.8,
      category: 'Fashion',
    },
    {
      id: 'fe4',
      rewardBadge: '35% REWARDS',
      brand: 'GUCCI',
      title: 'Double G Marmont Leather Belt',
      price: 42500,
      ciText: '+20,400 CI',
      ciText: '+63,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=800&q=80', 450),
      rating: 4.9,
      category: 'Fashion',
    },
    {
      id: 'fe5',
      rewardBadge: '26% REWARDS',
      brand: 'AERAA',
      title: 'Tailored Wool Blend Coat',
      price: 18990,
      ciText: '+8,356 CI',
      ciText: '+28,485 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80', 450),
      rating: 4.8,
      category: 'Fashion',
    },
    {
      id: 'fe6',
      rewardBadge: '30% REWARDS',
      brand: 'RALPH LAUREN',
      title: 'Custom Slim Fit Mesh Polo',
      price: 9800,
      ciText: '+4,312 CI',
      ciText: '+14,700 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80', 450),
      rating: 4.9,
      category: 'Fashion',
    },
    {
      id: 'fe7',
      rewardBadge: '32% REWARDS',
      brand: 'BURBERRY',
      title: 'Vintage Check Cashmere Scarf',
      price: 48000,
      ciText: '+23,040 CI',
      ciText: '+72,000 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80', 450),
      rating: 4.9,
      category: 'Fashion',
    },
    {
      id: 'fe8',
      rewardBadge: '28% REWARDS',
      brand: 'ARMANI',
      title: 'Exchange Slim Fit Tailored Blazer',
      price: 24990,
      ciText: '+10,995 CI',
      ciText: '+37,485 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80', 450),
      rating: 4.8,
      category: 'Fashion',
    },
  ];

  /* ── 3. BAGS CURATED STRIPE ── */
  export const BAG_BRANDS: CuratedBrandPartner[] = [
    {
      id: 'bagb1',
      name: 'Louis Vuitton',
      category: 'Bags',
      reward: 'REWARDS UPTO 35%',
      overlayTitle: 'LOUIS VUITTON',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
    },
    {
      id: 'bagb2',
      name: 'Prada',
      category: 'Bags',
      reward: 'REWARDS UPTO 25%',
      overlayTitle: 'PRADA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80', 450),
    },
    {
      id: 'bagb3',
      name: 'Coach',
      category: 'Bags',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: 'COACH',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80', 450),
    },
    {
      id: 'bagb4',
      name: 'Michael Kors',
      category: 'Bags',
      reward: 'REWARDS UPTO 20%',
      overlayTitle: 'MICHAEL KORS',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800&q=80', 450),
    },
    {
      id: 'bagb5',
      name: 'Jacquemus',
      category: 'Bags',
      reward: 'REWARDS UPTO 32%',
      overlayTitle: 'JACQUEMUS',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1591561954557-26941169b49e?w=800&q=80', 450),
    },
    {
      id: 'bagb6',
      name: 'Saint Laurent',
      category: 'Bags',
      reward: 'REWARDS UPTO 28%',
      overlayTitle: 'YSL',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80', 450),
    },
    {
      id: 'bagb7',
      name: 'Bottega Veneta',
      category: 'Bags',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: 'BOTTEGA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80', 450),
    },
    {
      id: 'bagb8',
      name: 'Fendi',
      category: 'Bags',
      reward: 'REWARDS UPTO 26%',
      overlayTitle: 'FENDI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
    },
  ];

  export const BAG_ESSENTIALS: CuratedEssentialItem[] = [
    {
      id: 'bage1',
      rewardBadge: '35% REWARDS',
      brand: 'LOUIS VUITTON',
      title: 'Neverfull MM Monogram Canvas',
      price: 165000,
      ciText: '+79,200 CI',
      ciText: '+2,47,500 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
      rating: 4.9,
      category: 'Bags',
    },
    {
      id: 'bage2',
      rewardBadge: '32% REWARDS',
      brand: 'PRADA',
      title: 'Saffiano Leather Medium Tote',
      price: 195000,
      ciText: '+93,600 CI',
      ciText: '+2,92,500 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80', 450),
      rating: 4.9,
      category: 'Bags',
    },
    {
      id: 'bage3',
      rewardBadge: '25% REWARDS',
      brand: 'COACH',
      title: 'Tabby Shoulder Bag 26 Chalk',
      price: 39500,
      ciText: '+17,380 CI',
      ciText: '+59,250 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80', 450),
      rating: 4.8,
      category: 'Bags',
    },
    {
      id: 'bage4',
      rewardBadge: '28% REWARDS',
      brand: 'MICHAEL KORS',
      title: 'Jet Set Travel Saffiano Tote',
      price: 24500,
      ciText: '+10,780 CI',
      ciText: '+36,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800&q=80', 450),
      rating: 4.7,
      category: 'Bags',
    },
    {
      id: 'bage5',
      rewardBadge: '30% REWARDS',
      brand: 'JACQUEMUS',
      title: 'Le Chiquito Moyen Leather Bag',
      price: 64000,
      ciText: '+30,720 CI',
      ciText: '+96,000 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1591561954557-26941169b49e?w=800&q=80', 450),
      rating: 4.9,
      category: 'Bags',
    },
    {
      id: 'bage6',
      rewardBadge: '34% REWARDS',
      brand: 'SAINT LAURENT',
      title: 'Loulou Small Quilted Bag',
      price: 225000,
      ciText: '+1,08,000 CI',
      ciText: '+3,37,500 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80', 450),
      rating: 5.0,
      category: 'Bags',
    },
    {
      id: 'bage7',
      rewardBadge: '35% REWARDS',
      brand: 'BOTTEGA VENETA',
      title: 'Mini Jodie Intrecciato Bag',
      price: 185000,
      ciText: '+88,800 CI',
      ciText: '+2,77,500 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80', 450),
      rating: 5.0,
      category: 'Bags',
    },
    {
      id: 'bage8',
      rewardBadge: '32% REWARDS',
      brand: 'FENDI',
      title: 'Baguette Soft Leather Shoulder',
      price: 245000,
      ciText: '+1,17,600 CI',
      ciText: '+3,67,500 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80', 450),
      rating: 4.9,
      category: 'Bags',
    },
  ];

  /* ── 4. SHOESWEAR CURATED STRIPE ── */
  export const SHOES_BRANDS: CuratedBrandPartner[] = [
    {
      id: 'sb1',
      name: 'Nike',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 35%',
      overlayTitle: 'NIKE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
    },
    {
      id: 'sb2',
      name: 'Jordan',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 25%',
      overlayTitle: 'JORDAN',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
    },
    {
      id: 'sb3',
      name: 'Puma',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: 'PUMA',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80', 450),
    },
    {
      id: 'sb4',
      name: 'Adidas',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 20%',
      overlayTitle: 'ADIDAS',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80', 450),
    },
    {
      id: 'sb5',
      name: 'New Balance',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 28%',
      overlayTitle: 'NEW BALANCE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80', 450),
    },
    {
      id: 'sb6',
      name: 'On Running',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 26%',
      overlayTitle: 'ON RUNNING',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&q=80', 450),
    },
    {
      id: 'sb7',
      name: 'Golden Goose',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 22%',
      overlayTitle: 'GOLDEN GOOSE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
    },
    {
      id: 'sb8',
      name: 'McQueen',
      category: 'Shoeswear',
      reward: 'REWARDS UPTO 24%',
      overlayTitle: 'MCQUEEN',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
    },
  ];

  export const SHOES_ESSENTIALS: CuratedEssentialItem[] = [
    {
      id: 'se1',
      rewardBadge: '32% REWARDS',
      brand: 'NIKE',
      title: 'Air Jordan 1 Retro High OG',
      price: 21995,
      ciText: '+10,558 CI',
      ciText: '+32,993 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
      rating: 4.9,
      category: 'Shoeswear',
    },
    {
      id: 'se2',
      rewardBadge: '28% REWARDS',
      brand: 'NIKE',
      title: 'Air Max Limited Edition 2025',
      price: 16995,
      ciText: '+8,158 CI',
      ciText: '+25,493 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
      rating: 4.8,
      category: 'Shoeswear',
    },
    {
      id: 'se3',
      rewardBadge: '25% REWARDS',
      brand: 'PUMA',
      title: 'Nitro Pro Elite Carbon Runner',
      price: 14999,
      ciText: '+6,599 CI',
      ciText: '+22,499 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80', 450),
      rating: 4.8,
      category: 'Shoeswear',
    },
    {
      id: 'se4',
      rewardBadge: '22% REWARDS',
      brand: 'ADIDAS',
      title: 'Samba Classic White Leather',
      price: 11999,
      ciText: '+5,279 CI',
      ciText: '+17,999 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80', 450),
      rating: 4.8,
      category: 'Shoeswear',
    },
    {
      id: 'se5',
      rewardBadge: '29% REWARDS',
      brand: 'NEW BALANCE',
      title: '990v6 Grey Made in USA',
      price: 23999,
      ciText: '+11,039 CI',
      ciText: '+35,999 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80', 450),
      rating: 4.9,
      category: 'Shoeswear',
    },
    {
      id: 'se6',
      rewardBadge: '27% REWARDS',
      brand: 'ON RUNNING',
      title: 'Cloudmonster All-Black Cushion',
      price: 17990,
      ciText: '+8,275 CI',
      ciText: '+26,985 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&q=80', 450),
      rating: 4.9,
      category: 'Shoeswear',
    },
    {
      id: 'se7',
      rewardBadge: '30% REWARDS',
      brand: 'GOLDEN GOOSE',
      title: 'Super-Star Distressed Sneaker',
      price: 46500,
      ciText: '+22,320 CI',
      ciText: '+69,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80', 450),
      rating: 4.9,
      category: 'Shoeswear',
    },
    {
      id: 'se8',
      rewardBadge: '32% REWARDS',
      brand: 'ALEXANDER MCQUEEN',
      title: 'Oversized Platform Sneaker',
      price: 48900,
      ciText: '+23,472 CI',
      ciText: '+73,350 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80', 450),
      rating: 4.8,
      category: 'Shoeswear',
    },
  ];

  /* ── 5. PERFUMES CURATED STRIPE ── */
  export const PERFUME_BRANDS: CuratedBrandPartner[] = [
    {
      id: 'pb1',
      name: 'Dior',
      category: 'Perfume',
      reward: 'REWARDS UPTO 35%',
      overlayTitle: 'DIOR',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80', 450),
    },
    {
      id: 'pb2',
      name: 'Tom Ford',
      category: 'Perfume',
      reward: 'REWARDS UPTO 25%',
      overlayTitle: 'TOM FORD',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 450),
    },
    {
      id: 'pb3',
      name: 'Chanel',
      category: 'Perfume',
      reward: 'REWARDS UPTO 30%',
      overlayTitle: 'CHANEL',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
    },
    {
      id: 'pb4',
      name: 'YSL',
      category: 'Perfume',
      reward: 'REWARDS UPTO 20%',
      overlayTitle: 'YVES SAINT LAURENT',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80', 450),
    },
    {
      id: 'pb5',
      name: 'Armani',
      category: 'Perfume',
      reward: 'REWARDS UPTO 28%',
      overlayTitle: 'ARMANI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=800&q=80', 450),
    },
    {
      id: 'pb6',
      name: 'Jo Malone',
      category: 'Perfume',
      reward: 'REWARDS UPTO 26%',
      overlayTitle: 'JO MALONE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 450),
    },
    {
      id: 'pb7',
      name: 'Versace',
      category: 'Perfume',
      reward: 'REWARDS UPTO 32%',
      overlayTitle: 'VERSACE',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80', 450),
    },
    {
      id: 'pb8',
      name: 'Creed',
      category: 'Perfume',
      reward: 'REWARDS UPTO 24%',
      overlayTitle: 'CREED',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
    },
  ];

  export const PERFUME_ESSENTIALS: CuratedEssentialItem[] = [
    {
      id: 'pe1',
      rewardBadge: '35% REWARDS',
      brand: 'DIOR BEAUTY',
      title: 'Sauvage Elixir Parfum 100ml',
      price: 18900,
      ciText: '+9,072 CI',
      ciText: '+28,350 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'pe2',
      rewardBadge: '30% REWARDS',
      brand: 'TOM FORD',
      title: 'Noir Extreme Eau de Parfum',
      price: 14500,
      ciText: '+6,960 CI',
      ciText: '+21,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'pe3',
      rewardBadge: '28% REWARDS',
      brand: 'YVES SAINT LAURENT',
      title: 'Black Opium Le Parfum 90ml',
      price: 12900,
      ciText: '+6,192 CI',
      ciText: '+19,350 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'pe4',
      rewardBadge: '26% REWARDS',
      brand: 'CHANEL',
      title: 'Bleu de Chanel Parfum Pour Homme',
      price: 16500,
      ciText: '+7,920 CI',
      ciText: '+24,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
      rating: 4.9,
      category: 'Cosmetic',
    },
    {
      id: 'pe5',
      rewardBadge: '32% REWARDS',
      brand: 'JO MALONE',
      title: 'Wood Sage & Sea Salt Cologne',
      price: 13200,
      ciText: '+6,336 CI',
      ciText: '+19,800 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?w=800&q=80', 450),
      rating: 4.8,
      category: 'Cosmetic',
    },
    {
      id: 'pe6',
      rewardBadge: '35% REWARDS',
      brand: 'MAISON FRANCIS',
      title: 'Baccarat Rouge 540 Extrait',
      price: 38500,
      ciText: '+18,480 CI',
      ciText: '+57,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?w=800&q=80', 450),
      rating: 5.0,
      category: 'Cosmetic',
    },
    {
      id: 'pe7',
      rewardBadge: '28% REWARDS',
      brand: 'MAISON MARGIELA',
      title: 'Replica Jazz Club Eau de Toilette',
      price: 12800,
      ciText: '+6,144 CI',
      ciText: '+19,200 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80', 450),
      rating: 4.8,
      category: 'Cosmetic',
    },
    {
      id: 'pe8',
      rewardBadge: '35% REWARDS',
      brand: 'CREED',
      title: 'Aventus Eau de Parfum Millesime',
      price: 34500,
      ciText: '+16,560 CI',
      ciText: '+51,750 CI',
      image: optimizeImageUrl('https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80', 450),
      rating: 5.0,
      category: 'Cosmetic',
    },
  ];
