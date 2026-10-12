import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Dimensions,
  Image,
  Animated,
  Platform,
  StatusBar,
  Modal,
  Share,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Vibration,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Svg, { Path, Line, Circle, Polyline, Rect } from 'react-native-svg';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing as ReanimatedEasing,
} from 'react-native-reanimated';
import { useResponsive } from '../hooks/useResponsive';
import CikkaBlurBackdrop from '../components/common/CikkaBlurBackdrop';
import { useNavVisibility } from '../context/NavVisibilityContext';
import MallShareModal from '@/components/mall/MallShareModal';
import { AnimatedHeartButton } from '@/components/mall/AnimatedHeartButton';
import { useWishlist } from '@/context/WishlistContext';
import { useCart } from '@/context/CartContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

/* ── 18 PRODUCTS CATALOG ── */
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
  specs?: string[];
  colors?: string[];
  sizes?: string[];
  sale?: boolean;
}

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

export const MALL_PRODUCTS: MallProduct[] = [
  {
    id: 'p1',
    title: 'iPhone 16 Pro Max 256GB',
    brand: 'Apple',
    category: 'Electronics',
    price: 144900,
    rating: 4.9,
    reviews: 3210,
    multiplier: 12,
    image: 'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?w=800&q=80',
    specs: ['Titanium Frame', 'A18 Pro Chip', '48MP Fusion Camera'],
    colors: ['Natural Titanium', 'Black Titanium'],
    sizes: ['256GB'],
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
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80',
    specs: ['Nitro Foam Midsole', 'Pumagrip Rubber'],
    colors: ['Electric Blue'],
    sizes: ['UK 9'],
  },
];

/* ── HELPER: CI POINTS CALCULATION ── */
export const getCIPointsForPrice = (price: number, qty = 1): string => {
  const total = (price || 0) * (qty || 1);
  let rate = 0.48;
  if (total >= 100000) {
    rate = 0.48;
  } else if (total >= 40000) {
    rate = 0.46;
  } else if (total >= 15000) {
    rate = 0.44;
  } else {
    rate = 0.42;
  }
  const pts = Math.round(total * rate);
  return pts.toLocaleString('en-IN');
};

/* ── 5 HERO AD BANNERS (Prestige Timepieces First) ── */
const BANNERS = [
  {
    id: 'Watch',
    badge: '✦ PRESTIGE TIMEPIECES',
    title1: 'Time is the',
    titleAccent: 'Rarest Luxury.',
    cta: 'Shop Collection →',
    sub: '25% off · Ends Sunday',
    gradientColors: ['#3A3C40', '#25272A'] as const,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80',
    accentColor: '#A78BFA',
    ctaBgColor: '#A78BFA',
    ctaTextColor: '#0A0315',
    badgeBorderColor: 'rgba(167, 139, 250, 0.5)',
    badgeTextColor: '#A78BFA',
  },
];

/* ── 4 LUXURY PILL CATEGORIES (Exact Match to Image 1) ── */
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

const CATEGORY_ITEMS: CategoryPillItem[] = [
  {
    id: 'Cosmetic',
    name: 'Cosmetic',
    label: 'Cosm...',
    discount: 'UP TO 45% OFF',
    topBgColor: '#F5EBE1',
    bottomImage: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
  },
  {
    id: 'Fashion',
    name: 'Fashion',
    label: 'Fashion',
    discount: 'UP TO 55% OFF',
    topBgColor: '#E8EEF8',
    bottomImage: '',
    isSplit: true,
    splitLeftImage: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&q=80',
    splitRightImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
  },
  {
    id: 'Bags',
    name: 'Bags',
    label: 'Bags',
    discount: 'UP TO 35% OFF',
    topBgColor: '#E2ECE4',
    bottomImage: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
    titleColor: '#7C3AED',
  },
  {
    id: 'Shoeswear',
    name: 'Shoeswear',
    label: 'Shoes...',
    discount: 'UP TO 50% OFF',
    topBgColor: '#FDF2F4',
    bottomImage: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
];

/* ── CIRCULAR BRANDS (Exact Match to Image 2) ── */
interface SearchBrandItem {
  id: string;
  name: string;
  type: 'apple' | 'nike' | 'sony' | 'zara' | 'rayban' | 'samsung' | 'dyson' | 'lv';
}

const SEARCH_BRANDS: SearchBrandItem[] = [
  { id: 'Apple', name: 'Apple', type: 'apple' },
  { id: 'Nike', name: 'Nike', type: 'nike' },
  { id: 'Sony', name: 'Sony', type: 'sony' },
  { id: 'Zara', name: 'Zara', type: 'zara' },
  { id: 'Ray-Ban', name: 'Ray-Ban', type: 'rayban' },
  { id: 'Samsung', name: 'Samsung', type: 'samsung' },
  { id: 'Dyson', name: 'Dyson', type: 'dyson' },
  { id: 'Louis Vuitton', name: 'Louis Vuitton', type: 'lv' },
];

/* ── TRENDING PRODUCTS (Exact Match to Images 3 & 4) ── */
const TRENDING_PRODUCTS: MallProduct[] = [
  MALL_PRODUCTS[4], // Dyson Airwrap
  MALL_PRODUCTS[5], // Louis Vuitton Neverfull
  MALL_PRODUCTS[6], // Volta Audio Volta Pro
  MALL_PRODUCTS[7], // Science Beauty Advanced Night Repair
  MALL_PRODUCTS[8], // Nike Air Max Limited Edition
  MALL_PRODUCTS[9], // Samsung Smart OLED TV 65"
  MALL_PRODUCTS[10], // Ray-Ban Aviator Classic
  MALL_PRODUCTS[11], // Samsung Galaxy Z Fold6
];

/* ── TRENDY PICKS CAROUSEL (Exact Match to Image 4) ── */
const TRENDY_PICKS = [
  {
    id: 'tp1',
    brand: 'APPLE',
    title: 'iPhone 16 Pro Max 2...',
    price: 144900,
    image: 'https://images.unsplash.com/photo-1591337676887-a217a6970a8a?w=800&q=80',
    category: 'Electronics',
    rating: 4.9,
  },
  {
    id: 'tp2',
    brand: 'NIKE',
    title: 'Air Jordan 1 Retro Hi...',
    price: 21995,
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
    category: 'Shoeswear',
    rating: 4.9,
  },
  {
    id: 'tp3',
    brand: 'SONY',
    title: 'WH-1000XM5 Wirel...',
    price: 29990,
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
    category: 'Electronics',
    rating: 4.9,
  },
  {
    id: 'tp4',
    brand: 'DIOR BEAUTY',
    title: 'Sauvage Elixir Parfu...',
    price: 18900,
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
    category: 'Cosmetic',
    rating: 4.9,
  },
];

/* ── REUSABLE INTERFACES FOR CATEGORY SECTIONS ── */
interface CuratedBrandPartner {
  id: string;
  name: string;
  category: string;
  reward: string;
  overlayTitle: string;
  image: string;
}

interface CuratedEssentialItem {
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

/* 1. BEAUTY */
const BEAUTY_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'bb0',
    name: 'Nykaa',
    category: 'Beauty',
    reward: 'REWARDS UPTO 32%',
    overlayTitle: 'NYKAA',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
  },
  {
    id: 'bb1',
    name: 'Sephora',
    category: 'Beauty',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'SEPHORA',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
  },
  {
    id: 'bb2',
    name: 'MAC',
    category: 'Beauty',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'M · A · C',
    image: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=80',
  },
  {
    id: 'bb3',
    name: 'Lakmé',
    category: 'Beauty',
    reward: 'REWARDS UPTO 28%',
    overlayTitle: 'LAKMÉ',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',
  },
  {
    id: 'bb4',
    name: 'Estée',
    category: 'Beauty',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'ESTÉE',
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80',
  },
  {
    id: 'bb5',
    name: 'Clinique',
    category: 'Beauty',
    reward: 'REWARDS UPTO 26%',
    overlayTitle: 'CLINIQUE',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=800&q=80',
  },
  {
    id: 'bb6',
    name: 'Rare Beauty',
    category: 'Beauty',
    reward: 'REWARDS UPTO 32%',
    overlayTitle: 'RARE BEAUTY',
    image: 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=800&q=80',
  },
  {
    id: 'bb7',
    name: 'Charlotte Tilbury',
    category: 'Beauty',
    reward: 'REWARDS UPTO 34%',
    overlayTitle: 'C · TILBURY',
    image: 'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=800&q=80',
  },
];

