import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Dimensions, Modal, Animated,
  TouchableWithoutFeedback
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');
const CARD_W = 310;
const CARD_H = 190;

/* ── Mock Data ── */
const CARDS = [
  {
    id: 'hdfc',
    bankLabel: 'HDFC BANK',
    last4: '4291',
    due: 24890,
    dueFormatted: '₹24,890',
    minDue: 1245,
    minDueFormatted: '₹1,245',
    daysLabel: 'DUE IN 3 DAYS',
    daysUrgent: true,
    networkName: 'MC',
    networkLabel: 'REGALIA',
    bgColors: ['#1E1B4B', '#0F172A'] as const,
  },
  {
    id: 'sbi',
    bankLabel: 'SBI CARD',
    last4: '7823',
    due: 8200,
    dueFormatted: '₹8,200',
    minDue: 825,
    minDueFormatted: '₹825',
    daysLabel: 'DUE IN 12 DAYS',
    daysUrgent: false,
    networkName: 'VISA',
    networkLabel: 'SIMPLYCLICK',
    bgColors: ['#0C4A6E', '#0369A1'] as const,
  },
];

const TRANSACTIONS = [
  { id: 1, icon: 'TrendingUp', iconColor: '#22C55E', iconBg: 'rgba(34,197,94,0.12)', title: 'Cashback Received', sub: 'Today, 10:42 AM', amount: '+₹480', amountColor: '#22C55E' },
  { id: 2, icon: 'CreditCard', iconColor: '#EF4444', iconBg: 'rgba(239,68,68,0.12)', title: 'Bill Payment — HDFC', sub: 'Yesterday, 3:15 PM', amount: '-₹5,200', amountColor: '#EF4444' },
];

const UPI_APPS = [
  { id: 'gpay', label: 'Google Pay', icon: '💳', color: '#4285F4' },
  { id: 'phonepe', label: 'PhonePe', icon: '💜', color: '#5F259F' },
  { id: 'paytm', label: 'Paytm', icon: '🔵', color: '#00B9F1' },
];

export interface PayScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function PayScreen({ onNavigate }: PayScreenProps) {
  const totalDue = CARDS.reduce((s, c) => s + c.due, 0);

