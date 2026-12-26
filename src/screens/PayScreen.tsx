import { BillpayHistoryItem, cleanTxnId, getBillpayHistory } from '@/api/billpay';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { CardItem, CikkaPayDeck3D, resolveBankGradient } from '@/components/pay/CikkaPayDeck3D';
import { CikkaPayFlightControls } from '@/components/pay/CikkaPayFlightControls';
import { RemoveCardConfirmModal } from '@/components/pay/RemoveCardConfirmModal';
import { PayServiceTile } from '@/components/pay/PayServiceTile';
import { CardAtelierStudio, OriginRect } from '@/components/pay/atelier/CardAtelierStudio';
import { getBillerForBank } from '@/constants/bankBillerMap';
import { getBankOrBillerLogo, getBillerFallbackLogoUrl, getExactBillerLogo } from '@/constants/billerLogos';
import { CardArtMap, loadCardArtMap, saveCardArtMap } from '@/constants/cardAtelier';
import { PAY_SERVICES_CATALOG, PayServiceItem } from '@/constants/payServicesCatalog';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import '@/utils/applyGlobalFont';
import { subscribeBillpayClosed } from '@/utils/billpayEvents';
import { formatReceiptDateShort, formatReceiptDateTime } from '@/utils/dateFormat';
import { setAndroidNavBarDark } from '@/utils/navigationBar';
import { clearPendingPayFocus, peekPendingPayFocus } from '@/utils/notificationNavigation';
import { cardKeyForCard } from '@/services/cardRefetch.service';
import {
  SelectedBillerItem,
  subscribeSelectedBillers,
} from '@/utils/selectedBillersStore';
import { AUTH_STORAGE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Polyline,
  RadialGradient,
  Rect,
  Stop
} from 'react-native-svg';
import ViewShot, { captureRef } from 'react-native-view-shot';
import { CachedImage as Image } from '../components/ui/CachedImage';
import PaymentHistoryScreen, { PAYMENT_HISTORY_DATA } from './PaymentHistoryScreen';

const STATUS_STYLE: Record<string, { color: string; receiptText: string }> = {
  Successful: { color: '#16a34a', receiptText: 'Payment Completed & Settled' },
  Pending: { color: '#52525b', receiptText: 'Payment Pending' },
  Failed: { color: '#dc2626', receiptText: 'Payment Failed' },
  Refunded: { color: '#334155', receiptText: 'Payment Refunded' },
};

import { apiRequest } from '@/api/client';
import { RazorpayCustomBridge, RazorpayCustomBridgeHandle } from '@/components/RazorpayCustomModal';
import { CardVariantPickerSheet } from '@/components/pay/CardVariantPickerSheet';
import { SaveCardOneTapSheet } from '@/components/pay/SaveCardOneTapSheet';
import { WalletCardRevealModal } from '@/components/pay/WalletCardRevealModal';
import { getCardDueStatus, isCardTokenized, normalizeCardNetwork, useCards } from '@/context/CardContext';
import { useNavScrollHandlers } from '@/context/NavVisibilityContext';
import type { RazorpayOrderInfo } from '@/services/razorpayCheckout';
import type { TestCardArt } from '@/utils/cardBin';
import { lookupCardIin, recordVariantChoice, syncCardNetwork, toAppNetwork, verifyArtUnlock, type CardIinInfo } from '@/api/cardIin';
import { luhnValid } from '@/utils/cardBin';
import { CARD_ART_LIBRARY, bankIdFromName } from '@/constants/cardArtLibrary';

import { runTryAsync } from '@/utils/tryFlow';
const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface PayScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  isActive?: boolean;
  data?: any;
  action?: string | null;
  onClearAction?: () => void;
}