const BEAUTY_ESSENTIALS: CuratedEssentialItem[] = [
  {
    id: 'be1',
    rewardBadge: '32% REWARDS',
    brand: 'DYSON',
    title: 'Airwrap Multi-Styler Complete',
    price: 45900,
    ciText: '+22,032 CI',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80',
    rating: 4.9,
    category: 'Cosmetic',
  },
];

/* 2. FASHION */
const FASHION_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'fb1',
    name: 'Zara',
    category: 'Fashion',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'ZARA',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
  },
  {
    id: 'fb2',
    name: 'H&M',
    category: 'Fashion',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'H & M',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80',
  },
  {
    id: 'fb3',
    name: "Levi's",
    category: 'Fashion',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: "LEVI'S",
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80',
  },
  {
    id: 'fb4',
    name: 'Gucci',
    category: 'Fashion',
    reward: 'REWARDS UPTO 20%',
    overlayTitle: 'GUCCI',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800&q=80',
  },
  {
    id: 'fb5',
    name: 'Ralph Lauren',
    category: 'Fashion',
    reward: 'REWARDS UPTO 28%',
    overlayTitle: 'R · LAUREN',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80',
  },
  {
    id: 'fb6',
    name: 'Prada',
    category: 'Fashion',
    reward: 'REWARDS UPTO 24%',
    overlayTitle: 'PRADA',
    image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80',
  },
  {
    id: 'fb7',
    name: 'Calvin Klein',
    category: 'Fashion',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'CALVIN KLEIN',
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80',
  },
  {
    id: 'fb8',
    name: 'Balenciaga',
    category: 'Fashion',
    reward: 'REWARDS UPTO 22%',
    overlayTitle: 'BALENCIAGA',
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80',
  },
];

const FASHION_ESSENTIALS: CuratedEssentialItem[] = [
  {
    id: 'fe1',
    rewardBadge: '30% REWARDS',
    brand: 'ROLEX',
    title: 'Oyster Perpetual Datejust 36',
    price: 780000,
    ciText: '+3,74,400 CI',
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=800&q=80',
    rating: 4.9,
    category: 'Fashion',
  },
  {
    id: 'fe5',
    rewardBadge: '26% REWARDS',
    brand: 'ZARA',
    title: 'Tailored Wool Blend Coat',
    price: 18990,
    ciText: '+8,356 CI',
    image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&q=80',
    rating: 4.8,
    category: 'Fashion',
  },
];

/* 3. BAGS */
const BAG_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'bagb1',
    name: 'Louis Vuitton',
    category: 'Bags',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'LOUIS VUITTON',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
  },
  {
    id: 'bagb2',
    name: 'Prada',
    category: 'Bags',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'PRADA',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
  },
  {
    id: 'bagb3',
    name: 'Coach',
    category: 'Bags',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'COACH',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80',
  },
  {
    id: 'bagb4',
    name: 'Michael Kors',
    category: 'Bags',
    reward: 'REWARDS UPTO 20%',
    overlayTitle: 'MICHAEL KORS',
    image: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800&q=80',
  },
  {
    id: 'bagb5',
    name: 'Jacquemus',
    category: 'Bags',
    reward: 'REWARDS UPTO 32%',
    overlayTitle: 'JACQUEMUS',
    image: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=800&q=80',
  },
  {
    id: 'bagb6',
    name: 'Saint Laurent',
    category: 'Bags',
    reward: 'REWARDS UPTO 28%',
    overlayTitle: 'YSL',
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80',
  },
  {
    id: 'bagb7',
    name: 'Bottega Veneta',
    category: 'Bags',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'BOTTEGA',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
  },
  {
    id: 'bagb8',
    name: 'Fendi',
    category: 'Bags',
    reward: 'REWARDS UPTO 26%',
    overlayTitle: 'FENDI',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
  },
];

const BAG_ESSENTIALS: CuratedEssentialItem[] = [
  {
    id: 'bage1',
    rewardBadge: '35% REWARDS',
    brand: 'LOUIS VUITTON',
    title: 'Neverfull MM Monogram Canvas',
    price: 165000,
    ciText: '+79,200 CI',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1591561954557-26941169b49e?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&q=80',
    rating: 4.9,
    category: 'Bags',
  },
];

/* 4. SHOESWEAR */
const SHOES_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'sb1',
    name: 'Nike',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'NIKE',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
  {
    id: 'sb2',
    name: 'Jordan',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'JORDAN',
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
  },
  {
    id: 'sb3',
    name: 'Puma',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'PUMA',
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80',
  },
  {
    id: 'sb4',
    name: 'Adidas',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 20%',
    overlayTitle: 'ADIDAS',
    image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80',
  },
  {
    id: 'sb5',
    name: 'New Balance',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 28%',
    overlayTitle: 'NEW BALANCE',
    image: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80',
  },
  {
    id: 'sb6',
    name: 'On Running',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 26%',
    overlayTitle: 'ON RUNNING',
    image: 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&q=80',
  },
  {
    id: 'sb7',
    name: 'Golden Goose',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 22%',
    overlayTitle: 'GOLDEN GOOSE',
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
  },
  {
    id: 'sb8',
    name: 'McQueen',
    category: 'Shoeswear',
    reward: 'REWARDS UPTO 24%',
    overlayTitle: 'MCQUEEN',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  },
];

const SHOES_ESSENTIALS: CuratedEssentialItem[] = [
  {
    id: 'se1',
    rewardBadge: '32% REWARDS',
    brand: 'NIKE',
    title: 'Air Jordan 1 Retro High OG',
    price: 21995,
    ciText: '+10,558 CI',
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    rating: 4.8,
    category: 'Shoeswear',
  },
];

/* 5. PERFUMES */
const PERFUME_BRANDS: CuratedBrandPartner[] = [
  {
    id: 'pb1',
    name: 'Dior',
    category: 'Perfume',
    reward: 'REWARDS UPTO 35%',
    overlayTitle: 'DIOR',
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
  },
  {
    id: 'pb2',
    name: 'Tom Ford',
    category: 'Perfume',
    reward: 'REWARDS UPTO 25%',
    overlayTitle: 'TOM FORD',
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
  },
  {
    id: 'pb3',
    name: 'Chanel',
    category: 'Perfume',
    reward: 'REWARDS UPTO 30%',
    overlayTitle: 'CHANEL',
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
  },
  {
    id: 'pb4',
    name: 'YSL',
    category: 'Perfume',
    reward: 'REWARDS UPTO 20%',
    overlayTitle: 'YVES SAINT LAURENT',
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
  },
  {
    id: 'pb5',
    name: 'Armani',
    category: 'Perfume',
    reward: 'REWARDS UPTO 28%',
    overlayTitle: 'ARMANI',
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=800&q=80',
  },
  {
    id: 'pb6',
    name: 'Jo Malone',
    category: 'Perfume',
    reward: 'REWARDS UPTO 26%',
    overlayTitle: 'JO MALONE',
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
  },
  {
    id: 'pb7',
    name: 'Versace',
    category: 'Perfume',
    reward: 'REWARDS UPTO 32%',
    overlayTitle: 'VERSACE',
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
  },
  {
    id: 'pb8',
    name: 'Creed',
    category: 'Perfume',
    reward: 'REWARDS UPTO 24%',
    overlayTitle: 'CREED',
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
  },
];

