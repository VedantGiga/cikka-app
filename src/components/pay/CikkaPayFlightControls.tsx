import '@/utils/applyGlobalFont';
import React, { useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import Svg, { Rect, Line, Path, Circle, Polyline } from 'react-native-svg';

interface CikkaPayFlightControlsProps {
  onPayBill: () => void;
  onSchedule: () => void;
  onViewDetails: () => void;
  onCreditLimit: () => void;
  onStatement: () => void;
  onCardArt: () => void;
  onRemoveCard: () => void;
  onClose: () => void;
}

export function CikkaPayFlightControls({
  onPayBill,
  onSchedule,
  onViewDetails,
  onCreditLimit,
  onStatement,
  onCardArt,
  onRemoveCard,
  onClose,
}: CikkaPayFlightControlsProps) {
  // Fluid entrance animation from bottom
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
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
  }, []);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.bezier(0.25, 1, 0.5, 1),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const pillTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [60, 0],
  });

  const listTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [90, 0],
  });

  const closeTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [120, 0],
  });

  const closeScale = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 1],
  });

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* 2 Compact Horizontal Buttons */}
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
          style={styles.payBillBtn}
          activeOpacity={0.88}
          onPress={onPayBill}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#d8b4fe" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="2" y="5" width="20" height="14" rx="3" />
            <Line x1="2" y1="10" x2="22" y2="10" />
          </Svg>
          <Text style={styles.payBillBtnText}>Pay Bill Now</Text>
        </TouchableOpacity>

        {/* Schedule (Light Grey Pill) */}
        <TouchableOpacity
          style={styles.scheduleBtn}
          activeOpacity={0.88}
          onPress={onSchedule}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#1c1a27" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="3" y="4" width="18" height="18" rx="2" />
            <Line x1="16" y1="2" x2="16" y2="6" />
            <Line x1="8" y1="2" x2="8" y2="6" />
            <Line x1="3" y1="10" x2="21" y2="10" />
          </Svg>
          <Text style={styles.scheduleBtnText}>Schedule</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Compact Light Grey Action List Container */}
      <Animated.View
        style={[
          styles.actionListCard,
          {
            transform: [{ translateY: listTranslateY }],
          },
        ]}
      >
        {/* 1. View Card Details */}
        <TouchableOpacity
          style={styles.actionRow}
          activeOpacity={0.7}
          onPress={onViewDetails}
        >
          <View style={styles.iconSquircle}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="3" y="4" width="18" height="16" rx="3" />
              <Line x1="7" y1="9" x2="17" y2="9" />
              <Line x1="7" y1="13" x2="13" y2="13" />
            </Svg>
          </View>
          <Text style={styles.actionLabel}>View Card Details</Text>
        </TouchableOpacity>

        {/* 2. Credit Limit */}
        <TouchableOpacity
          style={styles.actionRow}
          activeOpacity={0.7}
          onPress={onCreditLimit}
        >
          <View style={styles.iconSquircle}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <Polyline points="9 12 11 14 15 10" />
            </Svg>
          </View>
          <Text style={styles.actionLabel}>Credit Limit</Text>
        </TouchableOpacity>

        {/* 3. Statement */}
        <TouchableOpacity
          style={styles.actionRow}
          activeOpacity={0.7}
          onPress={onStatement}
        >
          <View style={styles.iconSquircle}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <Polyline points="14 2 14 8 20 8" />
              <Line x1="16" y1="13" x2="8" y2="13" />
              <Line x1="16" y1="17" x2="8" y2="17" />
            </Svg>
          </View>
          <Text style={styles.actionLabel}>Statement</Text>
        </TouchableOpacity>

        {/* 4. Card Art */}
        <TouchableOpacity
          style={styles.actionRow}
          activeOpacity={0.7}
          onPress={onCardArt}
        >
          <View style={styles.iconSquircle}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="13.5" cy="6.5" r="1" fill="#7c3aed" />
              <Circle cx="17.5" cy="10.5" r="1" fill="#7c3aed" />
              <Circle cx="8.5" cy="7.5" r="1" fill="#7c3aed" />
              <Circle cx="6.5" cy="12.5" r="1" fill="#7c3aed" />
              <Path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.92 0 1.7-.72 1.7-1.65 0-.43-.17-.83-.44-1.14-.28-.31-.44-.71-.44-1.15 0-.93.75-1.68 1.68-1.68h1.99c3.08 0 5.51-2.43 5.51-5.51 0-4.97-4.48-8.87-10-8.87z" />
            </Svg>
          </View>
          <Text style={styles.actionLabel}>Card Art</Text>
        </TouchableOpacity>

        {/* 5. Remove Card */}
        <TouchableOpacity
          style={[styles.actionRow, styles.actionRowLast]}
          activeOpacity={0.7}
          onPress={onRemoveCard}
        >
          <View style={[styles.iconSquircle, styles.iconSquircleRed]}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="3 6 5 6 21 6" />
              <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </Svg>
          </View>
          <Text style={[styles.actionLabel, styles.actionLabelRed]}>Remove Card</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Centered Dark Circular Close Cross Button */}
      <Animated.View
        style={[
          styles.closeWrap,
          {
            transform: [
              { translateY: closeTranslateY },
              { scale: closeScale },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={styles.closeBtn}
          activeOpacity={0.88}
          onPress={handleClose}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="18" y1="6" x2="6" y2="18" />
            <Line x1="6" y1="6" x2="18" y2="18" />
          </Svg>
        </TouchableOpacity>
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
    gap: 10,
  },
  payBillBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1c1a27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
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
    width: '100%',
    borderRadius: 24,
    backgroundColor: '#e6ebf5',
    borderWidth: 1,
    borderColor: '#d6deee',
    paddingHorizontal: 6,
    paddingVertical: 4,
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
    elevation: 4,
  },
});
