import React, { useState, useRef } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Modal, Animated, TextInput,
  TouchableWithoutFeedback, KeyboardAvoidingView, Platform
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface WalletScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

type Tab = 'cashback' | 'points';

export default function WalletScreen({ onNavigate, onBack }: WalletScreenProps) {
  const [tab, setTab] = useState<Tab>('cashback');

  // Withdraw bottom sheet state
  const [withdrawVisible, setWithdrawVisible] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('0');
  const sheetAnim = useRef(new Animated.Value(500)).current;

  const openWithdraw = () => {
    setWithdrawAmount('0');
    setWithdrawVisible(true);
    Animated.spring(sheetAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
  };

  const closeWithdraw = () => {
    Animated.timing(sheetAnim, { toValue: 500, duration: 250, useNativeDriver: true }).start(() => {
      setWithdrawVisible(false);
    });
  };

  const handlePresetSelect = (val: string) => {
    setWithdrawAmount(val);
  };

  const handleConfirmWithdraw = () => {
    closeWithdraw();
    // Navigate or alert
  };

  return (
    <View style={styles.container}>
      {/* Background Radial Glow */}
      <View style={styles.bgGlow} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rewards Wallet</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* ── Tab Toggle ── */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'cashback' && styles.tabBtnActive]}
            onPress={() => setTab('cashback')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabBtnText, tab === 'cashback' && styles.tabBtnTextActive]}>
              Cashback
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'points' && styles.tabBtnActive]}
            onPress={() => setTab('points')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabBtnText, tab === 'points' && styles.tabBtnTextActive]}>
              CI Points
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'cashback' ? (
          <>
            {/* ── Cashback Balance Card ── */}
            <View style={styles.balanceCard}>
              <View style={styles.balanceCardGlow} />
              <View style={styles.balanceLabelRow}>
                <CikkaIcon name="Wallet" color="#A78BFA" size={15} />
                <Text style={styles.balanceLabel}>CASHBACK BALANCE</Text>
              </View>
              <Text style={styles.balanceAmount}>₹12,450</Text>
            </View>

            {/* ── Withdraw to Bank Button ── */}
            <TouchableOpacity style={styles.withdrawBtn} onPress={openWithdraw} activeOpacity={0.85}>
              <Text style={styles.withdrawBtnText}>Withdraw to Bank</Text>
            </TouchableOpacity>

            {/* ── Recent Operations ── */}
            <Text style={styles.sectionLabel}>RECENT OPERATIONS</Text>
            <View style={styles.txList}>
              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                  <CikkaIcon name="TrendingUp" color="#22C55E" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Cashback Earned</Text>
                  <Text style={styles.txSub}>Electricity Bill Payment</Text>
                </View>
                <Text style={[styles.txAmount, { color: '#22C55E' }]}>+₹25</Text>
              </View>

              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: 'rgba(124,58,237,0.15)' }]}>
                  <CikkaIcon name="ArrowUpRight" color="#A78BFA" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Withdrawal</Text>
                  <Text style={styles.txSub}>To HDFC Bank **** 4291</Text>
                </View>
                <Text style={styles.txAmount}>-₹1,200</Text>
              </View>
            </View>

            {/* ── Offers For You ── */}
            <Text style={styles.sectionLabel}>OFFERS FOR YOU</Text>
            <View style={styles.offersGrid}>
              <View style={styles.offerCard}>
                <View style={[styles.offerBar, { backgroundColor: '#F97316' }]} />
                <View style={styles.offerIconArea}>
                  <CikkaIcon name="Gift" color="#F97316" size={32} />
                </View>
                <View style={styles.offerInfo}>
                  <Text style={styles.offerTitle}>Amazon Gift Card</Text>
                  <Text style={styles.offerSub}>₹500 cashback</Text>
                </View>
              </View>

              <View style={styles.offerCard}>
                <View style={[styles.offerBar, { backgroundColor: '#22C55E' }]} />
                <View style={styles.offerIconArea}>
                  <CikkaIcon name="Trophy" color="#22C55E" size={32} />
                </View>
                <View style={styles.offerInfo}>
                  <Text style={styles.offerTitle}>Starbucks Card</Text>
                  <Text style={styles.offerSub}>₹200 cashback</Text>
                </View>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* ── CI Points Balance Card ── */}
            <View style={styles.balanceCard}>
              <View style={[styles.balanceCardGlow, { backgroundColor: 'rgba(234,179,8,0.15)' }]} />
              <View style={styles.balanceLabelRow}>
                <CikkaIcon name="Star" color="#FBBF24" size={15} />
                <Text style={[styles.balanceLabel, { color: '#FBBF24' }]}>CI POINTS BALANCE</Text>
              </View>
              <Text style={styles.balanceAmount}>
                8,204 <Text style={styles.balancePts}>pts</Text>
              </Text>
            </View>

            {/* ── Redeem Button ── */}
            <TouchableOpacity style={styles.redeemBtn} onPress={() => onNavigate?.('rewards')} activeOpacity={0.85}>
              <Text style={styles.redeemBtnText}>Redeem in Reward Store</Text>
            </TouchableOpacity>

            {/* ── Recent Operations ── */}
            <Text style={styles.sectionLabel}>RECENT OPERATIONS</Text>
            <View style={styles.txList}>
              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: 'rgba(234,179,8,0.15)' }]}>
                  <CikkaIcon name="Star" color="#EAB308" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Points Earned</Text>
                  <Text style={styles.txSub}>Zomato Order (HDFC)</Text>
                </View>
                <Text style={[styles.txAmount, { color: '#EAB308' }]}>+120 pts</Text>
              </View>

              <View style={styles.txRow}>
                <View style={[styles.txIcon, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
                  <CikkaIcon name="ShoppingBag" color="#888" size={18} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txTitle}>Redeemed</Text>
                  <Text style={styles.txSub}>Sony Headphones (Reward Store)</Text>
                </View>
                <Text style={styles.txAmount}>-4,500 pts</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* ── WITHDRAW CASHBACK BOTTOM SHEET (Screenshot 3) ── */}
      <Modal visible={withdrawVisible} transparent animationType="fade" onRequestClose={closeWithdraw}>
        <TouchableWithoutFeedback onPress={closeWithdraw}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetAnim }] }]}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {/* Handle bar */}
            <View style={styles.sheetHandle} />

            {/* Header row */}
            <View style={styles.sheetHeaderRow}>
              <View style={styles.sheetIconWrap}>
                <CikkaIcon name="Wallet" color="#A78BFA" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Withdraw Cashback</Text>
                <Text style={styles.sheetSub}>Available: ₹12,525</Text>
              </View>
              <TouchableOpacity onPress={closeWithdraw} activeOpacity={0.7}>
                <Text style={styles.sheetCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>

            {/* Input card */}
            <View style={styles.sheetInputBox}>
              <Text style={styles.sheetCurrencySymbol}>₹</Text>
              <TextInput
                style={styles.sheetInputText}
                value={withdrawAmount}
                onChangeText={setWithdrawAmount}
                keyboardType="number-pad"
                placeholderTextColor="rgba(255,255,255,0.3)"
              />
            </View>

            {/* Presets row */}
            <View style={styles.presetsRow}>
              {['500', '1000', '2000', '5000'].map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[styles.presetChip, withdrawAmount === p && styles.presetChipActive]}
                  onPress={() => handlePresetSelect(p)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.presetChipText, withdrawAmount === p && styles.presetChipTextActive]}>
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Confirm button */}
            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmWithdraw} activeOpacity={0.85}>
              <Text style={styles.confirmBtnText}>Confirm Withdraw</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },
  bgGlow: {
    position: 'absolute', top: -60, right: -60,
    width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(31,17,63,0.5)',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 40 },

  /* Header */
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },

  /* Tab Bar */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#0F0D18',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16, padding: 4, gap: 4, marginBottom: 20,
  },
  tabBtn: {
    flex: 1, height: 42, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#7C3AED',
  },
  tabBtnText: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.4)' },
  tabBtnTextActive: { color: '#fff', fontWeight: '700' },

  /* Balance Card */
  balanceCard: {
    backgroundColor: '#13111D',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 24, padding: 24, marginBottom: 16, overflow: 'hidden',
  },
  balanceCardGlow: {
    position: 'absolute', top: -40, right: -40,
    width: 130, height: 90, borderRadius: 65,
    backgroundColor: 'rgba(124,58,237,0.18)',
  },
  balanceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  balanceLabel: {
    fontSize: 11, color: '#A78BFA', fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 1,
  },
  balanceAmount: {
    fontSize: 40, fontWeight: '800', color: '#fff', letterSpacing: -1,
  },
  balancePts: { fontSize: 20, color: 'rgba(255,255,255,0.4)', fontWeight: '500' },

  /* Buttons */
  withdrawBtn: {
    width: '100%', height: 50, borderRadius: 14,
    backgroundColor: '#161224',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 28,
  },
  withdrawBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  redeemBtn: {
    width: '100%', height: 50, borderRadius: 14,
    backgroundColor: 'rgba(234,179,8,0.15)',
    borderWidth: 1, borderColor: 'rgba(234,179,8,0.4)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 28,
  },
  redeemBtnText: { color: '#FDE047', fontSize: 14, fontWeight: '700' },

  /* Section Label */
  sectionLabel: {
    fontSize: 11, color: 'rgba(255,255,255,0.35)',
    fontWeight: '700', letterSpacing: 1,
    textTransform: 'uppercase', marginBottom: 14,
  },

  /* Transactions */
  txList: { gap: 10, marginBottom: 28 },
  txRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#13111A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    padding: 14, paddingHorizontal: 16, borderRadius: 16,
  },
  txIcon: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  txInfo: { flex: 1 },
  txTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  txSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  txAmount: { fontSize: 14, fontWeight: '700', color: '#fff' },

  /* Offers Grid */
  offersGrid: { flexDirection: 'row', gap: 12 },
  offerCard: {
    flex: 1, backgroundColor: '#13111A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18, overflow: 'hidden',
  },
  offerBar: { height: 2, width: '100%' },
  offerIconArea: {
    height: 70, alignItems: 'center', justifyContent: 'center',
  },
  offerInfo: { padding: 12, backgroundColor: 'rgba(0,0,0,0.2)' },
  offerTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 2 },
  offerSub: { fontSize: 11, color: '#A78BFA', fontWeight: '500' },

  /* ── Modal & Bottom Sheet (Screenshot 3) ── */
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#151320',
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12,
  },
  sheetHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center', marginBottom: 20,
  },
  sheetHeaderRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20,
  },
  sheetIconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: 'rgba(124,58,237,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 2 },
  sheetSub: { fontSize: 12, color: 'rgba(255,255,255,0.45)' },
  sheetCancelText: { fontSize: 14, fontWeight: '700', color: '#A78BFA' },

  sheetInputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0B0A12',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16, height: 58, paddingHorizontal: 18, marginBottom: 16,
  },
  sheetCurrencySymbol: { fontSize: 24, fontWeight: '700', color: '#fff', marginRight: 10 },
  sheetInputText: { flex: 1, fontSize: 26, fontWeight: '700', color: '#fff' },

  presetsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  presetChip: {
    flex: 1, height: 42, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: 'rgba(124,58,237,0.2)',
    borderColor: '#7C3AED',
  },
  presetChipText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.7)' },
  presetChipTextActive: { color: '#fff' },

  confirmBtn: {
    height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  confirmBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
