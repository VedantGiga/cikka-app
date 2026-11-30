import { BillpayHistoryItem, getBillpayHistory } from '@/api/billpay';
import { apiRequest } from '@/api/client';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { HeadlessSetuReceiptDownloader } from '@/components/pay/HeadlessSetuReceiptDownloader';
import { HeadlessSetuTransactionsSync } from '@/components/pay/HeadlessSetuTransactionsSync';
import { getBankOrBillerLogo } from '@/constants/billerLogos';
import { useAddress } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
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
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Keyboard,
  Linking,
  Modal,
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
  ViewStyle
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import ViewShot, { captureRef } from 'react-native-view-shot';
import AddAddressScreen, { AddAddressScreenData } from './AddAddressScreen';
import PaymentHistoryScreen from './PaymentHistoryScreen';
import SavedAddressesScreen, { SavedAddressItem } from './SavedAddressesScreen';
import SupportConciergeScreen from './SupportConciergeScreen';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const SCREEN_HEIGHT = Math.min(WIN_HEIGHT || 844, 900);
const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 76, 292);
const CARD_GAP = 14;
const CARD_SNAP_INTERVAL = CARD_WIDTH + CARD_GAP;
const CARD_SIDE_INSET = (SCREEN_WIDTH - CARD_WIDTH) / 2;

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
  limit: string;
  used: string;
  balance: string;
  dueText: string;
  color: string;
  network: 'visa' | 'mastercard' | 'rupay' | 'amex';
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
  const context = useContext(ProfileToastContext);
  const toastMsg = propToastMsg !== undefined ? propToastMsg : context?.toastMsg;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT || 750)).current;
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    const handleKeyboardShow = (e: any) => {
      const h = e?.endCoordinates?.height || 260;
      const duration = Platform.OS === 'ios' ? (e?.duration || 250) : 180;
      Animated.timing(keyboardShiftAnim, {
        toValue: h,
        duration,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }).start();
    };

    const handleKeyboardHide = (e: any) => {
      const duration = Platform.OS === 'ios' ? (e?.duration || 200) : 150;
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }).start();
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
  }, []);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      sheetAnim.setValue(SCREEN_HEIGHT || 750);
      keyboardShiftAnim.setValue(0);
      backdropAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(sheetAnim, {
          toValue: 0,
          damping: 28,
          stiffness: 240,
          mass: 0.85,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      if (instantHide) {
        backdropAnim.setValue(0);
        sheetAnim.setValue(SCREEN_HEIGHT || 750);
        setRendered(false);
        return;
      }
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: SCREEN_HEIGHT || 750,
          duration: 220,
          easing: Easing.bezier(0.32, 0, 0.67, 0),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
      });
    }
  }, [visible, instantHide]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible && !rendered) return null;

  const combinedTranslateY = Animated.subtract(sheetAnim, keyboardShiftAnim);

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
        {/* Stationary Ambient Blur Backdrop (In-tree so Android dimezisBlurView blurs ProfileScreen cleanly with zero white flash) */}
        <CikkaBlurBackdrop
          opacityAnim={backdropAnim}
          blurIntensity={12}
          darkness="rgba(0, 0, 0, 0.14)"
          onPress={onClose}
        />

        {/* Bottom Sheet Popup Container (Slides smoothly from bottom and shifts above keyboard) */}
        <Animated.View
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
            { transform: [{ translateY: combinedTranslateY }] },
          ]}
        >
          {children}
        </Animated.View>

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
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, token, updateUserProfile, logout } = useAuth();
  const { refreshNotifications } = useNotifications();
  const { wallet, claimAppRatingReward, refreshWallet } = useWallet();
  const appRatingClaimed = wallet.appRatingClaimed;
  const activeUserIdRef = useRef<string | null>(token && user?.id ? user.id : null);
  activeUserIdRef.current = token && user?.id ? user.id : null;

  const toProperTitleCase = (name?: string): string => {
    if (!name || name.toLowerCase().includes('sujal') || name.toUpperCase() === 'DEV BYPASS USER') {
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
    if (!courier) return 'Express Delivery';
    let cleaned = courier
      .replace(/\b(BlueDart|Delhivery|DTDC|FedEx|Ecom Express|Shadowfax|Xpressbees|India Post)(\s+Express)?\b/gi, '')
      .replace(/\s*\/\s*/g, ' ')
      .replace(/Courier partner/gi, '')
      .replace(/\s*\(?0\.5kg\)?/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!cleaned || cleaned === '3PL') {
      return 'Express Delivery';
    }
    cleaned = cleaned.replace(/^\((.*)\)$/, '$1').trim();
    return cleaned || 'Express Delivery';
  };

  const userName = toProperTitleCase(user?.name);
  const userPhone = formatDisplayPhone(user?.phone);
  const referralCode = useMemo(() => {
    const explicitCode = String((user as any)?.referralCode || '').trim().toUpperCase();
    if (explicitCode) return explicitCode;
    if (userName && userName !== 'Cikka Member') {
      return `CIKKA-${userName.split(' ')[0].toUpperCase()}`;
    }
    if (user?.id) {
      return `CIKKA-${user.id.slice(-6).toUpperCase()}`;
    }
    return 'CIKKA6000';
  }, [user, userName]);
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
  const [mandateToCancel, setMandateToCancel] = useState<string | null>(null);
  const [confirmSignOutVisible, setConfirmSignOutVisible] = useState(false);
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
      limit: c.limit || '1,50,000',
      used: c.used || '0',
      balance: c.balance || c.dueAmount || '₹0.00',
      dueText: c.dueText || 'Due in 4 days',
      color: (c.gradient && c.gradient[0]) || c.color || '#093a74',
      network: (c.network as any) || 'mastercard',
      cardholder: c.cardholder || (user?.name ? user.name.toUpperCase() : 'CIKKA MEMBER'),
    }));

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
      city: a.city || 'Mumbai',
      state: a.state || 'Maharashtra',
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
      openStatementsPage();
    } else if (data?.openDrawer === 'support') {
      openSupportPage();
    } else if (data?.openDrawer === 'addresses') {
      openAddressesPage();
    } else if (data?.openDrawer) {
      setActiveDrawer(data.openDrawer);
    }
  }, [data?.openDrawer]);

  // Sub-states
  const [bankSegment, setBankSegment] = useState<'accounts' | 'autopay'>('accounts');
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
  const [exchangeCause, setExchangeCause] = useState('SIZE');
  const [returnReason, setReturnReason] = useState('QUALITY');
  const [customExchangeAddr, setCustomExchangeAddr] = useState('Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai');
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
      const withdrawnOrdersKey = getUserScopedKey(STORAGE_BASE_KEYS.REWARD_WITHDRAWN_ORDERS, requestUserId);
      let withdrawnOrderIds: string[] = [];
      if (withdrawnOrdersKey) {
        try {
          const rawWithdrawn = await AsyncStorage.getItem(withdrawnOrdersKey);
          if (rawWithdrawn) {
            const parsed = JSON.parse(rawWithdrawn);
            if (Array.isArray(parsed)) {
              withdrawnOrderIds = parsed.map(String);
            }
          }
        } catch { }
      }

      const res = await apiRequest<{ success: boolean; orders: any[]; next_cursor?: string | null }>('/user/orders/my-orders?limit=50');
      if (activeUserIdRef.current !== requestUserId) {
        return;
      }
      if (res && res.success && Array.isArray(res.orders)) {
        const liveOrders: UserOrderItem[] = res.orders.map((o: any) => ({
          id: o.id,
          internalId: o.internalId,
          totalAmount: typeof o.totalAmount === 'number' ? o.totalAmount : undefined,
          isLive: true,
          type: 'PRODUCT',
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
          returnWindowEnded: o.returnWindowEnded ?? false,
          status: (o.status === 'DELIVERED'
            ? 'DELIVERED'
            : o.status === 'CANCELLED' || o.status === 'RETURNED'
              ? 'CANCELLED'
              : o.status === 'EXCHANGE'
                ? 'EXCHANGE_IN_PROGRESS'
                : 'IN_TRANSIT') as UserOrderItem['status'],
          statusText: o.statusText || 'In transit',
          statusSubtext: cleanShippingSubtext(o.statusSubtext || o.courier || ''),
          rewardWithdrawn: Boolean(
            o.rewardWithdrawn ||
            withdrawnOrderIds.includes(String(o.id)) ||
            (o.internalId && withdrawnOrderIds.includes(String(o.internalId))) ||
            withdrawnOrderIds.includes(String(o.orderNumber || ''))
          ),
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
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Dedicated slide animation for full-screen Statements & Payment Receipts Page
  const statementsSlideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [isStatementsPageOpen, setIsStatementsPageOpen] = useState(false);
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
  const [statementMonthFilter, setStatementMonthFilter] = useState<'all' | 'pay' | 'mall'>('all');

  const handleDownloadMallReceipt = (order: UserOrderItem) => {
    if (downloadingMallOrderId) return;
    setDownloadingMallOrderId(order.id);
    setActiveDownloadMallOrder(order);
    setTimeout(async () => {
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
    setTimeout(async () => {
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

    return Array.from(buckets.values())
      .map((b) => ({
        ...b,
        entries: b.entries.sort((a, z) => z.timestamp - a.timestamp),
      }))
      .sort((a, z) => z.monthKey.localeCompare(a.monthKey));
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

  const openStatementsPage = () => {
    refreshBillpayReceipts();
    setSelectedStatementMonthKey(null);
    setStatementMonthFilter('all');
    setStatementsSyncKey((k) => k + 1);
    setIsStatementsPageOpen(true);
    statementsSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(statementsSlideAnim, {
      toValue: 0,
      duration: 320,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeStatementsPage = () => {
    Animated.timing(statementsSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 260,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsStatementsPageOpen(false);
    });
  };

  // Dedicated slide animation for full-screen Payment History Page (matching Statements)
  const historySlideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [isHistoryPageOpen, setIsHistoryPageOpen] = useState(false);

  const openHistoryPage = () => {
    setIsHistoryPageOpen(true);
    historySlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(historySlideAnim, {
      toValue: 0,
      duration: 320,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeHistoryPage = useCallback(() => {
    Animated.timing(historySlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 260,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsHistoryPageOpen(false);
    });
  }, [historySlideAnim]);

  // Dedicated slide animation for full-screen 24/7 Support & Concierge Page
  const supportSlideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [isSupportPageOpen, setIsSupportPageOpen] = useState(false);

  const openSupportPage = () => {
    setIsSupportPageOpen(true);
    supportSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(supportSlideAnim, {
      toValue: 0,
      duration: 320,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeSupportPage = () => {
    Animated.timing(supportSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 260,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsSupportPageOpen(false);
    });
  };

  useEffect(() => {
    if (!isSupportPageOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSupportPage();
      return true;
    });
    return () => sub.remove();
  }, [isSupportPageOpen]);

  // Dedicated slide animation for full-screen Saved Delivery Addresses Page
  const addressesSlideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [isAddressesPageOpen, setIsAddressesPageOpen] = useState(false);

  // Dedicated slide animation for full-screen Add / Edit Delivery Address Page
  const addAddressSlideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [addAddressFormData, setAddAddressFormData] = useState<AddAddressScreenData | null>(null);
  const addAddressClosingRef = useRef(false);

  const openAddressesPage = () => {
    setIsAddressesPageOpen(true);
    addressesSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(addressesSlideAnim, {
      toValue: 0,
      duration: 320,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeAddressesPage = useCallback(() => {
    Animated.timing(addressesSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 260,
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
      duration: 280,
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
      duration: 240,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      addAddressClosingRef.current = false;
      setAddAddressFormData(null);
    });
  }, [addAddressSlideAnim]);

  useFocusEffect(
    useCallback(() => {
      if (!isAddressesPageOpen || !isActive || addAddressFormData !== null) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        closeAddressesPage();
        return true;
      });
      return () => sub.remove();
    }, [isAddressesPageOpen, isActive, addAddressFormData, closeAddressesPage])
  );

  useFocusEffect(
    useCallback(() => {
      if (!isHistoryPageOpen || !isActive) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        closeHistoryPage();
        return true;
      });
      return () => sub.remove();
    }, [isHistoryPageOpen, isActive, closeHistoryPage])
  );

  useEffect(() => {
    slideAnim.setValue(0);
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
    if (itemKey === 'Upgrade') {
      openDetail(
        'Cikka Pro Membership',
        'Unlock zero-forex markup on international transactions, unlimited complimentary domestic & international airport lounge visits, and 5X CI coin point accelerators on all bill settlements.',
        'Activate Pro (Complimentary)',
        () => {
          showToast('✓ Pro Membership Active!');
          setActiveDrawer('none');
        }
      );
    } else if (itemKey === 'Cards') {
      setActiveDrawer('cards');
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
      openDetail(
        'Privacy Policy & Terms',
        'All credit card bill payments and tokenized account data are governed in strict accordance with Reserve Bank of India (RBI) directions. Sensitive data is protected via 256-bit AES encryption with zero storage of CVVs or banking PINs.',
        'I Understand',
        () => setActiveDrawer('none')
      );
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
  }) => {
    if (!visible) return null;
    return (
      <View
        style={[StyleSheet.absoluteFill, { zIndex: 10000, elevation: 10000 }]}
        pointerEvents="auto"
      >
        <View style={styles.blurModalOverlay}>
          <CikkaBlurBackdrop
            blurIntensity={12}
            darkness="rgba(0, 0, 0, 0.16)"
            onPress={onClose}
          />

          <View style={styles.warningCardSheet}>
            <View style={styles.warningIconCircle}>
              {icon}
            </View>

            <Text style={styles.warningSheetTitle}>{title}</Text>
            <Text style={styles.warningSheetDesc}>{description}</Text>

            <View style={{ width: '100%', gap: 10, marginTop: 20 }}>
              <TouchableOpacity
                style={[
                  styles.warningConfirmBtn,
                  confirmVariant === 'destructive' && styles.warningConfirmBtnDestructive,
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
                activeOpacity={0.7}
                disabled={confirmDisabled}
                onPress={onClose}
              >
                <Text style={styles.warningCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>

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

  // Mandates State & Cancellation Flow
  interface ProfileMandateItem {
    id: string;
    title: string;
    sub: string;
    amount: string;
    date: string;
    status: 'Active' | 'Cancelled';
    umn: string;
    frequency: string;
    bankKey: string;
    debitAccount: string;
  }

  const [mandates, setMandates] = useState<ProfileMandateItem[]>([
    {
      id: 'man-1',
      title: 'HDFC Regalia Statement Auto-Debit',
      sub: 'Debits from HDFC Salary A/c (•••• 4912)',
      amount: '₹45,230.50',
      date: '19 Sep 2026',
      status: 'Active',
      umn: 'UMN-884920194821',
      frequency: 'Monthly on bill generation',
      bankKey: 'hdfc',
      debitAccount: 'HDFC Salary A/c (•••• 4912)',
    },
    {
      id: 'man-2',
      title: 'Tata Power Electricity Mandate',
      sub: 'Debits from ICICI Wealth A/c (•••• 8820)',
      amount: '₹3,420.00',
      date: '10 Oct 2026',
      status: 'Active',
      umn: 'UMN-552019283711',
      frequency: 'Monthly',
      bankKey: 'icici',
      debitAccount: 'ICICI Wealth A/c (•••• 8820)',
    },
    {
      id: 'man-3',
      title: 'Airtel Fiber Broadband',
      sub: 'Debits from HDFC Salary A/c (•••• 4920)',
      amount: '₹1,179.00',
      date: '02 Oct 2026',
      status: 'Active',
      umn: 'UMN-441029384729',
      frequency: 'Monthly',
      bankKey: 'hdfc',
      debitAccount: 'HDFC Salary A/c (•••• 4920)',
    },
  ]);
  const [selectedMandate, setSelectedMandate] = useState<ProfileMandateItem | null>(null);

  const handleCancelMandate = (mandateId: string) => {
    setMandateToCancel(mandateId);
  };

  const handleConfirmCancelMandate = () => {
    if (!mandateToCancel) return;
    const mandateId = mandateToCancel;
    setMandates((prev) =>
      prev.map((m) => (m.id === mandateId ? { ...m, status: 'Cancelled' as const } : m))
    );
    if (selectedMandate && selectedMandate.id === mandateId) {
      setSelectedMandate((prev) => (prev ? { ...prev, status: 'Cancelled' as const } : null));
    }
    setMandateToCancel(null);
    showToast('✓ AutoPay mandate successfully cancelled');
  };

  const referralShotRef = useRef<any>(null);
  const [sharingReferral, setSharingReferral] = useState(false);

  const handleCopyReferralCode = async () => {
    await copyToClipboard(referralCode);
    showToast(`📋 Referral code ${referralCode} copied to clipboard!`);
  };

  const handleCopyReferralLink = async () => {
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

  const handleShareReferral = async (type: 'whatsapp' | 'native') => {
    const code = referralCode;
    const referralId = user?.id ? `CK-${user.id.slice(-6).toUpperCase()}` : 'CK-994821';
    const sharePayload = buildReferralShareMessage(code);
    const text = `${sharePayload.message}\nReferral ID: ${referralId}`;

    setSharingReferral(true);
    try {
      let uri: string | null = null;
      if (referralShotRef.current) {
        try {
          await new Promise((r) => setTimeout(r, 100));
          uri = await captureRef(referralShotRef, {
            format: 'png',
            quality: 1.0,
            result: 'tmpfile',
          });
        } catch (e) {
          console.warn('[Referral] captureRef failed:', e);
        }
      }

      // Always copy invitation text to clipboard so it is ready to paste anywhere
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        }
      } catch (_) { }

      // On iOS: Share.share natively embeds BOTH the PNG image and the message caption
      if (Platform.OS === 'ios' && uri) {
        await Share.share({
          message: text,
          url: uri,
          title: `Join me on Cikka with VIP Code ${code}`,
        });
        return;
      }

      // On Android / All platforms: Share the VIP Pass PNG image with the companion text
      if (uri && (await Sharing.isAvailableAsync())) {
        showToast('✓ Sharing VIP Pass with invitation text...');
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: text,
          UTI: 'public.png',
        });
        return;
      }

      // Fallback only if image capture is unavailable
      await Share.share({ message: text, title: 'Join me on Cikka - VIP Invitation' });
    } catch (_e) {
      try {
        await Share.share({ message: text, title: 'Join me on Cikka - VIP Invitation' });
      } catch { }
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
          <TouchableOpacity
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
        {toastMsg && activeDrawer === 'none' && !photoSheetVisible && !cardToRemove && !addressToRemove && !mandateToCancel && !confirmSignOutVisible && (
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
                  transition={150}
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

          {/* ── Feature / Membership Card Banner: Upgrade to Pro (Exact match to Profile Menu.html) ── */}
          <View style={styles.proBanner}>
            <LinearGradient
              colors={['#09090b', '#1a062f', '#3b0764', '#130424', '#09090b']}
              locations={[0, 0.25, 0.6, 0.85, 1]}
              start={{ x: 0, y: 0.2 }}
              end={{ x: 1, y: 0.8 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={{ flex: 1, paddingRight: 14 }}>
              <Text style={styles.proTitle}>Upgrade to Pro</Text>
              <Text style={styles.proSubtitle}>
                Unlock zero-forex markup, airport lounge &amp; 5X rewards
              </Text>
            </View>
            <TouchableOpacity
              style={styles.proBtn}
              onPress={() => handleProfileItem('Upgrade')}
              activeOpacity={0.8}
            >
              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Circle cx="12" cy="12" r="10" />
                <Polyline points="12 8 8 12 12 16" />
                <Line x1="16" y1="12" x2="8" y2="12" />
              </Svg>
              <Text style={styles.proBtnText}>Upgrade</Text>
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
                  <Text style={styles.earnBadgeText}>Earn 500 Points</Text>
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
          <Text style={styles.versionText}>Version 1.0.0</Text>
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
            <TouchableOpacity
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
                setTimeout(() => onNavigate?.('add-card'), 150);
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
              {displayCards.map((c, i) => (
                <View
                  key={c.id}
                  style={[
                    styles.metalCreditCard,
                    {
                      backgroundColor:
                        i === 0
                          ? '#07152b'
                          : i === 1
                            ? '#2b0b08'
                            : '#280816',
                    },
                  ]}
                >
                  {/* Rich Bank Gradient */}
                  <LinearGradient
                    colors={
                      i === 0
                        ? ['#07152b', '#004c8f', '#031b38']
                        : i === 1
                          ? ['#2b0b08', '#a32a19', '#40100c']
                          : ['#280816', '#861f41', '#3b091e']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Ambient Metallic Gloss Overlay */}
                  <LinearGradient
                    colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.02)', 'rgba(0,0,0,0.25)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Top Row: Bank Name & Brand Network Badge */}
                  <View style={styles.cardTopRow}>
                    <View>
                      <Text style={styles.cardBankTitle}>{c.name || 'CREDIT CARD'}</Text>
                      <Text style={styles.cardVerifiedTag}>LINKED &amp; VERIFIED</Text>
                    </View>
                    {/* Mastercard / Network Logo */}
                    <View style={styles.mastercardLogoWrap}>
                      <View style={[styles.mcCircle, { backgroundColor: '#eb001b' }]} />
                      <View style={[styles.mcCircle, { backgroundColor: '#f79e1b', marginLeft: -8 }]} />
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
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={2}>
                        <Path d="M8.5 14.5A4.5 4.5 0 0 0 12 16a4.5 4.5 0 0 0 3.5-1.5" />
                        <Path d="M6 12a8.5 8.5 0 0 1 12 0" />
                        <Path d="M3.5 9.5a12.5 12.5 0 0 1 17 0" />
                      </Svg>
                    </View>

                    {/* Monospace Masked Card Number */}
                    <Text style={styles.cardMaskedDigits}>•••• •••• •••• {c.last || '4821'}</Text>
                  </View>

                  {/* Bottom Section: Cardholder, Outstanding & Remove Card Button */}
                  <View style={styles.cardBottomRow}>
                    <View style={styles.cardMetaRow}>
                      <View>
                        <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                        <Text style={styles.cardMetaValue}>
                          {c.cardholder || (userName ? userName.toUpperCase() : 'CIKKA MEMBER')}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.cardMetaLabel}>OUTSTANDING</Text>
                        <Text style={styles.cardOutstandingValue}>{c.balance || '₹28,450.00'}</Text>
                      </View>
                    </View>

                    {/* Minimal & Visible Remove Saved Card Button (Only if more than 1 card exists) */}
                    {displayCards.length > 1 && (
                      <TouchableOpacity
                        style={styles.cardRemoveBtn}
                        activeOpacity={0.75}
                        onPress={() => setCardToRemove({ id: c.id, name: c.name || 'Credit Card' })}
                      >
                        <Svg width={13.5} height={13.5} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                          <Polyline points="3 6 5 6 21 6" />
                          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </Svg>
                        <Text style={styles.cardRemoveBtnText}>Remove Saved Card</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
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
        {/* ── BANK ACCOUNTS & AUTOPAY MODAL DRAWER ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'bankAccounts'}
          onClose={() => setActiveDrawer('none')}
          containerStyle={{ paddingTop: 20, paddingBottom: 32 }}
        >
          {/* Header: Title on left, circular close button on right */}
          <View style={styles.bankDrawerHeader}>
            <Text style={styles.bankSheetTitle}>Bank Accounts &amp; AutoPay</Text>
            <TouchableOpacity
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

          {/* Segmented Bar */}
          <View style={styles.segmentedBar}>
            <TouchableOpacity
              style={[styles.segmentBtn, bankSegment === 'accounts' && styles.segmentBtnActive]}
              activeOpacity={0.8}
              onPress={() => setBankSegment('accounts')}
            >
              <Text style={[styles.segmentBtnText, bankSegment === 'accounts' && styles.segmentBtnTextActive]}>
                Bank Accounts (3)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segmentBtn, bankSegment === 'autopay' && styles.segmentBtnActive]}
              activeOpacity={0.8}
              onPress={() => setBankSegment('autopay')}
            >
              <Text style={[styles.segmentBtnText, bankSegment === 'autopay' && styles.segmentBtnTextActive]}>
                AutoPays &amp; Mandates (3)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Section Subheader Row (Matching Reference Screenshot) */}
          <View style={styles.bankSubheaderRow}>
            <Text style={styles.bankSubheaderLeft}>
              {bankSegment === 'accounts' ? 'LINKED BANK ACCOUNTS' : 'ACTIVE AUTOPAY MANDATES'}
            </Text>
            <Text style={styles.bankSubheaderRight}>
              {bankSegment === 'accounts' ? 'RBI Tokenized' : '3 Active'}
            </Text>
          </View>

          <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
            {bankSegment === 'accounts' ? (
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
            ) : (
              <View style={{ gap: 12, paddingVertical: 4 }}>
                {mandates.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.autoPayCard}
                    activeOpacity={0.82}
                    onPress={() => setSelectedMandate(item)}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.autoPayTitle}>{item.title}</Text>
                        <Text style={styles.autoPaySub}>{item.sub}</Text>
                      </View>
                      <Text style={styles.autoPayAmount}>{item.amount}</Text>
                    </View>
                    <View style={styles.autoPayFooter}>
                      <Text style={styles.autoPayDate}>Scheduled: {item.date}</Text>
                      <View style={[styles.activePill, item.status === 'Cancelled' && styles.cancelledPill]}>
                        <View style={[styles.greenDot, item.status === 'Cancelled' && styles.redDot]} />
                        <Text style={[styles.activePillText, item.status === 'Cancelled' && styles.cancelledPillText]}>
                          {item.status}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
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

        {/* ── MANDATE DETAILS & CANCELLATION FULL SCREEN (Pure white bg, minimal aesthetic fintech) ── */}
        <Modal
          visible={!!selectedMandate}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setSelectedMandate(null)}
        >
          {selectedMandate && (
            <View style={[styles.mandateFullScreenContainer, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 28) }]}>
              {/* Header bar with Back Chevron and Title */}
              <View style={styles.mandateScreenHeaderBar}>
                <TouchableOpacity
                  onPress={() => setSelectedMandate(null)}
                  style={styles.mandateScreenBackBtn}
                  activeOpacity={0.7}
                >
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Line x1="19" y1="12" x2="5" y2="12" />
                    <Polyline points="12 19 5 12 12 5" />
                  </Svg>
                </TouchableOpacity>
                <Text style={styles.mandateScreenHeaderTitle}>Mandate Details</Text>
                <View style={{ width: 36 }} />
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: 32 }}
                showsVerticalScrollIndicator={false}
              >
                {/* Authentic Logo directly with NO box and NO circle */}
                <View style={styles.mandateLogoDirectWrap}>
                  <Image
                    source={BANK_IMAGE_MAP[selectedMandate.bankKey] || BANK_IMAGE_MAP.hdfc}
                    style={{ width: 64, height: 64 }}
                    contentFit="contain"
                  />
                </View>

                <Text style={styles.mandateTitleText}>{selectedMandate.title}</Text>
                <Text style={styles.mandateAmountText}>{selectedMandate.amount}</Text>

                {/* Status Indicator (Minimal text, no frame) */}
                <View style={styles.mandateStatusRow}>
                  <View style={[styles.greenDot, selectedMandate.status === 'Cancelled' && styles.redDot]} />
                  <Text style={[styles.mandateStatusText, selectedMandate.status === 'Cancelled' && styles.mandateCancelledText]}>
                    {selectedMandate.status === 'Active' ? 'Active AutoPay Mandate' : 'Mandate Cancelled'}
                  </Text>
                </View>

                {/* Minimal Clean Details Box */}
                <View style={styles.mandateInfoBox}>
                  <View style={styles.mandateInfoRow}>
                    <Text style={styles.mandateInfoLabel}>Unique Mandate Number</Text>
                    <Text style={styles.mandateInfoValue}>{selectedMandate.umn}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.mandateInfoRow}>
                    <Text style={styles.mandateInfoLabel}>Debit Account</Text>
                    <Text style={styles.mandateInfoValue}>{selectedMandate.debitAccount}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.mandateInfoRow}>
                    <Text style={styles.mandateInfoLabel}>Debit Frequency</Text>
                    <Text style={styles.mandateInfoValue}>{selectedMandate.frequency}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.mandateInfoRow}>
                    <Text style={styles.mandateInfoLabel}>Next Debit Date</Text>
                    <Text style={styles.mandateInfoValue}>{selectedMandate.date}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.mandateInfoRow}>
                    <Text style={styles.mandateInfoLabel}>Authentication</Text>
                    <Text style={styles.mandateInfoValue}>NPCI e-NACH (RBI Regulated)</Text>
                  </View>
                </View>

                {/* Cancel Mandate Button (White background, neutral border, dark text - NO red color or border) */}
                {selectedMandate.status === 'Active' ? (
                  <TouchableOpacity
                    style={styles.whiteCancelMandateBtn}
                    activeOpacity={0.85}
                    onPress={() => handleCancelMandate(selectedMandate.id)}
                  >
                    <Text style={styles.whiteCancelMandateBtnText}>Cancel Mandate</Text>
                  </TouchableOpacity>
                ) : null}
              </ScrollView>
            </View>
          )}
        </Modal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── EMAIL STATEMENT DIALOG ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'emailStatement'}
          onClose={() => setActiveDrawer('none')}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.sheetTitle}>Email PDF Statement</Text>
            <TouchableOpacity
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
              <TouchableOpacity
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
              <TouchableOpacity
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
            <TouchableOpacity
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
                              <TouchableOpacity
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
                                <TouchableOpacity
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

                                <TouchableOpacity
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
                                  transition={120}
                                />
                              ) : (
                                <View style={[styles.exactOrderProductImg, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' }]}>
                                  <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                  </Svg>
                                </View>
                              )}
                              <View style={{ flex: 1, justifyContent: 'center' }}>
                                <Text style={styles.exactOrderBrandTag}>{order.brand.toUpperCase()}</Text>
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
                                <TouchableOpacity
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

                                <TouchableOpacity
                                  style={styles.orderCancelLightBtn}
                                  activeOpacity={0.8}
                                  onPress={() => {
                                    setSelectedOrder(order);
                                    if (order.rewardWithdrawn) {
                                      setActiveDrawer('rewardLockInfo');
                                      return;
                                    }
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
                              </View>
                            )}

                            {isDelivered && (
                              <View style={{ marginTop: 12 }}>
                                {order.returnWindowEnded ? (
                                  /* Window Ended Layout (Matching Reference Photo 3) */
                                  <View style={styles.exactOrderActionsRow}>
                                    <View style={styles.orderWindowEndedBtn}>
                                      <Text style={styles.orderWindowEndedBtnText}>7-Day Window Ended</Text>
                                    </View>

                                    <TouchableOpacity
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
                                    <TouchableOpacity
                                      style={styles.orderLavenderBtn}
                                      activeOpacity={0.8}
                                      onPress={() => {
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

                                    <TouchableOpacity
                                      style={styles.orderLightBtn}
                                      activeOpacity={0.8}
                                      onPress={() => {
                                        setSelectedOrder(order);
                                        if (order.rewardWithdrawn) {
                                          setActiveDrawer('rewardLockInfo');
                                          return;
                                        }
                                        setActiveDrawer('returnOrder');
                                      }}
                                    >
                                      <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                        <Polyline points="9 14 4 9 9 4" />
                                        <Path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                                      </Svg>
                                      <Text style={styles.orderLightBtnText}>Return Item</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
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
            <TouchableOpacity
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

              {/* Delivery Destination & OTP Card */}
              <View style={styles.trackingDestinationCard}>
                <Text style={styles.dialogCourierHeaderText}>DELIVERY DESTINATION &amp; OTP</Text>
                <Text style={[styles.dialogCourierAddressText, { marginTop: 6 }]}>
                  {customExchangeAddr || 'Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai'}
                </Text>
                <View style={styles.trackingOtpBadge}>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </Svg>
                  <Text style={styles.trackingOtpText}>Secure Delivery OTP: 4920</Text>
                </View>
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
            <TouchableOpacity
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
                  transition={120}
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
                <Text style={styles.dialogCourierHeaderText}>INSTANT CI POINTS REFUND</Text>
                <Text style={styles.dialogCourierAddressText}>
                  Full {selectedOrder.price} will be refunded immediately.
                </Text>
                <Text style={styles.dialogCourierNoteText}>
                  Redeemed points will be restored instantly to your CI Points balance.
                </Text>
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={styles.dialogDangerBtn}
            activeOpacity={0.88}
            onPress={() => {
              // There is no buyer cancel endpoint yet: cancellations are handled by support.
              setActiveDrawer('orders');
              onNavigate?.('help-support', { orderId: selectedOrder?.id });
            }}
          >
            <Text style={styles.dialogDangerBtnText}>Contact support to cancel</Text>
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
            <TouchableOpacity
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
                  transition={120}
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
                  {customExchangeAddr || 'Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai'}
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
              setActiveDrawer('none');
              onNavigate?.('mall', {
                exchangeContext: JSON.stringify({
                  originalOrderId: selectedOrder.internalId || selectedOrder.id,
                  originalOrderNumber: selectedOrder.id,
                  originalOrderPrice: selectedOrder.totalAmount ?? 0,
                  originalTitle: selectedOrder.title,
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
            <TouchableOpacity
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
                  transition={120}
                />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Text style={styles.dialogTopBrandTag}>{selectedOrder.brand.toUpperCase()}</Text>
                  <Text style={styles.dialogTopTitleText} numberOfLines={1}>{selectedOrder.title}</Text>
                  <Text style={styles.dialogTopVariantText}>{selectedOrder.variant}</Text>
                </View>
              </View>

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
                    Please ensure original luxury packaging, warranty card, security tags, and bundled accessories are intact. The pickup agent will perform a physical verification before authorizing your instant 100% CI Points restoration.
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

              {/* Courier Pickup & Refund Card */}
              <View style={styles.dialogCourierCard}>
                <View style={styles.dialogCourierHeaderRow}>
                  <Text style={styles.dialogCourierHeaderText}>PICKUP &amp; POINT REFUND</Text>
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
                  {customExchangeAddr || 'Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai'}
                </Text>
                <Text style={styles.dialogCourierNoteText}>
                  Full {selectedOrder.price} will be credited instantly upon pickup.
                </Text>
              </View>
            </ScrollView>
          )}

          <TouchableOpacity
            style={styles.dialogPrimaryBtn}
            activeOpacity={0.88}
            onPress={() => {
              if (selectedOrder) {
                setUserOrders((prev) =>
                  prev.map((o) =>
                    o.id === selectedOrder.id
                      ? { ...o, status: 'EXCHANGE_IN_PROGRESS', statusText: 'Return Pending', statusSubtext: 'Return requested • Pickup scheduled for tomorrow' }
                      : o
                  )
                );
              }
              showToast(`🔄 Return scheduled! ${selectedOrder?.price} will be refunded upon pickup.`);
              setActiveDrawer('orders');
            }}
          >
            <Text style={styles.dialogPrimaryBtnText}>Submit Return &amp; Refund Request</Text>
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
            <TouchableOpacity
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
            <TouchableOpacity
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
        {/* ── REFERRALS & VIP REWARDS MODAL DRAWER (Exact Match to Reference Screenshot & Profile Menu.html) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'referrals'}
          onClose={() => setActiveDrawer('none')}
          floating
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.88, 720) }}
        >
          {/* Header */}
          <View style={styles.referralDrawerHeader}>
            <Text style={styles.referralSheetTitle}>Referrals &amp; VIP Rewards</Text>
            <TouchableOpacity
              onPress={() => setActiveDrawer('none')}
              style={styles.referralCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* VIP Code Card */}
          <View style={styles.referralVipCard}>
            <View style={styles.referralVipTopRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.referralVipHeaderTag}>YOUR EXCLUSIVE VIP CODE</Text>
                <Text style={styles.referralVipSubText}>Share with fellow credit card holders</Text>
              </View>
              <View style={styles.referralActiveBadgePill}>
                <Text style={styles.referralActiveBadgePillText}>ACTIVE</Text>
              </View>
            </View>

            {/* Code Box + Copy Code Button */}
            <View style={styles.referralCodeBoxRow}>
              <View style={styles.referralCodePill}>
                <Text style={styles.referralCodePillText}>
                  {referralCode}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.referralCopyCodeBtn}
                activeOpacity={0.8}
                onPress={handleCopyReferralCode}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </Svg>
                <Text style={styles.referralCopyCodeBtnText}>Copy Code</Text>
              </TouchableOpacity>
            </View>

            {/* Shareable Cikka Club Invite Link Pill */}
            <View style={styles.referralLinkRow}>
              <Text style={styles.referralLinkText} numberOfLines={1}>
                {referralInviteUrl}
              </Text>
              <TouchableOpacity
                style={styles.referralLinkCopyChip}
                activeOpacity={0.8}
                onPress={handleCopyReferralLink}
              >
                <Text style={styles.referralLinkCopyText}>Copy Link</Text>
              </TouchableOpacity>
            </View>

            {/* Action Buttons: WhatsApp & More Options */}
            <View style={styles.referralSocialRow}>
              <TouchableOpacity
                style={styles.referralSocialBtn}
                activeOpacity={0.8}
                disabled={sharingReferral}
                onPress={() => handleShareReferral('whatsapp')}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="#25D366">
                  <Path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.04 20.15C10.56 20.15 9.11 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.04 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15ZM16.56 14.37C16.31 14.25 15.09 13.65 14.86 13.56C14.63 13.48 14.47 13.44 14.3 13.68C14.14 13.93 13.65 14.5 13.5 14.67C13.35 14.83 13.2 14.85 12.95 14.73C12.7 14.6 11.91 14.34 10.97 13.5C10.24 12.85 9.74 12.05 9.6 11.8C9.45 11.55 9.58 11.42 9.71 11.3C9.82 11.18 9.96 11 10.08 10.86C10.2 10.72 10.25 10.62 10.33 10.45C10.41 10.29 10.37 10.15 10.31 10.02C10.25 9.9 9.76 8.7 9.56 8.2C9.36 7.72 9.16 7.78 9.01 7.78L8.54 7.77C8.38 7.77 8.11 7.83 7.88 8.08C7.66 8.33 7.02 8.93 7.02 10.15C7.02 11.37 7.91 12.54 8.03 12.71C8.16 12.87 9.78 15.37 12.26 16.44C12.85 16.7 13.31 16.85 13.67 16.97C14.26 17.15 14.8 17.13 15.22 17.06C15.7 16.99 16.69 16.46 16.9 15.88C17.1 15.3 17.1 14.81 17.04 14.71C16.98 14.6 16.81 14.5 16.56 14.37Z" />
                </Svg>
                <Text style={styles.referralSocialBtnText}>WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.referralSocialBtn}
                activeOpacity={0.8}
                disabled={sharingReferral}
                onPress={() => handleShareReferral('native')}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Circle cx="18" cy="5" r="3" />
                  <Circle cx="6" cy="12" r="3" />
                  <Circle cx="18" cy="19" r="3" />
                  <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </Svg>
                <Text style={styles.referralSocialBtnText}>More Options</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* How Referrals Work Section */}
          <Text style={styles.howReferralsSectionTitle}>HOW REFERRALS WORK</Text>
          <View style={styles.howReferralsRow}>
            <View style={styles.howReferralStepCard}>
              <View style={styles.howStepCircle}>
                <Text style={styles.howStepCircleNum}>1</Text>
              </View>
              <Text style={styles.howStepExactTitle}>Send Invite</Text>
              <Text style={styles.howStepExactSub}>Share code or link with friends</Text>
            </View>

            <View style={styles.howReferralStepCard}>
              <View style={styles.howStepCircle}>
                <Text style={styles.howStepCircleNum}>2</Text>
              </View>
              <Text style={styles.howStepExactTitle}>First Bill Pay</Text>
              <Text style={styles.howStepExactSub}>Friend pays bill min ₹1,000</Text>
            </View>

            <View style={styles.howReferralStepCard}>
              <View style={styles.howStepCircle}>
                <Text style={styles.howStepCircleNum}>3</Text>
              </View>
              <Text style={styles.howStepExactTitle}>Get 500 CI Points Each</Text>
              <Text style={styles.howStepExactSub}>500 CI Points added instantly</Text>
            </View>
          </View>

          {/* Done Button */}
          <TouchableOpacity
            style={styles.referralDoneBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('none')}
          >
            <Text style={styles.referralDoneBtnText}>Done</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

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
              <Text style={styles.refCanvasBenefitTag}>• 500 CI Points</Text>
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
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#F8FAFC',
                zIndex: 75,
                transform: [{ translateX: addressesSlideAnim }],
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
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#FFFFFF',
                zIndex: 85,
                transform: [{ translateX: addAddressSlideAnim }],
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
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#F8FAFC',
                zIndex: 75,
                transform: [{ translateX: supportSlideAnim }],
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
            <TouchableOpacity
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
            <TouchableOpacity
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
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#ffffff',
                zIndex: 60,
                transform: [{ translateX: historySlideAnim }],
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
        {isStatementsPageOpen && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#f8fafc',
                zIndex: 60,
                transform: [{ translateX: statementsSlideAnim }],
              },
            ]}
          >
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
                          <View style={styles.receiptBtnRow}>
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
                      .filter((e) => statementMonthFilter === 'all' || e.kind === statementMonthFilter)
                      .map((entry) => {
                        if (entry.kind === 'pay') {
                          const item = entry.payItem;
                          const amtFormatted = `₹${entry.amountNum.toLocaleString('en-IN', {
                            minimumFractionDigits: entry.amountNum % 1 === 0 ? 0 : 2,
                            maximumFractionDigits: 2,
                          })}`;
                          const billerLabel = item.billerName || item.category || 'Bill Payment';
                          return (
                            <View key={entry.id} style={styles.viewAllCard}>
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
                                <TouchableOpacity
                                  style={styles.viewAllActionBtn}
                                  activeOpacity={0.82}
                                  disabled={downloadingReceiptId === item.id}
                                  onPress={() => handleDownloadStatementReceipt(item)}
                                >
                                  {downloadingReceiptId === item.id ? (
                                    <ActivityIndicator size="small" color="#0f172a" />
                                  ) : (
                                    <Text style={styles.viewAllActionBtnText}>
                                      Download Receipt
                                    </Text>
                                  )}
                                </TouchableOpacity>
                              </View>
                            </View>
                          );
                        }

                        const order = entry.orderItem;
                        const amtDisplay = order.cashPaid || order.price || `₹${entry.amountNum.toLocaleString('en-IN')}`;
                        return (
                          <View key={entry.id} style={styles.viewAllCard}>
                            <View style={styles.viewAllTopImageWrap}>
                              {order.image ? (
                                <Image
                                  source={{ uri: order.image }}
                                  style={StyleSheet.absoluteFillObject}
                                  contentFit="cover"
                                />
                              ) : (
                                <Svg width={44} height={44} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                  <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                                  <Line x1="3" y1="6" x2="21" y2="6" />
                                  <Path d="M16 10a4 4 0 0 1-8 0" />
                                </Svg>
                              )}
                            </View>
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
                              <TouchableOpacity
                                style={styles.viewAllActionBtn}
                                activeOpacity={0.82}
                                onPress={() => {
                                  closeStatementsPage();
                                  setOrderFilterTab('all');
                                  setHighlightedOrderId(order.id);
                                  setSelectedOrder(order);
                                  setTimeout(() => {
                                    setActiveDrawer('orders');
                                    setTimeout(() => {
                                      const y = orderCardYRef.current[order.id];
                                      if (typeof y === 'number') {
                                        ordersScrollRef.current?.scrollTo({
                                          y: Math.max(0, y - 12),
                                          animated: true,
                                        });
                                      }
                                    }, 260);
                                  }, 180);
                                }}
                              >
                                <Text style={styles.viewAllActionBtnText}>
                                  View Details
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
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
            <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
          confirmVariant: 'destructive',
          confirmDisabled: deletingAddress,
          onConfirm: handleConfirmDeleteAddress,
        })}

        {/* ── MANDATE CANCELLATION CUSTOM POPUP ── */}
        {renderConfirmModal({
          visible: !!mandateToCancel,
          onClose: () => setMandateToCancel(null),
          icon: (
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="12" cy="12" r="10" />
              <Line x1="15" y1="9" x2="9" y2="15" />
              <Line x1="9" y1="9" x2="15" y2="15" />
            </Svg>
          ),
          title: 'Cancel AutoPay Mandate',
          description: 'Are you sure you want to cancel this AutoPay mandate? Future automatic debits will be paused.',
          confirmLabel: 'Confirm Cancellation',
          confirmVariant: 'destructive',
          onConfirm: handleConfirmCancelMandate,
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
            <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
        })}
      </Animated.View>
    </ProfileToastContext.Provider>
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
    maxWidth: 340,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  warningIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  warningSheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  warningSheetDesc: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  warningConfirmBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  warningConfirmBtnDestructive: {
    backgroundColor: '#dc2626',
    shadowColor: '#dc2626',
  },
  warningConfirmBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  warningCancelBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 14,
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
    paddingHorizontal: 20,
    paddingVertical: 18,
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
    fontSize: 12,
    color: 'rgba(233, 213, 255, 0.85)',
    marginTop: 4,
    lineHeight: 17,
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
    width: CARD_WIDTH,
    height: 420,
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
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  segmentBtnActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  segmentBtnTextActive: {
    fontWeight: '700',
    color: '#0f172a',
  },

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

  /* ── AutoPay ── */
  autoPayCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  autoPayTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  autoPaySub: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    marginTop: 2,
  },
  autoPayAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
  },
  autoPayFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  autoPayDate: {
    fontSize: 11.5,
    color: '#64748b',
    fontWeight: '500',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  activePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#059669',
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
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    zIndex: 10,
  },
  circleNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllFilterTabActive: {
    backgroundColor: '#ffffff',
  },
  viewAllFilterTabText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b',
    letterSpacing: -0.1,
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
    backgroundColor: '#f8fafc',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  viewAllTopImageWrap: {
    width: '100%',
    height: 118,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  viewAllFullPayBg: {
    width: '100%',
    height: 118,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllFullPayLogo: {
    width: 82,
    height: 82,
  },
  viewAllScrim: {
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  viewAllAmountText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  viewAllNameText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
    marginTop: 2,
  },
  viewAllDateText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  viewAllActionBtn: {
    marginTop: 10,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#ffffff',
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
  cancelledPill: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  cancelledPillText: {
    color: '#ef4444',
  },
  redDot: {
    backgroundColor: '#ef4444',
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

  /* ── Minimal Mandate Details Modal ── */
  mandateDetailsCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 14,
    alignItems: 'center',
  },
  mandateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  mandateLogoBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mandateTitleText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    textAlign: 'center',
    marginTop: 6,
  },
  mandateAmountText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#09090b',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  mandateStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 18,
  },
  mandateStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  mandateCancelledText: {
    color: '#ef4444',
  },
  mandateInfoBox: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 20,
  },
  mandateInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  mandateInfoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  mandateInfoValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  mandateFullScreenContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  mandateScreenHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  mandateScreenBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  mandateScreenHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
  },
  mandateLogoDirectWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  whiteCancelMandateBtn: {
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  whiteCancelMandateBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#09090b',
  },
  mandateActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  cancelMandateBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cancelMandateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
  },
  mandateDoneBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mandateDoneBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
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
  trackingOtpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 10,
    alignSelf: 'flex-start',
    gap: 6,
  },
  trackingOtpText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1d4ed8',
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
