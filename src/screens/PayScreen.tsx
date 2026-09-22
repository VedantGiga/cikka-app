import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Modal,
  Animated,
  TextInput,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_W = SCREEN_WIDTH * 0.72;
const CARD_H = 154;

/* ── Mock Data ── */
const CARDS = [
  {
    id: 'hdfc',
    name: 'HDFC Regalia Gold',
    bankLabel: 'HDFC BANK',
    bankColor: '#F59E0B',
    last4: '4821',
    due: 48250,
    dueFormatted: '₹48,250',
    minDue: 2450,
    minDueFormatted: '₹2,450',
    daysLabel: 'Due in 4 days',
    daysUrgent: true,
    networkName: 'MC',
    networkLabel: 'REGALIA',
    networkColor: '#F59E0B',
    bgColors: ['#1e1b4b', '#0f172a'] as const,
    hasArcs: true,
  },
  {
    id: 'icici',
    name: 'ICICI Sapphiro Visa',
    bankLabel: 'ICICI BANK',
    bankColor: '#FFFFFF',
    last4: '9104',
    due: 3019.5,
    dueFormatted: '₹3,020',
    minDue: 500,
    minDueFormatted: '₹500',
    daysLabel: 'Due in 9 days',
    daysUrgent: false,
    networkName: 'VISA',
    networkLabel: 'SAPPHIRO',
    networkColor: '#FFFFFF',
    bgColors: ['#0284c7', '#0369a1'] as const,
    hasArcs: false,
  },
];

const RECHARGE_BILLS = [
  { id: 'mobile', title: 'Mobile\nRecharge', icon: 'PhoneCall' },
  { id: 'electricity', title: 'Electricity', icon: 'Zap' },
  { id: 'dth', title: 'DTH', icon: 'Tv' },
  { id: 'cable', title: 'Cable TV', icon: 'Monitor' },
  { id: 'fastag', title: 'FASTag', icon: 'Tag' },
  { id: 'gas', title: 'Piped Gas', icon: 'Flame' },
  { id: 'water', title: 'Water', icon: 'Droplets' },
  { id: 'cylinder', title: 'Book\nCylinder', icon: 'ShoppingBag' },
];

const INSURANCE_ITEMS = [
  { id: 'insurance', title: 'Insurance', icon: 'ShieldCheck' },
];

const EMI_ITEMS = [
  { id: 'loan', title: 'Loan\nRepayment', icon: 'FileText' },
  { id: 'taxes', title: 'Taxes &\nServices', icon: 'BookOpen' },
  { id: 'gst', title: 'GST\nPayment', icon: 'FileCheck' },
];

const HISTORY_DATA = [
  {
    id: 1,
    icon: 'CreditCard',
    title: 'HDFC Regalia Bill',
    sub: '14 Sep · Credit Card',
    amount: '₹45,230.00',
  },
  {
    id: 2,
    icon: 'Zap',
    title: 'Tata Power Electricity',
    sub: '10 Sep · Electricity',
    amount: '₹3,420.00',
  },
  {
    id: 3,
    icon: 'Smartphone',
    title: 'Airtel Mobile Recharge',
    sub: '02 Sep · Mobile',
    amount: '₹999.00',
  },
];

const SUPPORT_ITEMS = [
  { id: 'raise-ticket', title: 'Raise a Ticket', sub: 'Report a payment issue', icon: 'MessageSquare' },
  { id: 'track-ticket', title: 'Track your Ticket', sub: 'View status of your complaints', icon: 'ClipboardList' },
];

