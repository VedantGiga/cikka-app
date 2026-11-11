import { apiRequest } from '@/api/client';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { BANK_IMAGE_MAP } from '@/components/home/BankPickerModal';
import { useAddress } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useSecurity } from '@/context/SecurityContext';
import '@/utils/applyGlobalFont';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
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
  TouchableWithoutFeedback,
  View,
  ViewStyle
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import ViewShot, { captureRef } from 'react-native-view-shot';
import CiRewardsLedgerScreen from './CiRewardsLedgerScreen';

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

interface SupportFaqItem {
  id: number;
  q: string;
  a: string;
}

interface ClosedTicketItem {
  id: number;
  title: string;
  sub: string;
  date: string;
  type: 'bank' | 'person' | 'card' | 'chat';
  brand: string;
  txId: string;
  orderId: string;
  amount: number;
  dateFull: string;
}

const FAQS_DATA: SupportFaqItem[] = [
  { id: 1, q: "How do I buy a gift card?", a: "To buy a gift card, simply go to the brand whose gift card you want to purchase, select the desired amount, and complete the payment using UPI or a credit/debit card." },
  { id: 2, q: "Where can I find my purchased gift cards?", a: "To find your purchased gift cards, tap on the top-right menu from the Home page and click on “My brand cards.”" },
  { id: 3, q: "What types of gift cards are available on the platform?", a: "A diverse range of gift cards are available, including popular retailers, restaurants, and entertainment options. Explore the available options by browsing a particular category and scrolling through the listed brands." },
  { id: 4, q: "How do I check the balance of my gift card?", a: "To check the remaining balance of your gift card, please check directly with the brand the card belongs to." },
  { id: 5, q: "Is there an expiration date for the gift cards?", a: "Yes, all gift cards have expiration dates. You can find this information in the terms and conditions of a brand card before purchase. After purchase, check the “My brand cards” section for the exact expiry date." },
  { id: 6, q: "Can I transfer a gift card to someone else?", a: "Yes, you can share a gift card with anyone after it's generated. Please note that gift cards are like cash—once shared, there’s no way to stop the other person from using it. Share with caution." },
  { id: 7, q: "Are there any fees associated with using or generating gift cards?", a: "There are no fees for generating gift cards. However, if you pay using a debit or credit card, a small transaction fee is added to cover the payment provider’s processing charges." },
  { id: 8, q: "Can I get a refund for a purchased gift card?", a: "Unfortunately, brands do not offer refunds or cancellations for purchased gift cards. Please review your selection carefully before completing the purchase." },
  { id: 9, q: "Are there restrictions on where I can use the gift cards?", a: "Gift card usage restrictions depend on the brand. Please check the specific terms and conditions of the gift card to know where and how it can be used." },
  { id: 10, q: "How do I redeem a gift card?", a: "Different brands have different redemption processes. Check the “How to use” section under the brand you want to redeem the card for, and you’ll find detailed instructions there." },
  { id: 11, q: "What security measures are in place to protect my gift card information?", a: "We prioritize the security of your gift card information. Gift cards are generated automatically and only shared with you. Our platform uses encryption and industry-standard security measures to protect your data and transactions." },
  { id: 12, q: "How do I contact customer support for gift card-related issues?", a: "If you face any issues with your gift cards, please reach out to our support team. Share the exact issue you’re facing, along with screenshots if possible, and we’ll assist you in resolving it quickly." },
];

