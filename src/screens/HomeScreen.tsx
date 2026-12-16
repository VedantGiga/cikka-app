import { createBillpaySession } from '@/api/billpay';
import { attachKycNameFromCard } from '@/api/kyc';
import { CardNetworkMark } from '@/components/card/CardNumberField';
import { BANK_IMAGE_MAP, BankItem, BankPickerModal } from '@/components/home/BankPickerModal';
import { savePresetArt, presetArtKey } from '@/components/card/LifestyleCardArt';
import { NEUTRAL_CARD_GRADIENT } from '@/utils/cardBin';
import { FloatingBottomNav, getFloatingNavMetrics } from '@/components/home/FloatingBottomNav';
import { CardDuplicateModal } from '@/components/pay/CardDuplicateModal';
import { WalletCardRevealModal } from '@/components/pay/WalletCardRevealModal';
import { testCardForBankLast4 } from '@/utils/cardBin';
import { HeadlessSetuBillFetcher, type FetchedBillData } from '@/components/pay/HeadlessSetuBillFetcher';
import { getBillerForBank } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { isDuplicateCard, useCards, type AppCardItem } from '@/context/CardContext';
import { useNavScrollHandlers } from '@/context/NavVisibilityContext';
import { useNotifications } from '@/context/NotificationContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import '@/utils/applyGlobalFont';
import { parseIndianBankDate } from '@/utils/dateParser';
import { AUTH_STORAGE_KEYS, getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, Path, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';

const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface HomeScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  showBottomNav?: boolean;
  isActive?: boolean;
  isAddCardOpen?: boolean;
  onToggleAddCard?: (isOpen: boolean) => void;
  fromWelcome?: boolean;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h >= 4 && h < 12) return 'Good Morning,';
  if (h >= 12 && h < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface CardDueResolution {
  target: Date;
  remainingDays: number;
  dayNum: number;
  monthShort: string;
  formattedCountdown: string;
}

const resolveCardDue = (card: AppCardItem, now: Date, today: Date): CardDueResolution => {
  // 1. Prefer explicit dueYear/dueMonthIdx/dueDay stored from Setu bill fetch
  let explicitDate: Date | null = null;
  if (
    typeof card.dueYear === 'number' &&
    typeof card.dueMonthIdx === 'number' &&
    typeof card.dueDay === 'number' &&
    card.dueYear > 2000
  ) {
    const d = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
    if (!Number.isNaN(d.getTime())) explicitDate = d;
  }

  // 2. Parse card.dueDate string using shared Indian bank / Setu parser
  const dateFromDueDate = card.dueDate ? parseIndianBankDate(card.dueDate) : null;

  // 3. Fallback: parse days from card.dueText (e.g. "in 7 days", "Due tomorrow")
  let daysFromDueText: number | null = null;
  if (card.dueText) {
    const dtLower = card.dueText.toLowerCase().trim();
    if (dtLower.includes('today')) {
      daysFromDueText = 0;
    } else if (dtLower.includes('tomorrow')) {
      daysFromDueText = 1;
    } else {
      const match = dtLower.match(/(\d+)/);
      if (match) {
        daysFromDueText = parseInt(match[1], 10);
      }
    }
  }

  let target: Date;
  let remainingDays: number;

  if (dateFromDueDate) {
    target = new Date(dateFromDueDate.getFullYear(), dateFromDueDate.getMonth(), dateFromDueDate.getDate());
    remainingDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  } else if (explicitDate) {
    target = new Date(explicitDate.getFullYear(), explicitDate.getMonth(), explicitDate.getDate());
    remainingDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  } else if (daysFromDueText !== null && daysFromDueText >= 0) {
    remainingDays = daysFromDueText;
    target = new Date(today.getTime() + daysFromDueText * 24 * 60 * 60 * 1000);
  } else if (card.dueDay && Number.isFinite(card.dueDay)) {
    let d = new Date(now.getFullYear(), now.getMonth(), card.dueDay);
    if (d.getTime() < today.getTime()) {
      d = new Date(now.getFullYear(), now.getMonth() + 1, card.dueDay);
    }
    target = d;
    remainingDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  } else {
    remainingDays = 25;
    target = new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000);
  }

  const dayNum = target.getDate();
  const monthShort = SHORT_MONTHS[target.getMonth()];

  let formattedCountdown = '';
  if (remainingDays === 0) {
    formattedCountdown = `Due today · ${dayNum} ${monthShort}`;
  } else if (remainingDays === 1) {
    formattedCountdown = `Due tomorrow · ${dayNum} ${monthShort}`;
  } else if (remainingDays > 1) {
    formattedCountdown = `Due in ${remainingDays} days · ${dayNum} ${monthShort}`;
  } else {
    formattedCountdown = `Overdue by ${Math.abs(remainingDays)}d · ${dayNum} ${monthShort}`;
  }

  return {
    target,
    remainingDays,
    dayNum,
    monthShort,
    formattedCountdown,
  };
};

const parseDueAmount = (val?: string | number): number => {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
};

function getInitials(name?: string) {
  if (!name) return 'CK';
  const clean = name.trim().replace(/[^a-zA-Z\s]/g, '');
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0][0].toUpperCase();
  }
  return 'CK';
}

/* ── Notification Dot (Clean purple dot with dark ring, without expanding shadow animation) ── */
const NotificationDot: React.FC<{ hasUnread: boolean; scale?: number }> = ({ hasUnread, scale = 1 }) => {
  if (!hasUnread) return null;

  return (
    <View
      style={[
        styles.notifDotWrap,
        scale > 1 && {
          top: Math.round(3 * scale),
          right: Math.round(3 * scale),
          width: Math.round(9 * scale),
          height: Math.round(9 * scale),
        },
      ]}
      pointerEvents="none"
    >
      <View
        style={[
          styles.purpleNotifDot,
          scale > 1 && {
            width: Math.round(9 * scale),
            height: Math.round(9 * scale),
            borderRadius: Math.round(4.5 * scale),
          },
        ]}
      />
    </View>
  );
};

