import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  Image,
  Modal,
} from 'react-native';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/api/client';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Line, Polyline } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';
import {
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Headphones,
  Image as ImageIcon,
  X,
  Phone,
  FileText,
  Check,
  Bell,
  Landmark,
  User,
  Tag,
  MessageSquare,
  Plus,
  Minus,
} from 'lucide-react-native';

import { runTryAsync } from '@/utils/tryFlow';
const renderTicketIcon = (iconName: string, size: number = 20, color: string = '#0F172A') => {
  switch (iconName) {
    case 'Landmark':
      return <Landmark size={size} color={color} />;
    case 'User':
      return <User size={size} color={color} />;
    case 'Tag':
      return <Tag size={size} color={color} />;
    default:
      return <MessageSquare size={size} color={color} />;
  }
};

const ModernHeadphonesIcon = ({ size = 22, color = '#9333EA' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M11.5 2.25 L12.45 2.25 L14.15 2.5 L15.7 2.95 L17.3 3.7 L18.15 4.25 L19.0 4.95 L19.9 5.95 L20.55 6.9 L21.05 7.9 L21.45 9.0 L21.8 10.65 L21.95 12.4 L21.9 14.7 L21.7 16.35 L21.25 18.1 L20.55 19.4 L20.35 19.6 L19.75 19.9 L19.45 19.95 L19.25 19.75 L19.5 17.55 L19.85 15.55 L20.1 15.2 L20.3 14.65 L20.45 12.85 L20.2 10.75 L19.55 8.8 L19.1 7.9 L18.35 6.8 L17.1 5.55 L16.3 5.0 L15.4 4.55 L14.5 4.25 L13.3 4.05 L10.65 4.05 L9.45 4.25 L8.55 4.55 L7.1 5.35 L6.6 5.75 L5.4 7.05 L4.7 8.15 L4.1 9.5 L3.7 10.9 L3.5 12.35 L3.6 14.4 L3.8 15.15 L4.1 15.55 L4.5 18.0 L4.55 19.15 L4.7 19.7 L4.5 19.95 L4.05 19.85 L3.6 19.6 L3.05 18.9 L2.55 17.7 L2.2 16.1 L2.0 13.85 L2.0 11.6 L2.2 10.1 L2.45 9.05 L3.15 7.3 L3.65 6.45 L4.3 5.6 L5.15 4.75 L6.45 3.8 L7.4 3.3 L9.0 2.7 L10.6 2.35 L11.45 2.3 Z" />
    <Path d="M5.9 12.85 L6.4 12.85 L6.95 13.05 L7.45 13.5 L7.65 13.9 L8.5 19.7 L8.5 20.5 L8.25 21.05 L7.55 21.6 L7.15 21.7 L6.55 21.65 L5.65 21.2 L5.35 20.85 L5.2 20.5 L4.35 14.3 L4.55 13.75 L4.95 13.3 L5.55 12.95 L5.85 12.9 Z" />
    <Path d="M17.55 12.85 L18.25 12.9 L18.8 13.15 L19.45 13.85 L19.6 14.4 L18.8 20.3 L18.45 21.05 L18.1 21.35 L17.6 21.6 L16.8 21.7 L16.05 21.4 L15.7 21.05 L15.45 20.5 L15.45 19.7 L16.3 13.85 L16.65 13.3 L17.2 12.95 L17.5 12.9 Z" />
  </Svg>
);

export interface HelpSupportScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  onClose?: () => void;
  initialView?: 'faq' | 'contact-desk' | 'ticket-detail';
  data?: any;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

export interface ClosedTicket {
  id: string;
  ticketId: string;
  title: string;
  subtitle: string;
  date: string;
  icon: string;
  ticketType: string;
  description: string;
  category: string;
  transactionId?: string;
  orderId?: string;
  email: string;
  status: 'submitted' | 'in_progress' | 'resolved';
}

export const INITIAL_CLOSED_TICKETS: ClosedTicket[] = [
  {
    id: '1',
    ticketId: '#114666577',
    title: 'When will I get the refund?',
    subtitle: 'Testing ticket',
    date: '5d',
    icon: 'Landmark',
    ticketType: 'Ticket for Customer',
    description: 'Testing ticket',
    category: 'Transaction',
    transactionId: '01KWVGNR6RXKN19YKVR3Q5TZBH',
    orderId: 'ORD_994821034',
    email: 'mock@hubble.money',
    status: 'submitted',
  },
  {
    id: '2',
    ticketId: '#114666578',
    title: 'Unable to make payments',
    subtitle: 'Testing ticket',
    date: '9 Sept',
    icon: 'User',
    ticketType: 'Ticket for Customer',
    description: 'Payment failed during checkout with error code ERR_GATEWAY_TIMEOUT.',
    category: 'Payment Issues',
    transactionId: '01KWVGNR88732109AKLVNZ981Q',
    email: 'mock@hubble.money',
    status: 'resolved',
  },
  {
    id: '3',
    ticketId: '#114666579',
    title: 'Voucher balance verification',
    subtitle: 'Resolved ticket',
    date: '9 Sept',
    icon: 'Tag',
    ticketType: 'Ticket for Customer',
    description: 'Verified brand gift card activation status — Cikka Reward Store coupons never expire.',
    category: 'Voucher Validity',
    transactionId: '01KWVGNR99341108BNLVMK122A',
    email: 'support@cikka.club',
    status: 'resolved',
  },
  {
    id: '4',
    ticketId: '#114666580',
    title: 'Change Profile name or Email',
    subtitle: 'Resolved ticket',
    date: '9 Sept',
    icon: 'User',
    ticketType: 'Ticket for Customer',
    description: 'Requesting to update registered email address and name on Cikka account.',
    category: 'Account',
    email: 'support@cikka.club',
    status: 'resolved',
  },
  {
    id: '5',
    ticketId: '#114666581',
    title: 'Voucher balance activation check',
    subtitle: 'Resolved ticket',
    date: '6 Jul',
    icon: 'Tag',
    ticketType: 'Ticket for Customer',
    description: 'Assisted member with redeeming voucher code inside partner merchant checkout.',
    category: 'Voucher Validity',
    transactionId: '01KWVGNR55112007XPLVTR441P',
    email: 'support@cikka.club',
    status: 'resolved',
  },
  {
    id: '6',
    ticketId: '#114666582',
    title: 'test ticket',
    subtitle: 'test ticket',
    date: '6 Jul',
    icon: 'MessageSquare',
    ticketType: 'Ticket for Customer',
    description: 'test ticket',
    category: 'General',
    email: 'mock@hubble.money',
    status: 'resolved',
  },
  {
    id: '7',
    ticketId: '#114666583',
    title: 'test ticket 2',
    subtitle: 'ignore , from priyanshu',
    date: '6 Jul',
    icon: 'MessageSquare',
    ticketType: 'Ticket for Customer',
    description: 'ignore , from priyanshu',
    category: 'General',
    email: 'mock@hubble.money',
    status: 'resolved',
  },
];

export const GIFT_CARD_FAQS: FaqItem[] = [
  {
    id: 1,
    question: 'How do I buy a gift card?',
    answer:
      'Select any brand from the Reward Store, choose your desired denomination, and tap "Redeem with CI Points". Confirm your selection on the next screen to instantly generate your verified digital gift card.',
  },
  {
    id: 2,
    question: 'Where can I find my purchased gift cards?',
    answer:
      'All your active and redeemed gift cards are safely stored in your account. You can view them anytime under "Orders" from the main menu or within the "My Vouchers" section in your Profile.',
  },
  {
    id: 3,
    question: 'What types of gift cards are available on the platform?',
    answer:
      'We offer official gift cards and vouchers across top categories including Food & Dining (Swiggy, Zomato), Groceries (Instamart, Blinkit), Shopping (Amazon, Myntra, Tata CliQ), Gaming (PlayStation), Travel (MakeMyTrip, Yatra), and Beauty & Wellness.',
  },
  {
    id: 4,
    question: 'How do I check the balance of my gift card?',
    answer:
      'Once added to the brand’s official app or website (e.g. Swiggy Money, Amazon Pay, Myntra Credit), your updated balance will be visible in the brand’s wallet section. Some brand portals also provide an online gift card balance enquiry page.',
  },
  {
    id: 5,
    question: 'Do Reward Store gift cards or coupons expire?',
    answer:
      'No — coupons and gift cards redeemed on Cikka Reward Store never expire. Your voucher remains active in My Coupons with lifetime validity until you redeem the full balance.',
  },
  {
    id: 6,
    question: 'Can I transfer a gift card to someone else?',
    answer:
      'Yes! Digital vouchers are bearer instruments. You can easily share the 16-digit voucher number and PIN with friends or family via WhatsApp, SMS, or email using the "Share" button on the voucher details card.',
  },
  {
    id: 7,
    question: 'Are there any fees associated with using or generating gift cards?',
    answer:
      'No. There are absolutely zero processing fees, service charges, or hidden deductions when generating or redeeming gift cards with your CI Points on Cikka. You get 100% of the voucher value.',
  },
  {
    id: 8,
    question: 'Can I get a refund for a purchased gift card?',
    answer:
      'Once an e-gift card code and PIN have been generated, they cannot be cancelled, refunded, or exchanged for cash in accordance with brand partner terms and standard gift card regulations.',
  },
  {
    id: 9,
    question: 'Are there restrictions on where I can use the gift cards?',
    answer:
      'Gift cards can be redeemed through the brand’s official mobile application, website, or physical retail outlets depending on the voucher type (Online, In-Store, or Both). Specific terms are listed in each card’s details.',
  },
  {
    id: 10,
    question: 'How do I redeem a gift card?',
    answer:
      'Copy your 16-digit voucher code and PIN. Open the respective partner brand app or website, go to "Account" or "Profile" > "Gift Cards" / "Add Voucher", enter your details, and the balance will be applied to your account or checkout immediately.',
  },
  {
    id: 11,
    question: 'What security measures are in place to protect my gift card information?',
    answer:
      'All gift card credentials are encrypted with 256-bit bank-grade encryption. Sensitive PIN numbers remain masked until you choose to reveal them, and only verified account owners can access the voucher codes.',
  },
  {
    id: 12,
    question: 'How do I contact customer support for gift card-related issues?',
    answer:
      'You can reach our dedicated support team 24/7 by tapping the "Contact support" button below. We offer instant live chat, email assistance at support@cikka.app, and priority callback for voucher inquiries.',
  },
];

export const ISSUE_TOPICS = [
  'Gift card code not working',
  'Balance not updating',
  'Voucher balance or PIN query',
  'Wrong brand or denomination',
  'Account & Profile update',
  'Payment & billing enquiry',
  'Credit Card Bill Payment Not Reflecting',
  'CI Points Not Credited',
  'Mall Order – Delivery, Damaged or Wrong Item',
  'Other assistance needed',
];

function HelpSupportScreen({ onBack, onClose, initialView, data }: HelpSupportScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const headerTopPad = Math.max(insets.top, Platform.OS === 'android' ? 28 : 20) + 8;
  const { user } = useAuth();
  const startView = (data?.view || data?.initialView || initialView || 'contact-desk') as
    | 'faq'
    | 'contact-desk'
    | 'ticket-detail';

  // Navigation view: defaults to 'contact-desk' (Image 2)
  const [currentView, setCurrentView] = useState<'faq' | 'contact-desk' | 'ticket-detail'>(startView);
  const [expandedFaqId, setExpandedFaqId] = useState<number | null>(null);

  // Tickets
  const [tickets, setTickets] = useState<ClosedTicket[]>(INITIAL_CLOSED_TICKETS);
  const [submittingTicket, setSubmittingTicket] = useState(false);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ success: boolean; tickets: any[] }>('/support/tickets/my')
      .then((res) => {
        if (!mounted || !Array.isArray(res?.tickets) || res.tickets.length === 0) return;
        const mapped: ClosedTicket[] = res.tickets.map((t) => ({
          id: t.id,
          ticketId: t.ticketNumber,
          title: t.subject,
          subtitle: String(t.description || '').slice(0, 45) || 'Support ticket',
          date: new Date(t.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          icon: 'MessageSquare',
          ticketType: 'Ticket for Customer',
          description: t.description,
          category: t.category,
          email: user?.email || 'member@cikka.club',
          transactionId: t.orderId || t.bbpsTxnId || t.ticketNumber,
          status: t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'resolved' : 'submitted',
        }));
        setTickets((prev) => {
          const ids = new Set(mapped.map((m) => m.id));
          return [...mapped, ...prev.filter((p) => !ids.has(p.id))];
        });
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, [user?.email]);
  const [selectedTicket, setSelectedTicket] = useState<ClosedTicket | null>(
    INITIAL_CLOSED_TICKETS[0] || null
  );

  // Form State for Support & Assistance Desk (Exact same as Image 2)
  const emailInputRef = useRef<TextInput>(null);
  const detailsInputRef = useRef<TextInput>(null);
  const [isEmailFocused, setIsEmailFocused] = useState<boolean>(false);
  const [isDetailsFocused, setIsDetailsFocused] = useState<boolean>(false);
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [showTopicPicker, setShowTopicPicker] = useState<boolean>(false);
  const [emailInput, setEmailInput] = useState<string>('');
  const [detailsInput, setDetailsInput] = useState<string>('');
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [ticketSuccessModal, setTicketSuccessModal] = useState<boolean>(false);
  const [successTicketData, setSuccessTicketData] = useState<{
    id: string;
    email: string;
    topic: string;
  } | null>(null);
  const [customAlertModal, setCustomAlertModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const handleGlobalClose = () => {
    if (onClose) {
      onClose();
    } else if (onBack) {
      onBack();
    }
  };

  const handleFaqToggle = (id: number) => {
    setExpandedFaqId((prev) => (prev === id ? null : id));
  };

  const wordCount = useMemo(() => {
    const trimmed = detailsInput.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [detailsInput]);

  const handleDetailsChange = (text: string) => {
    const words = text.trim().split(/\s+/);
    if (words.length > 500 && text.length > detailsInput.length) {
      return;
    }
    setDetailsInput(text);
  };

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const isEmailValid = EMAIL_REGEX.test(emailInput.trim());

  const isFormComplete = Boolean(
    selectedTopic.trim() &&
    isEmailValid &&
    detailsInput.trim()
  );

  const handleSubmitTicket = async () => {
    if (submittingTicket) return;
    if (!selectedTopic.trim()) {
      setCustomAlertModal({
        visible: true,
        title: 'Select Topic',
        message: 'Please choose an issue topic from the list to submit your query.',
      });
      return;
    }
    if (!isEmailValid) {
      setCustomAlertModal({
        visible: true,
        title: 'Valid Email Required',
        message: 'Please enter a valid email address (e.g. name@example.com) for ticket updates.',
      });
      return;
    }
    if (!detailsInput.trim()) {
      setCustomAlertModal({
        visible: true,
        title: 'Ticket Details',
        message: 'Please provide in-depth details about your support ticket.',
      });
      return;
    }

    setSubmittingTicket(true);
    const cleanEmail = emailInput.trim();
    const cleanDesc = detailsInput.trim();
    const cleanTopic = selectedTopic.trim();
    const imgs = [...attachedImages];

    return await runTryAsync(async () => {
      const res = await apiRequest<{ success: boolean; ticket: any }>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject: cleanTopic,
          category: cleanTopic,
          description: cleanDesc,
          email: cleanEmail,
          phone: user?.phone,
          attachments: imgs,
        }),
      });

      const serverTicketId = res?.ticket?.ticketNumber || `#SPT-${Date.now().toString().slice(-10)}`;
      const newTicket: ClosedTicket = {
        id: res?.ticket?.id || String(Date.now()),
        ticketId: serverTicketId,
        title: cleanTopic,
        subtitle: cleanDesc.slice(0, 45) || 'Support ticket',
        date: 'Just now',
        icon: 'MessageSquare',
        ticketType: 'Ticket for Customer',
        description: cleanDesc,
        category: cleanTopic,
        email: cleanEmail,
        transactionId: serverTicketId,
        status: 'submitted',
      };

      setTickets([newTicket, ...tickets]);
      setSelectedTicket(newTicket);
      setEmailInput('');
      setDetailsInput('');
      setSelectedTopic('');
      setAttachedImages([]);
      setSuccessTicketData({
        id: serverTicketId,
        email: newTicket.email,
        topic: cleanTopic || 'Support Request',
      });
      setTicketSuccessModal(true);
    }, async (err: any) => {
      setCustomAlertModal({
        visible: true,
        title: 'Submission Failed',
        message: err?.message || 'Unable to submit ticket right now. Please try again.',
      });
    }, async () => {
      setSubmittingTicket(false);
    });
  };

  const handleRequestCallback = () => {
    setCustomAlertModal({
      visible: true,
      title: 'Priority Callback Requested',
      message: 'Our priority support desk has queued an expedited callback to your registered phone number.\n\nA senior support specialist will contact you within 15 minutes.',
    });
  };

  const handleAttachImage = async () => {
    if (attachedImages.length >= 4) {
      setCustomAlertModal({
        visible: true,
        title: 'Limit Reached',
        message: 'You can attach up to 4 images per ticket.',
      });
      return;
    }
    try {
      const ImagePicker = await import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setAttachedImages((prev) => [...prev, 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=300'].slice(0, 4));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 4 - attachedImages.length,
        quality: 0.55,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newUris = result.assets.map((a: any) =>
          a.base64 ? `data:${a.mimeType || 'image/jpeg'};base64,${a.base64}` : a.uri
        );
        setAttachedImages((prev) => [...prev, ...newUris].slice(0, 4));
      }
    } catch {
      setAttachedImages((prev) => [...prev, 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=300'].slice(0, 4));
    }
  };

  const removeAttachedImage = (idx: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== idx));
  };

  // =========================================================================
  // VIEW 1: SUPPORT & ASSISTANCE DESK (Exact 2nd Image)
  // =========================================================================
  if (currentView === 'contact-desk') {
    return (
      <View style={styles.deskContainer}>
        {/* Header matching Image 2 */}
        <View style={[styles.deskHeader, { paddingTop: headerTopPad }]}>
          <TouchableOpacity
            style={styles.deskCircleBtn}
            onPress={handleGlobalClose}
            activeOpacity={0.7}
          >
            <ChevronLeft color="#0F172A" size={20} />
          </TouchableOpacity>

          <Text style={styles.deskHeaderTitle}>Support & Assistance Desk</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.deskScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Priority Client Support Card */}
          <View style={styles.priorityCard}>
            <ModernHeadphonesIcon size={38} color="#9333EA" />
            <View style={styles.priorityTextWrap}>
              <Text style={styles.priorityTitle}>Priority Client Support</Text>
              <Text style={styles.prioritySubtitle}>
                Submit your query for expedited review & callback.
              </Text>
            </View>
          </View>

          {/* 1. Select issue topic */}
          <Text style={styles.deskFieldLabel}>1. Select issue topic</Text>
          <TouchableOpacity
            style={styles.dropdownBtn}
            activeOpacity={0.8}
            onPress={() => setShowTopicPicker(true)}
          >
            <Text style={[styles.dropdownBtnText, !selectedTopic && styles.dropdownPlaceholderText]}>
              {selectedTopic || '-- Choose option --'}
            </Text>
            <ChevronDown size={18} color="#94A3B8" />
          </TouchableOpacity>

          {/* 2. Email address for ticket updates */}
          <Text style={styles.deskFieldLabel}>2. Email address for ticket updates</Text>
          <TouchableOpacity
            style={[styles.inputBox, isEmailFocused && styles.inputBoxFocused]}
            activeOpacity={1}
            onPress={() => emailInputRef.current?.focus()}
          >
            <TextInput
              ref={emailInputRef}
              style={styles.textInput}
              value={emailInput}
              onChangeText={setEmailInput}
              placeholder="Enter your email"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              onFocus={() => setIsEmailFocused(true)}
              onBlur={() => setIsEmailFocused(false)}
            />
          </TouchableOpacity>
          {emailInput.trim().length > 0 && !isEmailValid && (
            <Text style={styles.emailErrorText}>
              Please enter a valid email address (e.g. name@example.com)
            </Text>
          )}

          {/* 3. In-depth ticket details */}
          <View style={styles.fieldHeaderRow}>
            <Text style={[styles.deskFieldLabel, { marginBottom: 0 }]}>3. In-depth ticket details</Text>
            <Text style={styles.characterCountText}>{wordCount} / 500 words</Text>
          </View>
          <TouchableOpacity
            style={[styles.multilineInputBox, isDetailsFocused && styles.inputBoxFocused]}
            activeOpacity={1}
            onPress={() => detailsInputRef.current?.focus()}
          >
            <TextInput
              ref={detailsInputRef}
              style={styles.multilineInput}
              value={detailsInput}
              onChangeText={handleDetailsChange}
              placeholder={'Provide in-depth details about your support ticket\n(up to 500 words)...'}
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              onFocus={() => setIsDetailsFocused(true)}
              onBlur={() => setIsDetailsFocused(false)}
            />
          </TouchableOpacity>

          {/* 4. Image attachments (Optional) */}
          <View style={styles.fieldHeaderRow}>
            <Text style={[styles.deskFieldLabel, { marginBottom: 0 }]}>4. Image attachments (Optional)</Text>
            <Text style={styles.characterCountText}>{attachedImages.length} / 4 attached</Text>
          </View>
          <View style={styles.attachmentDashedBox}>
            <TouchableOpacity
              style={styles.attachBtn}
              activeOpacity={0.8}
              onPress={handleAttachImage}
            >
              <ImageIcon size={18} color="#9333EA" />
              <Text style={styles.attachBtnText}>Attach Images (Max 4)</Text>
            </TouchableOpacity>
            <Text style={styles.attachmentFormatText}>PNG, JPG, WEBP up to 10MB each</Text>

            {/* Attached Thumbnails Preview */}
            {attachedImages.length > 0 && (
              <View style={styles.previewContainer}>
                {attachedImages.map((uri, idx) => (
                  <View key={idx} style={styles.previewThumbWrapper}>
                    <Image source={{ uri }} style={styles.previewThumb} />
                    <TouchableOpacity
                      style={styles.removeThumbBtn}
                      onPress={() => removeAttachedImage(idx)}
                      activeOpacity={0.7}
                    >
                      <X size={10} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Action Button: Submit Ticket */}
          <View style={styles.deskActionBar}>
            <TouchableOpacity
              style={[styles.submitTicketBtn, !isFormComplete && styles.submitTicketBtnDisabled]}
              activeOpacity={0.85}
              disabled={!isFormComplete}
              onPress={handleSubmitTicket}
            >
              <FileText size={18} color={isFormComplete ? '#FFFFFF' : '#94A3B8'} />
              <Text style={[styles.submitTicketBtnText, !isFormComplete && styles.submitTicketBtnTextDisabled]}>
                Submit Ticket
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Topic Picker Modal */}
        {showTopicPicker && (
          <Modal
            visible={showTopicPicker}
            transparent
            animationType="fade"
            statusBarTranslucent={true}
            onRequestClose={() => setShowTopicPicker(false)}
          >
            <TouchableOpacity
              style={styles.modalOverlay}
              activeOpacity={1}
              onPress={() => setShowTopicPicker(false)}
            >
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Select Issue Topic</Text>
                  <TouchableOpacity
                    onPress={() => setShowTopicPicker(false)}
                    style={styles.modalCloseBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <X size={18} color="#64748B" />
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 350 }} showsVerticalScrollIndicator={false}>
                  {ISSUE_TOPICS.map((topic, idx) => {
                    const isSelected = selectedTopic === topic;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.modalOptionItem, isSelected && styles.modalOptionSelected]}
                        onPress={() => {
                          setSelectedTopic(topic);
                          setShowTopicPicker(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            isSelected && styles.modalOptionTextSelected,
                          ]}
                        >
                          {topic}
                        </Text>
                        {isSelected && (
                          <Check size={18} color="#9333EA" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
        )}

        {/* ── FULL-SCREEN TICKET SUBMITTED CONFIRMATION ── */}
        <Modal
          visible={ticketSuccessModal}
          transparent={false}
          animationType="fade"
          statusBarTranslucent={true}
          onRequestClose={() => {
            setTicketSuccessModal(false);
            onBack?.();
          }}
        >
          <View
            style={[
              styles.thankYouScreen,
              {
                paddingTop: Math.max(insets.top + 16, Platform.OS === 'android' ? 40 : 28),
                paddingBottom: Math.max(insets.bottom + 16, 28),
              },
            ]}
          >
            {/* Soft radial-like lavender glow behind center */}
            <LinearGradient
              colors={['#FFFFFF', '#FAF5FF', '#F3E8FF', '#FFFFFF']}
              locations={[0, 0.35, 0.55, 0.85]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />

            {/* Top Ticket Reference Pill */}
            <View style={styles.thankYouRefPill}>
              <Text style={styles.thankYouRefText}>
                Ticket Ref: {successTicketData?.id || 'CIK-SUP-00000'}
              </Text>
            </View>

            {/* Center Content */}
            <View style={styles.thankYouCenter}>
              <View style={styles.thankYouLogoBox}>
                <Image
                  source={require('../../assets/images/icon.png')}
                  style={styles.thankYouLogoImg}
                  resizeMode="cover"
                />
              </View>

              <Text style={styles.thankYouTitle}>Thanks for contacting us.</Text>

              <Text style={styles.thankYouSub}>
                Someone from our support team will get back to you as soon as possible.
              </Text>

              <Text style={styles.thankYouRegardsLabel}>Regards,</Text>
              <Text style={styles.thankYouTeamText}>Your Cikka Club Support Team</Text>
            </View>

            {/* Bottom Action Buttons */}
            <View style={styles.thankYouActionsRow}>
              <TouchableOpacity
                style={styles.thankYouSecondaryBtn}
                activeOpacity={0.82}
                onPress={() => {
                  setTicketSuccessModal(false);
                  onBack?.();
                }}
              >
                <Text style={styles.thankYouSecondaryText}>Done</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.thankYouDoneBtn}
                activeOpacity={0.88}
                onPress={() => {
                  setTicketSuccessModal(false);
                  setCurrentView('ticket-detail');
                }}
              >
                <Text style={styles.thankYouDoneText}>View Ticket</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ── GENERAL CUSTOM ALERT MODAL (FOR CALLBACK & LIMIT WARNINGS) ── */}
        <Modal
          visible={customAlertModal.visible}
          transparent
          animationType="fade"
          statusBarTranslucent={true}
          onRequestClose={() => setCustomAlertModal((prev) => ({ ...prev, visible: false }))}
        >
          <View style={styles.customDialogOverlay}>
            <View style={styles.customDialogCard}>
              <View style={styles.dialogInfoBadge}>
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Circle cx="12" cy="12" r="10" />
                  <Line x1="12" y1="16" x2="12" y2="12" />
                  <Line x1="12" y1="8" x2="12.01" y2="8" />
                </Svg>
              </View>

              <Text style={styles.dialogTitle}>{customAlertModal.title}</Text>
              <Text style={styles.dialogMessageSecondary}>{customAlertModal.message}</Text>

              <TouchableOpacity
                style={styles.dialogOkBtn}
                activeOpacity={0.85}
                onPress={() => setCustomAlertModal((prev) => ({ ...prev, visible: false }))}
              >
                <Text style={styles.dialogOkBtnText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // =========================================================================
  // VIEW 2: TICKET DETAIL VIEW
  // =========================================================================
  if (currentView === 'ticket-detail' && selectedTicket) {
    return (
      <View style={styles.ticketDetailContainer}>
        {/* Header */}
        <View style={[styles.deskHeader, { backgroundColor: '#FFFFFF', paddingTop: headerTopPad }]}>
          <TouchableOpacity
            style={styles.deskCircleBtn}
            onPress={() => setCurrentView('contact-desk')}
            activeOpacity={0.8}
          >
            <ChevronLeft color="#0F172A" size={20} />
          </TouchableOpacity>

          <Text style={styles.deskHeaderTitle} numberOfLines={1}>
            {selectedTicket.title}
          </Text>

          <TouchableOpacity
            style={styles.deskCircleBtn}
            onPress={handleGlobalClose}
            activeOpacity={0.8}
          >
            <X color="#0F172A" size={18} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.ticketDetailScroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Single User Avatar */}
          <View style={styles.avatarRow}>
            <Image
              source={{ uri: user?.profilePic || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&q=85' }}
              style={styles.avatarImage}
            />
          </View>

          <Text style={styles.submittedTitle}>Submitted · {selectedTicket.date}</Text>
          <Text style={styles.submittedSubtitle}>We'll pick this up soon</Text>

          {/* 3-Step Progress Bar matching Screenshot 5 */}
          <View style={styles.progressBarRow}>
            <View style={[styles.progressStepBar, styles.progressStepActive]} />
            <View style={styles.progressStepBar} />
            <View style={styles.progressStepBar} />
          </View>

          {/* Notification Alert Box */}
          <View style={styles.notifyBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.notifyTitle}>You will be notified here and by email</Text>
              <Text style={styles.notifyEmail}>{selectedTicket.email}</Text>
            </View>
            <Bell size={24} color="#0F172A" />
          </View>

          {/* Ticket Format Card (Dark Purplish Gradient + 2-Column Stacked Fields) */}
          <LinearGradient
            colors={['#4C1D95', '#2E1065', '#130724']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ticketDetailCard}
          >
            {/* Ticket Top Stub */}
            <View style={styles.ticketStubHeader}>
              <View>
                <Text style={styles.ticketStubCaption}>SUPPORT TICKET</Text>
                <Text style={styles.ticketStubId}>{selectedTicket.ticketId}</Text>
              </View>
            </View>

            {/* Perforated Ticket Divider with Side Notches */}
            <View style={styles.ticketPerforationRow}>
              <View style={styles.ticketNotchLeft} />
              <View style={styles.ticketDashedLine} />
              <View style={styles.ticketNotchRight} />
            </View>

            {/* Ticket Details Body (Equally Distributed Left & Right Columns) */}
            <View style={styles.ticketCardBody}>
              <View style={styles.ticketGridRow}>
                <View style={styles.ticketGridCol}>
                  <Text style={styles.ticketFieldLabel}>Ticket Type</Text>
                  <Text style={styles.ticketFieldValue}>{selectedTicket.ticketType}</Text>
                </View>
                <View style={styles.ticketGridCol}>
                  <Text style={styles.ticketFieldLabel}>Category</Text>
                  <Text style={styles.ticketFieldValue}>{selectedTicket.category}</Text>
                </View>
              </View>

              <View style={styles.ticketGridRow}>
                <View style={styles.ticketGridCol}>
                  <Text style={styles.ticketFieldLabel}>Title</Text>
                  <Text style={styles.ticketFieldValue}>{selectedTicket.title}</Text>
                </View>
                <View style={styles.ticketGridCol}>
                  <Text style={styles.ticketFieldLabel}>Description</Text>
                  <Text style={styles.ticketFieldValue}>{selectedTicket.description}</Text>
                </View>
              </View>

              {(selectedTicket.transactionId || selectedTicket.orderId) && (
                <View style={[styles.ticketGridRow, styles.ticketFooterMeta]}>
                  {selectedTicket.transactionId && (
                    <View style={styles.ticketGridCol}>
                      <Text style={styles.ticketFieldLabel}>Transaction ID</Text>
                      <Text style={styles.ticketMonoValue}>{selectedTicket.transactionId}</Text>
                    </View>
                  )}
                  <View style={styles.ticketGridCol}>
                    {selectedTicket.orderId ? (
                      <>
                        <Text style={styles.ticketFieldLabel}>Order ID</Text>
                        <Text style={styles.ticketMonoValue}>{selectedTicket.orderId}</Text>
                      </>
                    ) : (
                      <>
                        <Text style={styles.ticketFieldLabel}>Submitted</Text>
                        <Text style={styles.ticketFieldValue}>{selectedTicket.date}</Text>
                      </>
                    )}
                  </View>
                </View>
              )}
            </View>
          </LinearGradient>
        </ScrollView>
      </View>
    );
  }

  // =========================================================================
  // VIEW 4: MAIN HELP & SUPPORT FAQS (Screenshot 3)
  // =========================================================================
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0F0D1C', '#07060D', '#050507']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={onBack || handleGlobalClose} activeOpacity={0.8}>
          <ChevronLeft color="#FFFFFF" size={20} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Help & support</Text>

        <TouchableOpacity style={styles.circleBtn} onPress={handleGlobalClose} activeOpacity={0.8}>
          <X color="#FFFFFF" size={18} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Section Label */}
        <Text style={styles.sectionLabel}>POPULAR QUESTIONS</Text>

        {/* 12 Numbered Accordion FAQ Cards */}
        <View style={styles.faqList}>
          {GIFT_CARD_FAQS.map((faq) => {
            const isOpen = expandedFaqId === faq.id;

            return (
              <TouchableOpacity
                key={faq.id}
                style={[styles.faqCard, isOpen && styles.faqCardOpen]}
                onPress={() => handleFaqToggle(faq.id)}
                activeOpacity={0.85}
              >
                <View style={styles.faqHeader}>
                  {/* Number Badge (1, 2, 3... 12) */}
                  <View style={styles.numberBadge}>
                    <Text style={styles.numberBadgeText}>{faq.id}</Text>
                  </View>

                  {/* Question Title */}
                  <Text style={styles.faqQuestion}>{faq.question}</Text>

                  {/* Plus / Minus Icon */}
                  <View style={styles.actionIconWrap}>
                    {isOpen ? (
                      <Minus color="#8E8A9F" size={18} />
                    ) : (
                      <Plus color="#8E8A9F" size={18} />
                    )}
                  </View>
                </View>

                {/* Expanded Answer */}
                {isOpen && (
                  <View style={styles.answerWrap}>
                    <Text style={styles.faqAnswer}>{faq.answer}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Bottom "STILL HAVE QUESTIONS?" Card matching Screenshot 3 */}
        <View style={styles.stillHaveCard}>
          <Text style={styles.stillQuestionsText}>STILL HAVE QUESTIONS?</Text>
          <Text style={styles.hereToHelpText}>We are here to help</Text>

          {/* Contact Support Button -> Opens Support & Assistance Desk (Screenshots 1 & 2) */}
          <TouchableOpacity
            style={styles.contactSupportBtn}
            activeOpacity={0.85}
            onPress={() => setCurrentView('contact-desk')}
          >
            <ModernHeadphonesIcon color="#FFFFFF" size={20} />
            <Text style={styles.contactSupportBtnText}>Contact support</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Main FAQ Screen Styles
  container: {
    flex: 1,
    backgroundColor: '#07060D',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 54 : 48,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#161424',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#8E8A9F',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  faqList: {
    gap: 10,
    marginBottom: 20,
  },
  faqCard: {
    backgroundColor: '#12101F',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  faqCardOpen: {
    borderColor: 'rgba(139, 92, 246, 0.3)',
    backgroundColor: '#151326',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#201D30',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  numberBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  faqQuestion: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 21,
    paddingRight: 8,
  },
  actionIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  faqAnswer: {
    color: '#D1D5DB',
    fontSize: 13.5,
    fontWeight: '500',
    lineHeight: 20,
  },

  // "STILL HAVE QUESTIONS?" Card matching Screenshot 3
  stillHaveCard: {
    backgroundColor: '#100E1C',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 28,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  stillQuestionsText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8E8A9F',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  hereToHelpText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 22,
    letterSpacing: -0.3,
  },
  contactSupportBtn: {
    backgroundColor: '#6366F1',
    height: 52,
    borderRadius: 26,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  contactSupportBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  // Closed Conversations Row matching Screenshot 3
  closedConvoRow: {
    backgroundColor: '#100E1C',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closedConvoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  closedConvoIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closedConvoText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // =========================================================================
  // SUPPORT & ASSISTANCE DESK STYLES (Image 2 Redesign)
  // =========================================================================
  deskContainer: {
    flex: 1,
    backgroundColor: '#F8F9FC',
  },
  deskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: '#F8F9FC',
  },
  deskCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deskHeaderTitle: {
    flex: 1,
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
    marginHorizontal: 10,
    textAlign: 'center',
  },
  deskScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  priorityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  priorityTextWrap: {
    flex: 1,
  },
  priorityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  prioritySubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    lineHeight: 18,
    fontWeight: '400',
  },
  deskFieldLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
    letterSpacing: -0.1,
    marginBottom: 8,
  },
  dropdownBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  dropdownBtnText: {
    fontSize: 14.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  dropdownPlaceholderText: {
    fontSize: 14.5,
    color: '#475569',
    fontWeight: '500',
  },
  inputBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 52,
    paddingHorizontal: 16,
    justifyContent: 'center',
    marginBottom: 20,
  },
  inputBoxFocused: {
    borderColor: '#0F172A',
  },
  textInput: {
    fontSize: 14.5,
    color: '#0F172A',
    fontWeight: '500',
    padding: 0,
    outlineStyle: 'none' as any,
    outline: 'none' as any,
  },
  fieldHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  characterCountText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.3,
  },
  multilineInputBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 125,
    padding: 16,
    marginBottom: 20,
  },
  multilineInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '400',
    lineHeight: 20,
    padding: 0,
    outlineStyle: 'none' as any,
    outline: 'none' as any,
  },
  attachmentDashedBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  attachBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  attachBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  attachmentFormatText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 8,
  },
  previewContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  previewThumbWrapper: {
    position: 'relative',
  },
  previewThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  removeThumbBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EF4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deskActionBar: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
    marginBottom: 28,
  },
  submitTicketBtn: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 14,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitTicketBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  submitTicketBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  submitTicketBtnTextDisabled: {
    color: '#94A3B8',
  },
  callbackBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callbackBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalCloseBtn: {
    padding: 6,
  },
  modalOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  modalOptionSelected: {
    backgroundColor: '#F5F3FF',
  },
  modalOptionText: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#334155',
  },
  modalOptionTextSelected: {
    color: '#9333EA',
    fontWeight: '700',
  },

  // =========================================================================
  // CLOSED CONVERSATIONS STYLES (Screenshot 4)
  // =========================================================================
  closedContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  closedScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  ticketInfoWrap: {
    flex: 1,
    marginRight: 10,
  },
  ticketCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 3,
  },
  ticketCardSubtitle: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  ticketRightWrap: {
    alignItems: 'flex-end',
    gap: 6,
  },
  ticketDateText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  ticketCheckCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // =========================================================================
  // TICKET DETAIL VIEW STYLES (Screenshot 5)
  // =========================================================================
  ticketDetailContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  ticketDetailScroll: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    backgroundColor: '#EEF2F6',
  },
  avatarBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  submittedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  submittedSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 18,
  },
  progressBarRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  progressStepBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
  },
  progressStepActive: {
    backgroundColor: '#0F172A',
  },
  notifyBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 18,
    padding: 18,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  notifyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  notifyEmail: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  detailSection: {
    width: '100%',
    alignItems: 'flex-start',
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 18,
  },
  transactionWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 6,
    marginBottom: 10,
    width: '100%',
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#64748B',
    marginTop: 6,
  },
  metaLabelBold: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  txIdText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.5,
  },

  /* ── Custom Dialog Modal Styles (White Minimal Luxury) ── */
  customDialogOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  customDialogCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#ffffff',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    padding: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.12,
    shadowRadius: 32,
    elevation: 12,
  },
  dialogSuccessBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#f0fdf4',
    borderWidth: 1.5,
    borderColor: '#bbf7d0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  dialogInfoBadge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f5f3ff',
    borderWidth: 1.5,
    borderColor: '#ddd6fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  dialogTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
    marginBottom: 8,
    textAlign: 'center',
  },
  dialogSubtitleMinimal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 6,
  },
  dialogHighlightId: {
    fontWeight: '800',
    color: '#7c3aed',
  },
  dialogNotifyLine: {
    fontSize: 13,
    lineHeight: 18,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 24,
  },
  dialogHighlightEmail: {
    fontWeight: '700',
    color: '#0f172a',
  },
  dialogActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  dialogSecondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogSecondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  dialogPrimaryBtn: {
    flex: 1.4,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  dialogPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  dialogMessageSecondary: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 20,
  },
  dialogOkBtn: {
    width: '100%',
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogOkBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  emailErrorText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#DC2626',
    marginTop: -8,
    marginBottom: 12,
    marginLeft: 4,
  },
  ticketDetailCard: {
    width: '100%',
    borderRadius: 18,
    marginTop: 4,
    overflow: 'hidden',
    shadowColor: '#09090B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  ticketStubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  ticketStubCaption: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(233, 213, 255, 0.72)',
    letterSpacing: 0.8,
  },
  ticketStubId: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  ticketStatusBadge: {
    backgroundColor: 'rgba(168, 85, 247, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.32)',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ticketStatusText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#E9D5FF',
  },
  ticketPerforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 14,
  },
  ticketNotchLeft: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    marginLeft: -7,
  },
  ticketDashedLine: {
    flex: 1,
    height: 1,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    marginHorizontal: 6,
  },
  ticketNotchRight: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    marginRight: -7,
  },
  ticketCardBody: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 12,
  },
  ticketGridRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  ticketGridCol: {
    flex: 1,
    gap: 2,
  },
  ticketFieldLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: 'rgba(233, 213, 255, 0.72)',
  },
  ticketFieldValue: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  ticketFooterMeta: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  ticketMonoValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#E2E8F0',
    letterSpacing: 0.3,
  },
  thankYouScreen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thankYouRefPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  thankYouRefText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.2,
  },
  thankYouCenter: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  thankYouLogoBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    marginBottom: 24,
  },
  thankYouLogoImg: {
    width: '100%',
    height: '100%',
  },
  thankYouTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#09090B',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 10,
  },
  thankYouSub: {
    fontSize: 14.5,
    lineHeight: 21,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 26,
  },
  thankYouRegardsLabel: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
    marginBottom: 4,
  },
  thankYouTeamText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  thankYouActionsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 12,
  },
  thankYouSecondaryBtn: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thankYouSecondaryText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#09090B',
  },
  thankYouDoneBtn: {
    flex: 1.4,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thankYouDoneText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default React.memo(HelpSupportScreen);
