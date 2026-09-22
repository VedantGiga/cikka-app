import React, { useState, useMemo } from 'react';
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
} from 'react-native';
import { CikkaIcon } from '../CikkaComponents';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  bankColor?: string;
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
    bankColor: '#004c8f',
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
    bankColor: '#a82315',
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
    bankColor: '#861f41',
  },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SOURCES = [
  { id: 'hdfc-acc', name: 'HDFC Salary A/C', sub: '•••• 8821 • ₹1,42,800 Bal' },
  { id: 'icici-acc', name: 'ICICI Savings A/C', sub: '•••• 4410 • ₹65,200 Bal' },
  { id: 'upi-auto', name: 'UPI AutoPay Mandate', sub: 'sujal@okaxis • Instant' },
];

export const AutoPayScheduleModal: React.FC<AutoPayScheduleModalProps> = ({
  visible,
  onClose,
  onSuccess,
  cards = DEFAULT_CARDS,
}) => {
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);
  const [cardDropdownOpen, setCardDropdownOpen] = useState(false);
  const [amountType, setAmountType] = useState<'total' | 'min' | 'custom'>('total');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedDay, setSelectedDay] = useState(24);
  const [monthIdx, setMonthIdx] = useState(8); // 8 = Sep
  const [year, setYear] = useState(2026);
  const [selectedSourceId, setSelectedSourceId] = useState('hdfc-acc');

  const currentCard = cards[selectedCardIdx] || cards[0];

  const daysInMonth = useMemo(() => {
    return new Date(year, monthIdx + 1, 0).getDate();
  }, [year, monthIdx]);

  // First day of month (0 = Sunday, 1 = Monday, etc.)
  const firstDayOffset = useMemo(() => {
    const day = new Date(year, monthIdx, 1).getDay();
    // Adjust to Monday-first (0 = Monday, 6 = Sunday)
    return day === 0 ? 6 : day - 1;
  }, [year, monthIdx]);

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
    const chosenAmount =
      amountType === 'total'
        ? currentCard.dueAmount
        : amountType === 'min'
        ? currentCard.minDue
        : `₹${customAmount || '1,000'}.00`;

    const chosenDate = `${selectedDay} ${MONTH_NAMES[monthIdx].slice(0, 3)} ${year}`;
    const chosenSource = SOURCES.find((s) => s.id === selectedSourceId)?.name || 'Primary Bank A/C';

    onSuccess({
      cardName: currentCard.name,
      amount: chosenAmount,
      date: chosenDate,
      source: chosenSource,
    });
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <View style={styles.sheetContainer}>
          {/* Drag Handle */}
          <View style={styles.dragHandle} />

          {/* Header Card Switcher */}
          <View style={styles.headerBar}>
            <TouchableOpacity
              style={styles.cardSelectBtn}
              activeOpacity={0.8}
              onPress={() => setCardDropdownOpen(!cardDropdownOpen)}
            >
              <View style={[styles.cardLogoIcon, { backgroundColor: currentCard.bankColor || '#004c8f' }]}>
                <Text style={styles.cardLogoText}>{currentCard.name.slice(0, 4)}</Text>
              </View>
              <View style={styles.cardInfoCol}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardTitle}>{currentCard.name} •••• {currentCard.last}</Text>
                  <CikkaIcon name={cardDropdownOpen ? 'ChevronUp' : 'ChevronDown'} size={14} color="#64748b" />
                </View>
                <Text style={styles.cardSubtitle}>
                  Due Date: {currentCard.dueDate} • {currentCard.dueAmount}
                </Text>
              </View>
              <View style={styles.switchBadge}>
                <Text style={styles.switchBadgeText}>SWITCH</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={onClose}>
              <CikkaIcon name="X" size={16} color="#475569" />
            </TouchableOpacity>
          </View>

          {/* Dropdown Card Picker */}
          {cardDropdownOpen && (
            <View style={styles.dropdownContainer}>
              <Text style={styles.dropdownHeader}>SLIDE &amp; SELECT CARD</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll}>
                {cards.map((c, idx) => (
                  <TouchableOpacity
                    key={c.id}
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
                    <View style={[styles.cardPillBadge, { backgroundColor: c.bankColor || '#004c8f' }]}>
                      <Text style={styles.cardPillBadgeText}>{c.name.slice(0, 4)}</Text>
                    </View>
                    <View>
                      <Text style={styles.cardPillTitle}>{c.name} •••• {c.last}</Text>
                      <Text style={styles.cardPillDue}>{c.dueAmount}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
            {/* 1. Select Payment Amount */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>1. SELECT PAYMENT AMOUNT</Text>
              <View style={styles.amountGrid}>
                <TouchableOpacity
                  style={[styles.amountChip, amountType === 'total' && styles.amountChipActive]}
                  activeOpacity={0.7}
                  onPress={() => setAmountType('total')}
                >
                  <Text style={[styles.amountChipTag, amountType === 'total' && styles.amountChipTagActive]}>
                    TOTAL DUES
                  </Text>
                  <Text style={[styles.amountChipVal, amountType === 'total' && styles.amountChipValActive]}>
                    {currentCard.dueAmount}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.amountChip, amountType === 'min' && styles.amountChipActive]}
                  activeOpacity={0.7}
                  onPress={() => setAmountType('min')}
                >
                  <Text style={[styles.amountChipTag, amountType === 'min' && styles.amountChipTagActive]}>
                    MINIMUM
                  </Text>
                  <Text style={[styles.amountChipVal, amountType === 'min' && styles.amountChipValActive]}>
                    {currentCard.minDue}
                  </Text>
                </TouchableOpacity>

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

            {/* 2. Select AutoPay Date */}
            <View style={styles.section}>
              <View style={styles.calendarHeaderRow}>
                <Text style={styles.sectionLabel}>2. SELECT AUTOPAY DATE</Text>
                <View style={styles.monthControls}>
                  <TouchableOpacity onPress={handlePrevMonth} style={styles.monthNavBtn}>
                    <CikkaIcon name="ChevronLeft" size={14} color="#334155" />
                  </TouchableOpacity>
                  <Text style={styles.monthLabel}>
                    {MONTH_NAMES[monthIdx]} {year}
                  </Text>
                  <TouchableOpacity onPress={handleNextMonth} style={styles.monthNavBtn}>
                    <CikkaIcon name="ChevronRight" size={14} color="#334155" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.calendarBox}>
                {/* Day of Week Headers */}
                <View style={styles.dayNamesRow}>
                  {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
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
                    const isDueDay = currentCard.dueDay === day && currentCard.dueMonthIdx === monthIdx;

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
                        <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                          {day}
                        </Text>
                        {isDueDay && <View style={styles.dueDot} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* 3. Payment Source Priority */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>3. SELECT PAYMENT SOURCE (AUTOPAY PRIORITY)</Text>
              <View style={styles.sourcesCol}>
                {SOURCES.map((s) => {
                  const isSelected = selectedSourceId === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.sourceCard, isSelected && styles.sourceCardActive]}
                      activeOpacity={0.7}
                      onPress={() => setSelectedSourceId(s.id)}
                    >
                      <View style={styles.sourceRadio}>
                        {isSelected && <View style={styles.sourceRadioInner} />}
                      </View>
                      <View style={styles.sourceInfo}>
                        <Text style={[styles.sourceName, isSelected && styles.sourceNameActive]}>
                          {s.name}
                        </Text>
                        <Text style={styles.sourceSub}>{s.sub}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Status Summary Banner */}
            <View style={styles.statusBanner}>
              <CikkaIcon name="Shield" size={14} color="#10b981" />
              <Text style={styles.statusBannerText}>
                RBI Auto-Debit Protection • Cancel or edit anytime with zero fees
              </Text>
            </View>

            {/* Confirm CTA Button */}
            <TouchableOpacity
              style={styles.confirmBtn}
              activeOpacity={0.85}
              onPress={handleConfirm}
            >
              <Text style={styles.confirmBtnText}>Confirm AutoPay Schedule</Text>
              <CikkaIcon name="ArrowRight" size={16} color="#ffffff" />
            </TouchableOpacity>
          </ScrollView>
        </View>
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
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheetContainer: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.90,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 20,
  },
  dragHandle: {
    width: 40,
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
    backgroundColor: '#f1f5f9',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  cardLogoIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLogoText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  cardInfoCol: {
    flex: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  switchBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#f3e8ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  switchBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#7e22ce',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  cardPillBadge: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPillBadgeText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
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
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  amountGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  amountChip: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  amountChipActive: {
    borderColor: '#0f172a',
    backgroundColor: '#ffffff',
    borderWidth: 2,
  },
  amountChipTag: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94a3b8',
    marginBottom: 3,
  },
  amountChipTagActive: {
    color: '#7e22ce',
  },
  amountChipVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#334155',
  },
  amountChipValActive: {
    color: '#0f172a',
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
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 16,
    gap: 6,
  },
  monthNavBtn: {
    padding: 2,
  },
  monthLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0f172a',
  },
  calendarBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 10,
  },
  dayNamesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dayNameText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellEmpty: {
    width: `${100 / 7}%`,
    height: 32,
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  dayCellSelected: {
    backgroundColor: '#0f172a',
  },
  dayText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  dayTextSelected: {
    color: '#ffffff',
    fontWeight: '800',
  },
  dueDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#a855f7',
  },
  sourcesCol: {
    gap: 8,
  },
  sourceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  sourceCardActive: {
    borderColor: '#7e22ce',
    backgroundColor: '#faf5ff',
  },
  sourceRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceRadioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7e22ce',
  },
  sourceInfo: {
    flex: 1,
  },
  sourceName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  sourceNameActive: {
    fontWeight: '700',
    color: '#0f172a',
  },
  sourceSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#dcfce7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 14,
  },
  statusBannerText: {
    fontSize: 11,
    color: '#15803d',
    fontWeight: '500',
    flex: 1,
  },
  confirmBtn: {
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
    marginBottom: 10,
  },
  confirmBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  /* ── Success Modal ── */
  successOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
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
