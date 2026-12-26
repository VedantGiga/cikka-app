import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  usePhoneViewport,
  useScaledWindowDimensions as useWindowDimensions,
} from '@/components/common/PhoneViewportScaler';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '../api/client';
import { CikkaIcon } from '../components/CikkaComponents';
import { HubbleCouponsSection, type BrandItem } from '../components/HubbleCouponsSection';
import { getCachedHubbleBrands, setCachedHubbleBrands } from '../utils/hubbleCatalogCache';
import { smartSearchCoupons } from '../utils/smartCouponSearch';

import { hitSlopFor } from '@/constants/touch';
interface CategoryChipDef {
  id: string;
  label: string;
  matchSlugs: string[];
  preferredKeywords: string[];
}

const STUDIO_CATEGORIES: CategoryChipDef[] = [
  { id: 'ALL', label: 'All Brands', matchSlugs: [], preferredKeywords: ['ikea', 'amazon', 'flipkart'] },
  { id: 'NEW_BRANDS', label: 'New Brands', matchSlugs: ['NEW_BRANDS'], preferredKeywords: ['ikea', 'mia', 'nykaa', 'jio'] },
  { id: 'FOOD', label: 'Food', matchSlugs: ['FOOD', 'DINING', 'BEVERAGES'], preferredKeywords: ['zomato', 'swiggy', 'starbucks', 'domino'] },
  { id: 'GROCERY', label: 'Grocery', matchSlugs: ['GROCERY', 'SUPERMARKET'], preferredKeywords: ['zepto', 'bigbasket', 'blinkit', 'jio mart', 'reliance smart'] },
  { id: 'ONE_STOP', label: 'One Stop Shops', matchSlugs: ['ONE_STOP_SHOPS', 'SHOPPING', 'GIFT_CARDS', 'OTHERS'], preferredKeywords: ['amazon', 'flipkart', 'tata'] },
  { id: 'HOT_DEALS', label: 'Hot deals', matchSlugs: ['HOT_DEALS'], preferredKeywords: ['ikea', 'amazon', 'starbucks'] },
  { id: 'TRAVEL', label: 'Travel', matchSlugs: ['TRAVEL_AND_TRANSPORT', 'TRAVEL'], preferredKeywords: ['makemytrip', 'uber', 'yatra', 'cleartrip', 'indigo'] },
  { id: 'HOTELS', label: 'Hotels', matchSlugs: ['HOTELS'], preferredKeywords: ['taj', 'itc', 'cleartrip', 'mmt hotel'] },
  { id: 'FASHION', label: 'Fashion', matchSlugs: ['FASHION'], preferredKeywords: ['myntra', 'ajio', 'lifestyle', 'westside'] },
  { id: 'BEAUTY', label: 'Beauty', matchSlugs: ['BEAUTY'], preferredKeywords: ['nykaa', 'body shop', 'glam', 'palette'] },
  { id: 'GAMING', label: 'Gaming', matchSlugs: ['GAMING'], preferredKeywords: ['steam', 'valorant', 'unipin', 'fancode'] },
  { id: 'WATCHES', label: 'Watches', matchSlugs: ['WATCHES'], preferredKeywords: ['titan', 'fastrack', 'helios', 'citizen'] },
  { id: 'JEWELLERY', label: 'Jewellery', matchSlugs: ['JEWELLERY', 'JEWELRY'], preferredKeywords: ['tanishq', 'kalyan', 'joyalukkas', 'mia', 'caratlane'] },
  { id: 'ENTERTAINMENT', label: 'Entertainment', matchSlugs: ['ENTERTAINMENT'], preferredKeywords: ['pvr', 'bookmyshow', 'hotstar', 'sonyliv'] },
  { id: 'SOFTWARE', label: 'Software', matchSlugs: ['SOFTWARE'], preferredKeywords: ['net protector', 'appyhigh', 'pixel go', 'mage ai'] },
  { id: 'LUXURY', label: 'Luxury', matchSlugs: ['LUXURY'], preferredKeywords: ['armani', 'michael kors', 'diesel', 'helios'] },
  { id: 'ELECTRONICS', label: 'Electronics', matchSlugs: ['ELECTRONICS'], preferredKeywords: ['reliance digital', 'croma', 'flipkart', 'apple'] },
  { id: 'FURNISHING', label: 'Furnishing', matchSlugs: ['FURNISHING'], preferredKeywords: ['ikea', 'urban ladder', 'wakefit', '@home'] },
  { id: 'FITNESS', label: 'Fitness', matchSlugs: ['FITNESS'], preferredKeywords: ['cult', 'decathlon', 'healthkart', 'healthify'] },
  { id: 'ACCESSORIES', label: 'Accessories', matchSlugs: ['ACCESSORIES'], preferredKeywords: ['daily objects', 'chumbak', 'igp', 'bagline'] },
  { id: 'KIDS', label: 'Kids', matchSlugs: ['KIDS'], preferredKeywords: ['hamleys', 'firstcry', 'trends junior'] },
  { id: 'PHARMACY', label: 'Pharmacy', matchSlugs: ['PHARMACY', 'HEALTH', 'WELLNESS'], preferredKeywords: ['apollo', 'netmeds', 'pharmeasy'] },
  { id: 'FOOTWARE', label: 'Footwear', matchSlugs: ['FOOTWARE', 'FOOTWEAR'], preferredKeywords: ['bata', 'birkenstock', 'hush puppies', 'trends footwear'] },
  { id: 'OTT', label: 'OTT', matchSlugs: ['OTT', 'MUSIC'], preferredKeywords: ['hotstar', 'amazon prime', 'sonyliv', 'spotify'] },
  { id: 'EMERGING_BRANDS', label: 'Emerging Brands', matchSlugs: ['EMERGING_BRANDS'], preferredKeywords: ['third wave', 'daily objects', 'chumbak'] },
  { id: 'HAND_BAGS', label: 'Hand Bags', matchSlugs: ['HAND_BAGS'], preferredKeywords: ['michael kors', 'kate spade', 'tumi', 'bottega'] },
  { id: 'HOME_DECOR', label: 'Home Decor', matchSlugs: ['HOME_DECOR'], preferredKeywords: ['urban ladder', 'home center', 'villeroy'] },
];

const SAVE_AGAIN_KEYWORDS = [
  'swiggy',
  'kalyan',
  'zomato',
  'nykaa',
  'amazon',
  'flipkart',
  'zepto',
  'myntra',
];

