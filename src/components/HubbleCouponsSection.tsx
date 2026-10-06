import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  Image,
  ActivityIndicator,
  Modal,
  Animated,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { CikkaIcon } from './CikkaComponents';
import CikkaBlurBackdrop from './common/CikkaBlurBackdrop';
import { apiRequest } from '../api/client';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import { useNavVisibility } from '../context/NavVisibilityContext';

const MAX_GIFT_CARD_VALUE = 25000;
const MIN_GIFT_CARD_VALUE = 50;
const PRESET_AMOUNTS = [100, 250, 500, 1000, 2000, 5000, 10000, 25000];

const { height } = Dimensions.get('window');

export interface HubbleCouponsSectionProps {
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  searchQuery?: string;
  onOrderSuccess?: (orderData: any) => void;
  onNavigate?: (screen: string, data?: any) => void;
}

interface BrandItem {
  id: string;
  title: string;
  brandDescription?: string;
  category: string;
  subCategory?: string;
  categories?: string[];
  tags?: string[];
  cardType?: string;
  redemptionType?: string;
  voucherExpiryInMonths?: number;
  logoUrl?: string;
  iconImageUrl?: string;
  thumbnailUrl?: string;
  defaultDenomination?: number;
  discountPercentage?: number;
  termsAndConditions?: string[];
  howToUseInstructions?: any;
  usageInstructions?: any;
  tncDetailed?: any;
}

const CATEGORIES = [
  'New Brands',
  'Grocery',
  'One Stop',
  'Hot Deals',
  'Fashion',
  'Beverages',
  'Travel',
  'Gaming',
];

const ROTATING_PLACEHOLDERS = [
  'Redeem for Fashion...',
  'Redeem for Cosmetic...',
  'Redeem for Watches...',
  'Redeem for Gaming...',
  'Redeem for Beverages...',
  'Redeem for Flights...',
];

const RECENT_SEARCHES_STORAGE_KEY = '@cikka_recent_searches';

const DEFAULT_CATALOG_IDEAS = [
  { label: 'Dining & Food', query: 'Food' },
  { label: 'Groceries', query: 'Grocery' },
  { label: 'Fashion & Apparel', query: 'Fashion' },
  { label: 'Electronics', query: 'Electronics' },
  { label: 'Gold Jewellery', query: 'Jewellery' },
  { label: 'Movies & Cinema', query: 'Entertainment' },
  { label: 'Cafes & Coffee', query: 'Coffee' },
  { label: 'Travel & Stays', query: 'Travel' },
  { label: 'Home & Living', query: 'Furnishing' },
  { label: 'Gaming', query: 'Gaming' },
];

const DEFAULT_POPULAR_BRANDS = [
  { match: 'swiggy', title: 'Swiggy', query: 'Swiggy', saveText: 'SAVE 5%', bg: '#EA580C' },
  { match: 'zomato', title: 'Zomato', query: 'Zomato', saveText: 'SAVE 5%', bg: '#E11D48' },
  { match: 'zepto', title: 'Zepto', query: 'Zepto', saveText: 'SAVE 1%', bg: '#8B5CF6' },
  { match: 'myntra', title: 'Myntra', query: 'Myntra', saveText: 'SAVE 5%', bg: '#EC4899' },
  { match: 'ikea', title: 'IKEA', query: 'IKEA', saveText: 'SAVE 5%', bg: '#2563EB' },
  { match: 'reliance digital', title: 'Reliance Di...', query: 'Reliance Digital', saveText: 'SAVE 3%', bg: '#DC2626' },
  { match: 'starbucks', title: 'Starbucks', query: 'Starbucks', saveText: 'SAVE 5%', bg: '#059669' },
  { match: 'kalyan jewellers', title: 'Kalyan', query: 'Kalyan', saveText: 'SAVE 2%', bg: '#D97706' },
];

const TOP_BRAND_CONFIGS = [
  {
    match: 'ikea',
    title: 'IKEA',
    saveText: 'SAVE 5%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&q=80',
  },
  {
    match: 'reliance digital',
    title: 'Reliance Di...',
    saveText: 'SAVE 3%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&q=80',
  },
  {
    match: 'jio mart',
    title: 'Jio Mart',
    saveText: 'SAVE 2%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80',
  },
  {
    match: 'indriya',
    title: 'Indriya',
    saveText: 'SAVE 1%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400&q=80',
  },
  {
    match: 'zepto',
    title: 'Zepto',
    saveText: 'SAVE 1%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1579113800032-c38bd7635818?w=400&q=80',
  },
  {
    match: 'district pass',
    title: 'District P...',
    saveText: 'SAVE 7.5%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400&q=80',
  },
  {
    match: 'flipkart',
    title: 'Flipkart',
    saveText: 'SAVE 1%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=400&q=80',
  },
  {
    match: 'amazon',
    title: 'Amazon sh...',
    saveText: 'SAVE 5%',
    fallbackThumbnail: 'https://images.unsplash.com/photo-1523474255658-4061671e8a7a?w=400&q=80',
  },
];

const resolveApiImageUrl = (url?: string): string | null => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return `http://${window.location.hostname}:4000${url}`;
    }
    return `http://localhost:4000${url}`;
  }
  return url;
};

const getBrandRedeemInstructions = (brand: BrandItem | null): string[] => {
  if (!brand) return [];

  // 1. Try howToUseInstructions
  if (brand.howToUseInstructions) {
    if (Array.isArray(brand.howToUseInstructions)) {
      const instructions: string[] = [];
      for (const item of brand.howToUseInstructions) {
        if (typeof item === 'string' && item.trim()) {
          instructions.push(item.trim());
        } else if (item && typeof item === 'object' && Array.isArray(item.instructions)) {
          for (const sub of item.instructions) {
            if (typeof sub === 'string' && sub.trim()) {
              instructions.push(sub.trim());
            }
          }
        }
      }
      if (instructions.length > 0) return instructions;
    }
  }

  // 2. Try usageInstructions
  if (brand.usageInstructions && typeof brand.usageInstructions === 'object') {
    const combined: string[] = [];
    if (Array.isArray(brand.usageInstructions.ONLINE)) {
      combined.push(...brand.usageInstructions.ONLINE);
    }
    if (Array.isArray(brand.usageInstructions.OFFLINE)) {
      combined.push(...brand.usageInstructions.OFFLINE);
    }
    if (combined.length > 0) {
      return combined.filter((s) => typeof s === 'string' && s.trim());
    }
  }

  // 3. Dynamic fallback based on brand title
  const brandName = brand.title || 'the brand';
  return [
    `Open the ${brandName} app and click on "Profile"`,
    `In the money or wallet section, click on "Claim gift card" or "Add Gift Card"`,
    `Enter the 16 digit card number and 6 digit pin and tap on claim`,
    `The amount of the gift card can now be used at checkout`,
  ];
};

const getBrandTerms = (brand: BrandItem | null): string[] => {
  if (!brand) return [];

  // 1. Try termsAndConditions string array
  if (Array.isArray(brand.termsAndConditions) && brand.termsAndConditions.length > 0) {
    const list = brand.termsAndConditions
      .map((t) => (typeof t === 'string' ? t.replace(/^[\s•*-]+/, '').trim() : ''))
      .filter(Boolean);
    if (list.length > 0) return list;
  }

  // 2. Try tncDetailed
  if (brand.tncDetailed?.sections && Array.isArray(brand.tncDetailed.sections)) {
    const list: string[] = [];
    for (const section of brand.tncDetailed.sections) {
      if (Array.isArray(section.items)) {
        for (const item of section.items) {
          if (item?.text && typeof item.text === 'string') {
            list.push(item.text.replace(/^[\s•*-]+/, '').trim());
          }
        }
      }
    }
    if (list.length > 0) return list;
  }

  // 3. Fallback terms based on brand details
  const months = brand.voucherExpiryInMonths || 12;
  return [
    `Comes with ${months} months validity from the date of issue.`,
    `Can be redeemed multiple times until the balance is exhausted.`,
    `Non-refundable and cannot be exchanged for cash.`,
    `In case order amount exceeds voucher balance, the remaining amount can be paid via UPI, Net Banking or Card.`,
  ];
};

