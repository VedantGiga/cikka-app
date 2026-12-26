import AppVersionLabel from '@/components/common/AppVersionLabel';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ScaledKeyboardAvoidingView as KeyboardAvoidingView,
  ScaledModal as Modal,
  useScaledWindowDimensions as useWindowDimensions,
} from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Search,
  ChevronRight,
  ChevronDown,
  CreditCard,
  Gift,
  HelpCircle,
  MessageSquarePlus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Zap,
  X,
} from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { useCards } from '@/context/CardContext';
import { useWallet } from '@/context/WalletContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { apiRequest } from '@/api/client';
import { AUTH_STORAGE_KEYS, getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import {
  CikkaHelpCenterChatbotService,
  CIKKA_KNOWLEDGE_BASE,
  ConversationContext,
  ActionHook,
  IntentCategory,
  KnowledgeItem,
  UserLiveSnapshot,
} from '@/services/helpCenter';

import { runTryAsync } from '@/utils/tryFlow';
/** Opens an https help-center link (e.g. the account-deletion page) in the browser. */
const openHelpLink = (url?: string) => {
  if (!url || !/^https:\/\//i.test(url)) return;
  Linking.openURL(url).catch(() => {});
};

export interface HelpCenterScreenProps {
  onBack?: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  liked?: boolean | null;
  suggestedQuestions?: string[];
  actionHook?: ActionHook;
}

// Official Cikka Bot Monochrome Logo
const CIKKA_BOT_LOGO = require('../../assets/images/android-icon-monochrome.png');

interface SupportCategoryConfig {
  id: string;
  title: string;
  subtitle: string;
  categories: IntentCategory[];
}

const SUPPORT_CATEGORIES: SupportCategoryConfig[] = [
  {
    id: 'payments',
    title: 'Credit Card & Bill Payments',
    subtitle: 'Settlement, UTR, failed payments & cards',
    categories: ['payments'],
  },
  {
    id: 'bbps',
    title: 'BBPS & Utility Bills',
    subtitle: 'Electricity & FASTag bill payments',
    categories: ['bbps'],
  },
  {
    id: 'orders',
    title: 'Cikka Mall & Orders',
    subtitle: 'Tracking, delivery, returns & refunds',
    categories: ['orders'],
  },
  {
    id: 'rewards',
    title: 'CI Points, Wallet & Cashback',
    subtitle: 'Redemption, gift cards & instant cashback',
    categories: ['rewards'],
  },
  {
    id: 'account',
    title: 'Account & Security',
    subtitle: 'Profile, OTP & biometric',
    categories: ['account', 'security'],
  },
  {
    id: 'seller',
    title: 'Seller & Onboarding',
    subtitle: 'Seller registration & product approval',
    categories: ['seller'],
  },
  {
    id: 'fintech',
    title: 'General & Support Info',
    subtitle: 'About BBPS, UPI & escalation help',
    categories: ['fintech_literacy', 'support'],
  },
];

const ALL_FAQ_ITEMS: KnowledgeItem[] = Object.values(CIKKA_KNOWLEDGE_BASE).filter(
  (item) => item.category !== 'smalltalk' && item.category !== 'fallback' && item.intentId !== 'ambassador.capabilities'
);

/**
 * Renders **bold** spans using real bold Text nodes and strips em-dashes.
 */
function renderFormattedCopy(raw: string, boldColor = '#18181B'): React.ReactNode {
  const cleaned = String(raw || '').replace(/\s*—\s*/g, ', ');
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text key={idx} style={{ fontWeight: '700', color: boldColor }}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    return part;
  });
}

