import { CikkaIcon } from '@/components/CikkaComponents';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { BlurView } from 'expo-blur';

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
  const router = useRouter();

  // Schedule modal state
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [scheduleAmount, setScheduleAmount] = useState('33090');
  const [scheduleDate, setScheduleDate] = useState(formatDate(new Date(Date.now() + 3 * 86400000)));
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const sheetAnim = useRef(new Animated.Value(400)).current;

  // Pay Sheet state
  const [paySheetVisible, setPaySheetVisible] = useState(false);
  const [amountMode, setAmountMode] = useState<'total' | 'min' | 'custom'>('total');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedUpi, setSelectedUpi] = useState('gpay');
  const paySheetAnim = useRef(new Animated.Value(600)).current;

  const handleProfilePress = () => {
    if (onNavigate) {
      onNavigate('profile');
    } else {
      try {
        router.push('/(main)/profile' as any);
      } catch (err) {
        // Ignored if already navigated
      }
    }
  };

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

  const openPaySheet = () => {
    setAmountMode('total');
    setSelectedUpi('gpay');
    setPaySheetVisible(true);
    Animated.spring(paySheetAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
  };

  const closePaySheet = () => {
    Animated.timing(paySheetAnim, { toValue: 600, duration: 280, useNativeDriver: true }).start(() => setPaySheetVisible(false));
  };

  const handleTapToSecurePay = () => {
    closePaySheet();
    setTimeout(() => {
      onNavigate?.('payment-processing', {
        amount: amountMode === 'total' ? '₹33,090' : amountMode === 'min' ? '₹1,245' : 'Custom',
        bank: 'HDFC Regalia',
      });
    }, 350);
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
          <TouchableOpacity style={styles.topLeft} onPress={handleProfilePress} activeOpacity={0.7}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.userName}>Sujal</Text>
          </TouchableOpacity>
          <View style={styles.topRight}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('notifications')} activeOpacity={0.8}>
              <CikkaIcon name="Bell" color="rgba(255,255,255,0.6)" size={19} />
              <View style={styles.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => onNavigate?.('wallet')} activeOpacity={0.8}>
              <CikkaIcon name="Wallet" color="rgba(255,255,255,0.6)" size={19} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarBtn} onPress={handleProfilePress} activeOpacity={0.7}>
              <Image
                source={{ uri: 'https://ui-avatars.com/api/?name=Sujal+P&background=7C3AED&color=fff&bold=true' }}
                style={styles.avatarImg}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── CASHBACK + POINTS PILLS ── */}
        <View style={styles.pillsRow}>
          <TouchableOpacity style={styles.pill} activeOpacity={0.8} onPress={() => onNavigate?.('wallet')}>
            <CikkaIcon name="Wallet" color="#34D399" size={16} />
            <Text style={styles.pillLabel}>Cashback</Text>
            <Text style={styles.pillValue}>₹12,450</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.pill} activeOpacity={0.8} onPress={() => onNavigate?.('rewards')}>
            <CikkaIcon name="Sparkles" color="#A78BFA" size={16} />
            <Text style={styles.pillLabel}>Points</Text>
            <Text style={styles.pillValue}>100,000</Text>
          </TouchableOpacity>
        </View>

        {/* ── TOTAL DUE HERO CARD ── */}
        <View style={styles.dueCard}>
          {/* Subtle top-left decorative radial purple glow overlay */}
          <LinearGradient
            colors={['rgba(124, 58, 237, 0.12)', 'rgba(124, 58, 237, 0.04)', 'transparent']}
            locations={[0, 0.4, 0.85]}
            style={styles.dueCardGlowTopLeft}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
          />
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
              onPress={openPaySheet}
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
            {/* Cikka Pay */}
            <TouchableOpacity style={styles.exploreRow} activeOpacity={0.8} onPress={() => onNavigate?.('pay')}>
              {/* Minimal soft fade glow overlay */}
              <LinearGradient
                colors={['rgba(124, 58, 237, 0.08)', 'rgba(124, 58, 237, 0.02)', 'transparent']}
                locations={[0, 0.5, 1]}
                start={{ x: 0.8, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.exploreCardGlowTopRight}
              />
              <View style={styles.exploreLeft}>
                <LinearGradient
                  colors={['#7c3aed', '#5b21b6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.exploreIcon}
                >
                  <CikkaIcon name="CreditCard" color="#fff" size={22} />
                </LinearGradient>
                <View>
                  <Text style={styles.exploreTitle}>Cikka Pay</Text>
                  <Text style={styles.exploreSub}>Pay bills & earn rewards</Text>
                </View>
              </View>
              <CikkaIcon name="MoveRight" color="rgba(255,255,255,0.55)" size={20} style={styles.exploreArrow} />
            </TouchableOpacity>

            {/* Cikka Mall */}
            <TouchableOpacity style={styles.exploreRow} activeOpacity={0.8} onPress={() => onNavigate?.('mall')}>
              {/* Minimal soft fade glow overlay */}
              <LinearGradient
                colors={['rgba(236, 72, 153, 0.08)', 'rgba(236, 72, 153, 0.02)', 'transparent']}
                locations={[0, 0.5, 1]}
                start={{ x: 0.8, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.exploreCardGlowTopRight}
              />
              <View style={styles.exploreLeft}>
                <LinearGradient
                  colors={['#ec4899', '#9d174d']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.exploreIcon}
                >
                  <CikkaIcon name="ShoppingBag" color="#fff" size={22} />
                </LinearGradient>
                <View>
                  <Text style={styles.exploreTitle}>Cikka Mall</Text>
                  <Text style={styles.exploreSub}>Exclusive deals for you</Text>
                </View>
              </View>
              <CikkaIcon name="MoveRight" color="rgba(255,255,255,0.55)" size={20} style={styles.exploreArrow} />
            </TouchableOpacity>

            {/* Rewards Store */}
            <TouchableOpacity style={styles.exploreRow} activeOpacity={0.8} onPress={() => onNavigate?.('rewards')}>
              {/* Minimal soft fade glow overlay */}
              <LinearGradient
                colors={['rgba(245, 158, 11, 0.07)', 'rgba(245, 158, 11, 0.02)', 'transparent']}
                locations={[0, 0.5, 1]}
                start={{ x: 0.8, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.exploreCardGlowTopRight}
              />
              <View style={styles.exploreLeft}>
                <LinearGradient
                  colors={['#d97706', '#92400e']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.exploreIcon}
                >
                  <CikkaIcon name="Gift" color="#fff" size={22} />
                </LinearGradient>
                <View>
                  <Text style={styles.exploreTitle}>Rewards Store</Text>
                  <Text style={styles.exploreSub}>Redeem your CI points</Text>
                </View>
              </View>
              <CikkaIcon name="MoveRight" color="rgba(255,255,255,0.55)" size={20} style={styles.exploreArrow} />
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
      <Modal visible={scheduleVisible} transparent animationType="fade" statusBarTranslucent onRequestClose={closeSchedule}>
        <BlurView intensity={25} tint="default" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closeSchedule} />

        {!scheduleSuccess ? (
          /* ── Form sheet ── */
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
            style={{ flex: 1, justifyContent: 'flex-end' }}
            pointerEvents="box-none"
          >
            <Animated.View style={[styles.sheetContainer, { transform: [{ translateY: sheetAnim }] }]}>
              <LinearGradient
                colors={['#231C33', '#161222', '#0A0713']}
                locations={[0, 0.45, 1]}
                start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.sheetScrollContent}
              >
                {/* Handle bar */}
                <View style={styles.sheetHandle} />

                <View style={styles.sheetHeaderRow}>
                  <View style={styles.sheetIconWrap}>
                    <CikkaIcon name="Calendar" color="#C4B5FD" size={20} />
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
                <TouchableOpacity
                  style={styles.sheetDateRow}
                  onPress={() => setShowDatePicker(!showDatePicker)}
                  activeOpacity={0.85}
                >
                  <TextInput
                    style={styles.sheetDateInput}
                    value={scheduleDate}
                    onChangeText={setScheduleDate}
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    editable={true}
                  />
                  <CikkaIcon name="Calendar" color="#8B5CF6" size={16} />
                </TouchableOpacity>

                {showDatePicker && (
                  <View style={styles.calCardContainer}>
                    {/* Calendar Header */}
                    <View style={styles.calHeaderRow}>
                      <TouchableOpacity style={styles.calMonthBtn} activeOpacity={0.7}>
                        <Text style={styles.calMonthText}>August, 2026</Text>
                        <CikkaIcon name="ChevronDown" size={14} color="#fff" />
                      </TouchableOpacity>
                      <View style={styles.calArrowGroup}>
                        <TouchableOpacity activeOpacity={0.7} style={styles.calArrowBtn}>
                          <CikkaIcon name="ArrowUp" size={16} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity activeOpacity={0.7} style={styles.calArrowBtn}>
                          <CikkaIcon name="ArrowDown" size={16} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Days of week header */}
                    <View style={styles.calDaysHeader}>
                      {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day, idx) => (
                        <Text key={idx} style={styles.calDayHeadText}>{day}</Text>
                      ))}
                    </View>

                    {/* Month Grid matching August 2026 screenshot */}
                    <View style={styles.calGrid}>
                      {[
                        [
                          { d: 27, cur: false }, { d: 28, cur: false }, { d: 29, cur: false },
                          { d: 30, cur: false }, { d: 31, cur: false }, { d: 1, cur: true }, { d: 2, cur: true }
                        ],
                        [
                          { d: 3, cur: true }, { d: 4, cur: true }, { d: 5, cur: true },
                          { d: 6, cur: true }, { d: 7, cur: true }, { d: 8, cur: true }, { d: 9, cur: true }
                        ],
                        [
                          { d: 10, cur: true }, { d: 11, cur: true }, { d: 12, cur: true },
                          { d: 13, cur: true }, { d: 14, cur: true }, { d: 15, cur: true }, { d: 16, cur: true }
                        ],
                        [
                          { d: 17, cur: true }, { d: 18, cur: true }, { d: 19, cur: true },
                          { d: 20, cur: true }, { d: 21, cur: true }, { d: 22, cur: true }, { d: 23, cur: true }
                        ],
                        [
                          { d: 24, cur: true }, { d: 25, cur: true, isToday: true }, { d: 26, cur: true },
                          { d: 27, cur: true }, { d: 28, cur: true, isSelected: true }, { d: 29, cur: true }, { d: 30, cur: true }
                        ],
                        [
                          { d: 31, cur: true }, { d: 1, cur: false }, { d: 2, cur: false },
                          { d: 3, cur: false }, { d: 4, cur: false }, { d: 5, cur: false }, { d: 6, cur: false }
                        ],
                      ].map((week, wIdx) => (
                        <View key={wIdx} style={styles.calWeekRow}>
                          {week.map((item, dIdx) => {
                            const dd = String(item.d).padStart(2, '0');
                            const formattedDate = `${dd}-08-2026`;
                            const isSelected = item.cur && scheduleDate === formattedDate;
                            const isToday = item.isToday;
                            return (
                              <TouchableOpacity
                                key={dIdx}
                                style={[
                                  styles.calCell,
                                  isToday && !isSelected && styles.calCellToday,
                                  isSelected && styles.calCellSelected,
                                ]}
                                onPress={() => {
                                  if (item.cur) {
                                    setScheduleDate(formattedDate);
                                    setShowDatePicker(false);
                                  }
                                }}
                                activeOpacity={0.8}
                              >
                                <Text
                                  style={[
                                    styles.calCellText,
                                    !item.cur && styles.calCellDimText,
                                    isSelected && styles.calCellSelectedText,
                                  ]}
                                >
                                  {item.d}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ))}
                    </View>

                    {/* Footer links */}
                    <View style={styles.calFooterRow}>
                      <TouchableOpacity
                        onPress={() => {
                          setScheduleDate('');
                          setShowDatePicker(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.calFooterLink}>Clear</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          setScheduleDate('25-08-2026');
                          setShowDatePicker(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.calFooterLink}>Today</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <TouchableOpacity style={styles.sheetCTA} onPress={handleSetAutoPay} activeOpacity={0.85}>
                  <Text style={styles.sheetCTAText}>Set Auto Pay</Text>
                </TouchableOpacity>
              </ScrollView>
            </Animated.View>
          </KeyboardAvoidingView>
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

      {/* ── PAYMENT BOTTOM SHEET ── */}
      <Modal visible={paySheetVisible} transparent animationType="none" statusBarTranslucent onRequestClose={closePaySheet}>
        <BlurView intensity={25} tint="default" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closePaySheet} />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          style={{ flex: 1, justifyContent: 'flex-end' }}
          pointerEvents="box-none"
        >
          <Animated.View style={[styles.sheetBottom, { transform: [{ translateY: paySheetAnim }] }]}>
            <LinearGradient
              colors={['#231C33', '#161222', '#0A0713']}
              locations={[0, 0.45, 1]}
              start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 24, paddingBottom: 32 }}
            >
              <View style={styles.sheetHandleBottom} />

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
                    ₹33,090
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
                    ₹1,245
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

              <TouchableOpacity style={styles.tapPayBtn} onPress={handleTapToSecurePay} activeOpacity={0.85}>
                <CikkaIcon name="Lock" color="#09070C" size={18} />
                <Text style={styles.tapPayBtnText}>Tap to Secure Pay</Text>
              </TouchableOpacity>
              <Text style={styles.tapPayFooter}>🔒 Secure UPI Payments via Trusted Apps</Text>
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070c' },
  scroll: { flex: 1, backgroundColor: '#09070c' },
  scrollContent: { paddingBottom: 170 },

  /* Top bar */
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 0, marginBottom: 18,
  },
  topLeft: {},
  greeting: { fontSize: 13.5, color: 'rgba(255,255,255,0.48)', marginBottom: 2 },
  userName: { fontSize: 26, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  topRight: { flexDirection: 'row', gap: 9 },
  iconBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute', top: 9, right: 10,
    width: 6, height: 6, borderRadius: 3, backgroundColor: '#7C3AED',
  },
  avatarBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(124,58,237,0.15)',
    borderWidth: 1.5, borderColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#A78BFA', fontSize: 13, fontWeight: '800' },

  /* Pills */
  pillsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 20 },
  pill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#120B1E', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 20, paddingVertical: 11, paddingHorizontal: 14,
  },
  pillLabel: { fontSize: 12.5, color: 'rgba(255, 255, 255, 0.85)', fontWeight: '600' },
  pillValue: { fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' },

  /* Due card */
  dueCard: {
    marginHorizontal: 20, marginBottom: 24,
    padding: 22, paddingBottom: 22,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 24, overflow: 'hidden', gap: 22,
  },
  dueCardGlowTopLeft: {
    position: 'absolute',
    top: -50,
    left: -50,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  dueTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', zIndex: 2 },
  dueLeft: { flex: 1 },
  dueUrgencyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  dueRedDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#EF4444', marginRight: 7 },
  dueUrgencyText: { fontSize: 13, fontWeight: '800', color: '#EF4444', textTransform: 'uppercase', letterSpacing: 0.6 },
  dueTotalLabel: {
    fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.38)',
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6,
  },
  dueTotalAmount: { fontSize: 36, fontWeight: '800', color: '#fff', letterSpacing: -1, lineHeight: 40 },

  /* Stacked cards */
  stackedCards: { width: 96, height: 68, position: 'relative', flexShrink: 0 },
  stackCard: { position: 'absolute', borderRadius: 12 },
  stackCard3: { top: 18, right: 8, width: 78, height: 50, backgroundColor: '#1E1040', opacity: 0.3, transform: [{ rotate: '-5deg' }] },
  stackCard2: { top: 9, right: 0, width: 84, height: 52, backgroundColor: '#2D1B69', opacity: 0.5, transform: [{ rotate: '7deg' }] },
  stackCard1: { top: 0, right: 4, width: 86, height: 54, backgroundColor: '#7C3AED', overflow: 'hidden' },
  stackCardGlow: { position: 'absolute', top: -10, right: -10, width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.08)' },
  stackCardInner: { flex: 1, padding: 8, justifyContent: 'flex-end' },
  stackCardNum: { fontSize: 8, fontWeight: '600', color: 'rgba(255,255,255,0.85)', letterSpacing: 1 },

  /* Action row */
  dueActionRow: { flexDirection: 'row', gap: 12, zIndex: 2 },
  payNowBtn: {
    flex: 1, height: 50, borderRadius: 14, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  payNowText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  scheduleBtn: {
    flex: 1, height: 50, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  scheduleBtnText: { color: 'rgba(255,255,255,0.85)', fontSize: 16, fontWeight: '600' },

  /* Explore */
  exploreSection: { paddingHorizontal: 20 },
  exploreSectionLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.32)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14 },
  exploreList: { gap: 12 },
  exploreRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 22, paddingHorizontal: 18,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18, overflow: 'hidden', position: 'relative', minHeight: 94,
  },
  exploreCardGlowTopRight: {
    position: 'absolute',
    top: -10,
    right: -10,
    bottom: -10,
    width: 80,
    borderRadius: 40,
  },
  exploreLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, zIndex: 1 },
  exploreIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' },
  exploreTitle: { fontSize: 16.5, fontWeight: '700', color: '#fff', marginBottom: 3 },
  exploreSub: { fontSize: 12.5, color: 'rgba(255,255,255,0.45)' },
  exploreArrow: { position: 'relative', zIndex: 1 },

  /* Add card pinned */
  addCardPinned: {
    position: 'absolute', bottom: 85, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12,
    backgroundColor: 'rgba(9, 7, 12, 0.95)',
  },
  addCardBtn: {
    width: '100%', height: 56, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  addCardBtnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },

  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  sheetContainer: {
    width: '100%',
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    overflow: 'hidden', maxHeight: '85%',
    borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.6, shadowRadius: 24, elevation: 24,
  },
  sheetScrollContent: {
    paddingHorizontal: 22, paddingBottom: 28, paddingTop: 20,
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 20 },
  sheetHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 24 },
  sheetIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#352D4D',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: '#fff', marginBottom: 4, letterSpacing: -0.3 },
  sheetSub: { fontSize: 13, color: 'rgba(255, 255, 255, 0.6)' },
  sheetFieldLabel: {
    fontSize: 10, fontWeight: '700', color: 'rgba(255, 255, 255, 0.45)',
    textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8,
  },
  sheetInput: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#110D1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14, paddingHorizontal: 16, height: 52, marginBottom: 18,
  },
  sheetInputPrefix: { fontSize: 16, color: 'rgba(255,255,255,0.5)', fontWeight: '600', marginRight: 10 },
  sheetInputText: { flex: 1, fontSize: 16, color: '#fff', fontWeight: '700' },
  sheetDateRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#110D1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14, paddingHorizontal: 16, height: 52, marginBottom: 20,
  },
  sheetDateInput: { flex: 1, fontSize: 16, color: '#fff', fontWeight: '700' },

  calCardContainer: {
    position: 'absolute',
    bottom: 96,
    left: 22,
    width: 200,
    backgroundColor: '#1C152B',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.7,
    shadowRadius: 20,
    elevation: 30,
    zIndex: 9999,
  },
  calHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  calMonthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calMonthText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  calArrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calArrowBtn: {
    padding: 2,
  },

  calDaysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  calDayHeadText: {
    width: 21,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  calGrid: {
    gap: 4,
    marginBottom: 8,
  },
  calWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  calCell: {
    width: 21,
    height: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
  },
  calCellToday: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  calCellSelected: {
    backgroundColor: '#8B5CF6',
    borderRadius: 4,
  },
  calCellText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  calCellDimText: {
    color: 'rgba(255, 255, 255, 0.35)',
  },
  calCellSelectedText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  calFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  calFooterLink: {
    fontSize: 11,
    fontWeight: '700',
    color: '#60A5FA',
  },

  sheetCTA: {
    height: 54, borderRadius: 16, backgroundColor: '#8B5CF6',
    alignItems: 'center', justifyContent: 'center',
  },
  sheetCTAText: { fontSize: 16, fontWeight: '800', color: '#fff', letterSpacing: 0.2 },

  /* ── Centered Card Modal ── */
  centeredModalContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 28, zIndex: 100,
  },
  centeredCard: {
    width: '100%', maxWidth: 330,
    backgroundColor: 'rgba(26, 20, 42, 0.97)',
    borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.4)',
    borderRadius: 28, padding: 24, alignItems: 'center',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.45, shadowRadius: 35, elevation: 25,
  },
  centeredIconWrap: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: 'rgba(124, 58, 237, 0.2)',
    borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.4)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 12,
  },
  centeredTitle: {
    fontSize: 22, fontWeight: '800', color: '#fff',
    letterSpacing: -0.3, marginBottom: 20,
  },
  centeredInfoBox: {
    width: '100%', backgroundColor: 'rgba(10, 8, 20, 0.7)',
    borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.2)',
    borderRadius: 18, paddingVertical: 18, paddingHorizontal: 16,
    alignItems: 'center', marginBottom: 24,
  },
  centeredLabel: {
    fontSize: 10, color: 'rgba(167, 139, 250, 0.7)',
    textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: '700', marginBottom: 8,
  },
  centeredAmount: {
    fontSize: 34, fontWeight: '800', color: '#fff',
    letterSpacing: -0.8,
  },
  centeredDoneBtn: {
    width: '100%', height: 50, borderRadius: 14,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#fff', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 10,
  },
  centeredDoneBtnText: {
    fontSize: 15, fontWeight: '800', color: '#09070C',
  },

  /* Payment Sheet Styles */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  sheetBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    overflow: 'hidden',
    paddingHorizontal: 20, paddingBottom: 34, paddingTop: 14,
    borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.6, shadowRadius: 24, elevation: 24,
  },
  sheetHandleBottom: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 24 },
  sheetSectionLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.45)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12 },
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
  sheetUpiHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 },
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
