import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Modal, Animated, TextInput,
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface HomeScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  data?: any;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning,';
  if (h < 17) return 'Good afternoon,';
  return 'Good evening,';
}

function formatDate(d: Date) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function HomeScreen({ onNavigate }: HomeScreenProps) {
  // Schedule modal state
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [scheduleAmount, setScheduleAmount] = useState('33090');
  const [scheduleDate, setScheduleDate] = useState(formatDate(new Date(Date.now() + 3 * 86400000)));
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const sheetAnim = useRef(new Animated.Value(400)).current;

  const openSchedule = () => {
    setScheduleSuccess(false);
    setScheduleVisible(true);
    Animated.spring(sheetAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
  };

  const closeSchedule = () => {
    Animated.timing(sheetAnim, { toValue: 500, duration: 280, useNativeDriver: true }).start(() => {
      setScheduleVisible(false);
      setScheduleSuccess(false);
    });
  };

  const handleSetAutoPay = () => {
    setScheduleSuccess(true);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── TOP BAR ── */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>Sujal</Text>
          </View>
          <View style={styles.topRight}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('notifications')}>
              <CikkaIcon name="Bell" color="rgba(255,255,255,0.5)" size={17} />
              <View style={styles.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('wallet')}>
              <CikkaIcon name="Wallet" color="rgba(255,255,255,0.5)" size={17} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarBtn} onPress={() => onNavigate?.('profile')}>
              <Text style={styles.avatarText}>SP</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── CASHBACK + POINTS PILLS ── */}
        <View style={styles.pillsRow}>
          <TouchableOpacity style={styles.pill} onPress={() => onNavigate?.('wallet')}>
            <CikkaIcon name="DollarSign" color="#34D399" size={14} />
            <Text style={styles.pillLabel}>Cashback</Text>
            <Text style={styles.pillValue}>₹12,450</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pill} onPress={() => onNavigate?.('rewards')}>
            <CikkaIcon name="Star" color="#A78BFA" size={14} />
            <Text style={styles.pillLabel}>Points</Text>
            <Text style={styles.pillValue}>8,204</Text>
          </TouchableOpacity>
        </View>

        {/* ── TOTAL DUE HERO CARD ── */}
        <View style={styles.dueCard}>
          <View style={styles.dueCardBlob} />
          <View style={styles.dueTopRow}>
            <View style={styles.dueLeft}>
              <View style={styles.dueUrgencyRow}>
                <View style={styles.dueRedDot} />
                <Text style={styles.dueUrgencyText}>3 DAYS LEFT</Text>
              </View>
              <Text style={styles.dueTotalLabel}>TOTAL DUE</Text>
              <Text style={styles.dueTotalAmount}>₹33,090</Text>
            </View>

            {/* Stacked card preview */}
            <View style={styles.stackedCards}>
              <View style={[styles.stackCard, styles.stackCard3]} />
              <View style={[styles.stackCard, styles.stackCard2]} />
              <View style={[styles.stackCard, styles.stackCard1]}>
                <View style={styles.stackCardGlow} />
                <View style={styles.stackCardInner}>
                  <Text style={styles.stackCardNum}>•••• 4291</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.dueActionRow}>
            <TouchableOpacity
              style={styles.payNowBtn}
              activeOpacity={0.85}
              onPress={() => onNavigate?.('payment-options', { amount: '₹24,890', bank: 'HDFC Regalia' })}
            >
              <CikkaIcon name="Zap" color="#fff" size={16} />
              <Text style={styles.payNowText}>Pay Now</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.scheduleBtn}
              activeOpacity={0.85}
              onPress={openSchedule}
            >
              <Text style={styles.scheduleBtnText}>Schedule</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── EXPLORE SECTION ── */}
        <View style={styles.exploreSection}>
          <Text style={styles.exploreSectionLabel}>EXPLORE</Text>
          <View style={styles.exploreList}>
            <TouchableOpacity style={styles.exploreRow} activeOpacity={0.8} onPress={() => onNavigate?.('pay')}>
              <View style={styles.exploreBlob} />
              <View style={styles.exploreLeft}>
                <View style={[styles.exploreIcon, { backgroundColor: '#5B21B6' }]}>
                  <CikkaIcon name="CreditCard" color="#fff" size={22} />
                </View>
                <View>
                  <Text style={styles.exploreTitle}>Cikka Pay</Text>
                  <Text style={styles.exploreSub}>Pay bills & earn rewards</Text>
                </View>
              </View>
              <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.18)" size={16} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.exploreRow} activeOpacity={0.8} onPress={() => onNavigate?.('mall')}>
              <View style={[styles.exploreBlob, { backgroundColor: 'rgba(180,40,120,0.08)' }]} />
              <View style={styles.exploreLeft}>
                <View style={[styles.exploreIcon, { backgroundColor: '#9D174D' }]}>
                  <CikkaIcon name="ShoppingBag" color="#fff" size={22} />
                </View>
                <View>
                  <Text style={styles.exploreTitle}>Cikka Mall</Text>
                  <Text style={styles.exploreSub}>Exclusive deals for you</Text>
                </View>
              </View>
              <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.18)" size={16} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.exploreRow} activeOpacity={0.8} onPress={() => onNavigate?.('rewards')}>
              <View style={[styles.exploreBlob, { backgroundColor: 'rgba(180,120,10,0.07)' }]} />
              <View style={styles.exploreLeft}>
                <View style={[styles.exploreIcon, { backgroundColor: '#92400E' }]}>
                  <CikkaIcon name="Gift" color="#fff" size={22} />
                </View>
                <View>
                  <Text style={styles.exploreTitle}>Rewards Store</Text>
                  <Text style={styles.exploreSub}>Redeem your CI points</Text>
                </View>
              </View>
              <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.18)" size={16} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* ── PINNED ADD NEW CARD ── */}
      <View style={styles.addCardPinned}>
        <TouchableOpacity style={styles.addCardBtn} onPress={() => onNavigate?.('add-card')}>
          <CikkaIcon name="PlusCircle" color="#fff" size={18} />
          <Text style={styles.addCardBtnText}>Add New Card</Text>
        </TouchableOpacity>
      </View>

      {/* ── SCHEDULE BOTTOM SHEET & CENTERED MODAL ── */}
      <Modal visible={scheduleVisible} transparent animationType="fade" onRequestClose={closeSchedule}>
        <TouchableWithoutFeedback onPress={closeSchedule}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>

        {!scheduleSuccess ? (
          /* ── Form sheet ── */
          <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              {/* Handle bar */}
              <View style={styles.sheetHandle} />

              <View style={styles.sheetHeaderRow}>
                <View style={styles.sheetIconWrap}>
                  <CikkaIcon name="Calendar" color="#A78BFA" size={22} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>Schedule Auto Pay</Text>
                  <Text style={styles.sheetSub}>Set up automatic payment for your dues.</Text>
                </View>
              </View>

              <Text style={styles.sheetFieldLabel}>AMOUNT</Text>
              <View style={styles.sheetInput}>
                <Text style={styles.sheetInputPrefix}>₹</Text>
                <TextInput
                  style={styles.sheetInputText}
                  value={scheduleAmount}
                  onChangeText={setScheduleAmount}
                  keyboardType="number-pad"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                />
              </View>

              <Text style={styles.sheetFieldLabel}>PAYMENT DATE</Text>
              <View style={styles.sheetDateRow}>
                <TextInput
                  style={styles.sheetDateInput}
                  value={scheduleDate}
                  onChangeText={setScheduleDate}
                  placeholderTextColor="rgba(255,255,255,0.4)"
                />
                <CikkaIcon name="Calendar" color="rgba(255,255,255,0.4)" size={18} />
              </View>

              <TouchableOpacity style={styles.sheetCTA} onPress={handleSetAutoPay} activeOpacity={0.85}>
                <Text style={styles.sheetCTAText}>Set Auto Pay</Text>
              </TouchableOpacity>
            </KeyboardAvoidingView>
          </Animated.View>
        ) : (
          /* ── Centered Card Modal (Screenshot 1) ── */
          <View style={styles.centeredModalContainer}>
            <View style={styles.centeredCard}>
              <View style={styles.centeredIconWrap}>
                <CikkaIcon name="Calendar" color="#A78BFA" size={26} />
              </View>
              <Text style={styles.centeredTitle}>Auto Pay Set</Text>
              
              <View style={styles.centeredInfoBox}>
                <Text style={styles.centeredLabel}>
                  SCHEDULED FOR <Text style={{ color: '#fff', fontWeight: '700' }}>AUG 20, 2026</Text>
                </Text>
                <Text style={styles.centeredAmount}>
                  ₹{parseInt(scheduleAmount || '33090').toLocaleString('en-IN')}
                </Text>
              </View>

              <TouchableOpacity style={styles.centeredDoneBtn} onPress={closeSchedule} activeOpacity={0.85}>
                <Text style={styles.centeredDoneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 148 },

  /* Top bar */
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 48, paddingBottom: 0, marginBottom: 16,
  },
  topLeft: {},
  greeting: { fontSize: 12, color: 'rgba(255,255,255,0.38)', marginBottom: 2 },
  userName: { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  topRight: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute', top: 8, right: 9,
    width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#7C3AED',
  },
  avatarBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(124,58,237,0.15)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#A78BFA', fontSize: 11, fontWeight: '700' },

  /* Pills */
  pillsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 12 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14,
  },
  pillLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  pillValue: { fontSize: 13, fontWeight: '700', color: '#fff' },

  /* Due card */
  dueCard: {
    marginHorizontal: 20, marginBottom: 20,
    padding: 16, paddingBottom: 18,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 20, overflow: 'hidden', gap: 16,
  },
  dueCardBlob: {
    position: 'absolute', top: -30, left: -30, width: 130, height: 130, borderRadius: 65,
    backgroundColor: 'rgba(124,58,237,0.1)',
  },
  dueTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 2 },
  dueLeft: { flex: 1 },
  dueUrgencyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dueRedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444', marginRight: 6 },
  dueUrgencyText: { fontSize: 12, fontWeight: '800', color: '#EF4444', textTransform: 'uppercase', letterSpacing: 0.5 },
  dueTotalLabel: {
    fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.32)',
    textTransform: 'uppercase', letterSpacing: 0.9, marginBottom: 4,
  },
  dueTotalAmount: { fontSize: 30, fontWeight: '800', color: '#fff', letterSpacing: -1, lineHeight: 32 },

  /* Stacked cards */
  stackedCards: { width: 84, height: 60, position: 'relative', flexShrink: 0 },
  stackCard: { position: 'absolute', borderRadius: 10 },
  stackCard3: { top: 16, right: 8, width: 68, height: 44, backgroundColor: '#1E1040', opacity: 0.3, transform: [{ rotate: '-5deg' }] },
  stackCard2: { top: 8, right: 0, width: 74, height: 46, backgroundColor: '#2D1B69', opacity: 0.5, transform: [{ rotate: '7deg' }] },
  stackCard1: { top: 0, right: 4, width: 76, height: 48, backgroundColor: '#7C3AED', overflow: 'hidden' },
  stackCardGlow: { position: 'absolute', top: -8, right: -8, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)' },
  stackCardInner: { flex: 1, padding: 7, justifyContent: 'flex-end' },
  stackCardNum: { fontSize: 7, fontWeight: '600', color: 'rgba(255,255,255,0.75)', letterSpacing: 1 },

  /* Action row */
  dueActionRow: { flexDirection: 'row', gap: 12, zIndex: 2 },
  payNowBtn: {
    flex: 1, height: 46, borderRadius: 12, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  payNowText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  scheduleBtn: {
    flex: 1, height: 46, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  scheduleBtnText: { color: 'rgba(255,255,255,0.8)', fontSize: 15, fontWeight: '600' },

  /* Explore */
  exploreSection: { paddingHorizontal: 20 },
  exploreSectionLabel: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.28)', letterSpacing: 0.8, marginBottom: 12 },
  exploreList: { gap: 10 },
  exploreRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 14,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18, overflow: 'hidden',
  },
  exploreBlob: { position: 'absolute', right: -10, top: -10, width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(124,58,237,0.08)' },
  exploreLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, zIndex: 1 },
  exploreIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  exploreTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 2 },
  exploreSub: { fontSize: 12, color: 'rgba(255,255,255,0.35)' },

  /* Add card pinned */
  addCardPinned: { position: 'absolute', bottom: 72, left: 0, right: 0, paddingHorizontal: 20, paddingVertical: 10 },
  addCardBtn: {
    width: '100%', height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  addCardBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  /* ── Schedule Modal ── */
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#1A1825',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 24, paddingBottom: 40, paddingTop: 12,
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'center', marginBottom: 20 },
  sheetHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, marginBottom: 24 },
  sheetIconWrap: {
    width: 46, height: 46, borderRadius: 14,
    backgroundColor: 'rgba(124,58,237,0.15)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 4 },
  sheetSub: { fontSize: 13, color: 'rgba(255,255,255,0.45)' },
  sheetFieldLabel: {
    fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8,
  },
  sheetInput: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, paddingHorizontal: 16, height: 52, marginBottom: 20,
  },
  sheetInputPrefix: { fontSize: 18, color: 'rgba(255,255,255,0.5)', marginRight: 8 },
  sheetInputText: { flex: 1, fontSize: 18, color: '#fff', fontWeight: '600' },
  sheetDateRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, paddingHorizontal: 16, height: 52, marginBottom: 28,
  },
  sheetDateInput: { flex: 1, fontSize: 16, color: '#fff' },
  sheetCTA: {
    height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetCTAText: { fontSize: 16, fontWeight: '700', color: '#fff' },

  /* ── Centered Card Modal (Screenshot 1) ── */
  centeredModalContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 28, zIndex: 100,
  },
  centeredCard: {
    width: '100%', maxWidth: 330,
    backgroundColor: '#191724',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 24, padding: 24, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 10,
  },
  centeredIconWrap: {
    width: 60, height: 60, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  centeredTitle: {
    fontSize: 22, fontWeight: '800', color: '#fff',
    letterSpacing: -0.3, marginBottom: 20,
  },
  centeredInfoBox: {
    width: '100%', backgroundColor: '#100E19',
    borderRadius: 16, paddingVertical: 18, paddingHorizontal: 16,
    alignItems: 'center', marginBottom: 24,
  },
  centeredLabel: {
    fontSize: 10, color: 'rgba(255,255,255,0.45)',
    textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: '700', marginBottom: 8,
  },
  centeredAmount: {
    fontSize: 34, fontWeight: '800', color: '#fff',
    letterSpacing: -0.8,
  },
  centeredDoneBtn: {
    width: '100%', height: 50, borderRadius: 14,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
  },
  centeredDoneBtnText: {
    fontSize: 15, fontWeight: '700', color: '#09070C',
  },
});