const CLOSED_TICKETS_DATA: ClosedTicketItem[] = [
  { id: 1, title: "When will I get the refund?", sub: "Testing ticket", date: "5d", type: "bank", brand: "Zomato", txId: "01KWVGNR6RXKN19YKVR3Q5TZBH", orderId: "01KWVGNRBQ273JK4PG48TZXQHE", amount: 1000, dateFull: "23 Sep 4:18 PM" },
  { id: 2, title: "Unable to make payments", sub: "Testing ticket", date: "9 Sept", type: "person", brand: "HDFC Regalia", txId: "01KWVGNM9RXKN19YKVR3Q5TZAA", orderId: "01KWVGNM9273JK4PG48TZXQAA", amount: 2450, dateFull: "9 Sep 2:15 PM" },
  { id: 3, title: "Gift card expired", sub: "Testing ticket", date: "9 Sept", type: "card", brand: "Amazon", txId: "01KWVGNR6RXKN19YKVR3Q5TZBH", orderId: "01KWVGNRBQ273JK4PG48TZXQHE", amount: 1000, dateFull: "9 Sep 11:30 AM" },
  { id: 4, title: "Change Profile name or Email", sub: "Testing ticket", date: "9 Sept", type: "person", brand: "Account Services", txId: "01KWVGNR6RXKN19YKVR3Q5TZ99", orderId: "01KWVGNRBQ273JK4PG48TZXQ99", amount: 0, dateFull: "9 Sep 10:00 AM" },
  { id: 5, title: "Gift card expired", sub: "Testing ticket", date: "6 Jul", type: "card", brand: "Swiggy", txId: "01KWVGNR6RXKN19YKVR3Q5TZBH", orderId: "01KWVGNRBQ273JK4PG48TZXQHE", amount: 1000, dateFull: "6 Jul 4:18 PM" },
  { id: 6, title: "test ticket", sub: "test ticket", date: "6 Jul", type: "chat", brand: "Cikka Support", txId: "01KWVGNR6RXKN19YKVR3Q5TZ11", orderId: "01KWVGNRBQ273JK4PG48TZXQ11", amount: 500, dateFull: "6 Jul 3:45 PM" },
  { id: 7, title: "test ticket 2", sub: "ignore , from priyanshu", date: "6 Jul", type: "chat", brand: "Cikka Support", txId: "01KWVGNR6RXKN19YKVR3Q5TZ22", orderId: "01KWVGNRBQ273JK4PG48TZXQ22", amount: 500, dateFull: "6 Jul 2:10 PM" },
  { id: 8, title: "My account is blocked", sub: "test ticket by priyanshu", date: "6 Jul", type: "chat", brand: "Account Security", txId: "01KWVGNR6RXKN19YKVR3Q5TZ33", orderId: "01KWVGNRBQ273JK4PG48TZXQ33", amount: 0, dateFull: "6 Jul 1:00 PM" },
  { id: 9, title: "Amount deducted but transaction failed", sub: "Testing ticket", date: "29 Jun", type: "bank", brand: "Myntra", txId: "01KWVGNR6RXKN19YKVR3Q5TZ44", orderId: "01KWVGNRBQ273JK4PG48TZXQ44", amount: 1500, dateFull: "29 Jun 6:20 PM" },
  { id: 10, title: "Store refusing to accept gift card", sub: "test ticket", date: "29 Jun", type: "card", brand: "Starbucks", txId: "01KWVGNR6RXKN19YKVR3Q5TZ55", orderId: "01KWVGNRBQ273JK4PG48TZXQ55", amount: 750, dateFull: "29 Jun 5:12 PM" },
  { id: 11, title: "Delete my account", sub: "test ticket", date: "29 Jun", type: "person", brand: "Account Services", txId: "01KWVGNR6RXKN19YKVR3Q5TZ66", orderId: "01KWVGNRBQ273JK4PG48TZXQ66", amount: 0, dateFull: "29 Jun 3:00 PM" },
  { id: 12, title: "Issue with Terms & Conditions", sub: "Attachments: Transaction ID: 01K...", date: "29 Jun", type: "card", brand: "MakeMyTrip", txId: "01KWVGNR6RXKN19YKVR3Q5TZ77", orderId: "01KWVGNRBQ273JK4PG48TZXQ77", amount: 3000, dateFull: "29 Jun 11:45 AM" },
];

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
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  toastMsg?: string | null;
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
  }, [visible]);

  if (!visible && !rendered) return null;

  const combinedTranslateY = Animated.subtract(sheetAnim, keyboardShiftAnim);

  return (
    <Modal
      visible={true}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        {/* Stationary Ambient Blur Backdrop (Smooth progressive blur transition) */}
        <CikkaBlurBackdrop opacityAnim={backdropAnim} onPress={onClose} />

        {/* Bottom Sheet Popup Container (Slides smoothly from bottom and shifts above keyboard) */}
        <Animated.View
          style={[
            styles.bottomSheetContainer,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
            containerStyle,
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
    </Modal>
  );
}

function ProfileScreen({ onNavigate, onBack, isActive = true, data }: ProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { user, token, updateUserProfile, logout } = useAuth();
  const { lockType, hasSecurityConfigured } = useSecurity();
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

  const userName = toProperTitleCase(user?.name);
  const userPhone = formatDisplayPhone(user?.phone);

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
    saveAddress: contextSaveAddress,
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




  // Orders State (Mall Purchases, Card Bill Payments & Reward Withdrawals)
  const [userOrders, setUserOrders] = useState<UserOrderItem[]>([
    {
      id: 'CK-984210',
      type: 'PRODUCT',
      title: 'Sony WH-1000XM5 Wireless Headphones',
      brand: 'Sony Audio',
      variant: 'Silver • Over-Ear Noise-Cancelling',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
      price: '1,500 CI Points',
      cashPaid: '₹0.00',
      date: '29 Sep 2026',
      status: 'IN_TRANSIT',
      statusText: 'In Transit',
      statusSubtext: 'Dispatched via BlueDart (Est: 02 Oct 2026)',
      rewardWithdrawn: false,
      courier: 'BlueDart Express (AWB #849201938)',
      trackingHistory: [
        { step: 'Order Confirmed', date: '29 Sep, 10:30 AM', done: true },
        { step: 'Packed & Handed to BlueDart', date: '29 Sep, 04:15 PM', done: true },
        { step: 'In Transit (Bandra Logistics Hub)', date: '30 Sep, 02:00 AM', done: true, current: true },
        { step: 'Out for Delivery', date: '02 Oct, Morning', done: false },
        { step: 'Delivered', date: '02 Oct, Estimated', done: false },
      ],
    },
    {
      id: 'TX-892401',
      type: 'PAYMENT',
      title: 'HDFC Regalia Statement Settlement',
      brand: 'HDFC Bank',
      variant: 'Card Bill Payment ••••• 4821',
      image: '',
      price: '₹45,230.50',
      cashPaid: '₹45,230.50',
      date: '28 Sep 2026',
      status: 'SUCCESS',
      statusText: 'Payment Successful',
      statusSubtext: 'Settled via HDFC NetBanking • Ref #01KWVGNR6RXK',
      rewardWithdrawn: false,
      courier: 'RBI Tokenized Direct Settlement',
      paymentAmount: '₹45,230.50',
      paymentBank: 'HDFC Regalia Credit Card (•••• 4821)',
      pointsEarned: '+452 CI Points',
      txRef: '01KWVGNR6RXKN19YKVR3Q5TZBH',
    },
    {
      id: 'CK-973054',
      type: 'PRODUCT',
      title: 'Apple AirPods Max Headphones',
      brand: 'Apple Luxe',
      variant: 'Space Grey • Smart Case Included',
      image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
      price: '2,200 CI Points',
      cashPaid: '₹0.00',
      date: '25 Sep 2026',
      deliveredDate: '28 Sep 2026',
      status: 'DELIVERED',
      statusText: 'Delivered',
      statusSubtext: 'Delivered on Sep 28, 2026 to Home A/c',
      rewardWithdrawn: true,
      withdrawalDestination: 'Credited to HDFC Bank A/c •••• 4912',
      courier: 'Delhivery Surface (AWB #910283712)',
      trackingHistory: [
        { step: 'Order Confirmed', date: '25 Sep, 09:10 AM', done: true },
        { step: 'Dispatched', date: '26 Sep, 02:00 PM', done: true },
        { step: 'Out for Delivery', date: '28 Sep, 08:30 AM', done: true },
        { step: 'Delivered', date: '28 Sep, 02:45 PM', done: true, current: true },
      ],
    },
    {
      id: 'TX-883109',
      type: 'PAYMENT',
      title: 'ICICI Platinum Statement Settlement',
      brand: 'ICICI Bank',
      variant: 'Card Bill Payment ••••• 9012',
      image: '',
      price: '₹14,200.00',
      cashPaid: '₹14,200.00',
      date: '20 Sep 2026',
      status: 'SUCCESS',
      statusText: 'Payment Successful',
      statusSubtext: 'Settled via UPI AutoPay • Ref #01KWVGNRBQ27',
      rewardWithdrawn: false,
      courier: 'RBI Tokenized Direct Settlement',
      paymentAmount: '₹14,200.00',
      paymentBank: 'ICICI Platinum Credit Card (•••• 9012)',
      pointsEarned: '+142 CI Points',
      txRef: '01KWVGNRBQ273JK4PG48TZXQHE',
    },
    {
      id: 'RW-771920',
      type: 'REWARD',
      title: 'Taj Hotels Luxury Stay Privilege (₹5,000)',
      brand: 'Taj InnerCircle',
      variant: 'Instant Digital Voucher • ₹5,000 Value',
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      price: '5,000 CI Points',
      cashPaid: '₹0.00',
      date: '18 Sep 2026',
      deliveredDate: '18 Sep 2026',
      status: 'DELIVERED',
      statusText: 'Reward Withdrawn',
      statusSubtext: 'Claimed & Transferred to Taj InnerCircle #TC-99412',
      rewardWithdrawn: true,
      withdrawalDestination: 'Taj InnerCircle Membership #TC-99412',
      courier: 'Instant Digital Voucher Dispatch',
    },
    {
      id: 'CK-852109',
      type: 'PRODUCT',
      title: 'Nespresso Vertuo Next Coffee Machine',
      brand: 'Nespresso Luxe',
      variant: 'Matte Black • Aeroccino Milk Frother',
      image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80',
      price: '3,100 CI Points',
      cashPaid: '₹0.00',
      date: '12 Aug 2026',
      deliveredDate: '15 Aug 2026',
      returnWindowEnded: true,
      status: 'DELIVERED',
      statusText: 'Delivered',
      statusSubtext: 'Delivered on Aug 15, 2026',
      rewardWithdrawn: false,
      courier: 'BlueDart Express (AWB #772910384)',
      trackingHistory: [
        { step: 'Order Confirmed', date: '12 Aug', done: true },
        { step: 'Delivered', date: '15 Aug', done: true, current: true },
      ],
    },


  ]);

  // Modal / Drawer Active States
  const [activeDrawer, setActiveDrawer] = useState<
    | 'none'
    | 'cards'
    | 'bankAccounts'
    | 'statements'
    | 'orders'
    | 'referrals'
    | 'addresses'
    | 'addAddress'
    | 'support'
    | 'ticketDetail'
    | 'closedConversations'
    | 'detail'
    | 'emailStatement'
    | 'statementDispatched'
    | 'trackOrder'
    | 'exchangeOrder'
    | 'returnOrder'
    | 'cancelOrder'
    | 'rateOrder'
    | 'editExchangeAddress'
    | 'rewardLockInfo'
  >(() => (data?.openDrawer ? data.openDrawer : 'none'));

  useEffect(() => {
    if (data?.openDrawer) {
      setActiveDrawer(data.openDrawer);
    }
  }, [data?.openDrawer]);

  // Sub-states
  const [bankSegment, setBankSegment] = useState<'accounts' | 'autopay'>('accounts');
  const [orderFilterTab, setOrderFilterTab] = useState<'all' | 'payments' | 'rewards' | 'transit' | 'delivered'>('all');
  const [stmtFilterCategory, setStmtFilterCategory] = useState<'all' | 'monthly' | 'card' | 'annual'>('all');
  const [autoEmailStmt, setAutoEmailStmt] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<UserOrderItem | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<ClosedTicketItem>(CLOSED_TICKETS_DATA[0]);
  const [expandedFaqId, setExpandedFaqId] = useState<number | null>(null);
  const [starRating, setStarRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [cancelReason, setCancelReason] = useState('mistake');
  const [exchangeCause, setExchangeCause] = useState('SIZE');
  const [returnReason, setReturnReason] = useState('QUALITY');
  const [customExchangeAddr, setCustomExchangeAddr] = useState('Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai');
  const [customAddressInput, setCustomAddressInput] = useState('');
  const [targetEmailStmt, setTargetEmailStmt] = useState('sujal.mehta@gmail.com');
  const [alwaysSendEmail, setAlwaysSendEmail] = useState(true);
  const [currentStmtDocTitle, setCurrentStmtDocTitle] = useState('');

  // The signed-in buyer's Cikka Mall orders (GET /user/orders/my-orders, user token only)
  const fetchBackendOrders = useCallback(async () => {
    const requestUserId = token && user?.id ? user.id : null;
    if (!requestUserId) {
      setUserOrders((prev) => prev.filter((o) => !o.isLive));
      return;
    }

    try {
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
          brand: o.brand || 'Cikka Mall',
          variant: (o.items && o.items.length > 1 ? `${o.items.length} items` : o.variant) || 'Standard Delivery',
          image: o.image || '',
          price: o.price || `₹${(o.totalAmount || 0).toLocaleString('en-IN')}`,
          cashPaid: o.price || `₹${(o.totalAmount || 0).toLocaleString('en-IN')}`,
          date: o.date ? new Date(o.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent',
          deliveredDate: o.deliveredDate
            ? new Date(o.deliveredDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            : undefined,
          returnWindowEnded: o.returnWindowEnded ?? false,
          status: (o.status === 'DELIVERED'
            ? 'DELIVERED'
            : o.status === 'CANCELLED' || o.status === 'RETURNED'
              ? 'CANCELLED'
              : o.status === 'EXCHANGE'
                ? 'EXCHANGE_IN_PROGRESS'
                : 'IN_TRANSIT') as UserOrderItem['status'],
          statusText: o.statusText || 'In transit',
          statusSubtext: o.statusSubtext || o.courier || '',
          rewardWithdrawn: false,
          courier: o.courier || 'Courier partner',
          trackingHistory: [
            { step: 'Order Confirmed', date: 'Confirmed', done: true },
            { step: 'Packed & Dispatched', date: 'Dispatched', done: o.status !== 'PENDING' },
            { step: 'In Transit', date: 'On the way', done: o.status === 'SHIPPED' || o.status === 'DELIVERED', current: o.status === 'SHIPPED' },
            { step: 'Delivered', date: 'Completed', done: o.status === 'DELIVERED' },
          ],
        }));
        // Mall orders come only from the API; other entries (bill payments, rewards) stay as they are.
        setUserOrders((prev) => [...liveOrders, ...prev.filter((o) => o.type !== 'PRODUCT')]);
      }
    } catch (err: any) {
      console.warn('[ProfileScreen] Orders fetch notice:', err.message);
    }
    // Re-fetch when the signed-in account changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.id, user?.phone]);

  useEffect(() => {
    setSelectedOrder(null);
    setActiveDrawer('none');
    setUserOrders((prev) => prev.filter((o) => !o.isLive));
    if (token && user?.id) {
      fetchBackendOrders();
    }
  }, [token, user?.id, fetchBackendOrders]);

  // Address form & editing state
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [newAddrTag, setNewAddrTag] = useState<'HOME' | 'OFFICE' | 'OTHER'>('HOME');
  const [newAddrName, setNewAddrName] = useState('Sujal Patel');
  const [newAddrPhone, setNewAddrPhone] = useState('+91 98765 43210');
  const [newAddrFlat, setNewAddrFlat] = useState('');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('Mumbai');
  const [newAddrState, setNewAddrState] = useState('Maharashtra');
  const [newAddrPincode, setNewAddrPincode] = useState('400050');
  const [newAddrDefault, setNewAddrDefault] = useState(true);

  // Toast / feedback banner
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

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

  const openStatementsPage = () => {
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

  // Dedicated slide animation for full-screen CI Rewards Ledger Page
  const ciLedgerSlideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const [isCiLedgerPageOpen, setIsCiLedgerPageOpen] = useState(false);

  const openCiLedgerPage = () => {
    setIsCiLedgerPageOpen(true);
    ciLedgerSlideAnim.setValue(SCREEN_WIDTH);
    Animated.timing(ciLedgerSlideAnim, {
      toValue: 0,
      duration: 320,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  };

  const closeCiLedgerPage = () => {
    Animated.timing(ciLedgerSlideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 260,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      setIsCiLedgerPageOpen(false);
    });
  };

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
      onNavigate?.('payment-history', { from: 'profile' });
    } else if (itemKey === 'BankAccounts') {
      setActiveDrawer('bankAccounts');
    } else if (itemKey === 'Statements') {
      openStatementsPage();
    } else if (itemKey === 'Rewards' || itemKey === 'CiLedger') {
      openCiLedgerPage();
    } else if (itemKey === 'Orders') {
      fetchBackendOrders();
      setActiveDrawer('orders');
    } else if (itemKey === 'Coupons' || itemKey === 'Vouchers') {
      onNavigate?.('my-coupons');
    } else if (itemKey === 'Wishlist') {
      openDetail(
        'Luxury Wishlist',
        'Your saved privileges for Apple Store, Dyson, Emirates and Taj Hotels are bookmarked. When point multipliers or instant statement credits activate, you will receive real-time notifications.',
        'Browse Cikka Mall Deals',
        () => {
          setActiveDrawer('none');
          onNavigate?.('mall');
        }
      );
    } else if (itemKey === 'Referrals') {
      setActiveDrawer('referrals');
    } else if (itemKey === 'Notifications') {
      onNavigate?.('notifications');
    } else if (itemKey === 'Security') {
      onNavigate?.('security-settings', { from: 'profile' });
    } else if (itemKey === 'Addresses') {
      setActiveDrawer('addresses');
    } else if (itemKey === 'RateUs') {
      openDetail(
        'Rate Cikka on App Store',
        'Your experience shapes our craftsmanship. If you enjoy seamless bill tracking and luxury reward redemption, please leave us a 5-star rating on the App Store.',
        'Submit 5-Star Rating ★★★★★',
        () => {
          showToast('★ Thank You For Your Support!');
          setActiveDrawer('none');
        }
      );
    } else if (itemKey === 'Support') {
      setActiveDrawer('support');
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
      setUserOrders((prev) => prev.filter((o) => !o.isLive));
      await logout();
      setConfirmSignOutVisible(false);
      onNavigate?.('auth');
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
  }: {
    visible: boolean;
    onClose: () => void;
    icon: React.ReactNode;
    title: string;
    description: React.ReactNode;
    confirmLabel: string;
    onConfirm: () => void;
    confirmDisabled?: boolean;
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.blurModalOverlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFill}>
            <BlurView
              intensity={8}
              tint="light"
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
          </View>
        </TouchableWithoutFeedback>

        <View style={styles.warningCardSheet}>
          <View style={styles.warningIconCircle}>
            {icon}
          </View>

          <Text style={styles.warningSheetTitle}>{title}</Text>
          <Text style={styles.warningSheetDesc}>{description}</Text>

          <View style={{ width: '100%', gap: 10, marginTop: 20 }}>
            <TouchableOpacity
              style={[styles.warningConfirmBtn, confirmDisabled && { opacity: 0.6 }]}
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
    </Modal>
  );

  const handleRemoveSavedCard = (id: string) => {
    removeCard(id);
    showToast('✓ Card removed from saved cards');
  };

  const openAddAddressModal = () => {
    setEditingAddressId(null);
    setNewAddrTag('HOME');
    setNewAddrName(userName || user?.name || '');
    setNewAddrPhone(userPhone || user?.phone || '');
    setNewAddrFlat('');
    setNewAddrStreet('');
    setNewAddrCity('Mumbai');
    setNewAddrState('Maharashtra');
    setNewAddrPincode('');
    setNewAddrDefault(savedAddresses.length === 0);
    setActiveDrawer('addAddress');
  };

  const openEditAddressModal = (addr: DeliveryAddressItem) => {
    setEditingAddressId(addr.id);
    setNewAddrTag(addr.tag);
    setNewAddrName(addr.name);
    setNewAddrPhone(addr.phone);
    setNewAddrFlat(addr.flatNo);
    setNewAddrStreet(addr.street);
    setNewAddrCity(addr.city);
    setNewAddrState(addr.state);
    setNewAddrPincode(addr.pincode);
    setNewAddrDefault(addr.isDefault);
    setActiveDrawer('addAddress');
  };

  const handleSaveNewAddress = async () => {
    if (!newAddrFlat.trim() || !newAddrStreet.trim()) {
      showToast('⚠️ Please enter flat and street address');
      return;
    }
    if (!newAddrPincode.trim() || newAddrPincode.trim().length < 6) {
      showToast('⚠️ Please enter a valid 6-digit pincode');
      return;
    }

    try {
      await contextSaveAddress({
        id: editingAddressId || undefined,
        name: newAddrName.trim() || userName || 'User',
        phone: newAddrPhone.trim() || userPhone || '',
        flatNo: newAddrFlat.trim(),
        houseNo: newAddrFlat.trim(),
        street: newAddrStreet.trim(),
        city: newAddrCity.trim() || 'Mumbai',
        state: newAddrState.trim() || 'Maharashtra',
        pincode: newAddrPincode.trim(),
        tag: newAddrTag,
        isDefault: newAddrDefault,
      });
      showToast(editingAddressId ? '✓ Delivery address updated!' : `✓ Address saved as "${newAddrTag}"`);
      setEditingAddressId(null);
      setActiveDrawer('addresses');
    } catch (e: any) {
      showToast(`⚠️ ${e.message || 'Failed to save address'}`);
    }
    return;
  };



  const handleRemoveAddress = (id: string) => {
    Alert.alert(
      'Delete Address',
      'Are you sure you want to remove this delivery address?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await contextDeleteAddress(id);
              showToast('✓ Address removed');
            } catch (e: any) {
              showToast('⚠️ Failed to remove address');
            }
          },
        },
      ]
    );
    return;
  };



  const handleSetDefaultAddress = async (id: string) => {
    try {
      await contextSetDefaultAddress(id);
      showToast('✓ Set as default delivery address');
    } catch (e: any) {
      showToast('⚠️ Failed to set default address');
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
    Alert.alert(
      'Cancel AutoPay Mandate',
      'Are you sure you want to cancel this AutoPay mandate? Future automatic debits will be paused.',
      [
        { text: 'Keep Active', style: 'cancel' },
        {
          text: 'Confirm Cancellation',
          style: 'destructive',
          onPress: () => {
            setMandates((prev) =>
              prev.map((m) => (m.id === mandateId ? { ...m, status: 'Cancelled' as const } : m))
            );
            if (selectedMandate && selectedMandate.id === mandateId) {
              setSelectedMandate((prev) => (prev ? { ...prev, status: 'Cancelled' as const } : null));
            }
            showToast('✓ AutoPay mandate successfully cancelled');
          },
        },
      ]
    );
  };

  const referralShotRef = useRef<any>(null);
  const [sharingReferral, setSharingReferral] = useState(false);

  const handleCopyReferralCode = () => {
    const code = userName ? `CIKKA-${userName.split(' ')[0].toUpperCase()}` : 'CIKKA-SUJAL';
    showToast(`📋 VIP Referral code ${code} copied to clipboard!`);
  };

  const handleShareReferral = async (type: 'whatsapp' | 'native') => {
    const code = userName ? `CIKKA-${userName.split(' ')[0].toUpperCase()}` : 'CIKKA-SUJAL';
    const referralId = user?.id ? `CK-${user.id.slice(-6).toUpperCase()}` : 'CK-994821';
    const text = `Join me on Cikka — India's premier luxury credit card platform!\n\nUse VIP Referral Code: ${code} (ID: ${referralId})\nClaim your invitation: https://cikka.luxury/invite/${code}`;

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

  /* ── DELIVERED ORDER TAX INVOICE DOWNLOAD & SHARING ENGINE ── */
  const invoiceShotRef = useRef<any>(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<UserOrderItem | null>(null);

  const handleDownloadInvoice = async (order: UserOrderItem) => {
    if (downloadingInvoiceId) return;
    setDownloadingInvoiceId(order.id);
    setInvoiceOrder(order);
    showToast(`📥 Preparing official invoice for ${order.id}...`);

    try {
      // Allow offscreen ViewShot canvas to mount and render with order data
      await new Promise((resolve) => setTimeout(resolve, 350));
      if (invoiceShotRef.current) {
        const uri = await captureRef(invoiceShotRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: `Tax Invoice - ${order.id}`,
            UTI: 'public.png',
          });
          showToast(`✓ Invoice downloaded for ${order.id}`);
        } else {
          await Share.share({
            message: `Official Tax Invoice for Order #${order.id}\nBrand: ${order.brand}\nItem: ${order.title}\nAmount: ${order.cashPaid}\nStatus: Delivered\nTracking: ${order.courier || 'BlueDart Express'}`,
            title: `Cikka Tax Invoice - ${order.id}`,
          });
          showToast(`✓ Invoice ready for ${order.id}`);
        }
      } else {
        showToast(`✓ Invoice generated for ${order.id}`);
      }
    } catch (err) {
      console.warn('[Invoice] captureRef error:', err);
      showToast(`✓ Invoice generated for ${order.id}`);
    } finally {
      setDownloadingInvoiceId(null);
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
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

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
        {toastMsg && activeDrawer === 'none' && !photoSheetVisible && !cardToRemove && !confirmSignOutVisible && (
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

            {/* 3. Bank Accounts & AutoPay */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('BankAccounts')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="3" y1="21" x2="21" y2="21" />
                  <Line x1="3" y1="10" x2="21" y2="10" />
                  <Polyline points="5 6 12 3 19 6" />
                  <Line x1="4" y1="10" x2="4" y2="21" />
                  <Line x1="20" y1="10" x2="20" y2="21" />
                  <Line x1="8" y1="14" x2="8" y2="17" />
                  <Line x1="12" y1="14" x2="12" y2="17" />
                  <Line x1="16" y1="14" x2="16" y2="17" />
                </Svg>
                <Text style={styles.menuTitle}>Bank Accounts &amp; AutoPay</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>HDFC, ICICI</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 4. Statements & Tax Invoices */}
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
                <Text style={styles.menuTitle}>Statements &amp; Tax Invoices</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>Monthly PDF</Text>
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
            {/* 1. Rewards */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Rewards')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="8" width="18" height="4" rx="1" />
                  <Path d="M12 8v13" />
                  <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                  <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
                </Svg>
                <Text style={styles.menuTitle}>CI Rewards Ledger</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.rewardCoinsText}>14,850 CI</Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 2. Orders */}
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

            {/* 3. Coupons */}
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
                <Text style={styles.menuTitle}>Luxury Wishlist</Text>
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

          {/* ─── SECTION 3: PREFERENCES & SECURITY ─── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>PREFERENCES &amp; SECURITY</Text>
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

            {/* 2. Security & App Lock */}
            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => handleProfileItem('Security')}
            >
              <View style={styles.menuLeft}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </Svg>
                <Text style={styles.menuTitle}>Security &amp; App Lock</Text>
              </View>
              <View style={styles.menuRight}>
                <Text style={styles.menuSubText}>
                  {lockType === 'CIKKA_PIN'
                    ? '4-digit PIN'
                    : lockType === 'DEVICE_LOCK'
                      ? 'Device Lock'
                      : hasSecurityConfigured
                        ? 'Configured'
                        : 'Not set'}
                </Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* 3. Delivery Addresses */}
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
                <Text style={styles.starText}>★★★★★</Text>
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
              <Text style={styles.addCardCapsuleBtnText}>+Add</Text>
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
              decelerationRate="fast"
              snapToInterval={CARD_SNAP_INTERVAL}
              snapToAlignment="start"
              disableIntervalMomentum={true}
              style={styles.cardsScrollView}
              contentContainerStyle={[
                styles.cardsCarouselContent,
                { paddingHorizontal: CARD_SIDE_INSET },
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
                        <Text style={styles.cardMetaValue}>{c.cardholder || 'SUJAL P'}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.cardMetaLabel}>OUTSTANDING</Text>
                        <Text style={styles.cardOutstandingValue}>{c.balance || '₹28,450.00'}</Text>
                      </View>
                    </View>

                    {/* Minimal & Visible Remove Saved Card Button */}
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
            <View style={[styles.mandateFullScreenContainer, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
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
              <Text style={styles.dispatchedEmailBold}>{targetEmailStmt || 'sujal.mehta@gmail.com'}</Text>
            </Text>

            <View style={styles.dispatchedPillBadge}>
              <View style={styles.dispatchedPillDot} />
              <Text style={styles.dispatchedPillText}>
                {currentStmtDocTitle || 'September 2026 Payment Receipt'}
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
        {/* ── MY ORDERS & REDEMPTIONS MODAL DRAWER (Exact Match to Reference Screenshot & Profile Menu.html) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'orders'}
          onClose={() => setActiveDrawer('none')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.92, 750) }}
        >
          {/* Header */}
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>My Orders &amp; Redemptions</Text>
            <TouchableOpacity
              onPress={() => setActiveDrawer('none')}
              style={styles.ordersCloseCircleBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Filter Tabs Bar */}
          <View style={{ marginBottom: 16 }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.orderFilterTabsRow}
            >
              {[
                { id: 'all', label: `All Orders (${userOrders.length})` },
                { id: 'payments', label: `Payments (${userOrders.filter((o) => o.type === 'PAYMENT').length})` },
                { id: 'rewards', label: `Reward Withdrawn (${userOrders.filter((o) => o.rewardWithdrawn || o.type === 'REWARD').length})` },
                { id: 'transit', label: `In Transit (${userOrders.filter((o) => o.status === 'IN_TRANSIT').length})` },
                { id: 'delivered', label: `Delivered (${userOrders.filter((o) => o.status === 'DELIVERED' && o.type !== 'PAYMENT').length})` },
              ].map((tab) => {
                const isActive = orderFilterTab === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    style={[
                      styles.orderFilterPill,
                      isActive && styles.orderFilterPillActive,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setOrderFilterTab(tab.id as any)}
                  >
                    <Text
                      style={[
                        styles.orderFilterPillText,
                        isActive && styles.orderFilterPillTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Orders Scrollable List */}
          <ScrollView
            style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.65, 500) }}
            contentContainerStyle={{ paddingBottom: 10 }}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ gap: 14 }}>
              {userOrders
                .filter((o) => {
                  if (orderFilterTab === 'payments') return o.type === 'PAYMENT';
                  if (orderFilterTab === 'rewards') return o.rewardWithdrawn || o.type === 'REWARD';
                  if (orderFilterTab === 'transit') return o.status === 'IN_TRANSIT';
                  if (orderFilterTab === 'delivered') return o.status === 'DELIVERED' && o.type !== 'PAYMENT';
                  return true;
                })
                .map((order) => {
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
                          <View style={styles.paymentPointsEarnedRow}>
                            <View style={styles.paymentPointsBadge}>
                              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                                <Polyline points="20 6 9 17 4 12" />
                              </Svg>
                              <Text style={styles.paymentPointsText}>{order.pointsEarned || '+452 CI Points Earned'}</Text>
                            </View>
                            <Text style={{ fontSize: 11.5, color: '#64748b', fontWeight: '500' }}>Instant Credit</Text>
                          </View>
                        </View>

                        <Text style={styles.exactOrderSubtext}>{order.statusSubtext}</Text>

                        <View style={styles.exactOrderActionsRowEnd}>
                          <TouchableOpacity
                            style={styles.orderLightBtn}
                            activeOpacity={0.8}
                            onPress={() => showToast(`📥 Downloading Payment Receipt for ${order.id}...`)}
                          >
                            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <Polyline points="14 2 14 8 20 8" />
                            </Svg>
                            <Text style={styles.orderLightBtnText}>Payment Receipt</Text>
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
                    <View key={order.id} style={styles.exactOrderCard}>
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
                        <Text style={styles.exactOrderSubtext}>{order.statusSubtext}</Text>
                      ) : (
                        <View style={styles.exactOrderDeliveredInfoRow}>
                          <Text style={styles.exactOrderDeliveredSubtext} numberOfLines={1}>
                            {order.statusSubtext}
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
                                  setSelectedOrder(order);
                                  setActiveDrawer('rateOrder');
                                }}
                              >
                                <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                  <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </Svg>
                                <Text style={styles.orderLightBtnText}>
                                  {order.rating ? `${order.rating}★ Rated` : 'Rate Product'}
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
                                  setSelectedOrder(order);
                                  setActiveDrawer('rateOrder');
                                }}
                              >
                                <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                                  <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </Svg>
                                <Text style={styles.orderLightBtnText}>
                                  {order.rating ? `${order.rating}★ Rated` : 'Rate Product'}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })}
            </View>
          </ScrollView>

          {/* Done Button */}
          <TouchableOpacity
            style={styles.ordersDoneBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('none')}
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
                  <Text style={styles.dialogCourierHeaderText}>SHIPMENT &amp; CARRIER DETAILS</Text>
                  <View style={styles.orderStatusBadge}>
                    <View style={[styles.orderStatusDot, { backgroundColor: '#d97706' }]} />
                    <Text style={[styles.orderStatusBadgeText, { color: '#d97706' }]}>IN TRANSIT</Text>
                  </View>
                </View>

                <View style={styles.trackingShipmentAwbRow}>
                  <Text style={styles.trackingShipmentAwbText}>{selectedOrder.courier}</Text>
                  <TouchableOpacity
                    style={styles.trackingCopyAwbBtn}
                    activeOpacity={0.8}
                    onPress={() => showToast('📋 AWB Tracking Number copied!')}
                  >
                    <Text style={styles.trackingCopyAwbBtnText}>Copy AWB</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.trackingPartnerRow}>
                  <Text style={styles.trackingPartnerText}>Carrier: BlueDart Express • Partner: Rajesh S.</Text>
                  <TouchableOpacity
                    style={styles.trackingCallBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      showToast('📞 Connecting to Delivery Partner...');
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
                  <Text style={styles.dialogCourierHeaderText}>COURIER PICKUP &amp; REPLACEMENT DELIVERY</Text>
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
                  Replacement courier pick-up scheduled for tomorrow.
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

              {/* Return Item Warning Banner */}
              <View style={styles.returnWarningCard}>
                <View style={styles.returnWarningIconWrap}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <Line x1="12" y1="9" x2="12" y2="13" />
                    <Line x1="12" y1="17" x2="12.01" y2="17" />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.returnWarningTitle}>Important Return &amp; Verification Policy</Text>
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
                  <Text style={styles.dialogCourierHeaderText}>COURIER PICKUP &amp; POINT REFUND</Text>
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
                  Full {selectedOrder.price} will be credited instantly upon courier pickup.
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
        {/* ── RATE PRODUCT MODAL ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'rateOrder'}
          onClose={() => setActiveDrawer('orders')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.92, 750) }}
        >
          <View style={styles.ordersDrawerHeader}>
            <Text style={styles.ordersSheetTitle}>Rate &amp; Review Product</Text>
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

              <View style={{ gap: 14, paddingVertical: 8, alignItems: 'center' }}>
                <Text style={styles.dialogSectionLabel}>TAP TO RATE YOUR PRODUCT</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity key={star} onPress={() => setStarRating(star)} activeOpacity={0.7}>
                      <Text style={{ fontSize: 34, color: star <= starRating ? '#f59e0b' : '#cbd5e1' }}>★</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f172a' }}>
                  {starRating === 5
                    ? '★★★★★ Exceptional Quality & Luxury!'
                    : starRating === 4
                      ? '★★★★☆ Very Good Product'
                      : starRating === 3
                        ? '★★★☆☆ Average Experience'
                        : starRating === 2
                          ? '★★☆☆☆ Below Expectations'
                          : '★☆☆☆☆ Unsatisfactory'}
                </Text>

                {/* Quick tags */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginVertical: 6 }}>
                  {['Luxury Finish', 'Fast Delivery', 'Authentic Box', '100% Genuine'].map((tag) => (
                    <TouchableOpacity
                      key={tag}
                      style={styles.rateTagChip}
                      activeOpacity={0.8}
                      onPress={() => {
                        setReviewText((prev) => (prev ? `${prev} • ${tag}` : tag));
                      }}
                    >
                      <Text style={styles.rateTagChipText}>+ {tag}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={{ width: '100%', marginTop: 6 }}>
                  <Text style={styles.dialogSectionLabel}>WRITE A REVIEW (OPTIONAL)</Text>
                  <TextInput
                    style={[styles.textInput, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                    multiline
                    placeholder="Tell us what you liked about this luxury product..."
                    placeholderTextColor="#94a3b8"
                    value={reviewText}
                    onChangeText={setReviewText}
                  />
                </View>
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
                    o.id === selectedOrder.id ? { ...o, rating: starRating, reviewText } : o
                  )
                );
              }
              showToast(`★ Thank you! Rating submitted (${starRating}/5 stars)`);
              setActiveDrawer('orders');
            }}
          >
            <Text style={styles.dialogPrimaryBtnText}>Submit Rating &amp; Review</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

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
              Select or redress the delivery address for courier pickup and replacement delivery.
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
                Early withdrawal of Cashback or CI Points for Order <Text style={{ fontWeight: '800', color: '#0f172a' }}>#{selectedOrder?.id || 'CK-973054'}</Text> locks Return &amp; Cancellation services.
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
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.90, 720) }}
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
                  {userName ? `CIKKA-${userName.split(' ')[0].toUpperCase()}` : 'CIKKA-SUJAL'}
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
                  {userName ? `CIKKA-${userName.split(' ')[0].toUpperCase()}` : 'CIKKA-SUJAL'}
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
                cikka.luxury/invite/{userName ? `CIKKA-${userName.split(' ')[0].toUpperCase()}` : 'CIKKA-SUJAL'}
              </Text>
            </View>
          </ViewShot>
        </View>

        {/* ── OFFICIAL TAX INVOICE VIEWSHOT CANVAS (Offscreen for High-Res PNG Generation) ── */}
        <View style={styles.offscreenCaptureWrapper} pointerEvents="none" collapsable={false}>
          <ViewShot
            ref={invoiceShotRef}
            options={{ format: 'png', quality: 1.0 }}
            style={styles.invoiceCanvasCard}
          >
            {/* Header with Cikka Logo & Tax Invoice Banner */}
            <View style={styles.invCanvasHeader}>
              <View style={styles.invCanvasBrandCol}>
                <View style={styles.invCanvasLogoRow}>
                  <Image
                    source={require('../../assets/images/cikka-logo.png')}
                    style={{ width: 38, height: 38 }}
                    contentFit="contain"
                  />
                  <View>
                    <Text style={styles.invCanvasCompanyName}>CIKKA COMMERCE &amp; LOGISTICS</Text>
                    <Text style={styles.invCanvasCompanySub}>PRIVATE LIMITED</Text>
                  </View>
                </View>
                <Text style={styles.invCanvasGstText}>GSTIN: 27AAACC1234F1Z5 • CIN: U72900MH2025PTC384910</Text>
                <Text style={styles.invCanvasGstText}>Regd: Cikka Tower, BKC, Bandra East, Mumbai - 400051</Text>
              </View>

              <View style={styles.invCanvasBadgeCol}>
                <View style={styles.invCanvasInvoiceBadge}>
                  <Text style={styles.invCanvasInvoiceBadgeText}>TAX INVOICE</Text>
                </View>
                <Text style={styles.invCanvasOriginalText}>ORIGINAL FOR RECIPIENT</Text>
                <Text style={styles.invCanvasNumberText}>INV-{invoiceOrder?.id || 'CK-984210'}</Text>
              </View>
            </View>

            <View style={styles.invCanvasDivider} />

            {/* Billing & Order Meta Details */}
            <View style={styles.invCanvasMetaGrid}>
              <View style={styles.invCanvasMetaCol}>
                <Text style={styles.invCanvasMetaHeader}>BILLED TO / SHIP TO:</Text>
                <Text style={styles.invCanvasCustomerName}>{userName || 'Cikka Member'}</Text>
                <Text style={styles.invCanvasCustomerAddr}>
                  {customExchangeAddr || 'Home: Flat 402, B Wing, Sky Tower, Bandra West, Mumbai, MH - 400050'}
                </Text>
                <Text style={styles.invCanvasCustomerPhone}>{userPhone || '+91 98201 54321'}</Text>
              </View>

              <View style={styles.invCanvasMetaColRight}>
                <Text style={styles.invCanvasMetaHeader}>ORDER &amp; DELIVERY INFO:</Text>
                <Text style={styles.invCanvasMetaRowText}>
                  <Text style={styles.invCanvasMetaBold}>Order ID: </Text>#{invoiceOrder?.id || 'CK-984210'}
                </Text>
                <Text style={styles.invCanvasMetaRowText}>
                  <Text style={styles.invCanvasMetaBold}>Order Date: </Text>{invoiceOrder?.date || 'Recent'}
                </Text>
                <Text style={styles.invCanvasMetaRowText}>
                  <Text style={styles.invCanvasMetaBold}>Delivered Date: </Text>{invoiceOrder?.deliveredDate || 'Delivered'}
                </Text>
                <Text style={styles.invCanvasMetaRowText}>
                  <Text style={styles.invCanvasMetaBold}>Courier: </Text>{invoiceOrder?.courier || 'BlueDart Express'}
                </Text>
                <View style={styles.invCanvasStatusPill}>
                  <Text style={styles.invCanvasStatusPillText}>✓ DELIVERED</Text>
                </View>
              </View>
            </View>

            {/* Line Items Table */}
            <View style={styles.invCanvasTable}>
              <View style={styles.invCanvasTableHeader}>
                <Text style={[styles.invCanvasTableTh, { flex: 2.5 }]}>ITEM DESCRIPTION</Text>
                <Text style={[styles.invCanvasTableTh, { flex: 1, textAlign: 'center' }]}>HSN</Text>
                <Text style={[styles.invCanvasTableTh, { flex: 0.8, textAlign: 'center' }]}>QTY</Text>
                <Text style={[styles.invCanvasTableTh, { flex: 1.5, textAlign: 'right' }]}>AMOUNT</Text>
              </View>

              <View style={styles.invCanvasTableRow}>
                <View style={{ flex: 2.5 }}>
                  <Text style={styles.invCanvasItemTitle}>
                    {(invoiceOrder?.brand || 'Luxury').toUpperCase()} {invoiceOrder?.title || 'Boutique Product'}
                  </Text>
                  <Text style={styles.invCanvasItemVariant}>
                    Variant: {invoiceOrder?.variant || 'Standard Edition'}
                  </Text>
                </View>
                <Text style={[styles.invCanvasTableTd, { flex: 1, textAlign: 'center' }]}>8517.13</Text>
                <Text style={[styles.invCanvasTableTd, { flex: 0.8, textAlign: 'center' }]}>1</Text>
                <Text style={[styles.invCanvasTableTd, { flex: 1.5, textAlign: 'right', fontWeight: '800' }]}>
                  {invoiceOrder?.cashPaid || '₹0.00'}
                </Text>
              </View>
            </View>

            {/* Financial Breakdown & Digital Signature */}
            <View style={styles.invCanvasBottomGrid}>
              <View style={styles.invCanvasSealBox}>
                <View style={styles.invCanvasStampCircle}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth={2.4}>
                    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <Polyline points="9 12 11 14 15 10" />
                  </Svg>
                  <Text style={styles.invCanvasStampText}>DIGITALLY VERIFIED</Text>
                </View>
                <Text style={styles.invCanvasSealNote}>
                  Certified electronic tax document. Cikka Commerce Authorized Signatory.
                </Text>
              </View>

              <View style={styles.invCanvasTotalsBox}>
                <View style={styles.invTotalRow}>
                  <Text style={styles.invTotalLabel}>Subtotal</Text>
                  <Text style={styles.invTotalVal}>{invoiceOrder?.cashPaid || '₹0.00'}</Text>
                </View>
                <View style={styles.invTotalRow}>
                  <Text style={styles.invTotalLabel}>CGST (9%)</Text>
                  <Text style={styles.invTotalVal}>Included</Text>
                </View>
                <View style={styles.invTotalRow}>
                  <Text style={styles.invTotalLabel}>SGST (9%)</Text>
                  <Text style={styles.invTotalVal}>Included</Text>
                </View>
                <View style={styles.invCanvasDividerThin} />
                <View style={styles.invTotalRow}>
                  <Text style={styles.invGrandTotalLabel}>TOTAL PAID</Text>
                  <Text style={styles.invGrandTotalVal}>{invoiceOrder?.cashPaid || '₹0.00'}</Text>
                </View>
              </View>
            </View>

            {/* Footer Note */}
            <View style={styles.invCanvasFooter}>
              <Text style={styles.invCanvasFooterText}>
                Thank you for being a Cikka Member • 100% Authentic Luxury Guarantee • concierge@cikka.club
              </Text>
            </View>
          </ViewShot>
        </View>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── DELIVERY ADDRESSES MODAL DRAWER (Exact match to Reference Screenshot & Profile Menu.html) ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'addresses'}
          onClose={() => setActiveDrawer('none')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.78, 620) }}
        >
          <View style={styles.addressSheetHeader}>
            <Text style={styles.addressSheetTitle}>Saved Delivery Addresses ({savedAddresses.length})</Text>
            <TouchableOpacity
              style={styles.addressCloseBtn}
              activeOpacity={0.75}
              onPress={() => setActiveDrawer('none')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <Text style={styles.addressSheetSub}>
            Manage shipping destinations for your Cikka Mall orders, complimentary gift rewards, and welcome metal cards.
          </Text>

          <ScrollView
            style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.52, 420) }}
            contentContainerStyle={{ paddingBottom: 10 }}
            showsVerticalScrollIndicator={false}
          >
            {savedAddresses.length === 0 ? (
              <View style={styles.emptyAddressBox}>
                <View style={styles.emptyAddressIconCircle}>
                  <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={1.8}>
                    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <Circle cx="12" cy="10" r="3" />
                  </Svg>
                </View>
                <Text style={styles.emptyAddressTitle}>No Saved Delivery Addresses</Text>
                <Text style={styles.emptyAddressSub}>
                  Add your shipping destination for Cikka Mall boutique purchases and welcome metal card courier dispatches.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {savedAddresses.map((a) => (
                  <View
                    key={a.id}
                    style={[
                      styles.exactAddressCard,
                      a.isDefault && styles.exactAddressCardDefault,
                    ]}
                  >
                    {/* Top Row: Badges & Remove Button */}
                    <View style={styles.exactAddressTopRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {/* Tag Badge */}
                        <View style={styles.exactTagPill}>
                          {a.tag === 'HOME' ? (
                            <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                            </Svg>
                          ) : a.tag === 'OFFICE' ? (
                            <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                              <Rect x="4" y="2" width="16" height="20" rx="2" />
                              <Line x1="9" y1="6" x2="9" y2="6" />
                              <Line x1="15" y1="6" x2="15" y2="6" />
                              <Line x1="9" y1="10" x2="9" y2="10" />
                              <Line x1="15" y1="10" x2="15" y2="10" />
                            </Svg>
                          ) : (
                            <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                              <Circle cx="12" cy="10" r="3" />
                            </Svg>
                          )}
                          <Text style={styles.exactTagText}>{a.tag}</Text>
                        </View>

                        {/* Default Badge */}
                        {a.isDefault && (
                          <View style={styles.exactDefaultPill}>
                            <Text style={styles.exactDefaultText}>DEFAULT ADDRESS</Text>
                          </View>
                        )}
                      </View>

                      {/* Actions: Edit & Remove */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <TouchableOpacity
                          style={styles.exactEditPill}
                          activeOpacity={0.7}
                          onPress={() => openEditAddressModal(a)}
                        >
                          <Svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                            <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </Svg>
                          <Text style={styles.exactEditText}>Edit</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.exactRemovePill}
                          activeOpacity={0.7}
                          onPress={() => handleRemoveAddress(a.id)}
                        >
                          <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                            <Polyline points="3 6 5 6 21 6" />
                            <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </Svg>
                          <Text style={styles.exactRemoveText}>Remove</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Name & Phone */}
                    <Text style={styles.exactAddressName}>
                      {a.name} <Text style={styles.exactAddressPhone}>({a.phone})</Text>
                    </Text>

                    {/* Address Line 1 (Flat & Street) */}
                    <Text style={styles.exactAddressLine}>
                      {a.flatNo}{a.street ? `, ${a.street}` : ''}
                    </Text>

                    {/* Address Line 2 (City, State & Monospace Pincode) */}
                    <Text style={styles.exactAddressCity}>
                      {a.city}, {a.state} – <Text style={styles.exactAddressPincode}>{a.pincode}</Text>
                    </Text>

                    {/* Set as Default Address Button */}
                    {!a.isDefault && (
                      <View style={styles.exactSetDefaultWrap}>
                        <TouchableOpacity
                          style={styles.exactSetDefaultBtn}
                          activeOpacity={0.7}
                          onPress={() => handleSetDefaultAddress(a.id)}
                        >
                          <Text style={styles.exactSetDefaultText}>Set as Default Address</Text>
                          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                            <Polyline points="9 18 15 12 9 6" />
                          </Svg>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            style={[styles.primaryCtaBtn, { marginTop: 14 }]}
            activeOpacity={0.88}
            onPress={openAddAddressModal}
          >
            <Text style={styles.primaryCtaBtnText}>+ Add Address</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── ADD NEW / EDIT DELIVERY ADDRESS FORM MODAL ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'addAddress'}
          onClose={() => setActiveDrawer('addresses')}
          containerStyle={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.78, 620) }}
        >
          <View style={styles.addAddressHeader}>
            <Text style={styles.addAddressTitle}>
              {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
            </Text>
            <TouchableOpacity
              style={styles.addressCloseBtn}
              activeOpacity={0.75}
              onPress={() => setActiveDrawer('addresses')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: Math.min(SCREEN_HEIGHT * 0.52, 430) }}
            contentContainerStyle={{ paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View style={{ gap: 14, paddingTop: 4 }}>
              {/* Save Address As */}
              <View style={styles.addAddressTagRow}>
                <Text style={styles.addInputLabel}>SAVE ADDRESS AS</Text>
                <View style={styles.addAddressTagPills}>
                  {(['HOME', 'OFFICE', 'OTHER'] as const).map((tag) => (
                    <TouchableOpacity
                      key={tag}
                      style={[
                        styles.addTagPill,
                        newAddrTag === tag && styles.addTagPillActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setNewAddrTag(tag)}
                    >
                      <Text
                        style={[
                          styles.addTagPillText,
                          newAddrTag === tag && styles.addTagPillTextActive,
                        ]}
                      >
                        {tag === 'HOME' ? 'Home' : tag === 'OFFICE' ? 'Office' : 'Other'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Full Name */}
              <View>
                <Text style={styles.addInputLabel}>FULL NAME</Text>
                <TextInput
                  style={styles.addTextInput}
                  value={newAddrName}
                  onChangeText={setNewAddrName}
                  placeholder="Receiver Name"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Mobile Number */}
              <View>
                <Text style={styles.addInputLabel}>MOBILE NUMBER</Text>
                <TextInput
                  style={styles.addTextInput}
                  value={newAddrPhone}
                  onChangeText={setNewAddrPhone}
                  placeholder="+91 98765 43210"
                  placeholderTextColor="#94a3b8"
                  keyboardType="phone-pad"
                />
              </View>

              {/* Flat / House / Building */}
              <View>
                <Text style={styles.addInputLabel}>FLAT / HOUSE / BUILDING NO.</Text>
                <TextInput
                  style={styles.addTextInput}
                  value={newAddrFlat}
                  onChangeText={setNewAddrFlat}
                  placeholder="e.g. Flat 402, B Wing, Sky Tower"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Street / Area / Locality */}
              <View>
                <Text style={styles.addInputLabel}>STREET / AREA / LOCALITY</Text>
                <TextInput
                  style={styles.addTextInput}
                  value={newAddrStreet}
                  onChangeText={setNewAddrStreet}
                  placeholder="e.g. Bandra West, Near St. Andrews"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* City & State (2 columns) */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addInputLabel}>CITY</Text>
                  <TextInput
                    style={styles.addTextInput}
                    value={newAddrCity}
                    onChangeText={setNewAddrCity}
                    placeholder="Mumbai"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addInputLabel}>STATE</Text>
                  <TextInput
                    style={styles.addTextInput}
                    value={newAddrState}
                    onChangeText={setNewAddrState}
                    placeholder="Maharashtra"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>

              {/* Pincode */}
              <View>
                <Text style={styles.addInputLabel}>PINCODE</Text>
                <TextInput
                  style={styles.addTextInput}
                  value={newAddrPincode}
                  onChangeText={setNewAddrPincode}
                  placeholder="400050"
                  placeholderTextColor="#94a3b8"
                  keyboardType="numeric"
                  maxLength={6}
                />
              </View>

              {/* Default Address Checkbox */}
              <TouchableOpacity
                style={styles.defaultCheckboxRow}
                activeOpacity={0.8}
                onPress={() => setNewAddrDefault(!newAddrDefault)}
              >
                <View style={[styles.defaultCheckbox, newAddrDefault && styles.defaultCheckboxChecked]}>
                  {newAddrDefault && (
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="20 6 9 17 4 12" />
                    </Svg>
                  )}
                </View>
                <Text style={styles.defaultCheckboxText}>Set as Default Delivery Address</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.primaryCtaBtn, { marginTop: 14 }]}
            activeOpacity={0.88}
            onPress={handleSaveNewAddress}
          >
            <Text style={styles.primaryCtaBtnText}>
              {editingAddressId ? 'Update Delivery Address' : 'Save Delivery Address'}
            </Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── 24/7 SUPPORT & CONCIERGE SUBPAGE MODAL ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'support'}
          onClose={() => setActiveDrawer('none')}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.sheetTitle}>24/7 Support &amp; Concierge</Text>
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

          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 10, paddingVertical: 8 }}>
              <Text style={styles.sectionHeaderLabel}>POPULAR QUESTIONS</Text>

              {/* 12 FAQ Accordions */}
              {FAQS_DATA.map((faq) => {
                const isExpanded = expandedFaqId === faq.id;
                return (
                  <View key={faq.id} style={styles.faqCard}>
                    <TouchableOpacity
                      style={styles.faqHeaderRow}
                      onPress={() => setExpandedFaqId(isExpanded ? null : faq.id)}
                    >
                      <View style={styles.faqNumBadge}><Text style={styles.faqNumText}>{faq.id}</Text></View>
                      <Text style={styles.faqQuestionText}>{faq.q}</Text>
                      <Text style={styles.faqExpandIcon}>{isExpanded ? '−' : '+'}</Text>
                    </TouchableOpacity>
                    {isExpanded && <Text style={styles.faqAnswerText}>{faq.a}</Text>}
                  </View>
                );
              })}

              {/* Closed conversations row */}
              <TouchableOpacity
                style={styles.closedConversationsRow}
                activeOpacity={0.8}
                onPress={() => setActiveDrawer('closedConversations')}
              >
                <Text style={styles.closedConvText}>Closed conversations ({CLOSED_TICKETS_DATA.length})</Text>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2}>
                  <Polyline points="9 18 15 12 9 6" />
                </Svg>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={styles.primaryCtaBtn}
            activeOpacity={0.88}
            onPress={() => {
              showToast('✓ Support ticket created (Ref: CIK-SUP-79485)');
              setActiveDrawer('none');
            }}
          >
            <Text style={styles.primaryCtaBtnText}>Contact Support</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── CLOSED CONVERSATIONS LIST MODAL ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'closedConversations'}
          onClose={() => setActiveDrawer('support')}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.sheetTitle}>Closed Conversations</Text>
            <TouchableOpacity
              onPress={() => setActiveDrawer('support')}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 8, paddingVertical: 6 }}>
              {CLOSED_TICKETS_DATA.map((t) => (
                <TouchableOpacity
                  key={t.id}
                  style={styles.ticketRow}
                  activeOpacity={0.75}
                  onPress={() => {
                    setSelectedTicket(t);
                    setActiveDrawer('ticketDetail');
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ticketTitle}>{t.title}</Text>
                    <Text style={styles.ticketSub}>{t.sub}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={styles.ticketDate}>{t.date}</Text>
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2}>
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <TouchableOpacity
            style={styles.primaryCtaBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('support')}
          >
            <Text style={styles.primaryCtaBtnText}>Back</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* ── TICKET DETAIL MODAL ── */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <SmoothDrawerModal
          visible={activeDrawer === 'ticketDetail'}
          onClose={() => setActiveDrawer('closedConversations')}
        >
          <View style={styles.drawerHeader}>
            <Text style={styles.sheetTitle}>Ticket #{selectedTicket.id}</Text>
            <TouchableOpacity
              onPress={() => setActiveDrawer('closedConversations')}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4}>
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 12, paddingVertical: 6 }}>
              <View style={styles.ticketStatusBox}>
                <Text style={styles.ticketStatusTitle}>Submitted • {selectedTicket.date}</Text>
                <Text style={styles.ticketStatusSub}>We'll pick this up soon</Text>
              </View>

              <View style={styles.detailDataRow}>
                <Text style={styles.detailDataLabel}>Title</Text>
                <Text style={styles.detailDataVal}>{selectedTicket.title}</Text>
              </View>
              <View style={styles.detailDataRow}>
                <Text style={styles.detailDataLabel}>Transaction ID</Text>
                <Text style={styles.detailDataVal}>{selectedTicket.txId}</Text>
              </View>
              <View style={styles.detailDataRow}>
                <Text style={styles.detailDataLabel}>Brand &amp; Amount</Text>
                <Text style={styles.detailDataVal}>{selectedTicket.brand} • ₹{selectedTicket.amount.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={styles.primaryCtaBtn}
            activeOpacity={0.88}
            onPress={() => setActiveDrawer('closedConversations')}
          >
            <Text style={styles.primaryCtaBtnText}>Back</Text>
          </TouchableOpacity>
        </SmoothDrawerModal>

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
                onPress={() => closeStatementsPage()}
                activeOpacity={0.7}
                accessibilityLabel="Back to Profile"
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="15 18 9 12 15 6" />
                </Svg>
              </TouchableOpacity>

              <Text style={styles.statementsPageTitle}>Statements &amp; Payment Receipts</Text>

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

            {/* Scrollable Receipt Cards */}
            <ScrollView contentContainerStyle={styles.statementsScrollContent} showsVerticalScrollIndicator={false}>
              {/* Card 1: September 2026 */}
              <View style={styles.receiptCard}>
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
                      <Text style={styles.receiptCardTitle}>September 2026 Payment Receipt</Text>
                      <Text style={styles.receiptPaidTag}>● PAID</Text>
                    </View>
                    <Text style={styles.receiptCardSub}>
                      HDFC Regalia • Bill Paid: ₹1,42,850.00 • Charges: ₹0
                    </Text>
                  </View>
                </View>
                <View style={styles.receiptBtnRow}>
                  <TouchableOpacity
                    style={styles.receiptEmailBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setCurrentStmtDocTitle('September 2026 Payment Receipt');
                      setActiveDrawer('emailStatement');
                    }}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <Polyline points="22,6 12,13 2,6" />
                    </Svg>
                    <Text style={styles.receiptEmailBtnText}>Email PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.receiptDownloadBtn}
                    activeOpacity={0.8}
                    onPress={() => showToast('📥 Downloading September 2026 Receipt...')}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <Polyline points="7 10 12 15 17 10" />
                      <Line x1="12" y1="15" x2="12" y2="3" />
                    </Svg>
                    <Text style={styles.receiptDownloadBtnText}>Download PDF</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Card 2: August 2026 */}
              <View style={styles.receiptCard}>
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
                      <Text style={styles.receiptCardTitle}>August 2026 Payment Receipt</Text>
                      <Text style={styles.receiptPaidTag}>● PAID</Text>
                    </View>
                    <Text style={styles.receiptCardSub}>
                      ICICI Sapphiro • Bill Paid: ₹1,88,400.00 • Charges: ₹0
                    </Text>
                  </View>
                </View>
                <View style={styles.receiptBtnRow}>
                  <TouchableOpacity
                    style={styles.receiptEmailBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setCurrentStmtDocTitle('August 2026 Payment Receipt');
                      setActiveDrawer('emailStatement');
                    }}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <Polyline points="22,6 12,13 2,6" />
                    </Svg>
                    <Text style={styles.receiptEmailBtnText}>Email PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.receiptDownloadBtn}
                    activeOpacity={0.8}
                    onPress={() => showToast('📥 Downloading August 2026 Receipt...')}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <Polyline points="7 10 12 15 17 10" />
                      <Line x1="12" y1="15" x2="12" y2="3" />
                    </Svg>
                    <Text style={styles.receiptDownloadBtnText}>Download PDF</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Card 3: Q2 FY26 Summary */}
              <View style={styles.receiptCard}>
                <View style={styles.receiptTopRow}>
                  <View style={styles.receiptIconCol}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </Svg>
                  </View>
                  <View style={{ flex: 1, paddingRight: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={styles.receiptCardTitle}>Q2 FY26 Credit Card Payment Summary</Text>
                      <Text style={styles.receiptVerifiedTag}>● VERIFIED</Text>
                    </View>
                    <Text style={styles.receiptCardSub}>
                      Consolidated Bill Clearances • Total Paid: ₹3,31,250.00
                    </Text>
                  </View>
                </View>
                <View style={styles.receiptBtnRow}>
                  <TouchableOpacity
                    style={styles.receiptEmailBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setCurrentStmtDocTitle('Q2 FY26 Payment Summary');
                      setActiveDrawer('emailStatement');
                    }}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <Polyline points="22,6 12,13 2,6" />
                    </Svg>
                    <Text style={styles.receiptEmailBtnText}>Email PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.receiptDownloadBtn}
                    activeOpacity={0.8}
                    onPress={() => showToast('📥 Downloading Q2 FY26 Summary...')}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <Polyline points="7 10 12 15 17 10" />
                      <Line x1="12" y1="15" x2="12" y2="3" />
                    </Svg>
                    <Text style={styles.receiptDownloadBtnText}>Download PDF</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Card 4: Annual Report */}
              <View style={styles.receiptCard}>
                <View style={styles.receiptTopRow}>
                  <View style={styles.receiptIconCol}>
                    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="3" y="4" width="18" height="18" rx="2" />
                      <Line x1="16" y1="2" x2="16" y2="6" />
                      <Line x1="8" y1="2" x2="8" y2="6" />
                      <Line x1="3" y1="10" x2="21" y2="10" />
                    </Svg>
                  </View>
                  <View style={{ flex: 1, paddingRight: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={styles.receiptCardTitle}>FY 2025-26 Annual Card Payment Report</Text>
                      <Text style={styles.receiptAnnualTag}>● ANNUAL</Text>
                    </View>
                    <Text style={styles.receiptCardSub}>
                      Full Year Credit Card Bill Clearances • Total: ₹8,45,200.00
                    </Text>
                  </View>
                </View>
                <View style={styles.receiptBtnRow}>
                  <TouchableOpacity
                    style={styles.receiptEmailBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      setCurrentStmtDocTitle('FY 2025-26 Annual Card Report');
                      setActiveDrawer('emailStatement');
                    }}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <Polyline points="22,6 12,13 2,6" />
                    </Svg>
                    <Text style={styles.receiptEmailBtnText}>Email PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.receiptDownloadBtn}
                    activeOpacity={0.8}
                    onPress={() => showToast('📥 Downloading Annual FY26 Report...')}
                  >
                    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <Polyline points="7 10 12 15 17 10" />
                      <Line x1="12" y1="15" x2="12" y2="3" />
                    </Svg>
                    <Text style={styles.receiptDownloadBtnText}>Download PDF</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Card 5: Auto-Email Toggle */}
              <View style={styles.receiptToggleCard}>
                <View style={{ flex: 1, paddingRight: 16 }}>
                  <Text style={styles.receiptToggleTitle}>Auto-Email Payment Receipts</Text>
                  <Text style={styles.receiptToggleSub}>
                    Automatically dispatch PDF payment receipts to your registered email after every bill clearance.
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.receiptToggleSwitch, autoEmailStmt && styles.receiptToggleSwitchOn]}
                  activeOpacity={0.85}
                  onPress={() => {
                    setAutoEmailStmt(!autoEmailStmt);
                    showToast(autoEmailStmt ? 'Auto-Email Disabled' : 'Auto-Email Enabled');
                  }}
                >
                  <View style={[styles.receiptToggleThumb, autoEmailStmt && styles.receiptToggleThumbOn]} />
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Animated.View>
        )}

        {/* ── CI REWARDS LEDGER FULL-SCREEN PAGE ── */}
        {isCiLedgerPageOpen && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#ffffff',
                zIndex: 70,
                transform: [{ translateX: ciLedgerSlideAnim }],
              },
            ]}
          >
            <CiRewardsLedgerScreen
              onBack={closeCiLedgerPage}
              onNavigate={(screen, data) => {
                closeCiLedgerPage();
                onNavigate?.(screen, data);
              }}
            />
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
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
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
  rewardCoinsText: {
    fontSize: 12,
    color: '#d97706',
    fontWeight: '700',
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
  },
  bottomSheetContainer: {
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
  cardsDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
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
    marginTop: 16,
    marginBottom: Platform.OS === 'android' ? 36 : 16,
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
    paddingBottom: 28,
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
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },

  /* ── Metal Cards Carousel (Exact match to Reference Screenshot & Profile Menu.html) ── */
  cardsScrollView: {
    marginHorizontal: -20,
    overflow: 'visible',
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
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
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
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
    flex: 1,
    paddingRight: 6,
  },
  receiptCardSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 17,
  },
  receiptPaidTag: {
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

  /* ── Add New Address Form ── */
  addAddressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
  },
  addAddressBackBtn: {
    paddingVertical: 6.5,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressBackText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  addAddressTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  addAddressTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  addAddressTagPills: {
    flexDirection: 'row',
    gap: 6,
  },
  addTagPill: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  addTagPillActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  addTagPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1e293b',
  },
  addTagPillTextActive: {
    color: '#ffffff',
  },
  addInputLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 7,
  },
  addTextInput: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.8,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    paddingHorizontal: 15,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  defaultCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 6,
    paddingBottom: 4,
  },
  defaultCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultCheckboxChecked: {
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
  },
  defaultCheckboxText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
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

  /* ── Return Warning Notice Box ── */
  returnWarningCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#fff1f2',
    borderWidth: 1.5,
    borderColor: '#fecdd3',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  returnWarningIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#ffe4e6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  returnWarningTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#e11d48',
    marginBottom: 3,
  },
  returnWarningDesc: {
    fontSize: 11.5,
    color: '#9f1239',
    lineHeight: 16.5,
    fontWeight: '500',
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
});

export default React.memo(ProfileScreen);