const INITIAL_FEATURED_BRANDS: BrandItem[] = [
  {
    id: '01GTXQKWM3ZQNFH0TGXK8GKNHQ',
    title: 'MakeMyTrip',
    category: 'TRAVEL',
    subCategory: 'TRAVEL',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/makemytrip.svg',
    howToUseInstructions: [
      'Open the MakeMyTrip app or website and select your flights or hotels.',
      'Proceed to the payments page and select "Gift Cards & E-Vouchers".',
      'Enter your 16-digit voucher number and 6-digit PIN to pay.',
      'The voucher amount will be applied towards your total booking.',
    ],
    termsAndConditions: [
      'Valid for domestic and international flight, hotel, and holiday bookings.',
      'Up to 3 gift cards can be clubbed in a single transaction on MakeMyTrip.',
      'Valid for 12 months from the date of issuance.',
      'Gift cards cannot be refunded or exchanged for cash.',
    ],
  },
  {
    id: '01HFBM1T0MZ8C3M7PDRWRA8TKE',
    title: 'PlayStation',
    category: 'GAMING',
    subCategory: 'GAMING',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/playstation.svg',
    howToUseInstructions: [
      'Log in to your PlayStation Network account on your console or browser.',
      'Navigate to PlayStation Store and select "Redeem Code".',
      'Enter the 12-digit voucher code provided and confirm.',
      'The funds are instantly added to your wallet for games and subscriptions.',
    ],
    termsAndConditions: [
      'Redeemable only on Indian PlayStation Network accounts.',
      'Funds do not expire once added to your PlayStation wallet.',
      'Applicable for PlayStation Plus, games, add-ons, and downloadable content.',
      'Cannot be returned, refunded, or redeemed for cash.',
    ],
  },
  {
    id: '01HGATG9DMWSZJXHHPCTVHY4YZ',
    title: 'Apple Gift',
    category: 'GIFT CARD',
    subCategory: 'GIFT CARD',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/apple.svg',
    howToUseInstructions: [
      'Open the App Store app on your iPhone, iPad, or Mac.',
      'Tap your profile icon at the top and select "Redeem Gift Card or Code".',
      'Enter the 16-character code manually and confirm.',
      'Your Apple Account balance updates immediately for apps, games, iCloud, and music.',
    ],
    termsAndConditions: [
      'Valid for purchases at apple.com and the App Store in India.',
      'Redeemable into your Apple Account balance.',
      'Validity is 12 months from issuance.',
      'Cannot be redeemed for cash or refunded.',
    ],
  },
  {
    id: '01GMB2SS3ZBQXW2X3K1KW9B9XR',
    title: 'Swiggy',
    category: 'FOOD & DINING',
    subCategory: 'FOOD & DINING',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/swiggy.svg',
    howToUseInstructions: [
      'Open the Swiggy app and click on "Profile"',
      'Click on "Swiggy Money" and select "Add Gift Card"',
      'Enter your 16 digit code and 6 digit PIN, then tap "Add Gift Card"',
      'The amount of the gift card can now be used at checkout',
    ],
    termsAndConditions: [
      'Valid for 12 months from the date of issuance.',
      'Applicable across Food Delivery, Instamart, and Dineout.',
      'Multiple gift cards can be added to your Swiggy Money wallet.',
      'Non-refundable and non-transferable.',
    ],
  },
  {
    id: '01GMAW9HTBB70C8WQQTHW6R8SR',
    title: 'Myntra',
    category: 'FASHION',
    subCategory: 'FASHION',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/myntra.svg',
    howToUseInstructions: [
      'Open the Myntra app and go to Profile > Payments & Currencies.',
      'Tap on "Gift Cards" and select "Add Gift Card".',
      'Enter your 16-digit card number and PIN to add to your balance.',
      'Select Myntra Credit at checkout to pay with your voucher balance.',
    ],
    termsAndConditions: [
      'Valid for 12 months from the date of issuance.',
      'Up to 15 gift cards can be clubbed in a single order.',
      'Can be used multiple times as long as there is an available balance.',
      'Gift cards cannot be cancelled or refunded.',
    ],
  },
  {
    id: '01GN6QQJFZ244GN6XWE3TY82EC',
    title: 'Starbucks',
    category: 'BEVERAGES',
    subCategory: 'BEVERAGES',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/starbucks.svg',
    howToUseInstructions: [
      'In-Store: Present the 16-digit card number and PIN to the barista at billing.',
      'App: Open Starbucks India app, go to Cards > Add Card, and enter details.',
      'Your Starbucks card balance is ready to pay for handcrafted beverages and food.',
    ],
    termsAndConditions: [
      'Valid at all participating Starbucks outlets across India and Starbucks India app.',
      'Can be added to your Starbucks Rewards card balance.',
      'Valid for 12 months from issuance.',
      'Cannot be exchanged for cash.',
    ],
  },
  {
    id: '01HDRPKWFE2SMVM54TWD8S1927',
    title: 'Amazon',
    category: 'GIFT CARD',
    subCategory: 'GIFT CARD',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/amazon.svg',
    howToUseInstructions: [
      'Open the Amazon app and click on "Profile"',
      'In the money section, click on "Claim gift card"',
      'Enter the 16 digit card number and 6 digit pin and tap on claim',
      'The amount of the gift card can now be used at checkout',
    ],
    termsAndConditions: [
      'Comes with 1 year validity from activation date.',
      'Eligible for physical products across Amazon.in.',
      'Can be combined with credit/debit card or UPI for remaining balance.',
      'Cannot be transferred or exchanged for cash.',
    ],
  },
  {
    id: '01GMAW822RPDJ5C50XK24QC2C4',
    title: 'Zomato',
    category: 'FOOD & DINING',
    subCategory: 'FOOD & DINING',
    cardType: 'CARD_AND_PIN_NO_SECURED',
    redemptionType: 'Online',
    voucherExpiryInMonths: 12,
    defaultDenomination: 250,
    thumbnailUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80',
    logoUrl: '/api/hubble/logos/zomato.svg',
    howToUseInstructions: [
      'Open the Zomato app and click on "Profile"',
      'In the money section, click on "Claim gift card"',
      'Enter the 16 digit card number and 6 digit pin and tap on claim',
      'The amount of the gift card can now be used at checkout',
    ],
    termsAndConditions: [
      'Comes with 1 year validity from date of purchase.',
      'Multiple gift cards can be loaded into Zomato Money at once.',
      'The gift card can be used multiple times until balance is exhausted.',
      'Cannot be refunded or exchanged for cash.',
    ],
  },
];

