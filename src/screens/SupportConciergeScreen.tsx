import '@/utils/applyGlobalFont';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ScaledKeyboardAvoidingView as KeyboardAvoidingView,
  ScaledModal as Modal,
} from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Headphones,
  Image as ImageIcon,
  MessageSquare,
  Minus,
  Plus,
  X,
} from 'lucide-react-native';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/api/client';

import { runTryAsync } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';
export type SupportTopic =
  | 'Payment & Bill Settlement'
  | 'Gift Card & Voucher'
  | 'CI Points & Rewards'
  | 'Refund & Cancellation'
  | 'Account & Profile'
  | 'Other Enquiry';

export interface SupportFaqItem {
  id: number;
  topic: SupportTopic;
  question: string;
  answer: string;
}

export interface SupportTicketItem {
  id: string;
  ticketId: string;
  topic: SupportTopic;
  title: string;
  description: string;
  date: string;
  status: 'resolved' | 'submitted';
  resolutionSummary?: string;
  resolvedDate?: string;
  resolvedBy?: string;
  referenceId?: string;
  email: string;
  attachments?: string[];
}

export interface SupportConciergeScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type ConciergeView = 'overview' | 'raise-ticket' | 'closed-conversations' | 'ticket-detail';

const SUPPORT_TOPICS: SupportTopic[] = [
  'Payment & Bill Settlement',
  'Gift Card & Voucher',
  'CI Points & Rewards',
  'Refund & Cancellation',
  'Account & Profile',
  'Other Enquiry',
];

const TOPIC_ACCENT: Record<SupportTopic, { bg: string; border: string; text: string }> = {
  'Payment & Bill Settlement': { bg: '#EFF6FF', border: '#BFDBFE', text: '#1D4ED8' },
  'Gift Card & Voucher': { bg: '#F5F3FF', border: '#DDD6FE', text: '#6D28D9' },
  'CI Points & Rewards': { bg: '#FFFBEB', border: '#FDE68A', text: '#B45309' },
  'Refund & Cancellation': { bg: '#F0FDF4', border: '#BBF7D0', text: '#15803D' },
  'Account & Profile': { bg: '#F1F5F9', border: '#CBD5E1', text: '#334155' },
  'Other Enquiry': { bg: '#F8FAFC', border: '#E2E8F0', text: '#475569' },
};

const MINIMAL_FAQS: SupportFaqItem[] = [
  {
    id: 1,
    topic: 'Gift Card & Voucher',
    question: 'How do I buy a gift card?',
    answer:
      'To buy a gift card, simply go to the brand whose gift card you want to purchase, select the desired amount, and complete the payment using UPI or a credit/debit card.',
  },
  {
    id: 2,
    topic: 'Gift Card & Voucher',
    question: 'Where can I find my purchased gift cards?',
    answer:
      'To find your purchased gift cards, tap on the top-right menu from the Home page and click on “My brand cards.”',
  },
  {
    id: 3,
    topic: 'Gift Card & Voucher',
    question: 'What types of gift cards are available on the platform?',
    answer:
      'A diverse range of gift cards are available, including popular retailers, restaurants, and entertainment options. Explore the available options by browsing a particular category and scrolling through the listed brands.',
  },
  {
    id: 4,
    topic: 'Gift Card & Voucher',
    question: 'How do I check the balance of my gift card?',
    answer:
      'To check the remaining balance of your gift card, please check directly with the brand the card belongs to.',
  },
  {
    id: 5,
    topic: 'Gift Card & Voucher',
    question: 'Is there an expiration date for the gift cards?',
    answer:
      'Yes, all gift cards have expiration dates. You can find this information in the terms and conditions of a brand card before purchase. After purchase, check the “My brand cards” section for the exact expiry date.',
  },
  {
    id: 6,
    topic: 'Gift Card & Voucher',
    question: 'Can I transfer a gift card to someone else?',
    answer:
      'Yes, you can share a gift card with anyone after it\'s generated. Please note that gift cards are like cash, so once shared there\'s no way to stop the other person from using it. Share with caution.',
  },
  {
    id: 7,
    topic: 'Gift Card & Voucher',
    question: 'Are there any fees associated with using or generating gift cards?',
    answer:
      'There are no fees for generating gift cards. However, if you pay using a debit or credit card, a small transaction fee is added to cover the payment provider’s processing charges.',
  },
  {
    id: 8,
    topic: 'Gift Card & Voucher',
    question: 'Can I get a refund for a purchased gift card?',
    answer:
      'Unfortunately, brands do not offer refunds or cancellations for purchased gift cards. Please review your selection carefully before completing the purchase.',
  },
  {
    id: 9,
    topic: 'Gift Card & Voucher',
    question: 'Are there restrictions on where I can use the gift cards?',
    answer:
      'Gift card usage restrictions depend on the brand. Please check the specific terms and conditions of the gift card to know where and how it can be used.',
  },
  {
    id: 10,
    topic: 'Gift Card & Voucher',
    question: 'How do I redeem a gift card?',
    answer:
      'Different brands have different redemption processes. Check the “How to use” section under the brand you want to redeem the card for, and you’ll find detailed instructions there.',
  },
  {
    id: 11,
    topic: 'Gift Card & Voucher',
    question: 'What security measures are in place to protect my gift card information?',
    answer:
      'We prioritize the security of your gift card information. Gift cards are generated automatically and only shared with you. Our platform uses encryption and industry-standard security measures to protect your data and transactions.',
  },
  {
    id: 12,
    topic: 'Gift Card & Voucher',
    question: 'How do I contact customer support for gift card-related issues?',
    answer:
      'If you face any issues with your gift cards, please reach out to our support team. Share the exact issue you’re facing, along with screenshots if possible, and we’ll assist you in resolving it quickly.',
  },
  {
    id: 13,
    topic: 'Payment & Bill Settlement',
    question: 'How long do credit card bill settlements take?',
    answer:
      'Most BBPS bill payments settle within a few minutes and reflect on your bank card statement inside 2 hours, along with instant CI Points.',
  },
  {
    id: 14,
    topic: 'CI Points & Rewards',
    question: 'How do CI Points work across rewards?',
    answer:
      'CI Points convert at 6 CI Points = ₹1 across luxury brand vouchers, Cikka Mall orders, and statement redemptions.',
  },
  {
    id: 15,
    topic: 'Refund & Cancellation',
    question: 'When are refunds credited for cancelled orders?',
    answer:
      'CI Points are restored immediately on cancellation, while UPI or card payments refund to your original source within 3–5 business days.',
  },
  {
    id: 16,
    topic: 'Account & Profile',
    question: 'Can I update my delivery address or contact details?',
    answer:
      'Yes. Go to Profile → Delivery Addresses to add or manage saved Home and Office addresses before dispatch.',
  },
];

