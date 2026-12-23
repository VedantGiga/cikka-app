import { getAppVersionLabel } from '@/utils/appVersion';
import Reanimated, {
  Easing as ReanimatedEasing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { BillpayHistoryItem, getBillpayHistory } from '@/api/billpay';
import { apiRequest, getActiveBaseUrl, getAuthToken, isApiError } from '@/api/client';
import { getProfileCompletion, ProfileCompletionStatus } from '@/api/profileCompletion';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import LegalTermsModal from '@/components/common/LegalTermsModal';
import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { HeadlessSetuReceiptDownloader } from '@/components/pay/HeadlessSetuReceiptDownloader';
import { HeadlessSetuTransactionsSync } from '@/components/pay/HeadlessSetuTransactionsSync';
import { ReferralInviteModal } from '@/components/ReferralInviteModal';
import { getBankOrBillerLogo } from '@/constants/billerLogos';
import { useAddress } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';

import { downloadMonthlyStatementPdf } from '@/utils/monthlyStatementPdf';
import { useCards } from '@/context/CardContext';
import { useNotifications } from '@/context/NotificationContext';
import { useWallet } from '@/context/WalletContext';
import { consumePendingAddressReturn } from '@/utils/addressScreenEvents';
import '@/utils/applyGlobalFont';
import { subscribeBillpayClosed } from '@/utils/billpayEvents';
import { copyToClipboard } from '@/utils/clipboard';
import { formatReceiptDateTime, parseFlexibleDate } from '@/utils/dateFormat';
import { getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import {
  APP_STORE_IOS_URL,
  buildReferralInviteUrl,
  buildReferralShareMessage,
  PLAY_STORE_ANDROID_URI,
  PLAY_STORE_WEB_URL,
} from '@/utils/shareLinks';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { cardArtForSavedCard } from '@/utils/cardBin';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  Linking,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import ViewShot, { captureRef } from 'react-native-view-shot';
import AddAddressScreen, { AddAddressScreenData } from './AddAddressScreen';
import PaymentHistoryScreen from './PaymentHistoryScreen';
import SavedAddressesScreen, { SavedAddressItem } from './SavedAddressesScreen';
import SupportConciergeScreen from './SupportConciergeScreen';

import { hitSlopFor } from '@/constants/touch';
const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);
const CARD_GAP = 14;

export interface ProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  isActive?: boolean;
  data?: any;
}

interface SavedCardItem {
  id: string;
  name: string;
  last: string;
  used: string;
  balance: string;
  dueText: string;
  color: string;
  network: 'visa' | 'mastercard' | 'rupay' | 'amex' | 'diners' | 'unknown';
  cardholder: string;
}

interface DeliveryAddressItem {
  id: string;
  tag: 'HOME' | 'OFFICE' | 'OTHER';
  tagLabel: string;
  isDefault: boolean;
  name: string;
  phone: string;
  flatNo: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
}

interface UserOrderItem {
  id: string;
  /** Live Cikka Mall order (GET /user/orders/my-orders): Order.id and total */
  internalId?: string;
  totalAmount?: number;
  isLive?: boolean;
  /** Raw backend Order.status (PENDING | PACKED | SHIPPED | ...). Cancellable only before dispatch. */
  backendStatus?: string;
  type?: 'PRODUCT' | 'PAYMENT' | 'REWARD';
  title: string;
  brand: string;
  variant: string;
  image: string;
  price: string;
  cashPaid: string;
  date: string;
  deliveredDate?: string;
  returnWindowEnded?: boolean;
  returnWindowEndsAt?: string | null;
  /** Policy label from the server, e.g. "7-day return", "Non-returnable". */
  returnPolicy?: string;
  returnedSummary?: { returnedQty: number; totalQty: number };
  exchangesLeft?: number;
  /** Server-driven action flags (undefined when the backend did not send them). */
  canCancel?: boolean;
  canReturn?: boolean;
  canReportDamage?: boolean;
  canExchange?: boolean;
  /** Free re-dispatch created by an approved damage claim. */
  isReplacement?: boolean;
  /** Latest damage claim on this order (backend: isDamageClaim/resolution/...). */
  damageClaim?: { resolution?: 'REPLACEMENT' | 'REFUND'; status?: string; replacementOrderId?: string; slaDueAt?: string } | null;
  /** Line items from GET /user/orders/my-orders. */
  items?: {
    id?: string;
    productId: string;
    variantId?: string;
    name: string;
    quantity: number;
    returnedQty?: number;
    returnableQty?: number;
    hasActiveReturn?: boolean;
    canReturn?: boolean;
    canExchange?: boolean;
    returnWindowEnded?: boolean;
    returnPolicy?: string;
  }[];
  status: 'IN_TRANSIT' | 'DELIVERED' | 'EXCHANGE_IN_PROGRESS' | 'CANCELLED' | 'SUCCESS';
  statusText: string;
  statusSubtext: string;
  rewardWithdrawn: boolean;
  courier: string;
  trackingNumber?: string | null;
  shipwayOrderId?: string | null;
  shipwayShipmentId?: string | null;
  shippingLabelUrl?: string | null;
  rating?: number;
  reviewText?: string;
  exchangeAddress?: string;
  /** Delivery address saved on the order at checkout */
  shippingAddress?: string | null;
  trackingHistory?: { step: string; date: string; done: boolean; current?: boolean }[];
  // Payment specific fields:
  paymentAmount?: string;
  paymentBank?: string;
  pointsEarned?: string;
  txRef?: string;
  // Reward specific fields:
  withdrawalDestination?: string;
}

const ProfileToastContext = React.createContext<{
  toastMsg: string | null;
}>({
  toastMsg: null,
});

