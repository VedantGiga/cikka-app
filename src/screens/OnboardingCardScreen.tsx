import { attachKycNameFromCard } from '@/api/kyc';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import { lookupCardIin, type CardIinInfo } from '@/api/cardIin';
import { bankIdFromName } from '@/constants/cardArtLibrary';
import { testCardArtFor } from '@/utils/cardBin';
import { presetArtKey, savePresetArt } from '@/components/card/LifestyleCardArt';
import { BANK_IMAGE_MAP, BankItem, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { CardDuplicateModal } from '@/components/pay/CardDuplicateModal';
import { ReflectingAnimationModal } from '@/components/pay/ReflectingAnimationModal';
import { getBillerForBank } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { isDuplicateCard, useCards, type AppCardItem } from '@/context/CardContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { fetchBillForNewCard } from '@/services/cardRefetch.service';
import type { FetchedBillData } from '@/types/billFetch';
import { NEUTRAL_CARD_GRADIENT } from '@/utils/cardBin';
import { AUTH_STORAGE_KEYS } from '@/utils/sessionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, CreditCard, ShieldCheck } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Keyboard,
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  Vibration,
  View,
} from 'react-native';
import {
  ScaledKeyboardAvoidingView as KeyboardAvoidingView,
  useScaledWindowDimensions as useWindowDimensions,
} from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export interface OnboardingCardScreenProps {
  onSuccess?: (cardholderName?: string, cardArt?: string) => void;
  registeredName?: string;
  phone?: string;
}

/** Max time (from submit) to wait for the BBPS bill fetch before saving the card without it.
 *  The server fetch (Setu link + form + up to 8 polls) takes ~8-15 s, so this must be longer than that
 *  (same 28 s as the Add Card screens; the request itself times out at 25 s). */
const LINKING_DEADLINE_MS = 28000;