const HelpCenterSearchBar = React.memo<{
  onSearchChange: (text: string) => void;
}>(({ onSearchChange }) => {
  const [localQuery, setLocalQuery] = useState('');

  const handleChangeText = useCallback(
    (text: string) => {
      setLocalQuery(text);
      React.startTransition(() => {
        onSearchChange(text);
      });
    },
    [onSearchChange]
  );

  const handleClear = useCallback(() => {
    setLocalQuery('');
    React.startTransition(() => {
      onSearchChange('');
    });
  }, [onSearchChange]);

  return (
    <View style={styles.searchBarWrap}>
      <View style={styles.searchBarBox}>
        <Search size={16} color="#94A3B8" />
        <TextInput
          style={styles.searchBarInput}
          placeholder="Search questions (e.g. BBPS, refund, CI Points)..."
          placeholderTextColor="#71717A"
          value={localQuery}
          onChangeText={handleChangeText}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
        />
        {localQuery.length > 0 && (
          <TouchableOpacity accessibilityLabel="Clear search" onPress={handleClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={16} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});

export default function HelpCenterScreen({ onBack, onNavigate }: HelpCenterScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { cards } = useCards();
  const { wallet } = useWallet();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();

  const [userOrders, setUserOrders] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      return await runTryAsync(async () => {
        const res = await apiRequest<{ success: boolean; orders: any[] }>('/user/orders/my-orders?limit=10');
        if (res?.success && Array.isArray(res.orders) && isMounted) {
          setUserOrders(res.orders);
        }
      }, async () => {
        // Safe offline / mock fallback
      }, null);
    })();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const vpScaleRef = useViewportScaleRef();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const isWide = winWidth >= 600;
  const hScale = isTablet ? Math.min(1.25, Math.max(1.08, Math.min(winWidth, winHeight) / 680)) : 1;

  const scrollViewRef = useRef<ScrollView>(null);
  const textInputRef = useRef<TextInput>(null);
  const animatedKbPad = useState(() => new Animated.Value(0))[0];
  const rootHeightRef = useRef<number>(0);
  const baseRootHeightRef = useRef<number>(0);

  // Background Ambient Purple Glow Up/Down Breathing Animation (From Cikka Seller Portal Flow.html)
  const glowAnim = useState(() => new Animated.Value(0))[0];

  const keyboardHeightRef = useRef<number>(0);

  // Sync Input Bar and Viewport with Mobile Soft Keyboard across Android & iOS
  useEffect(() => {
    const onShow = (e: any) => {
      const kbH = (e?.endCoordinates?.height || 0) / vpScaleRef.current;
      setKeyboardHeight(kbH);
      keyboardHeightRef.current = kbH;

      // Check if Android OS already resized the window automatically
      const isOsResized =
        Platform.OS === 'android' &&
        baseRootHeightRef.current > 0 &&
        rootHeightRef.current > 0 &&
        baseRootHeightRef.current - rootHeightRef.current > kbH * 0.45;

      // In Android edge-to-edge mode, bottomInputBarWrap handles the navigation bar inset
      // when resized by the OS. If the OS did not resize, animatedKbPad lifts by full kbH.
      const targetPad = isOsResized ? 0 : kbH;

      Animated.timing(animatedKbPad, {
        toValue: targetPad,
        duration: Platform.OS === 'ios' ? (e?.duration || 250) : 180,
        easing: Platform.OS === 'ios' ? Easing.bezier(0.33, 1, 0.68, 1) : Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(() => {
        if (messages.length > 0) {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }
      });
    };

    const onHide = (e: any) => {
      setKeyboardHeight(0);
      keyboardHeightRef.current = 0;
      Animated.timing(animatedKbPad, {
        toValue: 0,
        duration: Platform.OS === 'ios' ? (e?.duration || 250) : 180,
        easing: Platform.OS === 'ios' ? Easing.bezier(0.33, 1, 0.68, 1) : Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const subShow1 = Keyboard.addListener('keyboardWillShow', onShow);
    const subShow2 = Keyboard.addListener('keyboardDidShow', onShow);
    const subHide1 = Keyboard.addListener('keyboardWillHide', onHide);
    const subHide2 = Keyboard.addListener('keyboardDidHide', onHide);

    return () => {
      subShow1.remove();
      subShow2.remove();
      subHide1.remove();
      subHide2.remove();
    };
  }, [messages.length]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [glowAnim]);

  const glowTranslateY = glowAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -22, 0],
  });

  const glowScale = glowAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.14, 1],
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.82, 1, 0.82],
  });

  // Helper to extract real first name matching HomeScreen format
  const formatFirstName = (fullName?: string) => {
    if (!fullName) return 'Member';
    const clean = fullName.trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const first = parts[0] || '';
    if (!first || first.toLowerCase() === 'cikka') {
      for (const p of parts) {
        if (!['dev', 'cikka', 'member', 'user', 'bypass'].includes(p.toLowerCase())) {
          return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
        }
      }
      return 'Member';
    }
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  };

  // Real user display name matching HomeScreen
  const [realName, setRealName] = useState<string>(() => formatFirstName(user?.name));
  const [profilePic, setProfilePic] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (user?.name) {
      const formatted = formatFirstName(user.name);
      if (formatted !== 'Member') {
        setRealName(formatted);
      }
    }

    (async () => {
      return await runTryAsync(async () => {
        // 1. Try reading profile from storage
        const rawProfile = await AsyncStorage.getItem(AUTH_STORAGE_KEYS.PROFILE);
        if (rawProfile && isMounted) {
          const parsed = JSON.parse(rawProfile);
          const candidate = parsed?.name || parsed?.registeredName || parsed?.fullName || parsed?.customerName;
          const formatted = formatFirstName(candidate);
          if (formatted !== 'Member') {
            setRealName(formatted);
            return;
          }
        }

        // 2. Try reading from linked cards (cardholder real name)
        const userId = user?.id || (rawProfile ? (JSON.parse(rawProfile)?.id as string | undefined) : undefined);
        if (typeof userId === 'string' && userId.length > 0 && isMounted) {
          const cardsKey = getUserScopedKey(STORAGE_BASE_KEYS.CARDS, userId);
          if (cardsKey) {
            const rawCards = await AsyncStorage.getItem(cardsKey);
            if (rawCards) {
              const cards = JSON.parse(rawCards);
              if (Array.isArray(cards) && cards[0]?.cardholder) {
                const formatted = formatFirstName(cards[0].cardholder);
                if (formatted !== 'Member') {
                  setRealName(formatted);
                  return;
                }
              }
            }
          }
        }

        // 3. User scoped profile picture
        const userStorageKey = user?.id
          ? getUserScopedKey(STORAGE_BASE_KEYS.PROFILE_PIC, user.id)
          : user?.phone
            ? getUserScopedKey(STORAGE_BASE_KEYS.PROFILE_PIC, user.phone.replace(/\D/g, ''))
            : null;
        if (userStorageKey) {
          const savedPic = await AsyncStorage.getItem(userStorageKey);
          if (savedPic && isMounted) {
            setProfilePic(savedPic);
          }
        }
      }, async () => { }, null);
    })();

    return () => {
      isMounted = false;
    };
  }, [user?.id, user?.name, user?.phone]);

  const activeProfilePic = user?.profilePic || profilePic;
  const userName = realName && realName !== 'Member' ? realName : (formatFirstName(user?.name) !== 'Member' ? formatFirstName(user?.name) : 'Member');

  // In-memory multi-turn conversation session memory
  const conversationContextRef = useRef<ConversationContext>(
    CikkaHelpCenterChatbotService.resetConversation()
  );
  const later = useSafeTimeout();

  const handleSendPrompt = (promptText?: string) => {
    const textToSend = (promptText || inputPrompt).trim();
    if (!textToSend) return;

    Keyboard.dismiss();
    setInputPrompt('');

    const userMsgId = `user_${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    later(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    // AI bot responds using Cikka Help Center intelligence engine
    later(() => {
      const liveSnapshot: UserLiveSnapshot = {
        user: {
          id: user?.id,
          name: userName,
          phone: user?.phone,
          email: user?.email,
        },
        cards: cards.map((c) => ({
          id: c.id,
          bankName: c.bankName,
          last4: c.last4,
          network: c.network,
          totalDue: parseFloat(c.dueAmount?.replace(/[^0-9.]/g, '') || '0') || 0,
          minDue: parseFloat(c.minDue?.replace(/[^0-9.]/g, '') || '0') || 0,
          dueDate: c.dueDate,
          billStatus: c.dueText,
        })),
        wallet: {
          ciPoints: wallet?.ciPoints ?? 0,
          cashRupees: wallet?.cashRupees ?? 0,
          cashPaise: wallet?.cashPaise ?? 0,
          lifetimeEarnedPoints: wallet?.lifetimeEarnedPoints ?? 0,
          lifetimeEarnedRupees: wallet?.lifetimeEarnedRupees ?? 0,
        },
        orders: userOrders.map((o) => ({
          id: o.id || o.internalId,
          title: o.title || o.brand || 'Order item',
          price: o.price || '₹0',
          totalAmount: o.totalAmount,
          date: o.date,
          status: o.status,
          statusText: o.statusText,
          courier: o.courier,
          trackingNumber: o.trackingNumber,
          deliveredDate: o.deliveredDate,
        })),
        cart: {
          itemCount: cartCount,
        },
        wishlistCount,
      };

      const matchResult = CikkaHelpCenterChatbotService.processUserMessage(
        textToSend,
        conversationContextRef.current,
        userName,
        liveSnapshot
      );
      conversationContextRef.current = matchResult.updatedContext;

      const botMsg: ChatMessage = {
        id: `bot_${Date.now()}`,
        sender: 'bot',
        text: matchResult.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        liked: null,
        suggestedQuestions: matchResult.suggestedQuestions,
        actionHook: matchResult.actionHook,
      };

      setIsTyping(false);
      setMessages((prev) => [...prev, botMsg]);

      later(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    }, 450);
  };

  const handleLike = (msgId: string, isLike: boolean) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, liked: m.liked === isLike ? null : isLike } : m))
    );
  };

  const handleCopy = (msgId: string) => {
    setCopiedId(msgId);
    later(() => setCopiedId(null), 1800);
  };

  const handleResetConversation = () => {
    setMessages([]);
    setIsTyping(false);
    conversationContextRef.current = CikkaHelpCenterChatbotService.resetConversation();
  };

  const handleHeaderBack = () => {
    if (messages.length > 0) {
      handleResetConversation();
      return;
    }
    if (selectedCategoryId) {
      setSelectedCategoryId(null);
      setExpandedFaqId(null);
      return;
    }
    if (searchVisible) {
      setSearchVisible(false);
      setSearchQuery('');
      return;
    }
    onBack?.();
  };

  const handleOpenRaiseTicket = () => {
    onNavigate?.('help-support');
  };

  const renderCategoryIcon = (categoryId: string, color: string = '#64748B') => {
    switch (categoryId) {
      case 'payments':
        return <CreditCard size={21} color={color} strokeWidth={1.85} />;
      case 'bbps':
        return <Zap size={21} color={color} strokeWidth={1.85} />;
      case 'orders':
        return <ShoppingBag size={21} color={color} strokeWidth={1.85} />;
      case 'rewards':
        return <Gift size={21} color={color} strokeWidth={1.85} />;
      case 'account':
        return <ShieldCheck size={21} color={color} strokeWidth={1.85} />;
      case 'seller':
        return <Store size={21} color={color} strokeWidth={1.85} />;
      case 'ticket':
        return <MessageSquarePlus size={21} color={color} strokeWidth={1.85} />;
      default:
        return <HelpCircle size={21} color={color} strokeWidth={1.85} />;
    }
  };

  const activeCategory = selectedCategoryId
    ? SUPPORT_CATEGORIES.find((c) => c.id === selectedCategoryId) || null
    : null;

  const categoryFaqItems: KnowledgeItem[] = activeCategory
    ? ALL_FAQ_ITEMS.filter((item) => activeCategory.categories.includes(item.category))
    : [];

  const trimmedSearch = searchQuery.trim().toLowerCase();
  const searchFaqItems: KnowledgeItem[] = useMemo(() => {
    if (!trimmedSearch) return [];
    return ALL_FAQ_ITEMS.filter((item) => {
      const titleMatch = item.title.toLowerCase().includes(trimmedSearch);
      const shortMatch = item.shortTitle.toLowerCase().includes(trimmedSearch);
      const ansMatch = item.responses.some((r) => r.toLowerCase().includes(trimmedSearch));
      return titleMatch || shortMatch || ansMatch;
    });
  }, [trimmedSearch]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Full-bleed soft lavender-to-mist backdrop matching NotificationsScreen */}
      <LinearGradient
        colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
        locations={[0, 0.2, 0.42, 0.72]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardContainer}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <Animated.View
          style={[
            styles.innerContainer,
            Platform.OS === 'android' && { paddingBottom: animatedKbPad },
          ]}
          onLayout={(e) => {
            const nextH = e.nativeEvent.layout.height;
            rootHeightRef.current = nextH;
            if (baseRootHeightRef.current === 0 || (keyboardHeightRef.current === 0 && nextH > baseRootHeightRef.current)) {
              baseRootHeightRef.current = nextH;
            }
          }}
        >
          {/* Top Header Bar */}
          <View style={[styles.topHeader, { paddingTop: Math.max(insets.top, 16) + 4, justifyContent: 'space-between' }]}>
            <TouchableOpacity accessibilityLabel="Go back"
              style={styles.headerIconBtn}
              onPress={handleHeaderBack}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#09090B" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="15 18 9 12 15 6" />
              </Svg>
            </TouchableOpacity>
            {messages.length === 0 && (
              <TouchableOpacity accessibilityLabel="Clear search"
                style={styles.searchHeaderBtn}
                onPress={() => {
                  setSearchVisible((prev) => {
                    if (prev) setSearchQuery('');
                    return !prev;
                  });
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                {searchVisible ? (
                  <X size={18} color="#1E293B" />
                ) : (
                  <Search size={18} color="#1E293B" />
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Optional Search Bar */}
          {messages.length === 0 && searchVisible && (
            <HelpCenterSearchBar onSearchChange={setSearchQuery} />
          )}

          {/* Scrollable Content Body */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 24) },
            ]}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 ? (
              trimmedSearch.length > 0 ? (
                /* ── SEARCH RESULTS VIEW ── */
                <View style={styles.faqSectionWrap}>
                  <Text style={styles.sectionHeadingText}>
                    {searchFaqItems.length} {searchFaqItems.length === 1 ? 'result' : 'results'} for "{searchQuery.trim()}"
                  </Text>

                  {searchFaqItems.length > 0 ? (
                    <View style={styles.faqAccordionList}>
                      {searchFaqItems.map((item) => {
                        const isExpanded = expandedFaqId === item.id;
                        const answerText = item.responses?.[0] || '';
                        return (
                          <View key={item.id} style={styles.faqAccordionCard}>
                            <TouchableOpacity
                              style={styles.faqAccordionHeader}
                              activeOpacity={0.8}
                              onPress={() => setExpandedFaqId(isExpanded ? null : item.id)}
                            >
                              <Text style={styles.faqQuestionText}>{item.title}</Text>
                              {isExpanded ? (
                                <ChevronDown size={18} color="#D8B4FE" />
                              ) : (
                                <ChevronRight size={18} color="#94A3B8" />
                              )}
                            </TouchableOpacity>
                            {isExpanded && (
                              <View style={styles.faqAnswerBody}>
                                <Text style={styles.faqAnswerText} selectable>{renderFormattedCopy(answerText)}</Text>
                                <View style={styles.faqActionRow}>
                                  {item.actionHook?.url && (
                                    <TouchableOpacity
                                      style={styles.faqDeleteLinkBtn}
                                      activeOpacity={0.8}
                                      onPress={() => openHelpLink(item.actionHook?.url)}
                                    >
                                      <Text style={styles.faqDeleteLinkText}>{item.actionHook.label}</Text>
                                    </TouchableOpacity>
                                  )}
                                  <TouchableOpacity
                                    style={styles.faqTicketLinkBtn}
                                    activeOpacity={0.8}
                                    onPress={handleOpenRaiseTicket}
                                  >
                                    <Text style={styles.faqTicketLinkText}>Still need help? Raise a Ticket →</Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <View style={styles.emptySearchCard}>
                      <Text style={styles.emptySearchTitle}>No matching question found</Text>
                      <Text style={styles.emptySearchSub}>
                        Couldn't find an answer for your query? Raise a support ticket and our team will resolve it for you.
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity style={styles.raiseTicketBanner} activeOpacity={0.85} onPress={handleOpenRaiseTicket}>
                    <View style={styles.categoryIconBox}>
                      {renderCategoryIcon('ticket')}
                    </View>
                    <View style={styles.categoryRowTextWrap}>
                      <Text style={styles.categoryRowTitle}>Raise a Support Ticket</Text>
                      <Text style={styles.categoryRowSub}>Question not listed? Submit a ticket to our team</Text>
                    </View>
                    <ChevronRight size={18} color="#94A3B8" />
                  </TouchableOpacity>

                  <AppVersionLabel />
                </View>
              ) : activeCategory ? (
                /* ── CATEGORY QUESTIONS & ANSWERS VIEW ── */
                <View style={styles.faqSectionWrap}>
                  <View style={styles.categoryHeaderBlock}>
                    <Text style={styles.categoryPageTitle}>{activeCategory.title}</Text>
                    <Text style={styles.categoryPageSub}>
                      {categoryFaqItems.length} {categoryFaqItems.length === 1 ? 'question' : 'questions'} available
                    </Text>
                  </View>

                  <View style={styles.faqAccordionList}>
                    {categoryFaqItems.map((item) => {
                      const isExpanded = expandedFaqId === item.id;
                      const answerText = item.responses?.[0] || '';
                      return (
                        <View key={item.id} style={styles.faqAccordionCard}>
                          <TouchableOpacity
                            style={styles.faqAccordionHeader}
                            activeOpacity={0.8}
                            onPress={() => setExpandedFaqId(isExpanded ? null : item.id)}
                          >
                            <Text style={styles.faqQuestionText}>{item.title}</Text>
                            {isExpanded ? (
                              <ChevronDown size={18} color="#D8B4FE" />
                            ) : (
                              <ChevronRight size={18} color="#94A3B8" />
                            )}
                          </TouchableOpacity>
                          {isExpanded && (
                            <View style={styles.faqAnswerBody}>
                              <Text style={styles.faqAnswerText} selectable>{renderFormattedCopy(answerText)}</Text>
                              <View style={styles.faqActionRow}>
                                {item.actionHook?.url && (
                                  <TouchableOpacity
                                    style={styles.faqDeleteLinkBtn}
                                    activeOpacity={0.8}
                                    onPress={() => openHelpLink(item.actionHook?.url)}
                                  >
                                    <Text style={styles.faqDeleteLinkText}>{item.actionHook.label}</Text>
                                  </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                  style={styles.faqTicketLinkBtn}
                                  activeOpacity={0.8}
                                  onPress={handleOpenRaiseTicket}
                                >
                                  <Text style={styles.faqTicketLinkText}>Still need help? Raise a Ticket →</Text>
                                </TouchableOpacity>
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>

                  <TouchableOpacity style={styles.raiseTicketBanner} activeOpacity={0.85} onPress={handleOpenRaiseTicket}>
                    <View style={styles.categoryIconBox}>
                      {renderCategoryIcon('ticket')}
                    </View>
                    <View style={styles.categoryRowTextWrap}>
                      <Text style={styles.categoryRowTitle}>Can't find your answer?</Text>
                      <Text style={styles.categoryRowSub}>Raise a ticket for personalized assistance</Text>
                    </View>
                    <ChevronRight size={18} color="#94A3B8" />
                  </TouchableOpacity>

                  <AppVersionLabel />
                </View>
              ) : (
                /* ── SUPPORT HOME VIEW (Screenshot Layout + Dark Purple Glow BG) ── */
                <View style={[styles.supportHomeWrap, isWide && { maxWidth: 740, width: '100%', alignSelf: 'center' }]}>
                  {/* Header Title: Help Center */}
                  <View style={[styles.supportHeroWrap, isTablet && { paddingVertical: Math.round(14 * hScale) }]}>
                    <Text style={[styles.supportTitleText, isTablet && { fontSize: Math.round(28 * hScale) }]}>Help Center</Text>
                  </View>

                  <View style={styles.whiteSheetContainer}>
                    {/* Two Featured Purple Gradient Cards (Matching Reference Screenshot) */}
                    <View style={[styles.featuredCardsRow, isTablet && { gap: Math.round(14 * hScale) }]}>
                      <TouchableOpacity
                        style={styles.featuredCardWrap}
                        activeOpacity={0.85}
                        onPress={() => {
                          setSelectedCategoryId('payments');
                          setExpandedFaqId('kb_bill_settlement');
                        }}
                      >
                        <LinearGradient
                          colors={['#3F3169', '#2A1F4B']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[styles.featuredCardGradient, isTablet && { minHeight: Math.round(126 * hScale), padding: Math.round(18 * hScale) }]}
                        >
                          <Text style={[styles.featuredCardTitle, isTablet && { fontSize: Math.round(15 * hScale), lineHeight: Math.round(20 * hScale) }]}>Bill Settlement{'\n'}& BBPS UTR</Text>
                          <Text style={[styles.featuredCardSub, isTablet && { fontSize: Math.round(12 * hScale) }]}>15–30 min timelines</Text>
                          <View style={styles.featuredCardIconBg}>
                            <CreditCard size={isTablet ? 40 : 34} color="rgba(255,255,255,0.28)" />
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.featuredCardWrap}
                        activeOpacity={0.85}
                        onPress={() => {
                          setSelectedCategoryId('rewards');
                          setExpandedFaqId('kb_redeem_points');
                        }}
                      >
                        <LinearGradient
                          colors={['#472B6B', '#2E1A47']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[styles.featuredCardGradient, isTablet && { minHeight: Math.round(126 * hScale), padding: Math.round(18 * hScale) }]}
                        >
                          <Text style={[styles.featuredCardTitle, isTablet && { fontSize: Math.round(15 * hScale), lineHeight: Math.round(20 * hScale) }]}>Redeeming{'\n'}CI Points</Text>
                          <Text style={[styles.featuredCardSub, isTablet && { fontSize: Math.round(12 * hScale) }]}>Vouchers & cashback</Text>
                          <View style={styles.featuredCardIconBg}>
                            <Gift size={isTablet ? 40 : 34} color="rgba(255,255,255,0.28)" />
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>

                    {/* All Existing FAQ Categories List */}
                    <View style={styles.categoriesListWrap}>
                      {SUPPORT_CATEGORIES.map((cat) => (
                        <TouchableOpacity
                          key={cat.id}
                          style={styles.categoryRow}
                          activeOpacity={0.78}
                          onPress={() => {
                            setSelectedCategoryId(cat.id);
                            setExpandedFaqId(null);
                          }}
                        >
                          <View style={styles.categoryIconBox}>
                            {renderCategoryIcon(cat.id)}
                          </View>
                          <View style={styles.categoryRowTextWrap}>
                            <Text style={styles.categoryRowTitle}>{cat.title}</Text>
                          </View>
                          <ChevronRight size={18} color="#94A3B8" />
                        </TouchableOpacity>
                      ))}

                      {/* Raise a Ticket Row (For questions not listed) */}
                      <TouchableOpacity
                        style={[styles.categoryRow, styles.raiseTicketRowHighlight]}
                        activeOpacity={0.8}
                        onPress={handleOpenRaiseTicket}
                      >
                        <View style={[styles.categoryIconBox, styles.raiseTicketIconBox]}>
                          {renderCategoryIcon('ticket', '#7C3AED')}
                        </View>
                        <View style={styles.categoryRowTextWrap}>
                          <Text style={styles.categoryRowTitle}>Raise a Ticket</Text>
                          <Text style={styles.categoryRowSub}>
                            Question not listed? Submit a support ticket
                          </Text>
                        </View>
                        <ChevronRight size={18} color="#94A3B8" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )
            ) : (
              /* ── CHAT CONVERSATION STATE (Matching Exact Design in Screenshot 2) ── */
              <View style={styles.chatConversationWrap}>
                {/* Flexible spacer pushing the conversation down so it begins from the bottom */}
                <View style={styles.chatTopSpacer} />

                {messages.map((msg) => {
                  const isUser = msg.sender === 'user';
                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.messageBubbleContainer,
                        !isUser && styles.botMessageBubbleContainer,
                      ]}
                    >
                      {/* Message Sender Header */}
                      <View style={styles.senderHeaderRow}>
                        {isUser ? (
                          <>
                            {activeProfilePic ? (
                              <Image
                                source={{ uri: activeProfilePic }}
                                style={styles.chatUserAvatarImg}
                                contentFit="cover"
                              />
                            ) : (
                              <View style={styles.miniUserAvatar}>
                                <Text style={styles.miniUserAvatarText}>
                                  {userName.charAt(0).toUpperCase()}
                                </Text>
                              </View>
                            )}
                            <Text style={styles.senderNameText}>You</Text>
                          </>
                        ) : (
                          <>
                            <View style={styles.botLogoWrap}>
                              <Image
                                source={CIKKA_BOT_LOGO}
                                style={styles.botLogoImg}
                                contentFit="contain"
                              />
                            </View>
                            <Text style={styles.senderNameText}>Cikka</Text>
                          </>
                        )}
                      </View>

                      {/* Message Text (Clean bare text without card box, matching Screenshot 2) */}
                      <Text
                        style={[
                          styles.messageText,
                          isUser ? styles.userMessageText : styles.botMessageText,
                        ]}
                        selectable
                      >
                        {renderFormattedCopy(msg.text, isUser ? '#FFFFFF' : '#18181B')}
                      </Text>

                      {/* Optional Escalate Link / Action Hook */}
                      {!isUser && Boolean(msg.actionHook?.screen || msg.actionHook?.url) && (
                        <View style={styles.botActionRow}>
                          <TouchableOpacity
                            style={styles.botEscalateBtn}
                            activeOpacity={0.75}
                            onPress={() => {
                              if (msg.actionHook?.url) {
                                openHelpLink(msg.actionHook.url);
                              } else if (msg.actionHook?.screen) {
                                onNavigate?.(msg.actionHook.screen, msg.actionHook?.params);
                              }
                            }}
                          >
                            <Text style={styles.botEscalateBtnText}>
                              {msg.actionHook?.label || 'Chat with Agent →'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}

                      {/* Interactive Related Suggestions Chips */}
                      {!isUser && msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                        <View style={styles.relatedQuestionsWrap}>
                          <Text style={styles.relatedQuestionsTitle}>Suggested questions</Text>
                          <View style={styles.relatedQuestionsList}>
                            {msg.suggestedQuestions.map((qText, idx) => (
                              <TouchableOpacity
                                key={idx}
                                style={styles.relatedQuestionChip}
                                activeOpacity={0.8}
                                onPress={() => handleSendPrompt(qText)}
                              >
                                <Text style={styles.relatedQuestionChipText}>💬 {qText}</Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })}

                {/* Bot Typing Indicator (Clean minimalist matching Screenshot 2) */}
                {isTyping && (
                  <View style={styles.botMessageBubbleContainer}>
                    <View style={styles.senderHeaderRow}>
                      <View style={styles.botLogoWrap}>
                        <Image
                          source={CIKKA_BOT_LOGO}
                          style={styles.botLogoImg}
                          contentFit="contain"
                        />
                      </View>
                      <Text style={styles.senderNameText}>Cikka</Text>
                    </View>
                    <Text style={styles.typingDotText}>Thinking...</Text>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F3F6',
  },
  keyboardContainer: {
    flex: 1,
  },
  innerContainer: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
    zIndex: 10,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(9, 9, 11, 0.08)',
  },
  searchHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 4,
  },
  searchBarWrap: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    zIndex: 10,
  },
  searchBarBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(9, 9, 11, 0.08)',
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 14,
    color: '#09090B',
    fontWeight: '500',
  },
  supportHomeWrap: {
    flex: 1,
  },
  supportHeroWrap: {
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 16,
  },
  supportTitleText: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.6,
  },
  supportUserSubText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#4C1D95',
    marginTop: 2,
  },
  whiteSheetContainer: {
    flex: 1,
    paddingTop: 4,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  featuredCardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  featuredCardWrap: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  featuredCardGradient: {
    padding: 16,
    minHeight: 126,
    justifyContent: 'space-between',
    position: 'relative',
  },
  featuredCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  featuredCardSub: {
    fontSize: 11.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 8,
  },
  featuredCardIconBg: {
    position: 'absolute',
    right: 12,
    bottom: 10,
  },
  categoriesListWrap: {
    gap: 6,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 2,
    gap: 16,
  },
  categoryIconBox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryRowTextWrap: {
    flex: 1,
  },
  categoryRowTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#09090B',
  },
  categoryRowSub: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  raiseTicketRowHighlight: {
    marginTop: 4,
  },
  raiseTicketIconBox: {
    backgroundColor: 'transparent',
  },
  faqSectionWrap: {
    flex: 1,
    paddingTop: 6,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  sectionHeadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  categoryHeaderBlock: {
    paddingTop: 2,
    paddingBottom: 4,
  },
  categoryPageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  categoryPageSub: {
    fontSize: 13,
    color: '#7C3AED',
    marginTop: 4,
    fontWeight: '600',
  },
  faqAccordionList: {
    gap: 10,
  },
  faqAccordionCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  faqAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  faqQuestionText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0F172A',
    lineHeight: 20,
  },
  faqAnswerBody: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 12,
    gap: 12,
  },
  faqAnswerText: {
    fontSize: 13.5,
    lineHeight: 21,
    color: '#475569',
  },
  faqActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  faqActionChip: {
    paddingVertical: 4,
    marginRight: 6,
  },
  faqActionChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6D28D9',
  },
  faqTicketLinkBtn: {
    paddingVertical: 4,
  },
  faqDeleteLinkBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  faqDeleteLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  faqTicketLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
  },
  emptySearchCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    alignItems: 'center',
  },
  emptySearchTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySearchSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
  raiseTicketBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 2,
    gap: 16,
    marginTop: 6,
  },
  landingScrollContent: {
    justifyContent: 'space-between',
  },
  /* Landing View Styles */
  landingWrap: {
    flex: 1,
    justifyContent: 'space-between',
  },
  landingSpacer: {
    flex: 1,
    minHeight: 36,
  },
  heroTypographyWrap: {
    paddingTop: 28,
    paddingBottom: 10,
    paddingHorizontal: 2,
  },
  heroHelloText: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  heroNameText: {
    color: '#D8B4FE',
    fontWeight: '800',
  },
  heroHelpText: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.8,
    marginTop: 4,
  },
  cardsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 6,
  },
  leftTallCard: {
    flex: 1.15,
    backgroundColor: '#141418',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    justifyContent: 'space-between',
    minHeight: 160,
  },
  rightColumnStack: {
    flex: 1,
  },
  rightCard: {
    flex: 1,
    backgroundColor: '#141418',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
    justifyContent: 'space-between',
    minHeight: 160,
  },
  cardTitleText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#F1F5F9',
    lineHeight: 18.5,
  },
  cardSubText: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 4,
    fontWeight: '400',
  },
  cardBottomIconWrap: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  pointsPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 12,
  },
  pointsPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#E9D5FF',
  },
  secondaryPillsWrap: {
    gap: 10,
    marginTop: 4,
  },
  quickChip: {
    backgroundColor: '#121216',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#CBD5E1',
  },
  /* Chat Conversation View Styles (Matching Screenshot 2 - Anchored from Bottom) */
  chatConversationWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  chatTopSpacer: {
    flex: 1,
    minHeight: 20,
  },
  messageBubbleContainer: {
    marginBottom: 22,
  },
  botMessageBubbleContainer: {
    marginBottom: 28,
  },
  senderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
    marginLeft: 2,
  },
  chatUserAvatarImg: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#27272A',
  },
  botLogoWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  botLogoImg: {
    width: 52,
    height: 52,
  },
  miniUserAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#27272A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  miniUserAvatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  senderNameText: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  messageText: {
    fontSize: 15.5,
    lineHeight: 24,
    paddingLeft: 2,
  },
  userMessageText: {
    color: '#FFFFFF',
    fontWeight: '500',
    fontSize: 16,
    lineHeight: 23,
  },
  botMessageText: {
    color: '#F1F5F9',
    fontWeight: '400',
    fontSize: 15.5,
    lineHeight: 24,
  },
  botActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginTop: 14,
    marginLeft: 2,
  },
  botEscalateBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.25)',
  },
  botEscalateBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#C084FC',
  },
  relatedQuestionsWrap: {
    marginTop: 14,
    marginLeft: 2,
    gap: 8,
  },
  relatedQuestionsTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  relatedQuestionsList: {
    gap: 8,
  },
  relatedQuestionChip: {
    backgroundColor: 'rgba(168, 85, 247, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.22)',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  relatedQuestionChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#D8B4FE',
  },
  typingDotText: {
    fontSize: 14.5,
    color: '#94A3B8',
    fontStyle: 'italic',
    paddingLeft: 2,
    marginTop: 6,
  },
  /* Bottom Input Bar Styles */
  bottomInputBarWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: '#000000',
    zIndex: 999,
    elevation: 20,
  },
  bottomInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16161C',
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#FFFFFF',
    fontWeight: '500',
    height: '100%',
    paddingRight: 8,
  },
  sendActionBtnActive: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
});