function SmoothDrawerModal({
  visible,
  onClose,
  children,
  containerStyle,
  toastMsg: propToastMsg,
  instantHide = false,
  floating = false,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  toastMsg?: string | null;
  instantHide?: boolean;
  floating?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height: sheetWinHeight } = useWindowDimensions();
  const SCREEN_HEIGHT = Math.min(sheetWinHeight || 844, 900);
  const context = useContext(ProfileToastContext);
  const toastMsg = propToastMsg !== undefined ? propToastMsg : context?.toastMsg;
  const backdropOpacity = useSharedValue(0);
  const sheetY = useSharedValue(SCREEN_HEIGHT || 750);
  const keyboardShiftY = useSharedValue(0);
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    // Only listen while open — ~15 drawers are mounted on this screen.
    if (!visible) return;
    const handleKeyboardShow = (e: any) => {
      const h = e?.endCoordinates?.height || 260;
      const duration = Platform.OS === 'ios' ? (e?.duration || 250) : 160;
      keyboardShiftY.value = withTiming(h, {
        duration,
        easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
      });
    };

    const handleKeyboardHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? (e?.duration || 200) : 120;
      keyboardShiftY.value = withTiming(0, {
        duration,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      });
    };

    const showSubWill = Keyboard.addListener('keyboardWillShow', handleKeyboardShow);
    const showSubDid = Keyboard.addListener('keyboardDidShow', handleKeyboardShow);
    const hideSubWill = Keyboard.addListener('keyboardWillHide', handleKeyboardHide);
    const hideSubDid = Keyboard.addListener('keyboardDidHide', handleKeyboardHide);

    return () => {
      showSubWill.remove();
      showSubDid.remove();
      hideSubWill.remove();
      hideSubDid.remove();
    };
  }, [visible, keyboardShiftY]);

  const finishClose = () => {
    setRendered(false);
  };

  useEffect(() => {
    const startY = SCREEN_HEIGHT || 750;
    if (visible) {
      setRendered(true);
      sheetY.value = startY;
      keyboardShiftY.value = 0;
      backdropOpacity.value = 0;
      // Start on the next frame on the UI thread so mounting the drawer never drops frames.
      const raf = requestAnimationFrame(() => {
        backdropOpacity.value = withTiming(1, {
          duration: 210,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        });
        sheetY.value = withTiming(0, {
          duration: 230,
          easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
        });
      });
      return () => {
        cancelAnimationFrame(raf);
      };
    } else if (rendered) {
      if (instantHide) {
        backdropOpacity.value = 0;
        sheetY.value = startY;
        setRendered(false);
        return;
      }
      backdropOpacity.value = withTiming(0, {
        duration: 160,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      });
      sheetY.value = withTiming(
        startY,
        {
          duration: 190,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        },
        (finished) => {
          if (finished) runOnJS(finishClose)();
        }
      );
    }
  }, [visible, instantHide, rendered, SCREEN_HEIGHT, backdropOpacity, sheetY, keyboardShiftY]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetY.value - keyboardShiftY.value }],
  }));

  if (!visible && !rendered) return null;

  return (
    <View
      style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]}
      pointerEvents="auto"
    >
      <View
        style={[
          styles.modalOverlay,
          floating && {
            paddingHorizontal: 14,
            paddingBottom: Math.max(insets.bottom + 8, 16),
          },
        ]}
      >
        {/* 100% UI-Thread Reanimated Backdrop Scrim */}
        <Reanimated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: Platform.OS === 'android' ? 'rgba(0, 0, 0, 0.42)' : 'rgba(0, 0, 0, 0.22)' },
            backdropAnimatedStyle,
          ]}
        >
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        </Reanimated.View>

        {/* Bottom Sheet Popup Container (Slides smoothly on UI thread at 60/120fps) */}
        <Reanimated.View
          style={[
            styles.bottomSheetContainer,
            floating && styles.floatingSheetContainer,
            { width: '100%' },
            containerStyle,
            {
              paddingBottom: floating
                ? 20
                : Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 28),
            },
            sheetAnimatedStyle,
          ]}
        >
          {children}
        </Reanimated.View>

        {/* Modal Toast Banner (Rendered crisp & unblurred above the blur backdrop and sheet) */}
        {toastMsg && (
          <View
            style={[
              styles.modalToastBanner,
              { top: insets.top > 0 ? insets.top + 18 : (Platform.OS === 'android' ? 44 : 50) },
            ]}
            pointerEvents="none"
          >
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function ProfileScreen({ onNavigate, onBack, isActive = true, data }: ProfileScreenProps) {
  // Complete-profile banner status (refreshed whenever the Profile tab comes into view).
  const [profileCompletion, setProfileCompletion] = useState<ProfileCompletionStatus | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!isActive) return;
      getProfileCompletion().then(setProfileCompletion).catch(() => { });
    }, [isActive])
  );
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const SCREEN_WIDTH = Math.min(winWidth || 390, 440);
  const SCREEN_HEIGHT = Math.min(winHeight || 844, 900);
  const CARD_WIDTH = Math.min(Math.max(SCREEN_WIDTH - 76, 224), 292);
  const CARD_HEIGHT = Math.min(420, Math.round(Math.max(300, winHeight * 0.50)));
  const CARD_SNAP_INTERVAL = CARD_WIDTH + CARD_GAP;
  const router = useRouter();
  const { user, token, updateUserProfile, logout, refreshUser } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { wallet, claimAppRatingReward, refreshWallet } = useWallet();
  const appRatingClaimed = wallet.appRatingClaimed;
  const activeUserIdRef = useRef<string | null>(token && user?.id ? user.id : null);
  activeUserIdRef.current = token && user?.id ? user.id : null;

  const toProperTitleCase = (name?: string): string => {
    if (!name) {
      return 'Cikka Member';
    }
    return name
      .trim()
      .split(/\s+/)
      .map((part) => {
        if (!part) return '';
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      })
      .join(' ');
  };

  const formatDisplayPhone = (rawPhone?: string): string => {
    if (!rawPhone) return '+91 98765 43210';
    const digits = rawPhone.replace(/\D/g, '').slice(-10);
    if (digits.length === 10) {
      return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    }
    const clean = rawPhone.replace(/^\+91\s*(\+91)?\s*/, '+91 ');
    return clean;
  };

  const cleanShippingSubtext = (subtext?: string): string => {
    if (!subtext) return '';
    let cleaned = subtext
      .replace(/Dispatched\s+via\s+[^()\n\r]+?\s*\((?:Est:?|Est\.?)\s*([^)]+)\)/gi, 'Estimated Delivery: $1')
      .replace(/Dispatched\s+via\s+[^()\n\r]+/gi, 'Order Dispatched')
      .replace(/Packed\s*&\s*Handed\s+to\s+[^()\n\r]+/gi, 'Packed & Dispatched')
      .replace(/Handed\s+to\s+[^()\n\r]+/gi, 'Dispatched')
      .replace(/\b(BlueDart|Delhivery|DTDC|FedEx|Ecom Express|Shadowfax|Xpressbees|India Post)(\s+Express)?\b/gi, '')
      .replace(/\s*\/\s*/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    cleaned = cleaned.replace(/^\(?(?:Est:?|Est\.?)\s*([^)]+)\)?/i, 'Estimated Delivery: $1');
    return cleaned || subtext;
  };

  const cleanCourierDisplay = (courier?: string): string => {
    if (!courier) return 'Standard Delivery';
    let cleaned = courier
      .replace(/\b(BlueDart|Delhivery|DTDC|FedEx|Ecom Express|Shadowfax|Xpressbees|India Post)(\s+Express)?\b/gi, '')
      .replace(/\s*\/\s*/g, ' ')
      .replace(/Courier partner/gi, '')
      .replace(/\s*\(?0\.5kg\)?/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!cleaned || cleaned === '3PL') {
      return 'Standard Delivery';
    }
    cleaned = cleaned.replace(/^\((.*)\)$/, '$1').trim();
    return cleaned || 'Standard Delivery';
  };

  const userName = toProperTitleCase(user?.name);
  const userPhone = formatDisplayPhone(user?.phone);
  // Only ever show the user's REAL code from the server. The old made-up fallbacks
  // (CIKKA-<NAME>, CIKKA-<id>) don't exist in the database, so friends using them got nothing.
  const referralCode = useMemo(
    () => String((user as any)?.referralCode || '').trim().toUpperCase(),
    [user],
  );
  // Older sessions may not have the code cached yet — fetch it once from /user-auth/me.
  useEffect(() => {
    if (token && user?.id && !referralCode) {
      refreshUser().catch(() => { });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id, referralCode]);
  const referralInviteUrl = buildReferralInviteUrl(referralCode);
  const referralInviteDisplay = referralInviteUrl.replace(/^https?:\/\//, '');

  // User-scoped storage key ensuring each user has their own unique profile photo
  const userStorageKey = user?.id
    ? `@cikka_user_profile_pic_${user.id}`
    : user?.phone
      ? `@cikka_user_profile_pic_${user.phone.replace(/\D/g, '')}`
      : null;

  // Profile photo state (persisted per-user with 2MB limit validation)
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoSheetVisible, setPhotoSheetVisible] = useState(false);
  const [cardToRemove, setCardToRemove] = useState<{ id: string; name: string } | null>(null);
  const [addressToRemove, setAddressToRemove] = useState<{ id: string; name?: string; tag?: string } | null>(null);
  const [deletingAddress, setDeletingAddress] = useState(false);
  const [confirmSignOutVisible, setConfirmSignOutVisible] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Load user-specific profile photo whenever active user session changes
  useEffect(() => {
    let isMounted = true;
    (async () => {
      // 1. If active user profile already has profilePic from backend DB, use it
      if (user?.profilePic) {
        if (isMounted) setPhotoUri(user.profilePic);
        return;
      }
      // 2. Otherwise load user's private local storage photo
      if (userStorageKey) {
        try {
          const savedPic = await AsyncStorage.getItem(userStorageKey);
          if (isMounted) {
            setPhotoUri(savedPic || null);
          }
        } catch {
          if (isMounted) setPhotoUri(null);
        }
      } else {
        if (isMounted) setPhotoUri(null);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [userStorageKey, user?.profilePic]);

  const saveUserPhoto = async (newUri: string | null) => {
    setPhotoUri(newUri);
    if (userStorageKey) {
      if (newUri) {
        await AsyncStorage.setItem(userStorageKey, newUri).catch(() => { });
      } else {
        await AsyncStorage.removeItem(userStorageKey).catch(() => { });
      }
    }
    // Clean up any old global un-scoped key
    await AsyncStorage.removeItem('@cikka_user_profile_pic').catch(() => { });
    await updateUserProfile({ profilePic: newUri });
    setPhotoSheetVisible(false);
  };

  const handlePickFromGallery = async () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          showToast('⚠️ Image limit exceeded (Max 2MB allowed)');
          return;
        }
        const reader = new FileReader();
        reader.onload = async (event) => {
          const base64Uri = event.target?.result as string;
          await saveUserPhoto(base64Uri);
        };
        reader.readAsDataURL(file);
      };
      input.click();
      return;
    }

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('⚠️ Storage / Photos permission required');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
          showToast('⚠️ Image limit exceeded (Max 2MB allowed)');
          return;
        }
        const finalUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        await saveUserPhoto(finalUri);
      }
    } catch (err) {
      showToast('⚠️ Could not open storage/gallery');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showToast('⚠️ Camera permission required');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        const finalUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        await saveUserPhoto(finalUri);
      }
    } catch (err) {
      showToast('⚠️ Could not open camera');
    }
  };

  const handleRemoveProfileImage = async () => {
    await saveUserPhoto(null);
  };

  // Saved Cards State (Synchronized with global CardContext - only cards added by user, zero hardcoded cards)
  const { cards, removeCard } = useCards();

  const displayCards: SavedCardItem[] =
    (cards || []).map((c) => ({
      id: c.id,
      name: (c.bankName || c.name || 'CREDIT CARD').toUpperCase(),
      last: c.last4 || '••••',
      used: c.used || '0',
      balance: c.balance || c.dueAmount || '₹0.00',
      dueText: c.dueText || 'Due upcoming',
      color: (c.gradient && c.gradient[0]) || c.color || '#093a74',
      network: (c.network as any) || 'mastercard',
      cardholder: c.cardholder || (user?.name ? user.name.toUpperCase() : 'CIKKA MEMBER'),
      artId: cardArtForSavedCard(c),
    } as SavedCardItem & { artId?: string }));

  // Delivery Addresses State
  const {
    addresses: savedAddressesRaw,
    deleteAddress: contextDeleteAddress,
    setDefaultAddress: contextSetDefaultAddress,
    refreshAddresses,
  } = useAddress();

  const savedAddresses: DeliveryAddressItem[] = useMemo(() => {
    return savedAddressesRaw.map((a) => ({
      id: a.id,
      tag: (a.tag || 'HOME') as 'HOME' | 'OFFICE' | 'OTHER',
      tagLabel: a.tagLabel || (a.tag === 'OFFICE' ? 'Office' : a.tag === 'OTHER' ? 'Other' : 'Home'),
      isDefault: a.isDefault,
      name: a.name || 'User',
      phone: a.phone || '',
      flatNo: a.flatNo || a.houseNo || '',
      street: a.street || '',
      city: a.city || '',
      state: a.state || '',
      pincode: a.pincode || '',
    }));
  }, [savedAddressesRaw]);




  // Live Cikka Mall & Rewards Store Orders State
  const [userOrders, setUserOrders] = useState<UserOrderItem[]>([]);

  // Modal / Drawer Active States
  const [activeDrawer, setActiveDrawer] = useState<
    | 'none'
    | 'cards'
    | 'bankAccounts'
    | 'statements'
    | 'orders'
    | 'referrals'
    | 'detail'
    | 'emailStatement'
    | 'statementDispatched'
    | 'trackOrder'
    | 'exchangeOrder'
    | 'returnOrder'
    | 'cancelOrder'
    | 'rateOrder'
    | 'rateCikka'
    | 'editExchangeAddress'
    | 'rewardLockInfo'
  >(() => (data?.openDrawer && data.openDrawer !== 'statements' && data.openDrawer !== 'support' && data.openDrawer !== 'addresses' ? data.openDrawer : 'none'));

  useEffect(() => {
    if (data?.openDrawer === 'statements') {
      openStatementsPage(data?.from === 'home' || data?.from === 'pay');
    } else if (data?.openDrawer === 'support') {
      openSupportPage();
    } else if (data?.openDrawer === 'addresses') {
      openAddressesPage();
    } else if (data?.openDrawer) {
      setActiveDrawer(data.openDrawer);
    }
  }, [data?.openDrawer]);

  // Sub-states
  const [orderFilterTab, setOrderFilterTab] = useState<'all' | 'transit' | 'delivered'>('all');
  const [stmtFilterCategory, setStmtFilterCategory] = useState<'all' | 'monthly' | 'card' | 'annual'>('all');
  const [autoEmailStmt, setAutoEmailStmt] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<UserOrderItem | null>(null);
  const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(null);
  const ordersScrollRef = useRef<ScrollView>(null);
  const orderCardYRef = useRef<Record<string, number>>({});
  const [starRating, setStarRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [cancelReason, setCancelReason] = useState('mistake');
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [cancelOrderError, setCancelOrderError] = useState<string | null>(null);
  const [exchangeCause, setExchangeCause] = useState('SIZE');
  const [returnReason, setReturnReason] = useState('QUALITY');
  const [damagePhotos, setDamagePhotos] = useState<{ uri: string; url?: string; uploading?: boolean; failed?: boolean }[]>([]);
  const [damageResolution, setDamageResolution] = useState<'REPLACEMENT' | 'REFUND' | null>(null);
  const isDamageFlow = returnReason === 'DAMAGED';
  const uploadDamagePhoto = useCallback(async (uri: string) => {
    setDamagePhotos((p) => p.map((x) => (x.uri === uri ? { ...x, uploading: true, failed: false } : x)));
    try {
      const formData = new FormData();
      const ext = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
      formData.append('file', {
        uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
        name: `damage_${Date.now()}.${ext}`,
        type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
      } as any);
      const res = await fetch(`${getActiveBaseUrl()}/uploads/media?folder=returns`, {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json', ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {}) },
      });
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
      const json = await res.json();
      const url = json.url || json.key;
      if (!url) throw new Error('Upload failed');
      setDamagePhotos((p) => p.map((x) => (x.uri === uri ? { ...x, url, uploading: false } : x)));
    } catch {
      setDamagePhotos((p) => p.map((x) => (x.uri === uri ? { ...x, uploading: false, failed: true } : x)));
    }
  }, []);
  const addDamagePhoto = useCallback(async (source: 'camera' | 'gallery') => {
    if (damagePhotos.length >= 2) return;
    try {
      const perm = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setReturnError('Please allow camera / photo access to attach damage photos.');
        return;
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (r.canceled || !r.assets?.[0]?.uri) return;
      const uri = r.assets[0].uri;
      setReturnError(null);
      setDamagePhotos((p) => (p.length >= 2 ? p : [...p, { uri }]));
      uploadDamagePhoto(uri);
    } catch {
      setReturnError('Could not open the camera / gallery. Please try again.');
    }
  }, [damagePhotos.length, uploadDamagePhoto]);
  const damagePhotosReady = damagePhotos.length >= 1 && damagePhotos.every((x) => x.url && !x.uploading && !x.failed);
  const openDamageClaim = useCallback((order: UserOrderItem) => {
    setSelectedOrder(order);
    if (order.rewardWithdrawn) { setActiveDrawer('rewardLockInfo'); return; }
    if ((order.canReportDamage ?? order.canReturn) === false) { showToast('This order is no longer eligible for a damage claim.'); return; }
    setReturnReason('DAMAGED');
    setDamagePhotos([]);
    setDamageResolution(null);
    setActiveDrawer('returnOrder');
  }, []);
  const [customExchangeAddr, setCustomExchangeAddr] = useState('');
  // Start pickup/replacement from the address the order was placed with at checkout
  useEffect(() => {
    setCustomExchangeAddr(selectedOrder?.shippingAddress || '');
  }, [selectedOrder?.id, selectedOrder?.shippingAddress]);
  const [customAddressInput, setCustomAddressInput] = useState('');
  const [targetEmailStmt, setTargetEmailStmt] = useState(user?.email || '');
  const [alwaysSendEmail, setAlwaysSendEmail] = useState(true);
  const [currentStmtDocTitle, setCurrentStmtDocTitle] = useState('');
  const [appRatingStars, setAppRatingStars] = useState(5);
  const [appRatingFeedback, setAppRatingFeedback] = useState('');
  const [submittingAppRating, setSubmittingAppRating] = useState(false);

  useEffect(() => {
    if (user?.email && !targetEmailStmt) {
      setTargetEmailStmt(user.email);
    }
  }, [user?.email, targetEmailStmt]);

  // The signed-in buyer's Cikka Mall & Rewards Store orders (GET /user/orders/my-orders, user token only)
  const fetchBackendOrders = useCallback(async () => {
    const requestUserId = token && user?.id ? user.id : null;
    if (!requestUserId) {
      setUserOrders([]);
      return;
    }

    try {
      const res = await apiRequest<{ success: boolean; orders?: any[]; data?: { orders?: any[] }; next_cursor?: string | null }>('/user/orders/my-orders?limit=50');
      if (activeUserIdRef.current !== requestUserId) {
        return;
      }
      const rawOrders = Array.isArray(res?.orders)
        ? res.orders
        : Array.isArray(res?.data?.orders)
          ? res.data.orders
          : null;
      if (res && res.success && rawOrders) {
        const liveOrders: UserOrderItem[] = rawOrders.map((o: any) => ({
          id: o.id,
          internalId: o.internalId,
          totalAmount: typeof o.totalAmount === 'number' ? o.totalAmount : undefined,
          isLive: true,
          backendStatus: String(o.status || ''),
          type: 'PRODUCT',
          shippingAddress: o.shippingAddress
            ? [
              o.shippingAddress,
              o.pincode && !String(o.shippingAddress).includes(String(o.pincode)) ? o.pincode : '',
            ]
              .filter(Boolean)
              .join(', ')
            : null,
          title: o.title || (o.items && o.items[0]?.name) || 'Cikka Mall order',
          brand: o.brand || (String(o.id || '').startsWith('ORD-RW-') ? 'Rewards Store' : 'Cikka Mall'),
          variant: (o.items && o.items.length > 1 ? `${o.items.length} items` : o.variant) || 'Standard Delivery',
          image: o.image || '',
          price: o.price || `₹${(o.totalAmount || 0).toLocaleString('en-IN')}`,
          cashPaid: o.price || `₹${(o.totalAmount || 0).toLocaleString('en-IN')}`,
          date: (() => {
            const parsed = parseFlexibleDate(o.createdAt || o.date);
            if (parsed) {
              return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            }
            return o.date || 'Recent';
          })(),
          deliveredDate: (() => {
            if (!o.deliveredDate && !o.deliveredAt) return undefined;
            const parsed = parseFlexibleDate(o.deliveredAt || o.deliveredDate);
            if (parsed) {
              return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            }
            return o.deliveredDate;
          })(),
          // Server-driven (per-item policy windows); no local estimate
          returnWindowEnded: Boolean(o.returnWindowEnded),
          returnWindowEndsAt: o.returnWindowEndsAt || null,
          returnPolicy: typeof o.returnPolicy === 'string' ? o.returnPolicy : undefined,
          returnedSummary: o.returnedSummary && typeof o.returnedSummary === 'object'
            ? {
              returnedQty: Number(o.returnedSummary.returnedQty) || 0,
              totalQty: Number(o.returnedSummary.totalQty) || 0,
            }
            : undefined,
          exchangesLeft: Number.isFinite(Number(o.exchangesLeft)) ? Number(o.exchangesLeft) : undefined,
          canCancel: typeof o.canCancel === 'boolean' ? o.canCancel : undefined,
          canReturn: typeof o.canReturn === 'boolean' ? o.canReturn : undefined,
          canReportDamage: typeof o.canReportDamage === 'boolean' ? o.canReportDamage : undefined,
          canExchange: typeof o.canExchange === 'boolean' ? o.canExchange : undefined,
          isReplacement: Boolean(o.isReplacement),
          damageClaim: (() => {
            const c = Array.isArray(o.damageClaims) && o.damageClaims.length ? o.damageClaims[0] : null;
            if (!c) return null;
            return {
              resolution: c.resolution === 'REFUND' ? 'REFUND' : c.resolution === 'REPLACEMENT' ? 'REPLACEMENT' : undefined,
              status: typeof c.status === 'string' ? c.status : undefined,
              replacementOrderId: c.replacementOrderNumber ? String(c.replacementOrderNumber) : c.replacementOrderId ? String(c.replacementOrderId) : undefined,
              slaDueAt: c.slaDueAt || undefined,
            };
          })(),
          items: Array.isArray(o.items)
            ? o.items
              .filter((it: any) => it && it.productId)
              .map((it: any) => ({
                id: it.id,
                productId: String(it.productId),
                ...(it.variantId ? { variantId: String(it.variantId) } : {}),
                name: String(it.name || 'Product'),
                quantity: Number(it.quantity) || 1,
                returnedQty: Number(it.returnedQty) || 0,
                returnableQty: Number.isFinite(Number(it.returnableQty)) ? Number(it.returnableQty) : undefined,
                hasActiveReturn: Boolean(it.hasActiveReturn),
                canReturn: typeof it.canReturn === 'boolean' ? it.canReturn : undefined,
                canExchange: typeof it.canExchange === 'boolean' ? it.canExchange : undefined,
                returnWindowEnded: typeof it.returnWindowEnded === 'boolean' ? it.returnWindowEnded : undefined,
                returnPolicy: typeof it.returnPolicy === 'string' ? it.returnPolicy : undefined,
              }))
            : undefined,
          status: (o.status === 'DELIVERED'
            ? 'DELIVERED'
            : o.status === 'CANCELLED' || o.status === 'RETURNED'
              ? 'CANCELLED'
              : o.status === 'EXCHANGE'
                ? 'EXCHANGE_IN_PROGRESS'
                : 'IN_TRANSIT') as UserOrderItem['status'],
          statusText: o.statusText || 'In transit',
          statusSubtext: cleanShippingSubtext(o.statusSubtext || o.courier || ''),
          // Server-driven only (order.rewardLockedAt)
          rewardWithdrawn: Boolean(o.rewardWithdrawn),
          courier: cleanCourierDisplay(o.courier),
          trackingNumber: o.trackingNumber || null,
          shipwayOrderId: o.shipwayOrderId || o.id || null,
          shipwayShipmentId: o.shipwayShipmentId || null,
          shippingLabelUrl: o.shippingLabelUrl || null,
          trackingHistory: Array.isArray(o.trackingHistory) && o.trackingHistory.length > 0
            ? o.trackingHistory
            : [
              { step: 'Order Confirmed', date: 'Confirmed', done: true },
              { step: 'Packed & Dispatched', date: 'Dispatched', done: o.status !== 'PENDING' },
              { step: 'In Transit', date: 'On the way', done: o.status === 'SHIPPED' || o.status === 'DELIVERED', current: o.status === 'SHIPPED' },
              { step: 'Delivered', date: 'Completed', done: o.status === 'DELIVERED' },
            ],
        }));
        setUserOrders(liveOrders);
      }
    } catch (err: any) {
      console.warn('[ProfileScreen] Orders fetch notice:', err.message);
    }
    // Re-fetch when the signed-in account changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id, user?.phone]);

  /** Only live orders that have not been dispatched yet (PENDING / PACKED) can be cancelled in-app. */
  const canCancelOrder = (order: UserOrderItem) =>
    Boolean(order.isLive) &&
    (typeof order.canCancel === 'boolean'
      ? order.canCancel || Boolean(order.rewardWithdrawn) // locked orders still show the explanatory sheet
      : order.backendStatus === 'PENDING' || order.backendStatus === 'PACKED');

  const describeReturnApiError = (err: any, kind: 'return' | 'exchange'): string => {
    const code: string | undefined = isApiError(err) ? err.code || err.body?.code : err?.code;
    const status = isApiError(err) ? err.status : undefined;
    const serverMsg = isApiError(err) ? err.body?.error || err.message : err?.message;
    if (status === 401 || code === 'AUTH_REQUIRED') return 'Please sign in again to continue.';
    switch (code) {
      case 'REWARD_LOCKED':
        return 'You withdrew rewards earned on this order early, so return and cancellation are locked for it.';
      case 'RETURN_WINDOW_CLOSED':
        return 'The return window for this order has closed.';
      case 'RETURN_ALREADY_OPEN':
        return 'A return is already open for this item.';
      case 'RETURN_ALREADY_RETURNED':
        return 'This item has already been returned.';
      case 'RETURN_QTY_INVALID':
        return 'Please choose a valid quantity to return.';
      case 'RETURN_QTY_EXCEEDED':
        return 'You are trying to return more units than are still returnable.';
      case 'PRODUCT_REQUIRED':
        return 'Please choose which item you are returning.';
      case 'VARIANT_REQUIRED':
        return 'Please choose which variant you are returning.';
      case 'ORDER_NOT_FOUND':
        return 'We could not find this order.';
      case 'DELIVERY_DATE_MISSING':
        return 'We could not confirm the delivery date yet. Please try again later or contact support.';
      case 'RETURN_NOT_ALLOWED':
        return 'This order cannot be returned.';
      case 'RETURN_NOT_DELIVERED':
        return 'You can request a return only after the order is delivered.';
      case 'RETURN_USE_CANCEL':
        return 'This order has not been dispatched yet. Please cancel it instead.';
      case 'C_CART_NO_RETURN':
        return 'C-Cart (CI Points) products cannot be returned or exchanged.';
      case 'NO_PRODUCT':
        return 'That product is not part of this order.';
      case 'EXCHANGE_LIMIT_REACHED':
        return 'You have reached the exchange limit for this order.';
      case 'EXCHANGE_NOT_ALLOWED':
        return 'This order cannot be exchanged.';
      case 'EXCHANGE_WINDOW_CLOSED':
        return 'The exchange window for this order has closed.';
      case 'EXCHANGE_NOT_DELIVERED':
        return 'You can request an exchange only after the order is delivered.';
      default:
        return serverMsg || `Could not submit your ${kind} request. Please try again.`;
    }
  };

  const [returnItemId, setReturnItemId] = useState<string | null>(null);
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);
  const [returnQty, setReturnQty] = useState(1);
  const returnableOf = (it?: { quantity: number; returnedQty?: number; returnableQty?: number } | null) =>
    it ? Math.max(0, it.returnableQty ?? it.quantity - (it.returnedQty || 0)) : 0;
  const canReturnItem = (it: NonNullable<UserOrderItem['items']>[number]) =>
    it.canReturn !== false && !it.hasActiveReturn && !it.returnWindowEnded && returnableOf(it) > 0;
  useEffect(() => {
    const list = selectedOrder?.items || [];
    const first = list.find(canReturnItem) || list[0];
    setReturnItemId(first?.productId ?? null);
    setReturnQty(Math.max(1, returnableOf(first)));
    setReturnError(null);
  }, [selectedOrder?.id, activeDrawer === 'returnOrder']);

  const handleSubmitReturn = useCallback(async () => {
    const order = selectedOrder;
    if (!order || isSubmittingReturn) return;
    if (!order.isLive) {
      showToast('Returns are available for Cikka Mall orders placed in the app.');
      return;
    }
    if (returnReason === 'DAMAGED') {
      if (!damagePhotosReady) { setReturnError('Please add and upload 1–2 photos of the damage.'); return; }
      if (!damageResolution) { setReturnError('Please choose Instant free replacement or Full refund.'); return; }
    }
    const chosen = order.items?.find((it) => it.productId === returnItemId) || order.items?.[0];
    const productId = chosen?.productId;
    const qty = chosen ? Math.min(Math.max(1, returnQty), Math.max(1, returnableOf(chosen))) : undefined;
    setIsSubmittingReturn(true);
    setReturnError(null);
    try {
      const res = await apiRequest<{ success?: boolean; error?: string; code?: string; autoApproved?: boolean; status?: string; resolution?: string; replacementOrderId?: string; data?: any }>('/returns/request', {
        method: 'POST',
        body: JSON.stringify({
          orderId: order.internalId || order.id,
          ...(productId ? { productId } : {}),
          ...(chosen?.variantId ? { variantId: chosen.variantId } : {}),
          ...(qty ? { quantity: qty } : {}),
          reason: returnReason,
          ...(returnReason === 'DAMAGED'
            ? { photos: damagePhotos.map((x) => x.url), resolution: damageResolution }
            : {}),
        }),
      });
      if (res?.success === false) {
        const e: any = new Error(res.error || 'Return request failed');
        e.code = res.code;
        throw e;
      }
      // Partial returns leave the order DELIVERED; the refetch below brings the real status.
      if (returnReason === 'DAMAGED') {
        const replId = res?.data?.replacementOrderId || res?.replacementOrderId;
        const approved = res?.autoApproved === true;
        if (damageResolution === 'REPLACEMENT') {
          showToast(replId || approved
            ? 'Replacement approved - it will be dispatched shortly. Free courier pickup of the damaged item is arranged.'
            : 'Claim received. Our team reviews it within 4 hours; if approved, your replacement is dispatched and the damaged item is picked up free.');
        } else {
          showToast(approved
            ? 'Refund initiated. Free courier pickup of the damaged item is arranged.'
            : 'Claim received. Our team reviews it within 4 hours and your refund starts once approved.');
        }
        setDamagePhotos([]);
        setDamageResolution(null);
      } else {
        showToast('Return requested. Your refund is issued once the seller receives your item.');
      }
      setActiveDrawer('orders');
      fetchBackendOrders();
    } catch (err: any) {
      const code = isApiError(err) ? err.code || err.body?.code : err?.code;
      const damageMsgs: Record<string, string> = {
        PHOTOS_REQUIRED: 'Please add 1–2 clear photos of the damage.',
        INVALID_PHOTO_URL: 'One of the photos could not be verified. Remove it and upload again.',
        INVALID_RESOLUTION: 'Please choose Instant free replacement or Full refund.',
        CLAIM_WINDOW_EXPIRED: 'The window to report damage for this item has ended.',
      };
      if (code && damageMsgs[code]) {
        setReturnError(damageMsgs[code]);
        return;
      }
      if (code === 'RETURN_WINDOW_CLOSED' || code === 'REWARD_LOCKED' || code === 'RETURN_ALREADY_OPEN') {
        fetchBackendOrders();
      }
      setReturnError(describeReturnApiError(err, 'return'));
    } finally {
      setIsSubmittingReturn(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOrder, isSubmittingReturn, returnItemId, returnQty, returnReason, fetchBackendOrders, damagePhotos, damagePhotosReady, damageResolution]);

  const handleConfirmCancelOrder = useCallback(async () => {
    const order = selectedOrder;
    if (!order || isCancellingOrder) return;
    const orderKey = order.internalId || order.id;
    setIsCancellingOrder(true);
    setCancelOrderError(null);
    try {
      const res = await apiRequest<{ success: boolean; refund?: { pointsRestored?: number } }>(
        `/user/orders/${encodeURIComponent(orderKey)}/cancel`,
        { method: 'POST', body: JSON.stringify({ reason: cancelReason }) }
      );
      if (!res?.success) throw new Error('Could not cancel this order. Please try again.');
      // Reflect the cancellation immediately, then sync with the server.
      setUserOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: 'CANCELLED', backendStatus: 'CANCELLED', statusText: 'Cancelled' }
            : o
        )
      );
      setActiveDrawer('orders');
      fetchBackendOrders();
    } catch (err: any) {
      const code = isApiError(err) ? err.code || err.body?.code : undefined;
      if (code === 'ORDER_ALREADY_DISPATCHED' || code === 'REWARD_LOCKED') fetchBackendOrders();
      setCancelOrderError(
        code === 'REWARD_LOCKED'
          ? 'You withdrew rewards earned on this order early, so cancellation is locked for it.'
          : code === 'ORDER_ALREADY_DISPATCHED'
            ? 'This order has already been dispatched, so it can no longer be cancelled. You can request a return after delivery.'
            : (isApiError(err) && (err.body?.error || err.message)) ||
            err?.message ||
            'Could not cancel this order. Please try again.'
      );
    } finally {
      setIsCancellingOrder(false);
    }
  }, [selectedOrder, isCancellingOrder, cancelReason, fetchBackendOrders]);

  const lastAuthUserIdRef = useRef<string | null>(token && user?.id ? user.id : null);
  useEffect(() => {
    const currentAuthId = token && user?.id ? user.id : null;
    if (lastAuthUserIdRef.current !== currentAuthId) {
      lastAuthUserIdRef.current = currentAuthId;
      setSelectedOrder(null);
      setActiveDrawer('none');
      setAddAddressFormData(null);
      setIsAddressesPageOpen(false);
      setUserOrders([]);
    }
    if (token && user?.id) {
      fetchBackendOrders();
    }
  }, [token, user?.id, fetchBackendOrders]);

  useEffect(() => {
    if (isActive && token && user?.id) {
      fetchBackendOrders();
    }
  }, [isActive, token, user?.id, fetchBackendOrders]);


  // Toast / feedback banner
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const later = useSafeTimeout();
  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!isActive) return;
      const returnState = consumePendingAddressReturn();
      if (!returnState) return;
      if (returnState.reopenAddressesDrawer) {
        addressesSlideAnim.setValue(0);
        setIsAddressesPageOpen(true);
      }
    }, [isActive])
  );

  // Detail drawer modal state
  const [detailModal, setDetailModal] = useState<{
    title: string;
    desc: string;
    ctaText: string;
    onCta?: () => void;
  }>({
    title: '',
    desc: '',
    ctaText: '',
  });

  // Fast instant positioning for Profile screen
  const slideAnim = useState(() => new Animated.Value(0))[0];

  // Dedicated slide animation for full-screen Statements & Payment Receipts Page
  const statementsSlideAnim = useState(
    () => new Animated.Value(data?.openDrawer === 'statements' && (data?.from === 'home' || data?.from === 'pay') ? 0 : SCREEN_WIDTH)
  )[0];
  const [isStatementsPageOpen, setIsStatementsPageOpen] = useState(
    () => data?.openDrawer === 'statements'
  );
  const [billpayReceipts, setBillpayReceipts] = useState<BillpayHistoryItem[]>([]);
  const [statementsSyncKey, setStatementsSyncKey] = useState(0);
  const [isSyncingStatements, setIsSyncingStatements] = useState(false);
  const receiptShotRef = useRef<any>(null);
  const mallReceiptShotRef = useRef<any>(null);
  const [activeDownloadReceipt, setActiveDownloadReceipt] = useState<BillpayHistoryItem | null>(null);
  const [activeDownloadMallOrder, setActiveDownloadMallOrder] = useState<UserOrderItem | null>(null);
  const [pdfDownloadTarget, setPdfDownloadTarget] = useState<BillpayHistoryItem | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [downloadingMallOrderId, setDownloadingMallOrderId] = useState<string | null>(null);
  const [selectedStatementMonthKey, setSelectedStatementMonthKey] = useState<string | null>(null);
  const [receiptPopupEntry, setReceiptPopupEntry] = useState<any | null>(null);
  const [statementMonthFilter, setStatementMonthFilter] = useState<'all' | 'pay' | 'mall'>('all');

  const handleDownloadMallReceipt = (order: UserOrderItem) => {
    if (downloadingMallOrderId) return;
    setDownloadingMallOrderId(order.id);
    setActiveDownloadMallOrder(order);
    later(async () => {
      try {
        if (Platform.OS !== 'web' && mallReceiptShotRef.current) {
          const uri = await captureRef(mallReceiptShotRef, {
            format: 'png',
            quality: 1,
          });
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(uri, {
              mimeType: 'image/png',
              dialogTitle: 'Download Cikka Mall Receipt',
            });
            return;
          }
        }
        await Share.share({
          title: `${order.title} Receipt`,
          message: [
            `Cikka Mall · Order Receipt`,
            `Order ID: #${order.id}`,
            `Item: ${order.title}`,
            `Brand: ${order.brand}`,
            `Amount Paid: ${order.cashPaid || order.price}`,
            `Date: ${order.date}`,
          ].join('\n'),
        });
      } catch {
      } finally {
        setDownloadingMallOrderId(null);
      }
    }, 120);
  };

  const runVisualReceiptFallback = (item: BillpayHistoryItem) => {
    setActiveDownloadReceipt(item);
    later(async () => {
      try {
        if (Platform.OS !== 'web' && receiptShotRef.current) {
          const uri = await captureRef(receiptShotRef, {
            format: 'png',
            quality: 1,
          });
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(uri, {
              mimeType: 'image/png',
              dialogTitle: 'Download Receipt',
            });
            return;
          }
        }
        const amtNum = parseFloat(String(item.amountPaid ?? item.billAmount ?? '0'));
        const amtFormatted = Number.isFinite(amtNum)
          ? `₹${amtNum.toLocaleString('en-IN', { minimumFractionDigits: amtNum % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`
          : '₹—';
        await Share.share({
          title: `${item.billerName || 'Credit Card'} Payment Receipt`,
          message: [
            `Cikka Pay · Payment Receipt`,
            `Biller: ${item.billerName || item.category || 'Credit Card'}`,
            `Amount Paid: ${amtFormatted}`,
            item.bbpsTxnId ? `B-Connect Transaction ID: ${item.bbpsTxnId}` : '',
            item.customerName ? `Customer name: ${item.customerName}` : '',
            `Paid via: ${item.paidVia || 'UPI'}`,
          ]
            .filter(Boolean)
            .join('\n'),
        });
      } catch {
      } finally {
        setDownloadingReceiptId(null);
      }
    }, 120);
  };

  const handleDownloadStatementReceipt = async (item: BillpayHistoryItem) => {
    if (downloadingReceiptId) return;
    setDownloadingReceiptId(item.id);
    setPdfDownloadTarget(item);
  };

  const monthlyStatements = useMemo(() => {
    const MONTHS = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const parseDateSafe = (raw?: string | null): Date => {
      if (!raw) return new Date();
      const d = new Date(raw);
      if (!Number.isNaN(d.getTime())) return d;
      const dmy = String(raw).trim().match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
      if (dmy) {
        const idx = MONTHS.findIndex((m) => m.toLowerCase().startsWith(dmy[2].slice(0, 3).toLowerCase()));
        if (idx !== -1) return new Date(parseInt(dmy[3], 10), idx, parseInt(dmy[1], 10));
      }
      return new Date();
    };
    const parseRupees = (raw?: string | number | null): number => {
      if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
      const n = parseFloat(String(raw ?? '').replace(/[^0-9.]/g, ''));
      return Number.isFinite(n) ? n : 0;
    };

    type StatementEntry =
      | { kind: 'pay'; id: string; timestamp: number; dateLabel: string; amountNum: number; payItem: BillpayHistoryItem }
      | { kind: 'mall'; id: string; timestamp: number; dateLabel: string; amountNum: number; orderItem: UserOrderItem };

    const buckets = new Map<
      string,
      {
        monthKey: string;
        monthTitle: string;
        shortMonthName: string;
        payCount: number;
        mallCount: number;
        payTotal: number;
        mallTotal: number;
        entries: StatementEntry[];
      }
    >();

    const ensureBucket = (d: Date) => {
      const y = d.getFullYear();
      const m = d.getMonth();
      const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
      if (!buckets.has(monthKey)) {
        const monthName = MONTHS[m] || 'Monthly';
        buckets.set(monthKey, {
          monthKey,
          monthTitle: `${monthName} ${y} Payment Statement`,
          shortMonthName: `${monthName} Payment Statement`,
          payCount: 0,
          mallCount: 0,
          payTotal: 0,
          mallTotal: 0,
          entries: [],
        });
      }
      return buckets.get(monthKey)!;
    };

    for (const item of billpayReceipts) {
      if (item.status !== 'SUCCESS') continue;
      const d = parseFlexibleDate(item.paidOn, item.createdAt) || new Date();
      const bucket = ensureBucket(d);
      const amt = parseRupees(item.amountPaid ?? item.billAmount);
      bucket.payCount += 1;
      bucket.payTotal += amt;
      bucket.entries.push({
        kind: 'pay',
        id: `pay_${item.id}`,
        timestamp: d.getTime(),
        dateLabel: formatReceiptDateTime(item.paidOn, item.createdAt),
        amountNum: amt,
        payItem: item,
      });
    }

    for (const order of userOrders) {
      if (order.type === 'PAYMENT' || order.type === 'REWARD' || order.status === 'CANCELLED') continue;
      const d = parseDateSafe(order.date);
      const bucket = ensureBucket(d);
      const amt = order.totalAmount ?? parseRupees(order.cashPaid || order.price);
      bucket.mallCount += 1;
      bucket.mallTotal += amt;
      bucket.entries.push({
        kind: 'mall',
        id: `mall_${order.id}`,
        timestamp: d.getTime(),
        dateLabel: formatReceiptDateTime(order.date),
        amountNum: amt,
        orderItem: order,
      });
    }

    const result = Array.from(buckets.values())
      .map((b) => ({
        ...b,
        entries: b.entries.sort((a, z) => z.timestamp - a.timestamp),
      }))
      .sort((a, z) => z.monthKey.localeCompare(a.monthKey));
    return result;
  }, [billpayReceipts, userOrders]);

  const selectedMonthStatement = useMemo(
    () => monthlyStatements.find((m) => m.monthKey === selectedStatementMonthKey) || null,
    [monthlyStatements, selectedStatementMonthKey]
  );

  const refreshBillpayReceipts = useCallback(() => {
    getBillpayHistory()
      .then((list) => setBillpayReceipts(list))
      .catch(() => { });
  }, []);

  useEffect(() => {
    refreshBillpayReceipts();
    return subscribeBillpayClosed(refreshBillpayReceipts);
  }, [refreshBillpayReceipts]);

  const openStatementsPage = (instant = false) => {
    refreshBillpayReceipts();
    setSelectedStatementMonthKey(null);
    setStatementMonthFilter('all');
    setStatementsSyncKey((k) => k + 1);
    setIsStatementsPageOpen(true);
    if (instant) {
      statementsSlideAnim.setValue(0);
      return;
    }
    statementsSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(statementsSlideAnim, {
      toValue: 0,
      duration: 160,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeStatementsPage = useCallback(() => {
    if (data?.from === 'home' || data?.from === 'pay') {
      setIsStatementsPageOpen(false);
      onNavigate?.(data.from);
      return;
    }
    Animated.timing(statementsSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 130,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsStatementsPageOpen(false);
      if (data?.from === 'home' || data?.from === 'pay') {
        onNavigate?.(data.from);
      }
    });
  }, [data?.from, onNavigate, statementsSlideAnim]);

  // Dedicated slide animation for full-screen Payment History Page (matching Statements)
  const historySlideAnim = useState(() => new Animated.Value(SCREEN_WIDTH))[0];
  const [isHistoryPageOpen, setIsHistoryPageOpen] = useState(false);

  const openHistoryPage = () => {
    setIsHistoryPageOpen(true);
    historySlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(historySlideAnim, {
      toValue: 0,
      duration: 160,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeHistoryPage = useCallback(() => {
    Animated.timing(historySlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 130,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsHistoryPageOpen(false);
    });
  }, [historySlideAnim]);

  // Dedicated slide animation for full-screen 24/7 Support & Concierge Page
  const supportSlideAnim = useState(() => new Animated.Value(SCREEN_WIDTH))[0];
  const [isSupportPageOpen, setIsSupportPageOpen] = useState(false);

  const openSupportPage = () => {
    setIsSupportPageOpen(true);
    supportSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(supportSlideAnim, {
      toValue: 0,
      duration: 160,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeSupportPage = useCallback(() => {
    Animated.timing(supportSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 130,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsSupportPageOpen(false);
    });
  }, [supportSlideAnim]);

  // Dedicated slide animation for full-screen Saved Delivery Addresses Page
  const addressesSlideAnim = useState(() => new Animated.Value(SCREEN_WIDTH))[0];
  const [isAddressesPageOpen, setIsAddressesPageOpen] = useState(false);

  // Dedicated slide animation for full-screen Add / Edit Delivery Address Page
  const addAddressSlideAnim = useState(() => new Animated.Value(SCREEN_WIDTH))[0];
  const [addAddressFormData, setAddAddressFormData] = useState<AddAddressScreenData | null>(null);
  const addAddressClosingRef = useRef(false);

  const openAddressesPage = () => {
    setIsAddressesPageOpen(true);
    addressesSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(addressesSlideAnim, {
      toValue: 0,
      duration: 160,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeAddressesPage = useCallback(() => {
    Animated.timing(addressesSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 130,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsAddressesPageOpen(false);
    });
  }, [addressesSlideAnim]);

  const openAddAddressPage = (formData: AddAddressScreenData) => {
    addAddressClosingRef.current = false;
    setAddAddressFormData(formData);
    addAddressSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(addAddressSlideAnim, {
      toValue: 0,
      duration: 160,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeAddAddressPage = useCallback((toastMessage?: string) => {
    if (addAddressClosingRef.current) return;
    addAddressClosingRef.current = true;
    Keyboard.dismiss();
    Animated.timing(addAddressSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 130,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      addAddressClosingRef.current = false;
      setAddAddressFormData(null);
    });
  }, [addAddressSlideAnim]);

  const backStateRef = useRef({
    receiptPopupEntry,
    addAddressFormData,
    isAddressesPageOpen,
    isHistoryPageOpen,
    isSupportPageOpen,
    isStatementsPageOpen,
    selectedStatementMonthKey,
    activeDrawer,
    closeAddAddressPage,
    closeAddressesPage,
    closeHistoryPage,
    closeSupportPage,
    closeStatementsPage,
  });
  backStateRef.current = {
    receiptPopupEntry,
    addAddressFormData,
    isAddressesPageOpen,
    isHistoryPageOpen,
    isSupportPageOpen,
    isStatementsPageOpen,
    selectedStatementMonthKey,
    activeDrawer,
    closeAddAddressPage,
    closeAddressesPage,
    closeHistoryPage,
    closeSupportPage,
    closeStatementsPage,
  };

  // Unified Android swipe-back / hardware-back handler for Profile sub-pages and drawers:
  // closes the deepest active view back toward the Profile menu before letting tabs switch away.
  useFocusEffect(
    useCallback(() => {
      if (!isActive || Platform.OS === 'web') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        const s = backStateRef.current;
        if (s.receiptPopupEntry) {
          setReceiptPopupEntry(null);
          return true;
        }
        if (s.addAddressFormData !== null) {
          s.closeAddAddressPage();
          return true;
        }
        if (s.isAddressesPageOpen) {
          s.closeAddressesPage();
          return true;
        }
        if (s.isHistoryPageOpen) {
          s.closeHistoryPage();
          return true;
        }
        if (s.isSupportPageOpen) {
          s.closeSupportPage();
          return true;
        }
        if (s.isStatementsPageOpen) {
          if (s.selectedStatementMonthKey !== null) {
            setSelectedStatementMonthKey(null);
          } else {
            s.closeStatementsPage();
          }
          return true;
        }
        if (s.activeDrawer !== 'none') {
          setActiveDrawer('none');
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [isActive])
  );

  // Reset Profile to the root menu whenever navigating away from Profile
  useEffect(() => {
    slideAnim.setValue(0);
    if (!isActive) {
      setReceiptPopupEntry(null);
      setSelectedStatementMonthKey(null);
      setIsStatementsPageOpen(false);
      statementsSlideAnim.setValue(SCREEN_WIDTH);
      setIsHistoryPageOpen(false);
      historySlideAnim.setValue(SCREEN_WIDTH);
      setIsSupportPageOpen(false);
      supportSlideAnim.setValue(SCREEN_WIDTH);
      setIsAddressesPageOpen(false);
      addressesSlideAnim.setValue(SCREEN_WIDTH);
      setAddAddressFormData(null);
      setActiveDrawer('none');
    }
  }, [isActive]);

  const handleDismiss = () => {
    if (onBack) {
      onBack();
    } else {
      onNavigate?.('home');
    }
  };

  const openDetail = (title: string, desc: string, ctaText = 'Continue', onCta?: () => void) => {
    setDetailModal({ title, desc, ctaText, onCta });
    setActiveDrawer('detail');
  };

  const handleProfileItem = (itemKey: string) => {
    if (itemKey === 'CompleteProfile') {
      onNavigate?.('complete-profile');
    } else if (itemKey === 'Cards') {
      setActiveDrawer('none');
      onNavigate?.('saved-cards', { from: 'profile' });
    } else if (itemKey === 'History') {
      openHistoryPage();
    } else if (itemKey === 'BankAccounts') {
      setActiveDrawer('bankAccounts');
    } else if (itemKey === 'Statements') {
      openStatementsPage();
    } else if (itemKey === 'Orders') {
      fetchBackendOrders();
      setActiveDrawer('orders');
    } else if (itemKey === 'Coupons' || itemKey === 'Vouchers') {
      onNavigate?.('my-coupons');
    } else if (itemKey === 'Wishlist') {
      setActiveDrawer('none');
      onNavigate?.('mall-category', { category: 'wishlist', from: 'profile' });
    } else if (itemKey === 'Referrals') {
      setActiveDrawer('referrals');
    } else if (itemKey === 'Notifications') {
      onNavigate?.('notifications');
    } else if (itemKey === 'Security') {
      onNavigate?.('security-settings', { from: 'profile' });
    } else if (itemKey === 'Addresses') {
      openAddressesPage();
    } else if (itemKey === 'RateUs') {
      setAppRatingStars(5);
      setAppRatingFeedback('');
      setActiveDrawer('rateCikka');
    } else if (itemKey === 'Support') {
      if (onNavigate) {
        onNavigate('support-concierge', { from: 'profile' });
      } else {
        openSupportPage();
      }
    } else if (itemKey === 'About') {
      openDetail(
        'About Cikka',
        'Cikka is India’s premier luxury credit card bill payment platform. Designed with obsidian minimalism, institutional-grade security, and 1:1 air miles redemption partners including Singapore Airlines and Air India.',
        'Back to Profile',
        () => setActiveDrawer('none')
      );
    } else if (itemKey === 'Terms') {
      setLegalModalOpen(true);
    } else if (itemKey === 'Logout') {
      setConfirmSignOutVisible(true);
    }
  };

  const handleConfirmSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      setSelectedOrder(null);
      setActiveDrawer('none');
      setAddAddressFormData(null);
      setIsAddressesPageOpen(false);
      setUserOrders([]);
      setConfirmSignOutVisible(false);
      onNavigate?.('auth');
      await logout();
    } catch (err) {
      console.warn('[ProfileScreen] Sign out note:', err);
    } finally {
      setSigningOut(false);
    }
  };

  const renderConfirmModal = ({
    visible,
    onClose,
    icon,
    title,
    description,
    confirmLabel,
    onConfirm,
    confirmDisabled = false,
    confirmVariant = 'primary',
    tone = 'danger',
  }: {
    visible: boolean;
    onClose: () => void;
    icon: React.ReactNode;
    title: string;
    description: React.ReactNode;
    confirmLabel: string;
    onConfirm: () => void;
    confirmDisabled?: boolean;
    confirmVariant?: 'primary' | 'destructive';
    tone?: 'danger' | 'plum';
  }) => {
    if (!visible) return null;
    const isPlum = tone === 'plum';
    return (
      <View
        style={[StyleSheet.absoluteFill, { zIndex: 10000, elevation: 10000 }]}
        pointerEvents="auto"
      >
        <View style={styles.blurModalOverlay}>
          <CikkaBlurBackdrop
            blurIntensity={24}
            darkness="rgba(15, 23, 42, 0.54)"
            onPress={onClose}
          />

          <LinearGradient
            colors={['#FFFFFF', '#F8FAFC']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.warningCardSheet}
          >
            <View style={styles.warningIconCircle}>
              {icon}
            </View>

            <Text style={styles.warningSheetTitle}>{title}</Text>
            <Text style={styles.warningSheetDesc}>{description}</Text>

            <View style={{ width: '100%', gap: 10, marginTop: 22 }}>
              <TouchableOpacity
                style={[
                  styles.warningConfirmBtn,
                  confirmVariant === 'destructive' && !isPlum && styles.warningConfirmBtnDestructive,
                  isPlum && styles.warningConfirmBtnPlum,
                  confirmDisabled && { opacity: 0.6 },
                ]}
                activeOpacity={0.88}
                disabled={confirmDisabled}
                onPress={onConfirm}
              >
                <Text style={styles.warningConfirmBtnText}>{confirmLabel}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.warningCancelBtn}
                activeOpacity={0.75}
                disabled={confirmDisabled}
                onPress={onClose}
              >
                <Text style={styles.warningCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {toastMsg && (
            <View
              style={[
                styles.modalToastBanner,
                { top: insets.top > 0 ? insets.top + 18 : (Platform.OS === 'android' ? 44 : 50) },
              ]}
              pointerEvents="none"
            >
              <Text style={styles.toastText}>{toastMsg}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const handleRemoveSavedCard = (id: string) => {
    removeCard(id);
    showToast('✓ Card removed from saved cards');
  };

  const openAddAddressScreen = () => {
    openAddAddressPage({
      mode: 'add',
      isDefault: savedAddresses.length === 0 ? 'true' : 'false',
      returnToDrawer: 'addresses',
    });
  };

  const openEditAddressScreen = (addr: SavedAddressItem) => {
    openAddAddressPage({
      mode: 'edit',
      addressId: addr.id,
      tag: addr.tag,
      name: addr.name,
      phone: addr.phone,
      flatNo: addr.flatNo,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault ? 'true' : 'false',
      returnToDrawer: 'addresses',
    });
  };



  const handleRemoveAddress = (id: string) => {
    const addr = savedAddresses.find((a) => a.id === id);
    setAddressToRemove({
      id,
      name: addr?.name || 'Address',
      tag: addr?.tag || 'Delivery Address',
    });
  };

  const handleConfirmDeleteAddress = async () => {
    if (!addressToRemove) return;
    try {
      setDeletingAddress(true);
      await contextDeleteAddress(addressToRemove.id);
      setAddressToRemove(null);
    } catch (e: any) {
      showToast('Failed to remove address');
    } finally {
      setDeletingAddress(false);
    }
  };



  const handleSetDefaultAddress = async (id: string) => {
    try {
      await contextSetDefaultAddress(id);
    } catch (e: any) {
      showToast('Failed to set default address');
    }
    return;
  };



  const handleTogglePickupAddress = () => {
    const addr1 = 'Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai';
    const addr2 = 'Office: Suite 1204, Tower 3, One International Center, Lower Parel, Mumbai';
    const next = customExchangeAddr === addr1 ? addr2 : addr1;
    setCustomExchangeAddr(next);
    showToast(`✓ Pickup address set to: ${next.startsWith('Home') ? 'Home' : 'Office'}`);
  };

  const referralShotRef = useRef<any>(null);
  const [sharingReferral, setSharingReferral] = useState(false);

  const handleCopyReferralCode = async () => {
    if (!referralCode) {
      showToast('Fetching your referral code… try again in a moment.');
      refreshUser().catch(() => { });
      return;
    }
    await copyToClipboard(referralCode);
    showToast(`📋 Referral code ${referralCode} copied to clipboard!`);
  };

  const handleCopyReferralLink = async () => {
    if (!referralCode) {
      showToast('Fetching your referral code… try again in a moment.');
      refreshUser().catch(() => { });
      return;
    }
    await copyToClipboard(referralInviteUrl);
    showToast(`🔗 Invite link copied to clipboard!`);
  };

  const handleOpenStoreReview = async () => {
    try {
      if (Platform.OS === 'ios') {
        await Linking.openURL(APP_STORE_IOS_URL);
        return;
      }
      const canOpenMarket = await Linking.canOpenURL(PLAY_STORE_ANDROID_URI);
      if (canOpenMarket) {
        await Linking.openURL(PLAY_STORE_ANDROID_URI);
      } else {
        await Linking.openURL(PLAY_STORE_WEB_URL);
      }
    } catch {
      Linking.openURL(PLAY_STORE_WEB_URL).catch(() => { });
    }
  };

  const handleSubmitAppRating = async () => {
    if (submittingAppRating) return;
    setSubmittingAppRating(true);
    try {
      const res = await claimAppRatingReward(appRatingStars, appRatingFeedback);
      if (!res.success) {
        showToast(res.error || 'Unable to credit 150 CI Points right now. Please try again.');
        return;
      }
      await Promise.all([
        refreshWallet().catch(() => { }),
        refreshNotifications?.().catch(() => { }),
      ]);
      if (res.alreadyClaimed) {
        showToast('★ Thank you! Your 150 CI Points bonus is already active.');
      } else if ((res.pointsAwarded ?? 0) > 0) {
        showToast(`★ Thank you! +${res.pointsAwarded} CI Points added to your Rewards Wallet.`);
      } else {
        showToast('★ Thank you! +150 CI Points added to your Rewards Wallet.');
      }
      setActiveDrawer('none');
    } catch (err: any) {
      showToast(err?.message || 'Unable to submit rating right now.');
    } finally {
      setSubmittingAppRating(false);
    }
  };

  const handleShareReferral = async () => {
    if (!referralCode) {
      showToast('Fetching your referral code… try again in a moment.');
      refreshUser().catch(() => { });
      return;
    }
    setSharingReferral(true);
    try {
      const { message } = buildReferralShareMessage(referralCode);
      await Share.share({
        message,
        ...(Platform.OS === 'ios' ? { url: referralInviteUrl } : {}),
      });
    } catch {
      await copyToClipboard(referralInviteUrl);
      showToast('🔗 Invite link copied to clipboard!');
    } finally {
      setSharingReferral(false);
    }
  };

  return (
    <ProfileToastContext.Provider value={{ toastMsg }}>
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        {isActive && <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />}

        {/* ── Fixed Top Navigation Bar (Clean White Theme) ── */}
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 18) }]}>
          <Text style={styles.brandLogo}>Cikka</Text>
          <TouchableOpacity hitSlop={hitSlopFor(38)}
            onPress={handleDismiss}
            style={styles.closeCircleBtn}
            activeOpacity={0.7}
            accessibilityLabel="Close Profile"
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="18" y1="6" x2="6" y2="18" />
              <Line x1="6" y1="6" x2="18" y2="18" />
            </Svg>
          </TouchableOpacity>
        </View>

        {/* ── Toast Feedback Notification (Root level when no modal drawer is active) ── */}
        {toastMsg && activeDrawer === 'none' && !photoSheetVisible && !cardToRemove && !addressToRemove && !confirmSignOutVisible && (
          <View style={styles.toastBanner}>
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        )}

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 80, 110) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* ── User Avatar & Identity (78px exact per HTML) ── */}
          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarRing}
              onPress={() => setPhotoSheetVisible(true)}
              activeOpacity={0.85}
            >
              {photoUri ? (
                <Image
                  source={{ uri: photoUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={0}
                />
              ) : (
                <View style={styles.avatarInner}>
                  <Text style={styles.avatarInitials}>
                    {userName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.cameraBadge}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <Circle cx="12" cy="13" r="4" />
                </Svg>
              </View>
            </TouchableOpacity>
            <Text style={styles.userName}>{userName}</Text>
            <Text style={styles.userPhone}>{userPhone}</Text>
          </View>

          {/* ── Complete-profile banner: always visible on Profile ── */}
          <View style={styles.proBanner}>
            <LinearGradient
              colors={['#09090b', '#1a062f', '#3b0764', '#130424', '#09090b']}
              locations={[0, 0.25, 0.6, 0.85, 1]}
              start={{ x: 0, y: 0.2 }}
              end={{ x: 1, y: 0.8 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.proTitle}>
                {profileCompletion?.profileComplete ||
                  profileCompletion?.bonus.credited ||
                  (profileCompletion &&
                    profileCompletion.items.email.state === 'done' &&
                    profileCompletion.items.address.state === 'done')
                  ? 'Profile complete'
                  : 'Complete your profile'}
              </Text>
              <Text style={styles.proSubtitle} numberOfLines={2}>
                {profileCompletion?.bonus.credited
                  ? 'Welcome bonus credited to your Rewards Wallet.'
                  : profileCompletion?.profileComplete ||
                    (profileCompletion &&
                      profileCompletion.items.email.state === 'done' &&
                      profileCompletion.items.address.state === 'done')
                    ? 'Your required profile details are saved.'
                    : (() => {
                      const pts = profileCompletion?.bonus.ciPoints ?? 0;
                      const boostLabel =
                        profileCompletion?.boost.displayLabel || profileCompletion?.boost.label || '';
                      if (pts > 0 && boostLabel) {
                        return `Get ${pts} CI points & ${boostLabel} rewards on next transaction`;
                      }
                      if (pts > 0) {
                        return `Add your email and address to earn ${pts} CI points`;
                      }
                      return 'Add your email and address to finish setting up your account.';
                    })()}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.proBtn}
              onPress={() => handleProfileItem('CompleteProfile')}
              activeOpacity={0.8}
            >
              <Text style={styles.proBtnText}>
                {profileCompletion?.profileComplete ||
                  profileCompletion?.bonus.credited ||
                  (profileCompletion &&
                    profileCompletion.items.email.state === 'done' &&
                    profileCompletion.items.address.state === 'done')
                  ? 'View'
                  : 'Complete'}
              </Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* ─── SECTION 1: PAYMENTS & CARDS ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>PAYMENTS &amp; CARDS</Text>
          </View>
          <View style={styles.menuGroup}>
            {/* 1. Cards */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Cards')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="2" y="7" width="18" height="13" rx="2.5" />
                  <Path d="M6 4h14a2 2 0 0 1 2 2v10" />
                  <Line x1="2" y1="12" x2="20" y2="12" />
                </Svg>
                <Text style={styles.menuTitle}>Cards</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>{displayCards.length} Linked</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 2. Payment History */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('History')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Circle cx="12" cy="12" r="9" />
                  <Polyline points="12 7 12 12 15 15" />
                </Svg>
                <Text style={styles.menuTitle}>Payment History</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Recent Receipts</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 3. Statements */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Statements')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <Polyline points="14 2 14 8 20 8" />
                  <Line x1="16" y1="13" x2="8" y2="13" />
                  <Line x1="16" y1="17" x2="8" y2="17" />
                  <Polyline points="10 9 9 9 8 9" />
                </Svg>
                <Text style={styles.menuTitle}>Statements</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Bills &amp; Orders</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>
          </View>

          {/* ─── SECTION 2: REWARDS & PRIVILEGES ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>REWARDS &amp; PRIVILEGES</Text>
          </View>
          <View style={styles.menuGroup}>
            {/* 1. Orders */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Orders')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3 -4 z" />
                  <Line x1="3" y1="6" x2="21" y2="6" />
                  <Path d="M16 10a4 4 0 0 1-8 0" />
                </Svg>
                <Text style={styles.menuTitle}>Orders</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Mall Purchases</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 2. Coupons */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Coupons')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" />
                  <Path d="M13 5v2" />
                  <Path d="M13 17v2" />
                  <Path d="M13 11v2" />
                </Svg>
                <Text style={styles.menuTitle}>Coupons</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Brand Vouchers</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 4. Luxury Wishlist */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Wishlist')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </Svg>
                <Text style={styles.menuTitle}>Favorites</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Saved Deals</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 4. Referrals and Earn */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Referrals')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <Circle cx="9" cy="7" r="4" />
                  <Line x1="19" y1="8" x2="19" y2="14" />
                  <Line x1="22" y1="11" x2="16" y2="11" />
                </Svg>
                <Text style={styles.menuTitle}>Referrals &amp; Earn</Text>
              </View>
              <View style={styles.menuRight}>
                <View style={styles.earnBadge}>
                  <Text style={styles.earnBadgeText}>Earn 300 Points</Text>
                </View>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

          </View>

          {/* ─── SECTION 3: PREFERENCES ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>PREFERENCES</Text>
          </View>
          <View style={styles.menuGroup}>
            {/* 1. Notifications */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Notifications')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </Svg>
                <Text style={styles.menuTitle}>Notifications &amp; Reminders</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Due Alerts</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 2. Delivery Addresses */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Addresses')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <Circle cx="12" cy="10" r="3" />
                </Svg>
                <Text style={styles.menuTitle}>Delivery Addresses</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Home &amp; Office</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>
          </View>

          {/* ─── SECTION 4: FEEDBACK ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>FEEDBACK</Text>
          </View>
          <View style={styles.menuGroup}>
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('RateUs')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </Svg>
                <Text style={styles.menuTitle}>Rate Cikka</Text>
              </View>
              <View style={styles.menuRight}>
                <View style={[styles.rateRewardPill, appRatingClaimed && styles.rateRewardPillClaimed]}>
                  <Text style={[styles.rateRewardPillText, appRatingClaimed && styles.rateRewardPillTextClaimed]}>
                    {appRatingClaimed ? '150 Points ✓' : 'Earn 150 Points'}
                  </Text>
                </View>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>
          </View>

          {/* ─── SUPPORT & PLATFORM (THE THREE TOGGLES) ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>SUPPORT &amp; PLATFORM</Text>
          </View>
          <View style={styles.bigThreeRow}>
            {/* 1. Support */}
            <TouchableOpacity
              style={styles.bigCard}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Support')}
            >
              <View style={styles.bigCardIconWrap}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M18 10a6 6 0 0 0-12 0v8h3v-6H7v-2a5 5 0 0 1 10 0v2h-2v6h3v-8z" />
                  <Path d="M9 18h6" />
                </Svg>
              </View>
              <Text style={styles.bigCardTitle}>Support</Text>
              <Text style={styles.bigCardSub}>24/7 Assistance</Text>
            </TouchableOpacity>

            {/* 2. About Cikka */}
            <TouchableOpacity
              style={styles.bigCard}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('About')}
            >
              <View style={styles.bigCardIconWrap}>
                <CikkaLogo size={22} variant="purple" />
              </View>
              <Text style={styles.bigCardTitle}>About Cikka</Text>
              <Text style={styles.bigCardSub}>The Platform</Text>
            </TouchableOpacity>

            {/* 3. Privacy Policy & Terms */}
            <TouchableOpacity
              style={styles.bigCard}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Terms')}
            >
              <View style={styles.bigCardIconWrap}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </Svg>
              </View>
              <Text style={styles.bigCardTitle}>Privacy &amp; Terms</Text>
              <Text style={styles.bigCardSub}>RBI &amp; Legal</Text>
            </TouchableOpacity>
          </View>

          {/* ── Sign Out Button ── */}
          <TouchableOpacity
            style={styles.signOutBtn}
            onPress={() => handleProfileItem('Logout')}
            activeOpacity={0.75}
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <Polyline points="16 17 21 12 16 7" />
              <Line x1="21" y1="12" x2="9" y2="12" />
            </Svg>
            <Text style={styles.signOutText}>Sign Out of Cikka</Text>
          </TouchableOpacity>

          {/* Footer Version */}
          <Text style={styles.versionText} selectable>{getAppVersionLabel()}</Text>
        </ScrollView>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── PROFILE PHOTO ACTION SHEET DRAWER ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={photoSheetVisible}
          onClose={() => setPhotoSheetVisible(false)}
          containerStyle={styles.photoSheetContainer}
        >
          <View style={styles.photoSheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Profile Photo</Text>
              <Text style={styles.sheetSubtitle}>Manage your display picture</Text>
            </View>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
              onPress={() => setPhotoSheetVisible(false)}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 10, marginVertical: 14 }}>
            {/* Option 1: Choose from Gallery / Storage */}
            <TouchableOpacity
              style={styles.sheetOptionBtn}
              activeOpacity={0.8}
              onPress={handlePickFromGallery}
            >
              <View style={styles.optionIconBox}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2}>
                  <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <Circle cx="8.5" cy="8.5" r="1.5" />
                  <Polyline points="21 15 16 10 5 21" />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>{photoUri ? 'Choose New from Gallery / Storage' : 'Choose from Gallery / Storage'}</Text>
                <Text style={styles.optionSub}>Select image from device storage (Max 2MB)</Text>
              </View>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2}>
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </TouchableOpacity>

            {/* Option 2: Take Photo with Camera */}
            <TouchableOpacity
              style={styles.sheetOptionBtn}
              activeOpacity={0.8}
              onPress={handleTakePhoto}
            >
              <View style={styles.optionIconBox}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2}>
                  <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <Circle cx="12" cy="13" r="4" />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>Take Photo</Text>
                <Text style={styles.optionSub}>Capture photo using camera</Text>
              </View>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2}>
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </TouchableOpacity>

            {/* Option 3: Delete Image */}
            {photoUri && (
              <TouchableOpacity
                style={styles.sheetOptionBtn}
                activeOpacity={0.8}
                onPress={handleRemoveProfileImage}
              >
                <View style={[styles.optionIconBox, { backgroundColor: '#fee2e2' }]}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2}>
                    <Polyline points="3 6 5 6 21 6" />
                    <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optionTitle, { color: '#ef4444' }]}>Delete Image</Text>
                  <Text style={styles.optionSub}>Remove photo and use default initials</Text>
                </View>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2.2}>
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.cancelBtn}
            activeOpacity={0.8}
            onPress={() => setPhotoSheetVisible(false)}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── SAVED CARDS MODAL DRAWER (PIXEL-PERFECT VERTICAL METAL CARDS) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'cards'}
          onClose={() => setActiveDrawer('none')}
          floating
        >
          {/* Header: Saved Cards (count) on left, +Add pill button on right */}
          <View style={styles.cardsDrawerHeader}>
            <Text style={styles.savedCardsHeaderTitle}>Saved Cards ({displayCards.length})</Text>
            <TouchableOpacity
              style={styles.addCardCapsuleBtn}
              activeOpacity={0.85}
              onPress={() => {
                setActiveDrawer('none');
                handleDismiss();
                later(() => onNavigate?.('add-card'), 150);
              }}
            >
              <Text style={styles.addCardCapsuleBtnText}>add new</Text>
            </TouchableOpacity>
          </View>

          {displayCards.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No Cards Saved</Text>
              <Text style={styles.emptySub}>Link your credit cards to track dues and earn rewards.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              decelerationRate="fast"
              snapToInterval={CARD_SNAP_INTERVAL}
              snapToAlignment="start"
              disableIntervalMomentum={true}
              style={styles.cardsScrollView}
              contentContainerStyle={[
                styles.cardsCarouselContent,
                { paddingHorizontal: Math.max(16, (SCREEN_WIDTH - 28 - CARD_WIDTH) / 2) },
              ]}
            >
              {displayCards.map((c, i) => {
                const cardArtId = (c as any).artId as string | undefined;
                const gradColors: readonly [string, string, string] =
                  i === 0
                    ? ['#07152b', '#004c8f', '#031b38']
                    : i === 1
                      ? ['#2b0b08', '#a32a19', '#40100c']
                      : ['#280816', '#861f41', '#3b091e'];
                const contrast = resolveCardContrast({ artId: cardArtId, colors: gradColors });
                const halo = cardArtId ? textHaloForInk(contrast.inkColor) : null;
                return (
                  <View
                    key={c.id}
                    style={[
                      styles.metalCreditCard,
                      {
                        width: CARD_WIDTH,
                        height: CARD_HEIGHT,
                        backgroundColor: gradColors[0],
                      },
                    ]}
                  >
                    {/* Rich Bank Gradient */}
                    <LinearGradient
                      colors={gradColors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />

                    {/* Card art (rotated to fit this vertical card) */}
                    {cardArtId ? (
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          width: CARD_HEIGHT,
                          height: CARD_WIDTH,
                          left: (CARD_WIDTH - CARD_HEIGHT) / 2,
                          top: (CARD_HEIGHT - CARD_WIDTH) / 2,
                          transform: [{ rotate: '90deg' }],
                        }}
                      >
                        <CardArtLayer artId={cardArtId} width={CARD_HEIGHT} height={CARD_WIDTH} />
                      </View>
                    ) : null}

                    {/* Ambient Metallic Gloss Overlay */}
                    <LinearGradient
                      colors={
                        contrast.isLight
                          ? ['rgba(255,255,255,0.26)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.20)']
                          : ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.02)', 'rgba(0,0,0,0.25)']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />

                    {/* Top Row: Bank Name */}
                    <View style={styles.cardTopRow}>
                      <View>
                        <Text style={[styles.cardBankTitle, { color: contrast.inkColor }, halo]}>
                          {c.name || 'CREDIT CARD'}
                        </Text>
                        <Text style={[styles.cardVerifiedTag, { color: contrast.inkSoftColor }, halo]}>
                          LINKED &amp; VERIFIED
                        </Text>
                      </View>
                    </View>

                    {/* Middle Section: Gold EMV Chip, Contactless Wave & Masked Digits */}
                    <View style={styles.cardMiddleRow}>
                      <View style={styles.chipContactlessRow}>
                        {/* Gold Brass EMV Smart Chip */}
                        <View style={styles.emvChipBox}>
                          <LinearGradient
                            colors={['#fde68a', '#f59e0b', '#b45309']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          <View style={styles.chipGridLineH} />
                          <View style={styles.chipGridLineV} />
                          <View style={styles.chipCenterCircle} />
                        </View>

                        {/* Contactless Wave SVG */}
                        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={withAlpha(contrast.inkColor, 0.8)} strokeWidth={2}>
                          <Path d="M8.5 14.5A4.5 4.5 0 0 0 12 16a4.5 4.5 0 0 0 3.5-1.5" />
                          <Path d="M6 12a8.5 8.5 0 0 1 12 0" />
                          <Path d="M3.5 9.5a12.5 12.5 0 0 1 17 0" />
                        </Svg>
                      </View>

                      {/* Monospace Masked Card Number */}
                      <Text style={[styles.cardMaskedDigits, { color: contrast.inkColor }, halo]}>
                        •••• •••• •••• {c.last || '4821'}
                      </Text>
                    </View>

                    {/* Bottom Section: Cardholder, Outstanding & Remove Card Button */}
                    <View style={styles.cardBottomRow}>
                      <View style={styles.cardMetaRow}>
                        <View>
                          <Text style={[styles.cardMetaLabel, { color: contrast.inkSoftColor }, halo]}>
                            CARDHOLDER
                          </Text>
                          <Text style={[styles.cardMetaValue, { color: contrast.inkColor }, halo]}>
                            {c.cardholder || (userName ? userName.toUpperCase() : 'CIKKA MEMBER')}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={[styles.cardMetaLabel, { color: contrast.inkSoftColor }, halo]}>
                            OUTSTANDING
                          </Text>
                          <Text style={[styles.cardOutstandingValue, { color: contrast.inkColor }, halo]}>
                            {c.balance || '₹28,450.00'}
                          </Text>
                        </View>
                      </View>

                      {/* Minimal & Visible Remove Saved Card Button (Only if more than 1 card exists) */}
                      {displayCards.length > 1 && (
                        <TouchableOpacity hitSlop={hitSlopFor(34)}
                          style={[
                            styles.cardRemoveBtn,
                            contrast.isLight && {
                              backgroundColor: 'rgba(15, 23, 42, 0.10)',
                              borderColor: 'rgba(15, 23, 42, 0.18)',
                            },
                          ]}
                          activeOpacity={0.75}
                          onPress={() => setCardToRemove({ id: c.id, name: c.name || 'Credit Card' })}
                        >
                          <Svg width={13.5} height={13.5} viewBox="0 0 24 24" fill="none" stroke={contrast.inkColor} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                            <Polyline points="3 6 5 6 21 6" />
                            <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </Svg>
                          <Text style={[styles.cardRemoveBtnText, { color: contrast.inkColor }]}>
                            Remove Saved Card
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}

          {/* Bottom Sticky Done Button */}
          <TouchableOpacity
            style={styles.cardsDoneBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('none')}
          >
            <Text style={styles.cardsDoneBtnText}>Done</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── BANK ACCOUNTS MODAL DRAWER ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'bankAccounts'}
          onClose={() => setActiveDrawer('none')}
          containerStyle={{ paddingTop: 20, paddingBottom: 32 }}
        >
          {/* Header: Title on left, circular close button on right */}
          <View style={styles.bankDrawerHeader}>
            <Text style={styles.bankSheetTitle}>Bank Accounts</Text>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
              onPress={() => setActiveDrawer('none')}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Section Subheader Row (Matching Reference Screenshot) */}
          <View style={styles.bankSubheaderRow}>
            <Text style={styles.bankSubheaderLeft}>
              LINKED BANK ACCOUNTS
            </Text>
            <Text style={styles.bankSubheaderRight}>
              RBI Tokenized
            </Text>
          </View>

          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 12, paddingVertical: 4 }}>
              {/* Account 1: HDFC Bank Salary A/c */}
              <View style={styles.bankAccountRow}>
                <Image source={BANK_IMAGE_MAP.hdfc} style={{ width: 34, height: 34 }} contentFit="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankAccountName}>HDFC Bank Salary A/c</Text>
                  <Text style={styles.bankAccountSub}>A/c •••• 4912 • Holding HDFC Regalia (•••• 4821)</Text>
                </View>
                <Text style={styles.primaryAccountTag}>• Primary</Text>
              </View>

              {/* Account 2: ICICI Bank Wealth A/c */}
              <View style={styles.bankAccountRow}>
                <Image source={BANK_IMAGE_MAP.icici} style={{ width: 34, height: 34 }} contentFit="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankAccountName}>ICICI Bank Wealth A/c</Text>
                  <Text style={styles.bankAccountSub}>A/c •••• 8820 • Holding ICICI Platinum (•••• 9012)</Text>
                </View>
                <Text style={styles.verifiedTag}>Verified</Text>
              </View>

              {/* Account 3: Axis Bank Privilege A/c */}
              <View style={styles.bankAccountRow}>
                <Image source={BANK_IMAGE_MAP.axis} style={{ width: 34, height: 34 }} contentFit="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankAccountName}>Axis Bank Privilege A/c</Text>
                  <Text style={styles.bankAccountSub}>A/c •••• 3311 • Holding Axis Vistara (•••• 3341)</Text>
                </View>
                <Text style={styles.verifiedTag}>Verified</Text>
              </View>
            </View>
          </ScrollView>

          {/* Bottom Sticky Done Button */}
          <TouchableOpacity
            style={styles.cardsDoneBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('none')}
          >
            <Text style={styles.cardsDoneBtnText}>Done</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── EMAIL STATEMENT DIALOG ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'emailStatement'}
          onClose={() => setActiveDrawer('none')}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.sheetTitle}>Email PDF Statement</Text>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
              onPress={() => setActiveDrawer('none')}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 14, paddingVertical: 8 }}>
            <View style={styles.stmtCard}>
              <Text style={styles.stmtTitle}>{currentStmtDocTitle}</Text>
              <Text style={styles.stmtSub}>Encrypted PDF document • Instant dispatch</Text>
            </View>

            <View>
              <Text style={styles.inputLabel}>Destination Email ID</Text>
              <TextInput
                style={styles.textInput}
                value={targetEmailStmt}
                onChangeText={setTargetEmailStmt}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.autoEmailCard}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.autoEmailTitle}>Always send on this email</Text>
                <Text style={styles.autoEmailSub}>Automatically dispatch all future PDF receipts to this email ID</Text>
              </View>
              <TouchableOpacity accessibilityRole="switch" accessibilityState={{ checked: alwaysSendEmail }} accessibilityLabel="Always send email"
                style={[styles.toggleSwitch, alwaysSendEmail && styles.toggleSwitchOn]}
                onPress={() => setAlwaysSendEmail(!alwaysSendEmail)}
              >
                <View style={[styles.toggleCircle, alwaysSendEmail && styles.toggleCircleOn]} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.primaryCtaBtn}
            activeOpacity={0.88}
            onPress={() => {
              showToast(`📧 Statement dispatched to ${targetEmailStmt}`);
              setActiveDrawer('statementDispatched');
            }}
          >
            <Text style={styles.primaryCtaBtnText}>Send PDF Statement</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── PDF STATEMENT DISPATCHED CONFIRMATION POPUP ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'statementDispatched'}
          onClose={() => setActiveDrawer('none')}
        >
          <View style={styles.dispatchedContent}>
            <View style={{ alignItems: 'flex-end', width: '100%', marginBottom: 4 }}>
              <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
                onPress={() => setActiveDrawer('none')}
                style={styles.modalCloseBtn}
                activeOpacity={0.7}
              >
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            <View style={styles.dispatchedIconCircle}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <Polyline points="22 4 12 14.01 9 11.01" />
              </Svg>
            </View>

            <Text style={styles.dispatchedTitle}>PDF Statement Dispatched!</Text>
            <Text style={styles.dispatchedSub}>
              Now you'll receive your statements on{' '}
              <Text style={styles.dispatchedEmailBold}>{targetEmailStmt || user?.email || 'your registered email'}</Text>
            </Text>

            <View style={styles.dispatchedPillBadge}>
              <View style={styles.dispatchedPillDot} />
              <Text style={styles.dispatchedPillText}>
                {currentStmtDocTitle || 'Payment Receipt'}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.primaryCtaBtn, { marginTop: 22, width: '100%' }]}
              activeOpacity={0.88}
              onPress={() => setActiveDrawer('none')}
            >
              <Text style={styles.primaryCtaBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── MY ORDERS MODAL DRAWER ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'orders'}
          onClose={() => {
            setHighlightedOrderId(null);
            setActiveDrawer('none');
          }}
          containerStyle={{ height: Math.min(SCREEN_HEIGHT * 0.86, 700), width: '100%' }}
        >
          {/* Header */}
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>My Orders</Text>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(34)}
              onPress={() => {
                setHighlightedOrderId(null);
                setActiveDrawer('none');
              }}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Filter Tabs Bar — Segmented Control Matching Statement View All */}
          {(() => {
            const myOrdersOnly = userOrders.filter((o) => o.type !== 'PAYMENT');
            return (
              <>
                <View style={styles.viewAllFilterRow}>
                  {[
                    { id: 'all', label: `All Orders (${myOrdersOnly.length})` },
                    { id: 'transit', label: `In Transit (${myOrdersOnly.filter((o) => o.status === 'IN_TRANSIT').length})` },
                    { id: 'delivered', label: `Delivered (${myOrdersOnly.filter((o) => o.status === 'DELIVERED').length})` },
                  ].map((tab) => {
                    const isActive = orderFilterTab === tab.id;
                    return (
                      <TouchableOpacity
                        key={tab.id}
                        style={[
                          styles.viewAllFilterTab,
                          isActive && styles.viewAllFilterTabActive,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => setOrderFilterTab(tab.id as any)}
                      >
                        <Text
                          style={[
                            styles.viewAllFilterTabText,
                            isActive && styles.viewAllFilterTabTextActive,
                          ]}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.8}
                        >
                          {tab.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Orders Scrollable List */}
                <ScrollView
                  ref={ordersScrollRef}
                  style={{ flex: 1 }}
                  contentContainerStyle={{ flexGrow: 1, paddingBottom: 10 }}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={{ gap: 14, flexGrow: 1 }}>
                    {(() => {
                      const filteredOrders = myOrdersOnly.filter((o) => {
                        if (orderFilterTab === 'transit') return o.status === 'IN_TRANSIT';
                        if (orderFilterTab === 'delivered') return o.status === 'DELIVERED';
                        return true;
                      });

                      if (filteredOrders.length === 0) {
                        return (
                          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 4 }}>
                              No orders yet
                            </Text>
                            <Text style={{ fontSize: 13, color: '#64748b', textAlign: 'center', marginBottom: 16 }}>
                              Your Cikka Mall purchases and vouchers will appear here.
                            </Text>
                            {onNavigate && (
                              <TouchableOpacity hitSlop={hitSlopFor(38)}
                                style={styles.orderLavenderBtn}
                                activeOpacity={0.85}
                                onPress={() => {
                                  setActiveDrawer('none');
                                  onNavigate('mall');
                                }}
                              >
                                <Text style={styles.orderLavenderBtnText}>Browse Cikka Mall</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        );
                      }

                      return filteredOrders.map((order) => {
                        const isPayment = order.type === 'PAYMENT';
                        const isInTransit = order.status === 'IN_TRANSIT';
                        const isDelivered = order.status === 'DELIVERED' || order.status === 'SUCCESS';

                        if (isPayment) {
                          return (
                            <View key={order.id} style={styles.exactOrderCard}>
                              <View style={styles.orderCardHeaderRow}>
                                <Text style={styles.orderCardIdDateText}>
                                  <Text style={styles.orderCardIdBold}>{order.id}</Text>
                                  <Text style={{ color: '#94a3b8' }}>  •  </Text>
                                  <Text style={styles.orderCardDateText}>{order.date}</Text>
                                </Text>
                                <View style={styles.orderStatusBadge}>
                                  <View style={[styles.orderStatusDot, { backgroundColor: '#059669' }]} />
                                  <Text style={[styles.orderStatusBadgeText, { color: '#059669' }]}>
                                    PAYMENT SUCCESSFUL
                                  </Text>
                                </View>
                              </View>

                              {/* Payment Details Box */}
                              <View style={styles.exactPaymentBox}>
                                <View style={styles.paymentBankRow}>
                                  <View style={{ flex: 1, paddingRight: 8 }}>
                                    <Text style={styles.paymentBankTitle}>{order.title}</Text>
                                    <Text style={styles.paymentBankSub}>{order.paymentBank || order.variant}</Text>
                                  </View>
                                  <Text style={styles.paymentAmountText}>{order.paymentAmount || order.price}</Text>
                                </View>

                              </View>

                              <Text style={styles.exactOrderSubtext}>{order.statusSubtext}</Text>

                              <View style={styles.exactOrderActionsRowEnd}>
                                <TouchableOpacity hitSlop={hitSlopFor(38)}
                                  style={styles.orderLightBtn}
                                  activeOpacity={0.8}
                                  onPress={() => {
                                    setActiveDrawer('none');
                                    openStatementsPage();
                                  }}
                                >
                                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                    <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <Polyline points="14 2 14 8 20 8" />
                                  </Svg>
                                  <Text style={styles.orderLightBtnText}>View Receipt</Text>
                                </TouchableOpacity>

                                <TouchableOpacity hitSlop={hitSlopFor(38)}
                                  style={styles.orderLavenderBtn}
                                  activeOpacity={0.8}
                                  onPress={() => {
                                    setActiveDrawer('cards');
                                  }}
                                >
                                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                    <Rect x="2" y="5" width="20" height="14" rx="2" />
                                    <Line x1="2" y1="10" x2="22" y2="10" />
                                  </Svg>
                                  <Text style={styles.orderLavenderBtnText}>Manage Card</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          );
                        }

                        return (
                          <View
                            key={order.id}
                            onLayout={(e) => {
                              orderCardYRef.current[order.id] = e.nativeEvent.layout.y;
                            }}
                            style={[
                              styles.exactOrderCard,
                              highlightedOrderId === order.id && {
                                borderColor: '#7c3aed',
                                borderWidth: 1.5,
                              },
                            ]}
                          >
                            {/* Top Row: Order ID + Date on Left, Status Badge on Right */}
                            <View style={styles.orderCardHeaderRow}>
                              <Text style={styles.orderCardIdDateText}>
                                <Text style={styles.orderCardIdBold}>{order.id}</Text>
                                <Text style={{ color: '#94a3b8' }}>  •  </Text>
                                <Text style={styles.orderCardDateText}>{order.date}</Text>
                              </Text>

                              <View style={styles.orderStatusBadge}>
                                <View
                                  style={[
                                    styles.orderStatusDot,
                                    isInTransit && { backgroundColor: '#f59e0b' },
                                    isDelivered && { backgroundColor: '#10b981' },
                                    order.status === 'CANCELLED' && { backgroundColor: '#ef4444' },
                                    order.status === 'EXCHANGE_IN_PROGRESS' && { backgroundColor: '#8b5cf6' },
                                  ]}
                                />
                                <Text
                                  style={[
                                    styles.orderStatusBadgeText,
                                    isInTransit && { color: '#b45309' },
                                    isDelivered && { color: '#1e293b' },
                                    order.status === 'CANCELLED' && { color: '#ef4444' },
                                    order.status === 'EXCHANGE_IN_PROGRESS' && { color: '#8b5cf6' },
                                  ]}
                                >
                                  {isInTransit ? 'IN TRANSIT' : isDelivered ? 'DELIVERED' : order.statusText.toUpperCase()}
                                </Text>
                              </View>
                            </View>

                            {/* Product Details White Box */}
                            <View style={styles.exactOrderProductBox}>
                              {order.image ? (
                                <Image
                                  source={{ uri: order.image }}
                                  style={styles.exactOrderProductImg}
                                  contentFit="cover"
                                  cachePolicy="memory-disk"
                                  transition={0}
                                />
                              ) : (
                                <View style={[styles.exactOrderProductImg, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' }]}>
                                  <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                  </Svg>
                                </View>
                              )}
                              <View style={{ flex: 1, justifyContent: 'center' }}>
                                <Text style={styles.exactOrderBrandTag}>{order.brand.toUpperCase()}{order.isReplacement ? '  ·  REPLACEMENT' : ''}</Text>
                                <Text style={styles.exactOrderTitleText} numberOfLines={1}>
                                  {order.title}
                                </Text>
                                <Text style={styles.exactOrderVariantText}>{order.variant}</Text>
                                <View style={styles.exactOrderPriceRow}>
                                  <Text style={styles.exactOrderPointsText}>{order.price}</Text>
                                  <Text style={styles.exactOrderCashText}>{order.cashPaid || '₹0.00'}</Text>
                                </View>
                              </View>
                            </View>

                            {/* Delivery Subtext / Status Info */}
                            {isInTransit ? (
                              <Text style={styles.exactOrderSubtext}>{cleanShippingSubtext(order.statusSubtext)}</Text>
                            ) : (
                              <View style={styles.exactOrderDeliveredInfoRow}>
                                <Text style={styles.exactOrderDeliveredSubtext} numberOfLines={1}>
                                  {cleanShippingSubtext(order.statusSubtext)}
                                </Text>
                                {order.rewardWithdrawn && (
                                  <TouchableOpacity
                                    style={styles.exactOrderWithdrawnBadge}
                                    activeOpacity={0.7}
                                    onPress={() => {
                                      setSelectedOrder(order);
                                      setActiveDrawer('rewardLockInfo');
                                    }}
                                  >
                                    <Text style={styles.exactOrderWithdrawnText}>Reward Withdrawn</Text>
                                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                      <Circle cx="12" cy="12" r="10" />
                                      <Line x1="12" y1="16" x2="12" y2="12" />
                                      <Line x1="12" y1="8" x2="12.01" y2="8" strokeWidth={2.4} />
                                    </Svg>
                                  </TouchableOpacity>
                                )}
                              </View>
                            )}

                            {/* Action Buttons Row */}
                            {isInTransit && (
                              <View style={styles.exactOrderActionsRowEnd}>
                                <TouchableOpacity hitSlop={hitSlopFor(38)}
                                  style={styles.orderLavenderBtn}
                                  activeOpacity={0.8}
                                  onPress={() => {
                                    setSelectedOrder(order);
                                    setActiveDrawer('trackOrder');
                                  }}
                                >
                                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                    <Rect x="1" y="3" width="15" height="13" rx="1" />
                                    <Polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                                    <Circle cx="5.5" cy="18.5" r="2.5" />
                                    <Circle cx="18.5" cy="18.5" r="2.5" />
                                  </Svg>
                                  <Text style={styles.orderLavenderBtnText}>Track Order</Text>
                                </TouchableOpacity>

                                {canCancelOrder(order) && (
                                  <TouchableOpacity hitSlop={hitSlopFor(38)}
                                    style={[styles.orderCancelLightBtn, order.rewardWithdrawn && { opacity: 0.5 }]}
                                    accessibilityState={{ disabled: Boolean(order.rewardWithdrawn) }}
                                    activeOpacity={0.8}
                                    onPress={() => {
                                      setSelectedOrder(order);
                                      if (order.rewardWithdrawn) {
                                        setActiveDrawer('rewardLockInfo');
                                        return;
                                      }
                                      setCancelOrderError(null);
                                      setActiveDrawer('cancelOrder');
                                    }}
                                  >
                                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                      <Circle cx="12" cy="12" r="10" />
                                      <Line x1="15" y1="9" x2="9" y2="15" />
                                      <Line x1="9" y1="9" x2="15" y2="15" />
                                    </Svg>
                                    <Text style={styles.orderCancelLightBtnText}>Cancel Order</Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                            )}

                            {isDelivered && order.returnedSummary && order.returnedSummary.returnedQty > 0 ? (
                              <Text style={{ marginTop: 8, fontSize: 12, color: '#475569', fontWeight: '600' }}>
                                {order.returnedSummary.returnedQty} of {order.returnedSummary.totalQty} items returned
                                {' · '}refund is issued once the seller receives your item
                              </Text>
                            ) : null}
                            {isDelivered && (
                              <View style={{ marginTop: 12 }}>
                                {order.returnWindowEnded ? (
                                  /* Window Ended Layout (Matching Reference Photo 3) */
                                  <View style={styles.exactOrderActionsRow}>
                                    <View style={styles.orderWindowEndedBtn}>
                                      <Text style={styles.orderWindowEndedBtnText}>{order.returnPolicy && /non|exchange only/i.test(order.returnPolicy) ? order.returnPolicy : 'Return Window Ended'}</Text>
                                    </View>

                                    <TouchableOpacity hitSlop={hitSlopFor(38)}
                                      style={styles.orderLightBtn}
                                      activeOpacity={0.8}
                                      onPress={() => {
                                        setActiveDrawer('none');
                                        onNavigate?.('rate-review', {
                                          id: order.id,
                                          title: order.title,
                                          brand: order.brand,
                                          variant: order.variant,
                                          image: order.image,
                                          rating: order.rating,
                                        });
                                      }}
                                    >
                                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                        <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                      </Svg>
                                      <Text style={styles.orderLightBtnText}>
                                        {order.rating ? `${order.rating}★ Reviewed` : 'Write Review'}
                                      </Text>
                                    </TouchableOpacity>
                                  </View>
                                ) : (
                                  /* Within 7 Days Layout (Matching Reference Photo 2) */
                                  <View style={styles.exactOrderActionsRow}>
                                    <TouchableOpacity hitSlop={hitSlopFor(38)}
                                      style={styles.orderLavenderBtn}
                                      activeOpacity={0.8}
                                      onPress={() => {
                                        if (order.canExchange === false) {
                                          showToast('This order cannot be exchanged.');
                                          return;
                                        }
                                        setSelectedOrder(order);
                                        setActiveDrawer('exchangeOrder');
                                      }}
                                    >
                                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                        <Polyline points="23 4 23 10 17 10" />
                                        <Path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                                        <Polyline points="1 20 1 14 7 14" />
                                        <Path d="M3.51 9a9 9 0 0 1 2.12-3.36L1 14" />
                                      </Svg>
                                      <Text style={styles.orderLavenderBtnText}>Exchange Item</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity hitSlop={hitSlopFor(38)}
                                      style={[styles.orderLightBtn, (order.rewardWithdrawn || order.canReturn === false) && { opacity: 0.5 }]}
                                      accessibilityState={{ disabled: Boolean(order.rewardWithdrawn) || order.canReturn === false }}
                                      activeOpacity={0.8}
                                      onPress={() => {
                                        setSelectedOrder(order);
                                        if (order.rewardWithdrawn) {
                                          setActiveDrawer('rewardLockInfo');
                                          return;
                                        }
                                        if (order.canReturn === false) {
                                          showToast('This order cannot be returned.');
                                          return;
                                        }
                                        if (returnReason === 'DAMAGED') setReturnReason('QUALITY');
                                        setActiveDrawer('returnOrder');
                                      }}
                                    >
                                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                        <Polyline points="9 14 4 9 9 4" />
                                        <Path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                                      </Svg>
                                      <Text style={styles.orderLightBtnText}>Return Item</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity hitSlop={hitSlopFor(38)}
                                      style={styles.orderLightBtn}
                                      activeOpacity={0.8}
                                      onPress={() => {
                                        setActiveDrawer('none');
                                        onNavigate?.('rate-review', {
                                          id: order.id,
                                          title: order.title,
                                          brand: order.brand,
                                          variant: order.variant,
                                          image: order.image,
                                          rating: order.rating,
                                        });
                                      }}
                                    >
                                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                        <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                      </Svg>
                                      <Text style={styles.orderLightBtnText}>
                                        {order.rating ? `${order.rating}★ Reviewed` : 'Write Review'}
                                      </Text>
                                    </TouchableOpacity>
                                  </View>
                                )}
                                {!order.isReplacement && (order.canReportDamage ?? order.canReturn) !== false && (
                                  <TouchableOpacity hitSlop={hitSlopFor(38)}
                                    style={[styles.orderLightBtn, { marginTop: 8, borderColor: '#fecdd3' }]}
                                    activeOpacity={0.8}
                                    onPress={() => openDamageClaim(order)}
                                  >
                                    <Text style={[styles.orderLightBtnText, { color: '#be123c' }]}>Report Issue / Replace Item</Text>
                                  </TouchableOpacity>
                                )}
                                {order.damageClaim ? (
                                  <Text style={{ marginTop: 8, fontSize: 12, color: '#be123c', fontWeight: '700' }}>
                                    Damaged item claim · {order.damageClaim.resolution === 'REFUND' ? 'Full refund' : order.damageClaim.resolution === 'REPLACEMENT' ? 'Replacement' : 'Pending review'}
                                    {order.damageClaim.status ? ` · ${order.damageClaim.status.replace(/_/g, ' ').toLowerCase()}` : ''}
                                    {order.damageClaim.replacementOrderId ? ` · Replacement order #${order.damageClaim.replacementOrderId}` : ''}
                                  </Text>
                                ) : null}
                              </View>
                            )}
                          </View>
                        );
                      });
                    })()}
                  </View>
                </ScrollView>
              </>
            );
          })()}

          {/* Done Button */}
          <TouchableOpacity
            style={styles.ordersDoneBtn}
            activeOpacity={0.88}
            onPress={() => {
              setHighlightedOrderId(null);
              setActiveDrawer('none');
            }}
          >
            <Text style={styles.ordersDoneBtnText}>Done</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── LIVE ORDER TRACKING DIALOG (100% Accurate & Premium Flow) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'trackOrder'}
          onClose={() => setActiveDrawer('orders')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.92, 750) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Live Order Tracking</Text>
            <TouchableOpacity accessibilityLabel="Back to orders" hitSlop={hitSlopFor(34)}
              onPress={() => setActiveDrawer('orders')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {selectedOrder && (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.68, 520) }}>
              {/* Top Product Summary Card */}
              <View style={styles.dialogTopProductCard}>
                <Image source={{ uri: selectedOrder.image }} style={styles.dialogTopProductImg} />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Text style={styles.dialogTopBrandTag}>{selectedOrder.brand.toUpperCase()}</Text>
                  <Text style={styles.dialogTopTitleText} numberOfLines={1}>{selectedOrder.title}</Text>
                  <Text style={styles.dialogTopVariantText}>{selectedOrder.variant}</Text>
                </View>
              </View>

              {/* Shipment Overview Box */}
              <View style={styles.trackingShipmentCard}>
                <View style={styles.trackingShipmentTopRow}>
                  <Text style={styles.dialogCourierHeaderText}>DELIVERY DETAILS</Text>
                  <View style={styles.orderStatusBadge}>
                    <View style={[styles.orderStatusDot, { backgroundColor: '#d97706' }]} />
                    <Text style={[styles.orderStatusBadgeText, { color: '#d97706' }]}>IN TRANSIT</Text>
                  </View>
                </View>

                <View style={styles.trackingShipmentAwbRow}>
                  <Text style={styles.trackingShipmentAwbText}>
                    {selectedOrder.trackingNumber
                      ? `${cleanCourierDisplay(selectedOrder.courier)} • AWB ${selectedOrder.trackingNumber}`
                      : selectedOrder.shipwayShipmentId
                        ? `${cleanCourierDisplay(selectedOrder.courier)} • Shipway #${selectedOrder.shipwayShipmentId}`
                        : `${cleanCourierDisplay(selectedOrder.courier)} • #${selectedOrder.shipwayOrderId || selectedOrder.id}`}
                  </Text>
                  <TouchableOpacity
                    style={styles.trackingCopyAwbBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      const trackVal =
                        selectedOrder.trackingNumber ||
                        selectedOrder.shipwayShipmentId ||
                        selectedOrder.shipwayOrderId ||
                        selectedOrder.id;
                      copyToClipboard(String(trackVal));
                      showToast(`📋 Copied ${trackVal}!`);
                    }}
                  >
                    <Text style={styles.trackingCopyAwbBtnText}>
                      {selectedOrder.trackingNumber ? 'Copy AWB' : 'Copy ID'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.trackingPartnerRow}>
                  <Text style={styles.trackingPartnerText}>Delivery Executive Assigned • Rajesh S.</Text>
                  <TouchableOpacity
                    style={styles.trackingCallBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      showToast('📞 Connecting to Delivery Executive...');
                      Linking.openURL('tel:+919820154321').catch(() => { });
                    }}
                  >
                    <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </Svg>
                    <Text style={styles.trackingCallBtnText}>Call</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.dialogCourierNoteText}>
                  Estimated Delivery: <Text style={{ fontWeight: '700', color: '#0f172a' }}>Thursday, 02 Oct 2026 • by 8:00 PM</Text>
                </Text>
              </View>

              {/* Stepper Timeline */}
              <Text style={styles.dialogSectionLabel}>DELIVERY PROGRESS TIMELINE</Text>
              <View style={styles.trackingTimelineContainer}>
                {selectedOrder.trackingHistory?.map((step, idx) => {
                  const isLast = idx === (selectedOrder.trackingHistory?.length || 1) - 1;
                  return (
                    <View key={idx} style={styles.trackingTimelineItem}>
                      <View style={styles.trackingTimelineLeft}>
                        {step.done ? (
                          <View style={styles.trackingTimelineDotDone}>
                            <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                              <Polyline points="20 6 9 17 4 12" />
                            </Svg>
                          </View>
                        ) : step.current ? (
                          <View style={styles.trackingTimelineDotCurrent}>
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#ffffff' }} />
                          </View>
                        ) : (
                          <View style={styles.trackingTimelineDotUpcoming} />
                        )}
                        {!isLast && (
                          <View style={[styles.trackingTimelineLine, step.done && styles.trackingTimelineLineDone]} />
                        )}
                      </View>

                      <View style={styles.trackingTimelineRight}>
                        <Text style={[styles.trackingStepTitle, step.current && styles.trackingStepTitleCurrent]}>
                          {step.step}
                        </Text>
                        <Text style={styles.trackingStepDate}>{step.date}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Delivery Destination Card */}
              <View style={styles.trackingDestinationCard}>
                <Text style={styles.dialogCourierHeaderText}>DELIVERY DESTINATION</Text>
                <Text style={[styles.dialogCourierAddressText, { marginTop: 6 }]}>
                  {selectedOrder?.shippingAddress || 'Delivery address unavailable for this order'}
                </Text>
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={styles.dialogPrimaryBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('orders')}
          >
            <Text style={styles.dialogPrimaryBtnText}>Done</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── CANCEL ORDER DIALOG ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'cancelOrder'}
          onClose={() => setActiveDrawer('orders')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.92, 750) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Cancel Order #{selectedOrder?.id}</Text>
            <TouchableOpacity accessibilityLabel="Back to orders" hitSlop={hitSlopFor(34)}
              onPress={() => setActiveDrawer('orders')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {selectedOrder && (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.68, 520) }}>
              {/* Top Product Summary Card */}
              <View style={styles.dialogTopProductCard}>
                <Image
                  source={{ uri: selectedOrder.image }}
                  style={styles.dialogTopProductImg}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={0}
                />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Text style={styles.dialogTopBrandTag}>{selectedOrder.brand.toUpperCase()}</Text>
                  <Text style={styles.dialogTopTitleText} numberOfLines={1}>{selectedOrder.title}</Text>
                  <Text style={styles.dialogTopVariantText}>{selectedOrder.variant}</Text>
                </View>
              </View>

              {/* Early Withdrawal Caution if applicable */}
              {selectedOrder.rewardWithdrawn && (
                <View style={[styles.dialogCourierCard, { backgroundColor: '#fff1f2', borderColor: '#fecdd3', marginVertical: 8 }]}>
                  <Text style={[styles.dialogCourierHeaderText, { color: '#e11d48' }]}>CANCELLATION &amp; RETURN LOCKED</Text>
                  <Text style={[styles.dialogCourierNoteText, { color: '#9f1239', marginTop: 4 }]}>
                    Early withdrawal locks Return &amp; Cancellation for in-transit orders to prevent reward gaming. Replacement &amp; Warranty remains 100% active.
                  </Text>
                </View>
              )}

              {/* Reasons Section */}
              <Text style={styles.dialogSectionLabel}>WHAT IS THE REASON FOR CANCELLATION?</Text>
              {[
                { id: 'mistake', label: 'Ordered by mistake', sub: 'Accidentally tapped redeem or selected wrong product' },
                { id: 'delay', label: 'Delivery time is longer than expected', sub: 'Need product sooner for an occasion' },
                { id: 'mind', label: 'Changed my mind / Want different product', sub: 'Will redeem a different luxury privilege instead' },
                { id: 'address', label: 'Incorrect shipping address entered', sub: 'Need to update shipping address for future redemptions' },
                { id: 'offer', label: 'Found better privilege / redemption offer', sub: 'Prefer to save CI points for exclusive travel & dining' },
              ].map((r) => {
                const isSelected = cancelReason === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={[styles.luxurySelectCard, isSelected && styles.luxurySelectCardActive]}
                    activeOpacity={0.82}
                    onPress={() => setCancelReason(r.id)}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.luxurySelectTitle, isSelected && styles.luxurySelectTitleActive]}>{r.label}</Text>
                      <Text style={styles.luxurySelectSub}>{r.sub}</Text>
                    </View>
                    <View style={[styles.luxurySelectCheckWrap, isSelected && styles.luxurySelectCheckWrapActive]}>
                      {isSelected && <View style={styles.luxurySelectDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* Refund Box */}
              <View style={styles.dialogCourierCard}>
                <Text style={styles.dialogCourierHeaderText}>INSTANT REFUND</Text>
                <Text style={styles.dialogCourierAddressText}>
                  CI Points used for this order go back to your CI Points balance, and cashback used goes back to your Apply Cashback balance, instantly.
                </Text>
                <Text style={styles.dialogCourierNoteText}>
                  Any fee paid by UPI or card is refunded to the same account within 2 to 4 business days. You can cancel only until the order is dispatched.
                </Text>
              </View>
              {cancelOrderError && (
                <Text style={{ color: '#e11d48', fontSize: 13, fontWeight: '600', marginTop: 10, lineHeight: 18 }}>
                  {cancelOrderError}
                </Text>
              )}
            </ScrollView>
          )}

          <TouchableOpacity
            style={[styles.dialogDangerBtn, isCancellingOrder && { opacity: 0.6 }]}
            activeOpacity={0.88}
            disabled={isCancellingOrder}
            onPress={handleConfirmCancelOrder}
          >
            {isCancellingOrder ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.dialogDangerBtnText}>Confirm Cancellation</Text>
            )}
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── REQUEST ITEM EXCHANGE DIALOG (100% Match to Reference Screenshot) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'exchangeOrder'}
          onClose={() => setActiveDrawer('orders')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.92, 750) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Request Item Exchange</Text>
            <TouchableOpacity accessibilityLabel="Back to orders" hitSlop={hitSlopFor(34)}
              onPress={() => setActiveDrawer('orders')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {selectedOrder && (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.68, 520) }}>
              {/* Top Product Summary Card */}
              <View style={styles.dialogTopProductCard}>
                <Image
                  source={{ uri: selectedOrder.image }}
                  style={styles.dialogTopProductImg}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={0}
                />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Text style={styles.dialogTopBrandTag}>{selectedOrder.brand.toUpperCase()}</Text>
                  <Text style={styles.dialogTopTitleText} numberOfLines={1}>{selectedOrder.title}</Text>
                  <Text style={styles.dialogTopVariantText}>{selectedOrder.variant}</Text>
                </View>
              </View>

              {/* Cause for Exchange Section */}
              <Text style={styles.dialogSectionLabel}>WHAT IS THE CAUSE FOR EXCHANGE?</Text>
              {[
                { id: 'SIZE', label: 'Size / Fit Issue', sub: 'Item is too small, too large, or fit needs adjustment' },
                { id: 'DAMAGED', label: 'Damaged or Defective Product', sub: 'Scuffs, hardware fault, or defective upon unboxing' },
                { id: 'WRONG_ITEM', label: 'Received Wrong Item / Variant / Color', sub: 'Delivered item differs from your original selection' },
                { id: 'QUALITY', label: 'Quality or Finish Not as Expected', sub: 'Material or finish does not meet your luxury expectations' },
                { id: 'MISSING_PARTS', label: 'Missing Accessories / Parts', sub: 'Missing cable, smart case, or documentation' },
              ].map((c) => {
                const isSelected = exchangeCause === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.luxurySelectCard, isSelected && styles.luxurySelectCardActive]}
                    activeOpacity={0.82}
                    onPress={() => setExchangeCause(c.id)}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.luxurySelectTitle, isSelected && styles.luxurySelectTitleActive]}>{c.label}</Text>
                      <Text style={styles.luxurySelectSub}>{c.sub}</Text>
                    </View>
                    <View style={[styles.luxurySelectCheckWrap, isSelected && styles.luxurySelectCheckWrapActive]}>
                      {isSelected && <View style={styles.luxurySelectDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* Courier Pickup Box */}
              <View style={styles.dialogCourierCard}>
                <View style={styles.dialogCourierHeaderRow}>
                  <Text style={styles.dialogCourierHeaderText}>PICKUP &amp; REPLACEMENT DELIVERY</Text>
                  <TouchableOpacity
                    style={styles.dialogEditBtn}
                    activeOpacity={0.7}
                    onPress={() => setActiveDrawer('editExchangeAddress')}
                  >
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </Svg>
                    <Text style={styles.dialogEditBtnText}>Edit</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.dialogCourierAddressText}>
                  {customExchangeAddr || selectedOrder?.shippingAddress || 'Tap Edit to choose a saved address'}
                </Text>
                <Text style={styles.dialogCourierNoteText}>
                  Replacement pick-up scheduled for tomorrow.
                </Text>
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={styles.dialogPrimaryBtn}
            activeOpacity={0.88}
            onPress={() => {
              if (!selectedOrder?.isLive) {
                showToast('Exchanges are available for Cikka Mall orders placed in the app.');
                setActiveDrawer('orders');
                return;
              }
              // Pick the replacement in Cikka Mall; checkout checks eligibility with the server
              // (GET /returns/exchange/eligibility) and charges or refunds only the difference.
              const exItem = selectedOrder.items?.find((it) => it.canExchange !== false) || selectedOrder.items?.[0];
              setActiveDrawer('none');
              onNavigate?.('mall', {
                exchangeContext: JSON.stringify({
                  originalOrderId: selectedOrder.internalId || selectedOrder.id,
                  originalOrderNumber: selectedOrder.id,
                  originalOrderPrice: selectedOrder.totalAmount ?? 0,
                  originalTitle: selectedOrder.title,
                  ...(exItem ? { originalProductId: exItem.productId } : {}),
                  ...(exItem?.variantId ? { originalVariantId: exItem.variantId } : {}),
                }),
              });
            }}
          >
            <Text style={styles.dialogPrimaryBtnText}>Submit Exchange Request</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── REQUEST ITEM RETURN DIALOG ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'returnOrder'}
          onClose={() => setActiveDrawer('orders')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.92, 750) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Request Item Return</Text>
            <TouchableOpacity accessibilityLabel="Back to orders" hitSlop={hitSlopFor(34)}
              onPress={() => setActiveDrawer('orders')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {selectedOrder && (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.68, 520) }}>
              {/* Top Product Summary Card */}
              <View style={styles.dialogTopProductCard}>
                <Image
                  source={{ uri: selectedOrder.image }}
                  style={styles.dialogTopProductImg}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={0}
                />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Text style={styles.dialogTopBrandTag}>{selectedOrder.brand.toUpperCase()}</Text>
                  <Text style={styles.dialogTopTitleText} numberOfLines={1}>{selectedOrder.title}</Text>
                  <Text style={styles.dialogTopVariantText}>{selectedOrder.variant}</Text>
                </View>
              </View>

              {/* Item picker + quantity stepper (partial returns) */}
              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                <>
                  <Text style={styles.dialogSectionLabel}>
                    {selectedOrder.items.length > 1 ? 'WHICH ITEM ARE YOU RETURNING?' : 'ITEM TO RETURN'}
                  </Text>
                  {selectedOrder.items.map((it) => {
                    const isSel = returnItemId === it.productId;
                    const maxQty = returnableOf(it);
                    const eligible = canReturnItem(it);
                    const statusLabel = it.hasActiveReturn
                      ? 'Return requested'
                      : (it.returnedQty || 0) >= it.quantity
                        ? 'Return approved - refund issued once the seller receives your item'
                        : (it.returnedQty || 0) > 0
                          ? `${it.returnedQty} of ${it.quantity} returned`
                          : '';
                    return (
                      <View key={`${it.id || it.productId}_${it.variantId || ''}`}>
                        <TouchableOpacity
                          style={[styles.luxurySelectCard, isSel && styles.luxurySelectCardActive, !eligible && { opacity: 0.6 }]}
                          activeOpacity={0.82}
                          disabled={!eligible}
                          onPress={() => {
                            setReturnItemId(it.productId);
                            setReturnQty(Math.max(1, maxQty));
                          }}
                        >
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={[styles.luxurySelectTitle, isSel && styles.luxurySelectTitleActive]} numberOfLines={2}>{it.name}</Text>
                            <Text style={styles.luxurySelectSub}>
                              Qty {it.quantity}
                              {it.returnPolicy ? ` · ${it.returnPolicy}` : ''}
                              {statusLabel ? ` · ${statusLabel}` : ''}
                              {!eligible && !statusLabel && it.returnWindowEnded ? ' · Return window ended' : ''}
                            </Text>
                          </View>
                          <View style={[styles.luxurySelectCheckWrap, isSel && styles.luxurySelectCheckWrapActive]}>
                            {isSel && <View style={styles.luxurySelectDot} />}
                          </View>
                        </TouchableOpacity>
                        {isSel && eligible && it.quantity > 1 ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, paddingBottom: 8 }}>
                            <Text style={styles.luxurySelectSub}>Units to return (max {maxQty})</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                              <TouchableOpacity
                                onPress={() => setReturnQty((q) => Math.max(1, q - 1))}
                                disabled={returnQty <= 1}
                                style={{ opacity: returnQty <= 1 ? 0.4 : 1, padding: 6 }}
                                accessibilityLabel="Decrease quantity"
                              >
                                <Text style={styles.luxurySelectTitle}>-</Text>
                              </TouchableOpacity>
                              <Text style={styles.luxurySelectTitle}>{Math.min(returnQty, maxQty)}</Text>
                              <TouchableOpacity
                                onPress={() => setReturnQty((q) => Math.min(maxQty, q + 1))}
                                disabled={returnQty >= maxQty}
                                style={{ opacity: returnQty >= maxQty ? 0.4 : 1, padding: 6 }}
                                accessibilityLabel="Increase quantity"
                              >
                                <Text style={styles.luxurySelectTitle}>+</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </>
              ) : null}

              {/* Return Policy Notice — Minimal & Premium (No Red, No Border) */}
              <View style={styles.returnWarningCard}>
                <View style={styles.returnWarningIconWrap}>
                  <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.returnWarningTitle}>Return &amp; Verification Policy</Text>
                  <Text style={styles.returnWarningDesc}>
                    Please ensure original luxury packaging, warranty card, security tags, and bundled accessories are intact. Your refund is issued once the seller receives your item. Any cashback you used on this order is returned to your Apply Cashback balance.
                  </Text>
                </View>
              </View>

              {/* Reason for Return Section */}
              <Text style={styles.dialogSectionLabel}>WHAT IS THE REASON FOR RETURN?</Text>
              {[
                { id: 'QUALITY', label: 'Quality or Finish Not as Expected', sub: 'Material or finish does not meet your luxury expectations' },
                { id: 'DAMAGED', label: 'Damaged or Defective Product', sub: 'Scuffs, hardware fault, or defective upon unboxing' },
                { id: 'WRONG_ITEM', label: 'Received Wrong Item / Variant / Color', sub: 'Delivered item differs from your original selection' },
                { id: 'CHANGED_MIND', label: 'No Longer Needed / Changed Mind', sub: 'Decided to retain CI points for other privileges' },
                { id: 'MISSING_PARTS', label: 'Missing Accessories / Parts', sub: 'Missing cable, smart case, or documentation' },
              ].map((r) => {
                const isSelected = returnReason === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={[styles.luxurySelectCard, isSelected && styles.luxurySelectCardActive]}
                    activeOpacity={0.82}
                    onPress={() => setReturnReason(r.id)}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.luxurySelectTitle, isSelected && styles.luxurySelectTitleActive]}>{r.label}</Text>
                      <Text style={styles.luxurySelectSub}>{r.sub}</Text>
                    </View>
                    <View style={[styles.luxurySelectCheckWrap, isSelected && styles.luxurySelectCheckWrapActive]}>
                      {isSelected && <View style={styles.luxurySelectDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}

              {isDamageFlow ? (
                <View style={{ marginBottom: 14 }}>
                  <Text style={styles.dialogSectionLabel}>PHOTOS OF THE DAMAGE (1–2 REQUIRED)</Text>
                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                    {damagePhotos.map((ph) => (
                      <View key={ph.uri} style={{ width: 84, height: 84, borderRadius: 12, overflow: 'hidden', backgroundColor: '#f1f5f9' }}>
                        <Image source={{ uri: ph.uri }} style={{ width: 84, height: 84 }} contentFit="cover" />
                        {ph.uploading ? (
                          <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,23,42,0.45)', alignItems: 'center', justifyContent: 'center' }}>
                            <ActivityIndicator color="#ffffff" />
                            <Text style={{ color: '#fff', fontSize: 10, marginTop: 4 }}>Uploading…</Text>
                          </View>
                        ) : null}
                        {ph.failed ? (
                          <TouchableOpacity
                            onPress={() => uploadDamagePhoto(ph.uri)}
                            style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(190,18,60,0.75)', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Retry</Text>
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity
                          accessibilityLabel="Remove photo"
                          onPress={() => setDamagePhotos((p) => p.filter((x) => x.uri !== ph.uri))}
                          style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(15,23,42,0.7)', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800', lineHeight: 16 }}>×</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                  {damagePhotos.length < 2 ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity hitSlop={hitSlopFor(38)} style={[styles.orderLightBtn, { flex: 1 }]} onPress={() => addDamagePhoto('camera')}>
                        <Text style={styles.orderLightBtnText}>Take Photo</Text>
                      </TouchableOpacity>
                      <TouchableOpacity hitSlop={hitSlopFor(38)} style={[styles.orderLightBtn, { flex: 1 }]} onPress={() => addDamagePhoto('gallery')}>
                        <Text style={styles.orderLightBtnText}>Choose from Gallery</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  <Text style={[styles.dialogSectionLabel, { marginTop: 14 }]}>HOW SHOULD WE RESOLVE IT?</Text>
                  {([
                    { id: 'REPLACEMENT', label: 'Instant free replacement', sub: 'We dispatch a new item; the damaged one is picked up free' },
                    { id: 'REFUND', label: 'Full refund', sub: 'Refund is initiated once your claim is approved' },
                  ] as const).map((o) => {
                    const sel = damageResolution === o.id;
                    return (
                      <TouchableOpacity
                        key={o.id}
                        style={[styles.luxurySelectCard, sel && styles.luxurySelectCardActive]}
                        activeOpacity={0.82}
                        onPress={() => setDamageResolution(o.id)}
                      >
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={[styles.luxurySelectTitle, sel && styles.luxurySelectTitleActive]}>{o.label}</Text>
                          <Text style={styles.luxurySelectSub}>{o.sub}</Text>
                        </View>
                        <View style={[styles.luxurySelectCheckWrap, sel && styles.luxurySelectCheckWrapActive]}>
                          {sel && <View style={styles.luxurySelectDot} />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                  <Text style={{ fontSize: 12, color: '#475569', fontWeight: '600', lineHeight: 17, marginTop: 4 }}>
                    Free courier pickup of the damaged item. Our team approves your claim within 4 hours.
                  </Text>
                </View>
              ) : null}

              {/* Courier Pickup & Refund Card */}
              <View style={styles.dialogCourierCard}>
                <View style={styles.dialogCourierHeaderRow}>
                  <Text style={styles.dialogCourierHeaderText}>PICKUP &amp; REFUND</Text>
                  <TouchableOpacity
                    style={styles.dialogEditBtn}
                    activeOpacity={0.7}
                    onPress={() => setActiveDrawer('editExchangeAddress')}
                  >
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </Svg>
                    <Text style={styles.dialogEditBtnText}>Edit</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.dialogCourierAddressText}>
                  {customExchangeAddr || selectedOrder?.shippingAddress || 'Tap Edit to choose a saved address'}
                </Text>
                <Text style={styles.dialogCourierNoteText}>
                  Refund is issued once the seller receives your item. Cashback used is returned to your Apply Cashback balance.
                </Text>
              </View>
            </ScrollView>
          )}

          {returnError ? (
            <Text style={{ color: '#e11d48', fontSize: 13, fontWeight: '600', marginBottom: 10, lineHeight: 18 }}>
              {returnError}
            </Text>
          ) : null}
          <TouchableOpacity
            style={[styles.dialogPrimaryBtn, (isSubmittingReturn || selectedOrder?.returnWindowEnded || (isDamageFlow && (!damagePhotosReady || !damageResolution))) && { opacity: 0.6 }]}
            activeOpacity={0.88}
            disabled={isSubmittingReturn || Boolean(selectedOrder?.returnWindowEnded) || (isDamageFlow && (!damagePhotosReady || !damageResolution))}
            onPress={handleSubmitReturn}
          >
            {isSubmittingReturn ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.dialogPrimaryBtnText}>
                {selectedOrder?.returnWindowEnded ? 'Return window ended' : isDamageFlow ? 'Submit Damage Claim' : 'Submit Return Request'}
              </Text>
            )}
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── RATE PRODUCT (Now a dedicated full-page screen: rate-review) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── CHANGE PICKUP ADDRESS MODAL (Matching Profile Menu.html) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'editExchangeAddress'}
          onClose={() => setActiveDrawer(returnReason ? 'returnOrder' : 'exchangeOrder')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.88, 680) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Change Pickup Address</Text>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(34)}
              onPress={() => setActiveDrawer(returnReason ? 'returnOrder' : 'exchangeOrder')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.60, 460) }}>
            <Text style={styles.dialogCourierNoteText}>
              Select or redress the delivery address for pickup and replacement delivery.
            </Text>

            <Text style={[styles.dialogSectionLabel, { marginTop: 14 }]}>SELECT SAVED ADDRESS</Text>
            <View style={{ gap: 10 }}>
              {savedAddresses.map((a) => {
                const fullStr = `${a.tagLabel || a.tag}: ${a.flatNo}, ${a.street}, ${a.city} – ${a.pincode}`;
                const isSelected = customExchangeAddr === fullStr;
                return (
                  <TouchableOpacity
                    key={a.id}
                    style={[styles.luxurySelectCard, isSelected && styles.luxurySelectCardActive]}
                    activeOpacity={0.82}
                    onPress={() => {
                      setCustomExchangeAddr(fullStr);
                      showToast('✓ Address updated for pickup & delivery');
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <View style={styles.exactTagPill}>
                          <Text style={styles.exactTagText}>{a.tag}</Text>
                        </View>
                        {a.isDefault && (
                          <View style={styles.exactDefaultPill}>
                            <Text style={styles.exactDefaultText}>DEFAULT</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.exactAddressName}>{a.name} ({a.phone})</Text>
                      <Text style={styles.exactAddressLine}>{a.flatNo}, {a.street}, {a.city}</Text>
                    </View>
                    <View style={[styles.luxurySelectCheckWrap, isSelected && styles.luxurySelectCheckWrapActive]}>
                      {isSelected && <View style={styles.luxurySelectDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.dialogSectionLabel, { marginTop: 16 }]}>OR REDRESS CUSTOM ADDRESS</Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 }}>
              <TextInput
                style={[styles.addTextInput, { flex: 1 }]}
                placeholder="e.g. Office: Plot 12, BKC, Bandra East, Mumbai"
                placeholderTextColor="#94a3b8"
                value={customAddressInput}
                onChangeText={setCustomAddressInput}
              />
              <TouchableOpacity
                style={[styles.dialogPrimaryBtn, { width: 'auto', paddingHorizontal: 16, height: 44, marginTop: 0 }]}
                activeOpacity={0.85}
                onPress={() => {
                  if (customAddressInput.trim()) {
                    setCustomExchangeAddr(customAddressInput.trim());
                    showToast('✓ Address updated for pickup & delivery');
                  }
                }}
              >
                <Text style={styles.dialogPrimaryBtnText}>Use This</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={styles.dialogPrimaryBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer(returnReason ? 'returnOrder' : 'exchangeOrder')}
          >
            <Text style={styles.dialogPrimaryBtnText}>Done</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── REWARD LOCK POLICY MODAL (Exact 1:1 Match to Screenshot & HTML) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'rewardLockInfo'}
          onClose={() => setActiveDrawer('orders')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.76, 560) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Reward Lock Policy</Text>
            <TouchableOpacity accessibilityLabel="Back to orders" hitSlop={hitSlopFor(34)}
              onPress={() => setActiveDrawer('orders')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.52, 400) }}>
            <View style={{ alignItems: 'center', paddingTop: 8, paddingBottom: 4 }}>
              {/* Centered Outline Lock Icon */}
              <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </Svg>
              </View>

              {/* Title */}
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a', textAlign: 'center', letterSpacing: -0.3 }}>
                Reward Sovereignty Lock
              </Text>

              {/* Subtitle */}
              <Text style={{ fontSize: 12.5, color: '#475569', textAlign: 'center', lineHeight: 18, marginTop: 6, marginHorizontal: 12 }}>
                Early withdrawal of Cashback or CI Points for Order <Text style={{ fontWeight: '800', color: '#0f172a' }}>#{selectedOrder?.id || 'this order'}</Text> locks Return &amp; Cancellation services.
              </Text>
            </View>

            {/* Card 1: Anti-Fraud Policy Notice */}
            <View style={{ backgroundColor: '#f0f4f8', borderRadius: 16, padding: 14, marginTop: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '900', fontStyle: 'italic' }}>i</Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f172a' }}>Anti-Fraud Policy Notice:</Text>
              </View>
              <Text style={{ fontSize: 12, color: '#475569', lineHeight: 18 }}>
                To prevent reward gaming (withdrawing &amp; spending cashback while returning items), early withdrawal from your <Text style={{ fontWeight: '700', color: '#0f172a' }}>Rewards Wallet</Text> locks order returns and cancellations.
              </Text>
            </View>

            {/* Card 2: Item Exchange Window Active */}
            <View style={{ backgroundColor: '#f0f4f8', borderRadius: 16, padding: 14, marginTop: 10, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f172a' }}>Item Exchange Window Active:</Text>
              <Text style={{ fontSize: 12, color: '#64748b', lineHeight: 17 }}>
                You can still exchange this product for a replacement or size adjustment if eligible.
              </Text>
            </View>
          </ScrollView>

          {/* Bottom CTA: Understood */}
          <TouchableOpacity
            style={[styles.dialogPrimaryBtn, { backgroundColor: '#09090b', height: 50, borderRadius: 16, marginTop: 14 }]}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('orders')}
          >
            <Text style={[styles.dialogPrimaryBtnText, { color: '#ffffff', fontSize: 15, fontWeight: '700' }]}>Understood</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── REFERRALS & VIP REWARDS MODAL (frame-matched-motion animation) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <ReferralInviteModal
          visible={activeDrawer === 'referrals'}
          referralCode={referralCode || '••••••'}
          onClose={() => setActiveDrawer('none')}
          onCopyInvite={handleCopyReferralLink}
          onShare={handleShareReferral}
        />

        {/* ── LUXURY REFERRAL INVITE CARD VIEWSHOT CANVAS (Offscreen for PNG generation) ── */}
        <View style={styles.offscreenCaptureWrapper} pointerEvents="none" collapsable={false}>
          <ViewShot
            ref={referralShotRef}
            options={{ format: 'png', quality: 1.0 }}
            style={styles.referralCanvasCard}
          >
            {/* Header: Cikka Brand */}
            <View style={styles.refCanvasHeader}>
              <View style={styles.refCanvasBrandGroup}>
                <View style={styles.refCanvasLogoCircle}>
                  <Image
                    source={require('../../assets/images/cikka-logo.png')}
                    style={{ width: 34, height: 34 }}
                    contentFit="contain"
                  />
                </View>
                <View>
                  <Text style={styles.refCanvasBrandText}>CIKKA</Text>
                  <Text style={styles.refCanvasBrandTag}>VIP INVITATION PASS</Text>
                </View>
              </View>
              <View style={styles.refCanvasAccessPill}>
                <Text style={styles.refCanvasAccessText}>EXCLUSIVE</Text>
              </View>
            </View>

            {/* Luxury Metallic Accent Divider */}
            <View style={styles.refCanvasDivider} />

            {/* Invitation Copy */}
            <View style={styles.refCanvasBody}>
              <Text style={styles.refCanvasHeading}>Join me on Cikka</Text>
              <Text style={styles.refCanvasSub}>
                Experience India's premier luxury credit card management and reward platform.
              </Text>
            </View>

            {/* Minimal Pass Ticket with Code & Referral ID */}
            <View style={styles.refCanvasTicket}>
              <View style={styles.refCanvasTicketLeft}>
                <Text style={styles.refCanvasTicketLabel}>VIP CODE</Text>
                <Text style={styles.refCanvasCodeText}>
                  {referralCode}
                </Text>
              </View>
              <View style={styles.refCanvasTicketDivider} />
              <View style={styles.refCanvasTicketRight}>
                <Text style={styles.refCanvasTicketLabel}>REFERRAL ID</Text>
                <Text style={styles.refCanvasIdText}>
                  {user?.id ? `CK-${user.id.slice(-6).toUpperCase()}` : 'CK-994821'}
                </Text>
              </View>
            </View>

            {/* Minimal Benefit Pill - No Metal Card Access */}
            <View style={styles.refCanvasBenefitsRow}>
              <Text style={styles.refCanvasBenefitTag}>• ₹50 Instant Credit</Text>
              <Text style={styles.refCanvasBenefitTag}>• 300 CI Points</Text>
            </View>

            {/* Footer Link */}
            <View style={styles.refCanvasFooter}>
              <Text style={styles.refCanvasUrlText}>
                {referralInviteDisplay}
              </Text>
            </View>
          </ViewShot>
        </View>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── SAVED DELIVERY ADDRESSES FULL-SCREEN PAGE ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {isAddressesPageOpen && (
          <Animated.View
          needsOffscreenAlphaCompositing
          renderToHardwareTextureAndroid
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#F8FAFC',
                zIndex: 75,
              opacity: addressesSlideAnim.interpolate({ inputRange: [0, SCREEN_WIDTH], outputRange: [1, 0], extrapolate: 'clamp' }),
              },
            ]}
          >
            <SavedAddressesScreen
              addresses={savedAddresses}
              onBack={closeAddressesPage}
              onAddAddress={openAddAddressScreen}
              onEditAddress={openEditAddressScreen}
              onRemoveAddress={handleRemoveAddress}
              onSetDefaultAddress={handleSetDefaultAddress}
            />
          </Animated.View>
        )}

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── ADD / EDIT DELIVERY ADDRESS FULL-SCREEN PAGE ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {addAddressFormData && (
          <Animated.View
          needsOffscreenAlphaCompositing
          renderToHardwareTextureAndroid
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#FFFFFF',
                zIndex: 85,
              opacity: addAddressSlideAnim.interpolate({ inputRange: [0, SCREEN_WIDTH], outputRange: [1, 0], extrapolate: 'clamp' }),
              },
            ]}
          >
            <AddAddressScreen
              data={addAddressFormData}
              onBack={() => closeAddAddressPage()}
              onSaveSuccess={(msg) => closeAddAddressPage(msg)}
            />
          </Animated.View>
        )}

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── 24/7 SUPPORT & CONCIERGE FULL-SCREEN PAGE ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {isSupportPageOpen && (
          <Animated.View
          needsOffscreenAlphaCompositing
          renderToHardwareTextureAndroid
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#F8FAFC',
                zIndex: 75,
              opacity: supportSlideAnim.interpolate({ inputRange: [0, SCREEN_WIDTH], outputRange: [1, 0], extrapolate: 'clamp' }),
              },
            ]}
          >
            <SupportConciergeScreen onNavigate={onNavigate} onBack={closeSupportPage} />
          </Animated.View>
        )}

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── GENERIC DETAIL DRAWER MODAL ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'detail'}
          onClose={() => setActiveDrawer('none')}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.sheetTitle}>{detailModal.title}</Text>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
              onPress={() => setActiveDrawer('none')}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <View style={{ paddingVertical: 14 }}>
            <Text style={styles.detailDrawerDesc}>{detailModal.desc}</Text>
          </View>

          <TouchableOpacity
            style={styles.primaryCtaBtn}
            activeOpacity={0.88}
            onPress={() => {
              if (detailModal.onCta) {
                detailModal.onCta();
              } else {
                setActiveDrawer('none');
              }
            }}
          >
            <Text style={styles.primaryCtaBtnText}>{detailModal.ctaText}</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ── RATE CIKKA & EARN 150 CI POINTS DRAWER ── */}
        <SmoothDrawerModal
          visible={activeDrawer === 'rateCikka'}
          onClose={() => setActiveDrawer('none')}
          floating
        >
          <View style={styles.drawerHeader}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.sheetTitle}>Rate Cikka</Text>
              <Text style={styles.rateSheetSub}>
                {appRatingClaimed
                  ? '150 CI Points already credited to your Rewards Wallet'
                  : 'Points will be credited directly to your Rewards Wallet'}
              </Text>
            </View>
            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
              onPress={() => setActiveDrawer('none')}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <View style={styles.rateBonusBanner}>
            <Text style={styles.rateBonusTitle}>
              {appRatingClaimed ? '150 CI Points Credited ✓' : 'Earn 150 CI Points'}
            </Text>
            <Text style={styles.rateBonusNote}>
              {appRatingClaimed
                ? 'One-time welcome rating bonus received in your Rewards Wallet.'
                : 'Tap a star rating below and submit to unlock your instant CI Points reward.'}
            </Text>
          </View>

          <View style={styles.rateStarsRow}>
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= appRatingStars;
              return (
                <TouchableOpacity
                  key={star}
                  activeOpacity={0.75}
                  onPress={() => setAppRatingStars(star)}
                  style={[styles.rateStarBtn, filled && styles.rateStarBtnActive]}
                  accessibilityLabel={`Rate ${star} out of 5 stars`}
                >
                  <Svg
                    width={24}
                    height={24}
                    viewBox="0 0 24 24"
                    fill={filled ? '#F59E0B' : 'none'}
                    stroke={filled ? '#F59E0B' : '#94A3B8'}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </Svg>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={styles.rateFeedbackInput}
            placeholder="Share a quick thought about Cikka (optional)"
            placeholderTextColor="#94a3b8"
            value={appRatingFeedback}
            onChangeText={setAppRatingFeedback}
            multiline
            numberOfLines={3}
          />

          <TouchableOpacity
            style={[styles.primaryCtaBtn, submittingAppRating && { opacity: 0.7 }]}
            activeOpacity={0.88}
            disabled={submittingAppRating}
            onPress={handleSubmitAppRating}
          >
            <Text style={styles.primaryCtaBtnText}>
              {submittingAppRating
                ? 'Crediting Reward...'
                : appRatingClaimed
                  ? 'Submit Feedback'
                  : 'Submit & Claim 150 CI Points'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rateStoreLinkBtn}
            activeOpacity={0.75}
            onPress={handleOpenStoreReview}
          >
            <Text style={styles.rateStoreLinkText}>
              {Platform.OS === 'ios' ? 'Also rate us on App Store →' : 'Also rate us on Google Play →'}
            </Text>
          </TouchableOpacity>
        </SmoothDrawerModal>
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── FULL-SCREEN PAYMENT HISTORY PAGE (Slides exactly like Statements) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {isHistoryPageOpen && (
          <Animated.View
          needsOffscreenAlphaCompositing
          renderToHardwareTextureAndroid
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#ffffff',
                zIndex: 60,
              opacity: historySlideAnim.interpolate({ inputRange: [0, SCREEN_WIDTH], outputRange: [1, 0], extrapolate: 'clamp' }),
              },
            ]}
          >
            <PaymentHistoryScreen
              onBack={closeHistoryPage}
              onNavigate={(screen, navData) => {
                onNavigate?.(screen, navData);
              }}
              data={{ from: 'profile' }}
            />
          </Animated.View>
        )}

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── STATEMENTS & PAYMENT RECEIPTS FULL-SCREEN PAGE (EXACT MATCH TO REFERENCE SCREENSHOT) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {(isStatementsPageOpen || (data?.openDrawer === 'statements' && (data?.from === 'home' || data?.from === 'pay'))) && (
          <Animated.View
          needsOffscreenAlphaCompositing
          renderToHardwareTextureAndroid
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#F3F3F6',
                zIndex: 60,
              opacity:
                data?.openDrawer === 'statements' && (data?.from === 'home' || data?.from === 'pay') && !isStatementsPageOpen
                  ? 1
                  : statementsSlideAnim.interpolate({ inputRange: [0, SCREEN_WIDTH], outputRange: [1, 0], extrapolate: 'clamp' }),
              },
            ]}
          >
            <LinearGradient
              colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
              locations={[0, 0.2, 0.42, 0.72]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            {/* Top Navigation Bar */}
            <View style={[styles.statementsTopBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 18) }]}>
              <TouchableOpacity
                style={styles.circleNavBtn}
                onPress={() => {
                  if (selectedMonthStatement) {
                    setSelectedStatementMonthKey(null);
                  } else {
                    closeStatementsPage();
                  }
                }}
                activeOpacity={0.7}
                accessibilityLabel={selectedMonthStatement ? 'Back to Monthly Statements' : 'Back to Profile'}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="15 18 9 12 15 6" />
                </Svg>
              </TouchableOpacity>

              <Text style={styles.statementsPageTitle} numberOfLines={1}>
                {selectedMonthStatement ? selectedMonthStatement.shortMonthName : 'Statements & Payment Receipts'}
              </Text>

              <TouchableOpacity
                style={styles.circleNavBtn}
                onPress={() => closeStatementsPage()}
                activeOpacity={0.7}
                accessibilityLabel="Close Statements"
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Scrollable Monthly Statements & Month Detail Receipts */}
            <HeadlessSetuTransactionsSync
              triggerKey={statementsSyncKey}
              onSyncStart={() => setIsSyncingStatements(true)}
              onSyncComplete={(count) => {
                setIsSyncingStatements(false);
                if (count > 0) refreshBillpayReceipts();
              }}
            />
            <HeadlessSetuReceiptDownloader
              targetItem={pdfDownloadTarget}
              onSuccess={() => {
                setPdfDownloadTarget(null);
                setDownloadingReceiptId(null);
                refreshBillpayReceipts();
              }}
              onFallback={(fallbackItem) => {
                setPdfDownloadTarget(null);
                runVisualReceiptFallback(fallbackItem);
              }}
            />
            <Modal
              visible={Boolean(receiptPopupEntry)}
              transparent
              statusBarTranslucent
              animationType="fade"
              onRequestClose={() => setReceiptPopupEntry(null)}
            >
              <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' }}>
                <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setReceiptPopupEntry(null)} />
                {receiptPopupEntry && (() => {
                  const isPay = receiptPopupEntry.kind === 'pay';
                  const payItem = receiptPopupEntry.payItem;
                  const orderItem = receiptPopupEntry.orderItem;
                  const title = isPay ? (payItem?.billerName || payItem?.category || 'Bill Payment') : (orderItem?.title || 'Cikka Mall Order');
                  const amtNum = Number(receiptPopupEntry.amountNum || 0);
                  const amtStr = `₹${amtNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                  const txnId = isPay ? (payItem?.bbpsTxnId || payItem?.refId || payItem?.id || receiptPopupEntry.id) : (orderItem?.id || receiptPopupEntry.id);
                  const categoryLabel = isPay ? 'Bill Payment' : 'Cikka Mall';
                  const imgUri = !isPay ? (orderItem?.image || orderItem?.productImage || orderItem?.items?.[0]?.image) : null;

                  return (
                    <BottomSlideSheet style={{ backgroundColor: '#ffffff', borderRadius: 28, marginHorizontal: 14, marginBottom: 18, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 22, alignItems: 'center' }}>
                      <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', marginBottom: 18 }} />
                      {isPay ? (
                        <Image
                          source={getBankOrBillerLogo(title, payItem?.category || undefined)}
                          style={{ width: 52, height: 52, marginBottom: 10 }}
                          contentFit="contain"
                        />
                      ) : imgUri ? (
                        <Image
                          source={{ uri: imgUri }}
                          style={{ width: 56, height: 56, borderRadius: 12, marginBottom: 10, backgroundColor: '#F1F5F9' }}
                          contentFit="cover"
                        />
                      ) : null}

                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', textAlign: 'center' }} numberOfLines={2}>
                        {title}
                      </Text>
                      <Text style={{ fontSize: 28, fontWeight: '800', color: '#0F172A', marginTop: 4, marginBottom: 18, letterSpacing: -0.5 }}>
                        {amtStr}
                      </Text>

                      <View style={{ width: '100%', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 4, marginBottom: 20 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                          <Text style={{ fontSize: 13, color: '#64748B' }}>{isPay ? 'Transaction ID' : 'Order ID'}</Text>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>{txnId}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                          <Text style={{ fontSize: 13, color: '#64748B' }}>Date &amp; Time</Text>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>{receiptPopupEntry.dateLabel}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}>
                          <Text style={{ fontSize: 13, color: '#64748B' }}>Category</Text>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#0F172A' }}>{categoryLabel}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 }}>
                          <Text style={{ fontSize: 13, color: '#64748B' }}>{isPay ? 'Bill amount' : 'Order amount'}</Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>{amtStr}</Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
                        <TouchableOpacity
                          style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                          activeOpacity={0.8}
                          onPress={() => {
                            if (isPay && payItem) {
                              setReceiptPopupEntry(null);
                              handleDownloadStatementReceipt(payItem);
                            } else {
                              Share.share({
                                message: `Cikka Receipt\n${title}\nAmount: ${amtStr}\nID: ${txnId}\nDate: ${receiptPopupEntry.dateLabel}`,
                              });
                            }
                          }}
                        >
                          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <Circle cx="18" cy="5" r="3" />
                            <Circle cx="6" cy="12" r="3" />
                            <Circle cx="18" cy="19" r="3" />
                            <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                            <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                          </Svg>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>Share Receipt</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={{ flex: 1, height: 48, borderRadius: 14, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' }}
                          activeOpacity={0.85}
                          onPress={() => setReceiptPopupEntry(null)}
                        >
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>Done</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        style={{ marginTop: 14, paddingVertical: 4 }}
                        activeOpacity={0.7}
                        onPress={() => {
                          setReceiptPopupEntry(null);
                          onNavigate?.('help-support');
                        }}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#64748B' }}>Having an issue?</Text>
                      </TouchableOpacity>
                    </BottomSlideSheet>
                  );
                })()}
              </View>
            </Modal>
            <ScrollView contentContainerStyle={styles.statementsScrollContent} showsVerticalScrollIndicator={false}>
              {!selectedMonthStatement ? (
                <>
                  {isSyncingStatements && monthlyStatements.length === 0 ? (
                    <View style={[styles.receiptCard, { alignItems: 'center', paddingVertical: 28, gap: 8 }]}>
                      <ActivityIndicator size="small" color="#0f172a" />
                      <Text style={styles.receiptCardSub}>Syncing statements…</Text>
                    </View>
                  ) : monthlyStatements.length === 0 ? (
                    <View style={styles.receiptCard}>
                      <Text style={styles.receiptCardTitle}>No payment statements yet</Text>
                      <Text style={[styles.receiptCardSub, { marginTop: 6 }]}>
                        Your monthly Cikka Pay and Cikka Mall payment statements will appear here automatically.
                      </Text>
                    </View>
                  ) : (
                    monthlyStatements.map((month) => {
                      const totalCount = month.payCount + month.mallCount;
                      const fmtInr = (n: number) =>
                        `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
                      const subParts = [
                        `${totalCount} ${totalCount === 1 ? 'Transaction' : 'Transactions'}`,
                        month.payCount > 0 ? `Cikka Pay: ${fmtInr(month.payTotal)}` : '',
                        month.mallCount > 0 ? `Cikka Mall: ${fmtInr(month.mallTotal)}` : '',
                      ].filter(Boolean);
                      return (
                        <View key={month.monthKey} style={styles.receiptCard}>
                          <View style={styles.receiptTopRow}>
                            <View style={styles.receiptIconCol}>
                              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                                <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <Polyline points="14 2 14 8 20 8" />
                                <Line x1="16" y1="13" x2="8" y2="13" />
                                <Line x1="16" y1="17" x2="8" y2="17" />
                                <Polyline points="10 9 9 9 8 9" />
                              </Svg>
                            </View>
                            <View style={{ flex: 1, paddingRight: 4 }}>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={styles.receiptCardTitle} numberOfLines={1}>{month.monthTitle}</Text>
                                <Text style={[styles.receiptPaidTag, { color: '#16a34a' }]}>● SETTLED</Text>
                              </View>
                              <Text style={styles.receiptCardSub}>{subParts.join(' • ')}</Text>
                            </View>
                          </View>
                          <View style={[styles.receiptBtnRow, { gap: 10 }]}>
                            <TouchableOpacity
                              style={[styles.receiptDownloadBtn, { flex: 1 }]}
                              activeOpacity={0.8}
                              onPress={() => {
                                setStatementMonthFilter('all');
                                setSelectedStatementMonthKey(month.monthKey);
                              }}
                            >
                              <Text style={styles.receiptDownloadBtnText}>View All</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[
                                styles.receiptDownloadBtn,
                                {
                                  flex: 1,
                                  backgroundColor: '#0f172a',
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: 6,
                                },
                              ]}
                              activeOpacity={0.8}
                              onPress={() => {
                                downloadMonthlyStatementPdf({
                                  month,
                                  userName: user?.name,
                                  userPhone: user?.phone,
                                });
                              }}
                            >
                              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                                <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <Polyline points="7 10 12 15 17 10" />
                                <Line x1="12" y1="15" x2="12" y2="3" />
                              </Svg>
                              <Text style={[styles.receiptDownloadBtnText, { color: '#ffffff' }]}>Download</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}
                </>
              ) : (
                <>
                  {/* Month Filter Tabs */}
                  <View style={styles.viewAllFilterRow}>
                    {(
                      [
                        { key: 'all', label: `All (${selectedMonthStatement.entries.length})` },
                        { key: 'pay', label: `Cikka Pay (${selectedMonthStatement.payCount})` },
                        { key: 'mall', label: `Cikka Mall (${selectedMonthStatement.mallCount})` },
                      ] as const
                    ).map((tab) => {
                      const active = statementMonthFilter === tab.key;
                      return (
                        <TouchableOpacity
                          key={tab.key}
                          activeOpacity={0.8}
                          onPress={() => setStatementMonthFilter(tab.key)}
                          style={[styles.viewAllFilterTab, active && styles.viewAllFilterTabActive]}
                        >
                          <Text style={[styles.viewAllFilterTabText, active && styles.viewAllFilterTabTextActive]}>
                            {tab.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.viewAllGrid}>
                    {selectedMonthStatement.entries
                      .filter((e: any) => statementMonthFilter === 'all' || e.kind === statementMonthFilter)
                      .map((entry: any) => {
                        if (entry.kind === 'pay') {
                          const item = entry.payItem;
                          const amtFormatted = `₹${entry.amountNum.toLocaleString('en-IN', {
                            minimumFractionDigits: entry.amountNum % 1 === 0 ? 0 : 2,
                            maximumFractionDigits: 2,
                          })}`;
                          const billerLabel = item.billerName || item.category || 'Bill Payment';
                          return (
                            <TouchableOpacity
                              key={entry.id}
                              activeOpacity={0.88}
                              onPress={() => setReceiptPopupEntry(entry)}
                              style={styles.viewAllCard}
                            >
                              <LinearGradient
                                colors={['#F3F4F6', '#D1D5DB', '#374151']}
                                locations={[0, 0.45, 1]}
                                style={{ flex: 1 }}
                              >
                                <View style={styles.viewAllFullPayBg}>
                                  <Image
                                    source={getBankOrBillerLogo(billerLabel, item.category || undefined)}
                                    style={styles.viewAllFullPayLogo}
                                    contentFit="contain"
                                  />
                                </View>
                                <View style={styles.viewAllScrim}>
                                  <Text style={styles.viewAllAmountText} numberOfLines={1}>
                                    {amtFormatted}
                                  </Text>
                                  <Text style={styles.viewAllNameText} numberOfLines={1}>
                                    {billerLabel}
                                  </Text>
                                  <Text style={styles.viewAllDateText} numberOfLines={1}>
                                    {entry.dateLabel}
                                  </Text>
                                </View>
                              </LinearGradient>
                            </TouchableOpacity>
                          );
                        }

                        const order = entry.orderItem;
                        const amtDisplay = order.cashPaid || order.price || `₹${entry.amountNum.toLocaleString('en-IN')}`;
                        const productImg = order.image || order.productImage || order.items?.[0]?.image;
                        return (
                          <TouchableOpacity
                            key={entry.id}
                            activeOpacity={0.88}
                            onPress={() => setReceiptPopupEntry(entry)}
                            style={[styles.viewAllCard, { minHeight: 196, justifyContent: 'flex-end' }]}
                          >
                            {productImg ? (
                              <Image
                                source={{ uri: productImg }}
                                style={StyleSheet.absoluteFillObject}
                                contentFit="cover"
                              />
                            ) : null}
                            <LinearGradient
                              colors={
                                productImg
                                  ? ['transparent', 'rgba(17,24,39,0.45)', 'rgba(17,24,39,0.92)']
                                  : ['#F3F4F6', '#D1D5DB', '#374151']
                              }
                              locations={[0, 0.45, 1]}
                              style={[StyleSheet.absoluteFillObject]}
                            />
                            {!productImg && (
                              <View style={[styles.viewAllTopImageWrap, { flex: 1 }]}>
                                <Svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                  <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                                  <Line x1="3" y1="6" x2="21" y2="6" />
                                  <Path d="M16 10a4 4 0 0 1-8 0" />
                                </Svg>
                              </View>
                            )}
                            <View style={styles.viewAllScrim}>
                              <Text style={styles.viewAllAmountText} numberOfLines={1}>
                                {amtDisplay}
                              </Text>
                              <Text style={styles.viewAllNameText} numberOfLines={1}>
                                {order.title}
                              </Text>
                              <Text style={styles.viewAllDateText} numberOfLines={1}>
                                {entry.dateLabel}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                </>
              )}

            </ScrollView>

            {/* Hidden off-screen Bharat Connect Receipt Canvas for real image download */}
            {activeDownloadReceipt && (
              <View style={{ position: 'absolute', left: -9999, top: 0, width: 360 }} pointerEvents="none">
                <ViewShot
                  ref={receiptShotRef}
                  options={{ format: 'png', quality: 1 }}
                  style={{ backgroundColor: '#ffffff', padding: 24, borderRadius: 16 }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a' }}>Cikka Pay</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#1d4ed8' }}>Bharat Connect</Text>
                  </View>
                  <View style={{ alignItems: 'center', marginBottom: 18 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#16a34a', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points="20 6 9 17 4 12" />
                      </Svg>
                    </View>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: '#0f172a' }}>
                      {(() => {
                        const n = parseFloat(String(activeDownloadReceipt.amountPaid ?? activeDownloadReceipt.billAmount ?? '0'));
                        return Number.isFinite(n) ? `₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}` : '₹—';
                      })()}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f172a', marginTop: 4 }}>
                      Credit Card bill payment successful!
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                      Completed on {formatReceiptDateTime(activeDownloadReceipt.paidOn, activeDownloadReceipt.createdAt)}
                    </Text>
                  </View>
                  <View style={{ borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, gap: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f172a' }}>Payment details</Text>
                    <View>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>B-Connect Transaction ID</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                        {activeDownloadReceipt.bbpsTxnId || activeDownloadReceipt.refId || activeDownloadReceipt.id}
                      </Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>Biller</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                        {activeDownloadReceipt.billerName || activeDownloadReceipt.category || 'Credit Card'}
                      </Text>
                    </View>
                    {activeDownloadReceipt.customerName ? (
                      <View>
                        <Text style={{ fontSize: 11, color: '#64748b' }}>Customer name</Text>
                        <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                          {activeDownloadReceipt.customerName}
                        </Text>
                      </View>
                    ) : null}
                    <View>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>Paid via</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                        {activeDownloadReceipt.paidVia || 'UPI'}
                      </Text>
                    </View>
                  </View>
                </ViewShot>
              </View>
            )}

            {/* Hidden off-screen Cikka Mall Order Receipt Canvas for PNG download */}
            {activeDownloadMallOrder && (
              <View style={{ position: 'absolute', left: -9999, top: 0, width: 360 }} pointerEvents="none">
                <ViewShot
                  ref={mallReceiptShotRef}
                  options={{ format: 'png', quality: 1 }}
                  style={{ backgroundColor: '#ffffff', padding: 24, borderRadius: 16 }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a' }}>Cikka Mall</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748b' }}>Order Receipt</Text>
                  </View>
                  <View style={{ alignItems: 'center', marginBottom: 18 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#16a34a', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points="20 6 9 17 4 12" />
                      </Svg>
                    </View>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: '#0f172a' }}>
                      {activeDownloadMallOrder.cashPaid || activeDownloadMallOrder.price}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f172a', marginTop: 4, textAlign: 'center' }}>
                      Order confirmed
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                      {activeDownloadMallOrder.date}
                    </Text>
                  </View>
                  <View style={{ borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, gap: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f172a' }}>Order details</Text>
                    <View>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>Order ID</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                        #{activeDownloadMallOrder.id}
                      </Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>Item</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                        {activeDownloadMallOrder.title}
                      </Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 11, color: '#64748b' }}>Brand</Text>
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                        {activeDownloadMallOrder.brand}
                      </Text>
                    </View>
                    {activeDownloadMallOrder.variant ? (
                      <View>
                        <Text style={{ fontSize: 11, color: '#64748b' }}>Variant</Text>
                        <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#0f172a', marginTop: 2 }}>
                          {activeDownloadMallOrder.variant}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </ViewShot>
              </View>
            )}
          </Animated.View>
        )}

        {/* ── CARD REMOVAL BLURRED WARNING POPUP ── */}
        {renderConfirmModal({
          visible: !!cardToRemove,
          onClose: () => setCardToRemove(null),
          icon: (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#2E1065" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M10.29 3.86L1.82 18a2 2 0 0 1 1.71 3h16.94a2 2 0 0 1 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <Line x1="12" y1="9" x2="12" y2="13" />
              <Line x1="12" y1="17" x2="12.01" y2="17" />
            </Svg>
          ),
          title: 'Remove Card',
          description: (
            <>
              Your <Text style={{ fontWeight: '800', color: '#111827' }}>{cardToRemove?.name || 'Card'}</Text> card will be removed and you can add it further by adding the correct details.
            </>
          ),
          confirmLabel: 'OK, understand',
          tone: 'plum',
          onConfirm: () => {
            if (cardToRemove) {
              handleRemoveSavedCard(cardToRemove.id);
              setCardToRemove(null);
            }
          },
        })}

        {/* ── ADDRESS REMOVAL CUSTOM THEMED WARNING POPUP ── */}
        {renderConfirmModal({
          visible: !!addressToRemove,
          onClose: () => {
            if (!deletingAddress) {
              setAddressToRemove(null);
            }
          },
          icon: (
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#2E1065" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M3 6h18" />
              <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <Path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <Line x1="10" y1="11" x2="10" y2="17" />
              <Line x1="14" y1="11" x2="14" y2="17" />
            </Svg>
          ),
          title: 'Delete Address',
          description: (
            <>
              Are you sure you want to remove{' '}
              <Text style={{ fontWeight: '800', color: '#111827' }}>
                {addressToRemove?.tag ? `${addressToRemove.tag} address` : 'this delivery address'}
              </Text>
              ? This action cannot be undone.
            </>
          ),
          confirmLabel: deletingAddress ? 'Deleting...' : 'Delete',
          tone: 'plum',
          confirmDisabled: deletingAddress,
          onConfirm: handleConfirmDeleteAddress,
        })}

        {/* ── SIGN OUT CONFIRMATION POPUP (Web & Native) ── */}
        {renderConfirmModal({
          visible: confirmSignOutVisible,
          onClose: () => {
            if (!signingOut) {
              setConfirmSignOutVisible(false);
            }
          },
          icon: (
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#2E1065" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <Path d="M16 17l5-5-5-5" />
              <Line x1="21" y1="12" x2="9" y2="12" />
            </Svg>
          ),
          title: 'Sign Out of Cikka',
          description: 'Are you sure you want to sign out of your account?',
          confirmLabel: signingOut ? 'Signing Out...' : 'Sign Out',
          onConfirm: handleConfirmSignOut,
          confirmDisabled: signingOut,
          confirmVariant: 'primary',
          tone: 'plum',
        })}

        <LegalTermsModal
          visible={legalModalOpen}
          initialTab="terms"
          onClose={() => setLegalModalOpen(false)}
        />
      </Animated.View>
    </ProfileToastContext.Provider >
  );
}

const styles = StyleSheet.create({
  blurModalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  photoSelectionSheet: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  photoSheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    marginBottom: 12,
  },
  photoSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 4,
    textAlign: 'center',
  },
  photoSheetSub: {
    fontSize: 12.5,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '500',
  },
  photoOptionBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  photoOptionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#faf5ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOptionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  photoOptionSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  photoCancelBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  photoCancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
  },
  warningCardSheet: {
    width: '100%',
    maxWidth: 336,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    paddingTop: 26,
    paddingBottom: 20,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 14,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.95)',
  },
  warningIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#E5DEFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  warningSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    marginBottom: 6,
    textAlign: 'center',
  },
  warningSheetDesc: {
    fontSize: 13.5,
    color: '#64748B',
    lineHeight: 19.5,
    textAlign: 'center',
    fontWeight: '500',
    paddingHorizontal: 6,
  },
  warningConfirmBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 4,
  },
  warningConfirmBtnDestructive: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOpacity: 0.24,
  },
  warningConfirmBtnPlum: {
    backgroundColor: '#160C28',
    shadowColor: '#160C28',
    shadowOpacity: 0.24,
  },
  warningConfirmBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.15,
  },
  warningCancelBtn: {
    height: 46,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#475569',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    zIndex: 10,
  },
  brandLogo: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
  },
  closeCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  toastBanner: {
    position: 'absolute',
    top: 90,
    left: 20,
    right: 20,
    backgroundColor: '#0f172a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    zIndex: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  modalToastBanner: {
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: '#0f172a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    zIndex: 9999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  toastText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    alignItems: 'center',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 8,
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#09090b',
    borderWidth: 3.5,
    borderColor: '#a855f7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#a855f7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  avatarImage: {
    width: 87,
    height: 87,
    borderRadius: 43.5,
  },
  avatarInner: {
    width: 87,
    height: 87,
    borderRadius: 43.5,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#09090b',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 10,
    letterSpacing: -0.3,
  },
  userPhone: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  proBanner: {
    width: '100%',
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    marginTop: 18,
    marginBottom: 10,
    borderWidth: 1.2,
    borderColor: 'rgba(168, 85, 247, 0.35)',
    shadowColor: '#3b0764',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
  proTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  proSubtitle: {
    fontSize: 11.5,
    color: 'rgba(233, 213, 255, 0.88)',
    marginTop: 3,
    lineHeight: 16.5,
    fontWeight: '500',
  },
  proBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  proBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  sectionHeader: {
    width: '100%',
    paddingHorizontal: 4,
    marginTop: 16,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  menuGroup: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuSubText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  earnBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  earnBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  starText: {
    fontSize: 13,
    color: '#f59e0b',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },
  bigThreeRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  bigCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  bigCardIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  bigCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  bigCardSub: {
    fontSize: 9.5,
    color: '#94a3b8',
    marginTop: 2,
    textAlign: 'center',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    paddingVertical: 10,
  },
  signOutText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ef4444',
  },
  versionText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 12,
    marginBottom: 20,
    fontWeight: '500',
  },

  /* ── Modals & Drawers Shared ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    width: '100%',
  },
  bottomSheetContainer: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
  },
  floatingSheetContainer: {
    borderRadius: 34,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 0,
  },
  cardsDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 4,
  },
  savedCardsHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  addCardCapsuleBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#0f172a',
  },
  addCardCapsuleBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  cardsDoneBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 2,
  },
  cardsDoneBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 10,
  },
  sheetTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#09090b',
  },
  headerActionPillText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  primaryCtaBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryCtaBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  photoSheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    padding: 20,
    paddingBottom: 4,
  },
  photoSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  sheetOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  optionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  optionSub: {
    fontSize: 11.5,
    color: '#64748b',
    marginTop: 1,
  },
  disabledBadge: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  disabledBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
  },
  cancelBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#18181B',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* ── Metal Cards Carousel (Exact match to Reference Screenshot & Profile Menu.html) ── */
  cardsScrollView: {
    marginHorizontal: -20,
    overflow: 'hidden',
  },
  cardsCarouselContent: {
    gap: CARD_GAP,
    paddingVertical: 10,
  },
  metalCreditCard: {
    width: 268,
    height: 390,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 0,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardBankTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  cardVerifiedTag: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 1.2,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  mastercardLogoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mcCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    opacity: 0.95,
  },
  cardMiddleRow: {
    gap: 16,
    marginVertical: 'auto',
  },
  chipContactlessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emvChipBox: {
    width: 38,
    height: 26,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.8)',
  },
  chipGridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 12,
    height: 1,
    backgroundColor: 'rgba(120, 53, 15, 0.4)',
  },
  chipGridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 13,
    width: 1,
    backgroundColor: 'rgba(120, 53, 15, 0.4)',
  },
  chipCenterCircle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    left: 15,
    top: 9,
    borderWidth: 1,
    borderColor: 'rgba(120, 53, 15, 0.4)',
  },
  cardMaskedDigits: {
    fontSize: 16.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#ffffff',
    letterSpacing: 2.6,
    marginTop: 2,
  },
  cardBottomRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    paddingTop: 12,
    gap: 10,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardMetaLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  cardMetaValue: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  cardOutstandingValue: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#6ee7b7',
    marginTop: 2,
  },
  cardRemoveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    height: 34,
    borderRadius: 10,
  },
  cardRemoveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },

  /* ── Segmented Bar ── */

  /* ── Bank Accounts Modal Headers & Rows (Exact match to Reference Screenshot) ── */
  bankDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 12,
  },
  bankSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  bankSubheaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 10,
    marginTop: 2,
  },
  bankSubheaderLeft: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  bankSubheaderRight: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  bankAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  bankAccountIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankAccountName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  bankAccountSub: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    marginTop: 3,
  },
  primaryAccountTag: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.1,
  },
  verifiedTag: {
    fontSize: 12.5,
    color: '#94a3b8',
    fontWeight: '600',
  },


  /* ── Filter Chips ── */
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  filterChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },

  /* ── Statements & Payment Receipts Full-Screen Page (Exact match to Reference Screenshot) ── */
  statementsTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  circleNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  statementsPageTitle: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  statementsScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 50,
  },
  viewAllFilterRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  viewAllFilterTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllFilterTabActive: {
    backgroundColor: '#ffffff',
  },
  viewAllFilterTabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    letterSpacing: -0.2,
  },
  viewAllFilterTabTextActive: {
    fontWeight: '600',
    color: '#0f172a',
  },
  viewAllGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 14,
  },
  viewAllCard: {
    width: '48.2%',
    backgroundColor: '#374151',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  viewAllTopImageWrap: {
    width: '100%',
    height: 118,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  viewAllFullPayBg: {
    width: '100%',
    height: 118,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllFullPayLogo: {
    width: 82,
    height: 82,
  },
  viewAllScrim: {
    padding: 12,
    backgroundColor: 'transparent',
  },
  viewAllAmountText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  viewAllNameText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 2,
  },
  viewAllDateText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  viewAllActionBtn: {
    marginTop: 10,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  viewAllActionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  receiptCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  receiptTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  receiptIconCol: {
    marginTop: 2,
  },
  receiptCardTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
    flex: 1,
    paddingRight: 6,
  },
  receiptCardSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 17,
  },
  receiptPaidTag: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 10.5,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 0.3,
  },
  receiptVerifiedTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.3,
  },
  receiptAnnualTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.3,
  },
  receiptBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  receiptEmailBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  receiptEmailBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  receiptDownloadBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  receiptDownloadBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  receiptToggleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  receiptToggleTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  receiptToggleSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 17,
  },
  receiptToggleSwitch: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#cbd5e1',
    padding: 2,
    justifyContent: 'center',
  },
  receiptToggleSwitchOn: {
    backgroundColor: '#0f172a',
  },
  receiptToggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  receiptToggleThumbOn: {
    alignSelf: 'flex-end',
  },
  autoEmailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  autoEmailTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  autoEmailSub: {
    fontSize: 10.5,
    color: '#64748b',
    marginTop: 1,
  },
  toggleSwitch: {
    width: 42,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#cbd5e1',
    padding: 2,
  },
  toggleSwitchOn: {
    backgroundColor: '#09090b',
  },
  toggleCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffffff',
  },
  toggleCircleOn: {
    alignSelf: 'flex-end',
  },

  /* ── Statement Modal & Dispatched Confirmation ── */
  stmtCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  stmtTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  stmtSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  dispatchedContent: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  dispatchedIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#ecfdf5',
    borderWidth: 1.5,
    borderColor: '#a7f3d0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  dispatchedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  dispatchedSub: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 290,
  },
  dispatchedEmailBold: {
    fontWeight: '700',
    color: '#0f172a',
    textDecorationLine: 'underline',
    textDecorationColor: '#cbd5e1',
  },
  dispatchedPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 18,
  },
  dispatchedPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  dispatchedPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  stmtActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stmtActionBtnPrimary: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  stmtActionBtnPrimaryText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  stmtActionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0f172a',
  },

  /* ── My Orders & Redemptions (Exact Match to Reference Screenshot & Profile Menu.html) ── */
  ordersDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 2,
  },
  ordersSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
  },
  ordersCloseCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderFilterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 16,
  },
  orderFilterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderFilterPillActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  orderFilterPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  orderFilterPillTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  exactOrderCard: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e8edf3',
    borderRadius: 22,
    padding: 16,
  },
  orderCardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderCardIdDateText: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderCardIdBold: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  orderCardDateText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
  },
  orderStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  orderStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  orderStatusBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  exactOrderProductBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  exactOrderProductImg: {
    width: 66,
    height: 66,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
  },
  exactOrderBrandTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#7e8e9f',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  exactOrderTitleText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  exactOrderVariantText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  exactOrderPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  exactOrderPointsText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#0f172a',
  },
  exactOrderCashText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  exactOrderSubtext: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 12,
  },
  exactOrderDeliveredInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  exactOrderDeliveredSubtext: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginRight: 8,
  },
  exactOrderWithdrawnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  exactOrderWithdrawnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  exactOrderActionsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  exactOrderActionsRowEnd: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  // Soft lavender bordered button (Track Order, Exchange Item)
  orderLavenderBtn: {
    height: 38,
    paddingHorizontal: 16,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  orderLavenderBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  // Clean white/subtle bordered button (Return Item, Rate Product, Invoice, Receipt)
  orderLightBtn: {
    height: 38,
    paddingHorizontal: 15,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderLightBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  // Soft rose bordered cancel button (Cancel Order)
  orderCancelLightBtn: {
    height: 38,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderCancelLightBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  // Muted grey disabled pill (7-Day Window Ended)
  orderWindowEndedBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderWindowEndedBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
  },
  // Backwards-compatible aliases
  orderTrackBtn: {
    height: 38,
    paddingHorizontal: 16,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  orderTrackBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderCancelBtn: {
    height: 38,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  orderExchangeBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  orderExchangeBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderReturnBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderReturnBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderRateBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderRateBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderInvoiceBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderInvoiceBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderReceiptBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderReceiptBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderManageCardBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderManageCardBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderSecondaryBtn: {
    flex: 1,
    height: 38,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderSecondaryBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  ordersDoneBtn: {
    height: 52,
    backgroundColor: '#09090b',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 4,
  },
  ordersDoneBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },

  /* ── Timeline ── */
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#cbd5e1',
  },
  timelineStepTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f172a',
  },
  timelineStepDate: {
    fontSize: 10.5,
    color: '#64748b',
  },

  /* ── Form & Inputs ── */
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  textInput: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  radioOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  radioOptionRowActive: {
    borderColor: '#09090b',
    backgroundColor: '#ffffff',
  },
  radioCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#cbd5e1',
  },
  radioCircleActive: {
    borderColor: '#09090b',
    backgroundColor: '#09090b',
  },
  radioLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  radioSubLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  exchangePickupBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    gap: 2,
  },
  exchangePickupLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  exchangePickupText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },

  /* ── Referrals & VIP Rewards (Exact Match to Reference Screenshot & Profile Menu.html) ── */
  referralDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 2,
  },
  referralSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
  },
  referralCloseCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  referralVipCard: {
    marginTop: 18,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e8edf3',
    borderRadius: 22,
    padding: 18,
  },
  referralVipTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  referralVipHeaderTag: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7e8e9f',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  referralVipSubText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 3,
  },
  referralActiveBadgePill: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  referralActiveBadgePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  referralCodeBoxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  referralCodePill: {
    flex: 1,
    height: 48,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  referralCodePillText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: 1.5,
  },
  referralCopyCodeBtn: {
    height: 48,
    backgroundColor: '#09090b',
    borderRadius: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  referralCopyCodeBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '700',
  },
  referralSocialRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  referralSocialBtn: {
    flex: 1,
    height: 46,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  referralSocialBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  howReferralsSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7e8e9f',
    letterSpacing: 0.6,
    marginTop: 22,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  howReferralsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'stretch',
  },
  howReferralStepCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e8edf3',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  howStepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  howStepCircleNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  howStepExactTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 4,
  },
  howStepExactSub: {
    fontSize: 9.5,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 13,
  },
  referralDoneBtn: {
    height: 52,
    backgroundColor: '#09090b',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    marginBottom: Platform.OS === 'android' ? 36 : 8,
  },
  referralDoneBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },

  /* ── Official Authentic Bank Real Logos in Bank Accounts ── */
  bankLogoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  bankRealLogo: {
    width: 28,
    height: 28,
  },
  receiptTopHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 4,
  },


  /* ── Minimal Luxury Referral Invite Card Canvas (Off-screen) ── */
  referralCanvasCard: {
    width: 380,
    backgroundColor: '#09090b',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  refCanvasHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  refCanvasBrandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  refCanvasLogoCircle: {
    width: 36,
    height: 36,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refCanvasBrandText: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#ffffff',
  },
  refCanvasBrandTag: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#a1a1aa',
  },
  refCanvasAccessPill: {
    backgroundColor: '#27272a',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  refCanvasAccessText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#fbbf24',
  },
  refCanvasDivider: {
    height: 1,
    backgroundColor: '#27272a',
    marginBottom: 20,
  },
  refCanvasBody: {
    alignItems: 'center',
    marginBottom: 22,
  },
  refCanvasHeading: {
    fontSize: 28,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.6,
  },
  refCanvasSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#a1a1aa',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 10,
    lineHeight: 18,
  },
  refCanvasTicket: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  refCanvasTicketLeft: {
    flex: 1,
    alignItems: 'center',
  },
  refCanvasTicketLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#71717a',
    marginBottom: 2,
  },
  refCanvasCodeText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  refCanvasTicketDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#3f3f46',
  },
  refCanvasTicketRight: {
    flex: 1,
    alignItems: 'center',
  },
  refCanvasIdText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#e4e4e7',
    letterSpacing: 0.5,
  },
  refCanvasBenefitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginBottom: 18,
  },
  refCanvasBenefitTag: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#d4d4d8',
  },
  refCanvasFooter: {
    alignItems: 'center',
  },
  refCanvasUrlText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#71717a',
    letterSpacing: 0.3,
  },
  offscreenCaptureWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: -999,
    opacity: 0.01,
  },

  /* ── Delivery Addresses (Exact match to Reference Screenshot & Profile Menu.html) ── */
  addressSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  addressSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  addressCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  addAddressBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  addAddressPillBtn: {
    backgroundColor: '#09090b',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  addAddressPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  addressSheetSub: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    marginTop: 8,
    marginBottom: 16,
    fontWeight: '500',
  },
  exactAddressCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    gap: 3,
  },
  exactAddressCardDefault: {
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  exactAddressTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  exactTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  exactTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  exactDefaultPill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  exactDefaultText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.4,
  },
  exactRemovePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  exactRemoveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  exactAddressName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
    marginBottom: 2,
  },
  exactAddressPhone: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b',
  },
  exactAddressLine: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    fontWeight: '500',
  },
  exactAddressCity: {
    fontSize: 12.5,
    color: '#64748b',
    lineHeight: 18,
    fontWeight: '500',
  },
  exactAddressPincode: {
    fontFamily: 'Inter_800ExtraBold',
    color: '#0f172a',
  },
  exactSetDefaultWrap: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 10,
    marginTop: 8,
    alignItems: 'flex-end',
  },
  exactSetDefaultBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  exactSetDefaultText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptyAddressBox: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyAddressIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyAddressTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  emptyAddressSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 17,
  },

  /* ── Address Text Input ── */
  addTextInput: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.8,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    paddingHorizontal: 15,
    fontSize: 13.5,
    fontWeight: '400',
    color: '#6b7280',
  },

  /* ── FAQs ── */
  sectionHeaderLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  faqCard: {
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  faqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  faqNumBadge: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqNumText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0f172a',
  },
  faqQuestionText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  faqExpandIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748b',
  },
  faqAnswerText: {
    fontSize: 11.5,
    color: '#475569',
    lineHeight: 16,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  closedConversationsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 6,
  },
  closedConvText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  ticketTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  ticketSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  ticketDate: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  ticketStatusBox: {
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
  },
  ticketStatusTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  ticketStatusSub: {
    fontSize: 11.5,
    color: '#64748b',
    marginTop: 2,
  },
  detailDataRow: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  detailDataLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  detailDataVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 2,
  },
  detailDrawerDesc: {
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 20,
    fontWeight: '500',
  },
  emptyBox: {
    paddingVertical: 32,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
  },
  dialogTopProductCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    marginBottom: 16,
    gap: 14,
  },
  dialogTopProductImg: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    resizeMode: 'contain',
  },
  dialogTopBrandTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  dialogTopTitleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
  },
  dialogTopVariantText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  dialogSectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 12,
    marginTop: 4,
  },
  /* ── Luxury Selectable Cards (Replaces circular radios) ── */
  luxurySelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  luxurySelectCardActive: {
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  luxurySelectTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  luxurySelectTitleActive: {
    color: '#0f172a',
  },
  luxurySelectSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2.5,
    lineHeight: 16,
  },
  luxurySelectCheckWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  luxurySelectCheckWrapActive: {
    borderColor: '#0f172a',
    backgroundColor: '#ffffff',
  },
  luxurySelectDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0f172a',
  },
  luxurySelectUncheckedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#cbd5e1',
  },

  /* ── Return Verification Policy Section (Premium & Minimal, No Red, No Border) ── */
  returnWarningCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    alignItems: 'flex-start',
    borderWidth: 0,
  },
  returnWarningIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  returnWarningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  returnWarningDesc: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 17,
    fontWeight: '400',
  },

  /* ── Edit Address Action Pill ── */
  exactEditPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  exactEditText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },

  /* ── Orders: Payment Transaction & Reward Withdrawn Boxes ── */
  exactPaymentBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  paymentBankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paymentBankTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  paymentBankSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  paymentAmountText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
  },
  paymentPointsEarnedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  paymentPointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  paymentPointsText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },
  rewardDestinationBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rewardDestinationText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },

  /* ── Backward Compatibility ── */
  dialogRadioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  dialogRadioCardActive: {
    borderColor: '#7c3aed',
    backgroundColor: '#faf5ff',
  },
  dialogRadioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  dialogRadioOuterActive: {
    borderColor: '#7c3aed',
  },
  dialogRadioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  dialogRadioInnerActive: {
    backgroundColor: '#7c3aed',
  },
  dialogRadioTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  dialogRadioSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
    lineHeight: 16,
  },
  dialogCourierCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 16,
    marginTop: 6,
    marginBottom: 14,
  },
  dialogCourierHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dialogCourierHeaderText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  dialogEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dialogEditBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  dialogCourierAddressText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 19,
  },
  dialogCourierNoteText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 5,
    lineHeight: 17,
  },
  dialogPrimaryBtn: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  dialogPrimaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  dialogDangerBtn: {
    backgroundColor: '#ef4444',
    borderRadius: 20,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  dialogDangerBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  trackingShipmentCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 14,
  },
  trackingShipmentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  trackingShipmentAwbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e8edf3',
    marginVertical: 6,
  },
  trackingShipmentAwbText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  trackingCopyAwbBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  trackingCopyAwbBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  trackingPartnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 6,
  },
  trackingPartnerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  trackingCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  trackingCallBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16a34a',
  },
  trackingTimelineContainer: {
    paddingLeft: 4,
    paddingVertical: 6,
    marginBottom: 12,
  },
  trackingTimelineItem: {
    flexDirection: 'row',
    minHeight: 58,
  },
  trackingTimelineLeft: {
    width: 28,
    alignItems: 'center',
  },
  trackingTimelineDotDone: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  trackingTimelineDotCurrent: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    borderWidth: 3,
    borderColor: '#bfdbfe',
  },
  trackingTimelineDotUpcoming: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#cbd5e1',
    zIndex: 2,
    marginTop: 3,
  },
  trackingTimelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 2,
  },
  trackingTimelineLineDone: {
    backgroundColor: '#16a34a',
  },
  trackingTimelineRight: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 16,
  },
  trackingStepTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  trackingStepTitleCurrent: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  trackingStepDate: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  trackingStepSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  trackingDestinationCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 10,
  },
  rateTagChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  rateTagChipActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#93c5fd',
  },
  rateTagChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  rateTagChipTextActive: {
    color: '#1d4ed8',
  },

  /* ── Official Tax Invoice Canvas Styles ── */
  invoiceCanvasCard: {
    width: 380,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  invCanvasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  invCanvasBrandCol: {
    flex: 1,
    paddingRight: 10,
  },
  invCanvasLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  invCanvasCompanyName: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: 0.3,
  },
  invCanvasCompanySub: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  invCanvasGstText: {
    fontSize: 8.5,
    color: '#64748b',
    lineHeight: 12,
  },
  invCanvasBadgeCol: {
    alignItems: 'flex-end',
  },
  invCanvasInvoiceBadge: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 4,
  },
  invCanvasInvoiceBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.8,
  },
  invCanvasOriginalText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  invCanvasNumberText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0f172a',
  },
  invCanvasDivider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 14,
  },
  invCanvasMetaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  invCanvasMetaCol: {
    flex: 1,
  },
  invCanvasMetaColRight: {
    flex: 1,
    alignItems: 'flex-start',
  },
  invCanvasMetaHeader: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  invCanvasCustomerName: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 2,
  },
  invCanvasCustomerAddr: {
    fontSize: 9.5,
    color: '#475569',
    lineHeight: 13,
    marginBottom: 3,
  },
  invCanvasCustomerPhone: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#64748b',
  },
  invCanvasMetaRowText: {
    fontSize: 10,
    color: '#334155',
    lineHeight: 15,
  },
  invCanvasMetaBold: {
    fontWeight: '700',
    color: '#0f172a',
  },
  invCanvasStatusPill: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  invCanvasStatusPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#059669',
  },
  invCanvasTable: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 14,
  },
  invCanvasTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  invCanvasTableTh: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  invCanvasTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  invCanvasItemTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0f172a',
  },
  invCanvasItemVariant: {
    fontSize: 9,
    color: '#64748b',
    marginTop: 1,
  },
  invCanvasTableTd: {
    fontSize: 10.5,
    color: '#334155',
  },
  invCanvasBottomGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 12,
  },
  invCanvasSealBox: {
    flex: 1,
    paddingTop: 6,
  },
  invCanvasStampCircle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#16a34a',
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  invCanvasStampText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#16a34a',
    letterSpacing: 0.5,
  },
  invCanvasSealNote: {
    fontSize: 8,
    color: '#94a3b8',
    lineHeight: 11,
  },
  invCanvasTotalsBox: {
    width: 140,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  invTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  invTotalLabel: {
    fontSize: 9.5,
    color: '#64748b',
  },
  invTotalVal: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  invCanvasDividerThin: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 4,
  },
  invGrandTotalLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0f172a',
  },
  invGrandTotalVal: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0f172a',
  },
  invCanvasFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
    alignItems: 'center',
  },
  invCanvasFooterText: {
    fontSize: 8,
    color: '#94a3b8',
    textAlign: 'center',
  },
  rateMenuSubText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
    fontWeight: '500',
  },
  rateRewardPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rateRewardPillClaimed: {
    backgroundColor: '#ecfdf5',
  },
  rateRewardPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  rateRewardPillTextClaimed: {
    color: '#047857',
  },
  rateSheetSub: {
    fontSize: 12.5,
    color: '#64748b',
    marginTop: 2,
  },
  rateBonusBanner: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 14,
    marginTop: 8,
    marginBottom: 14,
  },
  rateBonusTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  rateBonusNote: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 3,
    lineHeight: 17,
  },
  rateStarsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  rateStarBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateStarBtnActive: {
    backgroundColor: '#fffbeb',
    borderColor: '#fcd34d',
  },
  rateFeedbackInput: {
    minHeight: 74,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0f172a',
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  rateStoreLinkBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  rateStoreLinkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6d28d9',
  },
  referralLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  referralLinkText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  referralLinkCopyChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#0f172a',
  },
  referralLinkCopyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
});

export default React.memo(ProfileScreen);
