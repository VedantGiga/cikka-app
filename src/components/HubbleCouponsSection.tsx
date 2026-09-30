import React, { useState, useEffect, useRef } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { CikkaIcon } from './CikkaComponents';
import { apiRequest } from '../api/client';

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
  const [brands, setBrands] = useState<BrandItem[]>(INITIAL_FEATURED_BRANDS);
  const [loading, setLoading] = useState<boolean>(false);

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
  const [copiedField, setCopiedField] = useState<'card' | 'pin' | null>(null);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(height)).current;

  // Sync external search
  useEffect(() => {
    if (externalSearch !== undefined && externalSearch !== searchTerm) {
      setSearchTerm(externalSearch);
    }
  }, [externalSearch]);

  // Fetch live brands from Hubble REST API server-to-server
  useEffect(() => {
    fetchLiveBrands();
  }, [searchTerm, activeCategory]);

  const fetchLiveBrands = async () => {
    try {
      setLoading(true);
      const queryParam = searchTerm.trim() ? `&q=${encodeURIComponent(searchTerm.trim())}` : '';
      let categoryParam = '';
      if (activeCategory !== 'New Brands' && activeCategory !== 'Hot Deals') {
        categoryParam = `&category=${encodeURIComponent(activeCategory)}`;
      }

      const res = await apiRequest(`/hubble/brands?limit=50${queryParam}${categoryParam}`);
      if (res && res.data && Array.isArray(res.data)) {
        const mapped: BrandItem[] = res.data.map((b: any) => ({
          id: b.id,
          title: b.title || 'Brand Voucher',
          brandDescription: b.brandDescription || '',
          category: (Array.isArray(b.category) && b.category[0]) || 'GIFT CARD',
          subCategory: b.subCategory || 'GIFT CARD',
          cardType: b.cardType || 'CARD_AND_PIN_NO_SECURED',
          redemptionType: b.redemptionType === 'OFFLINE' ? 'Offline' : 'Online',
          voucherExpiryInMonths: b.voucherExpiryInMonths || 12,
          logoUrl: b.logoUrl || b.thumbnailUrl || b.iconImageUrl,
          iconImageUrl: b.iconImageUrl,
          thumbnailUrl: b.thumbnailUrl,
          defaultDenomination: 250,
          discountPercentage: b.discountPercentage || 0,
          termsAndConditions: b.termsAndConditions || [],
          howToUseInstructions: b.howToUseInstructions || [],
          usageInstructions: b.usageInstructions,
          tncDetailed: b.tncDetailed,
        }));

        // Exact Priority order matching photos:
        // 1. MakeMyTrip, 2. PlayStation, 3. Apple, 4. Swiggy, 5. Myntra, 6. Starbucks, 7. Amazon, 8. Zomato
        const priorityOrder = [
          'makemytrip',
          'playstation',
          'apple',
          'swiggy',
          'myntra',
          'starbucks',
          'amazon',
          'zomato',
        ];

        // Enrich live API brands with initial brand logos/instructions/terms if missing
        const finalBrands = mapped.map((b) => {
          const initMatch = INITIAL_FEATURED_BRANDS.find(
            (ib) =>
              ib.title.toLowerCase().includes(b.title.toLowerCase()) ||
              b.title.toLowerCase().includes(ib.title.toLowerCase())
          );
          if (initMatch) {
            return {
              ...b,
              logoUrl: b.logoUrl || initMatch.logoUrl,
              howToUseInstructions:
                Array.isArray(b.howToUseInstructions) && b.howToUseInstructions.length > 0
                  ? b.howToUseInstructions
                  : initMatch.howToUseInstructions,
              termsAndConditions:
                Array.isArray(b.termsAndConditions) && b.termsAndConditions.length > 0
                  ? b.termsAndConditions
                  : initMatch.termsAndConditions,
            };
          }
          return b;
        });

        // Ensure all featured brands are present
        INITIAL_FEATURED_BRANDS.forEach((initB) => {
          if (!finalBrands.some((b) => b.title.toLowerCase().includes(initB.title.toLowerCase()))) {
            finalBrands.push(initB);
          }
        });

        // Sort with strict priority
        finalBrands.sort((a, b) => {
          const aName = a.title.toLowerCase();
          const bName = b.title.toLowerCase();
          const aIndex = priorityOrder.findIndex((p) => aName.includes(p));
          const bIndex = priorityOrder.findIndex((p) => bName.includes(p));

          if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
          if (aIndex !== -1) return -1;
          if (bIndex !== -1) return 1;
          return 0;
        });

        setBrands(finalBrands);
      }
    } catch (err: any) {
      console.warn('[HubbleCoupons] Failed to fetch brands:', err.message);
    } finally {
      setLoading(false);
    }
  };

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
    setConfirmModalVisible(true);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 70, friction: 10, useNativeDriver: true }),
    ]).start();
  };

  const closeConfirmModal = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: height, duration: 200, useNativeDriver: true }),
    ]).start(() => setConfirmModalVisible(false));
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

    // In card: Photo covers the entire frame
    if (!isHero && resolvedPhotoUrl && !hasPhotoFailed) {
      return (
        <View style={styles.cardCoverPhotoContainer}>
          <Image
            source={{ uri: resolvedPhotoUrl }}
            style={styles.cardCoverPhoto}
            resizeMode="cover"
            onError={() => {
              if (brand.id) {
                setFailedLogos((prev) => ({ ...prev, [`photo_${brand.id}`]: true }));
              }
            }}
          />
          {/* Subtle gradient vignette to blend with dark card theme */}
          <LinearGradient
            colors={['rgba(0,0,0,0.05)', 'rgba(10, 8, 20, 0.65)']}
            style={StyleSheet.absoluteFill}
          />
          {/* Brand Logo overlay badge centered over the cover photo if a separate logo exists */}
          {resolvedLogoUrl && resolvedLogoUrl !== resolvedPhotoUrl ? (
            <View style={styles.cardLogoOverlayWrap}>
              <Image
                source={{ uri: resolvedLogoUrl }}
                style={styles.cardLogoOverlayImg}
                resizeMode="contain"
              />
            </View>
          ) : null}
        </View>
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

  // Category Label helper matching exact photo labels
  const getCategoryLabel = (brand: BrandItem) => {
    const titleLower = brand.title.toLowerCase();
    if (titleLower.includes('makemytrip') || titleLower.includes('mmt')) return 'TRAVEL';
    if (titleLower.includes('playstation')) return 'GAMING';
    if (titleLower.includes('apple')) return 'GIFT CARD';
    if (titleLower.includes('swiggy')) return 'FOOD & DINING';
    if (titleLower.includes('myntra')) return 'FASHION';
    if (titleLower.includes('starbucks')) return 'BEVERAGES';
    if (titleLower.includes('amazon')) return 'GIFT CARD';
    if (titleLower.includes('zomato')) return 'FOOD & DINING';
    return brand.category.toUpperCase();
  };

  // Calculate points (₹250 = 1,625 CI Pts, strikethrough 1,875 CI Pts)
  const calculatedPts = Math.round(denomination * 6.5);
  const originalPts = Math.round(denomination * 7.5);

  // Group brands into chunks of 2 for strict, unbreakable two-column layout
  const chunkedBrands: BrandItem[][] = [];
  for (let i = 0; i < brands.length; i += 2) {
    chunkedBrands.push(brands.slice(i, i + 2));
  }

  return (
    <View style={styles.container}>
      {/* 1. Search Bar matching Photo */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <CikkaIcon name="Search" size={17} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholder={ROTATING_PLACEHOLDERS[placeholderIndex]}
            placeholderTextColor="#6B7280"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity onPress={() => setSearchTerm('')} style={styles.clearBtn}>
              <CikkaIcon name="X" size={14} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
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
                onPress={() => setActiveCategory(cat)}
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

      {/* 3. Strict Two-Column Grid matching Photo */}
      <ScrollView
        contentContainerStyle={styles.gridScrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading && brands.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8B5CF6" />
            <Text style={styles.loadingSub}>Loading verified gift card brands...</Text>
          </View>
        ) : brands.length === 0 ? (
          <View style={styles.emptyContainer}>
            <CikkaIcon name="Gift" size={40} color="#6B7280" />
            <Text style={styles.emptyText}>No brands found matching "{searchTerm}"</Text>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setSearchTerm('');
                setActiveCategory('New Brands');
              }}
            >
              <Text style={styles.resetBtnText}>View All Brands</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {chunkedBrands.map((row, rowIdx) => (
              <View key={rowIdx} style={styles.gridRow}>
                {row.map((brand) => {
                  const categoryLabel = getCategoryLabel(brand);

                  return (
                    <View key={brand.id} style={styles.brandCard}>
                      {/* Top Brand Logo Area */}
                      <TouchableOpacity
                        style={styles.cardTopArea}
                        activeOpacity={0.9}
                        onPress={() => handleSelectBrand(brand)}
                      >
                        {renderBrandLogo(brand)}
                      </TouchableOpacity>

                      {/* Bottom Info & Redeem Button */}
                      <View style={styles.cardBottomArea}>
                        <Text style={styles.cardCategoryLabel} numberOfLines={1}>
                          {categoryLabel}
                        </Text>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {brand.title}
                        </Text>

                        <TouchableOpacity
                          style={styles.redeemBtn}
                          activeOpacity={0.85}
                          onPress={() => handleSelectBrand(brand)}
                        >
                          <Text style={styles.redeemBtnText}>Redeem</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
                {row.length === 1 && (
                  <View style={[styles.brandCard, { opacity: 0, borderWidth: 0 }]} />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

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
                  onPress={() => setShowDenomPicker(!showDenomPicker)}
                >
                  <Text style={styles.heroAmountText}>₹{denomination.toLocaleString()}</Text>
                  <View style={styles.heroEditPencilWrap}>
                    <CikkaIcon name="Edit2" size={13} color="#D1D5DB" />
                  </View>
                </TouchableOpacity>

                {/* Denomination quick toggle popout */}
                {showDenomPicker && (
                  <View style={styles.denomPickerWrap}>
                    <Text style={styles.denomPickerTitle}>Select Gift Card Value:</Text>
                    <View style={styles.denomPillRow}>
                      {[100, 250, 500, 1000, 2000].map((amt) => (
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
                            ₹{amt}
                          </Text>
                        </TouchableOpacity>
                      ))}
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
                  onPress={() => setInfoModalType('redeem')}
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
                  onPress={() => setInfoModalType('terms')}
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
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnim }]}>
            <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeConfirmModal}
            />
          </Animated.View>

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
                  onPress={() => setInfoModalType('redeem')}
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
                  onPress={() => setInfoModalType('terms')}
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
                  onPress={() => onNavigate?.('help-support')}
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
      {/* 7. INFO BOTTOM SHEET MODAL (How to redeem / Terms) matching Image 2 */}
      {/* ========================================================================= */}
      <Modal visible={infoModalType !== 'none'} transparent animationType="fade">
        <View style={styles.bottomSheetOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setInfoModalType('none')}
          />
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
                onPress={() => setInfoModalType('none')}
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
  clearBtn: {
    padding: 4,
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

  // Two-Column Grid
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
    marginBottom: 12,
  },
  brandCard: {
    flex: 1,
    backgroundColor: '#14121F',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    overflow: 'hidden',
  },
  cardTopArea: {
    height: 140,
    backgroundColor: '#161424',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  cardBottomArea: {
    padding: 14,
  },
  cardCategoryLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8E8A9F',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  redeemBtn: {
    backgroundColor: '#8B5CF6',
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redeemBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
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
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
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
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    padding: 24,
    alignItems: 'center',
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
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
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
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  infoSheetCard: {
    backgroundColor: '#13111F',
    width: '100%',
    maxWidth: 480,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