export default function OnboardingCardScreen({
  onSuccess,
  registeredName,
  phone,
}: OnboardingCardScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: winWidth } = useWindowDimensions();
  const cardWidth = Math.min(312, Math.max(244, Math.min(winWidth || 390, 440) - 44));
  const cardHeight = Math.round(cardWidth / 1.586); // Exact ISO/IEC 7810 ID-1 standard ratio
  const later = useSafeTimeout();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20) + 8;
  const bottomPadding = Math.max(insets.bottom, 24);
  const { cards, addCard } = useCards();
  const { user, updateUserProfile } = useAuth();

  // The user types the full card number so the bank can be detected (no bank selector). PCI: the full number
  // stays in this component's memory only. Only the first 8 digits (the IIN) are sent for the bank lookup;
  // only the last 4 digits are used from here on. It is never stored, logged or sent anywhere else.
  const [cardNumber, setCardNumber] = useState('');
  const [iinState, setIinState] = useState<{ prefix: string; status: 'loading' | 'ok' | 'not_found' | 'unavailable'; info?: CardIinInfo } | null>(null);
  const digits = cardNumber.replace(/\D/g, '');
  const fullLength = /^3[47]/.test(digits) ? 15 : 16;
  const numberComplete = digits.length === fullLength;
  const last4 = numberComplete ? digits.slice(-4) : '';
  // The bank shows as soon as 6 digits are typed (refined at 8), not only once the number is complete.
  const iinPrefix = digits.length >= 8 ? digits.slice(0, 8) : digits.length >= 6 ? digits.slice(0, 6) : null;
  // Keep showing the 6-digit result while the 8-digit one loads (no flicker); drop it once the typed digits no longer match.
  const iinCurrent = iinState && digits.startsWith(iinState.prefix) ? iinState : null;
  // Test cards (allow-listed accounts only) are recognised on the device.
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
  const formComplete = Boolean(pickedBank) && numberComplete;
  const selectedBank: BankItem = pickedBank || {
    id: 'other',
    name: '',
    network: 'VISA',
    bgGradient: NEUTRAL_CARD_GRADIENT,
    logoComponent: <CreditCard size={18} color="#FFFFFF" />,
  };
  useEffect(() => {
    if (!iinPrefix || testCardArtFor(digits)) return;
    let alive = true;
    setIinState((prev) => (prev && prev.status === 'ok' && iinPrefix.startsWith(prev.prefix) ? prev : { prefix: iinPrefix, status: 'loading' }));
    const t = setTimeout(() => {
      (async () => {
        let r = await lookupCardIin(iinPrefix);
        // Some issuers are only registered with a 6-digit IIN: retry with the first 6 digits.
        if (r.status !== 'ok' && iinPrefix.length > 6) {
          const r6 = await lookupCardIin(iinPrefix.slice(0, 6));
          if (r6.status === 'ok' || r.status === 'unavailable') r = r6;
        }
        if (!alive) return;
        if (r.status === 'ok') {
          setIinState({ prefix: iinPrefix, status: 'ok', info: r.info });
        } else {
          // A failed 8-digit refinement must not wipe a good 6-digit result.
          setIinState((prev) => (prev && prev.status === 'ok' && iinPrefix.startsWith(prev.prefix) ? prev : { prefix: iinPrefix, status: r.status }));
        }
      })();
    }, 100);
    return () => { alive = false; clearTimeout(t); };
  }, [iinPrefix]);
  const expiry = '';
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
  const [cardModalType, setCardModalType] = useState<'duplicate' | 'not_found'>('duplicate');
  const [reflectingModalVisible, setReflectingModalVisible] = useState(false);

  // Shown on the preview until Setu returns the real cardholder name.
  const getInitialName = () => {
    const raw = registeredName || user?.name || '';
    if (raw) {
      return raw.trim().toUpperCase();
    }
    return 'CIKKA MEMBER';
  };

  const cardholder = getInitialName();
  const [focusedField, setFocusedField] = useState<'last4' | 'cardholder' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingBill, setIsFetchingBill] = useState(false);
  const [proxySessionUrl, setProxySessionUrl] = useState<string | null>(null);
  const [resolvedPhone, setResolvedPhone] = useState<string>(() => {
    const raw = phone || user?.phone || '';
    return raw.replace(/\D/g, '').slice(-10);
  });
  const hasCompletedLinkingRef = useRef(false);
  const safetyTimerRef = useRef<any>(null);
  const cardAddedReadyRef = useRef(false);
  const pendingCardholderRef = useRef<string | undefined>(undefined);
  const animationCompletedRef = useRef(false);
  const cancelledByUserRef = useRef(false);

  useEffect(() => {
    let p = (phone || user?.phone || '').replace(/\D/g, '').slice(-10);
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
  }, [phone, user?.phone]);

  useEffect(() => {
    return () => {
      if (safetyTimerRef.current) {
        clearTimeout(safetyTimerRef.current);
      }
    };
  }, []);

  // Keyboard avoidance: responsive scale & lift so all fields, CTA button, and privacy note stay fully visible
  const scrollViewRef = useRef<ScrollView>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const keyboardAnim = useState(() => new Animated.Value(0))[0];
  const vpScaleRef = useViewportScaleRef();

  useEffect(() => {
    const onKeyboardShow = (e: any) => {
      const height = (e?.endCoordinates?.height || 280) / vpScaleRef.current;
      setKeyboardHeight(height);
      if (Platform.OS === 'android') {
        if (UIManager.setLayoutAnimationEnabledExperimental) {
          UIManager.setLayoutAnimationEnabledExperimental(true);
        }
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setIsKeyboardOpen(true);
      Animated.timing(keyboardAnim, {
        toValue: 1,
        duration: Platform.OS === 'ios' ? (e?.duration || 250) : 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };

    const onKeyboardHide = (e: any) => {
      if (Platform.OS === 'android') {
        if (UIManager.setLayoutAnimationEnabledExperimental) {
          UIManager.setLayoutAnimationEnabledExperimental(true);
        }
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setIsKeyboardOpen(false);
      setKeyboardHeight(0);
      Animated.timing(keyboardAnim, {
        toValue: 0,
        duration: Platform.OS === 'ios' ? (e?.duration || 220) : 220,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    };

    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvt, onKeyboardShow);
    const subHide = Keyboard.addListener(hideEvt, onKeyboardHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  const handleFieldFocus = (field: 'last4' | 'cardholder') => {
    setFocusedField(field);
    if (field === 'cardholder') {
      later(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    }
  };

  // 3D floating and metallic sheen physics engine
  const floatAnim = useState(() => new Animated.Value(0))[0];
  const sheenAnim = useState(() => new Animated.Value(0))[0];
  const entranceAnim = useState(() => new Animated.Value(0))[0];

  // Staged entrance animation
  useEffect(() => {
    Animated.timing(entranceAnim, {
      toValue: 1,
      duration: 550,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    }).start();

    // Subtle 3D float
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Metallic sheen sweep
    Animated.loop(
      Animated.sequence([
        Animated.delay(1200),
        Animated.timing(sheenAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.delay(2600),
      ])
    ).start();
  }, []);

  const last4Ref = useRef<TextInput>(null);
  // Card art shown on the "card linked" screen (test mapping until the art API exists).
  const cardArtRef = useRef<string | undefined>(undefined);

  const finishCardAddition = async (billData?: FetchedBillData, extra?: Partial<AppCardItem>) => {
    if (hasCompletedLinkingRef.current) return;
    hasCompletedLinkingRef.current = true;

    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    setProxySessionUrl(null);
    setIsFetchingBill(false);
    setIsSubmitting(false);

    try {
      Vibration.vibrate([25, 30, 25]);
    } catch (e) { }

    let formattedDue = '₹0.00';
    let formattedMinDue = '₹0.00';
    let parsedDueDate: Date | null = null;
    let dueText = 'Due upcoming';

    const parseIndianBankDate = (dateStr: string): Date | null => {
      if (!dateStr) return null;
      const trimmed = dateStr.trim();
      let parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) return parsed;
      const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const month = parseInt(dmyMatch[2], 10) - 1;
        const year = parseInt(dmyMatch[3], 10);
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) return d;
      }
      const dMonYMatch = trimmed.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,9})[\s\-]+(\d{4})$/);
      if (dMonYMatch) {
        const day = parseInt(dMonYMatch[1], 10);
        const monthStr = dMonYMatch[2].slice(0, 3).toLowerCase();
        const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        const monthIdx = months.indexOf(monthStr);
        const year = parseInt(dMonYMatch[3], 10);
        if (monthIdx !== -1) {
          const d = new Date(year, monthIdx, day);
          if (!isNaN(d.getTime())) return d;
        }
      }
      return null;
    };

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

    const finalCardholder = (billData?.customerName || cardholder || 'CIKKA MEMBER').toUpperCase();
    // KYC: the PAN step no longer asks for a name — the backend takes it from Setu's response.
    attachKycNameFromCard(billData?.customerName);

    // Keep the card art on this card so Cikka Pay shows it too.
    if (cardArtRef.current) {
      savePresetArt(presetArtKey({ name: selectedBank.name, last4 }), cardArtRef.current).catch(() => { });
    }
    try {
      await addCard({
        name: selectedBank.name,
        bankName: selectedBank.name,
        last4: (last4 || '').replace(/\D/g, '').slice(-4),
        expiry: expiry || '',
        cardholder: finalCardholder,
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
        bankType: (selectedBank.id as any) || 'other',
        ...(billData ? { lastFetchedAt: new Date().toISOString(), billNumber: billData.billNumber, billDate: billData.billDate, customerName: billData.customerName } : {}),
        ...(extra || {}),
      });
      // Remember on this device that the mandatory first card is done, so a reload never re-forces it.
      if (user?.id) AsyncStorage.setItem('onboarding_card_done:' + user.id, '1').catch(() => { });
      // No card art is picked during onboarding. Remember this first card so Cikka Pay puts a "1" on its Card Art button.
      if (user?.id && !cardArtRef.current) {
        AsyncStorage.setItem('first_card_art_hint:' + user.id, presetArtKey({ bankName: selectedBank.name, name: selectedBank.name, last4 })).catch(() => { });
      }
    } catch (e: any) {
      if (e?.code === 'CARD_ALREADY_EXISTS') {
        setIsSubmitting(false);
        setIsFetchingBill(false);
        setReflectingModalVisible(false);
        setCardModalType('duplicate');
        later(() => setDuplicateModalVisible(true), Platform.OS === 'ios' ? 260 : 0);
        return;
      }
      console.warn('[OnboardingCard] Card submission error:', e);
    }

    if (
      finalCardholder &&
      finalCardholder !== 'CIKKA MEMBER' &&
      (!user?.name || user.name === 'Cikka Member')
    ) {
      try {
        updateUserProfile({ name: finalCardholder });
      } catch (e) { }
    }

    if (cancelledByUserRef.current) return;

    // The welcome screen greets the user with the first name Setu returned (nothing else).
    pendingCardholderRef.current = billData?.customerName || undefined;
    cardAddedReadyRef.current = true;
    if (animationCompletedRef.current) {
      setReflectingModalVisible(false);
      onSuccess?.(pendingCardholderRef.current, cardArtRef.current);
    }
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (isSubmitting || isFetchingBill) return;
    if (!formComplete) return;
    cardArtRef.current = undefined;
    hasCompletedLinkingRef.current = false;
    cardAddedReadyRef.current = false;
    pendingCardholderRef.current = undefined;
    animationCompletedRef.current = false;
    cancelledByUserRef.current = false;
    setIsSubmitting(true);
    setIsFetchingBill(true);

    try {
      Vibration.vibrate([20, 30, 20]);
    } catch (e) { }

    const bankMeta = getBillerForBank(selectedBank.id);
    const cleanLast4 = (last4 || '').replace(/\D/g, '').slice(-4);

    if (isDuplicateCard(cards, selectedBank.name, cleanLast4, selectedBank.id)) {
      setIsSubmitting(false);
      setIsFetchingBill(false);
      setReflectingModalVisible(false);
      setCardModalType('duplicate');
      setDuplicateModalVisible(true);
      return;
    }

    setReflectingModalVisible(true);

    // One overall linking deadline measured from submit (not from session creation), so the
    // card is always saved before the reflecting animation ends (COMPLETE_AT 7.25s) and the
    // success splash follows instantly — no empty screen while a slow BBPS fetch finishes.
    // Bills that miss it can be fetched later with the Fetch Due button.
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    safetyTimerRef.current = setTimeout(() => {
      if (!hasCompletedLinkingRef.current) {
        console.warn('[OnboardingCard] Linking deadline reached - continuing onboarding flow');
        handleCardFetchError('TIMEOUT');
      }
    }, LINKING_DEADLINE_MS);

    // Test cards (allow-listed test accounts only): no Setu fetch; the animation plays and the card is added.
    // No card art is applied in onboarding, test cards included: the card is added without a bill and its art is
    // chosen later in Cikka Pay (Card Art), like every other first card.
    if (testCard) {
      finishCardAddition();
      return;
    }

    let phoneToUse = (resolvedPhone || phone || user?.phone || '').replace(/\D/g, '').slice(-10);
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
    if (phoneToUse && phoneToUse !== resolvedPhone) {
      setResolvedPhone(phoneToUse);
    }

    console.log(`[OnboardingCard] Starting headless Setu proxy fetch for ${selectedBank.name} (${bankMeta.billerId}), phone: ${phoneToUse ? '***' + phoneToUse.slice(-4) : 'none'}, last4: ${cleanLast4}`);

    // ADD_CARD fetch goes through the counted server path (enforces the once-per-cycle rule, logs the Setu call, caches the bill).
    // Fallback deadline already armed at submit (LINKING_DEADLINE_MS).
    const outcome = await fetchBillForNewCard({ billerId: bankMeta.billerId, last4: cleanLast4, mobileNumber: phoneToUse, autoFetchConsent: true });
    // The deadline already handled this attempt (error modal / card added without a bill): ignore the late result.
    if (!safetyTimerRef.current) return;
    // A card is added only with a real bill from the issuer. "ok" without a bill (server cooldown after an
    // earlier failed attempt) is not a success, so it is not added as a bill-less card.
    if (outcome.ok && outcome.billData) finishCardAddition(outcome.billData, outcome.extra);
    else handleCardFetchError(outcome.ok ? 'FETCH_COOLDOWN' : outcome.reason);
  };

  // No fallback: a card is only added when the issuer bill fetch really succeeded (or the issuer says
  // there is genuinely nothing due). Any other outcome shows the "couldn't find this card" modal and the
  // user can correct the details or try again. Same behaviour as the Add Card screen.
  const handleCardFetchError = (reason?: string) => {
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (cancelledByUserRef.current) return;
    if (reason && /no.?bill.?due|no.?bills.?due|no.?outstanding|already.?paid|zero.?due|no.?amount.?due/i.test(reason)) {
      finishCardAddition({ billAmount: '0.00', minDue: '0.00', dueDate: '' });
      return;
    }
    console.warn('[OnboardingCard] Card fetch failed, card not added:', reason);
    hasCompletedLinkingRef.current = false;
    cardAddedReadyRef.current = false;
    animationCompletedRef.current = false;
    pendingCardholderRef.current = undefined;
    setProxySessionUrl(null);
    setReflectingModalVisible(false);
    setIsSubmitting(false);
    setIsFetchingBill(false);
    setCardModalType('not_found');
    later(() => setDuplicateModalVisible(true), Platform.OS === 'ios' ? 260 : 0);
  };

  const handleCloseReflectingModal = () => {
    cancelledByUserRef.current = true;
    setReflectingModalVisible(false);
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    hasCompletedLinkingRef.current = false;
    cardAddedReadyRef.current = false;
    pendingCardholderRef.current = undefined;
    animationCompletedRef.current = false;
    setProxySessionUrl(null);
    setIsSubmitting(false);
    setIsFetchingBill(false);
  };

  const handleReflectingAnimationComplete = () => {
    if (cancelledByUserRef.current) return;
    animationCompletedRef.current = true;
    if (cardAddedReadyRef.current) {
      setReflectingModalVisible(false);
      onSuccess?.(pendingCardholderRef.current, cardArtRef.current);
    }
  };

  // Interpolated float transforms
  const cardFloatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });
  const cardTilt = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '0.7deg'],
  });

  // Dynamic keyboard responsive transforms: header gently compacts while card stays full-size
  const headerKeyboardScale = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.82],
  });
  const headerKeyboardShiftY = keyboardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  // Metallic sheen sweep
  const sheenTranslateX = sheenAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-cardWidth, cardWidth * 1.5],
  });
  const sheenOpacity = sheenAnim.interpolate({
    inputRange: [0, 0.2, 0.7, 1],
    outputRange: [0, 0.16, 0.12, 0],
  });

  const headerOpacity = entranceAnim;
  const headerTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
  });

  const cardOpacity = entranceAnim;
  const cardScale = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.93, 1],
  });

  const formTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Atmospheric ambient glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient
              id="bgGlow"
              cx="50%"
              cy="15%"
              rx="90%"
              ry="70%"
              r="90%"
              fx="50%"
              fy="15%"
            >
              <Stop offset="0%" stopColor="#1E1430" stopOpacity={0.7} />
              <Stop offset="50%" stopColor="#110D1D" stopOpacity={0.4} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#bgGlow)" />
        </Svg>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: isKeyboardOpen
                ? Math.max(insets.top, Platform.OS === 'ios' ? 44 : 16) + 4
                : topPadding,
              paddingBottom: isKeyboardOpen
                ? (Platform.OS === 'ios' ? 16 : Math.max(keyboardHeight * 0.45, 60))
                : bottomPadding + 28,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Title with smooth animation synced to keyboard */}
          <Animated.View
            style={[
              isKeyboardOpen ? styles.headerWrapCompact : styles.headerWrap,
              {
                opacity: headerOpacity,
                transform: [
                  { translateY: Animated.add(headerTranslateY, headerKeyboardShiftY) },
                  { scale: headerKeyboardScale },
                ],
              },
            ]}
          >
            <Text style={styles.title}>Add your first card on Cikka</Text>
            <Text style={[styles.subtitle, isKeyboardOpen && styles.subtitleCompact]}>
              Used solely to manage your cards, due reminders, and bill payments
            </Text>
          </Animated.View>

          {/* Interactive Floating Card Preview - keeps full size when keyboard opens */}
          <Animated.View
            style={[
              styles.cardStage,
              isKeyboardOpen && { marginVertical: 4 },
              {
                height: cardHeight + (isKeyboardOpen ? 8 : 14),
                opacity: cardOpacity,
                transform: [
                  { scale: cardScale },
                  { translateY: cardFloatY },
                  { rotateZ: cardTilt },
                ],
              },
            ]}
          >
            <View style={[styles.liveCard, { width: cardWidth, height: cardHeight }]}>
              {/* Dynamic Bank Gradient Surface */}
              <LinearGradient
                colors={selectedBank.bgGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Dynamic Metallic Sheen */}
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

              {/* Row 1: Selected Bank Logo + Name + Contactless Wave */}
              <View style={styles.cardRow1}>
                <View style={styles.cardBankWrap}>
                  {(
                    <View style={styles.cardLogoBox}>
                      {selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id] ? (
                        <Image
                          source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                          style={styles.cardLogoImg}
                          resizeMode="contain"
                        />
                      ) : (
                        selectedBank.logoComponent || <CreditCard size={18} color="#FFFFFF" />
                      )}
                    </View>
                  )}
                  <Text style={styles.cardBankName} numberOfLines={1}>
                    {selectedBank.name}
                  </Text>
                </View>

                {/* Contactless Wave 3-Arc SVG */}
                <Svg
                  width={18}
                  height={18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="rgba(255,255,255,0.7)"
                  strokeWidth={2}
                >
                  <Path d="M8.5 16.5a5 5 0 0 1 0-9" strokeLinecap="round" />
                  <Path d="M12 19a8.5 8.5 0 0 1 0-14" strokeLinecap="round" />
                  <Path d="M15.5 21.5a12 12 0 0 1 0-19" strokeLinecap="round" />
                </Svg>
              </View>

              {/* Row 2: Authentic EMV Smart Chip */}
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

              {/* Row 3: Masked Card Number */}
              <View style={styles.cardNumberRow}>
                <Text style={styles.cardNumberText}>
                  {`•••• •••• •••• ${last4.padEnd(4, '•')}`}
                </Text>
              </View>

              {/* Row 4: Cardholder & Expiry */}
              <View style={styles.cardRow4}>
                <View style={styles.cardMetaBlock}>
                  <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                  <Text style={styles.cardMetaValue} numberOfLines={1}>
                    {cardholder ? cardholder.toUpperCase() : 'CIKKA MEMBER'}
                  </Text>
                </View>

              </View>
            </View>
          </Animated.View>

          {/* Form Fields Stack matching AddCardScreen Structure */}
          <Animated.View
            style={[
              styles.formStack,
              { opacity: entranceAnim, transform: [{ translateY: formTranslateY }] },
            ]}
          >
            {/* 1. Card number: the bank is detected from it (no bank selector) */}
            <View style={styles.maskedInputBox}>
              <TextInput
                ref={last4Ref}
                value={digits.replace(/(\d{4})(?=\d)/g, '$1 ')}
                onChangeText={(t) => setCardNumber(t.replace(/\D/g, '').slice(0, 16))}
                placeholder="Card number"
                placeholderTextColor="#52525B"
                keyboardType="number-pad"
                autoComplete="off"
                textContentType="none"
                importantForAutofill="noExcludeDescendants"
                maxLength={19}
                style={styles.last4TextInput}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                onFocus={() => handleFieldFocus('last4')}
                onBlur={() => setFocusedField(null)}
                editable={!isSubmitting && !isFetchingBill}
              />
            </View>
            {digits.length >= 6 ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.detectText,
                  pickedBank
                    ? styles.detectOk
                    : iinCurrent && iinCurrent.status !== 'loading' && iinCurrent.status !== 'ok'
                      ? styles.detectBad
                      : null,
                ]}
              >
                {pickedBank
                  ? `${pickedBank.name} detected`
                  : iinCurrent?.status === 'loading'
                    ? 'Detecting your bank…'
                    : iinCurrent?.status === 'ok'
                      ? (iinCurrent.info?.issuerName ? `${iinCurrent.info.issuerName} isn't supported yet` : "This bank isn't supported yet")
                      : iinCurrent?.status === 'not_found'
                        ? "We couldn't recognise this card number"
                        : iinCurrent?.status === 'unavailable'
                          ? "Couldn't detect the bank. Check your connection"
                          : ''}
              </Text>
            ) : null}

            {/* 2. Primary Action Button */}
            <TouchableOpacity
              style={[
                styles.submitBtn,
                (isSubmitting || isFetchingBill || !formComplete) && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={isSubmitting || isFetchingBill || !formComplete}
              activeOpacity={0.88}
            >
              {(isSubmitting || isFetchingBill) ? (
                <ActivityIndicator size="small" color="#000000" style={{ marginRight: 8 }} />
              ) : null}
              <Text
                style={[
                  styles.submitBtnText,
                  (isSubmitting || isFetchingBill) && styles.submitBtnTextDisabled,
                ]}
              >
                {(isSubmitting || isFetchingBill) ? 'Verifying with Bharat Connect...' : 'Verify & Link Card'}
              </Text>
              {!(isSubmitting || isFetchingBill) && (
                <ArrowRight
                  size={18}
                  color="#000000"
                  strokeWidth={2.5}
                />
              )}
            </TouchableOpacity>

            {/* Safeguard Notice */}
            <View style={styles.safeguardRow}>
              <ShieldCheck size={14} color="#71717A" strokeWidth={2} />
              <Text style={styles.safeguardText}>
                No CVV. No PIN. Just your card number to fetch bills.
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>


      {/* Duplicate Card Warning Modal */}
      <CardDuplicateModal
        visible={duplicateModalVisible}
        onClose={() => setDuplicateModalVisible(false)}
        bankName={selectedBank?.name}
        bankId={selectedBank?.id}
        last4={last4}
        type={cardModalType}
      />

      {/* Full-Screen Reflecting Animation -> continues onboarding on completion */}
      <ReflectingAnimationModal
        visible={reflectingModalVisible}
        onClose={handleCloseReflectingModal}
        onAnimationComplete={handleReflectingAnimationComplete}
        bank={selectedBank}
        last4={last4}
        expiry={expiry}
        cardholder={cardholder}
      />

    </View >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerWrap: {
    width: '100%',
    marginBottom: 10,
    alignItems: 'center',
  },
  headerWrapCompact: {
    width: '100%',
    marginBottom: 4,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#A1A1AA',
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 320,
  },
  subtitleCompact: {
    opacity: 0.78,
  },
  cardStage: {
    marginVertical: 8,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveCard: {
    borderRadius: 18,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardSheenSweep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  cardRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardBankWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  cardLogoBox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLogoImg: {
    width: 26,
    height: 26,
  },
  cardBankName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.2,
    flex: 1,
  },
  cardChipRow: {
    marginTop: 6,
    marginBottom: 6,
  },
  emvChip: {
    width: 38,
    height: 28,
    borderRadius: 5,
    padding: 2,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipInner: {
    width: '100%',
    height: '100%',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 11,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipLineV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 11,
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  chipCenterCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  cardNumberRow: {
    marginVertical: 4,
  },
  cardNumberText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  cardRow4: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cardMetaBlock: {
    flex: 1.6,
  },
  cardMetaBlockCenter: {
    flex: 0.9,
  },
  cardMetaLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 7.5,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  cardMetaValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.8,
  },
  cardNetworkWrap: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  cardNetworkText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter_800ExtraBold',
    fontStyle: 'italic',
    letterSpacing: 0.8,
  },

  /* Form Fields Stack */
  formStack: {
    width: '100%',
    gap: 12,
    marginTop: 4,
  },
  inputGroup: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: '#71717A',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
    paddingLeft: 2,
  },

  /* Bank Picker Button */
  bankPickerBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankPickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  bankPickerLogoBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankPickerLogoImg: {
    width: 28,
    height: 28,
  },
  bankPickerName: {
    fontSize: 14.5,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  bankPickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  changeText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#8B5CF6',
  },

  /* Masked Last 4 Input */
  maskedInputBox: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dotsMask: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14.5,
    color: '#52525B',
    letterSpacing: 2,
  },
  detectText: { width: '100%', fontSize: 12, color: '#A1A1AA', marginTop: -6, marginBottom: 2, paddingHorizontal: 4 },
  detectOk: { color: '#4ADE80' },
  detectBad: { color: '#F87171' },
  last4TextInput: {
    flex: 1,
    height: '100%',
    fontSize: 15.5,
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
    includeFontPadding: false,
  },

  /* Grid Row */
  rowGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  standardInput: {
    width: '100%',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#141419',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    fontSize: 14.5,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
  inputFocused: {
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: '#141419',
    shadowOpacity: 0,
    elevation: 0,
  },

  /* Submit CTA Button */
  submitBtn: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 8,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  submitBtnDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    color: '#000000',
    letterSpacing: 0.2,
  },
  submitBtnTextDisabled: {
    color: 'rgba(0, 0, 0, 0.55)',
  },

  /* Safeguard row */
  safeguardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    paddingBottom: 16,
  },
  safeguardText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#71717A',
  },
});
