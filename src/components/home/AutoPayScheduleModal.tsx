import '@/utils/applyGlobalFont';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Dimensions,
  Platform,
  Animated,
  Easing,
  Image,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Circle, Path, Line, Polyline, Polygon } from 'react-native-svg';
import { CikkaIcon } from '../CikkaComponents';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const SCREEN_HEIGHT = Math.min(WIN_HEIGHT || 844, 900);
const FULL_HEIGHT = Math.max(WIN_HEIGHT || 844, Dimensions.get('screen').height || 900, 1000);

export interface AutoPayCard {
  id: number;
  name: string;
  last: string;
  dueAmount: string;
  minDue: string;
  dueDate: string;
  dueDay: number;
  dueMonthIdx: number;
  dueYear: number;
  bankType?: 'hdfc' | 'icici' | 'axis';
}

export interface AutoPaySuccessDetails {
  cardName: string;
  amount: string;
  date: string;
  source: string;
}

interface AutoPayScheduleModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (details: AutoPaySuccessDetails) => void;
  cards?: AutoPayCard[];
}

const DEFAULT_CARDS: AutoPayCard[] = [
  {
    id: 0,
    name: 'HDFC Regalia',
    last: '4821',
    dueAmount: '₹28,450.00',
    minDue: '₹2,500.00',
    dueDate: '28 Sep 2026',
    dueDay: 28,
    dueMonthIdx: 8,
    dueYear: 2026,
    bankType: 'hdfc',
  },
  {
    id: 1,
    name: 'ICICI Sapphiro',
    last: '9012',
    dueAmount: '₹14,200.00',
    minDue: '₹1,200.00',
    dueDate: '14 Oct 2026',
    dueDay: 14,
    dueMonthIdx: 9,
    dueYear: 2026,
    bankType: 'icici',
  },
  {
    id: 2,
    name: 'Axis Magnus',
    last: '3341',
    dueAmount: '₹8,900.00',
    minDue: '₹890.00',
    dueDate: '22 Oct 2026',
    dueDay: 22,
    dueMonthIdx: 9,
    dueYear: 2026,
    bankType: 'axis',
  },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SOURCES = [
  { id: 'upi-auto', name: 'UPI ...', sub: 'Primar...', full: 'UPI AutoPay Mandate', type: 'upi' },
  { id: 'icici-acc', name: 'ICICI...', sub: 'Acct •...', full: 'ICICI Bank Savings A/C', type: 'icici' },
  { id: 'axis-acc', name: 'Axis ...', sub: 'Acct •...', full: 'Axis Bank Savings A/C', type: 'axis' },
];

/* ── Bank Logos ── */
export const HdfcBankLogo = ({ size = 28 }: { size?: number }) => (
  <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22, overflow: 'hidden' }]}>
    <Image
      source={require('../../../assets/images/banks/hdfc.png')}
      style={{ width: size, height: size, borderRadius: size * 0.22 }}
      resizeMode="contain"
    />
  </View>
);

export const IciciBankLogo = ({ size = 26 }: { size?: number }) => (
  <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22, overflow: 'hidden' }]}>
    <Image
      source={require('../../../assets/images/banks/icici.png')}
      style={{ width: size, height: size, borderRadius: size * 0.22 }}
      resizeMode="contain"
    />
  </View>
);

export const AxisBankLogo = ({ size = 26 }: { size?: number }) => (
  <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size * 0.22, overflow: 'hidden' }]}>
    <Image
      source={require('../../../assets/images/banks/axis.png')}
      style={{ width: size, height: size, borderRadius: size * 0.22 }}
      resizeMode="contain"
    />
  </View>
);

export const UpiLogo = ({ size = 26 }: { size?: number }) => (
  <View style={[styles.bankLogoWrap, { width: size, height: size, borderRadius: size / 2, backgroundColor: '#e2e8f0' }]}>
    <Svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </Svg>
  </View>
);

