import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  Modal,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, Line, Circle, Polyline } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';
import { FloatingBottomNav } from '@/components/home/FloatingBottomNav';
import { AddCardStage } from '@/components/home/AddCardStage';
import {
  AutoPayScheduleModal,
  AutoPaySuccessModal,
  AutoPaySuccessDetails,
} from '@/components/home/AutoPayScheduleModal';
import { useAuth } from '@/context/AuthContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface HomeScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  showBottomNav?: boolean;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning,';
  if (h < 17) return 'Good afternoon,';
  return 'Good evening,';
}

export default function HomeScreen({ onNavigate, showBottomNav = false }: HomeScreenProps) {
  const { user } = useAuth();
  const userName = user?.name ? user.name.split(' ')[0] : 'Sujal';

  const [addCardMode, setAddCardMode] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);

  // AutoPay Modal State
  const [autoPayModalVisible, setAutoPayModalVisible] = useState(false);
  const [autoPaySuccessModalVisible, setAutoPaySuccessModalVisible] = useState(false);
  const [autoPaySuccessDetails, setAutoPaySuccessDetails] = useState<AutoPaySuccessDetails | null>(null);

  const handleActionSelect = (action: string) => {
    if (action === 'Cards') {
      setAddCardMode(true);
    } else if (action === 'Support' || action === 'Help Center' || action === 'About Cikka' || action === 'Terms' || action === 'History') {
      onNavigate?.('profile');
    } else if (action === 'Track Order') {
      onNavigate?.('mall');
    }
  };

  return (
    <View style={styles.container}>
      {/* ── TOP BLACK SECTION (#home-black-section from reference HTML) ── */}
      <View style={[styles.blackSection, addCardMode && styles.blackSectionAddCard]}>
        {/* Ambient Subtle Violet Glow */}
        <View style={styles.ambientGlow} pointerEvents="none">
          <LinearGradient
            colors={['rgba(139, 92, 246, 0.16)', 'rgba(9, 9, 11, 0.98)']}
            style={styles.glowBlob}
            start={{ x: 0.5, y: 0.18 }}
            end={{ x: 0.5, y: 0.72 }}
          />
        </View>

        {/* Dedicated Notch Clearance (32px) */}
        <View style={styles.notchClearance} />

        {addCardMode ? (
          /* Add Card Header */
          <View style={styles.stageAddCardHeader}>
            <TouchableOpacity onPress={() => setAddCardMode(false)} style={styles.backBtn} activeOpacity={0.7}>
              <CikkaIcon name="ChevronLeft" size={18} color="#fff" />
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>
            <Text style={styles.stageHeaderTitle}>Link Credit Card</Text>
            <View style={styles.securityTag}>
              <View style={styles.securityDot} />
              <Text style={styles.securityTagText}>256-Bit SSL</Text>
            </View>
          </View>
        ) : (
          /* STAGE VIEW 0: HOME TOTAL DUES STAGE */
          <View style={styles.stageView0}>
            {/* Header: Greeting & Docked User Name + Top Right Actions */}
            <View style={styles.headerRow}>
              <View style={styles.greetingWrap}>
                <Text style={styles.greetingText}>{getGreeting()}</Text>
                <Text style={styles.userNameText}>{userName}</Text>
              </View>

              {/* Top Right Actions */}
              <View style={styles.topRightActions}>
                {/* 1. Notification Button */}
                <TouchableOpacity
                  style={styles.notifBtn}
                  onPress={() => setNotificationsVisible(true)}
                  activeOpacity={0.75}
                  accessibilityLabel="Notifications"
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </Svg>
                  {/* Purple Dot with ring */}
                  <View style={styles.purpleNotifDot} />
                </TouchableOpacity>

                {/* 2. Rewards Wallet Button */}
                <TouchableOpacity
                  style={styles.walletBtn}
                  onPress={() => onNavigate?.('rewards')}
                  activeOpacity={0.75}
                  accessibilityLabel="Rewards Wallet"
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="2" y="5" width="20" height="14" rx="3" />
                    <Line x1="2" y1="10" x2="22" y2="10" />
                    <Circle cx="16" cy="14" r="1.5" fill="rgba(255,255,255,0.85)" />
                  </Svg>
                </TouchableOpacity>

                {/* 3. Profile Avatar Button */}
                <TouchableOpacity
                  style={styles.profileAvatarBtn}
                  onPress={() => onNavigate?.('profile')}
                  activeOpacity={0.75}
                  accessibilityLabel="Profile"
                >
                  <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80' }}
                    style={styles.profileAvatarImg}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Total Dues Showcase Block */}
            <View style={styles.duesCardWrap}>
              {/* Line 1: Header + Due countdown */}
              <View style={styles.duesLine1}>
                <Text style={styles.duesLabel}>TOTAL DUES</Text>
                <View style={styles.dueCountdownRow}>
                  <View style={styles.purplePulseDot} />
                  <Text style={styles.dueCountdownText}>Due in 4 days · 19 Sep</Text>
                </View>
              </View>

              {/* Line 2: Amount + Linked Cards */}
              <View style={styles.duesLine2}>
                <View style={styles.amountWrap}>
                  <Text style={styles.duesAmount}>
                    ₹48,250<Text style={styles.duesAmountDecimal}>.00</Text>
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setAddCardMode(true)} activeOpacity={0.75}>
                  <Text style={styles.linkedCardsLink}>Linked Cards</Text>
                </TouchableOpacity>
              </View>

              {/* Line 3: Pay Now, Schedule and Cards */}
              <View style={styles.actionPillsRow}>
                {/* 1. Pay Now (Primary Solid White CTA) */}
                <TouchableOpacity
                  style={styles.payNowBtn}
                  activeOpacity={0.88}
                  onPress={() => onNavigate?.('payment-processing', { amount: '₹48,250.00' })}
                >
                  <Text style={styles.payNowBtnText}>Pay Now</Text>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Line x1="5" y1="12" x2="19" y2="12" />
                    <Polyline points="12 5 19 12 12 19" />
                  </Svg>
                </TouchableOpacity>

                {/* 2. Schedule */}
                <TouchableOpacity
                  style={styles.scheduleBtn}
                  activeOpacity={0.85}
                  onPress={() => setAutoPayModalVisible(true)}
                >
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="3" y="4" width="18" height="18" rx="2" />
                    <Line x1="16" y1="2" x2="16" y2="6" />
                    <Line x1="8" y1="2" x2="8" y2="6" />
                    <Line x1="3" y1="10" x2="21" y2="10" />
                  </Svg>
                  <Text style={styles.scheduleBtnText}>Schedule</Text>
                </TouchableOpacity>

                {/* 3. Cards */}
                <TouchableOpacity
                  style={styles.cardsBtn}
                  activeOpacity={0.85}
                  onPress={() => setAddCardMode(true)}
                >
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="2" y="7" width="18" height="13" rx="2.5" />
                    <Path d="M6 4h14a2 2 0 0 1 2 2v10" />
                    <Line x1="2" y1="12" x2="20" y2="12" />
                  </Svg>
                  <Text style={styles.cardsBtnText}>Cards</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* ── LOWER WHITE SHEET (#home-white-sheet from reference HTML) ── */}
      <View style={[styles.whiteSheet, addCardMode && styles.whiteSheetAddCard]}>
        {addCardMode ? (
          <AddCardStage
            onBack={() => setAddCardMode(false)}
            onSuccess={() => {
              setAddCardMode(false);
              onNavigate?.('pay');
            }}
          />
        ) : (
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Section Heading: EXPLORE */}
            <View style={styles.sectionHeadingRow}>
              <Text style={styles.sectionHeadingText}>EXPLORE</Text>
            </View>

            {/* 3 Service Rows Stack */}
            <View style={styles.serviceStack}>
              {/* 1. Cikka Pay */}
              <TouchableOpacity
                style={styles.serviceRow}
                activeOpacity={0.85}
                onPress={() => onNavigate?.('pay')}
              >
                <View style={styles.serviceLeft}>
                  <View style={styles.serviceIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                      <Rect x="2" y="5" width="20" height="14" rx="3" />
                      <Line x1="2" y1="10" x2="22" y2="10" />
                      <Circle cx="6.5" cy="14.5" r="1.5" fill="#7c3aed" />
                      <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" strokeDasharray="1 1" />
                      <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" />
                    </Svg>
                  </View>
                  <View style={styles.serviceTextWrap}>
                    <Text style={styles.serviceTitle}>Cikka Pay</Text>
                    <Text style={styles.serviceSub}>Pay bills &amp; earn rewards</Text>
                  </View>
                </View>
                <View style={styles.chevronCircle}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#737373" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="9 18 15 12 9 6" />
                  </Svg>
                </View>
              </TouchableOpacity>

              {/* 2. Cikka Mall */}
              <TouchableOpacity
                style={styles.serviceRow}
                activeOpacity={0.85}
                onPress={() => onNavigate?.('mall')}
              >
                <View style={styles.serviceLeft}>
                  <View style={styles.serviceIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#db2777" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M6 8h12l1.5 12H4.5L6 8z" />
                      <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
                      <Circle cx="12" cy="14" r="1.5" fill="#db2777" />
                    </Svg>
                  </View>
                  <View style={styles.serviceTextWrap}>
                    <Text style={styles.serviceTitle}>Cikka Mall</Text>
                    <Text style={styles.serviceSub}>Exclusive deals for you</Text>
                  </View>
                </View>
                <View style={styles.chevronCircle}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#737373" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="9 18 15 12 9 6" />
                  </Svg>
                </View>
              </TouchableOpacity>

              {/* 3. Reward Store */}
              <TouchableOpacity
                style={styles.serviceRow}
                activeOpacity={0.85}
                onPress={() => onNavigate?.('rewards')}
              >
                <View style={styles.serviceLeft}>
                  <View style={styles.serviceIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="20 12 20 22 4 22 4 12" />
                      <Rect x="2" y="7" width="20" height="5" />
                      <Line x1="12" y1="22" x2="12" y2="7" />
                      <Path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                      <Path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                    </Svg>
                  </View>
                  <View style={styles.serviceTextWrap}>
                    <Text style={styles.serviceTitle}>Reward Store</Text>
                    <Text style={styles.serviceSub}>Redeem your CI points</Text>
                  </View>
                </View>
                <View style={styles.chevronCircle}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#737373" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="9 18 15 12 9 6" />
                  </Svg>
                </View>
              </TouchableOpacity>
            </View>

            {/* Dedicated Add New Card CTA Button */}
            <TouchableOpacity
              style={styles.addCardBtn}
              onPress={() => setAddCardMode(true)}
              activeOpacity={0.88}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="12" y1="5" x2="12" y2="19" />
                <Line x1="5" y1="12" x2="19" y2="12" />
              </Svg>
              <Text style={styles.addCardBtnText}>Add New Card</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>

      {/* Floating Bottom Navigation Bar (if rendered directly) */}
      {showBottomNav && (
        <FloatingBottomNav
          activeTab={0}
          onTabPress={(idx) => {
            if (idx === 1) onNavigate?.('pay');
            if (idx === 2) onNavigate?.('mall');
            if (idx === 3) onNavigate?.('rewards');
          }}
          onActionSelect={handleActionSelect}
        />
      )}

      {/* ── NOTIFICATIONS MODAL DRAWER ── */}
      <Modal
        visible={notificationsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNotificationsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.modalSheetTitle}>Notifications</Text>
                <View style={styles.newBadge}>
                  <Text style={styles.newBadgeText}>2 New</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setNotificationsVisible(false)}
                style={styles.modalCloseBtn}
              >
                <CikkaIcon name="X" size={16} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
              {/* Notif 1 */}
              <View style={styles.notifItem}>
                <View style={[styles.notifIconBox, { backgroundColor: '#ede9fe' }]}>
                  <CikkaIcon name="CreditCard" size={18} color="#7c3aed" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.notifTitle}>Upcoming Bill Due</Text>
                    <Text style={styles.notifTime}>10m ago</Text>
                  </View>
                  <Text style={styles.notifDesc}>
                    HDFC Regalia bill of ₹48,250.00 is due in 4 days (19 Sep). Pay today to unlock 450 CI coins.
                  </Text>
                </View>
              </View>

              {/* Notif 2 */}
              <View style={styles.notifItem}>
                <View style={[styles.notifIconBox, { backgroundColor: '#fef3c7' }]}>
                  <CikkaIcon name="Sparkles" size={18} color="#d97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.notifTitle}>1,250 CI Coins Credited</Text>
                    <Text style={styles.notifTime}>2h ago</Text>
                  </View>
                  <Text style={styles.notifDesc}>
                    Your rewards from the recent luxury dining transaction have been credited to your wallet.
                  </Text>
                </View>
              </View>

              {/* Notif 3 */}
              <View style={styles.notifItem}>
                <View style={[styles.notifIconBox, { backgroundColor: '#ecfdf5' }]}>
                  <CikkaIcon name="ShieldCheck" size={18} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.notifTitle}>Security Verified</Text>
                    <Text style={styles.notifTime}>Yesterday</Text>
                  </View>
                  <Text style={styles.notifDesc}>
                    256-bit bank encrypted card verification channel is active and protected.
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* AutoPay Schedule Modal */}
      <AutoPayScheduleModal
        visible={autoPayModalVisible}
        onClose={() => setAutoPayModalVisible(false)}
        onSuccess={(details) => {
          setAutoPayModalVisible(false);
          setAutoPaySuccessDetails(details);
          setAutoPaySuccessModalVisible(true);
        }}
      />

      {/* AutoPay Success Modal */}
      <AutoPaySuccessModal
        visible={autoPaySuccessModalVisible}
        onClose={() => setAutoPaySuccessModalVisible(false)}
        details={autoPaySuccessDetails}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
  },
  /* ── TOP BLACK SECTION ── */
  blackSection: {
    width: '100%',
    height: SCREEN_HEIGHT * 0.38,
    minHeight: 285,
    backgroundColor: '#09090b',
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 12,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  blackSectionAddCard: {
    height: SCREEN_HEIGHT * 0.40,
  },
  ambientGlow: {
    position: 'absolute',
    top: -40,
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
  notchClearance: {
    width: '100%',
    height: Platform.OS === 'ios' ? 44 : 32,
  },
  stageView0: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  greetingWrap: {
    alignItems: 'flex-start',
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 2,
  },
  userNameText: {
    fontSize: 26,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.4,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  purpleNotifDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#c084fc',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4,
  },
  walletBtn: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  /* Dues Card */
  duesCardWrap: {
    width: '100%',
    paddingBottom: 2,
  },
  duesLine1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  duesLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1,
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
    shadowRadius: 6,
    elevation: 4,
  },
  dueCountdownText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#ddd6fe',
  },
  duesLine2: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  amountWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  duesAmount: {
    fontSize: 34,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  duesAmountDecimal: {
    fontSize: 20,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  linkedCardsLink: {
    fontSize: 12.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  /* Line 3: Action Pills */
  actionPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  payNowBtn: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  payNowBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#000000',
  },
  scheduleBtn: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  scheduleBtnText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#ffffff',
  },
  cardsBtn: {
    flex: 1,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardsBtnText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#ffffff',
  },
  /* Add Card Header */
  stageAddCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingTop: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backBtnText: {
    fontSize: 12.5,
    color: '#cccccc',
    fontWeight: '600',
  },
  stageHeaderTitle: {
    fontSize: 14,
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
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -16 },
    shadowOpacity: 0.35,
    shadowRadius: 36,
    elevation: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.03)',
  },
  whiteSheetAddCard: {
    flex: 1,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 110,
  },
  sectionHeadingRow: {
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeadingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#a3a3a3',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  serviceStack: {
    gap: 10,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 20,
    backgroundColor: '#dbe0e8',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.09)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  serviceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  serviceIconBox: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  serviceTextWrap: {
    flexDirection: 'column',
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#09090b',
    letterSpacing: -0.2,
  },
  serviceSub: {
    fontSize: 11.5,
    color: '#525252',
    marginTop: 2,
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCardBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    backgroundColor: '#252430',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 4,
  },
  addCardBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#ffffff',
  },
  /* ── NOTIFICATIONS MODAL ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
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