const POPULAR_PRIORITY_KEYWORDS = [
  'ikea',
  'zepto',
  'reliance digital',
  'district pass',
  'jio mart',
  'flipkart',
  'indriya',
  'amazon',
  'myntra',
  'zomato',
  'swiggy',
  'reliance smart',
  'starbucks',
  'fancode',
  'district',
  'ajio',
];

const DARK_BAND_BG = '#061221';
const DARK_HERO_BG = '#08182B';

/**
 * Daily Deal of the Day schedule (Sunday..Saturday) — update any slot or set
 * `DAILY_DEAL_OVERRIDE` to feature a specific brand for the day.
 */
const DAILY_DEAL_OVERRIDE: string | null = null;
const DAILY_DEAL_SCHEDULE: string[] = [
  'amazon',    // Sunday
  'flipkart',  // Monday
  'swiggy',    // Tuesday
  'myntra',    // Wednesday
  'zomato',    // Thursday
  'zepto',     // Friday
  'starbucks', // Saturday
];

function pickDailyDealBrand(brands: BrandItem[]): BrandItem | null {
  if (brands.length === 0) return null;
  const todayKeyword = DAILY_DEAL_OVERRIDE || DAILY_DEAL_SCHEDULE[new Date().getDay()];
  const orderedKeywords = [
    todayKeyword,
    'amazon',
    'flipkart',
    'starbucks',
    'apollo',
  ].filter(Boolean) as string[];
  for (const kw of orderedKeywords) {
    const match = brands.find((b) => b.title.toLowerCase().includes(kw.toLowerCase()));
    if (match) return match;
  }
  return [...brands].sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0))[0] || null;
}

const SHORTCUT_CARD_STYLE: Record<string, { bg: string; asset: any }> = {
  NEW_BRANDS: { bg: '#ECEAE6', asset: require('../../assets/images/cat-new-brands.jpg') },
  FOOD: { bg: '#EEEAE2', asset: require('../../assets/images/cat-food.jpg') },
  GROCERY: { bg: '#E6E8E2', asset: require('../../assets/images/cat-grocery.jpg') },
  ONE_STOP: { bg: '#EEECE9', asset: require('../../assets/images/cat-one-stop.jpg') },
  HOT_DEALS: { bg: '#EBE2DF', asset: require('../../assets/images/cat-hot-deals.jpg') },
  TRAVEL: { bg: '#E6E9EB', asset: require('../../assets/images/cat-travel.jpg') },
  HOTELS: { bg: '#EFECE5', asset: require('../../assets/images/cat-hotels.jpg') },
  FASHION: { bg: '#EBE6E5', asset: require('../../assets/images/cat-fashion.jpg') },
  BEAUTY: { bg: '#ECE6E7', asset: require('../../assets/images/cat-beauty.jpg') },
  GAMING: { bg: '#E6E5E9', asset: require('../../assets/images/cat-gaming.jpg') },
  WATCHES: { bg: '#EAE8E8', asset: require('../../assets/images/cat-watches.jpg') },
  JEWELLERY: { bg: '#F1EFE8', asset: require('../../assets/images/cat-jewellery.jpg') },
  ENTERTAINMENT: { bg: '#EFEBE4', asset: require('../../assets/images/cat-entertainment.jpg') },
  SOFTWARE: { bg: '#E6E8E8', asset: require('../../assets/images/cat-software.jpg') },
  LUXURY: { bg: '#F2F0ED', asset: require('../../assets/images/cat-luxury.jpg') },
  ELECTRONICS: { bg: '#E7E7E9', asset: require('../../assets/images/cat-electronics.jpg') },
  FURNISHING: { bg: '#EFECE7', asset: require('../../assets/images/cat-furnishing.jpg') },
  FITNESS: { bg: '#E5EAE4', asset: require('../../assets/images/cat-fitness.jpg') },
  ACCESSORIES: { bg: '#EDEAE7', asset: require('../../assets/images/cat-accessories.jpg') },
  KIDS: { bg: '#F3F1E9', asset: require('../../assets/images/cat-kids.jpg') },
  PHARMACY: { bg: '#E7ECEA', asset: require('../../assets/images/cat-pharmacy.jpg') },
  FOOTWARE: { bg: '#EEEAE5', asset: require('../../assets/images/cat-footwear.jpg') },
  OTT: { bg: '#ECE3E2', asset: require('../../assets/images/cat-ott.jpg') },
  EMERGING_BRANDS: { bg: '#E7ECEA', asset: require('../../assets/images/cat-emerging.jpg') },
  HAND_BAGS: { bg: '#EEEAE5', asset: require('../../assets/images/cat-handbags.jpg') },
  HOME_DECOR: { bg: '#EDE8E5', asset: require('../../assets/images/cat-homedecor.jpg') },
};

type FeedRowItem =
  | { type: 'overview_top'; id: string }
  | { type: 'spotlight_new'; id: string; brands: BrandItem[] }
  | { type: 'section_header'; id: string; title: string; subtitle?: string }
  | { type: 'grid_row'; id: string; items: BrandItem[]; columns: number }
  | { type: 'spotlight_hot'; id: string; brands: BrandItem[] }
  | { type: 'footer'; id: string };

function normalizeSlug(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
}

function getBrandImageUri(brand?: BrandItem | null): string | null {
  if (!brand) return null;
  const raw = brand.thumbnailUrl || brand.logoUrl || brand.iconImageUrl || '';
  if (!raw || typeof raw !== 'string') return null;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return null;
}

function mapApiBrand(b: any): BrandItem {
  const rawCategories: string[] = Array.isArray(b.category)
    ? b.category.filter(Boolean).map(String)
    : Array.isArray(b.categories)
      ? b.categories.filter(Boolean).map(String)
      : b.category
        ? [String(b.category)]
        : [];

  return {
    id: String(b.id),
    title: b.title || 'Brand Voucher',
    brandDescription: b.brandDescription || '',
    category: rawCategories[0] || '',
    categories: rawCategories,
    subCategory: b.subCategory || '',
    tags: Array.isArray(b.tags) ? b.tags : [],
    cardType: b.cardType || 'CARD_AND_PIN_NO_SECURED',
    redemptionType: b.redemptionType === 'OFFLINE' ? 'Offline' : 'Online',
    voucherExpiryInMonths: b.voucherExpiryInMonths || 12,
    logoUrl: b.logoUrl || b.thumbnailUrl || b.iconImageUrl,
    iconImageUrl: b.iconImageUrl,
    thumbnailUrl: b.thumbnailUrl,
    defaultDenomination: b.amountRestrictions?.minOrderAmount || b.defaultDenomination || 100,
    denominationType: b.denominationType,
    amountRestrictions: b.amountRestrictions,
    discountPercentage: Number(b.discountPercentage) || 0,
    termsAndConditions: Array.isArray(b.termsAndConditions) ? b.termsAndConditions : [],
    howToUseInstructions: b.howToUseInstructions || [],
    usageInstructions: b.usageInstructions,
    tncDetailed: b.tncDetailed,
  };
}