export const HubbleCouponsSection: React.FC<HubbleCouponsSectionProps> = ({
  userPhone = '9876543210',
  userName = 'Cikka Member',
  userEmail = 'member@cikka.app',
  searchQuery: externalSearch = '',
  onOrderSuccess,
  onNavigate,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('New Brands');
  const [searchTerm, setSearchTerm] = useState<string>(externalSearch || '');
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchInputRef = useRef<TextInput | null>(null);

  // Load persistent recent searches on mount
  useEffect(() => {
    const loadRecentSearches = async () => {
      try {
        const stored = await AsyncStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setRecentSearches(parsed.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 8));
          }
        }
      } catch (e) {
        console.warn('Failed to load recent searches', e);
      }
    };
    loadRecentSearches();
  }, []);

  const saveRecentSearch = useCallback(async (query: string) => {
    const clean = query.trim();
    if (!clean || clean.length < 2) return;
    try {
      setRecentSearches((prev) => {
        const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
        const updated = [clean, ...filtered].slice(0, 8);
        AsyncStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
        return updated;
      });
    } catch (e) {
      console.warn('Failed to save recent search', e);
    }
  }, []);

  const removeRecentSearch = useCallback(async (query: string) => {
    try {
      setRecentSearches((prev) => {
        const updated = prev.filter((item) => item.toLowerCase() !== query.toLowerCase());
        AsyncStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
        return updated;
      });
    } catch (e) {
      console.warn('Failed to remove recent search', e);
    }
  }, []);

  const clearAllRecentSearches = useCallback(async () => {
    try {
      setRecentSearches([]);
      await AsyncStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to clear recent searches', e);
    }
  }, []);

  // Compute recommendations dynamically from recent searches or catalog-grounded ideas
  const computedRecommendations = useMemo(() => {
    if (recentSearches.length > 0) {
      const contextualIdeas: { label: string; query: string }[] = [];
      const historyStr = recentSearches.join(' ').toLowerCase();

      if (
        historyStr.includes('food') ||
        historyStr.includes('swiggy') ||
        historyStr.includes('zomato') ||
        historyStr.includes('dining')
      ) {
        contextualIdeas.push({ label: 'Food Delivery', query: 'Food' });
        contextualIdeas.push({ label: 'Zomato Dining', query: 'Zomato' });
        contextualIdeas.push({ label: 'Swiggy Instamart', query: 'Swiggy' });
      }
      if (
        historyStr.includes('fashion') ||
        historyStr.includes('myntra') ||
        historyStr.includes('ajio')
      ) {
        contextualIdeas.push({ label: 'Top Fashion Deals', query: 'Fashion' });
        contextualIdeas.push({ label: 'Myntra Trends', query: 'Myntra' });
      }
      if (
        historyStr.includes('grocery') ||
        historyStr.includes('zepto') ||
        historyStr.includes('mart')
      ) {
        contextualIdeas.push({ label: 'Quick Groceries', query: 'Zepto' });
        contextualIdeas.push({ label: 'Supermarket Savings', query: 'Grocery' });
      }
      if (historyStr.includes('jewel') || historyStr.includes('gold')) {
        contextualIdeas.push({ label: 'Gold Jewellery', query: 'Jewellery' });
        contextualIdeas.push({ label: 'Kalyan Jewellers', query: 'Kalyan' });
      }
      if (
        historyStr.includes('travel') ||
        historyStr.includes('flight') ||
        historyStr.includes('hotel')
      ) {
        contextualIdeas.push({ label: 'Flight & Hotels', query: 'Travel' });
        contextualIdeas.push({ label: 'MakeMyTrip Deals', query: 'MakeMyTrip' });
      }

      const combined = [...contextualIdeas];
      const existingLabels = new Set(combined.map((c) => c.label.toLowerCase()));
      for (const idea of DEFAULT_CATALOG_IDEAS) {
        if (!existingLabels.has(idea.label.toLowerCase())) {
          combined.push(idea);
        }
      }
      return combined.slice(0, 8);
    }

    return DEFAULT_CATALOG_IDEAS.slice(0, 8);
  }, [recentSearches]);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [allCatalogBrands, setAllCatalogBrands] = useState<BrandItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const searchDebounceRef = useRef<any>(null);

  // Helper: Map raw Hubble API item into BrandItem format
  const mapApiBrandToItem = useCallback((b: any): BrandItem => ({
    id: b.id,
    title: b.title || 'Brand Voucher',
    brandDescription: b.brandDescription || '',
    category: (Array.isArray(b.category) && b.category[0]) || 'GIFT CARD',
    categories: Array.isArray(b.category) ? b.category : [b.category || 'GIFT CARD'],
    subCategory: b.subCategory || 'GIFT CARD',
    tags: Array.isArray(b.tags) ? b.tags : [],
    cardType: b.cardType || 'CARD_AND_PIN_NO_SECURED',
    redemptionType: b.redemptionType === 'OFFLINE' ? 'Offline' : 'Online',
    voucherExpiryInMonths: b.voucherExpiryInMonths || 12,
    logoUrl: b.logoUrl || b.thumbnailUrl || b.iconImageUrl,
    iconImageUrl: b.iconImageUrl,
    thumbnailUrl: b.thumbnailUrl,
    defaultDenomination: b.amountRestrictions?.minOrderAmount || 250,
    discountPercentage: b.discountPercentage || 0,
    termsAndConditions: b.termsAndConditions || [],
    howToUseInstructions: b.howToUseInstructions || [],
    usageInstructions: b.usageInstructions,
    tncDetailed: b.tncDetailed,
  }), []);

  // Helper: Query parameter for category tab
  const getCategoryParam = (cat: string): string => {
    if (cat === 'New Brands') return '&category=NEW_BRANDS';
    if (cat === 'Hot Deals') return '&category=HOT_DEALS';
    if (cat === 'Grocery') return '&category=GROCERY';
    if (cat === 'One Stop') return '&category=ONE_STOP_SHOPS';
    if (cat === 'Fashion') return '&category=FASHION';
    if (cat === 'Beverages' || cat === 'Food') return '&category=FOOD';
    if (cat === 'Travel') return '&category=TRAVEL_AND_TRANSPORT';
    if (cat === 'Gaming') return '&category=GAMING';
    if (cat && cat !== 'All') {
      return `&category=${encodeURIComponent(cat.toUpperCase().replace(/\s+/g, '_'))}`;
    }
    return '';
  };

  // Rotating search placeholder matching screenshot
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  // Detail & Redemption Flow State
  const [selectedBrand, setSelectedBrand] = useState<BrandItem | null>(null);
  const [denomination, setDenomination] = useState<number>(250);
  const [showDenomPicker, setShowDenomPicker] = useState<boolean>(false);

  // Custom Amount Editing State (Capped at max ₹25,000)
  const [showEditAmountModal, setShowEditAmountModal] = useState<boolean>(false);
  const [customAmountInput, setCustomAmountInput] = useState<string>('250');
  const [customAmountError, setCustomAmountError] = useState<string | null>(null);

  // Scroll Nav Visibility Hook
  const { onScrollHandler, onScrollEndHandler } = useNavVisibility();

  const handleCustomAmountChange = (text: string) => {
    const cleanNum = text.replace(/[^0-9]/g, '');
    if (!cleanNum) {
      setCustomAmountInput('');
      setCustomAmountError('Please enter an amount between ₹50 and ₹25,000');
      return;
    }
    const val = parseInt(cleanNum, 10);
    if (val > MAX_GIFT_CARD_VALUE) {
      setCustomAmountInput(String(MAX_GIFT_CARD_VALUE));
      setCustomAmountError(`Maximum allowed value is ₹${MAX_GIFT_CARD_VALUE.toLocaleString()}`);
    } else {
      setCustomAmountInput(String(val));
      if (val < MIN_GIFT_CARD_VALUE) {
        setCustomAmountError(`Minimum allowed value is ₹${MIN_GIFT_CARD_VALUE}`);
      } else {
        setCustomAmountError(null);
      }
    }
  };

  const handleApplyCustomAmount = (valueToApply?: number) => {
    const val = valueToApply !== undefined ? valueToApply : parseInt(customAmountInput, 10);
    if (isNaN(val) || val < MIN_GIFT_CARD_VALUE) {
      setCustomAmountError(`Minimum value is ₹${MIN_GIFT_CARD_VALUE}`);
      return;
    }
    const clampedVal = Math.min(MAX_GIFT_CARD_VALUE, Math.max(MIN_GIFT_CARD_VALUE, val));
    setDenomination(clampedVal);
    closeEditAmountModal();
    setShowDenomPicker(false);
    setCustomAmountError(null);
  };

  const adjustCustomAmount = (delta: number) => {
    const current = parseInt(customAmountInput, 10) || denomination || 250;
    const nextVal = Math.min(MAX_GIFT_CARD_VALUE, Math.max(MIN_GIFT_CARD_VALUE, current + delta));
    setCustomAmountInput(String(nextVal));
    setCustomAmountError(null);
  };

  // Modals state
  const [confirmModalVisible, setConfirmModalVisible] = useState<boolean>(false);
  const [isRedeeming, setIsRedeeming] = useState<boolean>(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  // Success voucher state
  const [generatedVoucher, setGeneratedVoucher] = useState<{
    cardNumber: string;
    cardPin?: string;
    validTill?: string;
    amount: number;
    timestamp: string;
    brand: BrandItem;
  } | null>(null);

  // Info sheet states (How to redeem, terms)
  const [infoModalType, setInfoModalType] = useState<'none' | 'redeem' | 'terms'>('none');
  const [showHelpSupport, setShowHelpSupport] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<'card' | 'pin' | null>(null);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(height)).current;
  const infoFadeAnim = useRef(new Animated.Value(0)).current;
  const infoSlideAnim = useRef(new Animated.Value(height)).current;
  const editAmountFadeAnim = useRef(new Animated.Value(0)).current;
  const editAmountSlideAnim = useRef(new Animated.Value(height)).current;

  // Closing animation state for progressive blur fade-out
  const [isClosingConfirm, setIsClosingConfirm] = useState(false);
  const [isClosingInfo, setIsClosingInfo] = useState(false);
  const [isClosingEditAmount, setIsClosingEditAmount] = useState(false);

  // Sync external search only when non-empty string provided from outside
  useEffect(() => {
    if (externalSearch && externalSearch.trim() !== '' && externalSearch !== searchTerm) {
      setSearchTerm(externalSearch);
    }
  }, [externalSearch]);

  // Fetch category brands
  const fetchCategoryBrands = async (categoryName: string) => {
    try {
      setLoading(true);
      setFailedLogos({});
      const catParam = getCategoryParam(categoryName);
      const res = await apiRequest(`/hubble/brands?limit=100${catParam}`);
      if (res && res.data && Array.isArray(res.data)) {
        const mapped = res.data.map(mapApiBrandToItem);
        setBrands(mapped);
      }
    } catch (err: any) {
      console.warn('[HubbleCoupons] Failed to fetch category brands:', err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch full catalog in background on mount for instant zero-latency search
  const fetchFullCatalog = async () => {
    try {
      const res = await apiRequest('/hubble/brands?limit=400');
      if (res && res.data && Array.isArray(res.data)) {
        const mapped = res.data.map(mapApiBrandToItem);
        setAllCatalogBrands(mapped);
      }
    } catch (err: any) {
      console.warn('[HubbleCoupons] Failed to fetch full catalog:', err.message);
    }
  };

  // Initial load
  useEffect(() => {
    fetchCategoryBrands(activeCategory);
    fetchFullCatalog();
  }, []);

  // When active category changes, fetch brands for that category
  useEffect(() => {
    fetchCategoryBrands(activeCategory);
  }, [activeCategory]);

  // Debounced server search for searchTerm
  useEffect(() => {
    if (!searchTerm.trim()) return;

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = setTimeout(async () => {
      try {
        const q = searchTerm.trim();
        const res = await apiRequest(`/hubble/brands?limit=80&q=${encodeURIComponent(q)}`);
        if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map(mapApiBrandToItem);
          setAllCatalogBrands((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const newItems = mapped.filter((m: BrandItem) => !existingIds.has(m.id));
            return newItems.length > 0 ? [...prev, ...newItems] : prev;
          });
        }
      } catch (err: any) {
        console.warn('[HubbleCoupons] Debounced search error:', err.message);
      }
    }, 200);

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchTerm]);

  const handleSelectBrand = (brand: BrandItem) => {
    setSelectedBrand(brand);
    setDenomination(250);
    setRedeemError(null);
  };

  const closeDetailModal = () => {
    setSelectedBrand(null);
    setShowDenomPicker(false);
  };

  const openConfirmModal = () => {
    setIsClosingConfirm(false);
    setConfirmModalVisible(true);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 70, friction: 10, useNativeDriver: true }),
    ]).start();
  };

  const closeConfirmModal = () => {
    setIsClosingConfirm(true);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: height, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setConfirmModalVisible(false);
      setIsClosingConfirm(false);
    });
  };

  const openInfoModal = (type: 'redeem' | 'terms') => {
    setIsClosingInfo(false);
    setInfoModalType(type);
    Animated.parallel([
      Animated.timing(infoFadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(infoSlideAnim, { toValue: 0, tension: 70, friction: 10, useNativeDriver: true }),
    ]).start();
  };

  const closeInfoModal = () => {
    setIsClosingInfo(true);
    Animated.parallel([
      Animated.timing(infoFadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(infoSlideAnim, { toValue: height, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setInfoModalType('none');
      setIsClosingInfo(false);
    });
  };

  const openEditAmountModal = () => {
    setIsClosingEditAmount(false);
    setShowEditAmountModal(true);
    Animated.parallel([
      Animated.timing(editAmountFadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(editAmountSlideAnim, { toValue: 0, tension: 70, friction: 10, useNativeDriver: true }),
    ]).start();
  };

  const closeEditAmountModal = () => {
    setIsClosingEditAmount(true);
    Animated.parallel([
      Animated.timing(editAmountFadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(editAmountSlideAnim, { toValue: height, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setShowEditAmountModal(false);
      setIsClosingEditAmount(false);
    });
  };

  // Perform server-to-server redemption via Hubble REST API
  const handleExecuteRedeem = async () => {
    if (!selectedBrand || isRedeeming) return;

    try {
      setIsRedeeming(true);
      setRedeemError(null);

      const orderPayload = {
        productId: selectedBrand.id,
        denomination: denomination,
        amount: denomination,
        quantity: 1,
        customerDetails: {
          name: userName,
          phoneNumber: userPhone,
          email: userEmail,
        },
      };

      const result = await apiRequest('/hubble/orders', {
        method: 'POST',
        body: JSON.stringify(orderPayload),
      });

      if (result && result.data && Array.isArray(result.data.vouchers) && result.data.vouchers.length > 0) {
        const v = result.data.vouchers[0];
        const now = new Date();
        const formattedDate =
          now.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }) +
          ' at ' +
          now
            .toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
            .toLowerCase();

        const successData = {
          cardNumber: v.cardNumber || '9000006850804459',
          cardPin: v.cardPin || (v.pin ? String(v.pin) : '441594'),
          validTill: v.validTill || '1 year',
          amount: denomination,
          timestamp: formattedDate,
          brand: selectedBrand,
        };

        setGeneratedVoucher(successData);
        closeConfirmModal();
        closeDetailModal();
        onOrderSuccess?.(result.data);
      } else {
        throw new Error(result.error || 'Failed to generate voucher. Please try again.');
      }
    } catch (err: any) {
      console.error('[HubbleCoupons] Order redemption failed:', err);
      setRedeemError(err.message || 'Redemption request failed.');
    } finally {
      setIsRedeeming(false);
    }
  };

  // Copy to clipboard helper
  const handleCopy = async (text: string, field: 'card' | 'pin') => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (e) {
      console.warn('Copy failed:', e);
    }
  };

  // Share helper
  const handleShare = async () => {
    if (!generatedVoucher) return;
    const shareText = `Here is your ${generatedVoucher.brand.title} Gift Card worth ₹${generatedVoucher.amount}!\nCard No: ${generatedVoucher.cardNumber}\nPIN: ${generatedVoucher.cardPin || 'N/A'}`;
    try {
      if (typeof navigator !== 'undefined' && (navigator as any).share) {
        await (navigator as any).share({
          title: `${generatedVoucher.brand.title} Voucher`,
          text: shareText,
        });
      } else {
        await handleCopy(shareText, 'card');
      }
    } catch (e) {
      // User cancelled
    }
  };

  // Brand Logo & Photo Renderer: Photo covers the whole frame
  const renderBrandLogo = (brand: BrandItem, isHero: boolean = false) => {
    const rawPhotoUrl = brand.thumbnailUrl || brand.iconImageUrl || brand.logoUrl;
    const resolvedPhotoUrl = resolveApiImageUrl(rawPhotoUrl);
    const resolvedLogoUrl = resolveApiImageUrl(brand.logoUrl);
    const hasPhotoFailed = brand.id ? !!failedLogos[`photo_${brand.id}`] : false;

    // In tile card: The company photo completely fills the rounded square tile
    if (!isHero) {
      const photoToDisplay = (!hasPhotoFailed && resolvedPhotoUrl)
        ? resolvedPhotoUrl
        : resolveApiImageUrl(brand.iconImageUrl || brand.logoUrl);

      if (photoToDisplay) {
        return (
          <Image
            source={{ uri: photoToDisplay }}
            style={styles.tileImage}
            resizeMode="cover"
            onError={() => {
              if (brand.id && !failedLogos[`photo_${brand.id}`]) {
                setFailedLogos((prev) => ({ ...prev, [`photo_${brand.id}`]: true }));
              }
            }}
          />
        );
      }

      // Fallback background if photo is not available or failed to load
      return (
        <LinearGradient
          colors={['#2D1B69', '#14121F']}
          style={StyleSheet.absoluteFill}
        />
      );
    }

    // In detail hero: crisp logo on gradient card
    const resolvedHeroUrl = resolvedLogoUrl || resolvedPhotoUrl;
    if (isHero && resolvedHeroUrl) {
      return (
        <View style={styles.heroLogoImageContainer}>
          <Image
            source={{ uri: resolvedHeroUrl }}
            style={styles.heroLogoImage}
            resizeMode="contain"
            onError={() => {
              if (brand.id) {
                setFailedLogos((prev) => ({ ...prev, [brand.id]: true }));
              }
            }}
          />
        </View>
      );
    }

    const titleLower = brand.title.toLowerCase();

    // 1. MakeMyTrip (make in white, my in red, trip in white with FLIGHTS & HOTELS below)
    if (titleLower.includes('makemytrip') || titleLower.includes('mmt')) {
      return (
        <View style={styles.mmtLogoWrap}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.mmtMakeText}>make</Text>
            <Text style={styles.mmtMyText}>my</Text>
            <Text style={styles.mmtTripText}>trip</Text>
          </View>
          <Text style={styles.mmtSubText}>FLIGHTS & HOTELS</Text>
        </View>
      );
    }

    // 2. PlayStation (PlayStation icon with PLAYSTATION text below)
    if (titleLower.includes('playstation')) {
      return (
        <View style={styles.playstationLogoWrap}>
          <CikkaIcon name="Gamepad2" size={36} color="#818CF8" />
          <Text style={styles.playstationLabelText}>PLAYSTATION</Text>
        </View>
      );
    }

    // 3. Apple Gift (White Apple icon with APPLE GIFT text below)
    if (titleLower.includes('apple')) {
      return (
        <View style={styles.appleLogoWrap}>
          <CikkaIcon name="Apple" size={36} color="#FFFFFF" />
          <Text style={styles.appleLabelText}>APPLE GIFT</Text>
        </View>
      );
    }

    // 4. Swiggy (Signature Orange SWIGGY text)
    if (titleLower.includes('swiggy')) {
      return (
        <View style={styles.swiggyLogoWrap}>
          <Text style={styles.swiggyLogoText}>SWIGGY</Text>
        </View>
      );
    }

    // 5. Myntra (Stylized Pink M with MYNTRA text below)
    if (titleLower.includes('myntra')) {
      return (
        <View style={styles.myntraLogoWrap}>
          <Text style={styles.myntraMLogo}>M</Text>
          <Text style={styles.myntraLabelText}>MYNTRA</Text>
        </View>
      );
    }

    // 6. Starbucks (Green Coffee Mug with Steam and STARBUCKS text below)
    if (titleLower.includes('starbucks')) {
      return (
        <View style={styles.starbucksLogoWrap}>
          <CikkaIcon name="Coffee" size={40} color="#10B981" />
          <Text style={styles.starbucksLabelText}>STARBUCKS</Text>
        </View>
      );
    }

    // 7. Amazon (Yellow circle + a + AMAZON)
    if (titleLower.includes('amazon')) {
      return (
        <View style={styles.amazonLogoWrap}>
          <View style={styles.amazonSmileCircle}>
            <Text style={styles.amazonSmileText}>a</Text>
          </View>
          <Text style={styles.amazonLabelText}>AMAZON</Text>
        </View>
      );
    }

    // 8. Zomato (Signature red script)
    if (titleLower.includes('zomato')) {
      return <Text style={styles.zomatoLogoText}>zomato</Text>;
    }

    return (
      <View style={styles.genericLogoWrap}>
        <CikkaIcon name="Gift" size={32} color="#A78BFA" />
        <Text style={styles.genericLogoText}>{brand.title.slice(0, 10)}</Text>
      </View>
    );
  };

  // Category Label helper matching exact photo labels (e.g. "New Brands", "Electronics", "One Stop Shops")
  const getCategoryLabel = (brand: BrandItem) => {
    const rawCat = brand.subCategory || brand.category || '';
    if (!rawCat) return '';
    return rawCat
      .toLowerCase()
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Calculate points (₹250 = 1,625 CI Pts, strikethrough 1,875 CI Pts)
  const calculatedPts = Math.round(denomination * 6.5);
  const originalPts = Math.round(denomination * 7.5);

  // Memoized search and category display with smart keyword matching & synonyms
  const displayedBrands = useMemo(() => {
    const rawQ = searchTerm.trim().toLowerCase();
    if (!rawQ) {
      return brands;
    }

    // When searching, match across allCatalogBrands if available, else current brands
    const sourcePool = allCatalogBrands.length > 0 ? allCatalogBrands : brands;

    // Tokenize query into keywords
    const stopWords = new Set(['and', '&', 'or', 'the', 'in', 'on', 'at', 'to', 'for', 'a', 'an', 'of']);
    const tokens = rawQ
      .split(/[\s,&/]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 1 && !stopWords.has(t));

    const SYNONYMS: Record<string, string[]> = {
      dining: ['food', 'zomato', 'restaurant', 'cafe', 'swiggy'],
      food: ['dining', 'zomato', 'swiggy', 'dominos', 'eatsure'],
      grocery: ['zepto', 'mart', 'smart', 'supermarket', 'blinkit', 'groceries'],
      groceries: ['grocery', 'zepto', 'mart', 'smart'],
      fashion: ['apparel', 'clothes', 'clothing', 'myntra', 'ajio'],
      clothes: ['fashion', 'apparel', 'clothing', 'myntra'],
      jewellery: ['jewelry', 'gold', 'diamond', 'kalyan', 'joyalukkas'],
      jewelry: ['jewellery', 'gold', 'diamond', 'kalyan', 'joyalukkas'],
      gold: ['jewellery', 'jewelry', 'kalyan', 'joyalukkas', 'indriya'],
      movies: ['cinema', 'pvr', 'entertainment', 'theatre', 'movie'],
      movie: ['cinema', 'pvr', 'entertainment', 'theatre', 'movies'],
      cinema: ['movies', 'pvr', 'entertainment'],
      travel: ['flights', 'flight', 'hotel', 'makemytrip', 'uber', 'stays'],
      flight: ['travel', 'makemytrip', 'flights'],
      flights: ['travel', 'makemytrip', 'flight'],
      hotel: ['hotels', 'taj', 'travel', 'stays'],
      hotels: ['hotel', 'taj', 'travel', 'stays'],
      stays: ['hotels', 'hotel', 'travel'],
      tech: ['electronics', 'reliance digital', 'gadgets'],
      electronics: ['tech', 'reliance digital', 'croma', 'gadgets'],
      coffee: ['starbucks', 'cafe', 'cafes', 'beverages'],
      cafe: ['coffee', 'starbucks', 'beverages'],
      gaming: ['playstation', 'steam', 'games'],
      home: ['ikea', 'furnishing', 'decor', 'chumbak'],
      decor: ['home', 'ikea', 'furnishing', 'chumbak'],
      beauty: ['spa', 'wellness', 'tattva', 'healthifyme'],
      spa: ['beauty', 'wellness', 'tattva'],
    };

    const expandedTokens = new Set<string>(tokens);
    for (const t of tokens) {
      if (SYNONYMS[t]) {
        for (const s of SYNONYMS[t]) {
          expandedTokens.add(s);
        }
      }
    }

    const matched = sourcePool.filter((b) => {
      const title = (b.title || '').toLowerCase();
      const desc = (b.brandDescription || '').toLowerCase();
      const cat = (b.category || '').toLowerCase().replace(/_/g, ' ');
      const subCat = (b.subCategory || '').toLowerCase().replace(/_/g, ' ');
      const cats = Array.isArray(b.categories) ? b.categories.join(' ').toLowerCase().replace(/_/g, ' ') : '';
      const tags = Array.isArray(b.tags) ? b.tags.join(' ').toLowerCase() : '';
      const fullText = `${title} ${desc} ${cat} ${subCat} ${cats} ${tags}`;

      // 1. Direct substring match
      if (fullText.includes(rawQ)) return true;

      // 2. Token / synonym match
      for (const token of expandedTokens) {
        if (
          title.includes(token) ||
          cat.includes(token) ||
          subCat.includes(token) ||
          cats.includes(token) ||
          tags.includes(token) ||
          desc.includes(token)
        ) {
          return true;
        }
      }
      return false;
    });

    return matched.sort((a, b) => {
      const aTitle = (a.title || '').toLowerCase();
      const bTitle = (b.title || '').toLowerCase();

      // 1. Exact title match
      const aExact = aTitle === rawQ;
      const bExact = bTitle === rawQ;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      // 2. Starts with query
      const aStarts = aTitle.startsWith(rawQ);
      const bStarts = bTitle.startsWith(rawQ);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      // 3. Word inside title starts with query (e.g., "Jio Mart" -> "Mart")
      const aWords = aTitle.split(/\s+/);
      const bWords = bTitle.split(/\s+/);
      const aWordMatch = aWords.some((w) => w.startsWith(rawQ));
      const bWordMatch = bWords.some((w) => w.startsWith(rawQ));
      if (aWordMatch && !bWordMatch) return -1;
      if (!aWordMatch && bWordMatch) return 1;

      return aTitle.localeCompare(bTitle);
    });
  }, [brands, allCatalogBrands, searchTerm]);

  // Top Brands list matching Photo 2
  const topBrandsList = useMemo(() => {
    return TOP_BRAND_CONFIGS.map((cfg) => {
      const found =
        allCatalogBrands.find((b) =>
          b.title.toLowerCase().includes(cfg.match.toLowerCase())
        ) ||
        brands.find((b) =>
          b.title.toLowerCase().includes(cfg.match.toLowerCase())
        );

      if (found) {
        return {
          id: found.id,
          title: cfg.title,
          saveText: cfg.saveText,
          brand: found,
        };
      }

      const fallbackItem: BrandItem = {
        id: `top_${cfg.match.replace(/\s+/g, '_')}`,
        title: cfg.title,
        category: 'GIFT CARD',
        subCategory: 'GIFT CARD',
        cardType: 'CARD_AND_PIN_NO_SECURED',
        redemptionType: 'Online',
        voucherExpiryInMonths: 12,
        defaultDenomination: 250,
        discountPercentage: parseFloat(cfg.saveText.replace(/[^0-9.]/g, '')) || 5,
        thumbnailUrl: cfg.fallbackThumbnail,
      };

      return {
        id: fallbackItem.id,
        title: cfg.title,
        saveText: cfg.saveText,
        brand: fallbackItem,
      };
    });
  }, [allCatalogBrands, brands]);

  const chunkedTopBrands: any[][] = useMemo(() => {
    const res: any[][] = [];
    for (let i = 0; i < topBrandsList.length; i += 4) {
      res.push(topBrandsList.slice(i, i + 4));
    }
    return res;
  }, [topBrandsList]);

  const chunkedSearchResults: BrandItem[][] = useMemo(() => {
    const res: BrandItem[][] = [];
    for (let i = 0; i < displayedBrands.length; i += 4) {
      res.push(displayedBrands.slice(i, i + 4));
    }
    return res;
  }, [displayedBrands]);

  // Main view: 3-column layout matching screenshot
  const chunkedBrands: BrandItem[][] = [];
  for (let i = 0; i < brands.length; i += 3) {
    chunkedBrands.push(brands.slice(i, i + 3));
  }

  const isAnyPopupOpen = confirmModalVisible || infoModalType !== 'none' || showEditAmountModal || showHelpSupport;

  return (
    <View style={styles.container}>
      {isSearchOpen ? (
        /* ========================================================================= */
        /* SEARCH VIEW MATCHING PHOTO 2 (DARK THEME)                                 */
        /* ========================================================================= */
        <View style={styles.searchScreenRoot}>
          {/* Top Search Header */}
          <View style={styles.searchScreenHeader}>
            <TouchableOpacity
              style={styles.searchBackBtn}
              onPress={() => {
                setIsSearchOpen(false);
                setSearchTerm('');
              }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              activeOpacity={0.8}
            >
              <CikkaIcon name="ArrowLeft" size={22} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.searchScreenInputContainer}>
              <TextInput
                ref={searchInputRef}
                style={styles.searchScreenInput}
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="What do you want to save on?"
                placeholderTextColor="#6B7280"
                autoFocus={true}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={() => {
                  if (searchTerm.trim()) {
                    saveRecentSearch(searchTerm.trim());
                  }
                }}
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchTerm('')}
                  style={styles.searchScreenClearBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.7}
                >
                  <CikkaIcon name="X" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Scrollable Content */}
          <ScrollView
            style={styles.searchScreenScroll}
            contentContainerStyle={styles.searchScreenContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {searchTerm.trim().length === 0 ? (
              /* Discovery View matching Photo 2 */
              <>
                {/* 1. SEARCH AN IDEA, OCCASION OR A PRODUCT */}
                <View style={styles.searchIdeaSection}>
                  <View style={styles.searchIdeaHeader}>
                    <CikkaIcon name="Sparkles" size={14} color="#E879F9" />
                    <Text style={styles.searchIdeaTitle}>
                      {recentSearches.length > 0 ? 'RECOMMENDED BASED ON YOUR SEARCHES' : 'SEARCH AN IDEA, OCCASION OR A PRODUCT'}
                    </Text>
                  </View>
                  <View style={styles.searchChipsWrap}>
                    {computedRecommendations.map((idea) => (
                      <TouchableOpacity
                        key={idea.label}
                        style={styles.searchChip}
                        onPress={() => {
                          setSearchTerm(idea.query);
                          saveRecentSearch(idea.query);
                        }}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.searchChipText}>{idea.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* 2. RECENT SEARCHES */}
                <View style={styles.recentSearchesSection}>
                  <View style={styles.recentSearchesHeaderRow}>
                    <Text style={styles.recentSearchesTitle}>
                      {recentSearches.length > 0 ? 'RECENT SEARCHES' : 'POPULAR IN CATALOG'}
                    </Text>
                    {recentSearches.length > 0 && (
                      <TouchableOpacity
                        onPress={clearAllRecentSearches}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.clearRecentBtnText}>Clear all</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.recentClustersScrollContent}
                  >
                    {recentSearches.length > 0 ? (
                      recentSearches.map((query) => {
                        const matchedBrand =
                          allCatalogBrands.find((b) => b.title.toLowerCase().includes(query.toLowerCase())) ||
                          brands.find((b) => b.title.toLowerCase().includes(query.toLowerCase()));

                        const saveText = matchedBrand
                          ? `SAVE ${matchedBrand.discountPercentage && matchedBrand.discountPercentage > 0 ? matchedBrand.discountPercentage : 5}%`
                          : 'SAVE 5%';

                        const logoUri = matchedBrand
                          ? resolveApiImageUrl(matchedBrand.iconImageUrl || matchedBrand.thumbnailUrl || matchedBrand.logoUrl)
                          : null;

                        return (
                          <View key={query} style={styles.recentClusterItemWrap}>
                            <TouchableOpacity
                              style={styles.recentClusterItem}
                              onPress={() => {
                                setSearchTerm(query);
                                saveRecentSearch(query);
                              }}
                              activeOpacity={0.8}
                            >
                              <View style={styles.recentAvatarCircle}>
                                {logoUri ? (
                                  <Image source={{ uri: logoUri }} style={styles.recentAvatarImg} resizeMode="cover" />
                                ) : (
                                  <LinearGradient colors={['#7C3AED', '#4C1D95']} style={styles.recentAvatarGrad}>
                                    <CikkaIcon name="Search" size={16} color="#FFFFFF" />
                                  </LinearGradient>
                                )}
                              </View>
                              <Text style={styles.clusterTitle} numberOfLines={1}>
                                {matchedBrand ? matchedBrand.title : query}
                              </Text>
                              <Text style={styles.clusterSavingsText}>{saveText}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.removeRecentBtn}
                              onPress={() => removeRecentSearch(query)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              activeOpacity={0.7}
                            >
                              <CikkaIcon name="X" size={10} color="#CBD5E1" />
                            </TouchableOpacity>
                          </View>
                        );
                      })
                    ) : (
                      DEFAULT_POPULAR_BRANDS.map((item) => {
                        const matchedBrand =
                          allCatalogBrands.find((b) => b.title.toLowerCase().includes(item.match.toLowerCase())) ||
                          brands.find((b) => b.title.toLowerCase().includes(item.match.toLowerCase()));

                        const logoUri = matchedBrand
                          ? resolveApiImageUrl(matchedBrand.iconImageUrl || matchedBrand.thumbnailUrl || matchedBrand.logoUrl)
                          : null;

                        const saveText = matchedBrand
                          ? `SAVE ${matchedBrand.discountPercentage && matchedBrand.discountPercentage > 0 ? matchedBrand.discountPercentage : item.saveText}`
                          : item.saveText;

                        return (
                          <View key={item.match} style={styles.recentClusterItemWrap}>
                            <TouchableOpacity
                              style={styles.recentClusterItem}
                              onPress={() => {
                                setSearchTerm(item.query);
                                saveRecentSearch(item.query);
                              }}
                              activeOpacity={0.8}
                            >
                              <View style={styles.recentAvatarCircle}>
                                {logoUri ? (
                                  <Image source={{ uri: logoUri }} style={styles.recentAvatarImg} resizeMode="cover" />
                                ) : (
                                  <LinearGradient colors={[item.bg, '#161424']} style={styles.recentAvatarGrad}>
                                    <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>
                                      {item.title.charAt(0)}
                                    </Text>
                                  </LinearGradient>
                                )}
                              </View>
                              <Text style={styles.clusterTitle} numberOfLines={1}>
                                {matchedBrand ? matchedBrand.title : item.title}
                              </Text>
                              <Text style={styles.clusterSavingsText}>{saveText}</Text>
                            </TouchableOpacity>
                          </View>
                        );
                      })
                    )}
                  </ScrollView>
                </View>

                {/* 3. TOP BRANDS */}
                <View style={styles.topBrandsSection}>
                  <Text style={styles.topBrandsTitle}>TOP BRANDS</Text>
                  <View style={styles.topBrandsContainer}>
                    {chunkedTopBrands.map((row, rowIdx) => (
                      <View key={rowIdx} style={styles.topBrandRow}>
                        {row.map((item) => (
                          <TouchableOpacity
                            key={item.id}
                            style={styles.topBrandTile}
                            onPress={() => {
                              saveRecentSearch(item.brand.title);
                              handleSelectBrand(item.brand);
                            }}
                            activeOpacity={0.85}
                          >
                            <View style={styles.topBrandImageContainer}>
                              {renderBrandLogo(item.brand)}
                            </View>
                            <Text style={styles.topBrandTileTitle} numberOfLines={1}>
                              {item.title}
                            </Text>
                            <Text style={styles.topBrandSaveText}>
                              {item.saveText}
                            </Text>
                          </TouchableOpacity>
                        ))}
                        {Array.from({ length: 4 - row.length }).map((_, idx) => (
                          <View key={`empty_${idx}`} style={styles.topBrandTileEmpty} />
                        ))}
                      </View>
                    ))}
                  </View>
                </View>
              </>
            ) : (
              /* Live Filtered Search Results */
              <View style={styles.searchResultsSection}>
                <View style={styles.resultsCountHeader}>
                  <Text style={styles.resultsCountText}>
                    {displayedBrands.length} {displayedBrands.length === 1 ? 'BRAND' : 'BRANDS'} FOUND
                  </Text>
                </View>

                {displayedBrands.length === 0 ? (
                  <View style={styles.emptySearchContainer}>
                    <CikkaIcon name="Search" size={38} color="#6B7280" />
                    <Text style={styles.emptySearchTitle}>No brands found matching "{searchTerm}"</Text>
                    <Text style={styles.emptySearchSubtitle}>
                      Try searching for popular brands like IKEA, Jio, Swiggy, Starbucks, Zepto, or Flipkart
                    </Text>
                    <View style={styles.emptySearchSuggestions}>
                      {['IKEA', 'Jio', 'Swiggy', 'Starbucks', 'Zepto', 'Flipkart'].map((suggestion) => (
                        <TouchableOpacity
                          key={suggestion}
                          style={styles.emptySuggestionPill}
                          onPress={() => setSearchTerm(suggestion)}
                        >
                          <Text style={styles.emptySuggestionText}>{suggestion}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                ) : (
                  <View style={styles.searchResultsGrid}>
                    {chunkedSearchResults.map((row, rowIdx) => (
                      <View key={rowIdx} style={styles.topBrandRow}>
                        {row.map((brand) => (
                          <TouchableOpacity
                            key={brand.id}
                            style={styles.topBrandTile}
                            onPress={() => {
                              if (searchTerm.trim()) {
                                saveRecentSearch(searchTerm.trim());
                              } else {
                                saveRecentSearch(brand.title);
                              }
                              handleSelectBrand(brand);
                            }}
                            activeOpacity={0.85}
                          >
                            <View style={styles.topBrandImageContainer}>
                              {renderBrandLogo(brand)}
                            </View>
                            <Text style={styles.topBrandTileTitle} numberOfLines={1}>
                              {brand.title}
                            </Text>
                            <Text style={styles.topBrandSaveText}>
                              {`SAVE ${brand.discountPercentage && brand.discountPercentage > 0 ? brand.discountPercentage : 5}%`}
                            </Text>
                          </TouchableOpacity>
                        ))}
                        {Array.from({ length: 4 - row.length }).map((_, idx) => (
                          <View key={`res_empty_${idx}`} style={styles.topBrandTileEmpty} />
                        ))}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      ) : (
        /* ========================================================================= */
        /* MAIN REWARDS / COUPONS VIEW                                               */
        /* ========================================================================= */
        <>
          {/* 1. Search Bar matching Photo */}
          <View style={styles.searchBarContainer}>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => setIsSearchOpen(true)}
              style={styles.searchBar}
              accessibilityRole="button"
              accessibilityLabel="Search brands and gift cards"
            >
              <CikkaIcon name="Search" size={18} color="#94A3B8" />
              <Text style={styles.searchBarPlaceholderText} numberOfLines={1}>
                {searchTerm || 'What do you want to save on?'}
              </Text>
              {searchTerm.length > 0 && (
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    setSearchTerm('');
                  }}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.7}
                >
                  <CikkaIcon name="X" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          </View>

          {/* 2. Category Filter Pills */}
          <View style={styles.categoryPillsWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryPillsScroll}
              contentContainerStyle={styles.categoryPillsContent}
            >
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryPill, isActive && styles.categoryPillActive]}
                    onPress={() => {
                      setActiveCategory(cat);
                      if (searchTerm) {
                        setSearchTerm('');
                      }
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.categoryPillText, isActive && styles.categoryPillTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* 3. 3-Column Grid matching Screenshot */}
          <ScrollView
            contentContainerStyle={styles.gridScrollContent}
            showsVerticalScrollIndicator={false}
            onScroll={onScrollHandler}
            scrollEventThrottle={16}
            onScrollEndDrag={onScrollEndHandler}
            onMomentumScrollEnd={onScrollEndHandler}
          >
            {loading && brands.length === 0 ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#8B5CF6" />
                <Text style={styles.loadingSub}>Loading verified gift card brands...</Text>
              </View>
            ) : brands.length === 0 ? (
              <View style={styles.emptyContainer}>
                <CikkaIcon name="Gift" size={40} color="#6B7280" />
                <Text style={styles.emptyText}>No brands found in {activeCategory}</Text>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => {
                    setActiveCategory('New Brands');
                  }}
                >
                  <Text style={styles.resetBtnText}>View New Brands</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.gridContainer}>
                {chunkedBrands.map((row, rowIdx) => (
                  <View key={rowIdx} style={styles.gridRow}>
                    {row.map((brand) => {
                      return (
                        <TouchableOpacity
                          key={brand.id}
                          style={styles.brandTileCard}
                          activeOpacity={0.85}
                          onPress={() => handleSelectBrand(brand)}
                        >
                          {/* Rounded Square Image Tile */}
                          <View style={styles.tileImageContainer}>
                            {renderBrandLogo(brand)}
                          </View>

                          {/* Brand Title */}
                          <Text style={styles.tileTitle} numberOfLines={1}>
                            {brand.title}
                          </Text>

                          {/* Redeem Against CI Points line */}
                          <Text style={styles.tileRedeemText} numberOfLines={2}>
                            Redeem Against CI Points
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                    {Array.from({ length: 3 - row.length }).map((_, emptyIdx) => (
                      <View key={`empty_${emptyIdx}`} style={styles.emptyTilePlaceholder} />
                    ))}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </>
      )}

      {/* ========================================================================= */}
      {/* 4. BRAND VOUCHER DETAIL MODAL matching Photo 2 */}
      {/* ========================================================================= */}
      <Modal
        visible={!!selectedBrand && !generatedVoucher}
        animationType="slide"
        transparent={false}
      >
        {selectedBrand && (
          <View style={styles.detailScreenContainer}>
            {/* Header */}
            <View style={styles.detailHeader}>
              <TouchableOpacity
                style={styles.detailCircleBtn}
                onPress={closeDetailModal}
                activeOpacity={0.8}
              >
                <CikkaIcon name="ChevronLeft" size={20} color="#FFFFFF" />
              </TouchableOpacity>

              <Text style={styles.detailHeaderTitle}>{selectedBrand.title}</Text>

              <TouchableOpacity
                style={styles.detailCircleBtn}
                onPress={closeDetailModal}
                activeOpacity={0.8}
              >
                <CikkaIcon name="X" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.detailScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Purple Gradient Hero Voucher Card */}
              <LinearGradient
                colors={['#241544', '#150E28']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.detailHeroCard}
              >
                {renderBrandLogo(selectedBrand, true)}

                <Text style={styles.heroCardSubtitle}>GIFT CARD WORTH</Text>

                <TouchableOpacity
                  style={styles.heroAmountRow}
                  activeOpacity={0.8}
                  onPress={() => {
                    setCustomAmountInput(String(denomination));
                    setCustomAmountError(null);
                    setShowEditAmountModal(true);
                  }}
                >
                  <Text style={styles.heroAmountText}>₹{denomination.toLocaleString()}</Text>
                  <View style={styles.heroEditPencilWrap}>
                    <CikkaIcon name="Edit2" size={13} color="#D1D5DB" />
                  </View>
                </TouchableOpacity>

                {/* Denomination quick toggle popout */}
                {showDenomPicker && (
                  <View style={styles.denomPickerWrap}>
                    <View style={styles.denomPickerHeaderRow}>
                      <Text style={styles.denomPickerTitle}>Select Gift Card Value:</Text>
                      <Text style={styles.denomPickerLimitBadge}>Max ₹25,000</Text>
                    </View>
                    <View style={styles.denomPillRow}>
                      {PRESET_AMOUNTS.map((amt) => (
                        <TouchableOpacity
                          key={amt}
                          style={[
                            styles.denomPill,
                            denomination === amt && styles.denomPillActive,
                          ]}
                          onPress={() => {
                            setDenomination(amt);
                            setShowDenomPicker(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.denomPillText,
                              denomination === amt && styles.denomPillTextActive,
                            ]}
                          >
                            ₹{amt >= 1000 ? `${amt / 1000}k` : amt}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      <TouchableOpacity
                        style={[
                          styles.denomPill,
                          styles.customPillBtn,
                        ]}
                        onPress={() => {
                          setCustomAmountInput(String(denomination));
                          setCustomAmountError(null);
                          openEditAmountModal();
                        }}
                      >
                        <CikkaIcon name="Edit2" size={11} color="#A78BFA" />
                        <Text style={styles.customPillBtnText}>Custom</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </LinearGradient>

              {/* CI Points Price Section */}
              <View style={styles.pointsOfferSection}>
                <View style={styles.pointsPriceRow}>
                  <Text style={styles.pointsOldText}>{originalPts.toLocaleString()} CI Pts</Text>
                  <Text style={styles.pointsNewText}>{calculatedPts.toLocaleString()} CI Pts</Text>
                </View>
                <Text style={styles.pointsOfferBadge}>SPECIALLY OFFERED FOR YOU!</Text>
              </View>

              {/* Primary Action: Redeem with CI Points */}
              <TouchableOpacity
                style={styles.primaryRedeemBtn}
                activeOpacity={0.88}
                onPress={openConfirmModal}
              >
                <Text style={styles.primaryRedeemBtnText}>Redeem with CI Points</Text>
                <CikkaIcon name="ArrowRight" size={18} color="#FFFFFF" />
              </TouchableOpacity>

              {/* 3 Info Feature Tiles */}
              <View style={styles.infoTilesRow}>
                <View style={styles.infoTile}>
                  <View style={styles.infoTileIconWrap}>
                    <CikkaIcon name="Monitor" size={18} color="#A78BFA" />
                  </View>
                  <Text style={styles.infoTileLabel}>REDEEM</Text>
                  <Text style={styles.infoTileValue}>Online</Text>
                </View>

                <View style={styles.infoTile}>
                  <View style={styles.infoTileIconWrap}>
                    <CikkaIcon name="Calendar" size={18} color="#A78BFA" />
                  </View>
                  <Text style={styles.infoTileLabel}>EXPIRY</Text>
                  <Text style={styles.infoTileValue}>1 year</Text>
                </View>

                <View style={styles.infoTile}>
                  <View style={styles.infoTileIconWrap}>
                    <CikkaIcon name="RefreshCw" size={18} color="#A78BFA" />
                  </View>
                  <Text style={styles.infoTileLabel}>USAGE</Text>
                  <Text style={styles.infoTileValue}>Multiple times</Text>
                </View>
              </View>

              {/* Collapsible Info Rows */}
              <View style={styles.detailLinksContainer}>
                <TouchableOpacity
                  style={styles.detailLinkRow}
                  activeOpacity={0.7}
                  onPress={() => openInfoModal('redeem')}
                >
                  <View style={styles.detailLinkLeft}>
                    <View style={styles.detailLinkIconWrap}>
                      <CikkaIcon name="HelpCircle" size={15} color="#A78BFA" />
                    </View>
                    <Text style={styles.detailLinkText}>How to redeem</Text>
                  </View>
                  <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>

                <View style={styles.detailLinkDivider} />

                <TouchableOpacity
                  style={styles.detailLinkRow}
                  activeOpacity={0.7}
                  onPress={() => openInfoModal('terms')}
                >
                  <View style={styles.detailLinkLeft}>
                    <View style={styles.detailLinkIconWrap}>
                      <CikkaIcon name="FileText" size={15} color="#A78BFA" />
                    </View>
                    <Text style={styles.detailLinkText}>Terms & conditions</Text>
                  </View>
                  <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* ========================================================================= */}
      {/* 5. CONFIRMATION BOTTOM SHEET MODAL matching Photo 3 */}
      {/* ========================================================================= */}
      <Modal visible={confirmModalVisible} transparent animationType="none">
        <View style={styles.confirmModalOverlay}>
          <CikkaBlurBackdrop
            opacityAnim={fadeAnim}
            isClosing={isClosingConfirm}
            onPress={closeConfirmModal}
          />

          <Animated.View style={[styles.confirmSheetWrap, { transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.confirmSheetCard}>
              <Text style={styles.confirmPointsTitle}>
                {calculatedPts.toLocaleString()} CI Pts
              </Text>
              <Text style={styles.confirmSubtitle}>CONFIRM REDEMPTION</Text>

              <View style={styles.confirmShieldBox}>
                <View style={styles.shieldIconWrap}>
                  <CikkaIcon name="ShieldCheck" size={24} color="#A78BFA" />
                </View>
                <Text style={styles.confirmShieldText}>
                  You are exchanging your CI points for this premium reward.
                </Text>
              </View>

              {redeemError && (
                <Text style={styles.redeemErrorText}>{redeemError}</Text>
              )}

              <TouchableOpacity
                style={styles.confirmRedeemNowBtn}
                activeOpacity={0.88}
                onPress={handleExecuteRedeem}
                disabled={isRedeeming}
              >
                {isRedeeming ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.confirmRedeemNowText}>Generating Voucher...</Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.confirmRedeemNowText}>Redeem Now</Text>
                    <CikkaIcon name="ArrowRight" size={18} color="#FFFFFF" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 6. VOUCHER READY / SUCCESS SCREEN matching Photo 4 & 5 */}
      {/* ========================================================================= */}
      <Modal
        visible={!!generatedVoucher}
        animationType="slide"
        transparent={false}
      >
        {generatedVoucher && (
          <View style={styles.successScreenContainer}>
            {/* Header */}
            <View style={styles.detailHeader}>
              <TouchableOpacity
                style={styles.detailCircleBtn}
                onPress={() => setGeneratedVoucher(null)}
                activeOpacity={0.8}
              >
                <CikkaIcon name="ChevronLeft" size={20} color="#FFFFFF" />
              </TouchableOpacity>

              <Text style={styles.detailHeaderTitle}>{generatedVoucher.brand.title}</Text>

              <TouchableOpacity
                style={styles.detailCircleBtn}
                onPress={() => setGeneratedVoucher(null)}
                activeOpacity={0.8}
              >
                <CikkaIcon name="X" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.detailScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Title Header */}
              <View style={styles.successHeader}>
                <Text style={styles.successSubHeader}>CARD SUCCESSFULLY GENERATED</Text>
                <Text style={styles.successMainHeader}>Your card is ready to use</Text>
                <Text style={styles.successTimestamp}>{generatedVoucher.timestamp}</Text>
              </View>

              {/* Purple Hero Card */}
              <LinearGradient
                colors={['#241544', '#150E28']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.successHeroCard}
              >
                {renderBrandLogo(generatedVoucher.brand, true)}

                <Text style={styles.heroCardSubtitle}>GIFT CARD WORTH</Text>
                <Text style={styles.successCardWorth}>₹{generatedVoucher.amount.toLocaleString()}</Text>
              </LinearGradient>

              {/* Card No. & PIN Credentials Card */}
              <View style={styles.credentialsCard}>
                <View style={styles.credentialRow}>
                  <Text style={styles.credentialLabel}>Card no.</Text>
                  <View style={styles.credentialValueWrap}>
                    <Text style={styles.credentialValue}>{generatedVoucher.cardNumber}</Text>
                    <TouchableOpacity
                      onPress={() => handleCopy(generatedVoucher.cardNumber, 'card')}
                      activeOpacity={0.7}
                      style={styles.copyBtn}
                    >
                      <CikkaIcon
                        name={copiedField === 'card' ? 'Check' : 'Copy'}
                        size={16}
                        color={copiedField === 'card' ? '#10B981' : '#A1A1AA'}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {generatedVoucher.cardPin ? (
                  <>
                    <View style={styles.credentialDivider} />
                    <View style={styles.credentialRow}>
                      <Text style={styles.credentialLabel}>PIN</Text>
                      <View style={styles.credentialValueWrap}>
                        <Text style={styles.credentialValue}>{generatedVoucher.cardPin}</Text>
                        <TouchableOpacity
                          onPress={() => handleCopy(generatedVoucher.cardPin!, 'pin')}
                          activeOpacity={0.7}
                          style={styles.copyBtn}
                        >
                          <CikkaIcon
                            name={copiedField === 'pin' ? 'Check' : 'Copy'}
                            size={16}
                            color={copiedField === 'pin' ? '#10B981' : '#A1A1AA'}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </>
                ) : null}
              </View>

              {/* Share Button */}
              <TouchableOpacity
                style={styles.shareBtn}
                activeOpacity={0.8}
                onPress={handleShare}
              >
                <CikkaIcon name="Share2" size={17} color="#FFFFFF" />
                <Text style={styles.shareBtnText}>Share</Text>
              </TouchableOpacity>

              {/* 3 Info Feature Tiles */}
              <View style={styles.infoTilesRow}>
                <View style={styles.infoTile}>
                  <View style={styles.infoTileIconWrap}>
                    <CikkaIcon name="Monitor" size={18} color="#A78BFA" />
                  </View>
                  <Text style={styles.infoTileLabel}>REDEEM</Text>
                  <Text style={styles.infoTileValue}>Online</Text>
                </View>

                <View style={styles.infoTile}>
                  <View style={styles.infoTileIconWrap}>
                    <CikkaIcon name="Calendar" size={18} color="#A78BFA" />
                  </View>
                  <Text style={styles.infoTileLabel}>EXPIRY</Text>
                  <Text style={styles.infoTileValue}>1 year</Text>
                </View>

                <View style={styles.infoTile}>
                  <View style={styles.infoTileIconWrap}>
                    <CikkaIcon name="RefreshCw" size={18} color="#A78BFA" />
                  </View>
                  <Text style={styles.infoTileLabel}>USAGE</Text>
                  <Text style={styles.infoTileValue}>Multiple times</Text>
                </View>
              </View>

              {/* Chevrons List */}
              <View style={styles.detailLinksContainer}>
                <TouchableOpacity
                  style={styles.detailLinkRow}
                  activeOpacity={0.7}
                  onPress={() => openInfoModal('redeem')}
                >
                  <View style={styles.detailLinkLeft}>
                    <View style={styles.detailLinkIconWrap}>
                      <CikkaIcon name="HelpCircle" size={15} color="#A78BFA" />
                    </View>
                    <Text style={styles.detailLinkText}>How to redeem</Text>
                  </View>
                  <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>

                <View style={styles.detailLinkDivider} />

                <TouchableOpacity
                  style={styles.detailLinkRow}
                  activeOpacity={0.7}
                  onPress={() => openInfoModal('terms')}
                >
                  <View style={styles.detailLinkLeft}>
                    <View style={styles.detailLinkIconWrap}>
                      <CikkaIcon name="FileText" size={15} color="#A78BFA" />
                    </View>
                    <Text style={styles.detailLinkText}>Terms & conditions</Text>
                  </View>
                  <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>

                <View style={styles.detailLinkDivider} />

                <TouchableOpacity
                  style={styles.detailLinkRow}
                  activeOpacity={0.7}
                  onPress={() => setShowHelpSupport(true)}
                >
                  <View style={styles.detailLinkLeft}>
                    <View style={styles.detailLinkIconWrap}>
                      <CikkaIcon name="MessageSquare" size={15} color="#A78BFA" />
                    </View>
                    <Text style={styles.detailLinkText}>Contact support</Text>
                  </View>
                  <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* ========================================================================= */}
      {/* 8. HELP & SUPPORT MODAL (After Taking Coupons) */}
      {/* ========================================================================= */}
      <Modal
        visible={showHelpSupport}
        animationType="slide"
        onRequestClose={() => setShowHelpSupport(false)}
      >
        <HelpSupportScreen
          onBack={() => setShowHelpSupport(false)}
          onClose={() => setShowHelpSupport(false)}
        />
      </Modal>

      {/* ========================================================================= */}
      {/* 7. INFO BOTTOM SHEET MODAL (How to redeem / Terms) matching Image 2 */}
      {/* ========================================================================= */}
      <Modal visible={infoModalType !== 'none'} transparent animationType="none">
        <View style={styles.bottomSheetOverlay}>
          <CikkaBlurBackdrop
            opacityAnim={infoFadeAnim}
            isClosing={isClosingInfo}
            onPress={closeInfoModal}
          />
          <Animated.View style={[{ width: '100%', alignItems: 'center', transform: [{ translateY: infoSlideAnim }] }]}>
            <View style={styles.infoSheetCard}>
              {/* Gray drag pill handle matching Image 2 */}
              <View style={styles.infoPillHandle} />

              {/* Header row: Title + Circular Dark Close Button */}
              <View style={styles.infoSheetHeader}>
                <Text style={styles.infoSheetTitle}>
                  {infoModalType === 'redeem' ? 'How to redeem' : 'Terms and conditions'}
                </Text>
                <TouchableOpacity
                  style={styles.infoCloseBtn}
                  onPress={closeInfoModal}
                  activeOpacity={0.7}
                >
                  <CikkaIcon name="X" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              </View>

              {/* Dynamic Step List with Numbered Badges (1, 2, 3...) from API */}
              <ScrollView
                style={styles.infoListScroll}
                contentContainerStyle={styles.infoListContent}
                showsVerticalScrollIndicator={false}
              >
                {(infoModalType === 'redeem'
                  ? getBrandRedeemInstructions(selectedBrand || generatedVoucher?.brand || null)
                  : getBrandTerms(selectedBrand || generatedVoucher?.brand || null)
                ).map((item, index) => (
                  <View key={index} style={styles.infoStepRow}>
                    <View style={styles.stepNumberBadge}>
                      <Text style={styles.stepNumberBadgeText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.stepContentText}>{item}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 9. CUSTOM AMOUNT EDIT MODAL (up to ₹25,000) with blurred background */}
      {/* ========================================================================= */}
      <Modal visible={showEditAmountModal} transparent animationType="none">
        <View style={styles.bottomSheetOverlay}>
          <CikkaBlurBackdrop
            opacityAnim={editAmountFadeAnim}
            isClosing={isClosingEditAmount}
            onPress={closeEditAmountModal}
          />
          <Animated.View style={[{ width: '100%', alignItems: 'center', transform: [{ translateY: editAmountSlideAnim }] }]}>
            <View style={styles.customAmountModalCard}>
              <View style={styles.infoPillHandle} />

              <View style={styles.customAmountHeader}>
                <View>
                  <Text style={styles.customAmountTitle}>Customise Gift Card Value</Text>
                  <Text style={styles.customAmountSubtitle}>Set any value up to ₹25,000</Text>
                </View>
                <TouchableOpacity
                  style={styles.infoCloseBtn}
                  onPress={closeEditAmountModal}
                  activeOpacity={0.7}
                >
                  <CikkaIcon name="X" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              </View>

            {/* Editable Amount Input Box */}
            <View style={styles.customInputContainer}>
              <Text style={styles.customCurrencySymbol}>₹</Text>
              <TextInput
                style={styles.customTextInput}
                value={customAmountInput}
                onChangeText={handleCustomAmountChange}
                keyboardType="numeric"
                maxLength={6}
                selectTextOnFocus
                placeholder="250"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            {customAmountError ? (
              <Text style={styles.customErrorText}>{customAmountError}</Text>
            ) : null}

            {/* Quick Stepper Adjusters */}
            <View style={styles.quickStepRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustCustomAmount(-500)}
                activeOpacity={0.7}
              >
                <Text style={styles.stepBtnText}>- ₹500</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustCustomAmount(-100)}
                activeOpacity={0.7}
              >
                <Text style={styles.stepBtnText}>- ₹100</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustCustomAmount(100)}
                activeOpacity={0.7}
              >
                <Text style={styles.stepBtnText}>+ ₹100</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustCustomAmount(500)}
                activeOpacity={0.7}
              >
                <Text style={styles.stepBtnText}>+ ₹500</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustCustomAmount(1000)}
                activeOpacity={0.7}
              >
                <Text style={styles.stepBtnText}>+ ₹1,000</Text>
              </TouchableOpacity>
            </View>

            {/* Preset Value Pills */}
            <Text style={styles.presetPillsLabel}>Popular Denominations:</Text>
            <View style={styles.customPresetPillsRow}>
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = (parseInt(customAmountInput, 10) || denomination) === amt;
                return (
                  <TouchableOpacity
                    key={amt}
                    style={[
                      styles.customPresetPill,
                      isSelected && styles.customPresetPillActive,
                    ]}
                    onPress={() => {
                      setCustomAmountInput(String(amt));
                      setCustomAmountError(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.customPresetPillText,
                        isSelected && styles.customPresetPillTextActive,
                      ]}
                    >
                      ₹{amt.toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Live Points Preview Card */}
            <View style={styles.pointsPreviewCard}>
              <View style={styles.pointsPreviewRow}>
                <View>
                  <Text style={styles.pointsPreviewLabel}>REQUIRED CI POINTS</Text>
                  <Text style={styles.pointsPreviewPoints}>
                    {Math.round((parseInt(customAmountInput, 10) || denomination) * 6.5).toLocaleString()} CI Pts
                  </Text>
                </View>
                <View style={styles.originalPtsWrap}>
                  <Text style={styles.originalPtsLabel}>Original</Text>
                  <Text style={styles.originalPtsCrossed}>
                    {Math.round((parseInt(customAmountInput, 10) || denomination) * 7.5).toLocaleString()} CI Pts
                  </Text>
                </View>
              </View>
              <Text style={styles.pointsSavingBadge}>
                ✨ You save {Math.round((parseInt(customAmountInput, 10) || denomination) * 1.0).toLocaleString()} CI Pts (Special Offer)
              </Text>
            </View>

            {/* Apply Button */}
            <TouchableOpacity
              style={styles.applyCustomAmountBtn}
              activeOpacity={0.88}
              onPress={() => handleApplyCustomAmount()}
            >
              <Text style={styles.applyCustomAmountBtnText}>
                Apply ₹{(parseInt(customAmountInput, 10) || denomination).toLocaleString()} Gift Card
              </Text>
              <CikkaIcon name="Check" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090810',
    width: '100%',
  },

  // Search Bar
  searchBarContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15131E',
    borderRadius: 16,
    height: 48,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 10,
    outlineStyle: 'none' as any,
  },
  searchBarPlaceholderText: {
    flex: 1,
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 10,
    ...(Platform.OS === 'web' ? ({ userSelect: 'none', cursor: 'pointer' } as any) : {}),
  },
  clearBtn: {
    padding: 4,
  },

  // Search Screen (Matching Photo 2 in Dark Theme)
  searchScreenRoot: {
    ...(Platform.OS === 'web'
      ? ({
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 99999,
        } as any)
      : {
          ...StyleSheet.absoluteFillObject,
          zIndex: 99999,
        }),
    backgroundColor: '#090810',
    width: '100%',
    height: '100%',
  },
  searchScreenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 52 : 18,
    paddingBottom: 14,
    gap: 12,
  },
  searchBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchScreenInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161424',
    borderRadius: 16,
    height: 46,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchScreenInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '500',
    outlineStyle: 'none' as any,
  },
  searchScreenClearBtn: {
    padding: 6,
  },
  searchScreenScroll: {
    flex: 1,
  },
  searchScreenContent: {
    paddingBottom: 60,
  },
  searchIdeaSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
    marginTop: 4,
  },
  searchIdeaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  searchIdeaTitle: {
    color: '#C084FC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  searchChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  searchChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#161424',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  searchChipText: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '600',
  },
  recentSearchesSection: {
    marginBottom: 26,
  },
  recentSearchesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  recentSearchesTitle: {
    color: '#8E8A9F',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  clearRecentBtnText: {
    color: '#C084FC',
    fontSize: 12,
    fontWeight: '700',
  },
  recentClustersScrollContent: {
    paddingHorizontal: 16,
    gap: 16,
  },
  recentClusterItemWrap: {
    position: 'relative',
    alignItems: 'center',
    width: 74,
  },
  recentClusterItem: {
    alignItems: 'center',
    width: '100%',
  },
  recentAvatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1E1B2E',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    overflow: 'hidden',
  },
  recentAvatarImg: {
    width: '100%',
    height: '100%',
  },
  recentAvatarGrad: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeRecentBtn: {
    position: 'absolute',
    top: -2,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2A273D',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  clusterTitle: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 2,
    textAlign: 'center',
    width: '100%',
  },
  clusterSavingsText: {
    color: '#10B981',
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  topBrandsSection: {
    paddingBottom: 20,
  },
  topBrandsTitle: {
    color: '#8E8A9F',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 14,
    paddingHorizontal: 16,
    textTransform: 'uppercase',
  },
  topBrandsContainer: {
    paddingHorizontal: 16,
  },
  topBrandRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  topBrandTile: {
    flex: 1,
    alignItems: 'flex-start',
  },
  topBrandTileEmpty: {
    flex: 1,
  },
  topBrandImageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#161424',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  topBrandTileTitle: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
    width: '100%',
  },
  topBrandSaveText: {
    color: '#10B981',
    fontSize: 10.5,
    fontWeight: '800',
    marginTop: 2,
  },
  searchResultsSection: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  resultsCountHeader: {
    marginBottom: 14,
  },
  resultsCountText: {
    color: '#A78BFA',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  searchResultsGrid: {
    width: '100%',
  },
  emptySearchContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptySearchTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 14,
    textAlign: 'center',
  },
  emptySearchSubtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptySearchSuggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 20,
    justifyContent: 'center',
  },
  emptySuggestionPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#161424',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  emptySuggestionText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
  },

  // Category Pills
  categoryPillsWrapper: {
    height: 52,
    minHeight: 52,
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 10,
    justifyContent: 'center',
  },
  categoryPillsScroll: {
    flexGrow: 0,
    flexShrink: 0,
    height: 52,
    ...(Platform.OS === 'web'
      ? ({
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        } as any)
      : {}),
  },
  categoryPillsContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
    flexDirection: 'row',
  },
  categoryPill: {
    paddingHorizontal: 16,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#191826',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryPillActive: {
    backgroundColor: '#D8E2ED',
    borderColor: '#D8E2ED',
  },
  categoryPillText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryPillTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },

  // 3-Column Grid matching user format
  gridScrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  gridContainer: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  brandTileCard: {
    flex: 1,
    alignItems: 'flex-start',
  },
  emptyTilePlaceholder: {
    flex: 1,
  },
  tileImageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#161424',
    marginBottom: 8,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
    width: '100%',
  },
  tileRedeemText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#C4B5FD',
    lineHeight: 14,
    width: '100%',
  },
  tileCategory: {
    fontSize: 11,
    fontWeight: '500',
    color: '#8E8A9F',
    marginBottom: 4,
    width: '100%',
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  savePrefix: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.3,
  },
  saveNumber: {
    fontSize: 14,
    fontWeight: '900',
    color: '#10B981',
  },
  saveSuffix: {
    fontSize: 10,
    fontWeight: '800',
    color: '#10B981',
  },

  // 1. MakeMyTrip Logo
  mmtLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mmtMakeText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  mmtMyText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#EF4444',
  },
  mmtTripText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  mmtSubText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#60A5FA',
    letterSpacing: 1.5,
    marginTop: 4,
  },

  // 2. PlayStation Logo
  playstationLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  playstationLabelText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#818CF8',
    letterSpacing: 1.8,
    marginTop: 6,
  },

  // 3. Apple Gift Logo
  appleLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  appleLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    marginTop: 8,
  },

  // 4. Swiggy Logo
  swiggyLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  swiggyLogoText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#EA580C',
    letterSpacing: 1.5,
  },

  // 5. Myntra Logo
  myntraLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  myntraMLogo: {
    fontSize: 48,
    fontWeight: '900',
    color: '#EC4899',
    letterSpacing: -1,
    lineHeight: 52,
  },
  myntraLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#F472B6',
    letterSpacing: 2,
    marginTop: 2,
  },

  // 6. Starbucks Logo
  starbucksLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starbucksLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#10B981',
    letterSpacing: 1.8,
    marginTop: 6,
  },

  // 7. Amazon Logo
  amazonLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  amazonSmileCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  amazonSmileText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#000000',
    lineHeight: 30,
  },
  amazonLabelText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#F59E0B',
    letterSpacing: 1.2,
  },

  // 8. Zomato Logo
  zomatoLogoText: {
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#EF4444',
    letterSpacing: -0.5,
  },

  // Generic & Image Logos
  cardCoverPhotoContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#161424',
  },
  cardCoverPhotoAmbient: {
    position: 'absolute',
    top: -12,
    left: -12,
    right: -12,
    bottom: -12,
    opacity: 0.45,
  },
  cardCoverPhoto: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardLogoOverlayWrap: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(10, 8, 20, 0.65)',
    maxWidth: '85%',
    maxHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  cardLogoOverlayImg: {
    width: 120,
    height: 40,
  },
  cardLogoImageContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  brandLogoImage: {
    width: '100%',
    height: '100%',
  },
  heroLogoImageContainer: {
    width: '100%',
    height: 75,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  heroLogoImage: {
    width: 160,
    height: 60,
    maxWidth: '85%',
    maxHeight: 60,
  },
  genericLogoWrap: {
    alignItems: 'center',
    gap: 6,
  },
  genericLogoText: {
    color: '#D1D5DB',
    fontSize: 11,
    fontWeight: '700',
  },

  // Loading & Empty
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingSub: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 12,
  },
  emptyContainer: {
    paddingVertical: 50,
    alignItems: 'center',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 12,
  },
  resetBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#7C3AED',
    borderRadius: 16,
  },
  resetBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  // Detail Modal Screen
  detailScreenContainer: {
    flex: 1,
    backgroundColor: '#090810',
    width: '100%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 46,
    paddingBottom: 14,
  },
  detailCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  detailScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  detailHeroCard: {
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    marginBottom: 20,
  },
  heroCardSubtitle: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 14,
    textTransform: 'uppercase',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  heroAmountText: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
  },
  heroEditPencilWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Denom popout
  denomPickerWrap: {
    marginTop: 16,
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  denomPickerTitle: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
  denomPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  denomPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  denomPillActive: {
    backgroundColor: '#7C3AED',
  },
  denomPillText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '700',
  },
  denomPillTextActive: {
    color: '#FFFFFF',
  },

  // Points Offer Section
  pointsOfferSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  pointsPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
  },
  pointsOldText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  pointsNewText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pointsOfferBadge: {
    fontSize: 12,
    fontWeight: '900',
    color: '#EC4899',
    letterSpacing: 1,
    marginTop: 4,
  },

  // Primary Action Button
  primaryRedeemBtn: {
    backgroundColor: '#5046E5',
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  primaryRedeemBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  // 3 Info Feature Tiles
  infoTilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  infoTile: {
    flex: 1,
    backgroundColor: '#141322',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  infoTileIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  infoTileLabel: {
    color: '#8E8A9F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  infoTileValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Detail Links
  detailLinksContainer: {
    backgroundColor: '#141322',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  detailLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  detailLinkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailLinkIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLinkText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  detailLinkDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },

  // Confirm Modal
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  confirmSheetWrap: {
    width: '100%',
    maxWidth: 420,
  },
  confirmSheetCard: {
    backgroundColor: '#141222',
    borderRadius: 26,
    borderWidth: 0,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 12,
  },
  confirmPointsTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  confirmSubtitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#8E8A9F',
    letterSpacing: 1.2,
    marginTop: 4,
    marginBottom: 20,
  },
  confirmShieldBox: {
    backgroundColor: '#100E1C',
    borderRadius: 16,
    borderWidth: 0,
    padding: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  shieldIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  confirmShieldText: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  redeemErrorText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  confirmRedeemNowBtn: {
    backgroundColor: '#5046E5',
    width: '100%',
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmRedeemNowText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  // Success Screen
  successScreenContainer: {
    flex: 1,
    backgroundColor: '#090810',
    width: '100%',
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  successSubHeader: {
    color: '#8E8A9F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  successMainHeader: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 6,
  },
  successTimestamp: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '600',
  },
  successHeroCard: {
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    marginBottom: 16,
  },
  successCardWorth: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    marginTop: 6,
  },

  // Credentials Card
  credentialsCard: {
    backgroundColor: '#12111E',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
  },
  credentialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  credentialLabel: {
    color: '#8E8A9F',
    fontSize: 13,
    fontWeight: '600',
  },
  credentialValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  credentialValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  copyBtn: {
    padding: 6,
  },
  credentialDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 10,
  },

  // Share button
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    marginBottom: 20,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // Bottom Sheet Modal matching Image 2
  bottomSheetOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  blurBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        } as any)
      : {}),
  },
  denomPickerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  denomPickerLimitBadge: {
    color: '#A78BFA',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.3)',
  },
  customPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  customPillBtnText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '700',
  },
  customAmountModalCard: {
    backgroundColor: '#13111F',
    width: '100%',
    maxWidth: 480,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    paddingHorizontal: 22,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    maxHeight: '90%',
  },
  customAmountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  customAmountTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  customAmountSubtitle: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  customInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B182B',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#7C3AED',
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 10,
  },
  customCurrencySymbol: {
    color: '#A78BFA',
    fontSize: 32,
    fontWeight: '800',
    marginRight: 6,
  },
  customTextInput: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    minWidth: 120,
    textAlign: 'center',
    outlineStyle: 'none' as any,
  },
  customErrorText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  quickStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  stepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#201D33',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  stepBtnText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '700',
  },
  presetPillsLabel: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  customPresetPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  customPresetPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#1C192E',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  customPresetPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#A78BFA',
  },
  customPresetPillText: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '700',
  },
  customPresetPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  pointsPreviewCard: {
    backgroundColor: '#191629',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
    marginBottom: 16,
  },
  pointsPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  pointsPreviewLabel: {
    color: '#9CA3AF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  pointsPreviewPoints: {
    color: '#34D399',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  originalPtsWrap: {
    alignItems: 'flex-end',
  },
  originalPtsLabel: {
    color: '#6B7280',
    fontSize: 10,
    fontWeight: '600',
  },
  originalPtsCrossed: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'line-through',
  },
  pointsSavingBadge: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: '700',
  },
  applyCustomAmountBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 24,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  applyCustomAmountBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  infoSheetCard: {
    backgroundColor: '#13111F',
    width: '100%',
    maxWidth: 480,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    maxHeight: '82%',
    overflow: 'hidden',
  },
  infoPillHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A384C',
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  infoSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginBottom: 18,
  },
  infoSheetTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  infoCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#252336',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoListScroll: {
    width: '100%',
  },
  infoListContent: {
    paddingHorizontal: 22,
    paddingBottom: 20,
    gap: 18,
  },
  infoStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#252336',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  stepContentText: {
    flex: 1,
    marginLeft: 14,
    color: '#F3F4F6',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 22,
  },
});