const PERFUME_ESSENTIALS: CuratedEssentialItem[] = [
  {
    id: 'pe1',
    rewardBadge: '35% REWARDS',
    brand: 'DIOR BEAUTY',
    title: 'Sauvage Elixir Parfum 100ml',
    price: 18900,
    ciText: '+9,072 CI',
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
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
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=800&q=80',
    rating: 5.0,
    category: 'Cosmetic',
  },
];

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onSelectTab?: (tab: string) => void;
  onBack?: () => void;
  isActive?: boolean;
}

export default function MallScreen({ onNavigate, onSelectTab, isActive = true }: MallScreenProps) {
  const { appWidth, appHeight } = useResponsiveLayout();
  const [search, setSearch] = useState('');
  const searchInputRef = useRef<TextInput>(null);

  // Smart Search ticker animation (vertical slide transition matching Reward Store)
  const [smartWordIdx, setSmartWordIdx] = useState(0);
  const smartSlideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      smartSlideAnim.setValue(0);
      Animated.timing(smartSlideAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setSmartWordIdx((prev) => (prev + 1) % MALL_SMART_SEARCH_ITEMS.length);
          smartSlideAnim.setValue(0);
        }
      });
    }, 2800);
    return () => clearInterval(timer);
  }, [smartSlideAnim]);

  const nextSmartWordIdx = (smartWordIdx + 1) % MALL_SMART_SEARCH_ITEMS.length;

  const filteredProducts = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.trim().toLowerCase();
    return MALL_PRODUCTS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [search]);

  const { wishlist, wishlistCount, isFavorite, toggleWishlist } = useWishlist();
  const { cartCount } = useCart();
  const badgeScaleAnim = useRef(new Animated.Value(1)).current;
  const prevWishlistCount = useRef(wishlistCount);

  const { insets } = useResponsive();
  const { onScrollHandler, onScrollEndHandler } = useNavVisibility();
  const [activeBanner, setActiveBanner] = useState(0);
  const activeBannerRef = useRef(0);
  const bannerScrollRef = useRef<ScrollView>(null);
  const isUserInteractingWithBannerRef = useRef(false);
  const bannerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    activeBannerRef.current = activeBanner;
  }, [activeBanner]);

  const startBannerAutoSlide = useCallback(() => {
    if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
    if (!isActive) return;

    bannerIntervalRef.current = setInterval(() => {
      if (isUserInteractingWithBannerRef.current) return;
      const slideWidth = Math.max(appWidth - 32, 280);
      const nextIdx = (activeBannerRef.current + 1) % BANNERS.length;
      bannerScrollRef.current?.scrollTo({
        x: nextIdx * slideWidth,
        animated: true,
      });
      setActiveBanner(nextIdx);
    }, 3600);
  }, [isActive, appWidth]);

  useEffect(() => {
    startBannerAutoSlide();
    return () => {
      if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
    };
  }, [startBannerAutoSlide]);

  // Infinite Scroll State
  const [infiniteProducts, setInfiniteProducts] = useState<MallProduct[]>(MALL_PRODUCTS);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Reanimated GPU-Accelerated Fluid Luxury Entrance (Runs 100% on Native UI Thread)
  const screenProgress = useSharedValue(isActive ? 1 : 0);
  const bannerProgress = useSharedValue(isActive ? 1 : 0);
  const catalogProgress = useSharedValue(isActive ? 1 : 0);

  useEffect(() => {
    if (isActive) {
      // Sleek iOS-grade coordinated entrance on the native UI thread
      screenProgress.value = withTiming(1, {
        duration: 260,
        easing: ReanimatedEasing.bezier(0.16, 1, 0.3, 1),
      });

      bannerProgress.value = withSpring(1, {
        damping: 22,
        stiffness: 240,
        mass: 0.65,
      });

      catalogProgress.value = withDelay(
        35,
        withSpring(1, {
          damping: 24,
          stiffness: 250,
          mass: 0.7,
        })
      );
    } else {
      screenProgress.value = 0;
      bannerProgress.value = 0;
      catalogProgress.value = 0;
    }
  }, [isActive]);

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [{ translateY: (1 - screenProgress.value) * -12 }],
  }));

  const bannerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [
      { translateY: (1 - bannerProgress.value) * 16 },
      { scale: 0.96 + bannerProgress.value * 0.04 },
    ],
  }));

  const categoriesAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [{ translateY: (1 - catalogProgress.value) * 14 }],
  }));

  const catalogAnimatedStyle = useAnimatedStyle(() => ({
    opacity: screenProgress.value,
    transform: [{ translateY: (1 - catalogProgress.value) * 16 }],
  }));

  // Hold / Long Press Preview Modal State
  interface OriginLayout {
    x: number;
    y: number;
    width: number;
    height: number;
  }
  const [previewProduct, setPreviewProduct] = useState<MallProduct | null>(null);
  const [modalMode, setModalMode] = useState<'preview' | 'share'>('preview');
  const [originLayout, setOriginLayout] = useState<OriginLayout | null>(null);
  const animProgress = useRef(new Animated.Value(0)).current;
  const shareMorphAnim = useRef(new Animated.Value(0)).current;
  const cardRefs = useRef<Record<string, View | null>>({});

  // Open Product Details on normal tap
  const handleProductPress = (product: MallProduct) => {
    if (onNavigate) {
      onNavigate('mall-product', { id: product.id, product: JSON.stringify(product), from: 'mall' });
    }
  };

  // Trigger Hold / Long Press Pop-up Modal with Origin Measurement
  const handleProductHold = (product: MallProduct, productId?: string) => {
    try {
      Vibration.vibrate(25);
    } catch (_) {}

    const key = productId || product.id;
    const targetRef = cardRefs.current[key];

    const triggerOpen = (layout: OriginLayout | null) => {
      setOriginLayout(layout);
      setModalMode('preview');
      setPreviewProduct(product);
      animProgress.setValue(0);
      shareMorphAnim.setValue(0);

      Animated.spring(animProgress, {
        toValue: 1,
        damping: 20,
        mass: 0.8,
        stiffness: 155,
        useNativeDriver: true,
      }).start();
    };

    if (targetRef && targetRef.measureInWindow) {
      targetRef.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          triggerOpen({ x, y, width, height });
        } else {
          triggerOpen(null);
        }
      });
    } else {
      triggerOpen(null);
    }
  };

  const handleOpenShareDirect = () => {
    try {
      Vibration.vibrate(20);
    } catch (_) {}
    setModalMode('share');
    shareMorphAnim.setValue(0);
    Animated.spring(shareMorphAnim, {
      toValue: 1,
      damping: 20,
      mass: 0.8,
      stiffness: 160,
      useNativeDriver: true,
    }).start();
  };

  const closePreview = () => {
    Animated.timing(animProgress, {
      toValue: 0,
      duration: 200,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start(() => {
      setPreviewProduct(null);
      setOriginLayout(null);
      setModalMode('preview');
      shareMorphAnim.setValue(0);
    });
  };

  const handleCategoryPress = (category: string) => {
    if (onNavigate) {
      onNavigate('mall-category', { category });
    }
  };

  const handleCartPress = () => {
    if (onNavigate) {
      onNavigate('cart');
    }
  };

  const handleWishlistPress = () => {
    if (onNavigate) {
      onNavigate('mall-category', { category: 'wishlist' });
    }
  };

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    onScrollHandler(event);
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    if (contentOffset && contentOffset.y > 300 && contentSize && contentSize.height > 800) {
      const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 250;
      if (isCloseToBottom && !isLoadingMore) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setInfiniteProducts((prev) => [
            ...prev,
            ...MALL_PRODUCTS.map((p) => ({
              ...p,
              id: `${p.id}-inf-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            })),
          ]);
          setIsLoadingMore(false);
        }, 800);
      }
    }
  }, [onScrollHandler, isLoadingMore]);

  // Brand Logo Renderer
  const renderBrandLogo = (type: string) => {
    switch (type) {
      case 'apple':
        return (
          <Svg width={22} height={26} viewBox="0 0 170 170" fill="#ffffff">
            <Path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.08-7.71-7.94-12.04-14.58-6.19-9.5-11.06-20.17-14.61-32.02-3.56-11.85-5.34-23.01-5.34-33.49 0-14.07 3.52-25.75 10.56-35.03 7.04-9.28 16.03-14.04 26.97-14.28 4.9.12 10.35 1.41 16.36 3.86 6.01 2.45 9.94 3.74 11.78 3.86 1.7.12 5.73-1.25 12.08-4.1 6.35-2.86 11.96-4.09 16.82-3.7 12.44.97 22.25 5.56 29.43 13.78-10.83 6.54-16.14 15.65-15.93 27.34.22 9.09 3.75 16.82 10.59 23.18 6.84 6.36 15.11 10.05 24.81 11.08-2.07 6.42-4.66 13.1-7.78 20.03zM119.22 33.64c0-7.23 2.62-13.9 7.85-20.03 5.23-6.13 11.83-10.15 19.8-12.06.33 1.1.49 2.14.49 3.12 0 7.23-2.72 14.06-8.15 20.48-5.43 6.42-12.05 10.23-19.86 11.44-.09-.98-.13-1.96-.13-2.95z" />
          </Svg>
        );
      case 'nike':
        return (
          <Svg width={28} height={16} viewBox="0 0 24 24" fill="#ffffff">
            <Path d="M21.707 5.293c-.47-.47-1.27-.42-2.12.15-2.52 1.68-6.9 5.37-10.88 9.35-1.92 1.92-3.4 3.75-4.27 5.12-.4.63-.58 1.1-.53 1.34.05.23.28.39.69.4.53.01 1.25-.16 2.14-.54 2.15-.92 5.17-2.92 8.78-5.74 3.73-2.92 6.64-5.83 7.85-7.85.66-1.1.37-1.74-.66-2.23z" />
          </Svg>
        );
      case 'sony':
        return (
          <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>
            SONY
          </Text>
        );
      case 'zara':
        return (
          <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2 }}>
            ZARA
          </Text>
        );
      case 'rayban':
        return (
          <Text style={{ color: '#ffffff', fontSize: 10.5, fontWeight: '900', fontStyle: 'italic' }}>
            Ray•Ban
          </Text>
        );
      case 'samsung':
        return (
          <Text style={{ color: '#ffffff', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8 }}>
            SAMSUNG
          </Text>
        );
      case 'dyson':
        return (
          <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 }}>
            dyson
          </Text>
        );
      case 'lv':
      default:
        return (
          <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '900', letterSpacing: 1 }}>
            LV
          </Text>
        );
    }
  };

  /* ── 2-COLUMN STANDARD PRODUCT CARD (Exact Box Background Match) ── */
  const renderProductCard = (p: MallProduct) => {
    const isFav = isFavorite(p.id);
    const ciPts = getCIPointsForPrice(p.price, 1);

    return (
      <View
        key={p.id}
        ref={(el) => {
          cardRefs.current[p.id] = el;
        }}
        collapsable={false}
        style={{ flex: 1, position: 'relative' }}
      >
        <TouchableOpacity
          style={styles.cardContainer}
          activeOpacity={0.88}
          onPress={() => handleProductPress(p)}
          onLongPress={() => handleProductHold(p, p.id)}
          delayLongPress={220}
        >
          {/* Card Image Container */}
          <View style={styles.cardImageWrap}>
            <Image source={{ uri: p.image }} style={styles.cardImage} resizeMode="cover" />
          </View>

          {/* Card Info Container with Tinted Background */}
          <View style={styles.cardInfoWrap}>
            {/* Brand & Star Rating Row */}
            <View style={styles.cardBrandRow}>
              <Text style={styles.cardBrandText} numberOfLines={1}>
                {p.brand?.toUpperCase() || 'OFFICIAL'}
              </Text>
              <View style={styles.cardRatingWrap}>
                <Text style={styles.cardStar}>★</Text>
                <Text style={styles.cardRatingScore}>{p.rating ? p.rating.toFixed(1) : '4.9'}</Text>
              </View>
            </View>

            {/* Product Title */}
            <Text style={styles.cardTitle} numberOfLines={1}>
              {p.title}
            </Text>

            {/* Price & CI Points Badge Row */}
            <View style={styles.cardPriceRow}>
              <Text style={styles.cardPriceText}>
                ₹{p.price.toLocaleString('en-IN')}
              </Text>
              <View style={styles.cardPointsBadge}>
                <Text style={styles.cardPointsBadgeText}>
                  +{ciPts}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Wishlist Button floating top-right (Image 1 Style) */}
        <AnimatedHeartButton
          isFav={isFav}
          onPress={() => toggleWishlist(p.id)}
          size={17}
          buttonSize={36}
          style={styles.cardHeartBtn}
        />
      </View>
    );
  };

  /* ── 2-COLUMN CURATED ESSENTIALS CARD (Matching Screenshot Box) ── */
  const renderCuratedEssentialCard = (item: CuratedEssentialItem) => {
    const isFav = isFavorite(item.id);
    const rewardPts = getCIPointsForPrice(item.price, 1);

    return (
      <View
        key={item.id}
        ref={(el) => {
          cardRefs.current[item.id] = el;
        }}
        collapsable={false}
        style={{ flex: 1, position: 'relative' }}
      >
        <TouchableOpacity
          style={styles.cardContainer}
          activeOpacity={0.88}
          onPress={() => handleProductPress(item as any)}
          onLongPress={() => handleProductHold(item as any, item.id)}
          delayLongPress={220}
        >
          {/* Card Image Container (Clean Image Match) */}
          <View style={styles.cardImageWrap}>
            <Image source={{ uri: item.image }} style={styles.cardImage} resizeMode="cover" />
          </View>

          {/* Card Info Area with Soft Tinted Ice-Blue Slate Background (#EDF3F9) */}
          <View style={styles.cardInfoWrap}>
            {/* Brand & Star Rating Row */}
            <View style={styles.cardBrandRow}>
              <Text style={styles.cardBrandText} numberOfLines={1}>
                {item.brand.toUpperCase()}
              </Text>
              <View style={styles.cardRatingWrap}>
                <Text style={styles.cardStar}>★</Text>
                <Text style={styles.cardRatingScore}>
                  {item.rating ? item.rating.toFixed(1) : '4.9'}
                </Text>
              </View>
            </View>

            {/* Product Title */}
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>

            {/* Price & Reward Points Pill Badge Row */}
            <View style={styles.cardPriceRow}>
              <Text style={styles.cardPriceText}>₹{item.price.toLocaleString('en-IN')}</Text>
              <View style={styles.cardPointsBadge}>
                <Text style={styles.cardPointsBadgeText}>+{rewardPts}</Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Wishlist Button floating top-right (Image 1 Style) */}
        <AnimatedHeartButton
          isFav={isFav}
          onPress={() => toggleWishlist(item.id)}
          size={17}
          buttonSize={36}
          style={styles.cardHeartBtn}
        />
      </View>
    );
  };

  const chunkProductsInPairs = <T,>(items: T[]): T[][] => {
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += 2) {
      chunks.push(items.slice(i, i + 2));
    }
    return chunks;
  };

  const renderProductGrid = (items: MallProduct[]) => {
    const pairs = chunkProductsInPairs(items);
    return (
      <View style={styles.gridContainer}>
        {pairs.map((pair, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.gridRow}>
            {pair.map(renderProductCard)}
            {pair.length === 1 && (
              <View style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
            )}
          </View>
        ))}
      </View>
    );
  };

  /* ── REUSABLE CURATED CATEGORY SECTION (Dark Partner Section + 2-Col Essentials) ── */
  const renderCuratedCategoryGroup = (
    sectionTitle: string,
    exploreTitle: string,
    brands: CuratedBrandPartner[],
    essentialsTitle: string,
    essentials: CuratedEssentialItem[],
    categoryId: string
  ) => {
    return (
      <View style={{ gap: 16 }}>
        {/* Dark Partner Container ("Earn More on ...") */}
        <View style={styles.beautyPartnerSection}>
          <View style={styles.beautyPartnerHeaderRow}>
            <Text style={styles.beautyPartnerTitle}>{sectionTitle}</Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress(categoryId)}>
              <Text style={styles.beautyPartnerExploreBtn}>{exploreTitle} →</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.beautyPartnerScrollContent}
          >
            {brands.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.beautyBrandCard}
                activeOpacity={0.88}
                onPress={() => handleCategoryPress(categoryId)}
              >
                <View style={styles.beautyBrandImageWrap}>
                  <Image source={{ uri: item.image }} style={styles.beautyBrandImg} resizeMode="cover" />
                  <View style={styles.beautyBrandOverlayBadge}>
                    <Text style={styles.beautyBrandOverlayText}>{item.overlayTitle}</Text>
                  </View>
                </View>
                <View style={styles.beautyBrandInfo}>
                  <Text style={styles.beautyBrandName}>{item.name}</Text>
                  <Text style={styles.beautyBrandCategory}>{item.category}</Text>
                  <Text style={styles.beautyBrandReward}>{item.reward}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Essentials 2-Column Grid */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{essentialsTitle}</Text>
            <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress(categoryId)}>
              <Text style={styles.viewAllBtn}>View All →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.gridContainer}>
            {chunkProductsInPairs(essentials).map((pair, rowIndex) => (
              <View key={`row-${rowIndex}`} style={styles.gridRow}>
                {pair.map(renderCuratedEssentialCard)}
                {pair.length === 1 && (
                  <View style={[styles.cardContainer, { opacity: 0 }]} pointerEvents="none" />
                )}
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Safe Area Top Offset */}
      <View style={[styles.safeAreaTop, { height: insets.top || 24 }]} />

      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onScrollEndDrag={onScrollEndHandler}
        onMomentumScrollEnd={onScrollEndHandler}
      >
        {/* ── 1. HEADER + SEARCH BAR (Image 1) ── */}
        <Reanimated.View style={headerAnimatedStyle}>
          {/* Header Bar */}
          <View style={styles.headerBar}>
            <View style={styles.headerTitleWrap}>
              <Text style={styles.headerMainTitle}>Cikka Mall</Text>
              <Text style={styles.headerSubTitle}>Credit Card Exclusive</Text>
            </View>

            <View style={styles.headerIconsRow}>
              {/* Wishlist Button (Outline Heart + Red Badge) */}
              <TouchableOpacity
                style={styles.headerIconBtn}
                activeOpacity={0.8}
                onPress={handleWishlistPress}
              >
                <Svg
                  width={21}
                  height={21}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </Svg>
                {wishlistCount > 0 && (
                  <Animated.View
                    style={[
                      styles.wishlistBadge,
                      { transform: [{ scale: badgeScaleAnim }] },
                    ]}
                  >
                    <Text style={styles.badgeText}>{wishlistCount}</Text>
                  </Animated.View>
                )}
              </TouchableOpacity>

              {/* Shopping Bag Button (Outline Bag + Purple Badge) */}
              <TouchableOpacity
                style={styles.headerIconBtn}
                activeOpacity={0.8}
                onPress={handleCartPress}
              >
                <Svg
                  width={21}
                  height={21}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <Line x1="3" y1="6" x2="21" y2="6" />
                  <Path d="M16 10a4 4 0 0 1-8 0" />
                </Svg>
                {cartCount > 0 && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.badgeText}>{cartCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Search Bar with Filter Sliders & Smart Animated Ticker */}
          <View style={[styles.searchBarOuter, { marginTop: 12 }]}>
            <TouchableOpacity
              style={styles.searchBarInner}
              activeOpacity={0.9}
              onPress={() => searchInputRef.current?.focus()}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                <Circle cx={11} cy={11} r={8} />
                <Line x1="21" y1="21" x2="16.65" y2="16.65" />
              </Svg>

              <View style={styles.searchInputContainer}>
                {!search ? (
                  <View style={styles.smartSearchRow} pointerEvents="none">
                    <Text style={styles.smartSearchPrefixText}>SEARCH BY </Text>
                    <View style={styles.smartSearchClipper}>
                      <Animated.View
                        style={[
                          styles.smartSearchWordWrapper,
                          {
                            transform: [
                              {
                                translateY: smartSlideAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0, -22],
                                }),
                              },
                            ],
                            opacity: smartSlideAnim.interpolate({
                              inputRange: [0, 0.75, 1],
                              outputRange: [1, 0.2, 0],
                            }),
                          },
                        ]}
                      >
                        <Text style={styles.smartSearchWordText} numberOfLines={1}>
                          {MALL_SMART_SEARCH_ITEMS[smartWordIdx]}
                        </Text>
                      </Animated.View>
                      <Animated.View
                        style={[
                          styles.smartSearchWordWrapper,
                          {
                            transform: [
                              {
                                translateY: smartSlideAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [22, 0],
                                }),
                              },
                            ],
                            opacity: smartSlideAnim.interpolate({
                              inputRange: [0, 0.25, 1],
                              outputRange: [0, 0.8, 1],
                            }),
                          },
                        ]}
                      >
                        <Text style={styles.smartSearchWordText} numberOfLines={1}>
                          {MALL_SMART_SEARCH_ITEMS[nextSmartWordIdx]}
                        </Text>
                      </Animated.View>
                    </View>
                  </View>
                ) : null}

                <TextInput
                  ref={searchInputRef}
                  style={styles.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  returnKeyType="search"
                  autoCapitalize="none"
                />
              </View>

              {search.length > 0 && (
                <TouchableOpacity
                  style={styles.searchClearBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    setSearch('');
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.7}
                >
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                    <Line x1="18" y1="6" x2="6" y2="18" />
                    <Line x1="6" y1="6" x2="18" y2="18" />
                  </Svg>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.filterBtn}
                activeOpacity={0.8}
                onPress={(e) => {
                  e.stopPropagation();
                  handleCategoryPress('all');
                }}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.2}>
                  <Line x1="4" y1="21" x2="4" y2="14" />
                  <Line x1="4" y1="10" x2="4" y2="3" />
                  <Line x1="12" y1="21" x2="12" y2="12" />
                  <Line x1="12" y1="8" x2="12" y2="3" />
                  <Line x1="20" y1="21" x2="20" y2="16" />
                  <Line x1="20" y1="12" x2="20" y2="3" />
                  <Line x1="1" y1="14" x2="7" y2="14" />
                  <Line x1="9" y1="8" x2="15" y2="8" />
                  <Line x1="17" y1="16" x2="23" y2="16" />
                </Svg>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        </Reanimated.View>

        {search.trim().length > 0 ? (
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                {filteredProducts.length} {filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'} FOUND
              </Text>
            </View>
            {filteredProducts.length === 0 ? (
              <View style={styles.emptySearchContainer}>
                <Text style={styles.emptySearchTitle}>No products found for "{search}"</Text>
                <Text style={styles.emptySearchSubtitle}>
                  Try searching for Apple, Nike, Sony, Shoeswear, or Electronics
                </Text>
              </View>
            ) : (
              renderProductGrid(filteredProducts)
            )}
          </View>
        ) : (
          <>
        {/* ── 2. HERO AD BANNER CAROUSEL (Image 1) ── */}
        <Reanimated.View style={bannerAnimatedStyle}>
          <View style={styles.bannerContainer}>
            <ScrollView
              ref={bannerScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScrollBeginDrag={() => {
                isUserInteractingWithBannerRef.current = true;
                if (bannerIntervalRef.current) clearInterval(bannerIntervalRef.current);
              }}
              onScrollEndDrag={() => {
                setTimeout(() => {
                  isUserInteractingWithBannerRef.current = false;
                  startBannerAutoSlide();
                }, 2200);
              }}
              onMomentumScrollEnd={(e) => {
                const slideWidth = Math.max(appWidth - 32, 280);
                const page = Math.round(e.nativeEvent.contentOffset.x / slideWidth);
                setActiveBanner(page);
                isUserInteractingWithBannerRef.current = false;
                startBannerAutoSlide();
              }}
            >
              {BANNERS.map((banner) => (
                <TouchableOpacity
                  key={banner.id}
                  style={[styles.bannerSlide, { width: appWidth - 32 }]}
                  activeOpacity={0.94}
                  onPress={() => handleCategoryPress(banner.id)}
                >
                  <LinearGradient
                    colors={banner.gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFillObject}
                  />

                  {/* Floating Product Image on Right */}
                  <Image
                    source={{ uri: banner.image }}
                    style={styles.bannerWatchImage}
                    resizeMode="contain"
                  />

                  {/* Top Badge */}
                  <View style={[styles.bannerBadge, { borderColor: banner.badgeBorderColor }]}>
                    <Text style={[styles.bannerBadgeText, { color: banner.badgeTextColor }]}>
                      {banner.badge}
                    </Text>
                  </View>

                  {/* Main Content */}
                  <View style={styles.bannerContent}>
                    <Text style={styles.bannerTitle}>
                      {banner.title1}
                      {'\n'}
                      <Text style={{ color: banner.accentColor }}>{banner.titleAccent}</Text>
                    </Text>

                    <View style={styles.bannerBottomRow}>
                      <TouchableOpacity
                        style={[styles.bannerCtaBtn, { backgroundColor: banner.ctaBgColor }]}
                        activeOpacity={0.85}
                        onPress={() => handleCategoryPress(banner.id)}
                      >
                        <Text style={[styles.bannerCtaText, { color: banner.ctaTextColor }]}>
                          {banner.cta}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.bannerSubText}>{banner.sub}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Pagination Dots */}
            <View style={styles.bannerDotsWrap}>
              {BANNERS.map((_, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.7}
                  onPress={() => {
                    const slideWidth = Math.max(appWidth - 32, 280);
                    bannerScrollRef.current?.scrollTo({ x: idx * slideWidth, animated: true });
                    setActiveBanner(idx);
                    startBannerAutoSlide();
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <View
                    style={[
                      styles.bannerDot,
                      idx === activeBanner && styles.bannerDotActive,
                    ]}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Reanimated.View>

        {/* ── 3. CATEGORIES (4 Vertical Pill Cards - Image 1) ── */}
        <Reanimated.View style={categoriesAnimatedStyle}>
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionCategoryHeader}>CATEGORIES</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                <Text style={styles.viewAllBtn}>View All →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.categoriesRow}>
              {CATEGORY_ITEMS.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.categoryPillCard}
                  activeOpacity={0.88}
                  onPress={() => handleCategoryPress(cat.id)}
                >
                  {/* Top Portion with Color & Labels */}
                  <View style={[styles.categoryPillTop, { backgroundColor: cat.topBgColor }]}>
                    <Text
                      style={[
                        styles.categoryPillTitle,
                        cat.titleColor && { color: cat.titleColor },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.label}
                    </Text>
                    <Text style={styles.categoryPillDiscount}>
                      {cat.discount}
                    </Text>
                  </View>

                  {/* Bottom Portion with Image (or Split for Fashion) */}
                  <View style={styles.categoryPillBottom}>
                    {cat.isSplit ? (
                      <View style={styles.splitCategoryImages}>
                        <Image
                          source={{ uri: cat.splitLeftImage }}
                          style={styles.splitImgLeft}
                          resizeMode="cover"
                        />
                        <Image
                          source={{ uri: cat.splitRightImage }}
                          style={styles.splitImgRight}
                          resizeMode="cover"
                        />
                      </View>
                    ) : (
                      <Image
                        source={{ uri: cat.bottomImage }}
                        style={styles.categorySingleImg}
                        resizeMode="cover"
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Reanimated.View>

        {/* ── 4. FEATURED PRIVILEGES (2-Column Grid - Images 1 & 2) ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Featured Privileges</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                <Text style={styles.viewAllBtn}>View All →</Text>
              </TouchableOpacity>
            </View>

            {renderProductGrid(MALL_PRODUCTS.slice(0, 4))}
          </View>
        </Reanimated.View>

        {/* ── 5. SEARCH BY BRANDS (Circular Badges - Image 2) ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionCategoryHeader}>SEARCH BY BRANDS</Text>
              <Text style={styles.brandSwipeHeader}>Swipe →</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.brandsCircleScrollContent}
            >
              {SEARCH_BRANDS.map((b) => (
                <TouchableOpacity
                  key={b.id}
                  style={styles.brandCircleItem}
                  activeOpacity={0.85}
                  onPress={() => handleCategoryPress(b.id)}
                >
                  <View style={styles.brandCircleBadge}>
                    {renderBrandLogo(b.type)}
                  </View>
                  <Text style={styles.brandCircleLabel} numberOfLines={1}>{b.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Reanimated.View>

        {/* ── 6. TRENDING 🔥 (2-Column Grid - Images 3 & 4) ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Trending 🔥</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                <Text style={styles.viewAllBtn}>View All →</Text>
              </TouchableOpacity>
            </View>

            {renderProductGrid(TRENDING_PRODUCTS)}
          </View>
        </Reanimated.View>

        {/* ── 7. TRENDY PICKS (Horizontal Carousel - Image 4) ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Trendy Picks</Text>
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCategoryPress('all')}>
                <Text style={styles.viewAllBtn}>Explore →</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.trendyPicksScrollContent}
            >
              {TRENDY_PICKS.map((item) => (
                <View key={item.id} style={{ position: 'relative' }}>
                  <TouchableOpacity
                    style={styles.trendyPickCard}
                    activeOpacity={0.88}
                    onPress={() => handleProductPress(item as any)}
                  >
                    <View style={styles.trendyPickImgWrap}>
                      <Image source={{ uri: item.image }} style={styles.trendyPickImg} resizeMode="cover" />
                    </View>
                    <View style={styles.trendyPickInfo}>
                      <Text style={styles.trendyPickBrand}>{item.brand}</Text>
                      <Text style={styles.trendyPickTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.trendyPickPrice}>₹{item.price.toLocaleString('en-IN')}</Text>
                    </View>
                  </TouchableOpacity>
                  <AnimatedHeartButton
                    isFav={isFavorite(item.id)}
                    onPress={() => toggleWishlist(item.id)}
                    size={15}
                    buttonSize={32}
                    style={styles.cardHeartBtn}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        </Reanimated.View>

        {/* ── 8. CURATED CATEGORY 1: BEAUTY & COSMETICS ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          {renderCuratedCategoryGroup(
            'Earn More on Beauty',
            'Explore More',
            BEAUTY_BRANDS,
            'Beauty Essentials (8)',
            BEAUTY_ESSENTIALS,
            'Cosmetic'
          )}
        </Reanimated.View>

        {/* ── 9. CURATED CATEGORY 2: FASHION ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          {renderCuratedCategoryGroup(
            'Earn More on Fashion',
            'Explore More',
            FASHION_BRANDS,
            'Fashion Essentials (8)',
            FASHION_ESSENTIALS,
            'Fashion'
          )}
        </Reanimated.View>

        {/* ── 10. CURATED CATEGORY 3: BAGS & ACCESSORIES ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          {renderCuratedCategoryGroup(
            'Earn More on Bags',
            'Explore More',
            BAG_BRANDS,
            'Bag Essentials (8)',
            BAG_ESSENTIALS,
            'Bags'
          )}
        </Reanimated.View>

        {/* ── 11. CURATED CATEGORY 4: SHOESWEAR & SNEAKERS ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          {renderCuratedCategoryGroup(
            'Earn More on Shoeswear',
            'Explore More',
            SHOES_BRANDS,
            'Shoeswear Essentials (8)',
            SHOES_ESSENTIALS,
            'Shoeswear'
          )}
        </Reanimated.View>

        {/* ── 12. CURATED CATEGORY 5: PERFUMES & FRAGRANCES ── */}
        <Reanimated.View style={catalogAnimatedStyle}>
          {renderCuratedCategoryGroup(
            'Earn More on Perfumes',
            'Explore More',
            PERFUME_BRANDS,
            'Perfume Essentials (8)',
            PERFUME_ESSENTIALS,
            'Cosmetic'
          )}
        </Reanimated.View>
        </>
        )}

        {/* Generous bottom spacing for floating bottom navigation bar */}
        <View style={{ height: 130 }} />
      </ScrollView>

      {/* ── 13. HOLD / LONG-PRESS POP-UP PREVIEW & DIRECT SHARE MODAL ── */}
      {previewProduct && (() => {
        const TARGET_CARD_W = Math.min(appWidth - 40, 360);
        const targetCenterX = appWidth / 2;
        const targetCenterY = appHeight / 2;

        const originCenterX = originLayout ? originLayout.x + originLayout.width / 2 : targetCenterX;
        const originCenterY = originLayout ? originLayout.y + originLayout.height / 2 : targetCenterY + 40;
        const deltaX = originCenterX - targetCenterX;
        const deltaY = originCenterY - targetCenterY;
        const initialScale = originLayout
          ? Math.max(0.35, Math.min(0.85, originLayout.width / TARGET_CARD_W))
          : 0.88;

        const cardScale = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [initialScale, 1],
        });

        const cardTranslateX = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [deltaX, 0],
        });

        const cardTranslateY = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [deltaY, 0],
        });

        const cardOpacity = animProgress.interpolate({
          inputRange: [0, 0.15, 1],
          outputRange: [0, 0.95, 1],
        });

        const backdropOpacity = animProgress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 1],
        });

        return (
          <Modal
            visible={!!previewProduct}
            transparent
            animationType="none"
            onRequestClose={closePreview}
            statusBarTranslucent
          >
            <View style={styles.previewModalContainer}>
              <CikkaBlurBackdrop opacityAnim={backdropOpacity} onPress={closePreview} />

              {/* Mode 1: Product Preview Card */}
              {modalMode === 'preview' && (
                <Animated.View
                  style={[
                    styles.previewCardOuter,
                    {
                      opacity: cardOpacity,
                      transform: [
                        { translateX: cardTranslateX },
                        { translateY: cardTranslateY },
                        { scale: cardScale },
                      ],
                    },
                  ]}
                  pointerEvents="box-none"
                >
                  <TouchableOpacity
                    style={styles.previewCardTouchable}
                    activeOpacity={0.96}
                    onPress={closePreview}
                  >
                    <View style={styles.previewCard}>
                      <View style={styles.previewImageWrap}>
                        <Image
                          key={`preview-img-${previewProduct.id}`}
                          source={{
                            uri:
                              previewProduct.image ||
                              (previewProduct as any).imageUrl ||
                              (previewProduct as any).img ||
                              'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
                          }}
                          style={styles.previewImage}
                          resizeMode="cover"
                        />

                        <AnimatedHeartButton
                          isFav={isFavorite(previewProduct.id)}
                          onPress={() => toggleWishlist(previewProduct.id)}
                          size={18}
                          buttonSize={38}
                          style={styles.previewHeartBtn}
                        />
                      </View>

                      <View style={styles.previewBody}>
                        <View style={styles.previewBrandRow}>
                          <Text style={styles.previewBrandText}>
                            {previewProduct.brand?.toUpperCase() || 'OFFICIAL STORE'}
                          </Text>
                          <View style={styles.previewRatingWrap}>
                            <Text style={styles.previewStar}>★</Text>
                            <Text style={styles.previewRatingScore}>
                              {previewProduct.rating ? previewProduct.rating.toFixed(1) : '4.9'}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.previewTitle} numberOfLines={2}>
                          {previewProduct.title}
                        </Text>

                        <Text style={styles.previewSubtitle} numberOfLines={1}>
                          {previewProduct.specs?.join(' • ') || 'Premium Quality • Official Cikka Mall'}
                        </Text>

                        <View style={styles.previewPriceRow}>
                          <View>
                            <Text style={styles.previewPriceLabel}>EXCLUSIVE PRICE</Text>
                            <Text style={styles.previewPriceValue}>
                              ₹{previewProduct.price.toLocaleString('en-IN')}
                            </Text>
                          </View>

                          <View style={styles.previewOfferPill}>
                            <Text style={styles.previewOfferPillText}>
                              +{getCIPointsForPrice(previewProduct.price, 1)} CI Pts
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    <View style={styles.previewShareCenterWrap}>
                      <TouchableOpacity
                        style={styles.previewShareCircleBtn}
                        activeOpacity={0.8}
                        onPress={handleOpenShareDirect}
                      >
                        <Svg
                          width={22}
                          height={22}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                          <Polyline points="16 6 12 2 8 6" />
                          <Line x1="12" y1="2" x2="12" y2="15" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* Mode 2: Direct Share Modal */}
              {modalMode === 'share' && (
                <Animated.View
                  style={[
                    styles.previewCardOuter,
                    {
                      opacity: shareMorphAnim,
                      transform: [
                        {
                          scale: shareMorphAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.92, 1],
                          }),
                        },
                        {
                          translateY: shareMorphAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [16, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                  pointerEvents="box-none"
                >
                  <MallShareModal
                    visible={true}
                    product={previewProduct}
                    onClose={closePreview}
                    isDirectContent={true}
                  />
                </Animated.View>
              )}
            </View>
          </Modal>
        );
      })()}
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  safeAreaTop: {
    height: Platform.OS === 'ios' ? 46 : StatusBar.currentHeight || 24,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: '#ffffff',
    width: '100%',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 130,
    gap: 22,
  },

  /* ── 1. HEADER (Image 1) ── */
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  headerTitleWrap: {
    flexDirection: 'column',
  },
  headerMainTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  headerSubTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  headerIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EDF3F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  wishlistBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 10,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    zIndex: 10,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
  },

  /* ── 2. SEARCH BAR (Image 1) ── */
  searchBarOuter: {
    width: '100%',
  },
  searchBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    backgroundColor: '#F1F5F9',
    borderRadius: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
  },
  searchInputContainer: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    justifyContent: 'center',
    position: 'relative',
  },
  searchInput: {
    width: '100%',
    height: '100%',
    fontSize: 14,
    fontWeight: '500',
    color: '#09090b',
    backgroundColor: 'transparent',
    zIndex: 2,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  smartSearchRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as any) : {}),
  },
  smartSearchPrefixText: {
    color: '#64748b',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  smartSearchClipper: {
    flex: 1,
    height: 24,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  smartSearchWordWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  smartSearchWordText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  searchClearBtn: {
    padding: 6,
    marginRight: 6,
  },
  emptySearchContainer: {
    paddingVertical: 36,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySearchTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySearchSubtitle: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
  filterBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── 3. HERO DROP BANNER (Image 1) ── */
  bannerContainer: {
    width: '100%',
    height: 230,
    borderRadius: 26,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 6,
  },
  bannerSlide: {
    height: 230,
    position: 'relative',
    justifyContent: 'space-between',
    padding: 20,
  },
  bannerWatchImage: {
    position: 'absolute',
    right: -20,
    top: 10,
    width: '64%',
    height: '90%',
  },
  bannerBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderWidth: 1,
  },
  bannerBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  bannerContent: {
    gap: 12,
    zIndex: 2,
  },
  bannerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 30,
  },
  bannerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bannerCtaBtn: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerCtaText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  bannerSubText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 11.5,
    fontWeight: '600',
  },
  bannerDotsWrap: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bannerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  bannerDotActive: {
    width: 22,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },

  /* ── 4. CATEGORIES (Image 1) ── */
  sectionWrap: {
    width: '100%',
  },
  sectionCategoryHeader: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  categoriesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  categoryPillCard: {
    flex: 1,
    height: 180,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    backgroundColor: '#F8FAFC',
  },
  categoryPillTop: {
    height: 62,
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  categoryPillTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#09090B',
  },
  categoryPillDiscount: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
    marginTop: 2,
    letterSpacing: 0.4,
  },
  categoryPillBottom: {
    flex: 1,
    overflow: 'hidden',
  },
  categorySingleImg: {
    width: '100%',
    height: '100%',
  },
  splitCategoryImages: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
  },
  splitImgLeft: {
    width: '50%',
    height: '100%',
  },
  splitImgRight: {
    width: '50%',
    height: '100%',
  },

  /* ── 5. PRODUCT GRIDS & CARDS (Exact User Attachment Match: #EDF3F9) ── */
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  viewAllBtn: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  gridContainer: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 14,
    marginBottom: 16,
  },
  cardContainer: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#EDF3F9',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardImageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: '#0F172A',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 25,
  },
  cardInfoWrap: {
    backgroundColor: '#EDF3F9',
    paddingHorizontal: 13,
    paddingTop: 11,
    paddingBottom: 14,
  },
  cardBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardBrandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  cardRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cardStar: {
    color: '#F59E0B',
    fontSize: 12,
  },
  cardRatingScore: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
    lineHeight: 19,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  cardPointsBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 10,
  },
  cardPointsBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#9333EA',
  },

  /* ── 6. SEARCH BY BRANDS CIRCULAR BADGES (Image 2) ── */
  brandSwipeHeader: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  brandsCircleScrollContent: {
    gap: 16,
    paddingVertical: 6,
  },
  brandCircleItem: {
    alignItems: 'center',
    width: 68,
  },
  brandCircleBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  brandCircleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  /* ── 7. TRENDY PICKS (Image 4) ── */
  trendyPicksScrollContent: {
    gap: 12,
    paddingVertical: 4,
  },
  trendyPickCard: {
    width: 156,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#EDF3F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  trendyPickImgWrap: {
    width: '100%',
    height: 140,
    backgroundColor: '#0F172A',
  },
  trendyPickImg: {
    width: '100%',
    height: '100%',
  },
  trendyPickInfo: {
    padding: 12,
    gap: 2,
  },
  trendyPickBrand: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  trendyPickTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  trendyPickPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },

  /* ── 8. DARK PARTNER SECTIONS ("Earn More on ...") ── */
  beautyPartnerSection: {
    backgroundColor: '#090D16',
    marginHorizontal: -16,
    paddingVertical: 20,
    marginVertical: 10,
  },
  beautyPartnerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  beautyPartnerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  beautyPartnerExploreBtn: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C084FC',
  },
  beautyPartnerScrollContent: {
    paddingHorizontal: 16,
    gap: 10,
    paddingBottom: 4,
  },
  beautyBrandCard: {
    width: 130,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#121826',
  },
  beautyBrandImageWrap: {
    width: '100%',
    height: 124,
    position: 'relative',
    overflow: 'hidden',
  },
  beautyBrandImg: {
    width: '100%',
    height: '100%',
  },
  beautyBrandOverlayBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    alignItems: 'center',
  },
  beautyBrandOverlayText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    textAlign: 'center',
  },
  beautyBrandInfo: {
    padding: 10,
    gap: 2,
  },
  beautyBrandName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  beautyBrandCategory: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
  },
  beautyBrandReward: {
    fontSize: 10,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.5,
    marginTop: 4,
  },

  /* ── 9. CURATED ESSENTIALS BADGES (Image 5) ── */
  beautyRewardBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    zIndex: 10,
  },
  beautyRewardBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  beautyBrandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  beautyCiText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9333EA',
  },

  /* ── 10. PREVIEW MODAL ── */
  previewModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  previewCardOuter: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  previewCardTouchable: {
    width: '100%',
    alignItems: 'center',
  },
  previewCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 18,
  },
  previewImageWrap: {
    width: '100%',
    height: 250,
    backgroundColor: '#F1F5F9',
    position: 'relative',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewHeartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 25,
  },
  previewBody: {
    padding: 18,
  },
  previewBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewBrandText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  previewRatingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewStar: {
    color: '#F59E0B',
    fontSize: 13,
  },
  previewRatingScore: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#09090B',
  },
  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090B',
    lineHeight: 22,
    marginBottom: 6,
  },
  previewSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 16,
  },
  previewPriceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  previewPriceLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  previewPriceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#09090B',
  },
  previewOfferPill: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  previewOfferPillText: {
    color: '#7E22CE',
    fontSize: 12,
    fontWeight: '800',
  },
  previewShareCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    width: '100%',
  },
  previewShareCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
});