function brandMatchesCategory(brand: BrandItem, def: CategoryChipDef): boolean {
  if (def.id === 'ALL' || def.matchSlugs.length === 0) return true;
  const slugs = new Set<string>();
  if (brand.category) slugs.add(normalizeSlug(brand.category));
  if (brand.subCategory) slugs.add(normalizeSlug(brand.subCategory));
  if (Array.isArray(brand.categories)) {
    brand.categories.forEach((c) => slugs.add(normalizeSlug(c)));
  }

  for (const target of def.matchSlugs) {
    if (slugs.has(target)) return true;
  }

  // Only fall back to title matching for uncategorized brands (e.g. Zepto with empty category[])
  if (slugs.size > 0) return false;

  const titleLower = (brand.title || '').toLowerCase();
  if (def.id === 'GROCERY') return /\b(zepto|blinkit|bigbasket|jiomart|instamart)\b/.test(titleLower);
  if (def.id === 'FOOD') return /\b(swiggy|zomato|starbucks|domino|pizza|burger|eatsure)\b/.test(titleLower);
  if (def.id === 'FASHION') return /\b(myntra|ajio|westside|lifestyle|pantaloons)\b/.test(titleLower);
  if (def.id === 'BEAUTY') return /\b(nykaa|sephora|body shop|sugar|mamaearth)\b/.test(titleLower);
  if (def.id === 'TRAVEL') return /\b(makemytrip|uber|yatra|cleartrip|indigo|ixigo)\b/.test(titleLower);
  if (def.id === 'ENTERTAINMENT') return /\b(pvr|bookmyshow|district|sonyliv|hotstar)\b/.test(titleLower);
  if (def.id === 'JEWELLERY') return /\b(tanishq|kalyan|caratlane|bluestone|mia|indriya|joyalukkas)\b/.test(titleLower);
  return false;
}

function pickByKeywords(pool: BrandItem[], keywords: string[], excludeIds?: Set<string>): BrandItem | undefined {
  for (const kw of keywords) {
    const found = pool.find(
      (b) => (!excludeIds || !excludeIds.has(b.id)) && b.title.toLowerCase().includes(kw)
    );
    if (found) return found;
  }
  return undefined;
}

function getSecondsUntilMidnight(): number {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
}