const INITIAL_CONVERSATIONS: SupportTicketItem[] = [
  {
    id: 'sup-101',
    ticketId: '#CIK-849201',
    topic: 'Refund & Cancellation',
    title: 'Refund for cancelled Dyson Mall order',
    description:
      'Cancelled my Cikka Mall order prior to dispatch and requested restoration of paid amount and redeemed CI Points.',
    date: '2d ago',
    status: 'resolved',
    resolutionSummary:
      'Full refund of ₹12,500 to original UPI account and 3,200 CI Points were restored to your Official Points Passbook.',
    resolvedDate: '10 Nov 2026 · 04:15 PM',
    resolvedBy: 'Cikka Priority Desk',
    referenceId: 'CKA-0291011026001',
    email: 'concierge@cikka.app',
  },
  {
    id: 'sup-102',
    ticketId: '#CIK-847510',
    topic: 'Payment & Bill Settlement',
    title: 'HDFC Regalia bill settlement confirmation',
    description:
      'Bill payment completed on Cikka Pay; needed BBPS settlement confirmation and milestone points verification.',
    date: '14 Sep',
    status: 'resolved',
    resolutionSummary:
      'Settlement confirmed with HDFC Bank via NPCI BBPS. Card balance updated cleanly and +2,500 CI Points credited.',
    resolvedDate: '14 Sep 2026 · 06:05 PM',
    resolvedBy: 'Payments Specialist Team',
    referenceId: 'CKA-0291409026001',
    email: 'concierge@cikka.app',
  },
  {
    id: 'sup-103',
    ticketId: '#CIK-841092',
    topic: 'Gift Card & Voucher',
    title: 'Apple Store voucher PIN unlock assistance',
    description:
      'Voucher code appeared masked under My Coupons after redeeming CI Points.',
    date: '08 Sep',
    status: 'resolved',
    resolutionSummary:
      'Re-synced voucher vault credentials and verified active 12-month validity. Voucher PIN is now unlocked in My Coupons.',
    resolvedDate: '08 Sep 2026 · 01:40 PM',
    resolvedBy: 'Concierge Voucher Desk',
    referenceId: 'CI-891924',
    email: 'concierge@cikka.app',
  },
  {
    id: 'sup-104',
    ticketId: '#CIK-836418',
    topic: 'CI Points & Rewards',
    title: '5X accelerator bonus points adjustment',
    description:
      'Checking bonus CI Points accrual on Axis Magnus bill payment under Pro tier.',
    date: '18 Jul',
    status: 'resolved',
    resolutionSummary:
      'Verified eligible Pro tier multiplier and credited the remaining +1,250 bonus CI Points to your rewards ledger.',
    resolvedDate: '18 Jul 2026 · 07:30 PM',
    resolvedBy: 'Rewards Desk',
    referenceId: 'CKA-0291807026001',
    email: 'concierge@cikka.app',
  },
  {
    id: 'sup-105',
    ticketId: '#CIK-829774',
    topic: 'Account & Profile',
    title: 'Updated office address for upcoming delivery',
    description:
      'Requested updating flat/floor landmark before courier pickup.',
    date: '05 Jul',
    status: 'resolved',
    resolutionSummary:
      'Saved Office address coordinates and synced updated delivery note with courier partner prior to dispatch.',
    resolvedDate: '05 Jul 2026 · 11:20 AM',
    resolvedBy: 'Member Concierge',
    email: 'concierge@cikka.app',
  },
];

