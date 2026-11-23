import { createBillpaySession } from '@/api/billpay';
import {
  AutoPayScheduleModal,
  AutoPaySuccessDetails,
  AutoPaySuccessModal,
} from '@/components/home/AutoPayScheduleModal';
import { BANK_IMAGE_MAP, BankItem, BankPickerModal, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { FloatingBottomNav } from '@/components/home/FloatingBottomNav';
import SavedCardsDrawerModal from '@/components/home/SavedCardsDrawerModal';
import { HeadlessSetuBillFetcher, type FetchedBillData } from '@/components/pay/HeadlessSetuBillFetcher';
import { getBillerForBank, getCardBillParams } from '@/constants/bankBillerMap';
import { useAuth } from '@/context/AuthContext';
import { useCards, type AppCardItem } from '@/context/CardContext';
import { useNavScrollHandlers } from '@/context/NavVisibilityContext';
import { useNotifications } from '@/context/NotificationContext';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import '@/utils/applyGlobalFont';
import { AUTH_STORAGE_KEYS, getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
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
    // 1. Check card.dueText as shown in Cikka Pay card UI (e.g. "in 7 days", "in 25 days", "Due tomorrow")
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

    // 2. Parse card.dueDate while filtering out any stale mock dates (e.g. "28 Oct" or past dates)
    let dateFromDueDate: Date | null = null;
    if (card.dueDate && typeof card.dueDate === 'string') {
      const trimmed = card.dueDate.trim();
      // ISO format YYYY-MM-DD or YYYY/MM/DD
      const isoMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
      if (isoMatch) {
        const d = new Date(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10) - 1, parseInt(isoMatch[3], 10));
        if (!isNaN(d.getTime())) return d;
      }
      // DD/MM/YYYY or DD-MM-YYYY
      const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
      if (dmyMatch) {
        const d = new Date(parseInt(dmyMatch[3], 10), parseInt(dmyMatch[2], 10) - 1, parseInt(dmyMatch[1], 10));
        if (!isNaN(d.getTime())) return d;
      }
      // DD Mon YYYY (e.g. "30 Nov 2026" or "30-Nov-2026")
      const dMonYMatch = trimmed.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,9})[\s\-]+(\d{4})/);
      if (dMonYMatch) {
        const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        const mIdx = months.indexOf(dMonYMatch[2].slice(0, 3).toLowerCase());
        if (mIdx !== -1) {
          const d = new Date(parseInt(dMonYMatch[3], 10), mIdx, parseInt(dMonYMatch[1], 10));
          if (!isNaN(d.getTime())) return d;
          // Exclude stale mock defaults
          if (!trimmed.toLowerCase().includes('28 oct') && !trimmed.toLowerCase().includes('28-oct')) {
            // ISO format YYYY-MM-DD or YYYY/MM/DD
            const isoMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
            if (isoMatch) {
              const d = new Date(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10) - 1, parseInt(isoMatch[3], 10));
              if (!isNaN(d.getTime())) dateFromDueDate = d;
            }
          }
          // Mon DD, YYYY (e.g. "Nov 30, 2026" or "Nov 30 2026")
          const monDYMatch = trimmed.match(/^([A-Za-z]{3,9})[\s\-]+(\d{1,2}),?[\s\-]+(\d{4})/);
          if (monDYMatch) {
            const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
            const mIdx = months.indexOf(monDYMatch[1].slice(0, 3).toLowerCase());
            if (mIdx !== -1) {
              const d = new Date(parseInt(monDYMatch[3], 10), mIdx, parseInt(monDYMatch[2], 10));
              if (!isNaN(d.getTime())) return d;
              if (!dateFromDueDate) {
                // DD/MM/YYYY or DD-MM-YYYY
                const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
                if (dmyMatch) {
                  const d = new Date(parseInt(dmyMatch[3], 10), parseInt(dmyMatch[2], 10) - 1, parseInt(dmyMatch[1], 10));
                  if (!isNaN(d.getTime())) dateFromDueDate = d;
                }
              }
              if (!dateFromDueDate) {
                // DD Mon YYYY (e.g. "30 Nov 2026")
                const dMonYMatch = trimmed.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,9})[\s\-]+(\d{4})/);
                if (dMonYMatch) {
                  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                  const mIdx = months.indexOf(dMonYMatch[2].slice(0, 3).toLowerCase());
                  if (mIdx !== -1) {
                    const d = new Date(parseInt(dMonYMatch[3], 10), mIdx, parseInt(dMonYMatch[1], 10));
                    if (!isNaN(d.getTime())) dateFromDueDate = d;
                  }
                }
              }
              if (!dateFromDueDate) {
                // Mon DD, YYYY (e.g. "Nov 30, 2026")
                const monDYMatch = trimmed.match(/^([A-Za-z]{3,9})[\s\-]+(\d{1,2}),?[\s\-]+(\d{4})/);
                if (monDYMatch) {
                  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
                  const mIdx = months.indexOf(monDYMatch[1].slice(0, 3).toLowerCase());
                  if (mIdx !== -1) {
                    const d = new Date(parseInt(monDYMatch[3], 10), mIdx, parseInt(monDYMatch[2], 10));
                    if (!isNaN(d.getTime())) dateFromDueDate = d;
                  }
                }
              }
              if (!dateFromDueDate) {
                const standard = new Date(trimmed);
                if (!isNaN(standard.getTime())) dateFromDueDate = standard;
              }
            }
            const standard = new Date(trimmed);
            if (!isNaN(standard.getTime())) return standard;
          }

          // 2. If explicit dueYear, dueMonthIdx, dueDay are stored
          if (card.dueYear && card.dueMonthIdx !== undefined && card.dueDay) {
            const d = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
            if (!isNaN(d.getTime())) return d;
          }
          let target: Date;
          let remainingDays: number;

          // 3. Fallback: card.dueDay relative to current month/next month
          if (card.dueDay && Number.isFinite(card.dueDay)) {
            if (dateFromDueDate && dateFromDueDate.getTime() >= today.getTime()) {
              // Valid upcoming due date from bill
              target = new Date(dateFromDueDate.getFullYear(), dateFromDueDate.getMonth(), dateFromDueDate.getDate());
              remainingDays = Math.max(0, Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
            } else if (daysFromDueText !== null && daysFromDueText >= 0) {
              // Synchronized directly with what Cikka Pay is showing on the card (e.g. "in 7 days")
              remainingDays = daysFromDueText;
              target = new Date(today.getTime() + daysFromDueText * 24 * 60 * 60 * 1000);
            } else if (card.dueDay && Number.isFinite(card.dueDay) && card.dueDay !== 28) {
              let d = new Date(now.getFullYear(), now.getMonth(), card.dueDay);
              if (d.getTime() < today.getTime()) {
                d = new Date(now.getFullYear(), now.getMonth() + 1, card.dueDay);
              }
              return d;
              target = d;
              remainingDays = Math.max(0, Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
            } else {
              // Default to 7 days upcoming, never overdue or stale Oct
              remainingDays = 7;
              target = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
            }

            // 4. Default: in 25 days
            return new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000);
            const dayNum = target.getDate();
            const monthShort = SHORT_MONTHS[target.getMonth()];

            let formattedCountdown = '';
            if (remainingDays === 0) {
              formattedCountdown = `Due today · ${dayNum} ${monthShort}`;
            } else if (remainingDays === 1) {
              formattedCountdown = `Due tomorrow · ${dayNum} ${monthShort}`;
            } else {
              formattedCountdown = `Due in ${remainingDays} days · ${dayNum} ${monthShort}`;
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
          const NotificationDot: React.FC<{ hasUnread: boolean }> = ({ hasUnread }) => {
            if (!hasUnread) return null;

            return (
              <View style={styles.notifDotWrap} pointerEvents="none">
                <View style={styles.purpleNotifDot} />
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
            const cardWidth = Math.min(296, appWidth - 44);
            const cardHeight = Math.round(cardWidth / 1.586);
            const blackSectionHeight = Math.min(Math.max(Math.round(appHeight * 0.386), 316), 342);
            const { user } = useAuth();
            const formatFirstName = (fullName?: string) => {
              if (!fullName) return 'Member';
              const first = fullName.trim().split(/\s+/)[0];
              if (!first || first.toLowerCase() === 'sujal' || first.toUpperCase() === 'DEV') {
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
            const { hasUnread, hasUnreadNotifsBadge, markNotificationsViewed, notifications } = useNotifications();
            const [hasUnreadNotifs, setHasUnreadNotifs] = useState(false);
            const [hasWalletUpdate, setHasWalletUpdate] = useState(false);

            // Sync notification dot with active unread status
            useEffect(() => {
              setHasUnreadNotifs(Boolean(hasUnreadNotifsBadge));
            }, [hasUnreadNotifsBadge]);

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

            // Authoritative Dues Calculation across all linked cards (total sum & earliest countdown)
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
              const now = new Date();
              const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

              if (total <= 0) {
                return {
                  totalAmount: 0,
                  amountFormatted: '0',
                  decimal: '.00',
                  dueText: 'No dues pending',
                  earliestCard: null,
                  hasDues: false,
                };
              }

              const mapped = cards.map((card) => {
                const target = parseCardDueDate(card, now, today);
                const targetDateOnly = new Date(target.getFullYear(), target.getMonth(), target.getDate());
                const diffTime = targetDateOnly.getTime() - today.getTime();
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                const res = resolveCardDue(card, now, today);
                return {
                  card,
                  target: targetDateOnly,
                  remainingDays: diffDays,
                  dayNum: targetDateOnly.getDate(),
                  monthShort: SHORT_MONTHS[targetDateOnly.getMonth()],
                  ...res,
                };
              });

              mapped.sort((a, b) => a.target.getTime() - b.target.getTime());
              const earliest = mapped[0];

              let dueCountdownText = '';
              if (earliest.remainingDays === 0) {
                dueCountdownText = `Due today · ${earliest.dayNum} ${earliest.monthShort}`;
              } else if (earliest.remainingDays === 1) {
                dueCountdownText = `Due tomorrow · ${earliest.dayNum} ${earliest.monthShort}`;
              } else if (earliest.remainingDays > 1) {
                dueCountdownText = `Due in ${earliest.remainingDays} days · ${earliest.dayNum} ${earliest.monthShort}`;
              } else {
                dueCountdownText = `${Math.abs(earliest.remainingDays)} days overdue · ${earliest.dayNum} ${earliest.monthShort}`;
              }

              return {
                totalAmount: total,
                amountFormatted: Math.floor(total).toLocaleString('en-IN'),
                decimal: (total % 1).toFixed(2).slice(1),
                dueText: dueCountdownText,
                dueText: earliest.formattedCountdown,
                earliestCard: earliest.card,
                hasDues: true,
              };
            }, [cards]);

            // AutoPay & Saved Cards Modal State
            const [autoPayModalVisible, setAutoPayModalVisible] = useState(false);
            const [savedCardsDrawerVisible, setSavedCardsDrawerVisible] = useState(false);
            const [autoPaySuccessModalVisible, setAutoPaySuccessModalVisible] = useState(false);
            const [autoPaySuccessDetails, setAutoPaySuccessDetails] = useState<AutoPaySuccessDetails | null>(null);

            const homeAutoPayCards = useMemo(() => {
              if (!cards || cards.length === 0) return undefined;
              const now = new Date();
              const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              return cards.map((c, idx) => {
                const parsedDate = parseCardDueDate(c, now, today);
                const res = resolveCardDue(c, now, today);
                return {
                  id: idx,
                  name: c.name,
                  last: c.last4,
                  dueAmount: c.dueAmount || c.balance || '₹0.00',
                  minDue: c.minDue || '₹1,000.00',
                  dueDate: c.dueDate || `${parsedDate.getDate()} ${SHORT_MONTHS[parsedDate.getMonth()]} ${parsedDate.getFullYear()}`,
                  dueDay: parsedDate.getDate(),
                  dueMonthIdx: parsedDate.getMonth(),
                  dueYear: parsedDate.getFullYear(),
                  dueDate: `${res.dayNum} ${res.monthShort} ${res.target.getFullYear()}`,
                  dueDay: res.dayNum,
                  dueMonthIdx: res.target.getMonth(),
                  dueYear: res.target.getFullYear(),
                  bankType: (c.bankType === 'hdfc' || c.bankType === 'icici' || c.bankType === 'axis' ? c.bankType : 'hdfc') as any,
                };
              });
            }, [cards]);

            // Add Card In-Place Mode State & Form Fields
            const [isAddCardMode, setIsAddCardMode] = useState(false);
            const [isAddCardMounted, setIsAddCardMounted] = useState(false);
            const [selectedBank, setSelectedBank] = useState<BankItem>(CIKKA_BANKS[0]);
            const [showBankPicker, setShowBankPicker] = useState(false);
            const [last4, setLast4] = useState('4820');
            const [expiry, setExpiry] = useState('12/28');
            const [cvv, setCvv] = useState('');
            const [cardholder, setCardholder] = useState(() => {
              if (user?.name && !user.name.toLowerCase().includes('sujal') && !user.name.includes('DEV BYPASS')) {
                return user.name.toUpperCase();
              }
              return 'CIKKA MEMBER';
            });

            useEffect(() => {
              if (user?.name && !user.name.toLowerCase().includes('sujal') && !user.name.includes('DEV BYPASS')) {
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
            const addCardTransitionAnim = useRef(new Animated.Value(0)).current;
            const cardFloatAnim = useRef(new Animated.Value(0)).current;
            const cardSheenAnim = useRef(new Animated.Value(0)).current;

            // Sheet Expansion Animation matching Screens.html (0 = 65% height, 1 = 80% height)
            const [isSheetExpanded, setIsSheetExpanded] = useState(false);
            const [isDraggingSheet, setIsDraggingSheet] = useState(false);
            const sheetExpandAnim = useRef(new Animated.Value(0)).current;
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
            const dragPanResponder = useRef(
              PanResponder.create({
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
              })
            ).current;

            // Staged HTML-matching Entrance & Exit Animations
            // blackStage0 entrance: delay 0.04s, 0.48s cubic-bezier(0.16, 1, 0.3, 1), translateY 18->0, scale 0.99->1, opacity 0->1
            // tabView0 (butterTabIn): 0.42s cubic-bezier(0.16, 1, 0.3, 1), translateY 16->0, scale 0.985->1, opacity 0->1
            // Exit: 0.3s cubic-bezier(0.16, 1, 0.3, 1), translateY 0->-10, scale 1->0.99, opacity 1->0
            const isFirstRender = useRef(true);
            const prevActiveRef = useRef(isActive);
            const sheetScrollRef = useRef<ScrollView>(null);

            const enterHeaderAnim = useRef(new Animated.Value(1)).current;
            const enterSheetAnim = useRef(new Animated.Value(1)).current;
            const exitAnim = useRef(new Animated.Value(0)).current;

            // Staged Home reveal when coming from Welcome sequence (Name already docked, other elements assemble)
            const welcomeStagedAnim = useRef(new Animated.Value(fromWelcome ? 0 : 1)).current;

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
              sheetScrollRef.current?.scrollTo({ y: 0, animated: true });
              Animated.timing(addCardTransitionAnim, {
                toValue: 1,
                duration: 520,
                easing: CUBIC_BEZIER,
                useNativeDriver: true,
              }).start();
            };

            const closeAddCard = () => {
              Keyboard.dismiss();
              animateSheetExpansion(false);
              Animated.timing(addCardTransitionAnim, {
                toValue: 0,
                duration: 440,
                easing: CUBIC_BEZIER,
                useNativeDriver: true,
              }).start(() => {
                setIsAddCardMode(false);
                setIsAddCardMounted(false);
                onToggleAddCard?.(false);
              });
            };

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
              let parsedDueDate = new Date();
              parsedDueDate.setDate(parsedDueDate.getDate() + 25);
              let dueText = 'in 25 days';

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
                    if (diffDays > 1) {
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
              }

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
                  dueDate: parsedDueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
                  dueText,
                  dueDay: parsedDueDate.getDate(),
                  dueMonthIdx: parsedDueDate.getMonth(),
                  dueYear: parsedDueDate.getFullYear(),
                  balance: formattedDue,
                });
              } catch (_) { }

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

            const handleLinkCardSubmit = async () => {
              if (isFetchingBill || hasCompletedLinkingRef.current) return;
              setIsFetchingBill(true);
              hasCompletedLinkingRef.current = false;

              const bankMeta = getBillerForBank(selectedBank.id);
              const cleanLast4 = (last4 || '4820').replace(/\D/g, '').slice(-4);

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
                const billParams = getCardBillParams(bankMeta.billerId, phoneToUse, cleanLast4);
                let session: { link: string; sessionId: string } | null = null;

                try {
                  session = await createBillpaySession({
                    categoryName: 'Credit Card',
                    billerId: bankMeta.billerId,
                    billParams,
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
                      finishCardAddition();
                    }
                  }, 25000);
                } else {
                  await finishCardAddition();
                }
              } catch (err) {
                await finishCardAddition();
              }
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
              outputRange: [0, -10],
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
                    {
                      height: blackSectionHeight,
                      paddingTop: topPadding,
                      opacity: headerOpacity,
                      transform: [{ translateY: headerTranslateY }, { scale: headerScale }],
                    },
                  ]}
                >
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
                            id="homeAmbientVioletGlow"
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
                        <Rect width="100%" height="100%" fill="url(#homeAmbientVioletGlow)" />
                      </Svg>
                    )}
                  </View>

                  {/* HOME STAGE VIEW 0 (Dues, Greeting, Action Pills) */}
                  {(!isAddCardMode || isAddCardMounted) && (
                    <Animated.View
                      style={[
                        styles.stageView0,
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
                      <View style={styles.headerRow}>
                        <View style={styles.greetingWrap}>
                          <Animated.Text
                            style={[
                              styles.greetingText,
                              fromWelcome && {
                                opacity: greetingOpacity,
                                transform: [{ translateY: greetingTranslateY }],
                              },
                            ]}
                          >
                            {getGreeting()}
                          </Animated.Text>
                          <Text style={styles.userNameText}>{userName}</Text>
                        </View>

                        {/* Top Right Action Pills */}
                        <Animated.View
                          style={[
                            styles.topRightActions,
                            fromWelcome && {
                              opacity: topActionsOpacity,
                              transform: [{ translateX: topActionsTranslateX }],
                            },
                          ]}
                        >
                          {/* 1. Notification Bell Button (Dot only on update) */}
                          <TouchableOpacity
                            style={styles.notifBtn}
                            onPress={async () => {
                              setHasUnreadNotifs(false);
                              markNotificationsViewed();
                              try {
                                if (notifsViewedKey) {
                                  await AsyncStorage.setItem(notifsViewedKey, 'true');
                                }
                              } catch (_) { }
                              onNavigate?.('notifications');
                            }}
                            activeOpacity={0.75}
                            accessibilityLabel="Notifications"
                          >
                            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                              <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
                            </Svg>
                            {/* Purple Notification Dot with dark ring on top-right */}
                            <NotificationDot hasUnread={hasUnreadNotifs} />
                          </TouchableOpacity>

                          {/* 2. Rewards Wallet Button (Dot only on update) */}
                          <TouchableOpacity
                            style={styles.walletBtn}
                            onPress={async () => {
                              setHasWalletUpdate(false);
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
                            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
                              <Rect x="2" y="5" width="20" height="14" rx="3.5" />
                              <Line x1="2" y1="10" x2="22" y2="10" />
                              <Circle cx="16" cy="14" r="1.5" fill="#ffffff" />
                            </Svg>
                            {/* Purple Notification Dot with dark ring on top-right */}
                            <NotificationDot hasUnread={hasWalletUpdate} />
                          </TouchableOpacity>

                          {/* 3. Profile Avatar */}
                          <TouchableOpacity
                            style={styles.profileAvatarBtn}
                            onPress={() => onNavigate?.('profile')}
                            activeOpacity={0.75}
                            accessibilityLabel="Profile"
                          >
                            {activeProfilePic ? (
                              <Image
                                source={{ uri: activeProfilePic }}
                                style={styles.profileAvatarImg}
                                contentFit="cover"
                                cachePolicy="memory-disk"
                                transition={150}
                              />
                            ) : (
                              <View style={[styles.profileAvatarImg, { backgroundColor: '#09090b', alignItems: 'center', justifyContent: 'center' }]}>
                                <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '700' }}>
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
                        {/* Dues Info (Header & Amount) matching Screens.html */}
                        <View style={styles.duesInfoBlock}>
                          {/* Line 1: Header (Left) & Due countdown (Right) */}
                          <View style={styles.duesLine1}>
                            <Text style={styles.duesLabel}>TOTAL DUES</Text>
                            {duesInfo.hasDues && (
                              <View style={styles.dueCountdownRow}>
                                <View style={styles.purplePulseDot} />
                                <Text style={styles.dueCountdownText}>{duesInfo.dueText}</Text>
                              </View>
                            )}
                          </View>

                          {/* Line 2: Amount (Left) & Linked Cards link (Right) */}
                          <View style={styles.duesLine2}>
                            <View style={styles.amountWrap}>
                              <Text style={styles.duesAmount}>
                                ₹{duesInfo.amountFormatted}<Text style={styles.duesAmountDecimal}>{duesInfo.decimal}</Text>
                              </Text>
                            </View>
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => (cards && cards.length > 0 ? onNavigate?.('pay') : openAddCard())}
                              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                              <Text style={styles.linkedCardsLinkText}>Linked Cards</Text>
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Line 3: Pay Now, Schedule, Cards */}
                        < View style={styles.actionPillsRow} >
                          {/* 1. Pay Now (Solid White Pill CTA) */}
                          < TouchableOpacity
                            style={styles.payNowBtn}
                            activeOpacity={0.88}
                            onPress={() => onNavigate?.('pay')
                            }
                          >
                            <Text style={styles.payNowBtnText}>Pay Now</Text>
                            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                              <Line x1="5" y1="12" x2="19" y2="12" />
                              <Polyline points="12 5 19 12 12 19" />
                            </Svg>
                          </TouchableOpacity >

                          {/* 2. Schedule */}
                          < TouchableOpacity
                            style={styles.scheduleBtn}
                            activeOpacity={0.85}
                            onPress={() => setAutoPayModalVisible(true)}
                          >
                            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                              <Rect x="3" y="4" width="18" height="18" rx="2" />
                              <Line x1="16" y1="2" x2="16" y2="6" />
                              <Line x1="8" y1="2" x2="8" y2="6" />
                              <Line x1="3" y1="10" x2="21" y2="10" />
                            </Svg>
                            <Text style={styles.scheduleBtnText}>Schedule</Text>
                          </TouchableOpacity >

                          {/* 3. Cards */}
                          <TouchableOpacity
                            style={styles.cardsBtn}
                            activeOpacity={0.85}
                            onPress={() => setSavedCardsDrawerVisible(true)}
                          >
                            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.0} strokeLinecap="round" strokeLinejoin="round">
                              <Rect x="2" y="7" width="18" height="13" rx="2.5" />
                              <Path d="M6 4h14a2 2 0 0 1 2 2v10" />
                              <Line x1="2" y1="12" x2="20" y2="12" />
                            </Svg>
                            <Text style={styles.cardsBtnText}>Cards</Text>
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
                        {/* Top Bar: Clean Centered Title matching Screens.html (#add-card-stage-title) */}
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
                              {/* Brushed Titanium Surface */}
                              <LinearGradient
                                colors={['#1c1c24', '#0f0f14', '#181820']}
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
                                    <Image
                                      source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                                      style={styles.cardBankLogoImg}
                                      contentFit="contain"
                                    />
                                  </View>
                                  <Text style={styles.cardBankName} numberOfLines={1}>
                                    {selectedBank.name}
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
                                  •••• •••• •••• {last4 ? last4.padEnd(4, '•').slice(0, 4) : '4820'}
                                </Text>
                              </View>

                              {/* Card Row 4: Cardholder, Expiry & Network Brand Badge */}
                              <View style={styles.cardRow4}>
                                <View>
                                  <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                                  <Text style={styles.cardMetaValue}>{cardholder || 'CIKKA MEMBER'}</Text>
                                </View>
                                <View style={{ alignItems: 'center' }}>
                                  <Text style={styles.cardMetaLabel}>EXPIRES</Text>
                                  <Text style={styles.cardMetaValue}>{expiry || '12/28'}</Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                  <Text style={styles.cardNetworkText}>{selectedBank.network.toUpperCase()}</Text>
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
                      isAddCardMode && { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 180 },
                    ]}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!isDraggingSheet}
                    bounces={true}
                    overScrollMode="never"
                    onScroll={onScrollHandler}
                    scrollEventThrottle={16}
                    onScrollEndDrag={onScrollEndHandler}
                    onMomentumScrollEnd={onScrollEndHandler}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="on-drag"
                  >
                    <View style={{ position: 'relative', width: '100%' }}>
                      {/* TAB VIEW 0: EXPLORE HUB */}
                      {(!isAddCardMode || isAddCardMounted) && (
                        <Animated.View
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
                          <View style={styles.sectionHeadingRow}>
                            <Text style={styles.sectionHeadingText}>EXPLORE</Text>
                          </View>

                          {/* 3 Explore Service Cards */}
                          <View style={styles.serviceStack}>
                            {/* 1. Cikka Pay */}
                            <TouchableOpacity
                              style={styles.serviceCard}
                              activeOpacity={0.85}
                              onPress={() => onNavigate?.('pay')}
                            >
                              <View style={styles.serviceLeft}>
                                <View style={styles.serviceIconBox}>
                                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#363442" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
                                    <Rect x="2" y="5" width="20" height="14" rx="2.5" />
                                    <Line x1="2" y1="10" x2="22" y2="10" />
                                    <Circle cx="6.5" cy="14.5" r="1.3" stroke="#363442" strokeWidth={1.2} fill="none" />
                                    <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" strokeDasharray="1 1" />
                                    <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" />
                                  </Svg>
                                </View>
                                <View style={styles.serviceTextWrap}>
                                  <Text style={styles.serviceTitle}>Cikka Pay</Text>
                                  <Text style={styles.serviceSub}>Pay bills &amp; earn rewards</Text>
                                </View>
                              </View>
                              <View style={styles.serviceChevronBox}>
                                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#363442" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                                  <Polyline points="9 18 15 12 9 6" />
                                </Svg>
                              </View>
                            </TouchableOpacity>

                            {/* 2. Cikka Mall */}
                            <TouchableOpacity
                              style={styles.serviceCard}
                              activeOpacity={0.85}
                              onPress={() => onNavigate?.('mall')}
                            >
                              <View style={styles.serviceLeft}>
                                <View style={styles.serviceIconBox}>
                                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#363442" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
                                    <Path d="M6 8h12l1.5 12H4.5L6 8z" />
                                    <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
                                    <Circle cx="12" cy="14" r="1.3" stroke="#363442" strokeWidth={1.2} fill="none" />
                                  </Svg>
                                </View>
                                <View style={styles.serviceTextWrap}>
                                  <Text style={styles.serviceTitle}>Cikka Mall</Text>
                                  <Text style={styles.serviceSub}>Exclusive deals for you</Text>
                                </View>
                              </View>
                              <View style={styles.serviceChevronBox}>
                                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#363442" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                                  <Polyline points="9 18 15 12 9 6" />
                                </Svg>
                              </View>
                            </TouchableOpacity>

                            {/* 3. Rewards Store */}
                            <TouchableOpacity
                              style={styles.serviceCard}
                              activeOpacity={0.85}
                              onPress={() => onNavigate?.('rewards')}
                            >
                              <View style={styles.serviceLeft}>
                                <View style={styles.serviceIconBox}>
                                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#363442" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
                                    <Polyline points="20 12 20 22 4 22 4 12" />
                                    <Rect x="2" y="7" width="20" height="5" rx="1" />
                                    <Line x1="12" y1="22" x2="12" y2="7" />
                                    <Path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                                    <Path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                                  </Svg>
                                </View>
                                <View style={styles.serviceTextWrap}>
                                  <Text style={styles.serviceTitle}>Rewards Store</Text>
                                  <Text style={styles.serviceSub}>Redeem your CI points</Text>
                                </View>
                              </View>
                              <View style={styles.serviceChevronBox}>
                                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#363442" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                                  <Polyline points="9 18 15 12 9 6" />
                                </Svg>
                              </View>
                            </TouchableOpacity>
                          </View>

                          {/* Dedicated "+ Add New Card" CTA Button */}
                          <TouchableOpacity
                            style={styles.addCardBtn}
                            onPress={openAddCard}
                            activeOpacity={0.88}
                          >
                            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                              <Line x1="12" y1="5" x2="12" y2="19" />
                              <Line x1="5" y1="12" x2="19" y2="12" />
                            </Svg>
                            <Text style={styles.addCardBtnText}>Add New Card</Text>
                          </TouchableOpacity>
                        </Animated.View>
                      )}

                      {/* TAB VIEW ADD CARD: CARD CREDENTIALS FORM */}
                      {(isAddCardMode || isAddCardMounted) && (
                        <Animated.View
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
                          <View style={styles.addCardHeaderBar}>
                            <View style={{ flex: 1 }} {...dragPanResponder.panHandlers}>
                              <Text style={styles.addCardHeaderTitle}>Card Credentials</Text>
                              <Text style={styles.addCardHeaderSub}>Drag up to expand or enter details below</Text>
                            </View>
                            <TouchableOpacity
                              onPress={closeAddCard}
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

                          {/* 1. Bank Issuer Selector */}
                          <View style={styles.formGroup}>
                            <Text style={styles.formLabel}>SELECT BANK ISSUER</Text>
                            <TouchableOpacity
                              style={styles.bankPickerBtn}
                              activeOpacity={0.8}
                              onPress={() => setShowBankPicker(true)}
                            >
                              <View style={styles.bankPickerLeft}>
                                <View style={styles.bankPickerLogoBox}>
                                  <Image
                                    source={selectedBank.logoSource || BANK_IMAGE_MAP[selectedBank.id]}
                                    style={styles.formBankLogoImg}
                                    contentFit="contain"
                                  />
                                </View>
                                <Text style={styles.bankPickerName}>{selectedBank.name}</Text>
                              </View>
                              <View style={styles.bankPickerRight}>
                                <Text style={styles.bankPickerChangeText}>Change</Text>
                                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2}>
                                  <Polyline points="6 9 12 15 18 9" />
                                </Svg>
                              </View>
                            </TouchableOpacity>
                          </View>

                          {/* 2. Registered Mobile (For BBPS Due Fetch) */}
                          <View style={styles.formGroup}>
                            <Text style={styles.formLabel}>REGISTERED MOBILE (FOR BBPS DUE FETCH)</Text>
                            <View style={styles.phoneInputWrap}>
                              <Text style={styles.phonePrefixText}>+91</Text>
                              <TextInput
                                style={styles.phoneTextInput}
                                value={resolvedPhone}
                                onChangeText={(val) => setResolvedPhone(val.replace(/\D/g, '').slice(0, 10))}
                                keyboardType="phone-pad"
                                maxLength={10}
                                placeholder="10-digit mobile number"
                                placeholderTextColor="#94a3b8"
                                onFocus={() => handleInputFocus(100)}
                              />
                            </View>
                          </View>

                          {/* 3. Last 4 Digits of Card */}
                          <View style={styles.formGroup}>
                            <Text style={styles.formLabel}>LAST 4 DIGITS OF CARD</Text>
                            <View style={styles.last4InputWrap}>
                              <Text style={styles.maskedDigitsPrefix}>•••• •••• ••••</Text>
                              <TextInput
                                style={styles.last4TextInput}
                                value={last4}
                                onChangeText={(val) => setLast4(val.replace(/\D/g, '').slice(0, 4))}
                                keyboardType="number-pad"
                                maxLength={4}
                                placeholder="4820"
                                placeholderTextColor="#94a3b8"
                                onFocus={() => handleInputFocus(120)}
                              />
                            </View>
                          </View>

                          {/* 4. Expiry Date & CVV */}
                          <View style={styles.formRowGrid}>
                            <View style={[styles.formGroup, { flex: 1 }]}>
                              <Text style={styles.formLabel}>EXPIRY DATE</Text>
                              <TextInput
                                style={styles.formInput}
                                value={expiry}
                                onChangeText={(val) => {
                                  let cleaned = val.replace(/\D/g, '').slice(0, 4);
                                  if (cleaned.length >= 3) cleaned = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
                                  setExpiry(cleaned);
                                }}
                                keyboardType="number-pad"
                                maxLength={5}
                                placeholder="MM/YY"
                                placeholderTextColor="#94a3b8"
                                onFocus={() => handleInputFocus(180)}
                              />
                            </View>
                            <View style={[styles.formGroup, { flex: 1 }]}>
                              <Text style={styles.formLabel}>CVV</Text>
                              <TextInput
                                style={[styles.formInput, { letterSpacing: 4 }]}
                                value={cvv}
                                onChangeText={(v) => setCvv(v.replace(/\D/g, '').slice(0, 4))}
                                keyboardType="number-pad"
                                maxLength={4}
                                secureTextEntry
                                placeholder="•••"
                                placeholderTextColor="#94a3b8"
                                onFocus={() => handleInputFocus(180)}
                              />
                            </View>
                          </View>

                          {/* 5. Cardholder Name */}
                          <View style={styles.formGroup}>
                            <Text style={styles.formLabel}>CARDHOLDER NAME</Text>
                            <TextInput
                              style={styles.formInput}
                              value={cardholder}
                              onChangeText={(v) => setCardholder(v.toUpperCase())}
                              placeholder="NAME ON CARD"
                              placeholderTextColor="#94a3b8"
                              autoCapitalize="characters"
                              onFocus={() => handleInputFocus(250)}
                            />
                          </View>


                          {/* 6. CTA Button: Link Card & Fetch Bills */}
                          <TouchableOpacity
                            style={styles.submitCardBtn}
                            onPress={handleLinkCardSubmit}
                            activeOpacity={0.88}
                            disabled={isFetchingBill}
                          >
                            {isFetchingBill ? (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <ActivityIndicator size="small" color="#ffffff" />
                                <Text style={styles.submitCardBtnText}>Fetching Bill from Bank...</Text>
                              </View>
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

                {/* AutoPay Schedule Modal */}
                <AutoPayScheduleModal
                  visible={autoPayModalVisible}
                  cards={homeAutoPayCards}
                  onClose={() => setAutoPayModalVisible(false)}
                  onSuccess={(details: AutoPaySuccessDetails) => {
                    setAutoPayModalVisible(false);
                    setAutoPaySuccessDetails(details);
                    setAutoPaySuccessModalVisible(true);
                  }}
                />

                {/* AutoPay Success Modal */}
                <AutoPaySuccessModal
                  visible={autoPaySuccessModalVisible}
                  details={autoPaySuccessDetails}
                  onClose={() => setAutoPaySuccessModalVisible(false)}
                />

                {/* Bank Picker Modal */}
                <BankPickerModal
                  visible={showBankPicker}
                  selectedBankId={selectedBank.id}
                  onClose={() => setShowBankPicker(false)}
                  onSelectBank={(b) => setSelectedBank(b)}
                />

                {/* Saved Cards Drawer Modal (Matches Profile > Cards with minimal blur backdrop) */}
                <SavedCardsDrawerModal
                  visible={savedCardsDrawerVisible}
                  onClose={() => setSavedCardsDrawerVisible(false)}
                  onAddCard={() => {
                    setSavedCardsDrawerVisible(false);
                    openAddCard();
                  }}
                />
                {/* Headless Setu BBPS Bill Fetch Proxy (Completely invisible offscreen, zero UI footprint) */}
                <HeadlessSetuBillFetcher
                  sessionUrl={proxySessionUrl}
                  targetBankName={selectedBank.name}
                  billerId={getBillerForBank(selectedBank.id).billerId}
                  mobileNumber={resolvedPhone || (user?.phone || '').replace(/\D/g, '').slice(-10)}
                  last4={(last4 || '4820').replace(/\D/g, '').slice(-4)}
                  timeoutMs={25000}
                  onSuccess={(data) => finishCardAddition(data)}
                  onError={() => finishCardAddition()}
                />
              </View >
            );
          }

          const styles = StyleSheet.create({
            container: {
              flex: 1,
              backgroundColor: '#09090B',
            },
            /* ── TOP SECTION: LUXURY OBSIDIAN PORTION (38% VIEWPORT) ── */
            blackSection: {
              width: '100%',
              backgroundColor: '#09090B',
              paddingHorizontal: 20,
              paddingBottom: 18,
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
              paddingBottom: 8,
            },
            headerRow: {
              width: '100%',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 22,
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
              gap: 9,
            },
            notifBtn: {
              width: 40,
              height: 40,
              borderRadius: 15,
              backgroundColor: 'rgba(255, 255, 255, 0.10)',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            },
            notifDotWrap: {
              position: 'absolute',
              top: 3,
              right: 3,
              width: 9,
              height: 9,
              alignItems: 'center',
              justifyContent: 'center',
            },
            purpleNotifDot: {
              width: 9,
              height: 9,
              borderRadius: 4.5,
              backgroundColor: '#c084fc',
              borderWidth: 1.5,
              borderColor: '#09090B',
            },
            walletBtn: {
              width: 40,
              height: 40,
              borderRadius: 15,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            },
            activeBoxBorder: {
              borderColor: '#c084fc',
              shadowColor: '#c084fc',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.35,
              shadowRadius: 4,
              elevation: 2,
            },
            profileAvatarBtn: {
              width: 40,
              height: 40,
              borderRadius: 20,
              borderWidth: 2,
              borderColor: '#c084fc',
              backgroundColor: 'rgba(255, 255, 255, 0.10)',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              shadowColor: '#c084fc',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.3,
              shadowRadius: 4,
              elevation: 2,
            },
            profileAvatarImg: {
              width: 36,
              height: 36,
              borderRadius: 18,
            },
            /* Dues Card */
            duesCardWrap: {
              width: '100%',
              paddingTop: 0,
              marginTop: 0,
            },
            duesInfoBlock: {
              marginTop: 0,
              marginBottom: 12,
              transform: [{ translateY: -15 }],
            },
            duesLine1: {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 6,
            },
            duesLabel: {
              fontSize: 12,
              fontWeight: '600',
              color: 'rgba(255, 255, 255, 0.55)',
              letterSpacing: 0.8,
            },
            duesLine2: {
              flexDirection: 'row',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 6,
            },
            amountWrap: {
              flexDirection: 'row',
              alignItems: 'baseline',
            },
            duesAmount: {
              fontSize: 40,
              fontWeight: '800',
              color: '#ffffff',
              letterSpacing: -1,
              lineHeight: 44,
            },
            duesAmountDecimal: {
              fontSize: 24,
              fontWeight: '500',
              color: 'rgba(255, 255, 255, 0.50)',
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
              color: '#ddd6fe',
            },
            linkedCardsLinkText: {
              fontSize: 12.5,
              fontWeight: '500',
              color: 'rgba(255, 255, 255, 0.50)',
            },
            /* Action Pills */
            actionPillsRow: {
              flexDirection: 'row',
              gap: 10,
              marginTop: 8,
              transform: [{ translateY: -8 }],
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