const DealCountdownBoxes = memo(() => {
  const [remaining, setRemaining] = useState<number>(getSecondsUntilMidnight);

  useEffect(() => {
    const id = setInterval(() => {
      setRemaining(getSecondsUntilMidnight());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const hrs = String(Math.floor(remaining / 3600)).padStart(2, '0');
  const mins = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');

  return (
    <View style={styles.countdownRow}>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownText}>{hrs}</Text>
      </View>
      <Text style={styles.countdownColon}>:</Text>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownText}>{mins}</Text>
      </View>
      <Text style={styles.countdownColon}>:</Text>
      <View style={styles.countdownBox}>
        <Text style={styles.countdownText}>{secs}</Text>
      </View>
    </View>
  );
});

const StudioBrandCard = memo(
  ({
    brand,
    cardWidth,
    variant = 'light',
    onPress,
  }: {
    brand: BrandItem;
    cardWidth: number;
    variant?: 'light' | 'dark';
    onPress: (brand: BrandItem) => void;
  }) => {
    const imgUri = getBrandImageUri(brand);
    const isDark = variant === 'dark';

    return (
      <TouchableOpacity
        activeOpacity={0.84}
        onPress={() => onPress(brand)}
        style={[
          isDark ? styles.darkSpotlightCard : styles.lightGridCard,
          { width: cardWidth },
        ]}
      >
        <View
          style={[
            styles.brandArtWrap,
            {
              width: cardWidth,
              height: cardWidth,
              borderRadius: 16,
            },
          ]}
        >
          {imgUri ? (
            <ExpoImage
              source={{ uri: imgUri }}
              style={styles.brandArtImage}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
            />
          ) : (
            <LinearGradient
              colors={['#1E3A5F', '#0F2540']}
              style={styles.brandArtFallback}
            >
              <Text style={styles.brandArtInitials}>
                {(brand.title || 'CK').slice(0, 2).toUpperCase()}
              </Text>
            </LinearGradient>
          )}
        </View>

        <View style={styles.brandTextBlock}>
          <Text
            style={isDark ? styles.darkCardTitle : styles.lightCardTitle}
            numberOfLines={1}
          >
            {brand.title}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }
);

const CategoryShortcutCard = memo(
  ({
    def,
    previewUri,
    brandCount,
    tileWidth,
    onPress,
  }: {
    def: CategoryChipDef;
    previewUri: string | null;
    brandCount: number;
    tileWidth: number;
    onPress: () => void;
  }) => {
    const cfg = SHORTCUT_CARD_STYLE[def.id];
    return (
      <TouchableOpacity
        activeOpacity={0.86}
        onPress={onPress}
        style={[
          styles.shortcutTile,
          { width: tileWidth, backgroundColor: cfg?.bg || '#EFECE7' },
        ]}
      >
        {cfg ? (
          <ExpoImage
            source={cfg.asset}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="bottom center"
          />
        ) : previewUri ? (
          <ExpoImage
            source={{ uri: previewUri }}
            style={styles.shortcutFloatImg}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : null}

        <View style={styles.shortcutHeader}>
          <Text style={styles.shortcutTitle} numberOfLines={1} ellipsizeMode="tail">
            {def.label}
          </Text>
          <Text style={styles.shortcutSub} numberOfLines={1}>
            {brandCount > 0 ? `${brandCount} BRANDS` : 'EXPLORE'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }
);

export default function AllCouponCategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { realWidth } = usePhoneViewport();
  const [containerWidth, setContainerWidth] = useState<number>(0);

  const handleContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0) {
      setContainerWidth((prev) => (Math.abs(prev - w) >= 1 ? w : prev));
    }
  }, []);

  // On iOS, this screen is presented as a native transparentModal (outside PhoneViewportScaler's
  // scaled transform), so its actual layout width is `realWidth` rather than the virtual 440pt width.
  const effectiveWidth =
    containerWidth > 0
      ? containerWidth
      : Platform.OS === 'ios'
        ? Math.min(width, realWidth)
        : width;

  const [brands, setBrands] = useState<BrandItem[]>(() => getCachedHubbleBrands());
  const [loading, setLoading] = useState<boolean>(() => getCachedHubbleBrands().length === 0);
  const [activeDetailBrandId, setActiveDetailBrandId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [collapsibleHeight, setCollapsibleHeight] = useState<number>(122);
  const [isHeaderHidden, setIsHeaderHidden] = useState<boolean>(false);

  const searchInputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList<FeedRowItem>>(null);

  const collapsibleHeightRef = useRef<number>(122);
  const lastScrollYRef = useRef<number>(0);
  const accumDownRef = useRef<number>(0);
  const accumUpRef = useRef<number>(0);
  const isHiddenRef = useRef<boolean>(false);
  const lastToggleTimeRef = useRef<number>(0);
  const isSearchFocusedRef = useRef<boolean>(false);
  const searchQueryRef = useRef<string>('');

  const headerTranslateY = useSharedValue(0);
  const headerOpacity = useSharedValue(1);
  const shortcutScrollProgress = useSharedValue(0);

  const shortcutIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shortcutScrollProgress.value * 28 }],
  }));

  const handleShortcutScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      const maxScroll = Math.max(1, contentSize.width - layoutMeasurement.width);
      const ratio = Math.min(1, Math.max(0, contentOffset.x / maxScroll));
      shortcutScrollProgress.value = ratio;
    },
    [shortcutScrollProgress]
  );

  const setSearchBarVisible = useCallback(
    (visible: boolean) => {
      if (!visible && (isSearchFocusedRef.current || searchQueryRef.current.trim().length > 0)) {
        visible = true;
      }
      if (isHiddenRef.current === !visible) return;
      isHiddenRef.current = !visible;
      lastToggleTimeRef.current = Date.now();
      setIsHeaderHidden(!visible);

      headerTranslateY.value = withTiming(visible ? 0 : -collapsibleHeightRef.current, {
        duration: visible ? 220 : 210,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      });
      headerOpacity.value = withTiming(visible ? 1 : 0, {
        duration: visible ? 180 : 150,
      });
    },
    [headerTranslateY, headerOpacity]
  );

  const animatedSearchHeaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: headerOpacity.value,
  }));

  const handleCollapsibleLayout = useCallback((e: LayoutChangeEvent) => {
    const measured = Math.ceil(e.nativeEvent.layout.height);
    if (measured > 40 && Math.abs(measured - collapsibleHeightRef.current) > 2) {
      collapsibleHeightRef.current = measured;
      setCollapsibleHeight(measured);
      if (isHiddenRef.current) {
        headerTranslateY.value = -measured;
      }
    }
  }, [headerTranslateY]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentY = Math.max(0, event.nativeEvent?.contentOffset?.y ?? 0);
      const prevY = lastScrollYRef.current;
      const diff = currentY - prevY;
      lastScrollYRef.current = currentY;

      if (searchQueryRef.current.trim().length > 0 || isSearchFocusedRef.current) {
        accumDownRef.current = 0;
        accumUpRef.current = 0;
        if (isHiddenRef.current) setSearchBarVisible(true);
        return;
      }

      // Near very top: always keep search bar + categories visible
      if (currentY <= 18) {
        accumDownRef.current = 0;
        accumUpRef.current = 0;
        if (isHiddenRef.current) setSearchBarVisible(true);
        return;
      }

      // Ignore tiny top bounce transitions
      if (prevY <= 16 && currentY <= 34 && diff > 0) {
        return;
      }

      const elapsed = Date.now() - lastToggleTimeRef.current;
      const cooldown = elapsed < 220;

      if (diff < 0) {
        // User scrolled slightly upward (finger dragged down) -> show bar immediately
        accumDownRef.current = 0;
        accumUpRef.current += Math.abs(diff);
        if (accumUpRef.current >= 10 || diff <= -10) {
          if (isHiddenRef.current && (!cooldown || accumUpRef.current >= 26)) {
            setSearchBarVisible(true);
          }
        }
      } else if (diff > 0) {
        // User scrolling down the catalog -> tuck search bar upwards
        accumUpRef.current = 0;
        accumDownRef.current += diff;
        if (currentY > 36 && accumDownRef.current >= 18) {
          if (!isHiddenRef.current && (!cooldown || accumDownRef.current >= 42)) {
            setSearchBarVisible(false);
          }
        }
      }
    },
    [setSearchBarVisible]
  );

  useEffect(() => {
    searchQueryRef.current = searchQuery;
    if (searchQuery.trim().length > 0 && isHiddenRef.current) {
      setSearchBarVisible(true);
    }
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 160);
    return () => clearTimeout(t);
  }, [searchQuery, setSearchBarVisible]);

  useEffect(() => {
    let mounted = true;
    const cached = getCachedHubbleBrands();
    if (cached.length > 0) {
      setBrands(cached);
      setLoading(false);
    }

    (async () => {
      try {
        const res = await apiRequest('/hubble/brands?limit=1000', { timeoutMs: 25000 });
        if (!mounted) return;
        const list = res?.data?.brands || res?.data || res?.brands || [];
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map(mapApiBrand);
          setBrands(mapped);
          setCachedHubbleBrands(mapped);
        }
      } catch (err) {
        console.warn('[AllCouponCategories] Failed fetching brands:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleOpenBrand = useCallback((brand: BrandItem) => {
    Keyboard.dismiss();
    setActiveDetailBrandId(brand.id);
  }, []);

  // Responsive layout sizing for phones & tablets (based on actual rendered container width)
  const isTablet = effectiveWidth >= 768;
  const horizontalPad = isTablet ? 22 : 14;
  const numColumns = effectiveWidth >= 960 ? 5 : effectiveWidth >= 680 ? 4 : 3;
  const gridGap = isTablet ? 14 : 10;
  const innerWidth = Math.max(240, effectiveWidth - horizontalPad * 2);
  const lightCardWidth = Math.floor((innerWidth - gridGap * (numColumns - 1)) / numColumns);
  const darkSpotlightCols = effectiveWidth >= 680 ? 4 : 3;
  const darkSpotlightGap = isTablet ? 14 : 10;
  const darkCardWidth = Math.floor(
    (innerWidth - darkSpotlightGap * (darkSpotlightCols - 1)) / darkSpotlightCols
  );
  const shortcutTileWidth = Math.max(114, Math.min(144, Math.floor((innerWidth - 18) / 3.12)));

  // Compute live preview thumbnail & max discount per category chip
  const categoryStats = useMemo(() => {
    const map: Record<string, { count: number; maxDiscount: number; previewUri: string | null }> = {};
    for (const def of STUDIO_CATEGORIES) {
      const matched = def.id === 'ALL' ? brands : brands.filter((b) => brandMatchesCategory(b, def));
      let maxDiscount = 0;
      for (const b of matched) {
        if ((b.discountPercentage || 0) > maxDiscount) {
          maxDiscount = b.discountPercentage || 0;
        }
      }
      const preferred = pickByKeywords(matched, def.preferredKeywords) || matched[0];
      map[def.id] = {
        count: matched.length,
        maxDiscount,
        previewUri: getBrandImageUri(preferred),
      };
    }
    return map;
  }, [brands]);

  // Dynamic Overview Spotlight selections (derived cleanly from live Hubble catalog)
  const overviewShowcase = useMemo(() => {
    if (brands.length === 0) {
      return {
        dealBrand: null as BrandItem | null,
        saveAgainBrands: [] as BrandItem[],
        newlyLaunched: [] as BrandItem[],
        hotDeals: [] as BrandItem[],
        popularFirstBatch: [] as BrandItem[],
        remainingCatalog: [] as BrandItem[],
      };
    }

    const dealBrand = pickDailyDealBrand(brands);

    const saveAgainBrands: BrandItem[] = [];
    const saveIds = new Set<string>();
    for (const kw of SAVE_AGAIN_KEYWORDS) {
      const m = brands.find((b) => !saveIds.has(b.id) && b.title.toLowerCase().includes(kw));
      if (m) {
        saveAgainBrands.push(m);
        saveIds.add(m.id);
      }
    }
    for (const b of brands) {
      if (saveAgainBrands.length >= 6) break;
      if (!saveIds.has(b.id)) {
        saveAgainBrands.push(b);
        saveIds.add(b.id);
      }
    }

    const usedInSpotlights = new Set<string>();
    const newBrandPool = brands.filter((b) =>
      brandMatchesCategory(b, STUDIO_CATEGORIES[1])
    );
    const newlyLaunched: BrandItem[] = [];
    for (const kw of ['mia', 'nykaa', 'eatsure', 'starbucks', 'ikea', 'zepto']) {
      const m = (newBrandPool.length > 0 ? newBrandPool : brands).find(
        (b) => !usedInSpotlights.has(b.id) && b.title.toLowerCase().includes(kw)
      );
      if (m && newlyLaunched.length < darkSpotlightCols) {
        newlyLaunched.push(m);
        usedInSpotlights.add(m.id);
      }
    }
    for (const b of newBrandPool.length > 0 ? newBrandPool : brands) {
      if (newlyLaunched.length >= darkSpotlightCols) break;
      if (!usedInSpotlights.has(b.id)) {
        newlyLaunched.push(b);
        usedInSpotlights.add(b.id);
      }
    }

    const hotDealPool = brands
      .filter((b) => !usedInSpotlights.has(b.id) && ((b.discountPercentage || 0) >= 4 || (b.categories || []).includes('HOT_DEALS')))
      .sort((a, b) => (b.discountPercentage || 0) - (a.discountPercentage || 0));
    const hotDeals: BrandItem[] = [];
    for (const kw of ['sonyliv', 'healthify', 'makemytrip', 'starbucks', 'fancode', 'cleartrip']) {
      const m = brands.find(
        (b) => !usedInSpotlights.has(b.id) && b.title.toLowerCase().includes(kw)
      );
      if (m && hotDeals.length < darkSpotlightCols) {
        hotDeals.push(m);
        usedInSpotlights.add(m.id);
      }
    }
    for (const b of hotDealPool.length > 0 ? hotDealPool : brands) {
      if (hotDeals.length >= darkSpotlightCols) break;
      if (!usedInSpotlights.has(b.id)) {
        hotDeals.push(b);
        usedInSpotlights.add(b.id);
      }
    }

    // Order the grid smoothly so recognized flagship brands appear first, followed by ALL live brands
    const prioritized: BrandItem[] = [];
    const seenGridIds = new Set<string>();
    for (const kw of POPULAR_PRIORITY_KEYWORDS) {
      const m = brands.find(
        (b) => !seenGridIds.has(b.id) && b.title.toLowerCase().includes(kw)
      );
      if (m) {
        prioritized.push(m);
        seenGridIds.add(m.id);
      }
    }
    for (const b of brands) {
      if (!seenGridIds.has(b.id)) {
        prioritized.push(b);
        seenGridIds.add(b.id);
      }
    }

    const firstBatchSize = numColumns * 4; // 12 on 3-column phone
    const popularFirstBatch = prioritized.slice(0, firstBatchSize);
    const remainingCatalog = prioritized
      .slice(firstBatchSize)
      .sort((a, b) => a.title.localeCompare(b.title));

    return {
      dealBrand,
      saveAgainBrands,
      newlyLaunched,
      hotDeals,
      popularFirstBatch,
      remainingCatalog,
    };
  }, [brands, darkSpotlightCols, numColumns]);

  const activeCategoryDef = useMemo(
    () => STUDIO_CATEGORIES.find((c) => c.id === selectedCategory) || STUDIO_CATEGORIES[0],
    [selectedCategory]
  );

  // Filtered list for category / smart search views
  const { filteredBrands, isRelatedFallback } = useMemo(() => {
    const categoryPool =
      selectedCategory === 'ALL'
        ? [...brands].sort((a, b) => a.title.localeCompare(b.title))
        : brands
            .filter((b) => brandMatchesCategory(b, activeCategoryDef))
            .sort((a, b) => {
              const aPrimary = activeCategoryDef.matchSlugs.includes(normalizeSlug(a.category)) ? 0 : 1;
              const bPrimary = activeCategoryDef.matchSlugs.includes(normalizeSlug(b.category)) ? 0 : 1;
              if (aPrimary !== bPrimary) return aPrimary - bPrimary;
              return a.title.localeCompare(b.title);
            });

    if (!debouncedQuery.trim()) {
      return { filteredBrands: categoryPool, isRelatedFallback: false };
    }
    const { results, isRelatedFallback: isRelated } = smartSearchCoupons(brands, debouncedQuery);
    return { filteredBrands: results, isRelatedFallback: isRelated };
  }, [brands, selectedCategory, activeCategoryDef, debouncedQuery]);

  const isOverviewMode = !debouncedQuery.trim() && selectedCategory === 'ALL';

  // Flatten feed into virtualized rows for steady 60fps phone scrolling
  const feedRows = useMemo<FeedRowItem[]>(() => {
    if (brands.length === 0) return [];

    const chunkIntoRows = (items: BrandItem[], prefix: string): FeedRowItem[] => {
      const out: FeedRowItem[] = [];
      for (let i = 0; i < items.length; i += numColumns) {
        const slice = items.slice(i, i + numColumns);
        out.push({
          type: 'grid_row',
          id: `${prefix}_${i}`,
          items: slice,
          columns: numColumns,
        });
      }
      return out;
    };

    if (!isOverviewMode) {
      const rows: FeedRowItem[] = [
        {
          type: 'section_header',
          id: 'filtered_hdr',
          title: debouncedQuery.trim()
            ? isRelatedFallback
              ? 'Relatable coupons'
              : 'Search results'
            : activeCategoryDef.label,
          subtitle: `${filteredBrands.length} Brands`,
        },
        ...chunkIntoRows(filteredBrands, 'filtered'),
        { type: 'footer', id: 'footer' },
      ];
      return rows;
    }

    const rows: FeedRowItem[] = [];
    rows.push({ type: 'overview_top', id: 'overview_top' });

    if (overviewShowcase.newlyLaunched.length > 0) {
      rows.push({
        type: 'spotlight_new',
        id: 'spotlight_new',
        brands: overviewShowcase.newlyLaunched,
      });
    }

    if (overviewShowcase.popularFirstBatch.length > 0) {
      rows.push({
        type: 'section_header',
        id: 'popular_hdr',
        title: 'Popular brands',
        subtitle: `${brands.length} Brands`,
      });
      rows.push(...chunkIntoRows(overviewShowcase.popularFirstBatch, 'pop'));
    }

    if (overviewShowcase.hotDeals.length > 0) {
      rows.push({
        type: 'spotlight_hot',
        id: 'spotlight_hot',
        brands: overviewShowcase.hotDeals,
      });
    }

    if (overviewShowcase.remainingCatalog.length > 0) {
      rows.push({
        type: 'section_header',
        id: 'all_hdr',
        title: 'All rewards & vouchers',
        subtitle: `${overviewShowcase.remainingCatalog.length} more`,
      });
      rows.push(...chunkIntoRows(overviewShowcase.remainingCatalog, 'rest'));
    }

    rows.push({ type: 'footer', id: 'footer' });
    return rows;
  }, [
    brands.length,
    isOverviewMode,
    overviewShowcase,
    filteredBrands,
    numColumns,
    debouncedQuery,
    isRelatedFallback,
    activeCategoryDef.label,
  ]);

  const handleSelectCategory = useCallback(
    (catId: string) => {
      setSelectedCategory(catId);
      setSearchBarVisible(true);
      lastScrollYRef.current = 0;
      accumDownRef.current = 0;
      accumUpRef.current = 0;
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    },
    [setSearchBarVisible]
  );

  const scrollToPopularGrid = useCallback(() => {
    const idx = feedRows.findIndex((r) => r.id === 'popular_hdr');
    if (idx >= 0) {
      flatListRef.current?.scrollToIndex({ index: idx, animated: true });
    }
  }, [feedRows]);

  const renderOverviewTop = useCallback(() => {
    const { dealBrand } = overviewShowcase;
    const dealUri = getBrandImageUri(dealBrand);

    return (
      <View style={styles.overviewTopWrap}>
        {/* DEAL OF THE DAY Dark Navy Spotlight Card */}
        {dealBrand ? (
          <View style={[styles.dealSectionWrap, { paddingHorizontal: horizontalPad }]}>
            <Text style={styles.dealOverline}>DEAL OF THE DAY</Text>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => handleOpenBrand(dealBrand)}
              style={styles.dealCard}
            >
              <LinearGradient
                colors={['#153656', '#0A1E34']}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={styles.dealVoucherPreview}
              >
                <View style={styles.dealMiniArt}>
                  {dealUri ? (
                    <ExpoImage
                      source={{ uri: dealUri }}
                      style={styles.dealMiniImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ) : (
                    <CikkaIcon name="Gift" size={30} color="#60A5FA" />
                  )}
                </View>

                <Text style={styles.dealBrandLabel} numberOfLines={1}>
                  {dealBrand.title.toUpperCase()}
                </Text>
                <Text style={styles.dealDenomValue}>
                  ₹{dealBrand.defaultDenomination || 100}
                </Text>
              </LinearGradient>

              <Text style={styles.dealSaveCallout}>Instant digital voucher</Text>

              <View style={styles.dealBottomRow}>
                <DealCountdownBoxes />
                <View style={styles.dealCtaBtn}>
                  <Text style={styles.dealCtaText}>Get Now</Text>
                  <CikkaIcon name="ChevronRight" size={16} color="#FFFFFF" />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* "{count} brands available" + Horizontal Category Tiles */}
        <View style={styles.discountStripSection}>
          <View style={[styles.sectionHeaderRow, { paddingHorizontal: horizontalPad }]}>
            <Text style={styles.sectionTitleLight}>
              Explore {brands.length} brands
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={scrollToPopularGrid}
              style={styles.viewAllBtn}
            >
              <Text style={styles.viewAllText}>View all</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            onScroll={handleShortcutScroll}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.shortcutScrollContent,
              { paddingHorizontal: horizontalPad },
            ]}
          >
            {STUDIO_CATEGORIES.slice(1).map((def) => {
              const stats = categoryStats[def.id];
              return (
                <CategoryShortcutCard
                  key={def.id}
                  def={def}
                  previewUri={stats?.previewUri || null}
                  brandCount={stats?.count || 0}
                  tileWidth={shortcutTileWidth}
                  onPress={() => handleSelectCategory(def.id)}
                />
              );
            })}
          </ScrollView>

          {/* Horizontal pill scroll indicator */}
          <View style={styles.shortcutIndicatorTrack}>
            <Reanimated.View
              style={[styles.shortcutIndicatorThumb, shortcutIndicatorStyle]}
            />
          </View>
        </View>
      </View>
    );
  }, [
    overviewShowcase,
    horizontalPad,
    shortcutTileWidth,
    shortcutIndicatorStyle,
    handleShortcutScroll,
    brands.length,
    categoryStats,
    handleOpenBrand,
    scrollToPopularGrid,
    handleSelectCategory,
  ]);

  const renderSpotlightBand = useCallback(
    (title: string, badge: string | null, items: BrandItem[]) => (
      <View style={[styles.darkBandContainer, { paddingHorizontal: horizontalPad }]}>
        <View style={styles.darkBandHeader}>
          <Text style={styles.darkBandTitle}>
            {title}
            {badge ? ` ${badge}` : ''}
          </Text>
        </View>
        <View style={[styles.darkBandRow, { gap: darkSpotlightGap }]}>
          {items.map((brand) => (
            <StudioBrandCard
              key={brand.id}
              brand={brand}
              cardWidth={darkCardWidth}
              variant="dark"
              onPress={handleOpenBrand}
            />
          ))}
        </View>
      </View>
    ),
    [horizontalPad, darkSpotlightGap, darkCardWidth, handleOpenBrand]
  );

  const renderFeedItem = useCallback(
    ({ item }: { item: FeedRowItem }) => {
      switch (item.type) {
        case 'overview_top':
          return renderOverviewTop();
        case 'spotlight_new':
          return renderSpotlightBand('Newly launched brands', '✨', item.brands);
        case 'spotlight_hot':
          return renderSpotlightBand('Hot deals', null, item.brands);
        case 'section_header':
          return (
            <View style={[styles.gridSectionHdr, { paddingHorizontal: horizontalPad }]}>
              <Text style={styles.gridSectionTitle}>{item.title}</Text>
              {item.subtitle ? (
                <View style={styles.gridCountBadge}>
                  <Text style={styles.gridCountText}>{item.subtitle}</Text>
                </View>
              ) : null}
            </View>
          );
        case 'grid_row':
          return (
            <View
              style={[
                styles.gridRow,
                {
                  paddingHorizontal: horizontalPad,
                  gap: gridGap,
                },
              ]}
            >
              {item.items.map((brand) => (
                <StudioBrandCard
                  key={brand.id}
                  brand={brand}
                  cardWidth={lightCardWidth}
                  variant="light"
                  onPress={handleOpenBrand}
                />
              ))}
            </View>
          );
        case 'footer':
          return <View style={{ height: Math.max(insets.bottom, 20) + 24 }} />;
        default:
          return null;
      }
    },
    [
      renderOverviewTop,
      renderSpotlightBand,
      horizontalPad,
      gridGap,
      lightCardWidth,
      handleOpenBrand,
      insets.bottom,
    ]
  );

  const keyExtractor = useCallback((item: FeedRowItem) => item.id, []);

  return (
    <View style={styles.container} onLayout={handleContainerLayout}>
      {/* Background: Royal blue to soft periwinkle gradient */}
      <LinearGradient
        colors={['#1B2E63', '#233D82', '#3156A6', '#547DC4', '#8DAAD9', '#C5D3EB']}
        locations={[0, 0.2, 0.42, 0.66, 0.85, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Always-pinned Top Title Bar */}
      <LinearGradient
        colors={['#1B2E63', '#1F3570']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[
          styles.fixedTopBar,
          { paddingTop: Math.max(insets.top, 10) + 4, paddingHorizontal: horizontalPad },
        ]}
      >
        <View style={styles.topLeftGroup}>
          <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(42)}
            activeOpacity={0.75}
            onPress={() => router.back()}
            style={styles.backCircleBtn}
          >
            <CikkaIcon name="ArrowLeft" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Rewards</Text>
        </View>
      </LinearGradient>

      {/* Main Content + Collapsible Search/Category Bar Overlay */}
      <View style={styles.bodyWrap}>
        {loading && brands.length === 0 ? (
          <View style={[styles.loaderBox, { paddingTop: collapsibleHeight }]}>
            <ActivityIndicator size="large" color="#FFFFFF" />
            <Text style={styles.loaderText}>Loading live vouchers...</Text>
          </View>
        ) : !isOverviewMode && filteredBrands.length === 0 ? (
          <View style={[styles.emptyBox, { paddingTop: collapsibleHeight }]}>
            <CikkaIcon name="SearchX" size={40} color="rgba(255,255,255,0.85)" />
            <Text style={styles.emptyTitle}>No matching vouchers found</Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                setSearchQuery('');
                setDebouncedQuery('');
                setSelectedCategory('ALL');
                setSearchBarVisible(true);
              }}
              style={styles.resetBtn}
            >
              <Text style={styles.resetBtnText}>Show All Brands</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={feedRows}
            extraData={effectiveWidth}
            keyExtractor={keyExtractor}
            renderItem={renderFeedItem}
            contentContainerStyle={[
              styles.feedContent,
              { paddingTop: collapsibleHeight + 4 },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            scrollEventThrottle={16}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            removeClippedSubviews={Platform.OS !== 'web'}
            onScrollToIndexFailed={() => {
              flatListRef.current?.scrollToOffset({ offset: 480, animated: true });
            }}
          />
        )}

        {/* Dynamic Collapsible Search Bar + Category Pills */}
        <View
          pointerEvents={isHeaderHidden ? 'none' : 'box-none'}
          style={styles.collapsibleClipBox}
        >
          <Reanimated.View
            onLayout={handleCollapsibleLayout}
            style={[styles.collapsibleInner, animatedSearchHeaderStyle]}
          >
            <LinearGradient
              colors={['rgba(31, 53, 112, 0.98)', 'rgba(35, 61, 130, 0.94)', 'rgba(35, 61, 130, 0.0)']}
              locations={[0, 0.82, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Solid White Search Bar */}
            <View style={[styles.searchRowWrap, { paddingHorizontal: horizontalPad }]}>
              <View style={styles.searchPill}>
                <CikkaIcon name="Search" size={21} color="#475569" />
                <TextInput
                  ref={searchInputRef}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onFocus={() => {
                    isSearchFocusedRef.current = true;
                    setSearchBarVisible(true);
                  }}
                  onBlur={() => {
                    isSearchFocusedRef.current = false;
                  }}
                  placeholder="What do you want to save on?"
                  placeholderTextColor="#64748B"
                  style={styles.searchInput}
                  returnKeyType="search"
                  autoCorrect={false}
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity accessibilityLabel="Clear search"
                    onPress={() => {
                      setSearchQuery('');
                      setDebouncedQuery('');
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.clearBtn}
                  >
                    <CikkaIcon name="X" size={16} color="#64748B" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* Category Pills Strip */}
            <View style={styles.pillsBarRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.pillsScrollContent,
                  { paddingLeft: horizontalPad, paddingRight: horizontalPad },
                ]}
              >
                {STUDIO_CATEGORIES.map((def) => {
                  const isSelected = selectedCategory === def.id && !debouncedQuery.trim();
                  const thumbUri = categoryStats[def.id]?.previewUri || null;
                  return (
                    <TouchableOpacity
                      key={def.id}
                      activeOpacity={0.82}
                      onPress={() => handleSelectCategory(def.id)}
                      style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                    >
                      <Text
                        style={[
                          styles.categoryChipLabel,
                          isSelected && styles.categoryChipLabelActive,
                        ]}
                      >
                        {def.label}
                      </Text>
                      {thumbUri ? (
                        <ExpoImage
                          source={{ uri: thumbUri }}
                          style={styles.categoryChipThumb}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                        />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Related search fallback banner */}
            {debouncedQuery.trim().length > 0 && isRelatedFallback ? (
              <View style={[styles.relatedNoticeWrap, { paddingHorizontal: horizontalPad }]}>
                <View style={styles.relatedNoticeBanner}>
                  <CikkaIcon name="Sparkles" size={14} color="#0369A1" />
                  <Text style={styles.relatedNoticeText} numberOfLines={2}>
                    No exact coupon named "{debouncedQuery.trim()}": showing relatable brands you can use
                  </Text>
                </View>
              </View>
            ) : null}
          </Reanimated.View>
        </View>
      </View>

      {/* In-place voucher detail sheet (no RewardsScreen flash, returns directly here on close) */}
      <HubbleCouponsSection
        headlessDetailOnly
        initialBrandId={activeDetailBrandId}
        onDetailClose={() => setActiveDetailBrandId(undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1B2E63',
  },
  fixedTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    zIndex: 30,
  },
  bodyWrap: {
    flex: 1,
    position: 'relative',
  },
  collapsibleClipBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    zIndex: 20,
  },
  collapsibleInner: {
    paddingTop: 2,
    paddingBottom: 10,
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  searchRowWrap: {
    marginBottom: 12,
  },
  searchPill: {
    height: 52,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#0F172A',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  clearBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsBarRow: {
    position: 'relative',
    justifyContent: 'center',
    marginTop: 2,
  },
  pillsScrollContent: {
    gap: 10,
    alignItems: 'center',
    paddingVertical: 2,
  },
  categoryChip: {
    height: 44,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.93)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 5,
    gap: 9,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.98)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#3B82F6',
  },
  categoryChipLabel: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  categoryChipLabelActive: {
    color: '#FFFFFF',
  },
  categoryChipThumb: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
  },
  relatedNoticeWrap: {
    marginTop: 10,
  },
  relatedNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  relatedNoticeText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },

  feedContent: {
    paddingBottom: 8,
  },
  overviewTopWrap: {
    gap: 20,
    marginBottom: 18,
  },

  // DEAL OF THE DAY
  dealSectionWrap: {
    gap: 12,
  },
  dealOverline: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 3.2,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 4,
    textShadowColor: 'rgba(15, 23, 42, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  dealCard: {
    backgroundColor: DARK_HERO_BG,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    shadowColor: '#091A2C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 8,
  },
  dealVoucherPreview: {
    borderRadius: 18,
    paddingVertical: 26,
    paddingHorizontal: 18,
    minHeight: 204,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    position: 'relative',
  },
  dealMiniArt: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  dealMiniImg: {
    width: '100%',
    height: '100%',
  },
  dealBrandLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  dealDenomValue: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 4,
    textAlign: 'center',
  },
  dealSaveCallout: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 14,
  },
  dealBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    gap: 12,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countdownBox: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
    borderRadius: 9,
    minWidth: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F87171',
    fontVariant: ['tabular-nums'],
  },
  countdownColon: {
    fontSize: 15,
    fontWeight: '800',
    color: '#94A3B8',
  },
  dealCtaBtn: {
    flex: 1,
    maxWidth: 170,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  dealCtaText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Discount Strip
  discountStripSection: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleLight: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(15,23,42,0.18)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  viewAllText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shortcutScrollContent: {
    gap: 11,
  },
  shortcutTile: {
    width: 124,
    height: 158,
    backgroundColor: '#EFECE7',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  shortcutHeader: {
    paddingTop: 12,
    paddingHorizontal: 11,
    zIndex: 2,
  },
  shortcutTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  shortcutSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.35,
    marginTop: 2,
  },
  shortcutFloatImg: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    width: 92,
    height: 92,
  },
  shortcutIndicatorTrack: {
    width: 50,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.48)',
    alignSelf: 'center',
    marginTop: 2,
    overflow: 'hidden',
  },
  shortcutIndicatorThumb: {
    width: 22,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#0F172A',
  },

  // SAVE AGAIN Card
  saveAgainOuter: {},
  saveAgainCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 20,
    paddingVertical: 14,
    paddingLeft: 14,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 3,
  },
  saveAgainBadgeCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: '#E2E8F0',
  },
  saveAgainCircleIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveAgainText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 15,
  },
  saveAgainScroll: {
    gap: 14,
    paddingHorizontal: 8,
  },
  saveAgainBrandBtn: {
    alignItems: 'center',
    width: 62,
    gap: 5,
  },
  saveAgainLogoRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveAgainLogoImg: {
    width: '100%',
    height: '100%',
  },
  saveAgainFallbackText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  saveAgainBrandLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },

  // Dark Spotlight Bands (Newly launched brands / Hot deals)
  darkBandContainer: {
    backgroundColor: DARK_BAND_BG,
    paddingVertical: 20,
    marginBottom: 18,
  },
  darkBandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  darkBandTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  darkBandRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  darkSpotlightCard: {
    backgroundColor: 'transparent',
  },

  // 3-Column Light Cards on Sky-Blue
  gridSectionHdr: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 12,
  },
  gridSectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(15,23,42,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  gridCountBadge: {
    backgroundColor: 'rgba(255,255,255,0.26)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.48)',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  gridCountText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 12,
  },
  lightGridCard: {
    backgroundColor: 'transparent',
  },
  brandArtWrap: {
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  brandArtImage: {
    width: '100%',
    height: '100%',
  },
  brandArtFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandArtInitials: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  brandTextBlock: {
    paddingTop: 8,
    paddingHorizontal: 4,
    paddingBottom: 6,
    alignItems: 'center',
  },
  lightCardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  darkCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },

  // Footer
  footerWrap: {
    alignItems: 'center',
    paddingTop: 18,
  },
  poweredPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  poweredPrefix: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
  },
  poweredBrand: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },

  // Loading & Empty
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  resetBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  resetBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0284C7',
  },
});