export interface PayScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function PayScreen({ onNavigate, onBack }: PayScreenProps) {
  const [selectedCard, setSelectedCard] = useState<typeof CARDS[0] | null>(null);
  const [paySheet, setPaySheet] = useState(false);
  const [amountMode, setAmountMode] = useState<'total' | 'min' | 'custom'>('total');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedUpi, setSelectedUpi] = useState('gpay');
  const sheetAnim = useRef(new Animated.Value(600)).current;

  const openPaySheet = (card: typeof CARDS[0]) => {
    setSelectedCard(card);
    setAmountMode('total');
    setSelectedUpi('gpay');
    setPaySheet(true);
    Animated.spring(sheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closePaySheet = () => {
    Animated.timing(sheetAnim, {
      toValue: 600,
      duration: 260,
      useNativeDriver: true,
    }).start(() => setPaySheet(false));
  };

  const handleTapToSecurePay = () => {
    closePaySheet();
    setTimeout(() => {
      onNavigate?.('payment-processing', {
        amount:
          amountMode === 'total'
            ? selectedCard?.dueFormatted
            : amountMode === 'min'
            ? selectedCard?.minDueFormatted
            : `₹${customAmount}`,
        bank: selectedCard ? selectedCard.bankLabel : '',
      });
    }, 320);
  };

  const renderCategoryGrid = (items: Array<{ id: string; title: string; icon: string }>) => (
    <View style={styles.categoryGrid}>
      {items.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={styles.categoryItem}
          activeOpacity={0.75}
          onPress={() => onNavigate?.('biller-select', { category: item.id, title: item.title })}
        >
          <View style={styles.categoryTile}>
            <CikkaIcon name={item.icon} color="#09090b" size={20} />
          </View>
          <Text style={styles.categoryLabel}>{item.title}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── TOP BLACK STAGE ── */}
      <View style={styles.blackStage}>
        {/* Subtle Ambient Violet Glow */}
        <View style={styles.ambientGlow} pointerEvents="none">
          <LinearGradient
            colors={['rgba(139, 92, 246, 0.2)', 'rgba(9, 9, 11, 0.98)']}
            style={styles.glowBlob}
            start={{ x: 0.5, y: 0.1 }}
            end={{ x: 0.5, y: 0.8 }}
          />
        </View>

        {/* Header Row */}
        <View style={styles.stageHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {onBack && (
              <TouchableOpacity onPress={onBack} style={styles.backCircleBtn} activeOpacity={0.7}>
                <CikkaIcon name="ChevronLeft" size={18} color="#fff" />
              </TouchableOpacity>
            )}
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.headerTitle}>Cikka Pay</Text>
                <View style={styles.purpleGlowDot} />
              </View>
              <Text style={styles.headerSub}>Your Cards ({CARDS.length})</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => onNavigate?.('add-card')}
            activeOpacity={0.85}
          >
            <CikkaIcon name="Plus" color="#fff" size={14} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* 3D Card Carousel */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
          decelerationRate="fast"
          snapToInterval={CARD_W + 14}
        >
          {CARDS.map((card) => (
            <TouchableOpacity
              key={card.id}
              activeOpacity={0.9}
              onPress={() => openPaySheet(card)}
              style={styles.cardTouch}
            >
              <LinearGradient
                colors={card.bgColors}
                style={styles.creditCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                {card.hasArcs && (
                  <>
                    <View style={styles.cardArc1} />
                    <View style={styles.cardArc2} />
                  </>
                )}

                {/* Top Row: Bank Label + Due Tag Pill */}
                <View style={styles.cardTop}>
                  <Text style={[styles.cardBankLabel, { color: card.bankColor }]}>
                    {card.bankLabel}
                  </Text>
                  <View
                    style={[
                      styles.duePill,
                      card.daysUrgent ? styles.duePillRed : styles.duePillAmber,
                    ]}
                  >
                    <View
                      style={[
                        styles.dueDot,
                        { backgroundColor: card.daysUrgent ? '#f43f5e' : '#fbbf24' },
                      ]}
                    />
                    <Text
                      style={[
                        styles.duePillText,
                        { color: card.daysUrgent ? '#fda4af' : '#fcd34d' },
                      ]}
                    >
                      {card.daysLabel}
                    </Text>
                  </View>
                </View>

                {/* Chip & Contactless */}
                <View style={styles.cardMidRow}>
                  <View style={styles.chip}>
                    <View style={styles.chipH} />
                    <View style={styles.chipV} />
                  </View>
                  <Text style={styles.cardNumber}>•••• {card.last4}</Text>
                </View>

                {/* Bottom: Total Due + Network */}
                <View style={styles.cardBottom}>
                  <View>
                    <Text style={styles.cardDueLabel}>TOTAL DUE</Text>
                    <Text style={styles.cardDueAmount}>{card.dueFormatted}</Text>
                  </View>
                  <View style={styles.cardNetworkBlock}>
                    {card.networkName === 'MC' ? (
                      <View style={styles.mcWrap}>
                        <View style={[styles.mcCircle, { backgroundColor: '#eb001b' }]} />
                        <View
                          style={[
                            styles.mcCircle,
                            styles.mcCircleRight,
                            { backgroundColor: '#f79e1b' },
                          ]}
                        />
                      </View>
                    ) : (
                      <Text style={styles.visaText}>VISA</Text>
                    )}
                    <Text style={[styles.cardNetworkLabel, { color: card.networkColor }]}>
                      {card.networkLabel}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── LOWER WHITE SHEET ── */}
      <View style={styles.whiteSheet}>
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Helper Italic line */}
          <Text style={styles.tapHint}>Tap on a card for detail &amp; action</Text>

          {/* Upcoming Payment Premium Card Widget */}
          <TouchableOpacity
            style={styles.upcomingCard}
            activeOpacity={0.85}
            onPress={() => openPaySheet(CARDS[0])}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.upcomingTag}>UPCOMING · DUE SOON</Text>
              <View style={styles.upcomingRow}>
                <Text style={styles.upcomingAmount}>₹24,890</Text>
                <Text style={styles.upcomingBank}>HDFC Bank</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.upcomingPayBtn}
              onPress={() => openPaySheet(CARDS[0])}
              activeOpacity={0.85}
            >
              <Text style={styles.upcomingPayBtnText}>Pay Now</Text>
              <CikkaIcon name="ChevronRight" color="#fff" size={14} />
            </TouchableOpacity>
          </TouchableOpacity>

          {/* ── SEGMENT 1: RECHARGE & BILLS ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>RECHARGE &amp; BILLS</Text>
          </View>
          {renderCategoryGrid(RECHARGE_BILLS)}

          {/* ── SEGMENT 2: INSURANCE ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>INSURANCE</Text>
          </View>
          {renderCategoryGrid(INSURANCE_ITEMS)}

          {/* ── SEGMENT 3: EMI & TAXES ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>EMI &amp; TAXES</Text>
          </View>
          {renderCategoryGrid(EMI_ITEMS)}

          {/* ── SEGMENT 4: RECENT HISTORY ── */}
          <View style={styles.sectionHeaderRowWithAction}>
            <Text style={styles.sectionHeaderTitle}>RECENT HISTORY</Text>
            <TouchableOpacity onPress={() => onNavigate?.('transactions')} style={styles.seeMoreBtn}>
              <Text style={styles.txSeeMore}>See More</Text>
              <CikkaIcon name="ChevronRight" color="#7c3aed" size={14} />
            </TouchableOpacity>
          </View>
          <View style={styles.historyList}>
            {HISTORY_DATA.map((tx) => (
              <TouchableOpacity
                key={tx.id}
                style={styles.historyCard}
                activeOpacity={0.88}
                onPress={() => onNavigate?.('transactions')}
              >
                <View style={styles.historyLeft}>
                  <View style={styles.historyIconBox}>
                    <CikkaIcon name={tx.icon} color="#09090b" size={16} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.historyTitle} numberOfLines={1}>{tx.title}</Text>
                    <Text style={styles.historySub}>{tx.sub}</Text>
                  </View>
                </View>
                <Text style={styles.historyAmount}>{tx.amount}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── SEGMENT 5: SUPPORT ── */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderTitle}>SUPPORT &amp; CONCIERGE</Text>
          </View>
          <View style={styles.supportListContainer}>
            {SUPPORT_ITEMS.map((sup, idx) => (
              <React.Fragment key={sup.id}>
                {idx > 0 && <View style={styles.txDivider} />}
                <TouchableOpacity
                  style={styles.supportRow}
                  activeOpacity={0.7}
                  onPress={() => onNavigate?.('support')}
                >
                  <View style={styles.supportIconBox}>
                    <CikkaIcon name={sup.icon} color="#7c3aed" size={18} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.supportTitle}>{sup.title}</Text>
                    <Text style={styles.supportSub}>{sup.sub}</Text>
                  </View>
                  <CikkaIcon name="ChevronRight" color="#94a3b8" size={16} />
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* ── PAYMENT BOTTOM SHEET MODAL ── */}
      <Modal
        visible={paySheet}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closePaySheet}
      >
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closePaySheet} />

        <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
          <View style={styles.sheetHandle} />

          <View style={styles.sheetTopRow}>
            <View>
              <Text style={styles.sheetCardName}>{selectedCard?.name}</Text>
              <Text style={styles.sheetCardLast}>•••• {selectedCard?.last4}</Text>
            </View>
            <TouchableOpacity onPress={closePaySheet} style={styles.sheetCloseBtn}>
              <CikkaIcon name="X" size={16} color="#64748b" />
            </TouchableOpacity>
          </View>

          {/* Amount selector */}
          <Text style={styles.sheetSectionLabel}>SELECT AMOUNT</Text>
          <View style={styles.amountToggleRow}>
            <TouchableOpacity
              style={[styles.amountToggle, amountMode === 'total' && styles.amountToggleActive]}
              onPress={() => setAmountMode('total')}
            >
              <Text
                style={[
                  styles.amountToggleLabel,
                  amountMode === 'total' && styles.amountToggleLabelActive,
                ]}
              >
                Total Due
              </Text>
              <Text
                style={[
                  styles.amountToggleValue,
                  amountMode === 'total' && styles.amountToggleValueActive,
                ]}
              >
                {selectedCard?.dueFormatted}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.amountToggle, amountMode === 'min' && styles.amountToggleActive]}
              onPress={() => setAmountMode('min')}
            >
              <Text
                style={[
                  styles.amountToggleLabel,
                  amountMode === 'min' && styles.amountToggleLabelActive,
                ]}
              >
                Min Due
              </Text>
              <Text
                style={[
                  styles.amountToggleValue,
                  amountMode === 'min' && styles.amountToggleValueActive,
                ]}
              >
                {selectedCard?.minDueFormatted}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.amountToggle, amountMode === 'custom' && styles.amountToggleActive]}
              onPress={() => setAmountMode('custom')}
            >
              <Text
                style={[
                  styles.amountToggleLabel,
                  amountMode === 'custom' && styles.amountToggleLabelActive,
                ]}
              >
                Custom
              </Text>
              <Text
                style={[
                  styles.amountToggleValue,
                  amountMode === 'custom' && styles.amountToggleValueActive,
                ]}
              >
                Enter
              </Text>
            </TouchableOpacity>
          </View>

          {amountMode === 'custom' && (
            <View style={styles.customAmountBox}>
              <Text style={styles.customAmountPrefix}>₹</Text>
              <TextInput
                style={styles.customAmountInput}
                value={customAmount}
                onChangeText={setCustomAmount}
                placeholder="Enter amount"
                placeholderTextColor="#94a3b8"
                keyboardType="number-pad"
                autoFocus
              />
            </View>
          )}

          {/* UPI app selector */}
          <Text style={styles.sheetSectionLabel}>PAY VIA UPI</Text>
          <View style={styles.upiList}>
            {[
              { id: 'gpay', label: 'Google Pay', icon: 'gpay' },
              { id: 'phonepe', label: 'PhonePe', icon: 'phonepe' },
              { id: 'paytm', label: 'Paytm UPI', icon: 'paytm' },
            ].map((app) => (
              <TouchableOpacity
                key={app.id}
                style={[styles.upiRow, selectedUpi === app.id && styles.upiRowActive]}
                onPress={() => setSelectedUpi(app.id)}
                activeOpacity={0.8}
              >
                <View style={styles.upiIconPlaceholder}>
                  <CikkaIcon name="CreditCard" size={16} color="#7c3aed" />
                </View>
                <Text style={styles.upiLabel}>{app.label}</Text>
                <View style={[styles.radioOuter, selectedUpi === app.id && styles.radioOuterActive]}>
                  {selectedUpi === app.id && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tap to Pay CTA */}
          <TouchableOpacity
            style={styles.tapPayBtn}
            onPress={handleTapToSecurePay}
            activeOpacity={0.85}
          >
            <CikkaIcon name="Lock" color="#ffffff" size={16} />
            <Text style={styles.tapPayBtnText}>Tap to Secure Pay</Text>
          </TouchableOpacity>
          <Text style={styles.tapPayFooter}>🔒 256-Bit Encrypted Direct Bank Settlement</Text>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
  },
  /* Top Black Stage */
  blackStage: {
    height: Platform.OS === 'ios' ? 295 : 275,
    backgroundColor: '#09090b',
    paddingTop: Platform.OS === 'ios' ? 48 : 26,
    paddingHorizontal: 20,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
  },
  ambientGlow: {
    position: 'absolute',
    top: -50,
    left: '50%',
    marginLeft: -140,
    width: 280,
    height: 280,
  },
  glowBlob: {
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
    marginBottom: 8,
  },
  backCircleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  purpleGlowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#c084fc',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
  },
  headerSub: {
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 1,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  /* Carousel */
  carousel: {
    gap: 14,
    paddingBottom: 14,
  },
  cardTouch: {
    borderRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 8,
  },
  creditCard: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 22,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'space-between',
    position: 'relative',
  },
  cardArc1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.25)',
  },
  cardArc2: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.18)',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  cardBankLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  duePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  duePillRed: {
    backgroundColor: 'rgba(244,63,94,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.4)',
  },
  duePillAmber: {
    backgroundColor: 'rgba(251,191,36,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.4)',
  },
  dueDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  duePillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  cardMidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    zIndex: 2,
  },
  chip: {
    width: 32,
    height: 22,
    borderRadius: 5,
    backgroundColor: '#fbbf24',
    overflow: 'hidden',
    position: 'relative',
  },
  chipH: {
    position: 'absolute',
    top: '35%',
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  chipV: {
    position: 'absolute',
    left: '40%',
    height: '100%',
    width: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cardNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 2,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    zIndex: 2,
  },
  cardDueLabel: {
    fontSize: 9,
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  cardDueAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  cardNetworkBlock: {
    alignItems: 'flex-end',
    gap: 2,
  },
  mcWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mcCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  mcCircleRight: {
    marginLeft: -8,
    opacity: 0.85,
  },
  visaText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
  },
  cardNetworkLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  /* Lower White Sheet */
  whiteSheet: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 16,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 80,
  },
  tapHint: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    fontStyle: 'italic',
    marginBottom: 14,
  },
  /* Upcoming Payment Card */
  upcomingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#f0f4fa',
    borderWidth: 1,
    borderColor: '#dbe3f0',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  upcomingTag: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 3,
  },
  upcomingAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  upcomingBank: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748b',
  },
  upcomingPayBtn: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  upcomingPayBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  /* Grid */
  sectionHeaderRow: {
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeaderRowWithAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  txSeeMore: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7c3aed',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  categoryItem: {
    width: (SCREEN_WIDTH - 40 - 36) / 4,
    alignItems: 'center',
  },
  categoryTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(226,232,240,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(203,213,225,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#09090b',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 14,
  },
  /* History (Recent Payments) */
  historyList: {
    gap: 8,
    marginBottom: 16,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 8,
    minWidth: 0,
  },
  historyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(226,232,240,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(203,213,225,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  historySub: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  historyAmount: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.2,
    flexShrink: 0,
  },
  /* Support */
  supportListContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    marginBottom: 20,
  },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  supportIconBox: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#f3e8ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  supportSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  /* Payment Sheet Modal */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 16,
  },
  sheetCardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  sheetCardLast: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSectionLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1,
    marginBottom: 10,
  },
  amountToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  amountToggle: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  amountToggleActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  amountToggleLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  amountToggleLabelActive: {
    color: 'rgba(255,255,255,0.7)',
  },
  amountToggleValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  amountToggleValueActive: {
    color: '#ffffff',
  },
  customAmountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 16,
  },
  customAmountPrefix: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginRight: 6,
  },
  customAmountInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  upiList: {
    gap: 8,
    marginBottom: 20,
  },
  upiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  upiRowActive: {
    borderColor: '#7c3aed',
    backgroundColor: '#faf5ff',
  },
  upiIconPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#f3e8ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  upiLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: '#7c3aed',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#7c3aed',
  },
  tapPayBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  tapPayBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  tapPayFooter: {
    textAlign: 'center',
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 12,
    fontWeight: '500',
  },
  txDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginHorizontal: 16,
  },
});
