import React, { useMemo, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface HelpCenterScreenProps {
  onBack?: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

interface FaqItem {
  id: string;
  category: 'payments' | 'rewards' | 'orders' | 'security';
  question: string;
  answer: string;
}

const FAQ_DATA: FaqItem[] = [
  {
    id: '1',
    category: 'payments',
    question: 'How long does a credit card bill payment take to settle?',
    answer:
      'Payments routed via the official Bharat BillPay (BBPS) network typically settle within 15 to 30 minutes with your issuing bank. An official NPCI / BBPS reference number (UTR) is instantly generated in your Payment History.',
  },
  {
    id: '2',
    category: 'payments',
    question: 'What payment methods can I use to pay card dues?',
    answer:
      'You can settle your bills seamlessly via any installed UPI app, including Google Pay, PhonePe, Paytm UPI, and BHIM UPI with zero gateway convenience charges.',
  },
  {
    id: '3',
    category: 'rewards',
    question: 'What is the conversion rate of CI Points?',
    answer:
      'CI Points strictly follow our standard invariant ratio: 6 CI Points = ₹1. For instance, 600 CI Points equal ₹100, and 3,000 CI Points equal ₹500 in purchasing value across Cikka Mall and Reward Store vouchers.',
  },
  {
    id: '4',
    category: 'rewards',
    question: 'When are cashback and CI Points credited?',
    answer:
      'Cashback and CI Points earned on bill payments are credited instantly to your Rewards Wallet immediately upon bank authorization. For Cikka Mall purchases, points credit upon order dispatch.',
  },
  {
    id: '5',
    category: 'orders',
    question: 'How do I track my order or gift card redemption?',
    answer:
      'You can monitor the live transit timeline by opening Profile > My Orders & Redemptions. For brand gift cards and digital vouchers, codes are revealed instantly inside My Coupons with lifetime validity.',
  },
  {
    id: '6',
    category: 'orders',
    question: 'What is the return and verification policy?',
    answer:
      'If you need to return an eligible Cikka Mall item, initiate a request via My Orders. Keep original packaging, warranty documentation, and tags intact. Once the pickup executive verifies the product, 100% of your CI Points are restored instantly.',
  },
  {
    id: '7',
    category: 'security',
    question: 'How is my financial and card information protected?',
    answer:
      'Cikka uses 256-bit bank-grade TLS encryption and complies strictly with RBI card-on-file tokenization mandates. Your sensitive card details and CVV are never stored in plain text on our servers.',
  },
  {
    id: '8',
    category: 'security',
    question: 'How does Biometric and Device App Lock work?',
    answer:
      'When enabled during onboarding, Cikka prompts your device biometric (Fingerprint or Face Unlock) or your system passcode every time the app opens from the background, preventing unauthorized access.',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'All Topics' },
  { id: 'payments', label: 'Bill Pay' },
  { id: 'rewards', label: 'CI Points' },
  { id: 'orders', label: 'Orders' },
  { id: 'security', label: 'Account' },
] as const;

export default function HelpCenterScreen({ onBack, onNavigate }: HelpCenterScreenProps) {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>('1');

  const filteredFaqs = useMemo(() => {
    return FAQ_DATA.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const toggleFaq = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleContactSupport = () => {
    if (onNavigate) {
      onNavigate('help-support', { from: 'help-center' });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Center</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 40) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.heroWrap}>
          <Text style={styles.heroTitle}>How can we assist you?</Text>
          <Text style={styles.heroSub}>Find clear answers, guides, and dedicated solutions</Text>

          {/* Search Box */}
          <View style={styles.searchBar}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="11" cy="11" r="8" />
              <Polyline points="21 21 16.65 16.65" />
            </Svg>
            <TextInput
              style={styles.searchInput}
              placeholder="Search payments, CI points, orders..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="18 6 6 18" />
                  <Polyline points="6 6 18 18" />
                </Svg>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* 4 Feature Quick Cards */}
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={[styles.quickCard, selectedCategory === 'payments' && styles.quickCardActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedCategory(selectedCategory === 'payments' ? 'all' : 'payments')}
          >
            <View style={styles.quickIconWrap}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                <Polyline points="1 10 23 10" />
              </Svg>
            </View>
            <Text style={styles.quickCardTitle}>Bill Pay</Text>
            <Text style={styles.quickCardSub}>Settlement & BBPS</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickCard, selectedCategory === 'rewards' && styles.quickCardActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedCategory(selectedCategory === 'rewards' ? 'all' : 'rewards')}
          >
            <View style={styles.quickIconWrap}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Circle cx="12" cy="12" r="10" />
                <Path d="M12 6v12M15 9.5a3 3 0 0 0-6 0c0 3 6 2 6 5a3 3 0 0 1-6 0" />
              </Svg>
            </View>
            <Text style={styles.quickCardTitle}>CI Points</Text>
            <Text style={styles.quickCardSub}>6 Points = ₹1</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickCard, selectedCategory === 'orders' && styles.quickCardActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedCategory(selectedCategory === 'orders' ? 'all' : 'orders')}
          >
            <View style={styles.quickIconWrap}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <Polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <Polyline points="12 22.08 12 12" />
              </Svg>
            </View>
            <Text style={styles.quickCardTitle}>Orders</Text>
            <Text style={styles.quickCardSub}>Delivery & Return</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickCard, selectedCategory === 'security' && styles.quickCardActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedCategory(selectedCategory === 'security' ? 'all' : 'security')}
          >
            <View style={styles.quickIconWrap}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </Svg>
            </View>
            <Text style={styles.quickCardTitle}>Account</Text>
            <Text style={styles.quickCardSub}>App Lock & Safety</Text>
          </TouchableOpacity>
        </View>

        {/* Category Pills Bar */}
        <View style={styles.pillBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.filterPill, isActive && styles.filterPillActive]}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* FAQs Section */}
        <View style={styles.faqSection}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>

          {filteredFaqs.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No matching topics found</Text>
              <Text style={styles.emptySub}>Try searching with different terms or tap Chat Support below</Text>
            </View>
          ) : (
            filteredFaqs.map((item) => {
              const isExpanded = expandedId === item.id;
              return (
                <View key={item.id} style={styles.faqCard}>
                  <TouchableOpacity
                    style={styles.faqHeader}
                    onPress={() => toggleFaq(item.id)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.faqQuestion, isExpanded && styles.faqQuestionActive]}>
                      {item.question}
                    </Text>
                    <View style={[styles.chevronWrap, isExpanded && styles.chevronWrapActive]}>
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={isExpanded ? '#7c3aed' : '#64748b'} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points={isExpanded ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
                      </Svg>
                    </View>
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.faqBody}>
                      <Text style={styles.faqAnswer}>{item.answer}</Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        {/* Support Concierge Bottom Card */}
        <View style={styles.supportCard}>
          <View style={styles.supportHeadRow}>
            <View style={styles.supportIconWrap}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.supportCardTitle}>Need dedicated assistance?</Text>
              <Text style={styles.supportCardDesc}>
                Connect with our concierge team for transaction checks or custom inquiries.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.chatSupportBtn}
            onPress={handleContactSupport}
            activeOpacity={0.88}
          >
            <Text style={styles.chatSupportBtnText}>Chat with Cikka Support</Text>
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="9 18 15 12 9 6" />
            </Svg>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f5f3ff',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  heroWrap: {
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  heroSub: {
    fontSize: 13.5,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#faf8ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
    fontWeight: '500',
    height: '100%',
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  quickCard: {
    flex: 1,
    backgroundColor: '#faf8ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  quickCardActive: {
    backgroundColor: '#f5f3ff',
    borderColor: '#7c3aed',
  },
  quickIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  quickCardTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  quickCardSub: {
    fontSize: 10,
    color: '#7c3aed',
    fontWeight: '600',
    textAlign: 'center',
  },
  pillBar: {
    marginBottom: 20,
    marginHorizontal: -20,
  },
  pillRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
  },
  filterPillActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6d28d9',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  faqSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  faqCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 16,
    marginBottom: 10,
    overflow: 'hidden',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 20,
  },
  faqQuestionActive: {
    color: '#7c3aed',
  },
  chevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronWrapActive: {
    backgroundColor: '#ede9fe',
  },
  faqBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 2,
  },
  faqAnswer: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19.5,
    fontWeight: '400',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12.5,
    color: '#64748b',
    textAlign: 'center',
  },
  supportCard: {
    backgroundColor: '#faf8ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 20,
    padding: 18,
    marginTop: 8,
  },
  supportHeadRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  supportIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  supportCardDesc: {
    fontSize: 12.5,
    color: '#64748b',
    lineHeight: 17.5,
    fontWeight: '400',
  },
  chatSupportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7c3aed',
    height: 46,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  chatSupportBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