export const AutoPayScheduleModal: React.FC<AutoPayScheduleModalProps> = ({
  visible,
  onClose,
  onSuccess,
  cards = DEFAULT_CARDS,
}) => {
  const activeCards = Array.isArray(cards) && cards.length > 0 ? cards : DEFAULT_CARDS;
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [cardDropdownOpen, setCardDropdownOpen] = useState(false);
  const [amountType, setAmountType] = useState<'total' | 'min' | 'custom'>('total');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedDay, setSelectedDay] = useState(24);
  const [monthIdx, setMonthIdx] = useState(8); // 8 = Sep
  const [year, setYear] = useState(2026);
  const [selectedSourceId, setSelectedSourceId] = useState('upi-auto');

  const currentCard = activeCards[selectedCardIdx] || activeCards[0] || DEFAULT_CARDS[0];

  useEffect(() => {
    if (selectedCardIdx >= activeCards.length) {
      setSelectedCardIdx(0);
    }
  }, [activeCards.length, selectedCardIdx]);

  const daysInMonth = useMemo(() => {
    return new Date(year, monthIdx + 1, 0).getDate();
  }, [year, monthIdx]);

  // Monday-first offset (0 = Monday, 6 = Sunday)
  const firstDayOffset = useMemo(() => {
    const day = new Date(year, monthIdx, 1).getDay();
    return day === 0 ? 6 : day - 1;
  }, [year, monthIdx]);

  const isAfterDueDate = useMemo(() => {
    const selectedDateObj = new Date(year, monthIdx, selectedDay);
    const cardDueYear = currentCard?.dueYear ?? 2026;
    const cardDueMonth = currentCard?.dueMonthIdx ?? 8;
    const cardDueDay = currentCard?.dueDay ?? 28;
    const dueDateObj = new Date(cardDueYear, cardDueMonth, cardDueDay);
    return selectedDateObj.getTime() > dueDateObj.getTime();
  }, [year, monthIdx, selectedDay, currentCard]);

  const daysDiff = useMemo(() => {
    const selectedDateObj = new Date(year, monthIdx, selectedDay);
    const cardDueYear = currentCard?.dueYear ?? 2026;
    const cardDueMonth = currentCard?.dueMonthIdx ?? 8;
    const cardDueDay = currentCard?.dueDay ?? 28;
    const dueDateObj = new Date(cardDueYear, cardDueMonth, cardDueDay);
    const diff = Math.round((selectedDateObj.getTime() - dueDateObj.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  }, [year, monthIdx, selectedDay, currentCard]);

  const handlePrevMonth = () => {
    if (monthIdx === 0) {
      setMonthIdx(11);
      setYear(year - 1);
    } else {
      setMonthIdx(monthIdx - 1);
    }
  };

  const handleNextMonth = () => {
    if (monthIdx === 11) {
      setMonthIdx(0);
      setYear(year + 1);
    } else {
      setMonthIdx(monthIdx + 1);
    }
  };

  const handleConfirm = () => {
    const cardDueAmount = currentCard?.dueAmount || '₹0.00';
    const cardMinDue = currentCard?.minDue || '₹0.00';
    const chosenAmount =
      amountType === 'total'
          ? cardDueAmount
          : amountType === 'min'
              ? cardMinDue
              : `₹${customAmount || '1,000'}.00`;

    const chosenDate = `${selectedDay} ${MONTH_NAMES[monthIdx].slice(0, 3)} ${year}`;
    const chosenSource = SOURCES.find((s) => s.id === selectedSourceId)?.full || 'UPI AutoPay Mandate';

    onSuccess({
      cardName: currentCard?.name || 'Cikka Card',
      amount: chosenAmount,
      date: chosenDate,
      source: chosenSource,
    });
  };

  const renderCardLogo = (bankType?: string, size = 28) => {
    if (bankType === 'icici') return <IciciBankLogo size={size} />;
    if (bankType === 'axis') return <AxisBankLogo size={size} />;
    return <HdfcBankLogo size={size} />;
  };

  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(visible);
  const isClosing = useRef(false);
  const blurAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      isClosing.current = false;
      setModalVisible(true);
      blurAnim.setValue(0);
      sheetAnim.setValue(0);
      Animated.parallel([
        Animated.timing(blurAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      setModalVisible(false);
    }
  }, [visible]);

  const handleDismiss = () => {
    if (isClosing.current) return;
    isClosing.current = true;
    Animated.parallel([
      Animated.timing(blurAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(sheetAnim, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosing.current = false;
      setModalVisible(false);
      onClose();
    });
  };

  const blurTranslateY = blurAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-FULL_HEIGHT, 0],
  });

  const blurOpacity = blurAnim.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.75, 1],
  });

  const sheetTranslateY = sheetAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  if (!modalVisible) return null;

  return (
    <Modal visible={modalVisible} transparent animationType="none" onRequestClose={handleDismiss}>
      <View style={styles.overlay}>
        {/* Blur Backdrop curtain rolling down from the top */}
        <Animated.View
          pointerEvents="box-none"
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateY: blurTranslateY }],
              opacity: blurOpacity,
            },
          ]}
        >
          <BlurView
            intensity={15}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(10, 8, 20, 0.32)' },
            ]}
          />
        </Animated.View>

        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleDismiss} />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 28),
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          {/* Drag Handle */}
          <View style={styles.dragHandle} />

          {/* Header Card Switcher */}
          <View style={styles.headerBar}>
            <TouchableOpacity
              style={styles.cardSelectBtn}
              activeOpacity={0.8}
              onPress={() => setCardDropdownOpen(!cardDropdownOpen)}
            >
              {renderCardLogo(currentCard?.bankType, 30)}
              <View style={styles.cardInfoCol}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardTitle}>
                    {(currentCard?.name || 'Cikka Card').split(' ')[0]} Bank •••• {(currentCard?.last || '0000').slice(0, 1)}...
                  </Text>
                  <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points={cardDropdownOpen ? "18 15 12 9 6 15" : "6 9 12 15 18 9"} />
                  </Svg>
                </View>
                <Text style={styles.cardSubtitle} numberOfLines={1}>
                  Due Date: {currentCard?.dueDate || '28 Oct 2026'} • ...
                </Text>
              </View>
              <View style={styles.switchBadge}>
                <Text style={styles.switchBadgeText}>SWITCH</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={handleDismiss}>
              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Dropdown Card Picker */}
          {cardDropdownOpen && (
            <View style={styles.dropdownContainer}>
              <Text style={styles.dropdownHeader}>SLIDE &amp; SELECT CARD</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll}>
                  {
                    activeCards.map((c, idx) => (
                      <TouchableOpacity
                        key={c.id ?? idx}
                        style={[
                          styles.cardPillItem,
                          idx === selectedCardIdx && styles.cardPillItemActive,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                          setSelectedCardIdx(idx);
                          setCardDropdownOpen(false);
                        }}
                      >
                        {renderCardLogo(c.bankType, 24)}
                        <View>
                          <Text style={styles.cardPillTitle}>{c.name} •••• {c.last}</Text>
                          <Text style={styles.cardPillDue}>{c.dueAmount}</Text>
                        </View>
                      </TouchableOpacity>
                    ))
                  }
              </ScrollView>
            </View>
          )}

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false} bounces={false}>
            {/* 1. SELECT PAYMENT AMOUNT */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>1. SELECT PAYMENT AMOUNT</Text>
              <View style={styles.amountGrid}>
                {/* Total Dues */}
                <TouchableOpacity
                  style={[styles.amountChip, amountType === 'total' && styles.amountChipActive]}
                  activeOpacity={0.7}
                  onPress={() => setAmountType('total')}
                >
                  <Text style={[styles.amountChipTag, amountType === 'total' && styles.amountChipTagActive]}>
                    TOTAL DUES
                  </Text>
                  <Text style={[styles.amountChipVal, amountType === 'total' && styles.amountChipValActive]}>
                    {(currentCard?.dueAmount || '₹0.00').slice(0, 8)}...
                  </Text>
                </TouchableOpacity>

                {/* Minimum */}
                <TouchableOpacity
                  style={[styles.amountChip, amountType === 'min' && styles.amountChipActive]}
                  activeOpacity={0.7}
                  onPress={() => setAmountType('min')}
                >
                  <Text style={[styles.amountChipTag, amountType === 'min' && styles.amountChipTagActive]}>
                    MINIMUM
                  </Text>
                  <Text style={[styles.amountChipVal, amountType === 'min' && styles.amountChipValActive]}>
                    {currentCard?.minDue || '₹0.00'}
                  </Text>
                </TouchableOpacity>

                {/* Custom */}
                <TouchableOpacity
                  style={[styles.amountChip, amountType === 'custom' && styles.amountChipActive]}
                  activeOpacity={0.7}
                  onPress={() => setAmountType('custom')}
                >
                  <Text style={[styles.amountChipTag, amountType === 'custom' && styles.amountChipTagActive]}>
                    CUSTOM
                  </Text>
                  <Text style={[styles.amountChipVal, amountType === 'custom' && styles.amountChipValActive]}>
                    Specify ₹
                  </Text>
                </TouchableOpacity>
              </View>

              {amountType === 'custom' && (
                <View style={styles.customInputWrap}>
                  <Text style={styles.currencyPrefix}>₹</Text>
                  <TextInput
                    style={styles.customInput}
                    keyboardType="numeric"
                    placeholder="Enter custom amount"
                    placeholderTextColor="#94a3b8"
                    value={customAmount}
                    onChangeText={setCustomAmount}
                  />
                </View>
              )}
            </View>

            {/* 2. SELECT AUTOPAY DATE */}
            <View style={styles.section}>
              <View style={styles.calendarHeaderRow}>
                <Text style={styles.sectionLabel}>2. SELECT AUTOPAY DATE</Text>
                <View style={styles.monthControls}>
                  <TouchableOpacity onPress={handlePrevMonth} style={styles.monthNavBtn}>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="15 18 9 12 15 6" />
                    </Svg>
                  </TouchableOpacity>
                  <Text style={styles.monthLabel}>
                    {MONTH_NAMES[monthIdx]} {year}
                  </Text>
                  <TouchableOpacity onPress={handleNextMonth} style={styles.monthNavBtn}>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                      <Polyline points="9 18 15 12 9 6" />
                    </Svg>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.calendarBox}>
                {/* Day of Week Headers */}
                <View style={styles.dayNamesRow}>
                  {['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map((d) => (
                    <Text key={d} style={styles.dayNameText}>{d}</Text>
                  ))}
                </View>

                {/* Day Grid */}
                <View style={styles.daysGrid}>
                  {Array.from({ length: firstDayOffset }).map((_, i) => (
                    <View key={`empty-${i}`} style={styles.dayCellEmpty} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const isSelected = selectedDay === day;
                    const isDueDay = currentCard?.dueDay === day && currentCard?.dueMonthIdx === monthIdx;
                    const isPast = day <= 20;

                    return (
                      <TouchableOpacity
                        key={`day-${day}`}
                        style={[
                          styles.dayCell,
                          isSelected && styles.dayCellSelected,
                        ]}
                        activeOpacity={0.7}
                        onPress={() => setSelectedDay(day)}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isPast && styles.dayTextPast,
                            !isPast && styles.dayTextActive,
                            isDueDay && styles.dayTextDue,
                            isSelected && styles.dayTextSelected,
                          ]}
                        >
                          {day}
                        </Text>
                        {isDueDay && <View style={styles.dueDot} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* 3. SELECT PAYMENT SOURCE (AUTOPAY PRIORITY) */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>3. SELECT PAYMENT SOURCE (AUTOPAY PRIORITY)</Text>
              <View style={styles.sourcesRow}>
                {SOURCES.map((s) => {
                  const isSelected = selectedSourceId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.sourceCardItem, isSelected && styles.sourceCardItemActive]}
                      activeOpacity={0.75}
                      onPress={() => setSelectedSourceId(s.id)}
                    >
                      {s.type === 'upi' && <UpiLogo size={26} />}
                      {s.type === 'icici' && <IciciBankLogo size={26} />}
                      {s.type === 'axis' && <AxisBankLogo size={26} />}
                      <View style={styles.sourceTextCol}>
                        <Text style={[styles.sourceName, isSelected && styles.sourceNameActive]} numberOfLines={1}>
                          {s.name}
                        </Text>
                        <Text style={styles.sourceSub} numberOfLines={1}>{s.sub}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Scheduled Confirmation / Caution Banner */}
            {isAfterDueDate ? (
              <View style={styles.cautionBanner}>
                <View style={styles.cautionHeader}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <Line x1="12" y1="9" x2="12" y2="13" />
                    <Line x1="12" y1="17" x2="12.01" y2="17" />
                  </Svg>
                  <Text style={styles.cautionTitle}>Caution: Scheduled After Due Date</Text>
                </View>
                <Text style={styles.cautionText}>
                  Your selected date ({selectedDay} {MONTH_NAMES[monthIdx].slice(0, 3)}) is <Text style={{ fontWeight: '800', color: '#b45309' }}>{daysDiff} day{daysDiff > 1 ? 's' : ''} after the bill due date ({currentCard?.dueDate || '28 Oct 2026'})</Text>. Late payment charges or interest fees may be levied by your bank.
                </Text>
              </View>
            ) : (
              <View style={styles.scheduleSummaryBanner}>
                <View style={styles.safeScheduledHeader}>
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <Polyline points="22 4 12 14.01 9 11.01" />
                  </Svg>
                  <Text style={styles.scheduleSummaryText}>
                    Scheduled for <Text style={styles.scheduleSummaryBold}>{selectedDay} {MONTH_NAMES[monthIdx].slice(0, 3)} {year}</Text> ({Math.abs(daysDiff) === 0 ? 'On Due Date' : `${Math.abs(daysDiff)} days before Due Date`})
                  </Text>
                </View>
              </View>
            )}

            {/* Confirm CTA Button */}
            <TouchableOpacity
              style={[styles.confirmBtn, selectedSourceId ? styles.confirmBtnActive : styles.confirmBtnDisabled]}
              activeOpacity={0.85}
              onPress={handleConfirm}
            >
              <Text style={[styles.confirmBtnText, selectedSourceId ? styles.confirmBtnTextActive : styles.confirmBtnTextDisabled]}>
                {selectedSourceId ? 'Schedule AutoPay' : 'Select Priority Source to Schedule'}
              </Text>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={selectedSourceId ? "#ffffff" : "#8a99ad"} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="5" y1="12" x2="19" y2="12" />
                <Polyline points="12 5 19 12 12 19" />
              </Svg>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

/* ── AutoPay Success Modal ── */
interface AutoPaySuccessModalProps {
  visible: boolean;
  onClose: () => void;
  details: AutoPaySuccessDetails | null;
}

export const AutoPaySuccessModal: React.FC<AutoPaySuccessModalProps> = ({
  visible,
  onClose,
  details,
}) => {
  if (!visible || !details) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.successOverlay}>
        {/* Blur Backdrop (Minimal frosted glass matching Photo 2) */}
        <BlurView
          intensity={12}
          tint="dark"
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />

        <View style={styles.successCard}>
          {/* Success Icon */}
          <View style={styles.successIconBox}>
            <CikkaIcon name="CheckCircle2" size={30} color="#d8b4fe" />
          </View>

          <Text style={styles.successTitle}>AutoPay Scheduled!</Text>

          <Text style={styles.successMsg}>
            Your <Text style={styles.boldText}>{details.cardName}</Text> card's{' '}
            <Text style={styles.boldText}>{details.amount}</Text> amount is scheduled to pay on{' '}
            <Text style={styles.boldText}>{details.date}</Text> via{' '}
            <Text style={styles.boldText}>{details.source}</Text>!
          </Text>

          {/* Protection Tag */}
          <View style={styles.protectionTag}>
            <View style={styles.protectionDot} />
            <Text style={styles.protectionText}>Auto-Debit Safeguard Active</Text>
          </View>

          <TouchableOpacity style={styles.doneBtn} activeOpacity={0.85} onPress={onClose}>
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheetContainer: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.92,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 20,
  },
  dragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 10,
  },
  cardSelectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f6fa',
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
  },
  bankLogoWrap: {
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfoCol: {
    flex: 1,
    gap: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#000000',
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  switchBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 12,
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  switchBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9333ea',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownContainer: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  cardScroll: {
    flexDirection: 'row',
  },
  cardPillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginRight: 10,
    gap: 8,
  },
  cardPillItemActive: {
    borderColor: '#7e22ce',
    backgroundColor: '#faf5ff',
  },
  cardPillTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  cardPillDue: {
    fontSize: 10,
    color: '#64748b',
  },
  scrollBody: {
    marginTop: 10,
  },
  section: {
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#7c8ba0',
    letterSpacing: 0.6,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  amountGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  amountChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: '#f5f8fc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
  },
  amountChipActive: {
    borderColor: '#000000',
    backgroundColor: '#ffffff',
    borderWidth: 2,
  },
  amountChipTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 4,
  },
  amountChipTagActive: {
    color: '#9333ea',
  },
  amountChipVal: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1e293b',
  },
  amountChipValActive: {
    color: '#000000',
    fontWeight: '900',
  },
  customInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 14,
    marginTop: 8,
    height: 44,
  },
  currencyPrefix: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    marginRight: 6,
  },
  customInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  calendarHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  monthControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    gap: 6,
  },
  monthNavBtn: {
    padding: 2,
  },
  monthLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
  },
  calendarBox: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#e8edf6',
    padding: 12,
  },
  dayNamesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dayNameText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#8a99ad',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellEmpty: {
    width: `${100 / 7}%`,
    height: 36,
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  dayCellSelected: {
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    backgroundColor: '#ffffff',
  },
  dayText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  dayTextPast: {
    color: '#cbd5e1',
    fontWeight: '500',
  },
  dayTextActive: {
    color: '#1e293b',
    fontWeight: '600',
  },
  dayTextDue: {
    color: '#9333ea',
    fontWeight: '800',
  },
  dayTextSelected: {
    color: '#000000',
    fontWeight: '900',
  },
  dueDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9333ea',
  },
  sourcesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sourceCardItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 16,
    backgroundColor: '#f6f9fc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  sourceCardItemActive: {
    borderColor: '#000000',
    backgroundColor: '#ffffff',
    borderWidth: 2,
  },
  sourceTextCol: {
    flex: 1,
  },
  sourceName: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#000000',
  },
  sourceNameActive: {
    color: '#000000',
  },
  sourceSub: {
    fontSize: 9.5,
    fontWeight: '500',
    color: '#8a99ad',
    marginTop: 1,
  },
  scheduleSummaryBanner: {
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  safeScheduledHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scheduleSummaryText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#15803d',
    textAlign: 'center',
  },
  scheduleSummaryBold: {
    fontWeight: '800',
    color: '#14532d',
  },
  cautionBanner: {
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#fffbeb',
    borderWidth: 1.5,
    borderColor: '#fde68a',
    marginBottom: 12,
    gap: 4,
  },
  cautionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cautionTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#b45309',
  },
  cautionText: {
    fontSize: 11.5,
    color: '#78350f',
    lineHeight: 16,
    fontWeight: '500',
  },
  confirmBtn: {
    height: 52,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  confirmBtnActive: {
    backgroundColor: '#1c1a27',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmBtnDisabled: {
    backgroundColor: '#eef2f7',
  },
  confirmBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  confirmBtnTextActive: {
    color: '#ffffff',
  },
  confirmBtnTextDisabled: {
    color: '#8a99ad',
  },
  /* ── Success Modal ── */
  successOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 8, 20, 0.32)',
    padding: 24,
  },
  successCard: {
    width: '100%',
    maxWidth: 330,
    backgroundColor: '#ffffff',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 20,
  },
  successIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
  },
  successMsg: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 14,
  },
  boldText: {
    fontWeight: '700',
    color: '#0f172a',
  },
  protectionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
    marginBottom: 18,
  },
  protectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  protectionText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  doneBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