export default function PayScreen({
  onNavigate,
  onBack,
  isActive = true,
  data,
  action,
  onClearAction,
}: PayScreenProps) {
  const { user } = useAuth();
  // Card Art Modal State
  const [cardArtModalVisible, setCardArtModalVisible] = useState(false);
  const [cardArtMap, setCardArtMap] = useState<CardArtMap>({});
  const activeDeckCardRef = useRef<View>(null);
  const [atelierOrigin, setAtelierOrigin] = useState<OriginRect | null>(null);
  const [isCardLifted, setIsCardLifted] = useState(false);
  const openCardAtelier = () => {
    const node = activeDeckCardRef.current;
    if (!node) {
      setAtelierOrigin(null);
      setCardArtModalVisible(true);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      setAtelierOrigin(width > 0 ? { x, y, width, height } : null);
      setCardArtModalVisible(true);
    });
  };
  useEffect(() => {
    let alive = true;
    loadCardArtMap().then((m) => {
      if (alive) setCardArtMap(m);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Selected Service Billers (Electricity, Loan Repayment, Insurance)
  const [selectedBillers, setSelectedBillers] = useState<Record<string, SelectedBillerItem>>({});
  const [allBillpayHistory, setAllBillpayHistory] = useState<BillpayHistoryItem[]>([]);
  const recentBillpayHistory = React.useMemo(
    () =>
      allBillpayHistory
        .filter((item) => item.status === 'SUCCESS' || item.status === 'FAILED')
        .slice(0, 3),
    [allBillpayHistory]
  );

  const displayedRecentHistory = React.useMemo(() => {
    if (recentBillpayHistory.length > 0) {
      return recentBillpayHistory.map((item) => {
        const name = item.billerName || item.category || 'Bill Payment';
        const category = item.category || 'Bill Payment';
        const amtNum = parseFloat(String(item.amountPaid ?? item.billAmount ?? '0'));
        const amount = Number.isFinite(amtNum)
          ? `₹${amtNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          : '₹—';
        const dateShort = formatReceiptDateShort(item.paidOn, item.createdAt);
        const dateFull = formatReceiptDateTime(item.paidOn, item.createdAt);
        const isFailed = item.status === 'FAILED';
        const statusLabel =
          item.status === 'SUCCESS'
            ? 'Completed'
            : item.status === 'FAILED'
              ? 'Failed'
              : item.status === 'PENDING'
                ? 'Pending'
                : 'Refunded';
        return {
          id: item.id,
          name,
          category,
          amount,
          dateDisplay: dateShort,
          dateFull,
          isFailed,
          statusLabel,
          paymentMethod: 'UPI',
          referenceId:
            cleanTxnId(item.bbpsTxnId, item.mobileNumber) ||
            cleanTxnId(item.refId, item.mobileNumber) ||
            cleanTxnId(item.setuOrderId, item.mobileNumber) ||
            '—',
        };
      });
    }
    return [] as any[];
    // eslint-disable-next-line no-unreachable
    return PAYMENT_HISTORY_DATA.flatMap((g) => g.transactions)
      .slice(0, 3)
      .map((tx) => ({
        id: tx.id,
        name: tx.name,
        category: tx.category,
        amount: tx.amount,
        dateDisplay: tx.dateStr,
        dateFull: tx.dateStr,
        isFailed: tx.status === 'Failed',
        statusLabel: tx.status === 'Successful' ? 'Completed' : tx.status,
        paymentMethod: tx.paymentMethod || 'UPI',
        referenceId: tx.referenceId || '—',
      }));
  }, [recentBillpayHistory]);

  useEffect(() => {
    const loadRecent = () => {
      getBillpayHistory()
        .then((list) => setAllBillpayHistory(Array.isArray(list) ? list : []))
        .catch(() => { });
    };
    loadRecent();
    const unsubBillers = subscribeSelectedBillers((billers) => {
      setSelectedBillers(billers);
    });
    const unsubHistory = subscribeBillpayClosed(loadRecent);
    return () => {
      unsubBillers();
      unsubHistory();
    };
  }, []);

  useEffect(() => {
    if (isActive) {
      setAndroidNavBarDark();
    }
  }, [isActive]);

  useEffect(() => {
    if (!action) return;
    const act = action.toLowerCase();
    if (act === 'cards') {
      setIsExpanded(true);
      onClearAction?.();
    } else if (act === 'due' || act === 'dues') {
      setIsExpanded(false);
      handlePayBill();
      onClearAction?.();
    } else if (act === 'card-art' || act === 'card art') {
      handleCardArtRef.current?.();
      onClearAction?.();
    }
  }, [action]);
  const insets = useSafeAreaInsets();
  const later = useSafeTimeout();
  const { width: appWidth, height: appHeight } = useWindowDimensions();
  const isTablet = Math.min(appWidth, appHeight) >= 560;
  const isCompactTabletHeight = isTablet && appHeight < 860;
  const tScale = isTablet
    ? (isCompactTabletHeight
      ? Math.min(1.38, Math.max(1.25, Math.min(appWidth, appHeight) / 560))
      : Math.min(1.55, Math.max(1.35, Math.min(appWidth, appHeight) / 520)))
    : 1;
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 24) + 6;

  const { cards: globalCards, removeCard: removeGlobalCard, updateCard: updateGlobalCard } = useCards();

  const resolvedUserName =
    user?.name && user.name.trim()
      ? user.name.trim().toUpperCase()
      : undefined;

  const [cardSort, setCardSort] = useState<CardSort>('due');
  const [sortSheetVisible, setSortSheetVisible] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(CARD_SORT_KEY)
      .then((v) => {
        if (v && CARD_SORT_OPTIONS.some((o) => o.id === v)) setCardSort(v as CardSort);
      })
      .catch(() => { });
  }, []);

  const unsortedCards: CardItem[] = globalCards.map((c) => {
    const cleanCardholder =
      c.cardholder && c.cardholder.trim() && c.cardholder.trim().toUpperCase() !== 'CIKKA MEMBER'
        ? c.cardholder.trim().toUpperCase()
        : resolvedUserName || c.cardholder;
    return {
      id: c.id,
      artId: c.artId,
      name: c.name,
      last4: c.last4,
      cardholder: cleanCardholder,
      registeredNumber: user?.phone || undefined,
      dueText: c.dueText,
      balance: c.balance || c.dueAmount || '₹0.00',
      dueAmount: c.dueAmount || c.balance || '₹0.00',
      minDue: c.minDue,
      dueDate: c.dueDate,
      dueDay: c.dueDay,
      dueMonthIdx: c.dueMonthIdx,
      dueYear: c.dueYear,
      billNumber: c.billNumber,
      gradient: c.gradient,
      network: c.network,
      source: c,
    };
  });
  // Default: nearest due date first, then the highest amount due (user can change it via Sort).
  const cards: CardItem[] = React.useMemo(
    () => sortPayCards(unsortedCards, cardSort),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [globalCards, cardSort, resolvedUserName, user?.phone]
  );

  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [isDeckDragging, setIsDeckDragging] = useState(false);
  const expandProgress = useState(() => new Animated.Value(0))[0];
  const scrollOffsetYRef = useRef(0);

  useEffect(() => {
    if (!isExpanded) {
      setIsCardFlipped(false);
    }
    Animated.spring(expandProgress, {
      toValue: isExpanded ? 1 : 0,
      damping: 20,
      stiffness: 190,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [isExpanded]);

  const [isAtTop, setIsAtTop] = useState(true);
  const isAtTopRef = useRef(true);

  const handleToggleExpand = () => {
    if (!isAtTopRef.current && !isExpandedRef.current) return;
    setIsExpanded((prev) => !prev);
  };

  // Dedicated Payment History Subpage Modal State
  const [paymentHistoryVisible, setPaymentHistoryVisible] = useState(false);

  // Recent History Receipt Popup State
  const [selectedTx, setSelectedTx] = useState<any | null>(null);
  const [sharingReceipt, setSharingReceipt] = useState(false);
  const receiptShotRef = useRef<any>(null);

  const handleShareReceipt = async (tx: any) => {
    if (sharingReceipt || !tx) return;
    setSharingReceipt(true);
    return await runTryAsync(async () => {
      if (receiptShotRef.current) {
        const uri = await captureRef(receiptShotRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: `${tx.amount} of ${tx.name} bill has been paid`,
            UTI: 'public.png',
          });
          return;
        }
      }
      await Share.share({
        message: `${tx.amount} of ${tx.name} bill has been paid\n\nTransaction ID: ${tx.referenceId}\nDate & Time: ${tx.dateStr}\nCategory: ${tx.category}\nPayment Method: ${tx.paymentMethod}\nStatus: ${tx.status}`,
        title: `Cikka Receipt - ${tx.name}`,
      });
    }, async (_err) => {
      try {
        await Share.share({
          message: `${tx.amount} of ${tx.name} bill has been paid\n\nTransaction ID: ${tx.referenceId}\nDate & Time: ${tx.dateStr}`,
          title: `Cikka Receipt - ${tx.name}`,
        });
      } catch (_) { }
    }, async () => {
      setSharingReceipt(false);
    });
  };

  // Card Removal Blurred Confirmation Popup State
  const [cardToRemove, setCardToRemove] = useState<CardItem | null>(null);

  const prevCardIdsRef = useRef<string[]>(cards.map((c) => c.id));
  useEffect(() => {
    const prev = prevCardIdsRef.current;
    const added = cards.findIndex((c) => !prev.includes(c.id));
    if (cards.length > prev.length && added >= 0) {
      // New card added: focus it wherever the current sort places it.
      setCurrentCardIdx(added);
    } else if (currentCardIdx >= cards.length && cards.length > 0) {
      setCurrentCardIdx(cards.length - 1);
    }
    prevCardIdsRef.current = cards.map((c) => c.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.length]);

  const applyCardSort = (mode: CardSort) => {
    setSortSheetVisible(false);
    if (mode === cardSort) return;
    setCardSort(mode);
    setCurrentCardIdx(0);
    AsyncStorage.setItem(CARD_SORT_KEY, mode).catch(() => { });
  };

  // Scroll to history when requested
  useEffect(() => {
    if (data?.scrollTo === 'history' || data?.tab === 'history') {
      later(() => {
        mainScrollViewRef.current?.scrollToEnd({ animated: true });
      }, 350);
    }
  }, [data]);

  const mainScrollViewRef = useRef<ScrollView>(null);
  const isFirstRender = useRef(true);
  const prevActiveRef = useRef(isActive);

  // Choreographed Entrance Animation matching HTML:
  // blackSection: 0.44s cubic-bezier(0.16, 1, 0.3, 1), translateY -18->0, opacity 0->1
  // whiteSheet: delay 0.06s, 0.52s cubic-bezier(0.16, 1, 0.3, 1), translateY 24->0, opacity 0->1
  // deckWrapper: delay 0.10s, 0.56s cubic-bezier(0.16, 1, 0.3, 1), translateY 20->0, scale 0.94->1, opacity 0->1
  // Fast instant display — zero latency switching
  const headerAnim = useState(() => new Animated.Value(1))[0];
  const sheetAnim = useState(() => new Animated.Value(1))[0];
  const deckAnim = useState(() => new Animated.Value(1))[0];
  const item1Anim = useState(() => new Animated.Value(1))[0];
  const item2Anim = useState(() => new Animated.Value(1))[0];
  const item3Anim = useState(() => new Animated.Value(1))[0];
  const item4Anim = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (prevActiveRef.current && !isActive) {
      setIsExpanded(false);
      setIsCardFlipped(false);
    }
    prevActiveRef.current = isActive;

    headerAnim.setValue(1);
    sheetAnim.setValue(1);
    deckAnim.setValue(1);
    item1Anim.setValue(1);
    item2Anim.setValue(1);
    item3Anim.setValue(1);
    item4Anim.setValue(1);
  }, [isActive]);

  const headerOpacity = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });
  const headerTranslateY = headerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-18, 0],
  });
  const headerScale = 1;

  const deckOpacity = deckAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });
  const deckTranslateY = deckAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [22, 0],
  });
  const deckScale = deckAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });

  const sheetOpacity = 1; // Solid white canvas remains visible to prevent black screen!
  const sheetTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  // Deep link focus (cikka://pay/bill/{id}[?boost=golden_hour]): select the card whose id or server card key matches.
  useEffect(() => {
    const focus = peekPendingPayFocus();
    if (!focus || cards.length === 0) return;
    const ref = String(focus.cardRef).toLowerCase();
    const idx = cards.findIndex((c: any) => {
      const key = (cardKeyForCard(c) || '').toLowerCase();
      return String(c.id).toLowerCase() === ref || (key && key === ref);
    });
    clearPendingPayFocus();
    if (idx >= 0) setCurrentCardIdx(idx);
  }, [cards, data]);

  const currentCard = cards[currentCardIdx];
  const currentGlobalCard = globalCards.find((g) => g.id === currentCard?.id);
  const currentLastPaidAmount = React.useMemo(() => {
    const localAmt = currentGlobalCard?.lastPaidAmount;
    const localAt = currentGlobalCard?.localPaidAt || currentGlobalCard?.lastPaidAt;
    const localTs = localAt ? new Date(localAt).getTime() : 0;

    let historyAmt = 0;
    let historyTs = 0;
    if (currentCard && allBillpayHistory.length > 0) {
      const cleanLast4 = String(currentCard.last4 || '').replace(/\D/g, '').slice(-4);
      const cleanBank = String(currentGlobalCard?.bankName || currentCard.name || '').toLowerCase().trim();
      const bankToken = cleanBank.split(/\s+/)[0] || '';
      const sameBankCardCount =
        bankToken.length >= 3
          ? globalCards.filter((g) =>
              String(g.bankName || g.name || '').toLowerCase().includes(bankToken)
            ).length
          : 0;

      for (const item of allBillpayHistory) {
        if (item.status !== 'SUCCESS') continue;
        const cat = String(item.category || '').toLowerCase();
        if (cat && !/credit|card/.test(cat)) continue;
        const hay = `${item.billerName || ''} ${item.refId || ''} ${item.paidVia || ''} ${item.mobileNumber || ''}`.toLowerCase();
        const last4Match = Boolean(cleanLast4 && hay.includes(cleanLast4));
        const bankMatch =
          !last4Match &&
          sameBankCardCount === 1 &&
          bankToken.length >= 3 &&
          String(item.billerName || '').toLowerCase().includes(bankToken);
        if (!last4Match && !bankMatch) continue;
        const amt = parseFloat(String(item.amountPaid ?? '0').replace(/[₹,\s]/g, ''));
        if (!Number.isFinite(amt) || amt <= 0) continue;
        const ts = new Date(item.paidOn || item.createdAt || 0).getTime() || 0;
        if (ts >= historyTs) {
          historyTs = ts;
          historyAmt = amt;
        }
      }
    }
    if (typeof localAmt === 'number' && localAmt > 0 && localTs >= historyTs) {
      return localAmt;
    }
    if (historyAmt > 0) return historyAmt;
    return typeof localAmt === 'number' && localAmt > 0 ? localAmt : undefined;
  }, [currentCard, currentGlobalCard, globalCards, allBillpayHistory]);
  // Card Art is unlocked by a real Razorpay token, or (TEMPORARY) by a Card Art test card.
  const isCurrentCardSaved = isCardTokenized(currentGlobalCard) || !!currentGlobalCard?.testCardArt || !!currentGlobalCard?.artUnlocked;

  // ── Save Card for 1-Tap Payments (Razorpay tokenisation) & Card Art ──
  const [saveSheetVisible, setSaveSheetVisible] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const tokenizeCardRef = useRef<{ id: string; last4: string } | null>(null);
  const [variantSheetVisible, setVariantSheetVisible] = useState(false);
  /** 'pick' = first-time variant list; 'customize' = applied art + custom design. */
  const [variantMode, setVariantMode] = useState<'pick' | 'customize'>('pick');
  /** TEMPORARY: test card entered in Add Art, waiting for the user to pick a variant. */
  const [pendingTestCard, setPendingTestCard] = useState<TestCardArt | null>(null);
  /** IIN lookup result for the card being unlocked (null = unavailable / not looked up). Drives network + variant list. */
  const [cardIin, setCardIinState] = useState<CardIinInfo | null>(null);
  const cardIinRef = useRef<CardIinInfo | null>(null);
  const cardIinSuggestions = React.useMemo(() => (cardIin?.suggestions || []).map((s) => s.artId), [cardIin]);
  const setCardIin = (v: CardIinInfo | null) => {
    cardIinRef.current = v;
    setCardIinState(v);
  };
  const currentHasArt = !!currentGlobalCard?.artId || !!(currentCard && cardArtMap[currentCard.id]);
  // The first card added in onboarding has no art yet: its Card Art button shows a "1" until the user picks one.
  const artHintStorageKey = user?.id ? 'first_card_art_hint:' + user.id : null;
  const [firstCardArtHint, setFirstCardArtHint] = useState<string | null>(null);
  useEffect(() => {
    if (!artHintStorageKey) return;
    let alive = true;
    AsyncStorage.getItem(artHintStorageKey).then((v) => { if (alive) setFirstCardArtHint(v || null); }).catch(() => {});
    return () => { alive = false; };
  }, [artHintStorageKey, cards.length]);
  const currentCardKey = currentCard ? `${String((currentGlobalCard as any)?.bankName || currentCard.name || '').toLowerCase().trim()}:${String(currentCard.last4 || '').slice(-4)}` : '';
  const showFirstCardArtBadge = !!firstCardArtHint && firstCardArtHint === currentCardKey && !currentHasArt;
  useEffect(() => {
    // Art picked for that card: the hint is done for good.
    if (artHintStorageKey && firstCardArtHint && firstCardArtHint === currentCardKey && currentHasArt) {
      AsyncStorage.removeItem(artHintStorageKey).catch(() => {});
      setFirstCardArtHint(null);
    }
  }, [artHintStorageKey, firstCardArtHint, currentCardKey, currentHasArt]);
  const cardFormBridgeRef = useRef<RazorpayCustomBridgeHandle>(null);
  const [cardFormOpen, setCardFormOpen] = useState(false);
  // The card form sits inside this screen, so hide the floating tab nav while it is open.
  const { setForceHideNav } = useNavScrollHandlers();
  useEffect(() => () => setForceHideNav(false), [setForceHideNav]);
  // A tapped (expanded) card or card-art modal/form hides the bottom nav; it slides back when closed.
  const isExpandedRef = useRef(isExpanded);
  isExpandedRef.current = isExpanded;
  useEffect(() => {
    setForceHideNav(
      (isExpanded || cardArtModalVisible || cardFormOpen || saveSheetVisible || variantSheetVisible) &&
        isActive !== false
    );
  }, [isExpanded, cardArtModalVisible, cardFormOpen, saveSheetVisible, variantSheetVisible, isActive, setForceHideNav]);
  const [rzpKeyId, setRzpKeyId] = useState<string>(process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '');
  /** Razorpay key: fetched up front, and again on demand if that first fetch failed (offline / backend slow). */
  const fetchRzpKey = React.useCallback(async (): Promise<string> => {
    try {
      const res = await apiRequest<{ key_id?: string; data?: { keyId?: string } }>('/payment/config');
      return res?.key_id || res?.data?.keyId || '';
    } catch {
      return '';
    }
  }, []);
  useEffect(() => {
    if (rzpKeyId) return;
    let alive = true;
    fetchRzpKey().then((key) => {
      if (alive && key) setRzpKeyId(key);
    });
    return () => {
      alive = false;
    };
  }, [rzpKeyId, fetchRzpKey]);
  /** Waits (up to ~4s) for the card form bridge to mount after the key arrives. */
  const waitForCardForm = async (): Promise<boolean> => {
    for (let i = 0; i < 40; i++) {
      if (cardFormBridgeRef.current) return true;
      await new Promise((res) => setTimeout(res, 100));
    }
    return !!cardFormBridgeRef.current;
  };

  const openSaveCardSheet = () => {
    setSaveError(null);
    setSaveSheetVisible(true);
  };

  /** Card Art: locked until the card is saved with Razorpay (we need its network to match designs). */
  const handleCardArt = () => {
    if (!currentCard) return;
    if (!isCurrentCardSaved) return openSaveCardSheet();
    setPendingTestCard(null);
    setCardIin(null);
    // Art already applied: go straight to the customise studio (bank design + custom design).
    if (currentHasArt) return openCardAtelier();
    setVariantMode('pick');
    setVariantSheetVisible(true);
  };
  const handleCardArtRef = useRef(handleCardArt);
  handleCardArtRef.current = handleCardArt;

  /** Card Art unlock: no payment, no bank page. Only first 6 + last 4 digits go to our server. */
  const ART_UNLOCK_ERRORS: Record<string, string> = {
    BILL_NOT_VERIFIED: 'Fetch this card\u2019s bill once first, then unlock Card Art.',
    BIN_MISMATCH: 'This number does not match the card you unlocked earlier.',
    NOT_CREDIT_CARD: 'Card Art is available for credit cards only.',
    BANK_MISMATCH: 'This number does not belong to the bank of this card.',
    BANK_UNSUPPORTED: 'Card Art is not available for this bank yet.',
    IIN_NOT_FOUND: 'We could not recognise this card number.',
    IIN_UNAVAILABLE: 'Card lookup is unavailable right now. Please try again.',
  };
  const handleSaveCardContinue = async (cardNumber: string) => {
    if (!currentCard) return;
    const digits = String(cardNumber || '').replace(/\D/g, '');
    const last4 = String(currentCard.last4 || '').replace(/\D/g, '').slice(-4);
    setSaveError(null);
    if (digits.length < 13 || !luhnValid(digits)) return setSaveError('Enter a valid card number.');
    if (digits.slice(-4) !== last4) return setSaveError(`This number does not end in ${last4}.`);
    setSaveBusy(true);
    const bin6 = digits.slice(0, 8);
    const res = await verifyArtUnlock(bin6, digits.slice(-4)); // the full number is dropped right after this line
    if (!res.ok) {
      setSaveBusy(false);
      return setSaveError(ART_UNLOCK_ERRORS[res.code] || 'Could not unlock Card Art. Please try again.');
    }
    const info = await lookupCardIin(bin6);
    setSaveBusy(false);
    tokenizeCardRef.current = { id: currentCard.id, last4 };
    artTicketRef.current = res.ticket;
    setCardIin(info.status === 'ok' ? info.info : null);
    const net = toAppNetwork(res.network);
    await updateGlobalCard(currentCard.id, { artUnlocked: true, ...(net ? { network: net, tokenNetwork: net.toUpperCase() } : {}) });
    syncCardNetwork(currentCard.id, net);
    setSaveSheetVisible(false);
    setVariantMode('pick');
    setVariantSheetVisible(true);
  };
  const artTicketRef = useRef<string | null>(null);

  const handleTokenizeSuccess = async (result: { rawResponse?: any }) => {
    const target = tokenizeCardRef.current;
    setForceHideNav(isExpandedRef.current);
    const card = result?.rawResponse?.card;
    if (!target || !card?.tokenId) return;
    const net = normalizeCardNetwork(card.cardNetwork);
    // The IIN lookup (first 6 digits) is the primary source of the real network; Razorpay's token is the fallback.
    const iinNet = toAppNetwork(cardIinRef.current?.network);
    const deckNetwork = (iinNet || (['VISA', 'MASTERCARD', 'RUPAY', 'AMEX'].includes(net) ? net.toLowerCase() : undefined)) as
      | 'visa' | 'mastercard' | 'rupay' | 'amex' | undefined;
    await updateGlobalCard(target.id, {
      razorpayTokenId: card.tokenId,
      tokenNetwork: net,
      ...(deckNetwork ? { network: deckNetwork } : {}),
    });
    syncCardNetwork(target.id, iinNet); // server copy; only when the IIN lookup knew the network
    // Card Art unlocks immediately: show the matching Bank + Network designs.
    setVariantMode('pick');
    setVariantSheetVisible(true);
  };

  const handleTokenizeFailure = (message: string) => {
    setForceHideNav(isExpandedRef.current);
    setSaveError(message || 'Card could not be saved. Please try again.');
    setSaveSheetVisible(true);
  };

  /** A bank design replaces any custom (atelier) colours on that card. */
  const clearCustomArt = (cardId: string) => {
    setCardArtMap((prev) => {
      if (!prev[cardId]) return prev;
      const next = { ...prev };
      delete next[cardId];
      saveCardArtMap(next);
      return next;
    });
  };

  /** Picked an exact card variant: apply it to the 3D card (replaces any custom colours). */
  const handleAddCardVariant = async (artId: string) => {
    if (!currentCard) return;
    const pending = pendingTestCard;
    const iin = cardIinRef.current;
    if (iin?.iin) recordVariantChoice(iin.iin, artId, artTicketRef.current || undefined); // fire-and-forget
    await updateGlobalCard(currentCard.id, pending ? { artId, testCardArt: true } : { artId });
    clearCustomArt(currentCard.id);
    setVariantSheetVisible(false);
    setPendingTestCard(null);
    // Card lands in its current look, then the chosen design is applied in the popup.
    setArtReveal({
      bankName: pending?.bankName || currentGlobalCard?.bankName || currentCard.name,
      artId,
      last4: currentCard.last4,
      cardholder: currentCard.cardholder,
      gradient: currentCard.gradient,
      network: currentCard.network,
    });
    setCardIin(null);
  };

  // TEMPORARY (no BIN/IIN lookup yet): a Card Art test card skips tokenisation and applies its
  // design straight away, shown with the wallet reveal animation.
  const [artReveal, setArtReveal] = useState<{
    bankName?: string;
    artId: string;
    last4?: string;
    cardholder?: string;
    gradient?: readonly string[];
    network?: string;
  } | null>(null);
  const handleTestCardArt = async (testCard: TestCardArt, iin: CardIinInfo | null = null) => {
    const target = tokenizeCardRef.current;
    setForceHideNav(isExpandedRef.current);
    if (!target) return;
    setCardIin(iin);
    // Unlock Card Art for this card (and store its real network when the IIN lookup knows it), then
    // let the user choose from the variants for it.
    const iinNet = toAppNetwork(iin?.network);
    await updateGlobalCard(target.id, {
      testCardArt: true,
      ...(iinNet ? { network: iinNet, tokenNetwork: iinNet.toUpperCase() } : {}),
    });
    syncCardNetwork(target.id, iinNet);
    setPendingTestCard(testCard);
    setVariantMode('pick');
    setVariantSheetVisible(true);
  };

  // Upcoming Quick-Pay: the card with dues that is due soonest (known due dates first, then the largest amount).
  const quickPayCard = React.useMemo(() => {
    const withDues = cards
      .map((c) => ({ card: c, due: getCardDueStatus(c) }))
      .filter((x) => x.due.hasDues);
    withDues.sort((a, b) => {
      const da = a.due.daysRemaining ?? Number.POSITIVE_INFINITY;
      const db = b.due.daysRemaining ?? Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return b.due.amount - a.due.amount;
    });
    const first = withDues[0];
    if (!first) return null;
    // Home summary: everything due across all cards, anchored on the earliest due date.
    const total = withDues.reduce((sum, x) => sum + x.due.amount, 0);
    const c: any = first.card;
    let dateText = '';
    if (typeof c.dueDay === 'number' && typeof c.dueMonthIdx === 'number') {
      const d = c.dueDay;
      const suffix = d % 100 >= 11 && d % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[d % 10] || 'th';
      const month = new Date(2000, c.dueMonthIdx, 1).toLocaleDateString('en-GB', { month: 'long' });
      dateText = `${d}${suffix} ${month}`;
    }
    return { ...first, total, count: withDues.length, dateText };
  }, [cards]);

  const handlePayBill = async (target: CardItem | undefined = currentCard) => {
    const payCard = target;
    if (!payCard) return;
    const rawGlobal = globalCards.find((g) => g.id === payCard.id);

    let phoneToUse = (user?.phone || '').replace(/\D/g, '').slice(-10);
    if (!phoneToUse) {
      try {
        const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.phone) {
            phoneToUse = String(parsed.phone).replace(/\D/g, '').slice(-10);
          }
        }
      } catch { }
    }

    const cleanLast4 = String(payCard.last4 || '').replace(/\D/g, '').slice(-4);
    const bankMeta = getBillerForBank(String(rawGlobal?.bankType || payCard.id || payCard.name));

    onNavigate?.('bill-pay', {
      category: 'Credit Card',
      title: payCard.name,
      cardId: payCard.id,
      billerId: bankMeta.billerId,
      mobileNumber: phoneToUse,
      last4: cleanLast4,
      targetBankName: payCard.name,
      autoFetchToQR: 'true',
    });
  };

  const serviceMap = React.useMemo(() => {
    const map: Record<string, PayServiceItem> = {};
    PAY_SERVICES_CATALOG.forEach((item) => {
      map[item.id] = item;
    });
    return map;
  }, []);

  const SERVICE_ROUTE_MAP: Record<string, string> = {
    'Mobile Recharge': 'mobile-recharge',
    'Mobile Postpaid': 'mobile-recharge',
    'Electricity': 'electricity',
    'Torrent Power': 'electricity',
    'DTH': 'dth',
    'Broadband': 'cikka-pay-service',
    'Cable TV': 'cable-tv',
    'Water': 'water',
    'Piped Gas': 'piped-gas',
    'Book Cylinder': 'book-cylinder',
    'Credit Card': 'cikka-pay-service',
    'Loan Repayment': 'loan-repayment',
    'Insurance': 'insurance',
    'Recurring Deposit': 'cikka-pay-service',
    'FASTag': 'fastag',
    'Metro': 'cikka-pay-service',
    'Metro Card': 'cikka-pay-service',
    'EV Charging': 'cikka-pay-service',
    'Municipal Taxes': 'taxes',
    'Taxes': 'taxes',
    'Housing Society': 'cikka-pay-service',
    'Traffic Challan': 'cikka-pay-service',
    'GST Payment': 'gst-payment',
    'Education Fees': 'cikka-pay-service',
    'Clubs': 'cikka-pay-service',
    'Hospital': 'cikka-pay-service',
    'Subscription': 'cikka-pay-service',
    'Amazon Prime': 'cikka-pay-service',
    'Jio Hotstar': 'cikka-pay-service',
    'Sony Liv': 'cikka-pay-service',
    'Zee 5': 'cikka-pay-service',
  };

  const handleServicePress = (
    serviceName: string,
    serviceRoute?: string,
    setuCategory?: string,
    billerId?: string,
    targetBillerName?: string
  ) => {
    const catalogItem = PAY_SERVICES_CATALOG.find(
      (s) => s.name.toLowerCase() === serviceName.toLowerCase() || s.id === serviceName.toLowerCase()
    );
    const route = serviceRoute || catalogItem?.route || SERVICE_ROUTE_MAP[serviceName] || 'cikka-pay-service';
    const category = setuCategory || catalogItem?.setuCategory || serviceName;
    const title = catalogItem?.name || serviceName;
    const resolvedBillerId = billerId || catalogItem?.billerId;
    const resolvedTargetName =
      targetBillerName ||
      (title.toLowerCase() !== category.toLowerCase() &&
        title.toLowerCase() !== 'electricity bill' &&
        title.toLowerCase() !== 'insurance premium' &&
        title.toLowerCase() !== 'fastag recharge'
        ? title
        : undefined);

    onNavigate?.(route, {
      category,
      title,
      serviceId: catalogItem?.id,
      billerId: resolvedBillerId,
      targetBankName: resolvedTargetName,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={mainScrollViewRef}
        scrollEnabled={!isDeckDragging && !isExpanded}
        keyboardShouldPersistTaps="handled"
        style={styles.mainScrollView}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
        bounces={!isExpanded}
        overScrollMode={isExpanded ? 'never' : 'auto'}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          scrollOffsetYRef.current = y;
          const nextAtTop = y <= 12;
          if (nextAtTop !== isAtTopRef.current) {
            isAtTopRef.current = nextAtTop;
            setIsAtTop(nextAtTop);
          }
        }}
      >
        {/* ── 1. UPPER BLACK STAGE (Height adjusted to shift white sheet further upwards) ── */}
        <Animated.View
          style={[
            styles.blackSection,
            isTablet && { paddingHorizontal: 36 },
            {
              paddingTop: topPadding,
              height: Math.round(245 * tScale) + topPadding,
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }],
            },
          ]}
        >
          {/* Seamless ambient purple glow matching HomeScreen & luxury fintech palette */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#09090B',
                overflow: 'hidden',
                ...(Platform.OS === 'web'
                  ? {
                    backgroundImage:
                      'radial-gradient(ellipse 105% 90% at 52% 5%, rgba(40, 24, 61, 0.78) 0%, rgba(33, 22, 49, 0.68) 30%, rgba(27, 20, 39, 0.42) 55%, rgba(9, 9, 11, 0.12) 78%, rgba(9, 9, 11, 0) 100%)',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: '100% 100%',
                  }
                  : {}),
              } as any,
            ]}
            pointerEvents="none"
          >
            {Platform.OS !== 'web' && (
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs>
                  <RadialGradient
                    id="payAmbientPurpleGlow"
                    cx="52%"
                    cy="5%"
                    rx="105%"
                    ry="90%"
                    r="105%"
                    fx="52%"
                    fy="5%"
                  >
                    <Stop offset="0%" stopColor="#28183D" stopOpacity={0.78} />
                    <Stop offset="30%" stopColor="#211631" stopOpacity={0.68} />
                    <Stop offset="55%" stopColor="#1B1427" stopOpacity={0.42} />
                    <Stop offset="78%" stopColor="#09090B" stopOpacity={0.12} />
                    <Stop offset="100%" stopColor="#09090B" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#payAmbientPurpleGlow)" />
              </Svg>
            )}
          </View>

          {/* Top Header Row with entrance animation */}
          <Animated.View
            style={[
              styles.headerRow,
              isTablet && { paddingTop: Math.round(12 * tScale) },
              {
                opacity: headerOpacity,
                transform: [
                  { translateY: headerTranslateY },
                  { scale: headerScale },
                ],
              },
            ]}
          >
            <View style={styles.headerLeft}>
              <View style={[styles.titleRow, isTablet && { gap: Math.round(8 * tScale) }]}>
                <Text style={[styles.headerTitleText, isTablet && { fontSize: Math.round(26 * tScale) }]}>Cikka Pay</Text>
              </View>
              <Text style={[styles.cardsCountText, isTablet && { fontSize: Math.round(13.5 * tScale), marginTop: 4 }]}>
                Your Cards ({cards.length})
              </Text>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={[
                  styles.addCardBtn,
                  isTablet && {
                    height: Math.round(38 * tScale),
                    paddingHorizontal: Math.round(16 * tScale),
                    borderRadius: Math.round(19 * tScale),
                    gap: Math.round(6 * tScale),
                  },
                ]}
                activeOpacity={0.85}
                onPress={() => onNavigate?.('add-card')}
              >
                <Svg
                  width={isTablet ? Math.round(14 * tScale) : 14}
                  height={isTablet ? Math.round(14 * tScale) : 14}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#000000"
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Line x1="12" y1="5" x2="12" y2="19" />
                  <Line x1="5" y1="12" x2="19" y2="12" />
                </Svg>
                <Text style={[styles.addCardBtnText, isTablet && { fontSize: Math.round(14 * tScale) }]}>Add</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* ── 2. 3D HORIZONTAL ARC CAROUSEL DECK (Overlaps bottom boundary) ── */}
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.deckAnimatedWrapper,
              isTablet && {
                left: -36,
                right: -36,
                bottom: -Math.round(56 * tScale),
                height: Math.round(164 * tScale),
              },
              {
                opacity: deckOpacity,
                transform: [
                  { translateY: deckTranslateY },
                  { scale: deckScale },
                ],
              },
            ]}
          >
            <CikkaPayDeck3D
              cards={cards}
              currentIndex={currentCardIdx}
              onCardChange={setCurrentCardIdx}
              isExpanded={isExpanded}
              isFlipped={isCardFlipped}
              defaultRegisteredNumber={user?.phone || ''}
              onToggleExpand={handleToggleExpand}
              artMap={cardArtMap}
              activeCardRef={activeDeckCardRef}
              hideActiveCard={isCardLifted}
              onDragStart={() => setIsDeckDragging(true)}
              onDragEnd={() => setIsDeckDragging(false)}
            />
          </Animated.View>
        </Animated.View>

        {/* ── 3. LOWER WHITE SHEET (Curved 36px Canvas) ── */}
        <Animated.View
          style={[
            styles.whiteSheet,
            { minHeight: Math.round(appHeight * 0.65) },
            isTablet && {
              borderTopLeftRadius: Math.min(60, Math.round(50 * tScale)),
              borderTopRightRadius: Math.min(60, Math.round(50 * tScale)),
            },
            {
              opacity: sheetOpacity,
              transform: [
                { translateY: sheetTranslateY },
              ],
            },
          ]}
        >
          <View
            style={[
              styles.sheetContent,
              isTablet && {
                paddingHorizontal: 36,
                paddingTop: Math.round(82 * tScale),
              },
              { paddingBottom: Math.max(insets.bottom + (isTablet ? 190 : 155), isTablet ? 230 : 195) },
            ]}
          >
            {/* ── EXPANDED CARD FLIGHT CONTROLS (Slides up from downwards) ── */}
            <Animated.View
              pointerEvents={isExpanded ? 'auto' : 'none'}
              style={[
                styles.expandedContainer,
                isTablet && {
                  top: Math.round(212 * tScale),
                  left: 36,
                  right: 36,
                },
                {
                  opacity: expandProgress.interpolate({
                    inputRange: [0, 0.2, 0.7],
                    outputRange: [0, 0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      translateY: expandProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [44, 0],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            >
              <CikkaPayFlightControls
                onPayBill={() => handlePayBill()}
                onViewDetails={() => setIsCardFlipped((prev) => !prev)}
                onStatement={() =>
                  onNavigate?.('card-statements', {
                    cardId: currentCard?.id || '',
                    bankName: currentCard?.name || '',
                    last4: currentCard?.last4 || '',
                    dueText: currentCard?.dueText || '',
                    dueAmount: currentCard?.dueAmount || '₹0.00',
                    network: currentCard?.network || 'visa',
                  })
                }
                onCardArt={handleCardArt}
                cardArtLabel={currentHasArt ? 'Customize Art' : 'Add Card Art'}
                cardArtBadge={showFirstCardArtBadge ? '1' : undefined}
                canRemoveCard={cards.length > 1}
                onRemoveCard={cards.length > 1 ? () => setCardToRemove(currentCard) : undefined}
                onClose={() => setIsExpanded(false)}
                progressAnim={expandProgress}
                totalDue={currentCard?.dueAmount || currentCard?.balance || '₹0.00'}
                minDue={currentCard?.minDue || '₹0.00'}
                billNumber={currentCard?.billNumber}
                last4={currentCard?.last4}
                fetchCard={currentGlobalCard}
                lastPaidAmount={currentLastPaidAmount}
              />
            </Animated.View>

            {/* ── DEFAULT CIKKA PAY SECTIONS CASCADE ── */}
            <Animated.View
              pointerEvents={isExpanded ? 'none' : 'auto'}
              style={[
                styles.defaultContentWrap,
                isTablet && { gap: Math.round(16 * tScale) },
                {
                  opacity: expandProgress.interpolate({
                    inputRange: [0, 0.35],
                    outputRange: [1, 0],
                    extrapolate: 'clamp',
                  }),
                },
              ]}
            >
              {/* Refined Luxury Helper Instruction (Matches Image 1) */}
              <View style={styles.instructionWrap}>
                <Text style={[styles.instructionText, isTablet && { fontSize: Math.round(13 * tScale) }]}>
                  Tap on a card for detail &amp; action
                </Text>
                {cards.length > 1 ? (
                  <TouchableOpacity
                    style={styles.sortPill}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    activeOpacity={0.8}
                    onPress={() => setSortSheetVisible(true)}
                    accessibilityRole="button"
                    accessibilityLabel={`Sort cards, currently ${CARD_SORT_OPTIONS.find((o) => o.id === cardSort)?.label}`}
                  >
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M4 8h16M16 4l4 4-4 4" />
                      <Path d="M20 16H4M8 12l-4 4 4 4" />
                    </Svg>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Upcoming Quick-Pay: the card due soonest (hidden when nothing is due) */}
              {quickPayCard && (
                <Animated.View
                  style={[
                    styles.quickPayCard,
                    isTablet && { borderRadius: Math.round(20 * tScale) },
                    {
                      opacity: item1Anim,
                      transform: [
                        {
                          translateY: item1Anim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [14, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.quickPayInner,
                      isTablet && {
                        paddingHorizontal: Math.round(18 * tScale),
                        paddingVertical: Math.round(14 * tScale),
                      },
                    ]}
                    activeOpacity={0.88}
                    onPress={() => handlePayBill(quickPayCard.card)}
                  >
                    <View style={styles.quickPayLeft}>
                      <Text style={[styles.quickPayTag, isTablet && { fontSize: Math.round(10.5 * tScale) }]}>
                        {quickPayCard.due.label ? `${quickPayCard.due.label.charAt(0).toUpperCase()}${quickPayCard.due.label.slice(1)}` : 'Due upcoming'}{quickPayCard.dateText ? ` (${quickPayCard.dateText})` : ''}
                      </Text>
                      <View style={[styles.quickPayAmountRow, isTablet && { gap: Math.round(8 * tScale) }]}>
                        <Text style={[styles.quickPayAmount, isTablet && { fontSize: Math.round(19 * tScale) }]}>{quickPayCard.count > 1 ? `₹${quickPayCard.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : (quickPayCard.card.dueAmount || quickPayCard.card.balance)}</Text>
                        <Text style={[styles.quickPayBankName, isTablet && { fontSize: Math.round(12.5 * tScale) }]}>{quickPayCard.count > 1 ? `${quickPayCard.count} dues · earliest ${quickPayCard.card.name} •••• ${quickPayCard.card.last4}` : `${quickPayCard.card.name} •••• ${quickPayCard.card.last4}`}</Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.quickPayNowBtn,
                        isTablet && {
                          height: Math.round(36 * tScale),
                          paddingHorizontal: Math.round(16 * tScale),
                          borderRadius: Math.round(18 * tScale),
                          gap: Math.round(5 * tScale),
                        },
                      ]}
                      pointerEvents="none"
                    >
                      <Text style={[styles.quickPayNowBtnText, isTablet && { fontSize: Math.round(13 * tScale) }]}>Pay Now</Text>
                      <Svg
                        width={isTablet ? Math.round(12 * tScale) : 12}
                        height={isTablet ? Math.round(12 * tScale) : 12}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={2.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              )}

              {/* ── 1. SERVICES (Electricity, Loan Repayment, Insurance) ── */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  isTablet && { gap: Math.round(10 * tScale), marginTop: Math.round(14 * tScale) },
                  {
                    opacity: item2Anim,
                    transform: [
                      {
                        translateY: item2Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.segmentHeaderRow}>
                  <Text style={[styles.segmentHeading, isTablet && { fontSize: Math.round(12 * tScale) }]}>SERVICES</Text>
                </View>
                <View style={[styles.grid4, isTablet && { rowGap: Math.round(14 * tScale) }]}>
                  {['electricity', 'loan-repayment', 'insurance', 'fastag', 'mobile-recharge']
                    .map((id) => {
                      const item = serviceMap[id];
                      if (!item) return null;
                      const selBiller = selectedBillers[id];
                      return (
                        <React.Fragment key={id}>
                          {selBiller && (() => {
                            // 1. Prefer local known-brand asset (never shows CI coin)
                            const localLogo = getExactBillerLogo(selBiller.name);
                            // 2. Known biller domain logo as fallback if captured logoUrl is missing or fails
                            const domainLogoUrl = !localLogo
                              ? getBillerFallbackLogoUrl(selBiller.name)
                              : null;
                            const safeCapturedLogo =
                              selBiller.logoUrl && !/bharat[-_ ]?connect|bharat[-_ ]?billpay|bbps|npci/i.test(selBiller.logoUrl)
                                ? selBiller.logoUrl
                                : null;
                            const resolvedLogo = localLogo
                              ? localLogo
                              : safeCapturedLogo
                                ? { uri: safeCapturedLogo }
                                : domainLogoUrl
                                  ? { uri: domainLogoUrl }
                                  : null;
                            return (
                              <PayServiceTile
                                key={`biller-${id}-${selBiller.name}`}
                                size={isTablet ? Math.round(58 * tScale) : 58}
                                scale={tScale}
                                columns={isTablet ? 5 : 4}
                                item={{
                                  id: `biller-${id}`,
                                  name: selBiller.shortName || selBiller.name,
                                  category: 'services',
                                  categoryName: selBiller.category,
                                  isImage: Boolean(resolvedLogo),
                                  imageSource: resolvedLogo ?? undefined,
                                  route: item.route,
                                }}
                                fallbackImageSource={domainLogoUrl ? { uri: domainLogoUrl } : undefined}
                                onPress={() =>
                                  handleServicePress(
                                    selBiller.name,
                                    'cikka-pay-service',
                                    item.setuCategory || selBiller.category,
                                    selBiller.billerId,
                                    selBiller.name
                                  )
                                }
                              />
                            );
                          })()}
                          <PayServiceTile
                            key={item.id}
                            size={isTablet ? Math.round(58 * tScale) : 58}
                            scale={tScale}
                            columns={isTablet ? 5 : 4}
                            item={item}
                            onPress={() => handleServicePress(item.name, item.route, item.setuCategory)}
                          />
                        </React.Fragment>
                      );
                    })}
                </View>
              </Animated.View>

              {/* ── 2. OTT & SUBSCRIPTIONS (4 Authentic Logo Tiles) ── */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  isTablet && { gap: Math.round(10 * tScale), marginTop: Math.round(14 * tScale) },
                  {
                    opacity: item3Anim,
                    transform: [
                      {
                        translateY: item3Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.segmentHeaderRow}>
                  <Text style={[styles.segmentHeading, isTablet && { fontSize: Math.round(12 * tScale) }]}>OTT &amp; SUBSCRIPTIONS</Text>
                  <TouchableOpacity accessibilityLabel="See all OTT subscriptions"
                    activeOpacity={0.7}
                    onPress={() => onNavigate?.('pay-see-all', { category: 'ott-subscriptions' })}
                    style={styles.categoryArrowBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Svg
                      width={isTablet ? Math.round(18 * tScale) : 18}
                      height={isTablet ? Math.round(18 * tScale) : 18}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <Circle cx={12} cy={12} r={10} />
                      <Polyline points="10 8 14 12 10 16" />
                    </Svg>
                  </TouchableOpacity>
                </View>
                <View style={[styles.grid4, isTablet && { rowGap: Math.round(14 * tScale) }]}>
                  {(isTablet
                    ? ['amazon-prime', 'jio-hotstar', 'sony-liv', 'zee-5', 'airtel-xstream-play']
                    : ['amazon-prime', 'jio-hotstar', 'sony-liv', 'zee-5']
                  ).map((id) => {
                    const item = serviceMap[id];
                    if (!item) return null;
                    return (
                      <PayServiceTile
                        key={item.id}
                        size={isTablet ? Math.round(58 * tScale) : 58}
                        scale={tScale}
                        columns={isTablet ? 5 : 4}
                        item={item}
                        onPress={() => handleServicePress(item.name, item.route, item.setuCategory, item.billerId)}
                      />
                    );
                  })}
                </View>
              </Animated.View>

              {/* SEGMENT 4: RECENT HISTORY */}
              <Animated.View
                style={[
                  styles.segmentWrap,
                  isTablet && { gap: Math.round(10 * tScale), marginTop: Math.round(14 * tScale) },
                  {
                    opacity: item4Anim,
                    transform: [
                      {
                        translateY: item4Anim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [14, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.historyHeaderRow}>
                  <Text style={[styles.segmentHeading, isTablet && { fontSize: Math.round(12 * tScale) }]}>RECENT HISTORY</Text>
                  <TouchableOpacity
                    style={styles.seeMoreBtn}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (onNavigate) {
                        onNavigate('payment-history', { from: 'pay' });
                      } else {
                        setPaymentHistoryVisible(true);
                      }
                    }}
                  >
                    <Text style={[styles.seeMoreLink, isTablet && { fontSize: Math.round(13 * tScale) }]}>See More</Text>
                    <Svg
                      width={isTablet ? Math.round(12 * tScale) : 12}
                      height={isTablet ? Math.round(12 * tScale) : 12}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth={2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </TouchableOpacity>
                </View>

                {displayedRecentHistory.map((item, idx) => (
                  <TouchableOpacity
                    key={`${item.id}-${idx}`}
                    style={[
                      styles.historyCard,
                      isTablet && {
                        paddingHorizontal: Math.round(14 * tScale),
                        paddingVertical: Math.round(13 * tScale),
                        borderRadius: Math.round(20 * tScale),
                        marginBottom: Math.round(10 * tScale),
                      },
                    ]}
                    activeOpacity={0.82}
                    onPress={() =>
                      setSelectedTx({
                        id: item.id,
                        name: item.name,
                        amount: item.amount,
                        dateStr: item.dateFull,
                        category: item.category,
                        paymentMethod: item.paymentMethod,
                        status: item.statusLabel,
                        referenceId: item.referenceId,
                        pointsEarned: 0,
                      })
                    }
                  >
                    <View
                      style={[
                        styles.historyIconBox,
                        isTablet && {
                          width: Math.round(44 * tScale),
                          height: Math.round(44 * tScale),
                          marginRight: Math.round(12 * tScale),
                        },
                      ]}
                    >
                      <Image
                        source={getBankOrBillerLogo(item.name, item.category)}
                        style={{ width: isTablet ? Math.round(38 * tScale) : 36, height: isTablet ? Math.round(38 * tScale) : 36 }}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={styles.historyCenter}>
                      <Text style={[styles.historyTitleText, isTablet && { fontSize: Math.round(14 * tScale) }]} numberOfLines={1}>{item.name}</Text>
                      <Text style={[styles.historyDateText, isTablet && { fontSize: Math.round(12 * tScale) }]} numberOfLines={1}>
                        {item.dateDisplay}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.historyAmountText, isTablet && { fontSize: Math.round(14.5 * tScale) }]}>{item.amount}</Text>
                        <Svg width={isTablet ? Math.round(15 * tScale) : 15} height={isTablet ? Math.round(15 * tScale) : 15} viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <Polyline points="9 18 15 12 9 6" />
                        </Svg>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </Animated.View>
            </Animated.View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* ── 1. PAYMENT HISTORY SUBPAGE MODAL (EXACT FROM SCREENS.HTML) ── */}
      <Modal
        visible={paymentHistoryVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPaymentHistoryVisible(false)}
      >
        <PaymentHistoryScreen
          onBack={() => setPaymentHistoryVisible(false)}
          onNavigate={(screen, data) => {
            setPaymentHistoryVisible(false);
            onNavigate?.(screen, data);
          }}
        />
      </Modal>

      {/* ── Card Art prompt → card form ── */}
      <SaveCardOneTapSheet
        visible={saveSheetVisible}
        bankName={currentCard?.name}
        last4={currentCard?.last4}
        busy={saveBusy}
        error={saveError}
        onContinue={(n) => { void handleSaveCardContinue(n); }}
        onClose={() => setSaveSheetVisible(false)}
      />
      {rzpKeyId ? (
        <RazorpayCustomBridge
          ref={cardFormBridgeRef}
          keyId={rzpKeyId}
          verifyEndpoint="/cards/tokenize/complete"
          onSuccess={handleTokenizeSuccess}
          onFailure={handleTokenizeFailure}
          onCancel={() => setCardFormOpen(false)}
          onVisibleChange={(visible) => setCardFormOpen(visible)}
        />
      ) : null}
      {/* ── Card Art: pick the exact card variant (after tokenisation) ── */}
      {(() => {
        const rawIinNetwork =
          cardIin?.network && cardIin.network !== 'UNKNOWN' ? cardIin.network : undefined;
        const testArtMeta = pendingTestCard
          ? CARD_ART_LIBRARY.find((a) => a.artId === pendingTestCard.art)
          : undefined;
        const resolvedNetwork =
          testArtMeta?.networks?.length &&
          (!rawIinNetwork || (cardIin?.source === 'DEV_MOCK' && !testArtMeta.networks.includes(rawIinNetwork)))
            ? testArtMeta.networks[0]
            : rawIinNetwork || currentGlobalCard?.tokenNetwork;
        return (
          <CardVariantPickerSheet
            visible={variantSheetVisible}
            mode={variantMode}
            bankName={pendingTestCard?.bankName || currentGlobalCard?.bankName || currentCard?.name}
            bankId={cardIin?.bankId || bankIdFromName(pendingTestCard?.bankName || currentGlobalCard?.bankName || currentCard?.name)}
            cardType={cardIin?.type}
            subType={cardIin?.subType}
            suggestedArtIds={cardIinSuggestions}
            network={resolvedNetwork}
            last4={currentCard?.last4}
            currentArtId={pendingTestCard?.art || currentGlobalCard?.artId}
            hasCustomArt={!!(currentCard && cardArtMap[currentCard.id])}
            onChangeVariant={() => setVariantMode('pick')}
            onAddCard={handleAddCardVariant}
            onCustomize={() => {
              setVariantSheetVisible(false);
              later(() => openCardAtelier(), 80);
            }}
            onClose={() => {
              setVariantSheetVisible(false);
              setPendingTestCard(null);
              setCardIin(null);
            }}
          />
        );
      })()}
      {/* ── Card Art test card added (TEMPORARY, tokenisation skipped) ── */}
      <WalletCardRevealModal
        visible={!!artReveal}
        artApplyOnly
        cardDetails={
          artReveal
            ? {
              bankName: artReveal.bankName,
              last4: artReveal.last4,
              cardholder: artReveal.cardholder,
              artId: artReveal.artId,
              bgGradient: artReveal.gradient,
              network: artReveal.network,
            }
            : undefined
        }
        onGotIt={() => setArtReveal(null)}
      />

      {/* ── Sort cards ── */}
      <Modal visible={sortSheetVisible} transparent statusBarTranslucent animationType="fade" onRequestClose={() => setSortSheetVisible(false)}>
        <View style={styles.sortOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setSortSheetVisible(false)} />
          <View style={styles.sortSheet}>
            <View style={styles.sortHandle} />
            <Text style={styles.sortTitle}>Sort cards</Text>
            {CARD_SORT_OPTIONS.map((o) => {
              const active = o.id === cardSort;
              return (
                <TouchableOpacity
                  key={o.id}
                  style={[styles.sortRow, active && styles.sortRowActive]}
                  activeOpacity={0.8}
                  onPress={() => applyCardSort(o.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sortRowLabel}>{o.label}</Text>
                    <Text style={styles.sortRowHint}>{o.hint}</Text>
                  </View>
                  <View style={[styles.sortRadio, active && styles.sortRadioOn]}>
                    {active ? (
                      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points="20 6 9 17 4 12" />
                      </Svg>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* ── 2. CARD REMOVAL BLURRED WARNING POPUP ── */}
      <RemoveCardConfirmModal
        card={cardToRemove}
        onClose={() => setCardToRemove(null)}
        onConfirm={async (c) => {
          await removeGlobalCard(c.id);
          setCardToRemove(null);
          setIsExpanded(false);
        }}
      />
      {/* ── 3. CARD ATELIER STUDIO (premium card customization) ── */}
      <CardAtelierStudio
        visible={cardArtModalVisible}
        cardName={currentCard?.name}
        last4={currentCard?.last4}
        initialArt={currentCard ? cardArtMap[currentCard.id] : null}
        originRect={atelierOrigin}
        measureOrigin={() =>
          new Promise((res) => {
            const node = activeDeckCardRef.current;
            if (!node) return res(null);
            node.measureInWindow((x, y, width, height) => res(width > 0 ? { x, y, width, height } : null));
          })
        }
        originColors={currentCard && !cardArtMap[currentCard.id] ? resolveBankGradient(currentCard) : undefined}
        onLiftChange={setIsCardLifted}
        defaultArtId={currentGlobalCard?.artId}
        startWithDefault={!!currentCard && !cardArtMap[currentCard.id]}
        onUseDefault={() => currentCard && clearCustomArt(currentCard.id)}
        onClose={() => setCardArtModalVisible(false)}
        onSave={(art) => {
          if (!currentCard) return;
          setCardArtMap((prev) => {
            const next = { ...prev, [currentCard.id]: art };
            saveCardArtMap(next);
            return next;
          });
        }}
      />

      {/* ── 4. RECENT HISTORY DETAILED RECEIPT MODAL SHEET (Matching PaymentHistoryScreen) ── */}
      <Modal
        visible={!!selectedTx}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setSelectedTx(null)}
      >
        <View style={[styles.modalOverlay, isTablet && { paddingHorizontal: 36, alignItems: 'center', justifyContent: 'center' }, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            activeOpacity={1}
            onPress={() => setSelectedTx(null)}
          />
          {selectedTx && (
            <BottomSlideSheet style={[styles.receiptCard, isTablet && { maxWidth: 560, borderRadius: 38, padding: 30 }]}>
              <View style={styles.receiptTopHandle} />
              <View style={styles.receiptIconCircle}>
                <Image
                  source={getBankOrBillerLogo(selectedTx.name, selectedTx.category)}
                  style={{ width: 34, height: 34 }}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.receiptTitle}>{selectedTx.name}</Text>
              <Text style={styles.receiptAmount}>{selectedTx.amount}</Text>

              {selectedTx.status === 'Failed' ? (
                <View style={styles.receiptBadgeSuccess}>
                  <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#e11d48" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
                    <Circle cx="12" cy="12" r="10" />
                    <Line x1="15" y1="9" x2="9" y2="15" />
                    <Line x1="9" y1="9" x2="15" y2="15" />
                  </Svg>
                  <Text style={[styles.receiptBadgeSuccessText, { color: '#e11d48' }]}>
                    Payment Failed
                  </Text>
                </View>
              ) : (
                <View style={styles.receiptBadgeSuccess}>
                  <View
                    style={[
                      styles.receiptGreenDot,
                      selectedTx.status === 'Pending' && { backgroundColor: '#d97706' },
                      selectedTx.status === 'Refunded' && { backgroundColor: '#2563eb' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.receiptBadgeSuccessText,
                      selectedTx.status === 'Pending' && { color: '#d97706' },
                      selectedTx.status === 'Refunded' && { color: '#2563eb' },
                    ]}
                  >
                    {selectedTx.status === 'Pending'
                      ? 'Payment Pending'
                      : selectedTx.status === 'Refunded'
                        ? 'Payment Refunded'
                        : 'Payment Successful'}
                  </Text>
                </View>
              )}

              <View style={styles.receiptDetailsBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Transaction ID</Text>
                  <Text style={[styles.detailValue, styles.detailValueWrap]} selectable>
                    {selectedTx.referenceId}
                  </Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date & Time</Text>
                  <Text style={styles.detailValue}>{selectedTx.dateStr}</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailValue}>{selectedTx.category}</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Payment Method</Text>
                  <Text style={styles.detailValue}>{selectedTx.paymentMethod}</Text>
                </View>
              </View>

              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.shareReceiptBtn}
                  activeOpacity={0.8}
                  disabled={sharingReceipt}
                  onPress={() => handleShareReceipt(selectedTx)}
                >
                  {sharingReceipt ? (
                    <ActivityIndicator size="small" color="#09090b" />
                  ) : (
                    <>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth={2}>
                        <Circle cx="18" cy="5" r="3" />
                        <Circle cx="6" cy="12" r="3" />
                        <Circle cx="18" cy="19" r="3" />
                        <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </Svg>
                      <Text style={styles.shareReceiptBtnText}>Share Receipt</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.closeReceiptBtn}
                  activeOpacity={0.88}
                  onPress={() => setSelectedTx(null)}
                >
                  <Text style={styles.closeReceiptBtnText}>Done</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.havingIssueBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 16, right: 16 }}
                onPress={() => {
                  setSelectedTx(null);
                  if (onNavigate) {
                    onNavigate('support-concierge', { txId: selectedTx.referenceId });
                  }
                }}
              >
                <Text style={styles.havingIssueText}>Having an issue?</Text>
              </TouchableOpacity>
            </BottomSlideSheet>
          )}
        </View>
      </Modal>

      {/* ── HIGH RES OFF-SCREEN VIEWSHOT RECEIPT CANVAS FOR PNG/JPEG SHARING ── */}
      {selectedTx && (
        <View style={styles.offscreenCaptureWrapper} pointerEvents="none">
          <ViewShot
            ref={receiptShotRef}
            options={{ format: 'png', quality: 1.0 }}
            style={styles.shareReceiptCanvas}
          >
            {/* Brand Header */}
            <View style={styles.shareCanvasHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image
                  source={require('../../assets/images/cikka-logo.png')}
                  style={{ width: 32, height: 32 }}
                  resizeMode="contain"
                />
                <Text style={styles.shareCanvasBrand}>Cikka Pay</Text>
              </View>
              <View style={styles.shareCanvasReceiptBadge}>
                <Text style={styles.shareCanvasReceiptText}>Official Payment Receipt</Text>
              </View>
            </View>

            <View style={styles.shareCanvasDivider} />

            {/* Biller / Bank Details */}
            <View style={styles.shareCanvasBillerRow}>
              <View style={styles.shareCanvasLogoBox}>
                <Image
                  source={getBankOrBillerLogo(selectedTx.name, selectedTx.category)}
                  style={{ width: 44, height: 44 }}
                  resizeMode="contain"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.shareCanvasBillerTitle} numberOfLines={2}>
                  {selectedTx.name}
                </Text>
                <Text style={styles.shareCanvasDateText}>{selectedTx.dateStr}</Text>
              </View>
            </View>

            {/* Amount */}
            <View style={styles.shareCanvasAmountBox}>
              <Text style={styles.shareCanvasAmountLabel}>TOTAL AMOUNT PAID</Text>
              <Text style={styles.shareCanvasAmountValue}>{selectedTx.amount}</Text>
            </View>

            {/* Exact User Requirement: "X amount of Y bill has been paid" */}
            <View style={styles.shareCanvasSummaryPill}>
              <Text style={styles.shareCanvasSummaryText}>
                {selectedTx.status === 'Successful' || !selectedTx.status
                  ? `${selectedTx.amount} of ${selectedTx.name} bill has been paid`
                  : `${selectedTx.amount} ${selectedTx.name} bill payment: ${selectedTx.status}`}
              </Text>
            </View>

            {/* Status (Green text & dot, no frame) */}
            <View style={styles.shareCanvasStatusRow}>
              <View
                style={[
                  styles.shareCanvasGreenDot,
                  { backgroundColor: (selectedTx.status && STATUS_STYLE[selectedTx.status]?.color) || '#16a34a' },
                ]}
              />
              <Text
                style={[
                  styles.shareCanvasStatusText,
                  { color: (selectedTx.status && STATUS_STYLE[selectedTx.status]?.color) || '#059669' },
                ]}
              >
                {(selectedTx.status && STATUS_STYLE[selectedTx.status]?.receiptText) || 'Payment Completed & Settled'}
              </Text>
            </View>

            {/* Details Table */}
            <View style={styles.shareCanvasTable}>
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Transaction ID</Text>
                <Text style={[styles.shareTableValue, { fontVariant: ['tabular-nums'] }]}>
                  {selectedTx.referenceId || 'CKA9821849182'}
                </Text>
              </View>
              <View style={styles.shareTableDivider} />
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Date & Time</Text>
                <Text style={styles.shareTableValue}>{selectedTx.dateStr}</Text>
              </View>
              <View style={styles.shareTableDivider} />
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Category</Text>
                <Text style={styles.shareTableValue}>{selectedTx.category}</Text>
              </View>
              <View style={styles.shareTableDivider} />
              <View style={styles.shareTableRow}>
                <Text style={styles.shareTableLabel}>Payment Method</Text>
                <Text style={styles.shareTableValue}>{selectedTx.paymentMethod || 'UPI Instant Pay'}</Text>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.shareCanvasFooter}>
              <Text style={styles.shareCanvasFooterText}>
                Secured by Cikka Pay • NPCI Bharat BillPay Certified
              </Text>
            </View>
          </ViewShot>
        </View>
      )}

      {/* BBPS Pop-up modal removed in favor of dedicated white-theme pages */}
    </View>
  );
}

/* ── Card sorting ── */
type CardSort = 'due' | 'amount' | 'bank' | 'recent';
const CARD_SORT_KEY = 'cikka:payCardSort:v1';
const CARD_SORT_OPTIONS: { id: CardSort; label: string; short: string; hint: string }[] = [
  { id: 'due', label: 'Due soonest', short: 'Due soon', hint: 'Nearest due date first, then the highest amount' },
  { id: 'amount', label: 'Highest due', short: 'Highest due', hint: 'Largest amount due first' },
  { id: 'bank', label: 'Bank name', short: 'Bank A–Z', hint: 'Alphabetical by bank' },
  { id: 'recent', label: 'Recently added', short: 'Recent', hint: 'Newest card first' },
];

function sortPayCards<T extends { name?: string }>(list: T[], mode: CardSort): T[] {
  const withMeta = list.map((card, i) => ({ card, i, due: getCardDueStatus(card as any) }));
  const byDue = (a: typeof withMeta[number], b: typeof withMeta[number]) => {
    // Cards with dues first; then nearest due date (unknown dates last); then the bigger amount.
    if (a.due.hasDues !== b.due.hasDues) return a.due.hasDues ? -1 : 1;
    const da = a.due.daysRemaining ?? Number.POSITIVE_INFINITY;
    const db = b.due.daysRemaining ?? Number.POSITIVE_INFINITY;
    if (da !== db) return da - db;
    if (a.due.amount !== b.due.amount) return b.due.amount - a.due.amount;
    return a.i - b.i;
  };
  const sorted = [...withMeta];
  if (mode === 'due') sorted.sort(byDue);
  else if (mode === 'amount') sorted.sort((a, b) => b.due.amount - a.due.amount || byDue(a, b));
  else if (mode === 'bank') sorted.sort((a, b) => String(a.card.name || '').localeCompare(String(b.card.name || '')) || byDue(a, b));
  else sorted.sort((a, b) => b.i - a.i); // recent: cards are stored in the order they were added
  return sorted.map((x) => x.card);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  mainScrollContent: {
    flexGrow: 1,
    backgroundColor: '#09090B',
  },
  /* ── UPPER BLACK STAGE ── */
  blackSection: {
    width: '100%',
    backgroundColor: '#09090B',
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'visible',
    zIndex: 40,
  },
  deckAnimatedWrapper: {
    position: 'absolute',
    left: -20,
    right: -20,
    bottom: -56,
    height: 164,
    zIndex: 50,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  headerLeft: {
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitleText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  purpleDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#c084fc',
    borderWidth: 1.5,
    borderColor: '#09090B',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  cardsCountText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#948ea5',
    marginTop: 2,
  },
  addCardBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortPill: {
    // Icon-only, pinned right so the hint text stays centred.
    position: 'absolute',
    right: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    backgroundColor: '#f4f4f5',
    borderWidth: 1,
    borderColor: '#e4e4e7',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sortPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  sortOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    paddingHorizontal: 14,
    paddingBottom: 24,
  },
  sortSheet: {
    backgroundColor: '#ffffff',
    borderRadius: 30,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
  },
  sortHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#e2e8f0', marginBottom: 14 },
  sortTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 8, paddingHorizontal: 4 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginTop: 4,
  },
  sortRowActive: { backgroundColor: '#f4f4f5' },
  sortRowLabel: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  sortRowHint: { fontSize: 12, fontWeight: '500', color: '#64748b', marginTop: 2 },
  sortRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortRadioOn: { backgroundColor: '#09090b', borderColor: '#09090b' },
  addCardBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000000',
  },

  /* ── LOWER WHITE SHEET (Curved 50px Luxury Canvas) ── */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -14 },
    shadowOpacity: 0.22,
    shadowRadius: 32,
    elevation: 16,
    zIndex: 30,
  },
  sheetContent: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 82,
    paddingBottom: 195,
    position: 'relative',
  },
  expandedContainer: {
    position: 'absolute',
    top: 212,
    left: 20,
    right: 20,
    zIndex: 20,
  },
  defaultContentWrap: {
    width: '100%',
    gap: 16,
  },

  /* Refined interaction hint */
  instructionWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
    color: '#334155',
    letterSpacing: -0.1,
  },

  /* Quick-Pay Card */
  quickPayCard: {
    width: '100%',
    borderRadius: 20,
    backgroundColor: '#ebf1fa',
    borderWidth: 1.2,
    borderColor: '#d8e2f0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  quickPayInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  quickPayLeft: {
    gap: 3,
  },
  quickPayTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#7c8ba0',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  dueSoonText: {
    color: '#64748b',
    fontWeight: '600',
  },
  quickPayAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  quickPayAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: -0.4,
  },
  quickPayBankName: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#5b6b80',
  },
  quickPayNowBtn: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: '#000000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  quickPayNowBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },

  /* Segments */
  segmentWrap: {
    width: '100%',
    gap: 10,
    marginTop: 14,
  },
  segmentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 4,
  },
  segmentHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#54667d',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  categoryArrowBtn: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid4: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
    width: '100%',
  },
  gridItem: {
    width: '23%',
    alignItems: 'center',
  },
  serviceIconSquircle: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: '#e6edf7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceItemLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#09090b',
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 15,
  },

  /* History */
  historyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  seeMoreLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7c3aed',
  },
  historyCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    marginBottom: 10,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  historyIconBox: {
    width: 42,
    height: 42,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyCenter: {
    flex: 1,
    gap: 2,
    paddingRight: 10,
  },
  historyTitleText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  historyDateText: {
    fontSize: 12,
    fontWeight: '400',
    color: '#6B7280',
  },
  historyAmountText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#09090b',
  },

  /* Payment History Subpage Styles */
  historyModalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  historyModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  historyBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  historyModalScroll: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  totalSpentWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  totalSpentTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  totalSpentSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  totalSpentAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: '#09090b',
    letterSpacing: -0.4,
  },
  monthSection: {
    marginBottom: 20,
  },
  monthSectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  txRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e8edf6',
    marginBottom: 10,
  },
  txRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  txIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txNameText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  txMetaText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  txAmountText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  txSuccessBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16a34a',
    marginTop: 2,
  },

  /* Card Removal Warning Modal */
  blurModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 8, 20, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  warningCardSheet: {
    width: '100%',
    maxWidth: 336,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    paddingTop: 28,
    paddingBottom: 18,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 32,
    elevation: 24,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
  },
  warningCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f4f5f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningIconHalo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  warningIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#ffe4e6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
    marginBottom: 10,
    textAlign: 'center',
  },
  warningCardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    maxWidth: '100%',
  },
  warningCardPillName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    flexShrink: 1,
  },
  warningCardPillDigits: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
    fontVariant: ['tabular-nums'],
  },
  warningSheetDesc: {
    fontSize: 13.5,
    color: '#64748b',
    lineHeight: 19.5,
    textAlign: 'center',
    fontWeight: '500',
    maxWidth: 256,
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
    height: 40,
    borderRadius: 12,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  /* ── Card Art & Themes Modal Styles ── */
  sheetHandleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  cardArtSheet: {
    width: '100%',
    backgroundColor: '#111019',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 44 : 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 24,
  },
  cardArtHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  cardArtTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  cardArtSubtitle: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.55)',
    marginTop: 4,
    lineHeight: 17,
  },
  cardArtCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  cardArtList: {
    gap: 12,
  },
  cardArtItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  cardArtThumb: {
    width: 48,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardArtInfo: {
    flex: 1,
  },
  cardArtItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  cardArtItemDesc: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
  },
  cardArtBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#ffffff',
  },
  cardArtBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  cardArtBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#09090b',
  },
  cardArtBtnTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },

  /* ── Recent History Receipt Modal Styles (Matching PaymentHistoryScreen) ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
  },
  receiptCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 20,
  },
  receiptTopHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  receiptIconCircle: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  receiptTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b',
    textAlign: 'center',
  },
  receiptAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: '#09090b',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  receiptBadgeSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'transparent',
    marginTop: 8,
    marginBottom: 18,
  },
  receiptGreenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#059669',
  },
  receiptBadgeSuccessText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  receiptDetailsBox: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 4,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  detailValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  detailValueWrap: {
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  shareReceiptBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareReceiptBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
  },
  closeReceiptBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeReceiptBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  havingIssueBtn: {
    marginTop: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: 'center',
  },
  havingIssueText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },

  /* ── Off-screen Capture Canvas for PNG Receipt Sharing ── */
  offscreenCaptureWrapper: {
    position: 'absolute',
    left: -9999,
    top: -9999,
    width: 380,
  },
  shareReceiptCanvas: {
    width: 380,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  shareCanvasHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  shareCanvasBrand: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#0f172a',
  },
  shareCanvasReceiptBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  shareCanvasReceiptText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#334155',
  },
  shareCanvasDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginBottom: 16,
  },
  shareCanvasBillerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  shareCanvasLogoBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareCanvasBillerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#09090b',
  },
  shareCanvasDateText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  shareCanvasAmountBox: {
    backgroundColor: '#09090b',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  shareCanvasAmountLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: 'rgba(255, 255, 255, 0.65)',
    marginBottom: 2,
  },
  shareCanvasAmountValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  shareCanvasSummaryPill: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  shareCanvasSummaryText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  shareCanvasStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
  },
  shareCanvasGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  shareCanvasStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  shareCanvasTable: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    marginBottom: 14,
  },
  shareTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  shareTableDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 3,
  },
  shareTableLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  shareTableValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  shareCanvasFooter: {
    alignItems: 'center',
    paddingTop: 4,
  },
  shareCanvasFooterText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
  },
});