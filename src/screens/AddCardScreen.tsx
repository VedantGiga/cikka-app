import { getProfileCompletion } from '@/api/profileCompletion';
import { attachKycNameFromCard } from '@/api/kyc';
import { BANK_IMAGE_MAP, BankItem, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { lookupCardIin, recordVariantChoice, syncCardNetwork, toAppNetwork, verifyArtUnlock, type CardIinInfo } from '@/api/cardIin';
import { CardVariantPickerSheet } from '@/components/pay/CardVariantPickerSheet';
import { bankIdFromName, CARD_ART_LIBRARY, filterCardArtLibrary } from '@/constants/cardArtLibrary';
import { savePresetArt, presetArtKey, loadPresetArtMap } from '@/components/card/LifestyleCardArt';
import { NEUTRAL_CARD_GRADIENT, testCardArtFor } from '@/utils/cardBin';
import { CardDuplicateModal } from '@/components/pay/CardDuplicateModal';
import type { FetchedBillData } from '@/types/billFetch';
import { fetchBillForNewCard } from '@/services/cardRefetch.service';
import { WalletCardRevealModal } from '@/components/pay/WalletCardRevealModal';
import { testCardForBankLast4 } from '@/utils/cardBin';
import { getBillerForBank } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { isDuplicateCard, useCards, type AppCardItem } from '@/context/CardContext';
import { parseIndianBankDate } from '@/utils/dateParser';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import '@/utils/applyGlobalFont';
import { AUTH_STORAGE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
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
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Path, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';

const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface AddCardScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}


export default function AddCardScreen({ onNavigate, onBack }: AddCardScreenProps) {
  const insets = useSafeAreaInsets();
  const later = useSafeTimeout();
  const { appWidth, appHeight } = useResponsiveLayout();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20);

  const cardWidth = Math.min(296, appWidth - 44);
  const cardHeight = Math.round(cardWidth / 1.586);
  const defaultAddCardBlackHeight = Math.round(appHeight * 0.35);
  const dragDistance = Math.round(appHeight * 0.15); // ~120px travel distance between 65% and 80% sheet

  const { cards, addCard, updateCard } = useCards();
  const { user } = useAuth();

  // The user types the full card number so the bank can be detected. PCI: the full number stays in this
  // component's memory only. Only the first 6 digits (the IIN) are sent for the bank lookup; only the
  // last 4 digits are used from here on. It is never stored, logged or sent anywhere else.
  const [cardNumber, setCardNumber] = useState('');
  const [iinState, setIinState] = useState<{ prefix: string; status: 'loading' | 'ok' | 'not_found' | 'unavailable'; info?: CardIinInfo } | null>(null);
  const last4Ref = useRef<TextInput>(null);
  const digits = cardNumber.replace(/\D/g, '');
  const isAmexLike = /^3[47]/.test(digits);
  const fullLength = isAmexLike ? 15 : 16;
  const numberComplete = digits.length === fullLength;
  const last4 = numberComplete ? digits.slice(-4) : '';
  // Bank lookup uses the first 8 digits of the number (the full IIN). Everything else stays on the device.
  const iinPrefix = digits.length >= 8 ? digits.slice(0, 8) : null;
  const iinCurrent = iinState && iinState.prefix === iinPrefix ? iinState : null;
  // The bank comes from the card number itself (no manual choice).
  // Test cards (allow-listed accounts only) are recognised on the device, so they work even when the dev
  // backend has no mock for their prefix (e.g. the HDFC test cards).
  const testCard = numberComplete ? testCardArtFor(digits) : undefined;
  const pickedBank: BankItem | null = useMemo(() => {
    if (testCard) {
      const norm = (v: string) => v.toLowerCase().replace(/bank|card|ltd|limited|[^a-z0-9]/g, '');
      return CIKKA_BANKS.find((b) => norm(b.name) === norm(testCard.bankName)) || null;
    }
    if (iinCurrent?.status !== 'ok' || !iinCurrent.info) return null;
    const id = iinCurrent.info.bankId || bankIdFromName(iinCurrent.info.issuerName);
    return (id && CIKKA_BANKS.find((b) => b.id === id)) || null;
  }, [iinCurrent, testCard]);
  // Designs are only ever offered for the bank detected from the card number.
  const variantBankId = pickedBank?.id || null;
  // Lock to one design only when the crowd clearly agrees (>=5 picks and >=70% of all picks for this IIN).
  const confidentSuggestion = useMemo(() => {
    const list = ((iinCurrent?.info?.suggestions || []) as Array<{ artId: string; count?: number }>);
    const total = list.reduce((n, x) => n + (x.count || 0), 0);
    const top = list[0];
    return top && (top.count || 0) >= 5 && (top.count || 0) / Math.max(1, total) >= 0.7 ? top.artId : undefined;
  }, [iinCurrent]);
  const variantSuggestions = useMemo(() => (iinCurrent?.info?.suggestions || []).map((x) => x.artId), [iinCurrent]);
  const formComplete = Boolean(pickedBank) && numberComplete;
  const selectedBank: BankItem = pickedBank || { id: 'other', name: '', network: 'VISA', bgGradient: NEUTRAL_CARD_GRADIENT, logoComponent: null };
  useEffect(() => {
    if (!iinPrefix || testCardArtFor(digits)) return;
    let alive = true;
    setIinState({ prefix: iinPrefix, status: 'loading' });
    const t = setTimeout(() => {
      (async () => {
        let r = await lookupCardIin(iinPrefix);
        // Some issuers are only registered with a 6-digit IIN: retry with the first 6 digits.
        if (r.status !== 'ok') {
          const r6 = await lookupCardIin(iinPrefix.slice(0, 6));
          if (r6.status === 'ok' || r.status === 'unavailable') r = r6;
        }
        if (!alive) return;
        setIinState(r.status === 'ok' ? { prefix: iinPrefix, status: 'ok', info: r.info } : { prefix: iinPrefix, status: r.status });
      })();
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [iinPrefix]);

  const expiry = '';
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
  const [cardModalType, setCardModalType] = useState<'duplicate' | 'not_found'>('duplicate');

  // Shown on the preview until Setu returns the real cardholder name.
  const cardholder =
    user?.name ? user.name.toUpperCase() : 'CIKKA MEMBER';

  // Headless Setu BBPS Proxy State
  const [isFetchingBill, setIsFetchingBill] = useState(false);
  // Popup: wallet animation (loading → card goes back → comes out) while the card is fetched + saved,
  // then — in the same popup — the onboarding "Card linked and added" animation once BOTH are done.
  const [revealVisible, setRevealVisible] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);
  // TEMPORARY test cards: no Setu bill fetch; the card is added once the animation finishes.
  const testCardPendingRef = useRef(false);
  const [proxySessionUrl, setProxySessionUrl] = useState<string | null>(null);
  const [resolvedPhone, setResolvedPhone] = useState<string>(() => {
    return (user?.phone || '').replace(/\D/g, '').slice(-10);
  });
  // Numbers the user can link a card with: main number, plus their verified alternate number.
  const [alternatePhone, setAlternatePhone] = useState<string | null>(null);
  const [useAlternate, setUseAlternate] = useState(false);
  const isKeyboardOpenRef = useRef(false);
  const closePendingRef = useRef(false);
  const closeTimerRef = useRef<any>(null);

  const finishClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    closePendingRef.current = false;
    onBack?.();
  };

  const handleClose = () => {
    last4Ref.current?.blur();
    Keyboard.dismiss();
    finishClose();
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      Keyboard.dismiss();
    };
  }, []);

  useEffect(() => {
    getProfileCompletion()
      .then((st) => {
        const alt = String(st?.items?.alternatePhone?.phone || '').replace(/\D/g, '').slice(-10);
        setAlternatePhone(alt.length === 10 ? alt : null);
      })
      .catch(() => {});
  }, []);
  const mainPhone10 = (user?.phone || '').replace(/\D/g, '').slice(-10);
  const hasCompletedLinkingRef = useRef(false);
  // Card design step (after the card is linked): up to 8 designs for this bank / network / card type.
  const addedCardRef = useRef<AppCardItem | null>(null);
  const artTicketRef = useRef<string | null>(null);
  const [variantSheetVisible, setVariantSheetVisible] = useState(false);
  const [variantNetwork, setVariantNetwork] = useState<string | undefined>(undefined);
  // The exact card is already known (picked before for this card / most picked for this IIN): offer only it.
  const [lockedArt, setLockedArt] = useState<string[]>([]);
  const leavingRef = useRef(false);
  const navRef = useRef({ onNavigate, onBack });
  navRef.current = { onNavigate, onBack };
  const cardAddedReadyRef = useRef(false);
  const pendingExitRef = useRef(false);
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

  // Animation drivers
  const cardFloatAnim = useState(() => new Animated.Value(0))[0];
  const cardSheenAnim = useState(() => new Animated.Value(0))[0];

  // Sheet Expansion Animation matching Screens.html (0 = 65% height, 1 = 80% height)
  const [isSheetExpanded, setIsSheetExpanded] = useState(false);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetExpandAnim = useState(() => new Animated.Value(0))[0];
  const isSheetExpandedRef = useRef(false);
  const panStartAnimVal = useRef(0);
  const sheetScrollRef = useRef<ScrollView>(null);

  const [keyboardHeight, setKeyboardHeight] = useState(0);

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
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        setIsDraggingSheet(true);
        sheetExpandAnim.stopAnimation((val) => {
          panStartAnimVal.current = val;
        });
      },
      onPanResponderMove: (_, gestureState) => {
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
          animateSheetExpansion(!isSheetExpandedRef.current);
        } else {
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

  // Keyboard listeners
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      isKeyboardOpenRef.current = true;
      setKeyboardHeight(e.endCoordinates.height);
      animateSheetExpansion(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      isKeyboardOpenRef.current = false;
      setKeyboardHeight(0);
      sheetScrollRef.current?.scrollTo({ y: 0, animated: false });
      animateSheetExpansion(false);
      if (closePendingRef.current) {
        finishClose();
      }
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleInputFocus = (offsetY: number) => {
    animateSheetExpansion(true);
    later(() => {
      sheetScrollRef.current?.scrollTo({ y: offsetY, animated: true });
    }, 60);
  };

  // Card continuous float and metallic sheen sweep
  useEffect(() => {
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
  }, [cardFloatAnim, cardSheenAnim]);

  // Pull transforms
  const sheetPullTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -dragDistance],
  });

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
    outputRange: [1, 1],
  });

  const cardExpandTranslateY = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -48],
  });

  const cardExpandOpacity = sheetExpandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1],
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

  const finishCardAddition = async (billData?: FetchedBillData, extra?: Partial<AppCardItem>) => {
    if (hasCompletedLinkingRef.current) return;
    hasCompletedLinkingRef.current = true;

    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    setProxySessionUrl(null);

    try {
      Vibration.vibrate([25, 30, 25]);
    } catch (e) { }

    let formattedDue = '₹0.00';
    let formattedMinDue = '₹0.00';
    let parsedDueDate: Date | null = null;
    let dueText = 'Due upcoming';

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
            dueText = 'Due upcoming';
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
      addedCardRef.current = await addCard({
        name: selectedBank.name,
        bankName: selectedBank.name,
        last4: (last4 || '').replace(/\D/g, '').slice(-4),
        expiry: expiry || '',
        cardholder: (billData?.customerName || cardholder || 'CIKKA MEMBER').toUpperCase(),
        network: 'unknown',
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
        ...(billData ? { lastFetchedAt: new Date().toISOString(), billNumber: billData.billNumber, billDate: billData.billDate, customerName: billData.customerName } : {}),
        ...(extra || {}),
      });
    } catch (e: any) {
      if (e?.code === 'CARD_ALREADY_EXISTS') {
        cardAddedReadyRef.current = false;
        pendingExitRef.current = false;
        setRevealVisible(false);
        setIsFetchingBill(false);
        setCardModalType('duplicate');
        // On iOS, wait for WalletCardRevealModal's 260ms dismiss animation before presenting another Modal.
        later(() => setDuplicateModalVisible(true), Platform.OS === 'ios' ? 320 : 0);
        return;
      }
      console.warn('Card submission error:', e);
    }

    cardAddedReadyRef.current = true;
    setCardSaved(true);
  };

  const handleWalletAnimationDone = () => {
    if (testCardPendingRef.current) {
      testCardPendingRef.current = false;
      // Test card: add it now (no bill fetched; Add Art then applies its exact design).
      finishCardAddition({ billAmount: '0.00', minDue: '0.00', dueDate: '' });
    }
  };

  // The card's id can change right after it is added (the server id replaces the local one), so the card is
  // looked up again when needed: by id first, then by bank + last 4 digits.
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const findLiveCard = (added: AppCardItem) => {
    const l4 = String(added.last4 || '').slice(-4);
    const bankKey = String(added.bankName || added.name || '').toLowerCase().trim();
    return (
      cardsRef.current.find((c) => c.id === added.id) ||
      cardsRef.current.find(
        (c) => String(c.last4 || '').slice(-4) === l4 && String(c.bankName || c.name || '').toLowerCase().trim() === bankKey
      )
    );
  };

  const leaveScreen = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setVariantSheetVisible(false);
    // Plain timers + latest callbacks via ref: this screen can re-render/remount right after the card is
    // added, and a component-scoped timer would be cancelled, leaving the user stuck on Add Card.
    const go = () => {
      const nav = navRef.current;
      if (nav.onNavigate) nav.onNavigate('pay');
      else nav.onBack?.();
    };
    setTimeout(go, 60);
    setTimeout(() => { leavingRef.current = false; }, 1500);
  };

  // "Got it" only shows once the card is saved. Before leaving, offer the card designs (best effort:
  // any problem simply skips the step, the card is already added).
  const handleRevealGotIt = async () => {
    setRevealVisible(false);
    setIsFetchingBill(false);
    const added = addedCardRef.current;
    if (!added?.id || !variantBankId) return leaveScreen();
    // No designs for this bank in the library: skip the step (never fall back to another bank's designs).
    if (filterCardArtLibrary({ bankId: variantBankId, showAll: true }).bankTotal === 0) return leaveScreen();
    try {
      let net: string | undefined = iinCurrent?.info?.network && iinCurrent.info.network !== 'UNKNOWN' ? iinCurrent.info.network : undefined;
      if (testCard) {
        // Test card (allow-listed account): art is unlocked on the device, like the Pay screen does.
        const liveT = findLiveCard(added);
        if (liveT) await updateCard(liveT.id, { testCardArt: true });
      } else {
        // Only the first 6 and last 4 digits go to our server to unlock Card Art for this card.
        const res = await verifyArtUnlock(digits.slice(0, 8), digits.slice(-4));
        if (!res.ok) return leaveScreen();
        artTicketRef.current = res.ticket;
        net = res.network !== 'UNKNOWN' ? res.network : net;
        const appNet = toAppNetwork(net);
        const liveU = findLiveCard(added);
        if (liveU) await updateCard(liveU.id, { artUnlocked: true, ...(appNet ? { network: appNet, tokenNetwork: appNet.toUpperCase() } : {}) });
        syncCardNetwork(liveU?.id || added.id, appNet);
      }
      setVariantNetwork(net);
      // Known card? A design picked before for this exact card, else the one most picked for this IIN.
      const presetMap = await loadPresetArtMap().catch(() => ({} as Record<string, string>));
      const saved = presetMap[presetArtKey({ bankName: added.bankName, name: added.name, last4: String(added.last4 || '').slice(-4) })];
      // A test card carries its exact design; otherwise saved choice, else the top IIN suggestion.
      setLockedArt(
        testCard?.art ? [testCard.art] : saved ? [saved] : confidentSuggestion ? [confidentSuggestion] : []
      );
      // On iOS, ensure WalletCardRevealModal finishes unmounting before presenting CardVariantPickerSheet.
      if (Platform.OS === 'ios') {
        later(() => setVariantSheetVisible(true), 320);
      } else {
        setVariantSheetVisible(true);
      }
    } catch {
      leaveScreen();
    }
  };

  const handlePickVariant = (artId: string) => {
    // Safety net: only a design that belongs to the detected bank can be applied.
    // Only a design that passes the bank + network + card-type checks can be applied.
    const allowed = filterCardArtLibrary({
      bankId: variantBankId,
      network: variantNetwork,
      cardType: testCard ? 'credit' : iinCurrent?.info?.type,
      subType: iinCurrent?.info?.subType,
    }).variants;
    if (!allowed.some((a) => a.artId === artId) && !testCard) return leaveScreen();
    const added = addedCardRef.current;
    if (added) {
      const l4 = String(added.last4 || '').slice(-4);
      const live = findLiveCard(added);
      const iin = iinCurrent?.info?.iin;
      if (iin) recordVariantChoice(iin, artId, artTicketRef.current || undefined); // fire-and-forget
      if (live) updateCard(live.id, testCard ? { artId, testCardArt: true } : { artId }).catch(() => {});
      // Backup keyed by bank + last 4 (not by id), which the Pay card face also reads.
      savePresetArt(presetArtKey({ bankName: added.bankName, name: added.name, last4: l4 }), artId).catch(() => {});
    }
    // Straight to Cikka Pay: it focuses the newly added card, now wearing the chosen design.
    leaveScreen();
  };

  const handleLinkCardSubmit = async () => {
    Keyboard.dismiss();
    if (isFetchingBill || hasCompletedLinkingRef.current) return;
    if (!formComplete) return;
    cardAddedReadyRef.current = false;
    pendingExitRef.current = false;
    testCardPendingRef.current = false;
    setCardSaved(false);
    setIsFetchingBill(true);
    hasCompletedLinkingRef.current = false;

    const bankMeta = getBillerForBank(selectedBank.id);
    const cleanLast4 = (last4 || '').replace(/\D/g, '').slice(-4);
    if (isDuplicateCard(cards, selectedBank.name, cleanLast4, selectedBank.id)) {
      setIsFetchingBill(false);
      setCardModalType('duplicate');
      setDuplicateModalVisible(true);
      return;
    }
    setRevealVisible(true);

    if (testCard || testCardForBankLast4(selectedBank.name, cleanLast4)) {
      // TEMPORARY test card: skip the Setu proxy; added when the wallet animation ends.
      testCardPendingRef.current = true;
      return;
    }

    let phoneToUse = (useAlternate && alternatePhone ? alternatePhone : resolvedPhone || user?.phone || '').replace(/\D/g, '').slice(-10);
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

    console.log(`[AddCard] Starting headless Setu proxy fetch for ${selectedBank.name} (${bankMeta.billerId}), phone: ${phoneToUse ? '***' + phoneToUse.slice(-4) : 'none'}, last4: ${cleanLast4}`);

    // ADD_CARD fetch goes through the counted server path (enforces lock/ladder, logs the Setu call, caches the bill).
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    safetyTimerRef.current = setTimeout(() => {
      if (!hasCompletedLinkingRef.current) {
        handleCardFetchError('TIMEOUT');
      }
    }, 28000);
    const outcome = await fetchBillForNewCard({ billerId: bankMeta.billerId, last4: cleanLast4, mobileNumber: phoneToUse, autoFetchConsent: true });
    // The deadline already handled this attempt (error modal / card added without a bill): ignore the late result.
    if (!safetyTimerRef.current) return;
    // A card is added only with a real bill from the issuer. "ok" without a bill (server cooldown after an
    // earlier failed attempt) is not a success, so it is not added as a bill-less card.
    if (outcome.ok && outcome.billData) finishCardAddition(outcome.billData, outcome.extra);
    else handleCardFetchError(outcome.ok ? 'FETCH_COOLDOWN' : outcome.reason);
  };

  const handleCardFetchError = (reason?: string) => {
    if (reason && /no.?bill.?due|no.?bills.?due|no.?outstanding|already.?paid|zero.?due|no.?amount.?due/i.test(reason)) {
      finishCardAddition({ billAmount: '0.00', minDue: '0.00', dueDate: '' });
      return;
    }
    console.warn('[AddCard] Card fetch failed / card does not exist:', reason);
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    hasCompletedLinkingRef.current = false;
    cardAddedReadyRef.current = false;
    pendingExitRef.current = false;
    setRevealVisible(false);
    setIsFetchingBill(false);
    setProxySessionUrl(null);
    setCardModalType('not_found');
    // On iOS, wait for WalletCardRevealModal's 260ms close transition so UIKit never drops the error Modal.
    later(() => setDuplicateModalVisible(true), Platform.OS === 'ios' ? 320 : 0);
  };

  return (
    <View style={styles.rootContainer}>
      {/* ── 1. UPPER BLACK SECTION WITH VIOLET GRADIENT & RADIAL GLOW ── */}
      <View style={[styles.blackSection, { height: defaultAddCardBlackHeight }]}>
        {/* Exact luxury black-to-violet gradient matching reference image and Screens.html (#home-black-section) */}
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
          {/* Linear vertical depth gradient */}
          <LinearGradient
            colors={['#181028', '#140E22', '#0D0916', '#09090B']}
            locations={[0, 0.32, 0.68, 1.0]}
            style={StyleSheet.absoluteFill}
          />
          {/* Centered atmospheric radial violet glow matching reference image (#211637 peak at cy=20%) */}
          {Platform.OS !== 'web' && (
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Defs>
                <RadialGradient
                  id="homeAmbientVioletGlowAddCard"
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
              <Rect width="100%" height="100%" fill="url(#homeAmbientVioletGlowAddCard)" />
            </Svg>
          )}
        </View>

        {/* Top Bar: Clean Centered Title matching Screens.html (#add-card-stage-title) */}
        <View style={[styles.stageViewAddCard, { paddingTop: topPadding + 4 }]}>
          <Animated.View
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
            <Text style={styles.addCardStageTitle}>Link Credit Card</Text>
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
                  <View style={styles.cardBankWrap}>
                    <View style={styles.cardLogoBox}>
                      {pickedBank ? (
                        <Image
                          source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                          style={styles.cardBankLogoImg}
                          contentFit="contain"
                        />
                      ) : null}
                    </View>
                    <Text style={styles.cardBankName} numberOfLines={1}>
                      {pickedBank ? selectedBank.name : ''}
                    </Text>
                  </View>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={2}>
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
                    style={styles.emvChip}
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
                  <Text style={styles.cardNumberText}>
                    {`•••• •••• •••• ${last4.padEnd(4, '•')}`}
                  </Text>
                </View>

                {/* Card Row 4: Cardholder & Network (from the card number) */}
                <View style={styles.cardRow4}>
                  <View>
                    <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                    <Text style={styles.cardMetaValue}>{cardholder || 'CIKKA MEMBER'}</Text>
                  </View>
                </View>
              </Animated.View>
            </Animated.View>
          </View>
        </View>
      </View>

      {/* ── 2. LOWER WHITE SHEET (EXPLORE SECTION / ADD CARD FORM) ── */}
      <Animated.View
        style={[
          styles.whiteSheet,
          {
            transform: [
              {
                translateY: sheetPullTranslateY,
              },
            ],
          },
        ]}
      >
        <ScrollView
          ref={sheetScrollRef}
          style={styles.sheetScroll}
          contentContainerStyle={[
            styles.sheetScrollContent,
            { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 28 },
          ]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={keyboardHeight > 0 && !isDraggingSheet}
          bounces={keyboardHeight > 0}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.addCardTabContainer}>
            {/* Pull handle indicator matching Screens.html (.sheet-pull-handle) */}
            <View style={styles.sheetPullPillWrap}>
              <View style={styles.sheetPullPill} />
            </View>

            {/* Header: Card Credentials + Close 'X' button */}
            <View style={styles.addCardHeaderBar}>
              <View style={{ flex: 1 }}>
                <Text style={styles.addCardHeaderTitle}>Card Credentials</Text>
                <Text style={styles.addCardHeaderSub} numberOfLines={1}>Manage cards, due reminders and bill payments</Text>
              </View>
              <TouchableOpacity accessibilityLabel="Go back"
                onPress={handleClose}
                style={styles.addCardCloseBtn}
                activeOpacity={0.75}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            {/* Card number: the bank is detected from it */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Card number</Text>
              <View style={styles.last4InputWrap}>
                <TextInput
                  ref={last4Ref}
                  value={digits.replace(/(\d{4})(?=\d)/g, '$1 ')}
                  onChangeText={(t) => setCardNumber(t.replace(/\D/g, '').slice(0, 16))}
                  placeholder="1234 5678 9012 3456"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  autoComplete="off"
                  textContentType="none"
                  importantForAutofill="noExcludeDescendants"
                  maxLength={19}
                  style={styles.last4TextInput}
                  onFocus={() => handleInputFocus(120)}
                  returnKeyType="done"
                  onSubmitEditing={handleLinkCardSubmit}
                  editable={!isFetchingBill}
                />
              </View>
              {digits.length >= 8 ? <Text
                numberOfLines={1}
                style={{ fontSize: 11.5, marginTop: 6, color: pickedBank ? '#15803d' : iinCurrent && iinCurrent.status !== 'loading' && iinCurrent.status !== 'ok' ? '#b91c1c' : '#64748b' }}
              >
                {pickedBank
                  ? `${pickedBank.name} detected`
                  : iinCurrent?.status === 'loading'
                    ? 'Detecting your bank…'
                    : iinCurrent?.status === 'ok'
                      ? "This bank isn't supported yet"
                      : iinCurrent?.status === 'not_found'
                        ? "We couldn't recognise this card number"
                        : iinCurrent?.status === 'unavailable'
                          ? "Couldn't detect the bank. Check your connection"
                          : ''}
              </Text> : null}
            </View>

            {/* Which mobile number is registered with this card at the bank (only when an alternate exists) */}
            {alternatePhone ? (
              <View style={styles.formGroup}>
                <Text style={styles.phonePickLabel}>Mobile number registered with this card</Text>
                <View style={styles.phonePickRow}>
                  {[
                    { key: 'main', label: 'Main', value: resolvedPhone || mainPhone10, active: !useAlternate },
                    { key: 'alt', label: 'Alternate', value: alternatePhone, active: useAlternate },
                  ].map((o) => (
                    <TouchableOpacity
                      key={o.key}
                      style={[styles.phonePickOption, o.active && styles.phonePickOptionActive]}
                      onPress={() => setUseAlternate(o.key === 'alt')}
                      activeOpacity={0.85}
                      disabled={isFetchingBill}
                    >
                      <View style={[styles.phonePickRadio, o.active && styles.phonePickRadioActive]}>
                        {o.active ? <View style={styles.phonePickRadioDot} /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.phonePickOptionLabel}>{o.label}</Text>
                        <Text style={styles.phonePickOptionValue}>+91 {o.value}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 12, color: '#71717A', textAlign: 'center', marginBottom: 10 }}>
              Your full number is never stored. Only the last 4 digits stay.
            </Text>
            {/* 3. CTA Button: Link Card & Fetch Bills */}
            <TouchableOpacity
              style={[styles.submitCardBtn, (!formComplete) && { opacity: 0.45 }]}
              onPress={handleLinkCardSubmit}
              activeOpacity={0.88}
              disabled={isFetchingBill || !formComplete}
            >
              {isFetchingBill ? (
                <Text style={styles.submitCardBtnText}>Fetching Bill from Bank...</Text>
              ) : (
                <>
                  <Text style={styles.submitCardBtnText}>Link Card &amp; Fetch Bills</Text>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Line x1="5" y1="12" x2="19" y2="12" />
                    <Polyline points="12 5 19 12 12 19" />
                  </Svg>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Animated.View>



      {/* Duplicate Card Warning Modal */}
      <CardDuplicateModal
        visible={duplicateModalVisible}
        onClose={() => setDuplicateModalVisible(false)}
        bankName={selectedBank?.name}
        bankId={selectedBank?.id}
        last4={last4}
        type={cardModalType}
      />

      {/* ── WHITE BOTTOM-SHEET WALLET CARD REVEAL ANIMATION ── */}
      {/* Hidden on any error (errors clear isFetchingBill) */}
      <WalletCardRevealModal
        visible={revealVisible && isFetchingBill}
        cardReady={cardSaved}
        onAnimationComplete={handleWalletAnimationDone}
        cardDetails={{
          bankId: selectedBank.id,
          bankName: selectedBank.name,
          last4,
          cardholder,
          expiry,
          network: undefined,
          bgGradient: selectedBank.bgGradient,
          logoSource: selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id],
        }}
        onGotIt={handleRevealGotIt}
      />

      {/* Card design step: every design for this bank, network and card type */}
      <CardVariantPickerSheet
        visible={variantSheetVisible}
        mode="pick"
        bankName={selectedBank.name}
        bankId={variantBankId}
        cardType={testCard ? 'credit' : iinCurrent?.info?.type}
        subType={iinCurrent?.info?.subType}
        suggestedArtIds={variantSuggestions}
        lockedArtIds={lockedArt}
        hideSearch
        network={variantNetwork}
        last4={last4}
        currentArtId={testCard?.art}
        onAddCard={handlePickVariant}
        onCustomize={leaveScreen}
        onClose={leaveScreen}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  phonePickLabel: { fontSize: 11, fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  phonePickRow: { flexDirection: 'row', gap: 10 },
  phonePickOption: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' },
  phonePickOptionActive: { backgroundColor: '#faf5ff', borderColor: '#a855f7' },
  phonePickRadio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center' },
  phonePickRadioActive: { borderColor: '#7c3aed' },
  phonePickRadioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#7c3aed' },
  phonePickOptionLabel: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  phonePickOptionValue: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginTop: 1 },
  rootContainer: {
    flex: 1,
    backgroundColor: '#09090b',
  },
  blackSection: {
    width: '100%',
    backgroundColor: '#09090b',
    position: 'relative',
    overflow: 'hidden',
  },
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

  /* Lower White Sheet */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#ffffff',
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
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 95,
  },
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
});
