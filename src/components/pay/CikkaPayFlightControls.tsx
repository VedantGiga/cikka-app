import '@/utils/applyGlobalFont';
import type { AppCardItem } from '@/context/CardContext';
import { daysUntilDue } from '@/services/cardRefetch.service';
import { parseIndianBankDate } from '@/utils/dateParser';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

interface CikkaPayFlightControlsProps {
  onPayBill: () => void;
  onSchedule?: () => void;
  onViewDetails: () => void;
  onCreditLimit?: () => void;
  onStatement: () => void;
  onCardArt: () => void;
  cardArtLabel?: string;
  /** Small attention badge on the Card art button (e.g. "1" for the first onboarded card). */
  cardArtBadge?: string;
  onRemoveCard?: () => void;
  canRemoveCard?: boolean;
  onClose?: () => void;
  progressAnim?: Animated.Value;
  totalDue?: string;
  minDue?: string;
  billNumber?: string;
  last4?: string;
  fetchCard?: AppCardItem | null;
  lastPaidAmount?: number;
}

const parseRupeesValue = (raw?: string | number | null): number => {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.max(0, raw) : 0;
  const n = parseFloat(String(raw ?? '').replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
};

const formatDisplayDueDate = (card?: AppCardItem | null): string => {
  if (!card) return '';
  if (card.dueDate && card.dueDate.trim()) return card.dueDate.trim();
  let d: Date | null = null;
  if (card.dueDateIso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(card.dueDateIso);
    if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    else d = parseIndianBankDate(card.dueDateIso);
  } else if (
    typeof card.dueYear === 'number' &&
    typeof card.dueMonthIdx === 'number' &&
    typeof card.dueDay === 'number'
  ) {
    d = new Date(card.dueYear, card.dueMonthIdx, card.dueDay);
  }
  if (!d || Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export function CikkaPayFlightControls({
  onPayBill,
  onViewDetails,
  onStatement,
  onCardArt,
  cardArtLabel = 'Add Card Art',
  cardArtBadge,
  onRemoveCard,
  canRemoveCard = true,
  progressAnim,
  totalDue,
  minDue,
  billNumber,
  last4,
  fetchCard,
  lastPaidAmount,
}: CikkaPayFlightControlsProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const isCompactTabletHeight = isTablet && winHeight < 860;
  const tScale = isTablet
    ? (isCompactTabletHeight
      ? Math.min(1.38, Math.max(1.25, Math.min(winWidth, winHeight) / 560))
      : Math.min(1.55, Math.max(1.35, Math.min(winWidth, winHeight) / 520)))
    : 1;

  const circleSize = Math.round(54 * tScale);
  const iconSize = Math.round(21 * tScale);
  const ringBorder = Math.max(2.5, Number((2.8 * tScale).toFixed(1)));
  const labelFontSize = Math.round(12 * tScale);
  const shortArtLabel = cardArtLabel.toLowerCase().includes('custom') ? 'Customize' : 'Card art';
  const showRemove = Boolean(canRemoveCard && onRemoveCard);

  const resolvedTotalDue = fetchCard?.dueAmount || fetchCard?.balance || totalDue;
  const resolvedMinDue = fetchCard?.minDue || minDue;
  const resolvedBillNumber = fetchCard?.billNumber || billNumber;
  const displayTotalDue = resolvedTotalDue && resolvedTotalDue.trim() ? resolvedTotalDue.trim() : '₹0.00';
  const displayMinDue = resolvedMinDue && resolvedMinDue.trim() ? resolvedMinDue.trim() : '₹0.00';
  const displayBillNumber =
    resolvedBillNumber && resolvedBillNumber.trim()
      ? resolvedBillNumber.trim()
      : '—'; // only a bill number returned by Setu is shown; never a placeholder

  // Status banner above Total Due / Minimum Due:
  // - Paid (remaining due <= 0): show nothing
  // - Remaining and past due date: show "Bill overdue"
  // - Otherwise: show due date and last bill amount paid by the user (when known)
  const numericDue =
    typeof fetchCard?.billAmount === 'number'
      ? Math.max(0, fetchCard.billAmount)
      : parseRupeesValue(displayTotalDue);
  const daysLeft = fetchCard ? daysUntilDue(fetchCard) : null;
  const isPaid = numericDue <= 0;
  const isOverdue = !isPaid && daysLeft !== null && daysLeft < 0;
  const dueDateLabel = !isPaid && !isOverdue ? formatDisplayDueDate(fetchCard) : '';
  const resolvedLastPaid =
    typeof lastPaidAmount === 'number' && lastPaidAmount > 0
      ? lastPaidAmount
      : typeof fetchCard?.lastPaidAmount === 'number' && fetchCard.lastPaidAmount > 0
        ? fetchCard.lastPaidAmount
        : 0;
  const lastPaidLabel =
    !isPaid && !isOverdue && resolvedLastPaid > 0
      ? `₹${resolvedLastPaid.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      : '';
  const showBillStatus = isOverdue || Boolean(dueDateLabel) || Boolean(lastPaidLabel);

  // Fluid fallback entrance animation if progressAnim is not passed
  const slideAnim = useState(() => new Animated.Value(0))[0];
  const fadeAnim = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (!progressAnim) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 1,
          damping: 22,
          stiffness: 180,
          mass: 0.85,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [progressAnim, slideAnim, fadeAnim]);

  const dueTranslateY = progressAnim
    ? progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [10, 0],
      extrapolate: 'clamp',
    })
    : slideAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [50, 0],
      extrapolate: 'clamp',
    });

  const listTranslateY = progressAnim
    ? progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [18, 0],
      extrapolate: 'clamp',
    })
    : slideAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [80, 0],
      extrapolate: 'clamp',
    });

  const billTranslateY = progressAnim
    ? progressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [26, 0],
      extrapolate: 'clamp',
    })
    : slideAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [105, 0],
      extrapolate: 'clamp',
    });

  const effectiveOpacity = progressAnim ? 1 : fadeAnim;

  return (
    <Animated.View style={[styles.container, { opacity: effectiveOpacity }]}>
      {/* 0. Bill Status: nothing when paid, "Bill overdue" when remaining past due date, else due date & last paid amount */}
      {showBillStatus ? (
        <Animated.View
          style={[
            styles.billStatusWrap,
            isTablet && { maxWidth: Math.round(480 * tScale) },
            { transform: [{ translateY: dueTranslateY }] },
          ]}
        >
          {isOverdue ? (
            <View
              style={[
                styles.overdueBadge,
                isTablet && {
                  paddingHorizontal: Math.round(14 * tScale),
                  paddingVertical: Math.round(6 * tScale),
                },
              ]}
            >
              <Text style={[styles.overdueText, isTablet && { fontSize: Math.round(13 * tScale) }]}>
                Bill overdue
              </Text>
            </View>
          ) : (
            <View style={styles.billStatusRow}>
              {dueDateLabel ? (
                <Text style={[styles.billStatusText, isTablet && { fontSize: Math.round(12.5 * tScale) }]}>
                  Due <Text style={styles.billStatusValue}>{dueDateLabel}</Text>
                </Text>
              ) : null}
              {dueDateLabel && lastPaidLabel ? (
                <Text style={[styles.billStatusDot, isTablet && { fontSize: Math.round(12.5 * tScale) }]}>
                  •
                </Text>
              ) : null}
              {lastPaidLabel ? (
                <Text style={[styles.billStatusText, isTablet && { fontSize: Math.round(12.5 * tScale) }]}>
                  Last paid <Text style={styles.billStatusValue}>{lastPaidLabel}</Text>
                </Text>
              ) : null}
            </View>
          )}
        </Animated.View>
      ) : null}

      {/* 1. Total Due & Minimum Due in One Line */}
      <Animated.View
        style={[
          styles.dueSummaryCard,
          isTablet && {
            maxWidth: Math.round(480 * tScale),
            borderRadius: Math.round(18 * tScale),
            paddingVertical: Math.round(20 * tScale),
            paddingHorizontal: Math.round(20 * tScale),
          },
          { transform: [{ translateY: dueTranslateY }] },
        ]}
      >
        <View style={styles.dueHalf}>
          <Text style={[styles.dueKicker, isTablet && { fontSize: Math.round(11 * tScale) }]}>
            TOTAL DUE
          </Text>
          <Text
            style={[styles.dueValue, isTablet && { fontSize: Math.round(21 * tScale) }]}
            numberOfLines={1}
          >
            {displayTotalDue}
          </Text>
        </View>

        <View style={[styles.dueDivider, isTablet && { height: Math.round(44 * tScale) }]} />

        <View style={[styles.dueHalf, styles.dueHalfRight]}>
          <Text style={[styles.dueKicker, isTablet && { fontSize: Math.round(11 * tScale) }]}>
            MINIMUM DUE
          </Text>
          <Text
            style={[styles.dueValue, isTablet && { fontSize: Math.round(21 * tScale) }]}
            numberOfLines={1}
          >
            {displayMinDue}
          </Text>
        </View>
      </Animated.View>

      {/* 2. 4 Circular Card Actions on Clean White Surface */}
      <Animated.View
        style={[
          styles.actionCirclesRow,
          !showRemove && { justifyContent: 'space-evenly' },
          isTablet && {
            maxWidth: Math.round(480 * tScale),
            gap: Math.round(24 * tScale),
          },
          {
            transform: [{ translateY: listTranslateY }],
          },
        ]}
      >
        {/* 1. Details */}
        <TouchableOpacity
          style={[styles.circleActionItem, isTablet && { minWidth: Math.round(80 * tScale), gap: Math.round(10 * tScale) }]}
          activeOpacity={0.75}
          onPress={onViewDetails}
        >
          <View
            style={[
              styles.actionCircle,
              { width: circleSize, height: circleSize, borderRadius: circleSize / 2 },
            ]}
          >
            <Svg
              width={iconSize}
              height={iconSize}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1e293b"
              strokeWidth={1.85}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
              <Circle cx="12" cy="12" r="3" />
            </Svg>
          </View>
          <Text style={[styles.circleLabel, { fontSize: labelFontSize }]} numberOfLines={1}>
            Details
          </Text>
        </TouchableOpacity>

        {/* 2. Statement */}
        <TouchableOpacity
          style={[styles.circleActionItem, isTablet && { minWidth: Math.round(80 * tScale), gap: Math.round(10 * tScale) }]}
          activeOpacity={0.75}
          onPress={onStatement}
        >
          <View
            style={[
              styles.actionCircle,
              { width: circleSize, height: circleSize, borderRadius: circleSize / 2 },
            ]}
          >
            <Svg
              width={iconSize}
              height={iconSize}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1e293b"
              strokeWidth={1.85}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M14 2H6.5A2.5 2.5 0 0 0 4 4.5v15A2.5 2.5 0 0 0 6.5 22h11a2.5 2.5 0 0 0 2.5-2.5V8z" />
              <Polyline points="14 2 14 8 20 8" />
              <Line x1="8" y1="13" x2="16" y2="13" />
              <Line x1="8" y1="17" x2="13" y2="17" />
            </Svg>
          </View>
          <Text style={[styles.circleLabel, { fontSize: labelFontSize }]} numberOfLines={1}>
            Statement
          </Text>
        </TouchableOpacity>

        {/* 3. Card art (Highlighted with vibrant purple -> gold -> coral gradient ring) */}
        <TouchableOpacity
          style={[styles.circleActionItem, isTablet && { minWidth: Math.round(80 * tScale), gap: Math.round(10 * tScale) }]}
          activeOpacity={0.8}
          onPress={onCardArt}
        >
          <View
            style={[
              styles.artRingShadow,
              { width: circleSize, height: circleSize, borderRadius: circleSize / 2 },
            ]}
          >
            {cardArtBadge ? (
              <View style={styles.artBadge} pointerEvents="none">
                <Text style={styles.artBadgeText}>{cardArtBadge}</Text>
              </View>
            ) : null}
            <LinearGradient
              colors={['#8B5CF6', '#A855F7', '#F59E0B', '#F97316', '#EF4444']}
              locations={[0, 0.24, 0.56, 0.78, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[
                styles.artGradientRing,
                {
                  width: circleSize,
                  height: circleSize,
                  borderRadius: circleSize / 2,
                  padding: ringBorder,
                },
              ]}
            >
              <View style={styles.artWhiteGap}>
                <LinearGradient
                  colors={['#F3F6FA', '#FFFFFF']}
                  start={{ x: 0.25, y: 0 }}
                  end={{ x: 0.75, y: 1 }}
                  style={styles.artInnerCircle}
                >
                  <Svg
                    width={iconSize}
                    height={iconSize}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#111827"
                    strokeWidth={1.85}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Circle cx="13.5" cy="6.5" r="0.9" fill="#111827" />
                    <Circle cx="17.5" cy="10.5" r="0.9" fill="#111827" />
                    <Circle cx="8.5" cy="7.5" r="0.9" fill="#111827" />
                    <Circle cx="6.5" cy="12.5" r="0.9" fill="#111827" />
                    <Path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.72 1.7-1.65 0-.43-.17-.83-.44-1.14-.28-.31-.44-.71-.44-1.15 0-.93.75-1.68 1.68-1.68h1.99c3.08 0 5.51-2.43 5.51-5.51 0-4.97-4.48-8.87-10-8.87z" />
                  </Svg>
                </LinearGradient>
              </View>
            </LinearGradient>
          </View>
          <Text style={[styles.circleLabel, { fontSize: labelFontSize }]} numberOfLines={1}>
            {shortArtLabel}
          </Text>
        </TouchableOpacity>

        {/* 4. Remove (Red — hidden when only 1 card is saved in Cikka Pay) */}
        {showRemove ? (
          <TouchableOpacity
            style={[styles.circleActionItem, isTablet && { minWidth: Math.round(80 * tScale), gap: Math.round(10 * tScale) }]}
            activeOpacity={0.75}
            onPress={onRemoveCard}
          >
            <View
              style={[
                styles.actionCircle,
                styles.actionCircleRed,
                { width: circleSize, height: circleSize, borderRadius: circleSize / 2 },
              ]}
            >
              <Svg
                width={iconSize}
                height={iconSize}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ef4444"
                strokeWidth={1.85}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Polyline points="3 6 5 6 21 6" />
                <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <Line x1="10" y1="11" x2="10" y2="17" />
                <Line x1="14" y1="11" x2="14" y2="17" />
              </Svg>
            </View>
            <Text style={[styles.circleLabel, styles.circleLabelRed, { fontSize: labelFontSize }]} numberOfLines={1}>
              Remove
            </Text>
          </TouchableOpacity>
        ) : null}
      </Animated.View>

      {/* 3. Bill Number & Pay Bill Action Below */}
      <Animated.View
        style={[
          styles.billSection,
          isTablet && { maxWidth: Math.round(480 * tScale), gap: Math.round(12 * tScale) },
          { transform: [{ translateY: billTranslateY }] },
        ]}
      >
        <View
          style={[
            styles.billNumberRow,
            isTablet && {
              borderRadius: Math.round(16 * tScale),
              paddingVertical: Math.round(12 * tScale),
              paddingHorizontal: Math.round(18 * tScale),
            },
          ]}
        >
          <Text style={[styles.billNumberLabel, isTablet && { fontSize: Math.round(12 * tScale) }]}>
            Bill Number
          </Text>
          <Text
            style={[styles.billNumberValue, isTablet && { fontSize: Math.round(13.5 * tScale) }]}
            numberOfLines={1}
          >
            {displayBillNumber}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.payBillBtn,
            isTablet && {
              height: Math.round(46 * tScale),
              borderRadius: Math.round(16 * tScale),
              gap: Math.round(8 * tScale),
            },
          ]}
          activeOpacity={0.88}
          onPress={onPayBill}
        >
          <Svg
            width={Math.round(16 * tScale)}
            height={Math.round(16 * tScale)}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#d8b4fe"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Rect x="2" y="5" width="20" height="14" rx="3" />
            <Line x1="2" y1="10" x2="22" y2="10" />
          </Svg>
          <Text style={[styles.payBillBtnText, isTablet && { fontSize: Math.round(14 * tScale) }]}>
            Pay Card Bill
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  billStatusWrap: {
    width: '100%',
    maxWidth: 372,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overdueBadge: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  overdueText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#dc2626',
    letterSpacing: 0.1,
  },
  billStatusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  billStatusText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
  },
  billStatusValue: {
    fontWeight: '700',
    color: '#0f172a',
    fontVariant: ['tabular-nums'],
  },
  billStatusDot: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  dueSummaryCard: {
    width: '100%',
    maxWidth: 372,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  dueHalf: {
    flex: 1,
    gap: 5,
  },
  dueHalfRight: {
    alignItems: 'flex-end',
  },
  dueDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 14,
  },
  dueKicker: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: '#64748b',
  },
  dueValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  actionCirclesRow: {
    width: '100%',
    maxWidth: 372,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    paddingHorizontal: 8,
  },
  circleActionItem: {
    flex: 1,
    alignItems: 'center',
    gap: 9,
  },
  actionCircle: {
    backgroundColor: '#f3f5f9',
    borderWidth: 1,
    borderColor: '#e5e9f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCircleRed: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  artRingShadow: {
    shadowColor: '#f97316',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  artBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    zIndex: 5,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', lineHeight: 13, includeFontPadding: false },
  artGradientRing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  artWhiteGap: {
    flex: 1,
    width: '100%',
    borderRadius: 999,
    backgroundColor: '#ffffff',
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artInnerCircle: {
    flex: 1,
    width: '100%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  circleLabelRed: {
    color: '#ef4444',
  },
  billSection: {
    width: '100%',
    maxWidth: 372,
    gap: 10,
  },
  billNumberRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  billNumberLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  billNumberValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  payBillBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    backgroundColor: '#1c1a27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    // No Android elevation: its shadow ignores the parent's fade and pops in before the panel.
    shadowOpacity: 0.18,
    shadowRadius: 6,
  },
  payBillBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
