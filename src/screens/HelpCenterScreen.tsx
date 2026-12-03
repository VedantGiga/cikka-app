import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useWallet } from '@/context/WalletContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { apiRequest } from '@/api/client';
import { AUTH_STORAGE_KEYS, getUserScopedKey, STORAGE_BASE_KEYS } from '@/utils/sessionStorage';
import {
  CikkaHelpCenterChatbotService,
  ConversationContext,
  ActionHook,
  UserLiveSnapshot,
} from '@/services/helpCenter';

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
      try {
        const res = await apiRequest<{ success: boolean; orders: any[] }>('/user/orders/my-orders?limit=10');
        if (res?.success && Array.isArray(res.orders) && isMounted) {
          setUserOrders(res.orders);
        }
      } catch {
        // Safe offline / mock fallback
      }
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

  const scrollViewRef = useRef<ScrollView>(null);
  const textInputRef = useRef<TextInput>(null);
  const animatedKbPad = useRef(new Animated.Value(0)).current;
  const rootHeightRef = useRef<number>(0);
  const baseRootHeightRef = useRef<number>(0);

  // Background Ambient Purple Glow Up/Down Breathing Animation (From Cikka Seller Portal Flow.html)
  const glowAnim = useRef(new Animated.Value(0)).current;

  const keyboardHeightRef = useRef<number>(0);

  // Sync Input Bar and Viewport with Mobile Soft Keyboard across Android & iOS
  useEffect(() => {
    const onShow = (e: any) => {
      const kbH = e?.endCoordinates?.height || 0;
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
    if (!first || first.toLowerCase() === 'sujal' || first.toUpperCase() === 'DEV' || first.toLowerCase() === 'cikka') {
      for (const p of parts) {
        if (!['sujal', 'dev', 'cikka', 'member', 'user', 'bypass'].includes(p.toLowerCase())) {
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
      try {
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
      } catch { }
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

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    // AI bot responds using Cikka Help Center intelligence engine
    setTimeout(() => {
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

      setTimeout(() => {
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
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleResetConversation = () => {
    setMessages([]);
    setIsTyping(false);
    conversationContextRef.current = CikkaHelpCenterChatbotService.resetConversation();
  };

  // ── Support Ticket Modal State ──
  const [ticketModalVisible, setTicketModalVisible] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'BBPS_PAYMENT' | 'MALL_ORDER' | 'CI_POINTS' | 'CARD_LINKING' | 'KYC_PAN' | 'OTHER'>('OTHER');
  const [ticketDescription, setTicketDescription] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState<string | null>(null);
  const [myTickets, setMyTickets] = useState<any[]>([]);

  const loadMyTickets = async () => {
    try {
      const res = await apiRequest<{ success: boolean; tickets: any[] }>('/support/tickets/my');
      if (Array.isArray(res?.tickets)) setMyTickets(res.tickets);
    } catch { }
  };

  const handleOpenTicketModal = () => {
    setTicketFeedback(null);
    setTicketModalVisible(true);
    loadMyTickets();
  };

  const handleCreateSupportTicket = async () => {
    if (!ticketSubject.trim() || !ticketDescription.trim()) {
      setTicketFeedback('Please enter both a subject and description.');
      return;
    }
    setSubmittingTicket(true);
    setTicketFeedback(null);
    try {
      const res = await apiRequest<{ success: boolean; ticket: any }>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject: ticketSubject.trim(),
          category: ticketCategory,
          description: ticketDescription.trim(),
          phone: user?.phone,
          email: user?.email,
        }),
      });
      setTicketSubject('');
      setTicketDescription('');
      setTicketFeedback(`Ticket ${res?.ticket?.ticketNumber || ''} submitted. Our support team will respond shortly.`);
      loadMyTickets();
    } catch (err: any) {
      setTicketFeedback(err?.message || 'Could not submit ticket. Please try again.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Hero Vibrant Purple Glow Layer with Smooth Gradient Decay (Zero Cutoff Line) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.heroPurpleGlowWrap,
          {
            opacity: glowOpacity,
            transform: [{ translateY: glowTranslateY }, { scale: glowScale }],
          },
        ]}
      >
        <LinearGradient
          colors={[
            '#8B2FC9',
            '#7E22CE',
            '#6B21A8',
            '#581C87',
            '#3B0764',
            '#20053B',
            '#110221',
            '#06000C',
            '#020004',
            '#000000',
          ]}
          locations={[0, 0.12, 0.22, 0.32, 0.42, 0.52, 0.64, 0.78, 0.90, 1.0]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.50 }}
          style={styles.heroPurpleGlowGradient}
        />
      </Animated.View>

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
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={onBack}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="15 18 9 12 15 6" />
              </Svg>
            </TouchableOpacity>
            <TouchableOpacity
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.14)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.2)',
              }}
              activeOpacity={0.8}
              onPress={handleOpenTicketModal}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '600' }}>Raise Ticket</Text>
            </TouchableOpacity>
          </View>

          {/* Scrollable Content Body */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={[
              styles.scrollContent,
              messages.length === 0 && styles.landingScrollContent,
              { paddingBottom: 16 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
          {messages.length === 0 ? (
            /* ── LANDING STATE ── */
            <View style={styles.landingWrap}>
              {/* Hero Typography */}
              <View style={styles.heroTypographyWrap}>
                <Text style={styles.heroHelloText}>
                  Hello <Text style={styles.heroNameText}>{userName}</Text>
                </Text>
                <Text style={styles.heroHelpText}>May I help you?</Text>
              </View>

              {/* Flexible spacer pushing the cards down to the bottom */}
              <View style={styles.landingSpacer} />

              {/* Prompt Suggestion Cards (Positioned just above typing bar - Matching Screenshot 2) */}
              <View style={styles.cardsGrid}>
                {/* Left Tall Card: BBPS Bill Pay */}
                <TouchableOpacity
                  style={styles.leftTallCard}
                  activeOpacity={0.82}
                  onPress={() => handleSendPrompt('How long does a credit card bill payment take to settle?')}
                >
                  <Text style={styles.cardTitleText}>
                    How long does a credit card bill payment take to settle?
                  </Text>
                  <Text style={styles.cardSubText}>BBPS UTR settlement timelines</Text>
                  <View style={styles.cardBottomIconWrap}>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="2" y="5" width="20" height="14" rx="2" />
                      <Line x1="2" y1="10" x2="22" y2="10" />
                    </Svg>
                  </View>
                </TouchableOpacity>

                {/* Right Column Stack */}
                <View style={styles.rightColumnStack}>
                  {/* Right Card: CI Points Redemption */}
                  <TouchableOpacity
                    style={styles.rightCard}
                    activeOpacity={0.82}
                    onPress={() => handleSendPrompt('How do I redeem my CI Points?')}
                  >
                    <View>
                      <Text style={styles.cardTitleText}>Redeeming CI Points</Text>
                      <Text style={styles.cardSubText}>Discounts & voucher redemptions</Text>
                    </View>
                    <View style={styles.pointsPillRow}>
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#E9D5FF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <Circle cx="12" cy="12" r="10" />
                        <Path d="M12 6v12M15 9.5a3 3 0 0 0-6 0c0 3 6 2 6 5a3 3 0 0 1-6 0" />
                      </Svg>
                      <Text style={styles.pointsPillText}>Cikka Mall & Rewards</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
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
                      {msg.text}
                    </Text>

                    {/* Optional Escalate Link / Action Hook */}
                    {!isUser && Boolean(msg.actionHook?.screen) && (
                      <View style={styles.botActionRow}>
                        <TouchableOpacity
                          style={styles.botEscalateBtn}
                          activeOpacity={0.75}
                          onPress={() => {
                            if (msg.actionHook?.screen) {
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

        {/* Bottom Prompt Bar */}
        <View
          style={[
            styles.bottomInputBarWrap,
            {
              paddingBottom:
                keyboardHeight > 0
                  ? Platform.OS === 'android'
                    ? Math.max(insets.bottom, 36) + 16
                    : 12
                  : Math.max(insets.bottom, 16),
            },
          ]}
        >
          <TouchableOpacity
            style={styles.bottomInputBar}
            activeOpacity={1}
            onPress={() => textInputRef.current?.focus()}
          >
            <TextInput
              ref={textInputRef}
              style={styles.textInput}
              placeholder="Ask anything..."
              placeholderTextColor="#71717A"
              value={inputPrompt}
              onChangeText={setInputPrompt}
              onSubmitEditing={() => handleSendPrompt()}
              returnKeyType="send"
              enablesReturnKeyAutomatically
              autoCorrect={false}
              autoCapitalize="sentences"
            />

            {inputPrompt.trim().length > 0 && (
              <TouchableOpacity
                style={styles.sendActionBtnActive}
                activeOpacity={0.8}
                onPress={() => handleSendPrompt()}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="22" y1="2" x2="11" y2="13" />
                  <Polyline points="22 2 15 22 11 13 2 9 22 2" />
                </Svg>
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        </View>
        </Animated.View>
      </KeyboardAvoidingView>

      <Modal visible={ticketModalVisible} animationType="slide" transparent onRequestClose={() => setTicketModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#111115', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '88%', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700' }}>Support Tickets</Text>
              <TouchableOpacity onPress={() => setTicketModalVisible(false)}>
                <Text style={{ color: '#A1A1AA', fontSize: 14, fontWeight: '600' }}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={{ color: '#A1A1AA', fontSize: 12, marginBottom: 6 }}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {(
                  [
                    { id: 'BBPS_PAYMENT', label: 'Bill Payment' },
                    { id: 'MALL_ORDER', label: 'Mall Order' },
                    { id: 'CI_POINTS', label: 'CI Points' },
                    { id: 'CARD_LINKING', label: 'Cards' },
                    { id: 'KYC_PAN', label: 'PAN KYC' },
                    { id: 'OTHER', label: 'Other' },
                  ] as const
                ).map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setTicketCategory(cat.id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 999,
                      marginRight: 8,
                      backgroundColor: ticketCategory === cat.id ? '#7C3AED' : '#1F1F27',
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>{cat.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={{ color: '#A1A1AA', fontSize: 12, marginBottom: 6 }}>Subject</Text>
              <TextInput
                value={ticketSubject}
                onChangeText={setTicketSubject}
                placeholder="Brief summary of your issue"
                placeholderTextColor="#71717A"
                style={{ backgroundColor: '#18181F', color: '#FFFFFF', borderRadius: 12, padding: 12, fontSize: 14, marginBottom: 12, borderWidth: 1, borderColor: '#27272F' }}
              />

              <Text style={{ color: '#A1A1AA', fontSize: 12, marginBottom: 6 }}>Description</Text>
              <TextInput
                value={ticketDescription}
                onChangeText={setTicketDescription}
                placeholder="Describe what happened (include order or transaction ID if any)"
                placeholderTextColor="#71717A"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={{ backgroundColor: '#18181F', color: '#FFFFFF', borderRadius: 12, padding: 12, fontSize: 14, minHeight: 90, marginBottom: 12, borderWidth: 1, borderColor: '#27272F' }}
              />

              {ticketFeedback ? (
                <Text style={{ color: ticketFeedback.includes('submitted') ? '#34D399' : '#F87171', fontSize: 12.5, marginBottom: 10 }}>
                  {ticketFeedback}
                </Text>
              ) : null}

              <TouchableOpacity
                onPress={handleCreateSupportTicket}
                disabled={submittingTicket}
                style={{ backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginBottom: 18, opacity: submittingTicket ? 0.6 : 1 }}
              >
                {submittingTicket ? (
                  <ActivityIndicator size="small" color="#09090B" />
                ) : (
                  <Text style={{ color: '#09090B', fontSize: 14, fontWeight: '700' }}>Submit Ticket</Text>
                )}
              </TouchableOpacity>

              {myTickets.length > 0 && (
                <View style={{ borderTopWidth: 1, borderColor: '#27272F', paddingTop: 14, paddingBottom: 16 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginBottom: 10 }}>Your Recent Tickets</Text>
                  {myTickets.map((t) => (
                    <View key={t.id} style={{ backgroundColor: '#18181F', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#27272F' }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ color: '#A78BFA', fontSize: 12, fontWeight: '700' }}>{t.ticketNumber}</Text>
                        <Text style={{ color: t.status === 'RESOLVED' ? '#34D399' : '#FBBF24', fontSize: 11, fontWeight: '700' }}>{t.status}</Text>
                      </View>
                      <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '600', marginBottom: 4 }}>{t.subject}</Text>
                      {Array.isArray(t.messages) && t.messages.length > 1 && (
                        <Text style={{ color: '#D4D4D8', fontSize: 12, marginTop: 4 }}>
                          Latest reply: {t.messages[t.messages.length - 1].body}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  keyboardContainer: {
    flex: 1,
  },
  innerContainer: {
    flex: 1,
  },
  /* Hero Purple Ambient Glow Layer (From Cikka Seller Portal Flow.html) */
  heroPurpleGlowWrap: {
    position: 'absolute',
    top: -20,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    zIndex: 0,
  },
  heroPurpleGlowGradient: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    zIndex: 10,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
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