export default function HomeScreen({
  onNavigate,
  showBottomNav = false,
  isActive = true,
  isAddCardOpen = false,
  onToggleAddCard,
  fromWelcome = false,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { appWidth, appHeight } = useResponsiveLayout();
  const { onScrollHandler, onScrollEndHandler } = useNavScrollHandlers();
  const isTablet = Math.min(appWidth, appHeight) >= 560;
  const isWideContainer = appWidth >= 600;
  const isCompactPhoneHeight = !isTablet && appHeight < 780;
  const isCompactTabletHeight = isTablet && appHeight < 860;
  const tScale = isTablet
    ? (isCompactTabletHeight
      ? Math.min(1.22, Math.max(1.05, Math.min(appWidth, appHeight) / 620))
      : Math.min(1.55, Math.max(1.3, Math.min(appWidth, appHeight) / 520)))
    : 1;
  const cardWidth = isTablet
    ? (isCompactTabletHeight
      ? Math.min(380, Math.round(appWidth * 0.50))
      : Math.min(440, Math.round(appWidth * 0.60)))
    : Math.min(296, appWidth - 44);
  const cardHeight = Math.round(cardWidth / 1.586);
  const blackSectionHeight = isTablet
    ? (isCompactTabletHeight
      ? Math.min(Math.max(Math.round(appHeight * 0.36), 275), 335)
      : Math.min(Math.max(Math.round(appHeight * 0.39), 380), 460))
    : isCompactPhoneHeight
      ? Math.min(Math.max(Math.round(appHeight * 0.355), 236), 274)
      : Math.min(Math.max(Math.round(appHeight * 0.386), 316), 342);
  const navMetrics = getFloatingNavMetrics(appWidth, appHeight, insets.bottom);
  const availableSheetHeight = Math.max(240, appHeight - blackSectionHeight - navMetrics.reservedBottomSpace);
  const sheetVerticalScale = isTablet
    ? Math.min(tScale, Math.max(0.82, (availableSheetHeight - 24) / 400))
    : isCompactPhoneHeight
      ? Math.min(1, Math.max(0.7, (availableSheetHeight - 28) / 390))
      : 1;
  const sheetResponsivePadTop = Math.round(18 * sheetVerticalScale);
  const sheetHeadingMarginBottom = Math.round(10 * sheetVerticalScale);
  const serviceStackGap = Math.max(7, Math.round(12 * sheetVerticalScale));
  const serviceCardMinH = Math.max(58, Math.round(84 * sheetVerticalScale));
  const serviceCardPadV = Math.max(10, Math.round(18 * sheetVerticalScale));
  const addCardBtnH = Math.max(44, Math.round(56 * sheetVerticalScale));
  const addCardMarginTop = Math.max(8, Math.round(12 * sheetVerticalScale));
  const sheetCardResponsiveStyle =
    isTablet || isCompactPhoneHeight
      ? {
        minHeight: serviceCardMinH,
        paddingVertical: serviceCardPadV,
        paddingHorizontal: Math.round(16 * (isTablet ? tScale : 1)),
        borderRadius: Math.round(22 * Math.min(1.25, sheetVerticalScale)),
      }
      : undefined;
  const { user } = useAuth();
  const formatFirstName = (fullName?: string) => {
    if (!fullName) return 'Member';
    const first = fullName.trim().split(/\s+/)[0];
    if (!first || first.toUpperCase() === 'DEV') {
      return 'Member';
    }
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  };
  const userName = formatFirstName(user?.name);

  // User-scoped storage key ensuring the active user's profile photo is loaded
  const userStorageKey = user?.id
    ? getUserScopedKey(STORAGE_BASE_KEYS.PROFILE_PIC, user.id)
    : user?.phone
      ? getUserScopedKey(STORAGE_BASE_KEYS.PROFILE_PIC, user.phone.replace(/\D/g, ''))
      : null;

  const notifsViewedKey = user?.id
    ? getUserScopedKey(STORAGE_BASE_KEYS.NOTIFS_VIEWED, user.id)
    : null;
  const walletViewedKey = user?.id
    ? getUserScopedKey(STORAGE_BASE_KEYS.WALLET_VIEWED, user.id)
    : null;

  const [profilePic, setProfilePic] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setProfilePic(null);
    (async () => {
      // 1. If user object in AuthContext already has profilePic, use it directly
      if (user?.profilePic) {
        if (isMounted) setProfilePic(user.profilePic);
        return;
      }
      // 2. Otherwise load from user's scoped storage key
      if (userStorageKey) {
        try {
          const saved = await AsyncStorage.getItem(userStorageKey);
          if (isMounted && saved) {
            setProfilePic(saved);
            return;
          }
        } catch (e) { }
      }
      if (isMounted && !user?.profilePic) {
        setProfilePic(null);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [isActive, user?.profilePic, userStorageKey]);

  const activeProfilePic = user?.profilePic || profilePic;

  const { cards, addCard } = useCards();
  const { hasUnread, notifications, markAllRead, markAsRead } = useNotifications();
  const [hasUnreadNotifs, setHasUnreadNotifs] = useState(false);
  const [hasWalletUpdate, setHasWalletUpdate] = useState(false);

  // Sync notification dot with active unread status (stays until all notifications are marked read)
  useEffect(() => {
    setHasUnreadNotifs(Boolean(hasUnread));
  }, [hasUnread]);

  // Check if wallet updates have been viewed or if there are unread rewards/wallet notifs
  useEffect(() => {
    if (!isActive || !walletViewedKey) {
      setHasWalletUpdate(false);
      return;
    }
    let isMounted = true;
    const checkWalletStatus = async () => {
      try {
        const viewed = await AsyncStorage.getItem(walletViewedKey);
        const hasUnreadRewards = notifications?.some((n) => !n.read && n.category === 'rewards');
        if (isMounted) {
          if (viewed === 'true' && !hasUnreadRewards) {
            setHasWalletUpdate(false);
          } else if (hasUnreadRewards || viewed !== 'true') {
            setHasWalletUpdate(true);
          }
        }
      } catch (_) { }
    };
    checkWalletStatus();
    const interval = setInterval(checkWalletStatus, 2000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isActive, notifications, walletViewedKey]);

  // Real-time clock tick so due countdowns refresh immediately on app resume or midnight rollover
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    // Tick only while Home is visible: a hidden Home re-rendering its whole tree every
    // minute competes with navigation on the other tabs. On return, refresh only if the
    // minute actually rolled over (returning the same value lets React skip the render).
    if (!isActive) return;
    const refresh = () =>
      setNowTick((prev) => (Date.now() - prev >= 60_000 ? Date.now() : prev));
    refresh();
    const interval = setInterval(refresh, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [isActive]);

  // Authoritative Dues Calculation across all linked cards (total sum & nearest due date)
  const duesInfo = useMemo(() => {
    if (!cards || cards.length === 0) {
      return {
        totalAmount: 0,
        amountFormatted: '0',
        decimal: '.00',
        dueText: 'No dues pending',
        earliestCard: null,
        hasDues: false,
      };
    }

    const total = cards.reduce((sum, c) => sum + parseDueAmount(c.dueAmount || c.balance || 0), 0);
    const now = new Date(nowTick);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const cardsWithDues = cards.filter((c) => parseDueAmount(c.dueAmount || c.balance || 0) > 0);
    const candidateCards = cardsWithDues.length > 0 ? cardsWithDues : cards;
    const mapped = candidateCards.map((card) => {
      const res = resolveCardDue(card, now, today);
      return {
        card,
        ...res,
      };
    });

    // Pick the card with the nearest due date (earliest target timestamp across all linked cards)
    mapped.sort((a, b) => a.target.getTime() - b.target.getTime());
    const earliest = mapped[0];

    return {
      totalAmount: total,
      amountFormatted: Math.floor(total).toLocaleString('en-IN'),
      decimal: (total % 1).toFixed(2).slice(1),
      dueText: earliest.formattedCountdown,
      earliestCard: earliest.card,
      hasDues: true,
    };
  }, [cards, nowTick]);

  // Saved Cards Modal State (removed — Cards button navigates to SavedCardsScreen)

  // Add Card In-Place Mode State & Form Fields
  const [isAddCardMode, setIsAddCardMode] = useState(false);
  const [isAddCardMounted, setIsAddCardMounted] = useState(false);
  // Zero PCI-DSS scope: bank + last 4 digits only. The full card number is never collected.
  const [pickedBank, setPickedBank] = useState<BankItem | null>(null);
  const [last4, setLast4] = useState('');
  const [bankPickerVisible, setBankPickerVisible] = useState(false);
  const last4Ref = useRef<TextInput>(null);
  const formComplete = Boolean(pickedBank) && /^\d{4}$/.test(last4);
  const selectedBank: BankItem = pickedBank || { id: 'other', name: '', network: 'VISA', bgGradient: NEUTRAL_CARD_GRADIENT, logoComponent: null };
  const expiry = '';
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
  const [cardModalType, setCardModalType] = useState<'duplicate' | 'not_found'>('duplicate');
  const [walletRevealVisible, setWalletRevealVisible] = useState(false);
  const walletGotItRef = useRef(false);
  const pendingWalletExitRef = useRef<null | (() => void)>(null);
  // Popup: wallet animation while the card is fetched + saved, then (same popup) the onboarding
  // "Card linked and added" animation once both are done; its "Got it" leaves immediately.
  const [homeCardSaved, setHomeCardSaved] = useState(false);
  // TEMPORARY test cards: no Setu bill fetch; the card is added once the wallet animation finishes.
  const testCardPendingRef = useRef(false);
  const handleWalletAnimationDone = () => {
    if (testCardPendingRef.current) {
      testCardPendingRef.current = false;
      finishCardAddition({ billAmount: '0.00', minDue: '0.00', dueDate: '' });
    }
  };
  // Reset the add-card form when it closes.
  useEffect(() => {
    if (!isAddCardMode) {
      setPickedBank(null);
      setLast4('');
    }
  }, [isAddCardMode]);
  const [cardholder, setCardholder] = useState(() => {
    if (user?.name && !user.name.includes('DEV BYPASS')) {
      return user.name.toUpperCase();
    }
    return 'CIKKA MEMBER';
  });

  useEffect(() => {
    if (user?.name && !user.name.includes('DEV BYPASS')) {
      setCardholder(user.name.toUpperCase());
    }
  }, [user?.name]);

  // Headless Setu BBPS Proxy State
  const [isFetchingBill, setIsFetchingBill] = useState(false);
  const [proxySessionUrl, setProxySessionUrl] = useState<string | null>(null);
  const [resolvedPhone, setResolvedPhone] = useState<string>(() => {
    return (user?.phone || '').replace(/\D/g, '').slice(-10);
  });
  const hasCompletedLinkingRef = useRef(false);
  const safetyTimerRef = useRef<any>(null);

  useEffect(() => {
    let p = (user?.phone || '').replace(/\D/g, '').slice(-10);
    if (p) {
      setResolvedPhone(p);
    } else {
      AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE)
        .then((raw) => {
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.phone) {
              setResolvedPhone(String(parsed.phone).replace(/\D/g, '').slice(-10));
            }
          }
        })
        .catch(() => { });
    }
  }, [user?.phone]);

  // Animation drivers for In-Place Add Card Mode
  const addCardTransitionAnim = useState(() => new Animated.Value(0))[0];
  const cardFloatAnim = useState(() => new Animated.Value(0))[0];
  const cardSheenAnim = useState(() => new Animated.Value(0))[0];

  // Sheet Expansion Animation matching Screens.html (0 = 65% height, 1 = 80% height)
  const [isSheetExpanded, setIsSheetExpanded] = useState(false);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetExpandAnim = useState(() => new Animated.Value(0))[0];
  const isSheetExpandedRef = useRef(false);
  const panStartAnimVal = useRef(0);
  const dragDistance = Math.round(appHeight * 0.15); // ~120px travel distance between 65% and 80% sheet

  const animateSheetExpansion = (expanded: boolean) => {
    isSheetExpandedRef.current = expanded;
    setIsSheetExpanded(expanded);
    Animated.spring(sheetExpandAnim, {
      toValue: expanded ? 1 : 0,
      damping: 24,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  };

  // PanResponder to allow buttery smooth dragging of white sheet up to 80% or down to 65%
  const dragPanResponder = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dy) > 2,
    onMoveShouldSetPanResponderCapture: (_, gestureState) => Math.abs(gestureState.dy) > 2,
    onPanResponderTerminationRequest: () => false, // PREVENTS SCROLLVIEW FROM PREEMPTING GESTURE!
    onPanResponderGrant: () => {
      setIsDraggingSheet(true);
      sheetExpandAnim.stopAnimation((val) => {
        panStartAnimVal.current = val;
      });
    },
    onPanResponderMove: (_, gestureState) => {
      // Dragging up (negative dy) increases progress towards 80% (progress = 1)
      // Dragging down (positive dy) decreases progress towards 65% (progress = 0)
      const deltaProgress = -gestureState.dy / dragDistance;
      const nextVal = Math.min(1, Math.max(0, panStartAnimVal.current + deltaProgress));
      sheetExpandAnim.setValue(nextVal);
    },
    onPanResponderRelease: (_, gestureState) => {
      setIsDraggingSheet(false);
      if (gestureState.dy < -15 || gestureState.vy < -0.3) {
        animateSheetExpansion(true);
      } else if (gestureState.dy > 15 || gestureState.vy > 0.3) {
        animateSheetExpansion(false);
      } else if (Math.abs(gestureState.dy) <= 6) {
        // Tap toggle
        animateSheetExpansion(!isSheetExpandedRef.current);
      } else {
        // Snap to closest boundary
        sheetExpandAnim.stopAnimation((currentVal) => {
          animateSheetExpansion(currentVal >= 0.5);
        });
      }
    },
    onPanResponderTerminate: () => {
      setIsDraggingSheet(false);
      sheetExpandAnim.stopAnimation((currentVal) => {
        animateSheetExpansion(currentVal >= 0.5);
      });
    },
  }))[0];

  // Staged HTML-matching Entrance & Exit Animations
  // blackStage0 entrance: delay 0.04s, 0.48s cubic-bezier(0.16, 1, 0.3, 1), translateY 18->0, scale 0.99->1, opacity 0->1
  // tabView0 (butterTabIn): 0.42s cubic-bezier(0.16, 1, 0.3, 1), translateY 16->0, scale 0.985->1, opacity 0->1
  // Exit: 0.3s cubic-bezier(0.16, 1, 0.3, 1), translateY 0->-10, scale 1->0.99, opacity 1->0
  const isFirstRender = useRef(true);
  const prevActiveRef = useRef(isActive);
  const sheetScrollRef = useRef<ScrollView>(null);

  const enterHeaderAnim = useState(() => new Animated.Value(1))[0];
  const enterSheetAnim = useState(() => new Animated.Value(1))[0];
  const exitAnim = useState(() => new Animated.Value(0))[0];

  // Staged Home reveal when coming from Welcome sequence (Name already docked, other elements assemble)
  const welcomeStagedAnim = useState(() => new Animated.Value(fromWelcome ? 0 : 1))[0];

  useEffect(() => {
    if (!fromWelcome || !isActive) return;

    const timer = setTimeout(() => {
      try {
        Vibration.vibrate(16);
      } catch (_) { }

      Animated.timing(welcomeStagedAnim, {
        toValue: 1,
        duration: 720,
        easing: CUBIC_BEZIER,
        useNativeDriver: true,
      }).start(() => {
        try {
          Vibration.vibrate(22);
        } catch (_) { }
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [fromWelcome, isActive]);

  const greetingOpacity = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.15, 0.55, 1],
    outputRange: [0, 0, 1, 1],
  });
  const greetingTranslateY = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.15, 0.55, 1],
    outputRange: [-6, -6, 0, 0],
  });

  const topActionsOpacity = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.22, 0.7, 1],
    outputRange: [0, 0, 1, 1],
  });
  const topActionsTranslateX = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.22, 0.7, 1],
    outputRange: [16, 16, 0, 0],
  });

  const duesOpacity = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.18, 0.85, 1],
    outputRange: [0, 0, 1, 1],
  });
  const duesTranslateY = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.18, 0.85, 1],
    outputRange: [24, 24, 0, 0],
  });
  const duesScale = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.18, 0.85, 1],
    outputRange: [0.98, 0.98, 1, 1],
  });

  const sheetWelcomeOpacity = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.32, 1],
    outputRange: [0, 0, 1],
  });
  const sheetWelcomeTranslateY = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.32, 1],
    outputRange: [32, 32, 0],
  });
  const sheetWelcomeScale = welcomeStagedAnim.interpolate({
    inputRange: [0, 0.32, 1],
    outputRange: [0.985, 0.985, 1],
  });

  // Sync with external isAddCardOpen prop
  useEffect(() => {
    if (isAddCardOpen && !isAddCardMode) {
      openAddCard();
    } else if (!isAddCardOpen && isAddCardMode) {
      closeAddCard();
    }
  }, [isAddCardOpen]);

  // Interactive Live Card continuous float and periodic metallic sheen sweep (only when screen is active)
  useEffect(() => {
    if (!isActive) return;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cardFloatAnim, {
          toValue: 1,
          duration: 2700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cardFloatAnim, {
          toValue: 0,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    const sheenLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(cardSheenAnim, {
          toValue: 1,
          duration: 1800,
          easing: CUBIC_BEZIER,
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    );
    sheenLoop.start();

    return () => {
      floatLoop.stop();
      sheenLoop.stop();
    };
  }, [isActive]);

  // Track Keyboard Height for Accessibility
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      // Automatically pull up sheet when keyboard pops up
      animateSheetExpansion(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleInputFocus = (offsetY: number) => {
    animateSheetExpansion(true);
    setTimeout(() => {
      sheetScrollRef.current?.scrollTo({ y: offsetY, animated: true });
    }, 60);
  };

  const openAddCard = () => {
    setIsAddCardMounted(true);
    setIsAddCardMode(true);
    sheetExpandAnim.setValue(0);
    isSheetExpandedRef.current = false;
    setIsSheetExpanded(false);
    onToggleAddCard?.(true);
    sheetScrollRef.current?.scrollTo({ y: 0, animated: false });
    requestAnimationFrame(() => {
      Animated.timing(addCardTransitionAnim, {
        toValue: 1,
        duration: 320,
        easing: CUBIC_BEZIER,
        useNativeDriver: true,
      }).start();
    });
  };

  const closeAddCard = () => {
    Keyboard.dismiss();
    animateSheetExpansion(false);
    Animated.timing(addCardTransitionAnim, {
      toValue: 0,
      duration: 280,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start(() => {
      setIsAddCardMode(false);
      setIsAddCardMounted(false);
      onToggleAddCard?.(false);
    });
  };

  const finishCardAddition = async (billData?: FetchedBillData) => {
    if (hasCompletedLinkingRef.current) return;
    hasCompletedLinkingRef.current = true;

    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    setProxySessionUrl(null);
    setIsFetchingBill(false);

    try {
      Vibration.vibrate([25, 30, 25]);
    } catch (e) { }

    let formattedDue = '₹0.00';
    let formattedMinDue = '₹0.00';
    let parsedDueDate: Date | null = null;
    let dueText = 'No dues';

    if (billData?.billAmount) {
      let cleanAmt = String(billData.billAmount).replace(/₹/g, '').replace(/,/g, '').trim();
      let numAmt = parseFloat(cleanAmt);

      // Guard: If an unscaled paise integer was passed (e.g. 2659876 without a decimal point)
      if (/^[0-9]+$/.test(cleanAmt) && !cleanAmt.includes('.') && numAmt > 10000) {
        numAmt = numAmt / 100;
        cleanAmt = numAmt.toFixed(2);
      }

      if (!isNaN(numAmt) && numAmt > 0) {
        formattedDue = `₹${numAmt.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;
      } else if (!isNaN(numAmt) && numAmt === 0) {
        formattedDue = '₹0.00';
      } else if (cleanAmt) {
        formattedDue = cleanAmt.startsWith('₹') ? cleanAmt : `₹${cleanAmt}`;
      }

      if (billData.minDue) {
        let cleanMin = String(billData.minDue).replace(/₹/g, '').replace(/,/g, '').trim();
        let numMin = parseFloat(cleanMin);

        // Guard: If minDue was also in paise and exceeds numAmt
        if (!isNaN(numMin) && !isNaN(numAmt) && numMin > numAmt && /^[0-9]+$/.test(cleanMin)) {
          numMin = numMin / 100;
          cleanMin = numMin.toFixed(2);
        }

        if (!isNaN(numMin) && numMin > 0) {
          formattedMinDue = `₹${numMin.toLocaleString('en-IN', {
            minimumFractionDigits: numMin % 1 !== 0 ? 2 : 0,
            maximumFractionDigits: 2,
          })}`;
        } else if (!isNaN(numMin) && numMin === 0) {
          formattedMinDue = '₹0.00';
        } else if (cleanMin) {
          formattedMinDue = cleanMin.startsWith('₹') ? cleanMin : `₹${cleanMin}`;
        }
      }

      if (billData.dueDate) {
        const d = parseIndianBankDate(billData.dueDate);
        if (d && !isNaN(d.getTime())) {
          parsedDueDate = d;
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const target = new Date(d);
          target.setHours(0, 0, 0, 0);
          const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (numAmt === 0) {
            dueText = 'No dues';
          } else if (diffDays > 1) {
            dueText = `in ${diffDays} days`;
          } else if (diffDays === 1) {
            dueText = 'Due tomorrow';
          } else if (diffDays === 0) {
            dueText = 'Due today';
          } else if (diffDays < 0) {
            dueText = `${Math.abs(diffDays)} days overdue`;
          }
        } else {
          dueText = billData.dueDate;
        }
      }
      // Amount but no due date from the biller: leave the date unknown (never invent one).
    }

    attachKycNameFromCard(billData?.customerName);
    try {
      await addCard({
                name: selectedBank.name,
        bankName: selectedBank.name,
        last4: (last4 || '4820').replace(/\D/g, '').slice(-4),
        expiry: expiry || '12/28',
        cardholder: (billData?.customerName || cardholder || 'CIKKA MEMBER').toUpperCase(),
        network: (selectedBank.network?.toLowerCase() as any) || 'visa',
        gradient: [selectedBank.bgGradient[0], selectedBank.bgGradient[2]],
        color: selectedBank.bgGradient[1],
        dueAmount: formattedDue,
        minDue: formattedMinDue,
        dueDate: parsedDueDate
          ? parsedDueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
          : '',
        dueText,
        dueDay: parsedDueDate ? parsedDueDate.getDate() : undefined,
        dueMonthIdx: parsedDueDate ? parsedDueDate.getMonth() : undefined,
        dueYear: parsedDueDate ? parsedDueDate.getFullYear() : undefined,
        balance: formattedDue,
      });
    } catch (e: any) {
      if (e?.code === 'CARD_ALREADY_EXISTS') {
        setIsFetchingBill(false);
        setWalletRevealVisible(false);
        setCardModalType('duplicate');
        setDuplicateModalVisible(true);
        return;
      }
    }

    // Leave only after the wallet reveal's "Got it" (or right away if it was already tapped).
    const exitToPay = () => {
      setWalletRevealVisible(false);
      closeAddCard();
      if (onNavigate) {
      onNavigate('pay', {
        newCard: {
          name: selectedBank.name,
          last4: (last4 || '4820').replace(/\D/g, '').slice(-4),
          expiry: expiry || '12/28',
          cardholder: (billData?.customerName || cardholder || 'CIKKA MEMBER').toUpperCase(),
          network: selectedBank.network.toLowerCase(),
          balance: formattedDue,
          dueAmount: formattedDue,
          minDue: formattedMinDue,
          dueText,
        },
      });
      }
    };
    pendingWalletExitRef.current = exitToPay;
    setHomeCardSaved(true);
  };

  const handleWalletGotIt = () => {
    walletGotItRef.current = true;
    const exit = pendingWalletExitRef.current;
    if (exit) {
      pendingWalletExitRef.current = null;
      exit();
    }
  };

  const handleLinkCardSubmit = async () => {
    if (isFetchingBill || hasCompletedLinkingRef.current) return;
    if (!formComplete) return;
    hasCompletedLinkingRef.current = false;

    const bankMeta = getBillerForBank(selectedBank.id);
    const cleanLast4 = (last4 || '4820').replace(/\D/g, '').slice(-4);

    if (isDuplicateCard(cards, selectedBank.name, cleanLast4, selectedBank.id)) {
      setIsFetchingBill(false);
      setCardModalType('duplicate');
      setDuplicateModalVisible(true);
      return;
    }

    setIsFetchingBill(true);
    // Same wallet reveal animation as Cikka Pay → Add Card.
    walletGotItRef.current = false;
    pendingWalletExitRef.current = null;
    testCardPendingRef.current = false;
    setHomeCardSaved(false);
    setWalletRevealVisible(true);

    if (testCardForBankLast4(selectedBank.name, cleanLast4)) {
      // TEMPORARY test card: skip the Setu proxy; added when the wallet animation ends.
      testCardPendingRef.current = true;
      return;
    }

    let phoneToUse = (resolvedPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
    if (!phoneToUse) {
      try {
        const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.phone) {
            phoneToUse = String(parsed.phone).replace(/\D/g, '').slice(-10);
          }
        }
      } catch (e) { }
    }

    try {
      let session: { link: string; sessionId: string } | null = null;

      try {
        session = await createBillpaySession({
          categoryName: 'Credit Card',
          billerId: bankMeta.billerId,
        });
      } catch (firstErr: any) {
        try {
          session = await createBillpaySession({ categoryName: 'Credit Card' });
        } catch (secondErr: any) {
          try {
            session = await createBillpaySession({});
          } catch (thirdErr: any) { }
        }
      }

      if (session?.link) {
        setProxySessionUrl(session.link);
        if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = setTimeout(() => {
          if (!hasCompletedLinkingRef.current) {
            handleCardFetchError('TIMEOUT');
          }
        }, 10000);
      } else {
        handleCardFetchError('NO_SESSION');
      }
    } catch (err) {
      handleCardFetchError('FLOW_ERROR');
    }
  };

  const handleCardFetchError = (reason?: string) => {
    if (reason && /no.?bill.?due|no.?bills.?due|no.?outstanding|already.?paid|zero.?due|no.?amount.?due/i.test(reason)) {
      finishCardAddition({ billAmount: '0.00', minDue: '0.00', dueDate: '' });
      return;
    }
    console.warn('[HomeScreen] Card fetch failed / card does not exist:', reason);
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    hasCompletedLinkingRef.current = false;
    setIsFetchingBill(false);
    setWalletRevealVisible(false);
    setProxySessionUrl(null);
    setCardModalType('not_found');
    setDuplicateModalVisible(true);
  };

  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    enterHeaderAnim.setValue(1);
    enterSheetAnim.setValue(1);
  }, [isActive]);

  const headerOpacity = enterHeaderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });
  const headerTranslateY = enterHeaderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });
  const headerScale = enterHeaderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.99, 1],
  });

  const sheetOpacity = 1; // Solid white canvas remains visible to prevent black screen!
  const sheetTranslateY = enterSheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });
  const sheetScale = enterSheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.985, 1],
  });

  // Dynamic Section Heights & Live Card Transforms matching Screens.html:
  // Normal Mode: black section is 38-40% height.
  // Add Card Mode (Default 65% sheet): black section is 35% height.
  // Add Card Mode (Expanded 80% sheet): black section compresses to 20% height.
  // Add Card Mode: black section is fixed at 35% height.
  // When sheetExpandAnim moves 0 -> 1 (dragged up to 80%), whiteSheet translates UP by -dragDistance (-15% viewport),
  // naturally revealing the top 20% of the obsidian container with zero Yoga layout recalculations!
  const defaultAddCardBlackHeight = Math.round(appHeight * 0.35);

  const sheetPullTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -dragDistance],
  });

  // Live Card transforms (scale 1.0 down to 0.72 and translateY 0 to -10px when expanded)
  const cardFloatY = cardFloatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });
  const cardTilt = cardFloatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '0.6deg'],
  });
  const cardExpandScale = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.72],
  });
  const cardExpandTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -92],
  });
  const cardExpandOpacity = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.88],
  });
  const stageTitleScale = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });
  const stageTitleTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  const sheenTranslateX = cardSheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-cardWidth, cardWidth * 1.5],
  });
  const sheenOpacity = cardSheenAnim.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 0.16, 0.12, 0],
  });

  // ── Ultra-Smooth Staged Transitions for Add Card Mode ──
  const homeStageOpacity = addCardTransitionAnim.interpolate({
    inputRange: [0, 0.45],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const homeStageTranslateY = addCardTransitionAnim.interpolate({
    inputRange: [0, 0.6],
    outputRange: [0, -22],
    extrapolate: 'clamp',
  });
  const homeStageScale = addCardTransitionAnim.interpolate({
    inputRange: [0, 0.6],
    outputRange: [1, 0.94],
    extrapolate: 'clamp',
  });

  const addCardStageOpacity = addCardTransitionAnim.interpolate({
    inputRange: [0.2, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const addCardStageTranslateY = addCardTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [38, 0],
    extrapolate: 'clamp',
  });
  const addCardStageScale = addCardTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.90, 1],
    extrapolate: 'clamp',
  });

  // White sheet content transitions:
  const homeContentOpacity = addCardTransitionAnim.interpolate({
    inputRange: [0, 0.4],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const homeContentTranslateY = addCardTransitionAnim.interpolate({
    inputRange: [0, 0.6],
    outputRange: [0, -26],
    extrapolate: 'clamp',
  });
  const homeContentScale = addCardTransitionAnim.interpolate({
    inputRange: [0, 0.6],
    outputRange: [1, 0.96],
    extrapolate: 'clamp',
  });

  const addCardFormOpacity = addCardTransitionAnim.interpolate({
    inputRange: [0.25, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const addCardFormTranslateY = addCardTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [50, 0],
    extrapolate: 'clamp',
  });
  const addCardFormScale = addCardTransitionAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1],
    extrapolate: 'clamp',
  });

  const handleActionSelect = (action: string) => {
    const act = action.toLowerCase();
    if (act === 'cards') {
      openAddCard();
    } else if (act === 'due' || act === 'dues') {
      onNavigate?.('pay');
    } else if (act === 'support') {
      onNavigate?.('help-support');
    } else if (act === 'help center' || act === 'help-center') {
      onNavigate?.('help-center');
    } else if (
      act === 'about cikka' ||
      act === 'terms' ||
      act === 'history'
    ) {
      onNavigate?.('profile');
    } else if (act === 'track order' || act === 'track-order') {
      onNavigate?.('orders');
    } else if (act === 'cart') {
      onNavigate?.('cart');
    } else if (act === 'favourites' || act === 'favorites' || act === 'wishlist') {
      onNavigate?.('mall-category', { category: 'wishlist' });
    } else if (act === 'real-products' || act === 'products' || act === 'coupons') {
      onNavigate?.('rewards', { tab: act === 'coupons' ? 'coupons' : 'real' });
    }
  };

  const topPadding = Platform.select({
    ios: insets.top > 0 ? Math.max(insets.top - 14, 20) : 20,
    android: insets.top > 0 ? Math.max(insets.top - 6, 8) : 8,
    default: 12,
  }) ?? 12;

  return (
    <View style={styles.container}>
      {/* ── TOP SECTION WITH NATURAL SUBTLE VIOLET-OBSIDIAN GRADIENT ── */}
      <Animated.View
        nativeID="home-black-section"
        {...(Platform.OS === 'web' ? { id: 'home-black-section' } : {})}
        style={[
          styles.blackSection,
          isWideContainer && {
            paddingHorizontal: Math.min(44, Math.round(appWidth * 0.06)),
          },
          isTablet && {
            paddingBottom: Math.round(18 * tScale),
          },
          isCompactPhoneHeight && {
            paddingBottom: 12,
          },
          {
            height: blackSectionHeight,
            paddingTop: isCompactPhoneHeight ? Math.max(8, topPadding - 4) : topPadding,
            opacity: headerOpacity,
            transform: [{ translateY: headerTranslateY }, { scale: headerScale }],
          },
        ]}
      >
        {/* Deep obsidian base (#080B0D) with centered top cyan-teal spotlight glow */}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: '#080B0D',
            },
          ]}
          pointerEvents="none"
        >
          <LinearGradient
            colors={['#0B1E26', '#081014', '#080B0D']}
            locations={[0, 0.42, 1.0]}
            style={StyleSheet.absoluteFill}
          />
          {Platform.OS === 'web' ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundImage:
                    'radial-gradient(ellipse 48% 54% at 50% 0%, #347488 0%, #2C677C 11%, #205366 23%, #113747 42%, #0A212A 64%, #071116 84%, rgba(8, 11, 13, 0) 100%)',
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '100% 100%',
                } as any,
              ]}
            />
          ) : (
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Defs>
                <RadialGradient
                  id="homeTealTopSpotlight"
                  cx="50%"
                  cy="0%"
                  rx="48%"
                  ry="54%"
                  r="54%"
                  fx="50%"
                  fy="0%"
                >
                  <Stop offset="0%" stopColor="#347488" stopOpacity={1} />
                  <Stop offset="12%" stopColor="#2C677C" stopOpacity={0.95} />
                  <Stop offset="24%" stopColor="#205366" stopOpacity={0.86} />
                  <Stop offset="42%" stopColor="#113747" stopOpacity={0.68} />
                  <Stop offset="64%" stopColor="#0A212A" stopOpacity={0.42} />
                  <Stop offset="84%" stopColor="#071116" stopOpacity={0.18} />
                  <Stop offset="100%" stopColor="#080B0D" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#homeTealTopSpotlight)" />
            </Svg>
          )}
        </View>

        {/* HOME STAGE VIEW 0 (Dues, Greeting, Action Pills) */}
        {(!isAddCardMode || isAddCardMounted) && (
          <Animated.View
            style={[
              styles.stageView0,
              isWideContainer && { maxWidth: 680, alignSelf: 'center', width: '100%' },
              {
                opacity: homeStageOpacity,
                transform: [
                  { translateY: homeStageTranslateY },
                  { scale: homeStageScale },
                ],
              },
            ]}
            pointerEvents={isAddCardMode ? 'none' : 'auto'}
          >
            {/* Header: Greeting & Name + 3 Top Right Action Buttons */}
            <View
              style={[
                styles.headerRow,
                isTablet && { paddingTop: Math.round(18 * tScale) },
                isCompactPhoneHeight && { paddingTop: 4 },
              ]}
            >
              <View style={styles.greetingWrap}>
                <Animated.Text
                  style={[
                    styles.greetingText,
                    isTablet && {
                      fontSize: Math.round(13.5 * tScale),
                      marginBottom: Math.round(2 * tScale),
                    },
                    fromWelcome && {
                      opacity: greetingOpacity,
                      transform: [{ translateY: greetingTranslateY }],
                    },
                  ]}
                >
                  {getGreeting()}
                </Animated.Text>
                <Text
                  style={[
                    styles.userNameText,
                    isTablet && {
                      fontSize: Math.round(28 * tScale),
                      lineHeight: Math.round(33 * tScale),
                    },
                    isCompactPhoneHeight && {
                      fontSize: 23,
                      lineHeight: 27,
                    },
                  ]}
                >
                  {userName}
                </Text>
              </View>

              {/* Top Right Action Pills */}
              <Animated.View
                renderToHardwareTextureAndroid={true}
                needsOffscreenAlphaCompositing={true}
                style={[
                  styles.topRightActions,
                  isTablet && { gap: Math.round(8 * tScale) },
                  fromWelcome && {
                    opacity: topActionsOpacity,
                    transform: [{ translateX: topActionsTranslateX }],
                  },
                ]}
              >
                {/* 1. Notification Bell Button (Dot stays until all notifications are marked read) */}
                <TouchableOpacity
                  style={[
                    styles.notifBtn,
                    isTablet && {
                      width: Math.round(36 * tScale),
                      height: Math.round(36 * tScale),
                      borderRadius: Math.round(18 * tScale),
                    },
                  ]}
                  onPress={() => {
                    setHasUnreadNotifs(false);
                    markAllRead();
                    onNavigate?.('notifications');
                  }}
                  activeOpacity={0.75}
                  accessibilityLabel="Notifications"
                >
                  <Svg
                    width={isTablet ? Math.round(18 * tScale) : 18}
                    height={isTablet ? Math.round(18 * tScale) : 18}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </Svg>
                  {/* Purple Notification Dot with dark ring on top-right */}
                  <NotificationDot hasUnread={hasUnreadNotifs} scale={tScale} />
                </TouchableOpacity>

                {/* 2. Rewards Wallet Button (Dot only on update) */}
                <TouchableOpacity
                  style={[
                    styles.walletBtn,
                    isTablet && {
                      width: Math.round(36 * tScale),
                      height: Math.round(36 * tScale),
                      borderRadius: Math.round(18 * tScale),
                    },
                  ]}
                  onPress={async () => {
                    setHasWalletUpdate(false);
                    notifications
                      ?.filter((n) => !n.read && n.category === 'rewards')
                      .forEach((n) => markAsRead(n.id));
                    try {
                      if (walletViewedKey) {
                        await AsyncStorage.setItem(walletViewedKey, 'true');
                      }
                    } catch (_) { }
                    onNavigate?.('wallet');
                  }}
                  activeOpacity={0.75}
                  accessibilityLabel="Rewards Wallet"
                >
                  <Svg
                    width={isTablet ? Math.round(18 * tScale) : 18}
                    height={isTablet ? Math.round(18 * tScale) : 18}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.85}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Rect x="2" y="5" width="20" height="14" rx="3.5" />
                    <Line x1="2" y1="10" x2="22" y2="10" />
                    <Circle cx="16" cy="14" r="1.5" fill="#ffffff" />
                  </Svg>
                  {/* Purple Notification Dot with dark ring on top-right */}
                  <NotificationDot hasUnread={hasWalletUpdate} scale={tScale} />
                </TouchableOpacity>

                {/* 3. Profile Avatar */}
                <TouchableOpacity
                  style={[
                    styles.profileAvatarBtn,
                    isTablet && {
                      width: Math.round(36 * tScale),
                      height: Math.round(36 * tScale),
                      borderRadius: Math.round(18 * tScale),
                    },
                  ]}
                  onPress={() => onNavigate?.('profile')}
                  activeOpacity={0.75}
                  accessibilityLabel="Profile"
                >
                  {activeProfilePic ? (
                    <Image
                      source={{ uri: activeProfilePic }}
                      style={[
                        styles.profileAvatarImg,
                        isTablet && {
                          width: Math.round(32 * tScale),
                          height: Math.round(32 * tScale),
                          borderRadius: Math.round(16 * tScale),
                        },
                      ]}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={0}
                    />
                  ) : (
                    <View
                      style={[
                        styles.profileAvatarImg,
                        isTablet && {
                          width: Math.round(32 * tScale),
                          height: Math.round(32 * tScale),
                          borderRadius: Math.round(16 * tScale),
                        },
                        { backgroundColor: 'rgba(139, 92, 246, 0.36)', alignItems: 'center', justifyContent: 'center' },
                      ]}
                    >
                      <Text style={{ color: '#ffffff', fontSize: isTablet ? Math.round(12 * tScale) : 12, fontWeight: '700' }}>
                        {getInitials(user?.name || userName)}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </Animated.View>
            </View>

            {/* Total Dues Showcase Block */}
            <Animated.View
              style={[
                styles.duesCardWrap,
                fromWelcome && {
                  opacity: duesOpacity,
                  transform: [
                    { translateY: duesTranslateY },
                    { scale: duesScale },
                  ],
                },
              ]}
            >
              {/* 2-Column Editorial Hero: Left Balance Stack + Right Pay Now Squircle */}
              <View style={styles.duesInfoBlock}>
                <View style={[styles.duesHeroRow, isTablet && { gap: Math.round(16 * tScale) }]}>
                  <View style={styles.duesLeftCol}>
                    <View style={styles.duesHeaderRow}>
                      <Text style={[styles.duesLabel, isTablet && { fontSize: Math.round(11 * tScale) }]} numberOfLines={1}>
                        YOUR TOTAL DUE
                      </Text>
                    </View>

                    <View style={styles.amountWrap}>
                      <Text
                        style={[
                          styles.duesAmount,
                          isTablet && {
                            fontSize: Math.round(58 * tScale),
                            lineHeight: Math.round(62 * tScale),
                          },
                          isCompactPhoneHeight && {
                            fontSize: 44,
                            lineHeight: 48,
                          },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.72}
                      >
                        ₹{duesInfo.amountFormatted}
                        <Text
                          style={[
                            styles.duesAmountDecimal,
                            isTablet && { fontSize: Math.round(33 * tScale) },
                            isCompactPhoneHeight && { fontSize: 26 },
                          ]}
                        >
                          {duesInfo.decimal}
                        </Text>
                      </Text>
                    </View>

                    {/* Earliest Due Countdown across all linked cards */}
                    <View
                      style={[
                        styles.dueStatusPill,
                        isTablet && {
                          marginTop: Math.round(9 * tScale),
                        },
                      ]}
                    >
                      {duesInfo.hasDues && (
                        <View
                          style={[
                            styles.purplePulseDot,
                            isTablet && {
                              width: Math.round(6 * tScale),
                              height: Math.round(6 * tScale),
                              borderRadius: Math.round(3 * tScale),
                            },
                          ]}
                        />
                      )}
                      <Text
                        style={[
                          styles.dueCountdownText,
                          isTablet && { fontSize: Math.round(12 * tScale) },
                        ]}
                        numberOfLines={1}
                      >
                        {duesInfo.dueText}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.heroPayNowCard,
                      isTablet && {
                        width: Math.round(108 * tScale),
                        height: Math.round(94 * tScale),
                        borderRadius: Math.round(24 * tScale),
                      },
                      isCompactPhoneHeight && {
                        width: 86,
                        height: 74,
                        borderRadius: 18,
                      },
                    ]}
                    activeOpacity={0.86}
                    onPress={() => onNavigate?.('pay')}
                  >
                    <Svg
                      width={isTablet ? Math.round(22 * tScale) : 22}
                      height={isTablet ? Math.round(22 * tScale) : 22}
                      viewBox="0 0 24 24"
                      fill="#FFFFFF"
                    >
                      <Path d="M21.44 2.56a1.1 1.1 0 0 0-1.15-.25L2.76 8.92a1.1 1.1 0 0 0-.08 2.02l6.97 3.19 3.19 6.97a1.1 1.1 0 0 0 2.02-.08l6.61-17.53a1.1 1.1 0 0 0-.03-.93z" />
                    </Svg>
                    <Text
                      style={[
                        styles.heroPayNowText,
                        isTablet && { fontSize: Math.round(14 * tScale), marginTop: Math.round(9 * tScale) },
                      ]}
                      numberOfLines={1}
                    >
                      Pay Now
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 3 Sleek Horizontal Glass Utility Pills (Cards, History, Statements) */}
              <View
                style={[
                  styles.actionPillsRow,
                  isTablet && { gap: Math.round(12 * tScale), marginTop: Math.round(22 * tScale) },
                  isCompactPhoneHeight && { marginTop: 10, gap: 8 },
                ]}
              >
                {/* 1. Cards */}
                <TouchableOpacity
                  style={[
                    styles.actionGlassPill,
                    isTablet && {
                      height: Math.round(46 * tScale),
                      borderRadius: Math.round(15 * tScale),
                      gap: Math.round(7 * tScale),
                    },
                    isCompactPhoneHeight && { height: 38, borderRadius: 12 },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => onNavigate?.('saved-cards', { from: 'home' })}
                >
                  <Svg
                    width={isTablet ? Math.round(16 * tScale) : 16}
                    height={isTablet ? Math.round(16 * tScale) : 16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#E9D5FF"
                    strokeWidth={1.9}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Rect x="2" y="5" width="20" height="14" rx="3" />
                    <Line x1="2" y1="10" x2="22" y2="10" />
                  </Svg>
                  <Text
                    style={[styles.actionPillLabel, isTablet && { fontSize: Math.round(13 * tScale) }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    Cards
                  </Text>
                </TouchableOpacity>

                {/* 2. History */}
                <TouchableOpacity
                  style={[
                    styles.actionGlassPill,
                    isTablet && {
                      height: Math.round(46 * tScale),
                      borderRadius: Math.round(15 * tScale),
                      gap: Math.round(7 * tScale),
                    },
                    isCompactPhoneHeight && { height: 38, borderRadius: 12 },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => onNavigate?.('payment-history', { from: 'home' })}
                >
                  <Svg
                    width={isTablet ? Math.round(16 * tScale) : 16}
                    height={isTablet ? Math.round(16 * tScale) : 16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#E9D5FF"
                    strokeWidth={1.9}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Circle cx="12" cy="12" r="9.5" />
                    <Polyline points="12 7.5 12 12.2 15.4 14" />
                  </Svg>
                  <Text
                    style={[styles.actionPillLabel, isTablet && { fontSize: Math.round(13 * tScale) }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    History
                  </Text>
                </TouchableOpacity>

                {/* 3. Statements */}
                <TouchableOpacity
                  style={[
                    styles.actionGlassPill,
                    isTablet && {
                      height: Math.round(46 * tScale),
                      borderRadius: Math.round(15 * tScale),
                      gap: Math.round(7 * tScale),
                    },
                    isCompactPhoneHeight && { height: 38, borderRadius: 12 },
                  ]}
                  activeOpacity={0.85}
                  onPress={() => onNavigate?.('statements')}
                >
                  <Svg
                    width={isTablet ? Math.round(16 * tScale) : 16}
                    height={isTablet ? Math.round(16 * tScale) : 16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#E9D5FF"
                    strokeWidth={1.9}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Path d="M14 2.5H6.5A2 2 0 0 0 4.5 4.5v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z" />
                    <Polyline points="14 2.5 14 8 19.5 8" />
                    <Line x1="8.5" y1="13" x2="15.5" y2="13" />
                    <Line x1="8.5" y1="16.8" x2="13.5" y2="16.8" />
                  </Svg>
                  <Text
                    style={[styles.actionPillLabel, isTablet && { fontSize: Math.round(13 * tScale) }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    Statements
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>
        )}

        {/* ADD CARD STAGE VIEW (Title + Floating Live Card) */}
        {
          (isAddCardMode || isAddCardMounted) && (
            <Animated.View
              style={[
                styles.stageViewAddCard,
                {
                  paddingTop: topPadding + 4,
                  opacity: addCardStageOpacity,
                  transform: [
                    { translateY: addCardStageTranslateY },
                    { scale: addCardStageScale },
                  ],
                },
              ]}
              pointerEvents={isAddCardMode ? 'auto' : 'none'}
            >
              {/* Exact upper background matching AddCardScreen */}
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: '#09090B',
                    ...(Platform.OS === 'web'
                      ? {
                        backgroundImage:
                          'radial-gradient(ellipse 80% 58% at 50% 20%, rgba(139, 92, 246, 0.16) 0%, rgba(124, 58, 237, 0.09) 32%, rgba(91, 33, 182, 0.03) 62%, rgba(9, 9, 11, 0.98) 88%), linear-gradient(180deg, #181028 0%, #140E22 32%, #09090B 85%)',
                        backgroundRepeat: 'no-repeat',
                        backgroundSize: '100% 100%',
                      }
                      : {}),
                  } as any,
                ]}
                pointerEvents="none"
              >
                <LinearGradient
                  colors={['#181028', '#140E22', '#0D0916', '#09090B']}
                  locations={[0, 0.32, 0.68, 1.0]}
                  style={StyleSheet.absoluteFill}
                />
                {Platform.OS !== 'web' && (
                  <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                    <Defs>
                      <RadialGradient
                        id="homeAddCardStageGlow"
                        cx="50%"
                        cy="20%"
                        rx="80%"
                        ry="58%"
                        r="75%"
                        fx="50%"
                        fy="20%"
                      >
                        <Stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.16} />
                        <Stop offset="32%" stopColor="#7C3AED" stopOpacity={0.09} />
                        <Stop offset="62%" stopColor="#5B21B6" stopOpacity={0.03} />
                        <Stop offset="88%" stopColor="#09090B" stopOpacity={0} />
                      </RadialGradient>
                    </Defs>
                    <Rect width="100%" height="100%" fill="url(#homeAddCardStageGlow)" />
                  </Svg>
                )}
              </View>

              {/* Top Bar: Clean Centered Title matching Screens.html (#add-card-stage-title) */}
              <Animated.View
                renderToHardwareTextureAndroid={true}
                needsOffscreenAlphaCompositing={true}
                style={[
                  styles.addCardTopBar,
                  {
                    transform: [
                      { scale: stageTitleScale },
                      { translateY: stageTitleTranslateY },
                    ],
                  },
                ]}
              >
                <Text style={[styles.addCardStageTitle, isTablet && { fontSize: Math.round(14.5 * tScale) }]}>Link Credit Card</Text>
              </Animated.View>

              {/* Centered Live ID-1 Credit Card (1.586 : 1 Ratio) matching #live-card-preview-container */}
              <View style={styles.addCardLiveCardWrap}>
                <Animated.View
                  style={{
                    opacity: cardExpandOpacity,
                    transform: [
                      { scale: cardExpandScale },
                      { translateY: cardExpandTranslateY },
                    ],
                  }}
                >
                  <Animated.View
                    style={[
                      styles.liveCardPreview,
                      isTablet && {
                        borderRadius: Math.round(18 * tScale),
                        padding: Math.round(16 * tScale),
                      },
                      {
                        width: cardWidth,
                        height: cardHeight,
                        transform: [
                          { translateY: cardFloatY },
                          { rotateZ: cardTilt },
                        ],
                      },
                    ]}
                  >
                    {/* Dynamic Bank Gradient Surface */}
                    <LinearGradient
                      colors={selectedBank?.bgGradient || ['#1c1c24', '#0f0f14', '#181820']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />

                    {/* Metallic Sheen Sweep (Straight specular reflection) */}
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.cardSheenSweep,
                        {
                          opacity: sheenOpacity,
                          transform: [{ translateX: sheenTranslateX }, { skewX: '-20deg' }],
                        },
                      ]}
                    />

                    {/* Card Row 1: Dynamic Bank Logo & Contactless Wave */}
                    <View style={styles.cardRow1}>
                      <View style={[styles.cardBankWrap, isTablet && { gap: Math.round(8 * tScale) }]}>
                        <View
                          style={[
                            styles.cardLogoBox,
                            isTablet && {
                              width: Math.round(32 * tScale),
                              height: Math.round(32 * tScale),
                              borderRadius: Math.round(8 * tScale),
                            },
                          ]}
                        >
                          {pickedBank ? (
                            <Image
                              source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                              style={[
                                styles.cardBankLogoImg,
                                isTablet && {
                                  width: Math.round(26 * tScale),
                                  height: Math.round(26 * tScale),
                                },
                              ]}
                              contentFit="contain"
                            />
                          ) : null}
                        </View>
                        <Text style={[styles.cardBankName, isTablet && { fontSize: Math.round(13 * tScale) }]} numberOfLines={1}>
                          {selectedBank.name}
                        </Text>
                      </View>
                      <Svg
                        width={isTablet ? Math.round(18 * tScale) : 18}
                        height={isTablet ? Math.round(18 * tScale) : 18}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="rgba(255,255,255,0.65)"
                        strokeWidth={2}
                      >
                        <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                        <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                        <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                      </Svg>
                    </View>

                    {/* Card Row 2: Authentic EMV Brass Smart Chip */}
                    <View style={styles.cardChipRow}>
                      <LinearGradient
                        colors={['#f5dfa3', '#d4af37', '#9c7810']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[
                          styles.emvChip,
                          isTablet && {
                            width: Math.round(34 * tScale),
                            height: Math.round(25 * tScale),
                            borderRadius: Math.round(5 * tScale),
                          },
                        ]}
                      >
                        <View style={styles.chipInner}>
                          <View style={styles.chipLineH} />
                          <View style={styles.chipLineV1} />
                          <View style={styles.chipLineV2} />
                          <View style={styles.chipCenterCircle} />
                        </View>
                      </LinearGradient>
                    </View>

                    {/* Card Row 3: Embossed Monospace Card Number */}
                    <View style={styles.cardNumberRow}>
                      <Text
                        style={[
                          styles.cardNumberText,
                          isTablet && { fontSize: Math.round(15 * tScale), letterSpacing: 3.5 },
                        ]}
                      >
                        {`•••• •••• •••• ${last4.padEnd(4, '•')}`}
                      </Text>
                    </View>

                    {/* Card Row 4: Cardholder & Network (from the card number) */}
                    <View style={styles.cardRow4}>
                      <View>
                        <Text style={[styles.cardMetaLabel, isTablet && { fontSize: Math.round(7.5 * tScale) }]}>CARDHOLDER</Text>
                        <Text style={[styles.cardMetaValue, isTablet && { fontSize: Math.round(11 * tScale) }]}>{cardholder || 'CIKKA MEMBER'}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <CardNetworkMark network={pickedBank ? selectedBank.network : null} size={isTablet ? tScale : 1} />
                      </View>
                    </View>
                  </Animated.View>
                </Animated.View>
              </View>
            </Animated.View>
          )}
      </Animated.View>

      {/* ── LOWER WHITE SHEET (EXPLORE SECTION) ── */}
      <Animated.View
        style={[
          styles.whiteSheet,
          isTablet && {
            borderTopLeftRadius: Math.round(36 * tScale),
            borderTopRightRadius: Math.round(36 * tScale),
          },
          {
            opacity: fromWelcome ? sheetWelcomeOpacity : sheetOpacity,
            transform: [
              {
                translateY: isAddCardMode
                  ? sheetPullTranslateY
                  : fromWelcome
                    ? sheetWelcomeTranslateY
                    : sheetTranslateY,
              },
              { scale: fromWelcome ? sheetWelcomeScale : sheetScale },
            ],
          },
        ]}
      >
        <ScrollView
          ref={sheetScrollRef}
          style={styles.sheetScroll}
          contentContainerStyle={[
            styles.sheetScrollContent,
            isWideContainer && { paddingHorizontal: Math.min(44, Math.round(appWidth * 0.06)) },
            {
              paddingTop: sheetResponsivePadTop,
              paddingBottom: 160 + navMetrics.reservedBottomSpace + 16,
            },
            isAddCardMode && { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 180 : 320 },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!isDraggingSheet}
          bounces={true}
          overScrollMode="never"
          onScroll={onScrollHandler}
          scrollEventThrottle={32}
          onScrollEndDrag={onScrollEndHandler}
          onMomentumScrollEnd={onScrollEndHandler}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={[{ position: 'relative', width: '100%' }, isWideContainer && { maxWidth: 680, alignSelf: 'center' }]}>
            {/* TAB VIEW 0: EXPLORE HUB */}
            {(!isAddCardMode || isAddCardMounted) && (
              <Animated.View
                renderToHardwareTextureAndroid={true}
                needsOffscreenAlphaCompositing={true}
                style={[
                  { width: '100%' },
                  isAddCardMode && { position: 'absolute', top: 0, left: 0, right: 0 },
                  {
                    opacity: homeContentOpacity,
                    transform: [
                      { translateY: homeContentTranslateY },
                      { scale: homeContentScale },
                    ],
                  },
                ]}
                pointerEvents={isAddCardMode ? 'none' : 'auto'}
              >
                {/* Section Heading: EXPLORE */}
                <View style={[styles.sectionHeadingRow, { marginBottom: sheetHeadingMarginBottom }]}>
                  <Text style={[styles.sectionHeadingText, isTablet && { fontSize: Math.round(11 * tScale) }]}>EXPLORE</Text>
                </View>

                {/* 3 Explore Service Cards */}
                <View style={[styles.serviceStack, { gap: serviceStackGap }]}>
                  {/* 1. Cikka Pay */}
                  <TouchableOpacity
                    style={[styles.serviceCard, sheetCardResponsiveStyle]}
                    activeOpacity={0.85}
                    onPress={() => onNavigate?.('pay')}
                  >
                    <View style={[styles.serviceLeft, isTablet && { gap: Math.round(12 * tScale) }]}>
                      <View
                        style={[
                          styles.serviceIconBox,
                          isTablet && {
                            width: Math.round(36 * tScale),
                            height: Math.round(36 * tScale),
                          },
                        ]}
                      >
                        <Svg
                          width={isTablet ? Math.round(24 * tScale) : 24}
                          height={isTablet ? Math.round(24 * tScale) : 24}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#363442"
                          strokeWidth={1.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <Rect x="2" y="5" width="20" height="14" rx="2.5" />
                          <Line x1="2" y1="10" x2="22" y2="10" />
                          <Circle cx="6.5" cy="14.5" r="1.3" stroke="#363442" strokeWidth={1.2} fill="none" />
                          <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" strokeDasharray="1 1" />
                          <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" />
                        </Svg>
                      </View>
                      <View style={styles.serviceTextWrap}>
                        <Text style={[styles.serviceTitle, isTablet && { fontSize: Math.round(16 * tScale) }]}>Cikka Pay</Text>
                        <Text
                          style={[
                            styles.serviceSub,
                            isTablet && {
                              fontSize: Math.round(12.5 * tScale),
                              lineHeight: Math.round(16 * tScale),
                              marginTop: Math.round(2 * tScale),
                            },
                          ]}
                        >
                          Pay bills &amp; earn rewards
                        </Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.serviceChevronBox,
                        isTablet && {
                          width: Math.round(32 * tScale),
                          height: Math.round(32 * tScale),
                        },
                      ]}
                    >
                      <Svg
                        width={isTablet ? Math.round(18 * tScale) : 18}
                        height={isTablet ? Math.round(18 * tScale) : 18}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#363442"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </View>
                  </TouchableOpacity>

                  {/* 2. Cikka Mall */}
                  <TouchableOpacity
                    style={[styles.serviceCard, sheetCardResponsiveStyle]}
                    activeOpacity={0.85}
                    onPress={() => onNavigate?.('mall')}
                  >
                    <View style={[styles.serviceLeft, isTablet && { gap: Math.round(12 * tScale) }]}>
                      <View
                        style={[
                          styles.serviceIconBox,
                          isTablet && {
                            width: Math.round(36 * tScale),
                            height: Math.round(36 * tScale),
                          },
                        ]}
                      >
                        <Svg
                          width={isTablet ? Math.round(24 * tScale) : 24}
                          height={isTablet ? Math.round(24 * tScale) : 24}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#363442"
                          strokeWidth={1.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <Path d="M6 8h12l1.5 12H4.5L6 8z" />
                          <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
                          <Circle cx="12" cy="14" r="1.3" stroke="#363442" strokeWidth={1.2} fill="none" />
                        </Svg>
                      </View>
                      <View style={styles.serviceTextWrap}>
                        <Text style={[styles.serviceTitle, isTablet && { fontSize: Math.round(16 * tScale) }]}>Cikka Mall</Text>
                        <Text
                          style={[
                            styles.serviceSub,
                            isTablet && {
                              fontSize: Math.round(12.5 * tScale),
                              lineHeight: Math.round(16 * tScale),
                              marginTop: Math.round(2 * tScale),
                            },
                          ]}
                        >
                          Exclusive deals for you
                        </Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.serviceChevronBox,
                        isTablet && {
                          width: Math.round(32 * tScale),
                          height: Math.round(32 * tScale),
                        },
                      ]}
                    >
                      <Svg
                        width={isTablet ? Math.round(18 * tScale) : 18}
                        height={isTablet ? Math.round(18 * tScale) : 18}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#363442"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </View>
                  </TouchableOpacity>

                  {/* 3. Rewards Store */}
                  <TouchableOpacity
                    style={[styles.serviceCard, sheetCardResponsiveStyle]}
                    activeOpacity={0.85}
                    onPress={() => onNavigate?.('rewards')}
                  >
                    <View style={[styles.serviceLeft, isTablet && { gap: Math.round(12 * tScale) }]}>
                      <View
                        style={[
                          styles.serviceIconBox,
                          isTablet && {
                            width: Math.round(36 * tScale),
                            height: Math.round(36 * tScale),
                          },
                        ]}
                      >
                        <Svg
                          width={isTablet ? Math.round(24 * tScale) : 24}
                          height={isTablet ? Math.round(24 * tScale) : 24}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#363442"
                          strokeWidth={1.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <Polyline points="20 12 20 22 4 22 4 12" />
                          <Rect x="2" y="7" width="20" height="5" rx="1" />
                          <Line x1="12" y1="22" x2="12" y2="7" />
                          <Path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                          <Path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                        </Svg>
                      </View>
                      <View style={styles.serviceTextWrap}>
                        <Text style={[styles.serviceTitle, isTablet && { fontSize: Math.round(16 * tScale) }]}>Rewards Store</Text>
                        <Text
                          style={[
                            styles.serviceSub,
                            isTablet && {
                              fontSize: Math.round(12.5 * tScale),
                              lineHeight: Math.round(16 * tScale),
                              marginTop: Math.round(2 * tScale),
                            },
                          ]}
                        >
                          Redeem your CI points
                        </Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.serviceChevronBox,
                        isTablet && {
                          width: Math.round(32 * tScale),
                          height: Math.round(32 * tScale),
                        },
                      ]}
                    >
                      <Svg
                        width={isTablet ? Math.round(18 * tScale) : 18}
                        height={isTablet ? Math.round(18 * tScale) : 18}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#363442"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* Dedicated "+ Add New Card" CTA Button */}
                <TouchableOpacity
                  style={[
                    styles.addCardBtn,
                    (isTablet || isCompactPhoneHeight) && {
                      height: addCardBtnH,
                      borderRadius: Math.round(20 * Math.min(1.2, sheetVerticalScale)),
                      gap: Math.round(8 * (isTablet ? tScale : 1)),
                      marginTop: addCardMarginTop,
                    },
                  ]}
                  onPress={openAddCard}
                  activeOpacity={0.88}
                >
                  <Svg
                    width={isTablet ? Math.round(18 * tScale) : 18}
                    height={isTablet ? Math.round(18 * tScale) : 18}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Line x1="12" y1="5" x2="12" y2="19" />
                    <Line x1="5" y1="12" x2="19" y2="12" />
                  </Svg>
                  <Text style={[styles.addCardBtnText, isTablet && { fontSize: Math.round(15 * tScale) }]}>Add New Card</Text>
                </TouchableOpacity>
              </Animated.View>
            )}

            {/* TAB VIEW ADD CARD: CARD CREDENTIALS FORM */}
            {(isAddCardMode || isAddCardMounted) && (
              <Animated.View
                renderToHardwareTextureAndroid={true}
                needsOffscreenAlphaCompositing={true}
                style={[
                  styles.addCardTabContainer,
                  !isAddCardMode && { position: 'absolute', top: 0, left: 0, right: 0 },
                  {
                    opacity: addCardFormOpacity,
                    transform: [
                      { translateY: addCardFormTranslateY },
                      { scale: addCardFormScale },
                    ],
                  },
                ]}
                pointerEvents={isAddCardMode ? 'auto' : 'none'}
              >
                {/* Pull handle indicator matching Screens.html (.sheet-pull-handle) */}
                <View
                  style={styles.sheetPullPillWrap}
                  {...dragPanResponder.panHandlers}
                >
                  <View style={styles.sheetPullPill} />
                </View>

                {/* Header: Card Credentials + Close 'X' button */}
                <View style={[styles.addCardHeaderBar, isTablet && { marginBottom: Math.round(16 * tScale) }]}>
                  <View style={{ flex: 1 }} {...dragPanResponder.panHandlers}>
                    <Text style={[styles.addCardHeaderTitle, isTablet && { fontSize: Math.round(16 * tScale) }]}>Card Credentials</Text>
                    <Text style={[styles.addCardHeaderSub, isTablet && { fontSize: Math.round(11 * tScale), marginTop: 4 }]}>Used solely to manage your cards, due reminders, and bill payments</Text>
                  </View>
                  <TouchableOpacity
                    onPress={closeAddCard}
                    style={[
                      styles.addCardCloseBtn,
                      isTablet && {
                        width: Math.round(32 * tScale),
                        height: Math.round(32 * tScale),
                        borderRadius: Math.round(16 * tScale),
                      },
                    ]}
                    activeOpacity={0.75}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Svg
                      width={isTablet ? Math.round(18 * tScale) : 18}
                      height={isTablet ? Math.round(18 * tScale) : 18}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <Line x1="18" y1="6" x2="6" y2="18" />
                      <Line x1="6" y1="6" x2="18" y2="18" />
                    </Svg>
                  </TouchableOpacity>
                </View>

                {/* 1. Bank (selects the BBPS biller) */}
                <View style={[styles.formGroup, isTablet && { marginBottom: Math.round(12 * tScale) }]}>
                  <Text style={styles.formLabel}>Bank</Text>
                  <TouchableOpacity
                    style={styles.bankPickerBtn}
                    activeOpacity={0.85}
                    disabled={isFetchingBill}
                    onPress={() => {
                      Keyboard.dismiss();
                      setBankPickerVisible(true);
                    }}
                  >
                    <View style={styles.bankPickerLeft}>
                      {pickedBank && (pickedBank.logoSource || BANK_IMAGE_MAP[pickedBank.id]) ? (
                        <View style={styles.bankPickerLogoBox}>
                          <Image source={pickedBank.logoSource || BANK_IMAGE_MAP[pickedBank.id]} style={styles.formBankLogoImg} contentFit="contain" />
                        </View>
                      ) : null}
                      <Text style={styles.bankPickerName} numberOfLines={1}>
                        {pickedBank ? pickedBank.name : 'Select your bank'}
                      </Text>
                    </View>
                    <View style={styles.bankPickerRight}>
                      <Text style={styles.bankPickerChangeText}>{pickedBank ? 'Change' : 'Choose'}</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {/* 2. Last 4 digits only */}
                <View style={[styles.formGroup, isTablet && { marginBottom: Math.round(12 * tScale) }]}>
                  <Text style={styles.formLabel}>Last 4 digits of card</Text>
                  <View style={styles.last4InputWrap}>
                    <Text style={styles.maskedDigitsPrefix}>•••• •••• ••••</Text>
                    <TextInput
                      ref={last4Ref}
                      value={last4}
                      onChangeText={(t) => setLast4(t.replace(/\D/g, '').slice(0, 4))}
                      placeholder="1234"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      maxLength={4}
                      style={styles.last4TextInput}
                      onFocus={() => handleInputFocus(120)}
                      returnKeyType="done"
                      onSubmitEditing={handleLinkCardSubmit}
                      editable={!isFetchingBill}
                    />
                  </View>
                  <Text style={{ fontSize: 11.5, color: '#64748b', marginTop: 6 }}>
                    We never ask for your full card number.
                  </Text>
                </View>

                {/* 4. CTA Button: Link Card & Fetch Bills */}
                <TouchableOpacity
                  style={[
                    styles.submitCardBtn,
                    isTablet && {
                      height: Math.round(52 * tScale),
                      borderRadius: Math.round(18 * tScale),
                      marginTop: Math.round(8 * tScale),
                    },
                    (!formComplete) && { opacity: 0.45 },
                  ]}
                  onPress={handleLinkCardSubmit}
                  activeOpacity={0.88}
                  disabled={isFetchingBill || !formComplete}
                >
                  {isFetchingBill ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={[styles.submitCardBtnText, isTablet && { fontSize: Math.round(14.5 * tScale) }]}>Fetching Bill from Bank...</Text>
                    </View>
                  ) : (
                    <>
                      <Text style={[styles.submitCardBtnText, isTablet && { fontSize: Math.round(14.5 * tScale) }]}>Link Card &amp; Fetch Bills</Text>
                      <Svg
                        width={isTablet ? Math.round(18 * tScale) : 18}
                        height={isTablet ? Math.round(18 * tScale) : 18}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Line x1="5" y1="12" x2="19" y2="12" />
                        <Polyline points="12 5 19 12 12 19" />
                      </Svg>
                    </>
                  )}
                </TouchableOpacity>
              </Animated.View>
            )}
          </View>
        </ScrollView>
      </Animated.View >

      {/* Floating Bottom Navigation Bar (if rendered directly) */}
      {
        showBottomNav && (
          <FloatingBottomNav
            activeTab={0}
            onTabPress={(idx) => {
              if (idx === 1) onNavigate?.('pay');
              if (idx === 2) onNavigate?.('mall');
              if (idx === 3) onNavigate?.('rewards');
            }}
            onActionSelect={handleActionSelect}
          />
        )
      }



      {/* Wallet card reveal (same as Cikka Pay → Add Card) */}
      <BankPickerModal
        visible={bankPickerVisible}
        selectedBankId={pickedBank?.id || ''}
        closeOnSelect
        onSelectBank={(bank) => {
          setPickedBank(bank);
          setBankPickerVisible(false);
          setTimeout(() => last4Ref.current?.focus(), 250);
        }}
        onClose={() => setBankPickerVisible(false)}
      />

      <WalletCardRevealModal
        visible={walletRevealVisible}
        cardReady={homeCardSaved}
        onAnimationComplete={handleWalletAnimationDone}
        cardDetails={{
          bankId: selectedBank.id,
          bankName: selectedBank.name,
          last4,
          cardholder,
          expiry,
          network: selectedBank.network,
          bgGradient: selectedBank.bgGradient,
          logoSource: selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id],
                  }}
        onGotIt={handleWalletGotIt}
      />

      {/* Duplicate / Invalid Card Modal */}
      <CardDuplicateModal
        visible={duplicateModalVisible}
        onClose={() => setDuplicateModalVisible(false)}
        bankName={selectedBank?.name}
        bankId={selectedBank?.id}
        last4={last4}
        type={cardModalType}
      />

      {/* Headless Setu BBPS Bill Fetch Proxy (Completely invisible offscreen, zero UI footprint) */}
      <HeadlessSetuBillFetcher
        sessionUrl={proxySessionUrl}
        targetBankName={selectedBank.name}
        billerId={getBillerForBank(selectedBank.id).billerId}
        mobileNumber={resolvedPhone || (user?.phone || '').replace(/\D/g, '').slice(-10)}
        last4={(last4 || '4820').replace(/\D/g, '').slice(-4)}
        timeoutMs={10000}
        onSuccess={(data) => finishCardAddition(data)}
        onError={(err) => handleCardFetchError(err)}
      />
    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B0D',
  },
  /* ── TOP SECTION: DEEP OBSIDIAN WITH TOP CYAN-TEAL SPOTLIGHT ── */
  blackSection: {
    width: '100%',
    backgroundColor: '#080B0D',
    paddingHorizontal: 20,
    paddingBottom: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  blackSectionAddCard: {
    paddingBottom: 24,
  },
  /* Add Card Mode Upper Black Stage */
  stageViewAddCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addCardTopBar: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 6,
    marginBottom: 8,
  },
  addCardStageTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  addCardLiveCardWrap: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCardPreview: {
    borderRadius: 18,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.65,
    shadowRadius: 32,
    elevation: 12,
    justifyContent: 'space-between',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    paddingRight: 10,
  },
  cardLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 3,
  },
  cardBankLogoImg: {
    width: 26,
    height: 26,
  },
  cardBankName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  cardChipRow: {
    marginVertical: 1,
    zIndex: 10,
  },
  emvChip: {
    width: 34,
    height: 25,
    borderRadius: 5,
    padding: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 4,
    elevation: 2,
  },
  chipInner: {
    flex: 1,
    borderRadius: 3.5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    position: 'relative',
    overflow: 'hidden',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    transform: [{ translateY: -0.5 }],
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '33%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '33%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipCenterCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.3)',
    transform: [{ translateX: -4.5 }, { translateY: -4.5 }],
  },
  cardNumberRow: {
    marginVertical: 2,
    zIndex: 10,
  },
  cardNumberText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#ffffff',
    letterSpacing: 3,
    textShadowColor: 'rgba(0, 0, 0, 0.85)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 10,
    paddingTop: 1,
  },
  cardMetaLabel: {
    fontSize: 7.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  cardMetaValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  cardNetworkText: {
    fontSize: 13,
    fontWeight: '900',
    fontStyle: 'italic',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 0.5,
  },

  /* Add Card Tab Container inside White Sheet */
  addCardTabContainer: {
    position: 'relative',
    width: '100%',
    paddingBottom: 24,
  },
  sheetPullPillWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
    paddingBottom: 10,
  },
  sheetPullPill: {
    width: 36,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
  },
  addCardHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  addCardHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.3,
  },
  addCardHeaderSub: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 1,
  },
  addCardCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formGroup: {
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  bankPickerBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#f2f3f7',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  bankPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  bankPickerLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  formBankLogoImg: {
    width: 26,
    height: 26,
  },
  bankPickerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#09090b',
  },
  bankPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bankPickerChangeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  phoneInputWrap: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  phonePrefixText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14.5,
    color: '#64748b',
    letterSpacing: 0.5,
  },
  phoneTextInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#09090b',
    letterSpacing: 1.5,
    padding: 0,
  },
  last4InputWrap: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  maskedDigitsPrefix: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
    color: '#94a3b8',
    letterSpacing: 2,
  },
  last4TextInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Inter_700Bold',
    fontSize: 15.5,
    color: '#09090b',
    letterSpacing: 2,
    padding: 0,
  },
  formRowGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  formInput: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#e8e9ee',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    paddingHorizontal: 16,
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#09090b',
  },
  submitCardBtn: {
    width: '100%',
    height: 52,
    borderRadius: 18,
    backgroundColor: '#09090b',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  submitCardBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  stageView0: {
    width: '100%',
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    marginBottom: 0,
  },
  greetingWrap: {
    alignItems: 'flex-start',
  },
  greetingText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#948ea5',
    marginBottom: 2,
  },
  userNameText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
    lineHeight: 33,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notifBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22)',
      } as any)
      : {
        elevation: 0,
      }),
  },
  notifDotWrap: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 9,
    height: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  purpleNotifDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D8B4FE',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.75)',
  },
  walletBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.22)',
      } as any)
      : {
        elevation: 0,
      }),
  },
  activeBoxBorder: {
    borderColor: '#c084fc',
  },
  profileAvatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.26)',
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 0,
  },
  profileAvatarImg: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  /* Dues Card */
  duesCardWrap: {
    width: '100%',
    paddingTop: 0,
    marginTop: 0,
  },
  duesInfoBlock: {
    marginTop: -26,
    marginBottom: 0,
  },
  duesLeftCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  duesHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 2,
  },
  duesHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  duesLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.52)',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  duesDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 4,
  },
  duesDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.30)',
  },
  duesDotActive: {
    width: 18,
    backgroundColor: '#ffffff',
  },
  amountWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  duesAmount: {
    fontSize: 56,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -1.6,
    lineHeight: 60,
  },
  duesAmountDecimal: {
    fontSize: 32,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.42)',
  },
  heroPayNowCard: {
    flexShrink: 0,
    width: 98,
    height: 88,
    borderRadius: 22,
    backgroundColor: 'rgba(18, 16, 26, 0.72)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      } as any)
      : {}),
  },
  heroPayNowText: {
    marginTop: 8,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.25,
  },
  dueStatusPill: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 8,
  },
  dueCountdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  purplePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#c084fc',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 4,
  },
  dueCountdownText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.78)',
    letterSpacing: 0.2,
  },
  linkedCardsLinkText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.50)',
  },
  /* Utility Pills Dock */
  actionPillsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  actionGlassPill: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(18, 16, 26, 0.72)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      } as any)
      : {}),
  },
  actionPillLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.90)',
  },
  payNowBtn: {
    flex: 1.15,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 3,
  },
  payNowBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#000000',
    letterSpacing: -0.2,
  },
  scheduleBtn: {
    flex: 1.15,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  scheduleBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  cardsBtn: {
    flex: 1.15,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  cardsBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  /* Add Card Header */
  stageAddCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingTop: 8,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backBtnText: {
    fontSize: 13,
    color: '#cccccc',
    fontWeight: '600',
  },
  stageHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  securityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  securityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  securityTagText: {
    fontSize: 11,
    color: '#aaaaaa',
  },
  /* ── LOWER WHITE SHEET ── */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#f0f3f8',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -14 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 16,
    zIndex: 20,
    marginBottom: -160,
  },
  whiteSheetAddCard: {
    flex: 1,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 95,
  },
  sectionHeadingRow: {
    marginTop: 0,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeadingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#a1a1aa',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  serviceStack: {
    gap: 12,
  },
  serviceCard: {
    width: '100%',
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    shadowColor: '#334155',
    shadowOffset: { width: 5, height: 9 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
    ...(Platform.OS === 'web'
      ? ({
        boxShadow:
          '8px 12px 24px rgba(100, 116, 139, 0.22), -6px -6px 16px rgba(255, 255, 255, 1), inset 0 1px 1px rgba(255, 255, 255, 1)',
      } as any)
      : {}),
  },
  serviceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  serviceIconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceChevronBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTextWrap: {
    flexDirection: 'column',
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  serviceSub: {
    fontSize: 12.5,
    color: '#52525b',
    marginTop: 2,
    fontWeight: '400',
    lineHeight: 16,
  },
  addCardBtn: {
    width: '100%',
    height: 56,
    borderRadius: 20,
    backgroundColor: '#252430',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    marginBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 4,
  },
  addCardBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  /* ── NOTIFICATIONS MODAL ── */
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 14,
  },
  modalSheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  newBadge: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  newBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7c3aed',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  notifIconBox: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  notifTime: {
    fontSize: 11,
    color: '#94a3b8',
  },
  notifDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    lineHeight: 16,
  },
});
