import '@/utils/applyGlobalFont';
import React, { useRef, useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import Svg, { Rect, Line, Path, Circle, Polyline } from 'react-native-svg';

interface CikkaPayFlightControlsProps {
  onPayBill: () => void;
  onSchedule?: () => void;
  onViewDetails: () => void;
  onCreditLimit?: () => void;
  onStatement: () => void;
  onCardArt: () => void;
  cardArtLabel?: string;
  onRemoveCard?: () => void;
  canRemoveCard?: boolean;
  onClose?: () => void;
  progressAnim?: Animated.Value;
}

export function CikkaPayFlightControls({
  onPayBill,
  onSchedule,
  onViewDetails,
  onCreditLimit,
  onStatement,
  onCardArt,
  cardArtLabel = 'Add Card Art',
  onRemoveCard,
  canRemoveCard = true,
  onClose,
  progressAnim,
}: CikkaPayFlightControlsProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const isCompactTabletHeight = isTablet && winHeight < 860;
  const tScale = isTablet
    ? (isCompactTabletHeight
        ? Math.min(1.38, Math.max(1.25, Math.min(winWidth, winHeight) / 560))
        : Math.min(1.55, Math.max(1.35, Math.min(winWidth, winHeight) / 520)))
    : 1;
  const squircleSize = Math.round(28 * tScale);
  const rowIconSize = Math.round(15 * tScale);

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
  }, [progressAnim]);

  const pillTranslateY = progressAnim
    ? progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [8, 0],
        extrapolate: 'clamp',
      })
    : slideAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [60, 0],
        extrapolate: 'clamp',
      });

  const listTranslateY = progressAnim
    ? progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [16, 0],
        extrapolate: 'clamp',
      })
    : slideAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [90, 0],
        extrapolate: 'clamp',
      });

  const effectiveOpacity = progressAnim ? 1 : fadeAnim;

  return (
    <Animated.View style={[styles.container, { opacity: effectiveOpacity }]}>
      {/* Single Full-Width Primary Action Button */}
      <Animated.View
        style={[
          styles.pillRow,
          {
            transform: [{ translateY: pillTranslateY }],
          },
        ]}
      >
        {/* Pay Bill Now (Dark Obsidian Pill) */}
        <TouchableOpacity
          style={[
            styles.payBillBtn,
            isTablet && {
              height: Math.round(46 * tScale),
              borderRadius: Math.round(23 * tScale),
              gap: Math.round(8 * tScale),
            },
          ]}
          activeOpacity={0.88}
          onPress={onPayBill}
        >
          <Svg width={Math.round(16 * tScale)} height={Math.round(16 * tScale)} viewBox="0 0 24 24" fill="none" stroke="#d8b4fe" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="2" y="5" width="20" height="14" rx="3" />
            <Line x1="2" y1="10" x2="22" y2="10" />
          </Svg>
          <Text style={[styles.payBillBtnText, isTablet && { fontSize: Math.round(13.5 * tScale) }]}>Pay Bill Now</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Compact Light Grey Action List Container */}
      <Animated.View
        style={[
          styles.actionListCard,
          isTablet && {
            borderRadius: Math.round(24 * tScale),
            paddingHorizontal: 10,
            paddingVertical: 6,
          },
          {
            transform: [{ translateY: listTranslateY }],
          },
        ]}
      >
        {/* 1. View Card Details */}
        <TouchableOpacity
          style={[
            styles.actionRow,
            isTablet && { paddingVertical: Math.round(10 * tScale), paddingHorizontal: 12, gap: Math.round(12 * tScale) },
          ]}
          activeOpacity={0.7}
          onPress={onViewDetails}
        >
          <View style={[styles.iconSquircle, isTablet && { width: squircleSize, height: squircleSize, borderRadius: Math.round(7 * tScale) }]}>
            <Svg width={rowIconSize} height={rowIconSize} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="3" y="4" width="18" height="16" rx="3" />
              <Line x1="7" y1="9" x2="17" y2="9" />
              <Line x1="7" y1="13" x2="13" y2="13" />
            </Svg>
          </View>
          <Text style={[styles.actionLabel, isTablet && { fontSize: Math.round(13.5 * tScale) }]}>View Card Details</Text>
        </TouchableOpacity>

        {/* 2. Statement */}
        <TouchableOpacity
          style={[
            styles.actionRow,
            isTablet && { paddingVertical: Math.round(10 * tScale), paddingHorizontal: 12, gap: Math.round(12 * tScale) },
          ]}
          activeOpacity={0.7}
          onPress={onStatement}
        >
          <View style={[styles.iconSquircle, isTablet && { width: squircleSize, height: squircleSize, borderRadius: Math.round(7 * tScale) }]}>
            <Svg width={rowIconSize} height={rowIconSize} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <Polyline points="14 2 14 8 20 8" />
              <Line x1="16" y1="13" x2="8" y2="13" />
              <Line x1="16" y1="17" x2="8" y2="17" />
            </Svg>
          </View>
          <Text style={[styles.actionLabel, isTablet && { fontSize: Math.round(13.5 * tScale) }]}>Statement</Text>
        </TouchableOpacity>

        {/* 3. Add Art */}
        <TouchableOpacity
          style={[
            styles.actionRow,
            isTablet && { paddingVertical: Math.round(10 * tScale), paddingHorizontal: 12, gap: Math.round(12 * tScale) },
            (!canRemoveCard || !onRemoveCard) && styles.actionRowLast,
          ]}
          activeOpacity={0.7}
          onPress={onCardArt}
        >
          <View style={[styles.iconSquircle, isTablet && { width: squircleSize, height: squircleSize, borderRadius: Math.round(7 * tScale) }]}>
            <Svg width={rowIconSize} height={rowIconSize} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="13.5" cy="6.5" r="1" fill="#7c3aed" />
              <Circle cx="17.5" cy="10.5" r="1" fill="#7c3aed" />
              <Circle cx="8.5" cy="7.5" r="1" fill="#7c3aed" />
              <Circle cx="6.5" cy="12.5" r="1" fill="#7c3aed" />
              <Path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.72 1.7-1.65 0-.43-.17-.83-.44-1.14-.28-.31-.44-.71-.44-1.15 0-.93.75-1.68 1.68-1.68h1.99c3.08 0 5.51-2.43 5.51-5.51 0-4.97-4.48-8.87-10-8.87z" />
            </Svg>
          </View>
          <Text style={[styles.actionLabel, isTablet && { fontSize: Math.round(13.5 * tScale) }]}>{cardArtLabel}</Text>
        </TouchableOpacity>

        {/* 5. Remove Card (Hidden when only 1 card is saved in Cikka Pay) */}
        {canRemoveCard && onRemoveCard ? (
          <TouchableOpacity
            style={[
              styles.actionRow,
              isTablet && { paddingVertical: Math.round(10 * tScale), paddingHorizontal: 12, gap: Math.round(12 * tScale) },
              styles.actionRowLast,
            ]}
            activeOpacity={0.7}
            onPress={onRemoveCard}
          >
            <View style={[styles.iconSquircle, isTablet && { width: squircleSize, height: squircleSize, borderRadius: Math.round(7 * tScale) }, styles.iconSquircleRed]}>
              <Svg width={rowIconSize} height={rowIconSize} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="3 6 5 6 21 6" />
                <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </Svg>
            </View>
            <Text style={[styles.actionLabel, isTablet && { fontSize: Math.round(13.5 * tScale) }, styles.actionLabelRed]}>Remove Card</Text>
          </TouchableOpacity>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  pillRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  payBillBtn: {
    paddingHorizontal: 26,
    minWidth: 168,
    height: 46,
    borderRadius: 23,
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
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  scheduleBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#e3e8f2',
    borderWidth: 1,
    borderColor: '#d2dae8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  scheduleBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1c1a27',
  },
  actionListCard: {
    width: '78%',
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor: '#e6ebf5',
    borderWidth: 1,
    borderColor: '#d6deee',
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 2,
  },
  actionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#d4dceb',
  },
  actionRowLast: {
    borderBottomWidth: 0,
  },
  iconSquircle: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d6deee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSquircleRed: {
    borderColor: '#fecaca',
    backgroundColor: '#fff',
  },
  actionLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1c1a27',
  },
  actionLabelRed: {
    color: '#ef4444',
  },
  closeWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 20,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1c1a27',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
});