  // Payment bottom sheet state
  const [paySheet, setPaySheet] = useState(false);
  const [selectedCard, setSelectedCard] = useState<typeof CARDS[0] | null>(null);
  const [amountMode, setAmountMode] = useState<'total' | 'min' | 'custom'>('total');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedUpi, setSelectedUpi] = useState('gpay');
  const sheetAnim = useRef(new Animated.Value(600)).current;

  const openPaySheet = (card: typeof CARDS[0]) => {
    setSelectedCard(card);
    setAmountMode('total');
    setSelectedUpi('gpay');
    setPaySheet(true);
    Animated.spring(sheetAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
  };

  const closePaySheet = () => {
    Animated.timing(sheetAnim, { toValue: 600, duration: 280, useNativeDriver: true }).start(() => setPaySheet(false));
  };

  const handleTapToSecurePay = () => {
    closePaySheet();
    setTimeout(() => {
      onNavigate?.('payment-processing', {
        amount: amountMode === 'total' ? selectedCard?.dueFormatted : amountMode === 'min' ? selectedCard?.minDueFormatted : 'Custom',
        bank: selectedCard ? selectedCard.bankLabel : '',
      });
    }, 350);
  };

  const getPayAmount = () => {
    if (!selectedCard) return '';
    if (amountMode === 'total') return selectedCard.dueFormatted;
    if (amountMode === 'min') return selectedCard.minDueFormatted;
    return 'Custom';
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Cikka Pay</Text>
            <Text style={styles.headerSub}>Your Cards ({CARDS.length})</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => onNavigate?.('add-card')} activeOpacity={0.85}>
            <CikkaIcon name="PlusCircle" color="#fff" size={18} />
            <Text style={styles.addBtnText}>Add New Card</Text>
          </TouchableOpacity>
        </View>

        {/* ── Total Outstanding ── */}
        <View style={styles.outstandingCard}>
          <View>
            <Text style={styles.outstandingLabel}>TOTAL OUTSTANDING</Text>
            <Text style={styles.outstandingAmount}>₹{totalDue.toLocaleString('en-IN')}.00</Text>
          </View>
          <View style={styles.urgentBadge}>
            <Text style={styles.urgentBadgeText}>IN 3 DAYS</Text>
          </View>
        </View>

        {/* ── Card Carousel ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
          style={{ marginBottom: 6 }}
          decelerationRate="fast"
          snapToInterval={CARD_W + 14}
        >
          {CARDS.map((card) => (
            <LinearGradient key={card.id} colors={card.bgColors} style={styles.creditCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              {/* Top */}
              <View style={styles.cardTop}>
                <Text style={styles.cardBankLabel}>{card.bankLabel}</Text>
                <View style={[styles.duePill, card.daysUrgent ? styles.duePillRed : styles.duePillAmber]}>
                  <View style={[styles.dueDot, { backgroundColor: card.daysUrgent ? '#F43F5E' : '#FBBF24' }]} />
                  <Text style={[styles.duePillText, { color: card.daysUrgent ? '#FDA4AF' : '#FCD34D' }]}>
                    {card.daysLabel}
                  </Text>
                </View>
              </View>

              {/* Chip */}
              <View style={styles.chip}>
                <View style={styles.chipH} />
                <View style={[styles.chipH, { top: '65%' as any }]} />
                <View style={styles.chipV} />
              </View>

              {/* Number */}
              <Text style={styles.cardNumber}>**** {card.last4}</Text>

              {/* Bottom */}
              <View style={styles.cardBottom}>
                <View>
                  <Text style={styles.cardDueLabel}>TOTAL DUE</Text>
                  <Text style={styles.cardDueAmount}>{card.dueFormatted}</Text>
                </View>
                <View style={styles.cardNetworkBlock}>
                  {/* MC circles */}
                  {card.networkName === 'MC' ? (
                    <View style={styles.mcWrap}>
                      <View style={[styles.mcCircle, { backgroundColor: '#EB001B' }]} />
                      <View style={[styles.mcCircle, styles.mcCircleRight, { backgroundColor: '#F79E1B' }]} />
                    </View>
                  ) : (
                    <Text style={styles.visaText}>VISA</Text>
                  )}
                  <Text style={styles.cardNetworkLabel}>{card.networkLabel}</Text>
                </View>
              </View>
            </LinearGradient>
          ))}

          {/* Add card tile */}
          <TouchableOpacity style={styles.addCardTile} onPress={() => onNavigate?.('add-card')}>
            <CikkaIcon name="PlusCircle" color="#A78BFA" size={28} />
            <Text style={styles.addCardTileText}>Add New{'\n'}Card</Text>
          </TouchableOpacity>
        </ScrollView>

        <Text style={styles.tapHint}>Tap on a card for details & actions</Text>

        {/* ── Upcoming Payment ── */}
        <View style={styles.upcomingBanner}>
          <View style={styles.upcomingIcon}>
            <CikkaIcon name="Calendar" color="#A78BFA" size={20} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.upcomingTitle}>Upcoming Payment</Text>
            <Text style={styles.upcomingSub}>Due soon • ₹24,890 • HDFC</Text>
          </View>
          <TouchableOpacity style={styles.upcomingPayBtn} onPress={() => openPaySheet(CARDS[0])} activeOpacity={0.85}>
            <Text style={styles.upcomingPayBtnText}>Pay Now</Text>
          </TouchableOpacity>
        </View>

        {/* ── Transactions ── */}
        <View style={styles.txSection}>
          <View style={styles.txSectionHeader}>
            <Text style={styles.txSectionTitle}>Transactions</Text>
            <TouchableOpacity><Text style={styles.txSeeMore}>See More</Text></TouchableOpacity>
          </View>
          <Text style={styles.txDateLabel}>TODAY</Text>
          <View style={styles.txList}>
            {TRANSACTIONS.map((tx) => (
              <View key={tx.id} style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: tx.iconBg }]}>
                  <CikkaIcon name={tx.icon} color={tx.iconColor} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle}>{tx.title}</Text>
                  <Text style={styles.txSub}>{tx.sub}</Text>
                </View>
                <Text style={[styles.txAmount, { color: tx.amountColor }]}>{tx.amount}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* ── PAYMENT BOTTOM SHEET ── */}
      <Modal visible={paySheet} transparent animationType="none" statusBarTranslucent onRequestClose={closePaySheet}>
        <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closePaySheet} />

        <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
          <LinearGradient
            colors={['#231C33', '#161222', '#0A0713']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheetHandle} />

          {/* Amount selector */}
          <Text style={styles.sheetSectionLabel}>PAYMENT AMOUNT</Text>
          <View style={styles.amountToggleRow}>
            <TouchableOpacity
              style={[styles.amountToggle, amountMode === 'total' && styles.amountToggleActive]}
              onPress={() => setAmountMode('total')}
            >
              <Text style={[styles.amountToggleLabel, amountMode === 'total' && styles.amountToggleLabelActive]}>
                Total Due
              </Text>
              <Text style={[styles.amountToggleValue, amountMode === 'total' && styles.amountToggleValueActive]}>
                {selectedCard?.dueFormatted}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.amountToggle, amountMode === 'min' && styles.amountToggleActive]}
              onPress={() => setAmountMode('min')}
            >
              <Text style={[styles.amountToggleLabel, amountMode === 'min' && styles.amountToggleLabelActive]}>
                Min Due
              </Text>
              <Text style={[styles.amountToggleValue, amountMode === 'min' && styles.amountToggleValueActive]}>
                {selectedCard?.minDueFormatted}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.amountToggle, amountMode === 'custom' && styles.amountToggleActive]}
              onPress={() => setAmountMode('custom')}
            >
              <Text style={[styles.amountToggleLabel, amountMode === 'custom' && styles.amountToggleLabelActive]}>
                Custom
              </Text>
              <Text style={[styles.amountToggleValue, amountMode === 'custom' && styles.amountToggleValueActive]}>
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
                placeholder="Amount"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="number-pad"
                autoFocus
              />
            </View>
          )}

          {/* UPI app selector */}
          <View style={styles.sheetUpiHeader}>
            <Text style={styles.sheetSectionLabel}>SELECT UPI APP</Text>
            <CikkaIcon name="ShieldCheck" color="#22C55E" size={18} />
          </View>
          <View style={styles.upiList}>
            {[
              { id: 'gpay', label: 'Google Pay', type: 'gpay' },
              { id: 'phonepe', label: 'PhonePe', type: 'phonepe' },
              { id: 'paytm', label: 'Paytm', type: 'paytm' },
            ].map((app) => (
              <TouchableOpacity
                key={app.id}
                style={[styles.upiRow, selectedUpi === app.id && styles.upiRowActive]}
                onPress={() => setSelectedUpi(app.id)}
                activeOpacity={0.8}
              >
                {app.type === 'gpay' && (
                  <View style={styles.upiLogoBlackCircle}>
                    <Text style={styles.gpayLogoText}>GPay</Text>
                  </View>
                )}
                {app.type === 'phonepe' && (
                  <View style={styles.upiLogoPurpleCircle}>
                    <Text style={styles.phonePeLogoText}>पे</Text>
                  </View>
                )}
                {app.type === 'paytm' && (
                  <View style={styles.upiLogoCyanCircle}>
                    <Text style={styles.paytmLogoText}>Paytm</Text>
                  </View>
                )}
                <Text style={styles.upiLabel}>{app.label}</Text>
                <View style={[styles.radioOuter, selectedUpi === app.id && styles.radioOuterActive]}>
                  {selectedUpi === app.id && <View style={styles.radioInner} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tap to Pay CTA */}
          <TouchableOpacity style={styles.tapPayBtn} onPress={handleTapToSecurePay} activeOpacity={0.85}>
            <CikkaIcon name="Lock" color="#09070C" size={18} />
            <Text style={styles.tapPayBtnText}>Tap to Secure Pay</Text>
          </TouchableOpacity>
          <Text style={styles.tapPayFooter}>🔒 Secure UPI Payments via Trusted Apps</Text>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070c' },
  scroll: { flex: 1, backgroundColor: '#09070c' },
  scrollContent: { paddingBottom: 88 },

  /* Header */
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 48, paddingBottom: 16,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff', letterSpacing: -0.5, marginBottom: 2 },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.38)' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    height: 44, paddingHorizontal: 18, borderRadius: 14, backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 0.2 },

  /* Outstanding */
  outstandingCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginHorizontal: 20, marginBottom: 18, padding: 18,
    backgroundColor: '#0D0B15', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 16,
  },
  outstandingLabel: {
    fontSize: 10, color: 'rgba(255,255,255,0.45)',
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, fontWeight: '600',
  },
  outstandingAmount: { fontSize: 26, fontWeight: '800', color: '#fff', letterSpacing: -0.8 },
  urgentBadge: {
    backgroundColor: '#EF4444', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6,
  },
  urgentBadgeText: { color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },

  /* Carousel */
  carousel: { paddingHorizontal: 20, gap: 14, paddingBottom: 4 },
  creditCard: {
    width: CARD_W, height: CARD_H, borderRadius: 20, padding: 18, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', justifyContent: 'space-between',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardBankLabel: { fontSize: 11, fontWeight: '900', color: 'rgba(255,255,255,0.9)', letterSpacing: 2, textTransform: 'uppercase' },
  duePill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 6 },
  duePillRed: { backgroundColor: 'rgba(244,63,94,0.2)', borderWidth: 1, borderColor: 'rgba(244,63,94,0.4)' },
  duePillAmber: { backgroundColor: 'rgba(251,191,36,0.2)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.4)' },
  dueDot: { width: 6, height: 6, borderRadius: 3 },
  duePillText: { fontSize: 9.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  chip: { width: 40, height: 28, borderRadius: 6, backgroundColor: '#F59E0B', overflow: 'hidden', position: 'relative' },
  chipH: { position: 'absolute', top: '30%', width: '100%', height: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  chipV: { position: 'absolute', left: '35%', height: '100%', width: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  cardNumber: { fontFamily: 'monospace', fontSize: 16, color: 'rgba(255,255,255,0.95)', letterSpacing: 4 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardDueLabel: { fontSize: 9.5, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 3 },
  cardDueAmount: { fontSize: 22, fontWeight: '800', color: '#fff' },
  cardNetworkBlock: { alignItems: 'flex-end', gap: 4 },
  mcWrap: { flexDirection: 'row', alignItems: 'center' },
  mcCircle: { width: 26, height: 26, borderRadius: 13 },
  mcCircleRight: { marginLeft: -10, opacity: 0.85 },
  visaText: { fontSize: 20, fontWeight: '900', color: '#fff', fontStyle: 'italic' },
  cardNetworkLabel: { fontSize: 9, fontWeight: '800', color: 'rgba(255,255,255,0.75)', letterSpacing: 2, textTransform: 'uppercase' },
  addCardTile: {
    width: 165, height: CARD_H, borderRadius: 20,
    backgroundColor: 'rgba(124,58,237,0.08)',
    borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.5)',
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  addCardTileText: { fontSize: 14, fontWeight: '700', color: '#A78BFA', textAlign: 'center' },
  tapHint: { textAlign: 'center', fontSize: 13, fontWeight: '600', color: 'rgba(255, 255, 255, 0.75)', letterSpacing: 0.2, marginVertical: 14 },

  /* Upcoming */
  upcomingBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginHorizontal: 20, marginBottom: 24, padding: 16,
    backgroundColor: '#120B1E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 18,
  },
  upcomingIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: 'rgba(124,58,237,0.15)', alignItems: 'center', justifyContent: 'center',
  },
  upcomingTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  upcomingSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  upcomingPayBtn: {
    height: 38, paddingHorizontal: 18, borderRadius: 12,
    backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center',
  },
  upcomingPayBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },

  /* Transactions */
  txSection: { paddingHorizontal: 20 },
  txSectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  txSectionTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  txSeeMore: { fontSize: 13, color: '#A78BFA', fontWeight: '600' },
  txDateLabel: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  txList: { gap: 10 },
  txRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#120B1E', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16, padding: 16,
  },
  txIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  txTitle: { fontSize: 14, fontWeight: '600', color: '#fff', marginBottom: 2 },
  txSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  txAmount: { fontSize: 15, fontWeight: '700' },

  /* Payment Sheet */
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: '#05030A', opacity: 0.95 },
  sheet: {
    position: 'absolute', bottom: 16, left: 16, right: 16,
    borderRadius: 28, overflow: 'hidden',
    paddingHorizontal: 20, paddingBottom: 24, paddingTop: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6, shadowRadius: 24, elevation: 24,
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 24 },
  sheetSectionLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.45)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12 },
  sheetUpiHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 },

  amountToggleRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  amountToggle: {
    flex: 1, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 14,
    backgroundColor: '#110D1A', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.07)', alignItems: 'center',
  },
  amountToggleActive: { borderColor: '#8B5CF6', backgroundColor: '#23163E' },
  amountToggleLabel: { fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 4 },
  amountToggleLabelActive: { color: '#fff', fontWeight: '700' },
  amountToggleValue: { fontSize: 13, fontWeight: '700', color: '#fff' },
  amountToggleValueActive: { color: '#fff' },

  customAmountBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#110D1A',
    borderWidth: 1.5, borderColor: '#8B5CF6',
    borderRadius: 16, paddingHorizontal: 16,
    height: 52, marginBottom: 20, marginTop: -12,
  },
  customAmountPrefix: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.6)', marginRight: 8 },
  customAmountInput: { flex: 1, fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  upiList: { gap: 10, marginBottom: 24 },
  upiRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#110D1A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, padding: 14,
  },
  upiRowActive: { borderColor: '#8B5CF6', backgroundColor: '#1E1531' },
  upiLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: '#FFFFFF' },

  upiLogoBlackCircle: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: '#000000',
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  gpayLogoText: { color: '#fff', fontWeight: '900', fontSize: 11, letterSpacing: -0.3 },

  upiLogoPurpleCircle: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: '#5F259F',
    alignItems: 'center', justifyContent: 'center',
  },
  phonePeLogoText: { color: '#fff', fontWeight: '900', fontSize: 16 },

  upiLogoCyanCircle: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: '#00B9F1',
    alignItems: 'center', justifyContent: 'center',
  },
  paytmLogoText: { color: '#fff', fontWeight: '900', fontSize: 11, letterSpacing: -0.3 },

  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  radioOuterActive: { borderColor: '#8B5CF6' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#8B5CF6' },
  tapPayBtn: {
    height: 56, borderRadius: 16, backgroundColor: '#fff',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 12,
  },
  tapPayBtnText: { fontSize: 16, fontWeight: '800', color: '#09070C' },
  tapPayFooter: { textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },
});