function TopicBadge({ topic }: { topic: SupportTopic }) {
  const palette = TOPIC_ACCENT[topic] || TOPIC_ACCENT['Other Enquiry'];
  return (
    <View style={[styles.topicTag, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <Text style={[styles.topicTagText, { color: palette.text }]} numberOfLines={1}>
        {topic}
      </Text>
    </View>
  );
}

function StatusBadge({ status }: { status: 'resolved' | 'submitted' }) {
  const isResolved = status === 'resolved';
  return (
    <View style={[styles.statusBadge, isResolved ? styles.statusBadgeGreen : styles.statusBadgeAmber]}>
      <View style={[styles.statusDot, { backgroundColor: isResolved ? '#16A34A' : '#D97706' }]} />
      <Text style={[styles.statusBadgeText, { color: isResolved ? '#15803D' : '#B45309' }]}>
        {isResolved ? 'Resolved' : 'Submitted'}
      </Text>
    </View>
  );
}

export default function SupportConciergeScreen({ onNavigate, onBack, data }: SupportConciergeScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [view, setView] = useState<ConciergeView>('overview');
  const [expandedFaqId, setExpandedFaqId] = useState<number | null>(1);

  // Conversations & Tickets state
  const [tickets, setTickets] = useState<SupportTicketItem[]>(INITIAL_CONVERSATIONS);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(INITIAL_CONVERSATIONS[0].id);
  const [topicFilter, setTopicFilter] = useState<'All' | SupportTopic>('All');

  // Ticket Raising Form state
  const [selectedTopic, setSelectedTopic] = useState<SupportTopic | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [emailInput, setEmailInput] = useState(() => user?.email || '');
  const [referenceInput, setReferenceInput] = useState('');
  const [detailsInput, setDetailsInput] = useState('');
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [submittedModalTicket, setSubmittedModalTicket] = useState<SupportTicketItem | null>(null);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ success: boolean; tickets: any[] }>('/support/tickets/my')
      .then((res) => {
        if (!mounted || !Array.isArray(res?.tickets)) return;
        const mapped: SupportTicketItem[] = res.tickets.map((t) => {
          const agentReply = Array.isArray(t.messages)
            ? [...t.messages].reverse().find((m: any) => m.senderType === 'AGENT')
            : null;
          return {
            id: t.id,
            ticketId: t.ticketNumber,
            topic: (t.category as SupportTopic) || 'General Account & App',
            title: t.subject,
            description: t.description,
            date: new Date(t.createdAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
            status: t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'resolved' : 'submitted',
            resolvedDate: t.resolvedAt
              ? new Date(t.resolvedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
              : undefined,
            resolvedBy: t.resolvedBy ? 'Cikka Support' : undefined,
            resolutionSummary: agentReply?.body,
            referenceId: t.orderId || t.bbpsTxnId || undefined,
            email: user?.email || 'member@cikka.app',
            attachments: Array.isArray(t.attachments) ? t.attachments : undefined,
          };
        });
        if (mapped.length > 0) {
          setTickets((prev) => {
            const ids = new Set(mapped.map((m) => m.id));
            return [...mapped, ...prev.filter((p) => !ids.has(p.id))];
          });
          setSelectedTicketId(mapped[0].id);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user?.email]);

  const detailsInputRef = useRef<TextInput>(null);

  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 24 : 16) + 6;
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || tickets[0],
    [tickets, selectedTicketId]
  );

  const filteredTickets = useMemo(() => {
    if (topicFilter === 'All') return tickets;
    return tickets.filter((t) => t.topic === topicFilter);
  }, [tickets, topicFilter]);

  const wordCount = useMemo(() => {
    const trimmed = detailsInput.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [detailsInput]);

  const handleDetailsChange = (text: string) => {
    const words = text.trim() ? text.trim().split(/\s+/) : [];
    if (words.length > 500 && text.length > detailsInput.length) return;
    setDetailsInput(text);
    if (formError) setFormError(null);
  };

  const handleAttachImage = async () => {
    if (attachedImages.length >= 3) {
      setFormError('You can attach up to 3 screenshots per ticket.');
      return;
    }
    try {
      const ImagePicker = await import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setFormError('Media permission is needed to attach a screenshot.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 3 - attachedImages.length,
        quality: 0.55,
        base64: true,
      });
      if (!result.canceled && result.assets?.length) {
        const uris = result.assets.map((a: any) =>
          a.base64 ? `data:${a.mimeType || 'image/jpeg'};base64,${a.base64}` : a.uri
        );
        setAttachedImages((prev) => [...prev, ...uris].slice(0, 3));
      }
    } catch {
      setFormError('Unable to open image picker right now.');
    }
  };

  const handleSubmitTicket = async () => {
    if (submittingTicket) return;
    if (!selectedTopic) {
      setFormError('Please choose which topic this ticket is about.');
      return;
    }
    if (!detailsInput.trim()) {
      setFormError('Please describe your issue so our concierge desk can resolve it.');
      return;
    }

    setSubmittingTicket(true);
    setFormError(null);
    const subjectText = titleInput.trim() || selectedTopic;
    const descText = detailsInput.trim();
    const refText = referenceInput.trim() || undefined;
    const emailText = emailInput.trim() || user?.email || 'member@cikka.app';
    const imgs = attachedImages.length > 0 ? [...attachedImages] : undefined;

    return await runTryAsync(async () => {
      const res = await apiRequest<{ success: boolean; ticket: any }>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject: subjectText,
          category: selectedTopic,
          description: descText,
          orderId: refText,
          email: emailText,
          phone: user?.phone,
          attachments: imgs,
        }),
      });

      const created: SupportTicketItem = {
        id: res?.ticket?.id || `sup-${Date.now()}`,
        ticketId: res?.ticket?.ticketNumber || `#SPT-${Date.now().toString().slice(-10)}`,
        topic: selectedTopic,
        title: subjectText,
        description: descText,
        date: 'Just now',
        status: 'submitted',
        referenceId: refText,
        email: emailText,
        attachments: imgs,
      };

      setTickets((prev) => [created, ...prev]);
      setSelectedTicketId(created.id);
      setSubmittedModalTicket(created);
      setFormError(null);
      setSelectedTopic(null);
      setTitleInput('');
      setReferenceInput('');
      setDetailsInput('');
      setAttachedImages([]);
    }, async (err: any) => {
      setFormError(err?.message || 'Unable to submit ticket right now. Please try again.');
    }, async () => {
      setSubmittingTicket(false);
    });
  };

  const handleMarkTicketResolved = (ticketId: string) => {
    const nowLabel = 'Resolved just now';
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: 'resolved',
              resolvedDate: nowLabel,
              resolvedBy: 'Confirmed by Member',
              resolutionSummary:
                t.resolutionSummary ||
                `Issue under "${t.topic}" was verified and marked resolved.`,
            }
          : t
      )
    );
  };

  const handleHeaderBack = () => {
    if (view === 'ticket-detail') {
      setView('closed-conversations');
      return;
    }
    if (view === 'raise-ticket' || view === 'closed-conversations') {
      setView('overview');
      return;
    }
    onBack?.();
  };

  // ── SHARED FULL-SCALE HEADER ──
  const renderHeader = (title: string, subtitle: string) => (
    <View style={[styles.topHeader, { paddingTop: topPad }]}>
      <TouchableOpacity hitSlop={hitSlopFor(40)}
        style={styles.backCircleBtn}
        onPress={handleHeaderBack}
        activeOpacity={0.75}
        accessibilityLabel="Back"
      >
        <ChevronLeft size={20} color="#0F172A" />
      </TouchableOpacity>
      <View style={styles.headerCenter}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.headerSubtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <TouchableOpacity hitSlop={hitSlopFor(40)}
        style={styles.backCircleBtn}
        onPress={() => onBack?.()}
        activeOpacity={0.75}
        accessibilityLabel="Close"
      >
        <X size={18} color="#0F172A" />
      </TouchableOpacity>
    </View>
  );

  // =========================================================================
  // VIEW 2: TICKET RAISING PAGE (Topics + Details + Submit)
  // =========================================================================
  if (view === 'raise-ticket') {
    return (
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {renderHeader('Raise a Support Ticket', 'Choose topic & share issue details')}

        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 24 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {formError && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{formError}</Text>
            </View>
          )}

          {/* Step 1: Topic Chips */}
          <Text style={styles.sectionLabel}>1. WHICH TOPIC IS THIS ABOUT?</Text>
          <View style={styles.topicsGrid}>
            {SUPPORT_TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <TouchableOpacity
                  key={topic}
                  style={[styles.topicChoicePill, active && styles.topicChoicePillActive]}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedTopic(topic);
                    if (formError) setFormError(null);
                  }}
                >
                  {active && <Check size={14} color="#FFFFFF" strokeWidth={2.5} />}
                  <Text
                    style={[styles.topicChoiceText, active && styles.topicChoiceTextActive]}
                  >
                    {topic}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Step 2: Subject / Short Summary */}
          <Text style={styles.sectionLabel}>2. SUBJECT (OPTIONAL)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.textInput}
              value={titleInput}
              onChangeText={setTitleInput}
              placeholder="e.g., Cashback pending on recent bill"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Step 3: Reference / Transaction ID */}
          <Text style={styles.sectionLabel}>3. TRANSACTION / ORDER ID (OPTIONAL)</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.textInput}
              value={referenceInput}
              onChangeText={setReferenceInput}
              placeholder="e.g., CKA-0291409026001 or #ORD..."
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
            />
          </View>

          {/* Step 4: Email for Updates */}
          <Text style={styles.sectionLabel}>4. EMAIL FOR UPDATES</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.textInput}
              value={emailInput}
              onChangeText={setEmailInput}
              placeholder="name@example.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Step 5: Issue Details */}
          <View style={styles.labelRow}>
            <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>5. ISSUE DETAILS</Text>
            <Text style={styles.counterText}>{wordCount} / 500 words</Text>
          </View>
          <TouchableOpacity accessible={false}
            style={styles.multilineWrap}
            activeOpacity={1}
            onPress={() => detailsInputRef.current?.focus()}
          >
            <TextInput
              ref={detailsInputRef}
              style={styles.multilineInput}
              value={detailsInput}
              onChangeText={handleDetailsChange}
              placeholder="Explain what happened and what resolution you need..."
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </TouchableOpacity>

          {/* Optional Screenshot Attachment */}
          <View style={styles.attachRow}>
            <TouchableOpacity
              style={styles.attachOutlineBtn}
              activeOpacity={0.8}
              onPress={handleAttachImage}
            >
              <ImageIcon size={16} color="#0F172A" />
              <Text style={styles.attachOutlineText}>
                Attach Screenshot ({attachedImages.length}/3)
              </Text>
            </TouchableOpacity>
          </View>

          {attachedImages.length > 0 && (
            <View style={styles.thumbsRow}>
              {attachedImages.map((uri, idx) => (
                <View key={`${uri}-${idx}`} style={styles.thumbItem}>
                  <Image source={{ uri }} style={styles.thumbImg} />
                  <TouchableOpacity accessibilityLabel="Remove"
                    style={styles.thumbRemove}
                    onPress={() =>
                      setAttachedImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <X size={11} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={[styles.stickyFooter, { paddingBottom: bottomPad }]}>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.88}
            onPress={handleSubmitTicket}
          >
            <FileText size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Submit Support Ticket</Text>
          </TouchableOpacity>
        </View>

        {/* Ticket Confirmation Modal */}
        <Modal
          visible={!!submittedModalTicket}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setSubmittedModalTicket(null)}
        >
          <View style={styles.modalBackdrop}>
            <BottomSlideSheet visible={Boolean(submittedModalTicket)} style={styles.confirmCard}>
              <View style={styles.confirmCheckCircle}>
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="20 6 9 17 4 12" />
                </Svg>
              </View>
              <Text style={styles.confirmTitle}>Ticket Raised</Text>
              <Text style={styles.confirmSub}>
                Reference <Text style={styles.confirmBold}>{submittedModalTicket?.ticketId}</Text> under{' '}
                <Text style={styles.confirmBold}>{submittedModalTicket?.topic}</Text>
              </Text>
              <Text style={styles.confirmHint}>
                Updates will be sent to {submittedModalTicket?.email}. Track status anytime in Closed Conversations.
              </Text>

              <View style={styles.confirmBtnRow}>
                <TouchableOpacity
                  style={styles.secondaryHalfBtn}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSubmittedModalTicket(null);
                    setView('overview');
                  }}
                >
                  <Text style={styles.secondaryHalfBtnText}>Done</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.primaryHalfBtn}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSubmittedModalTicket(null);
                    setView('ticket-detail');
                  }}
                >
                  <Text style={styles.primaryHalfBtnText}>View Ticket</Text>
                </TouchableOpacity>
              </View>
            </BottomSlideSheet>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    );
  }

  // =========================================================================
  // VIEW 3: CLOSED CONVERSATIONS (Filter by Topic + Resolution Previews)
  // =========================================================================
  if (view === 'closed-conversations') {
    const resolvedCount = tickets.filter((t) => t.status === 'resolved').length;

    return (
      <View style={styles.screen}>
        {renderHeader(
          'Closed Conversations',
          `${resolvedCount} Resolved • Filter by topic`
        )}

        {/* Topic Filter Chips */}
        <View style={styles.filterBarWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScrollContent}
          >
            <TouchableOpacity
              style={[styles.filterChip, topicFilter === 'All' && styles.filterChipActive]}
              onPress={() => setTopicFilter('All')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.filterChipText,
                  topicFilter === 'All' && styles.filterChipTextActive,
                ]}
              >
                All ({tickets.length})
              </Text>
            </TouchableOpacity>
            {SUPPORT_TOPICS.map((topic) => {
              const count = tickets.filter((t) => t.topic === topic).length;
              if (count === 0) return null;
              const active = topicFilter === topic;
              return (
                <TouchableOpacity
                  key={topic}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setTopicFilter(topic)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {topic} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          {filteredTickets.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.convoCard}
              activeOpacity={0.82}
              onPress={() => {
                setSelectedTicketId(item.id);
                setView('ticket-detail');
              }}
            >
              <View style={styles.convoTopRow}>
                <TopicBadge topic={item.topic} />
                <StatusBadge status={item.status} />
              </View>

              <View style={styles.convoTitleRow}>
                <Text style={styles.convoTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <ChevronRight size={17} color="#94A3B8" />
              </View>

              <Text style={styles.convoMeta}>
                {item.ticketId} · {item.date}
              </Text>

              {/* Resolution Preview */}
              <View
                style={[
                  styles.convoResolveBox,
                  item.status === 'resolved' ? styles.convoResolveBoxGreen : styles.convoResolveBoxQueue,
                ]}
              >
                <Text style={styles.convoResolveLabel}>
                  {item.status === 'resolved' ? 'Resolution: ' : 'Status: '}
                  <Text style={styles.convoResolveText}>
                    {item.status === 'resolved'
                      ? item.resolutionSummary
                      : 'Assigned to Priority Concierge Desk for review.'}
                  </Text>
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  // =========================================================================
  // VIEW 4: TICKET & RESOLUTION DETAIL VIEW
  // =========================================================================
  if (view === 'ticket-detail' && selectedTicket) {
    const isResolved = selectedTicket.status === 'resolved';

    return (
      <View style={styles.screen}>
        {renderHeader(`Ticket ${selectedTicket.ticketId}`, selectedTicket.topic)}

        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 24 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Status + 3-Step Timeline Progress */}
          <View style={styles.detailHeroCard}>
            <View style={styles.detailTopBadges}>
              <TopicBadge topic={selectedTicket.topic} />
              <StatusBadge status={selectedTicket.status} />
            </View>

            <Text style={styles.detailTitle}>{selectedTicket.title}</Text>
            <Text style={styles.detailSubtitle}>
              {isResolved
                ? `Closed & resolved · ${selectedTicket.resolvedDate || selectedTicket.date}`
                : `Submitted ${selectedTicket.date} · Priority queue (avg. < 15 mins)`}
            </Text>

            <View style={styles.stepTrackRow}>
              <View
                style={[
                  styles.stepBar,
                  { backgroundColor: isResolved ? '#16A34A' : '#0F172A' },
                ]}
              />
              <View
                style={[
                  styles.stepBar,
                  { backgroundColor: isResolved ? '#16A34A' : '#E2E8F0' },
                ]}
              />
              <View
                style={[
                  styles.stepBar,
                  { backgroundColor: isResolved ? '#16A34A' : '#E2E8F0' },
                ]}
              />
            </View>
            <View style={styles.stepLabelsRow}>
              <Text style={styles.stepLabelText}>Submitted</Text>
              <Text style={styles.stepLabelText}>Reviewed</Text>
              <Text style={[styles.stepLabelText, isResolved && { color: '#15803D', fontWeight: '700' }]}>
                Resolved
              </Text>
            </View>
          </View>

          {/* Resolution Section ("and resolve of that!") */}
          <View style={[styles.resolutionCard, !isResolved && styles.resolutionCardPending]}>
            <View style={styles.resolutionHeader}>
              <View style={[styles.resolutionIconCircle, !isResolved && { backgroundColor: '#FEF3C7' }]}>
                {isResolved ? (
                  <Check size={16} color="#16A34A" strokeWidth={2.5} />
                ) : (
                  <Headphones size={16} color="#B45309" />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.resolutionTitle, !isResolved && { color: '#92400E' }]}>
                  {isResolved ? 'Resolution Summary' : 'Awaiting Concierge Resolution'}
                </Text>
                <Text style={styles.resolutionMeta}>
                  {isResolved
                    ? `${selectedTicket.resolvedBy || 'Cikka Concierge Desk'} · ${selectedTicket.resolvedDate || selectedTicket.date}`
                    : `Notifications will be sent to ${selectedTicket.email}`}
                </Text>
              </View>
            </View>

            <Text style={styles.resolutionBody}>
              {isResolved
                ? selectedTicket.resolutionSummary
                : 'Your ticket has been logged with the selected topic team. You can also mark it resolved below once sorted.'}
            </Text>

            {!isResolved && (
              <TouchableOpacity hitSlop={hitSlopFor(40)}
                style={styles.markResolvedBtn}
                activeOpacity={0.85}
                onPress={() => handleMarkTicketResolved(selectedTicket.id)}
              >
                <Check size={15} color="#0F172A" strokeWidth={2.5} />
                <Text style={styles.markResolvedText}>Mark Conversation Resolved</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Ticket & Query Metadata */}
          <View style={styles.metaCard}>
            <Text style={styles.metaSectionHeading}>TICKET & TOPIC DETAILS</Text>

            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>Topic</Text>
              <Text style={styles.metaVal}>{selectedTicket.topic}</Text>
            </View>
            <View style={styles.metaDivider} />

            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>Ticket ID</Text>
              <Text style={styles.metaVal}>{selectedTicket.ticketId}</Text>
            </View>
            <View style={styles.metaDivider} />

            {selectedTicket.referenceId && (
              <>
                <View style={styles.metaRow}>
                  <Text style={styles.metaKey}>Reference ID</Text>
                  <Text style={styles.metaVal}>{selectedTicket.referenceId}</Text>
                </View>
                <View style={styles.metaDivider} />
              </>
            )}

            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>Update Email</Text>
              <Text style={styles.metaVal}>{selectedTicket.email}</Text>
            </View>
            <View style={styles.metaDivider} />

            <View style={styles.metaQueryBlock}>
              <Text style={styles.metaKey}>Your Query</Text>
              <Text style={styles.metaQueryText}>{selectedTicket.description}</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // =========================================================================
  // VIEW 1: FULL-SCALE SUPPORT & CONCIERGE OVERVIEW (Minimal Questions + Raise + Closed)
  // =========================================================================
  return (
    <View style={styles.screen}>
      {renderHeader('24/7 Support & Concierge', 'Minimal Help Desk & Ticket Resolution')}

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Concierge Hero Banner */}
        <View style={styles.conciergeBanner}>
          <View style={styles.conciergeIconBox}>
            <Headphones size={22} color="#0F172A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.conciergeBannerTitle}>Priority Member Concierge</Text>
            <Text style={styles.conciergeBannerSub}>
              Browse quick answers or raise a ticket by topic.
            </Text>
          </View>
        </View>

        {/* Minimal Popular Questions (5 Essential FAQs) */}
        <Text style={styles.sectionLabel}>POPULAR QUESTIONS</Text>
        <View style={styles.faqStack}>
          {MINIMAL_FAQS.map((faq) => {
            const isOpen = expandedFaqId === faq.id;
            return (
              <TouchableOpacity
                key={faq.id}
                style={[styles.faqCard, isOpen && styles.faqCardOpen]}
                activeOpacity={0.85}
                onPress={() => setExpandedFaqId(isOpen ? null : faq.id)}
              >
                <View style={styles.faqRow}>
                  <View style={styles.faqNumBadge}>
                    <Text style={styles.faqNumText}>{faq.id}</Text>
                  </View>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                  </View>
                  {isOpen ? (
                    <Minus size={18} color="#475569" />
                  ) : (
                    <Plus size={18} color="#64748B" />
                  )}
                </View>

                {isOpen && (
                  <View style={styles.faqAnswerBox}>
                    <Text style={styles.faqAnswer}>{faq.answer}</Text>
                    <View style={styles.faqTopicRow}>
                      <TopicBadge topic={faq.topic} />
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => {
                          if (onNavigate) {
                            onNavigate('help-support', { view: 'contact-desk', from: 'support-concierge' });
                          } else {
                            setSelectedTopic(faq.topic);
                            setView('raise-ticket');
                          }
                        }}
                      >
                        <Text style={styles.faqRaiseLink}>Still need help? Contact support →</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Closed Conversations Entry Card */}
        <Text style={[styles.sectionLabel, { marginTop: 6 }]}>TICKETS & PAST RESOLUTIONS</Text>
        <TouchableOpacity
          style={styles.closedEntryCard}
          activeOpacity={0.82}
          onPress={() => {
            setTopicFilter('All');
            setView('closed-conversations');
          }}
        >
          <View style={styles.closedEntryIcon}>
            <MessageSquare size={19} color="#0F172A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.closedEntryTitle}>
              Closed Conversations ({tickets.length})
            </Text>
            <Text style={styles.closedEntrySub}>
              View topics raised and how each issue was resolved
            </Text>
          </View>
          <ChevronRight size={18} color="#94A3B8" />
        </TouchableOpacity>
      </ScrollView>

      {/* Sticky Bottom Contact Support Button */}
      <View style={[styles.stickyFooter, { paddingBottom: Math.max(bottomPad, 16) }]}>
        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.88}
          onPress={() => {
            if (onNavigate) {
              onNavigate('help-support', { view: 'contact-desk', from: 'support-concierge' });
            } else {
              setView('raise-ticket');
            }
          }}
        >
          <Text style={styles.primaryBtnText}>Contact Support</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1.0,
    marginBottom: 10,
  },

  /* Concierge Banner */
  conciergeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 20,
  },
  conciergeIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  conciergeBannerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  conciergeBannerSub: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#64748B',
    marginTop: 2,
  },

  /* Minimal FAQs */
  faqStack: {
    gap: 10,
    marginBottom: 18,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  faqCardOpen: {
    borderColor: '#CBD5E1',
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  faqNumBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  faqNumText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    lineHeight: 19,
  },
  faqAnswerBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  faqAnswer: {
    fontSize: 13,
    fontWeight: '400',
    color: '#475569',
    lineHeight: 19,
  },
  faqTopicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  faqRaiseLink: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },

  /* Closed Entry Card */
  closedEntryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
  },
  closedEntryIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedEntryTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  closedEntrySub: {
    fontSize: 12,
    fontWeight: '400',
    color: '#64748B',
    marginTop: 2,
  },

  /* Sticky Footer & Primary CTA */
  stickyFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#0F172A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Topic & Status Badges */
  topicTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  topicTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusBadgeGreen: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  statusBadgeAmber: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },

  /* Raise Ticket Form */
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#B91C1C',
  },
  topicsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  topicChoicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topicChoicePillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  topicChoiceText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
  },
  topicChoiceTextActive: {
    color: '#FFFFFF',
  },
  inputWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 48,
    paddingHorizontal: 14,
    justifyContent: 'center',
    marginBottom: 18,
  },
  textInput: {
    fontSize: 14,
    fontWeight: '400',
    color: '#475569',
    padding: 0,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  counterText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
  },
  multilineWrap: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 115,
    padding: 14,
    marginBottom: 14,
  },
  multilineInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '400',
    color: '#475569',
    lineHeight: 20,
    padding: 0,
  },
  attachRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attachOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  attachOutlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  thumbsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  thumbItem: {
    position: 'relative',
  },
  thumbImg: {
    width: 60,
    height: 60,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  thumbRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Confirmation Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
  },
  confirmCheckCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  confirmSub: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#475569',
    textAlign: 'center',
    marginTop: 6,
  },
  confirmBold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  confirmHint: {
    fontSize: 12,
    fontWeight: '400',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 8,
    marginBottom: 18,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  secondaryHalfBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryHalfBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  primaryHalfBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryHalfBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Closed Conversations */
  filterBarWrap: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
  },
  filterScrollContent: {
    paddingHorizontal: 18,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  convoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    marginBottom: 12,
  },
  convoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  convoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convoTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 20,
  },
  convoMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 4,
    marginBottom: 10,
  },
  convoResolveBox: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  convoResolveBoxGreen: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  convoResolveBoxQueue: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  convoResolveLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 17,
  },
  convoResolveText: {
    fontWeight: '400',
    color: '#475569',
  },

  /* Ticket Detail */
  detailHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 14,
  },
  detailTopBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 23,
  },
  detailSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 4,
    marginBottom: 16,
  },
  stepTrackRow: {
    flexDirection: 'row',
    gap: 6,
  },
  stepBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  stepLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  stepLabelText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  resolutionCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 16,
    marginBottom: 14,
  },
  resolutionCardPending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  resolutionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  resolutionIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resolutionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#14532D',
  },
  resolutionMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 1,
  },
  resolutionBody: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#334155',
    lineHeight: 20,
  },
  markResolvedBtn: {
    marginTop: 14,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  markResolvedText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  metaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  metaSectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.9,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    gap: 12,
  },
  metaKey: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
  },
  metaVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'right',
    flexShrink: 1,
  },
  metaDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 6,
  },
  metaQueryBlock: {
    paddingTop: 6,
    gap: 6,
  },
  metaQueryText: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#475569',
    lineHeight: 20,
  },
});

