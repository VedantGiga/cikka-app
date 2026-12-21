import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { BlurView } from 'expo-blur';
import Svg, { Line, Path, Polyline, Rect } from 'react-native-svg';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { HoldToDeleteButton } from '@/components/pay/HoldToDeleteButton';

import { hitSlopFor } from '@/constants/touch';
export interface RemoveCardConfirmModalProps {
  /** The card being removed; the modal is visible while this is set. */
  card: { id: string; name?: string; last4?: string } | null;
  onClose: () => void;
  /** Runs after the user holds the delete button to completion. */
  onConfirm: (card: { id: string; name?: string; last4?: string }) => void | Promise<void>;
}

/**
 * The one "Remove Card" confirmation, shared by Cikka Pay and the Home Card Details screen
 * so the two can never drift apart.
 */
export function RemoveCardConfirmModal({ card, onClose, onConfirm }: RemoveCardConfirmModalProps) {
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 560;

  return (
    <Modal visible={!!card} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.blurModalOverlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <BlurView intensity={12} tint="dark" style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <BottomSlideSheet
          visible={Boolean(card)}
          style={[styles.warningCardSheet, isTablet && { maxWidth: 440, borderRadius: 32, paddingHorizontal: 30, paddingTop: 30, paddingBottom: 24 }]}
        >
          <TouchableOpacity hitSlop={hitSlopFor(32)}
            style={[styles.warningCloseBtn, isTablet && { top: 20, right: 20, width: 36, height: 36, borderRadius: 18 }]}
            activeOpacity={0.7}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Svg width={isTablet ? 18 : 16} height={isTablet ? 18 : 16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="18" y1="6" x2="6" y2="18" />
              <Line x1="6" y1="6" x2="18" y2="18" />
            </Svg>
          </TouchableOpacity>

          <View style={{ marginBottom: isTablet ? 16 : 12, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={isTablet ? 32 : 26} height={isTablet ? 32 : 26} viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="3 6 5 6 21 6" />
              <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              <Line x1="10" y1="11" x2="10" y2="17" />
              <Line x1="14" y1="11" x2="14" y2="17" />
            </Svg>
          </View>

          <Text style={[styles.warningSheetTitle, isTablet && { fontSize: 23 }]}>Remove Card</Text>

          {card ? (
            <View style={[styles.warningCardPill, isTablet && { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, marginBottom: 14 }]}>
              <Svg width={isTablet ? 16 : 14} height={isTablet ? 16 : 14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="2" y="5" width="20" height="14" rx="2" />
                <Line x1="2" y1="10" x2="22" y2="10" />
              </Svg>
              <Text style={[styles.warningCardPillName, isTablet && { fontSize: 15 }]} numberOfLines={1}>
                {card.name || 'Card'}
              </Text>
              {card.last4 ? (
                <Text style={[styles.warningCardPillDigits, isTablet && { fontSize: 14 }]}>
                  •••• {card.last4}
                </Text>
              ) : null}
            </View>
          ) : null}

          <Text style={[styles.warningSheetDesc, isTablet && { fontSize: 16, lineHeight: 23, maxWidth: 340 }]}>
            This card will be unlinked from Cikka Pay. You can add it again anytime.
          </Text>

          <View style={{ width: '100%', gap: isTablet ? 10 : 8, marginTop: isTablet ? 26 : 22 }}>
            <HoldToDeleteButton
              label="Hold to delete"
              deletingLabel="Removing..."
              height={isTablet ? 56 : 50}
              borderRadius={isTablet ? 18 : 15}
              fontSize={isTablet ? 17 : 15}
              onComplete={async () => {
                if (card) await onConfirm(card);
              }}
            />

            <TouchableOpacity hitSlop={hitSlopFor(40)}
              style={[styles.warningCancelBtn, isTablet && { height: 48 }]}
              activeOpacity={0.65}
              onPress={onClose}
            >
              <Text style={[styles.warningCancelBtnText, isTablet && { fontSize: 16 }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </BottomSlideSheet>
      </View>
    </Modal>
  );
}

export default RemoveCardConfirmModal;

const styles = StyleSheet.create({
  blurModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 8, 20, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  warningCardSheet: {
    width: '100%',
    maxWidth: 336,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    paddingTop: 28,
    paddingBottom: 18,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 32,
    elevation: 24,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
  },
  warningCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f4f5f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningSheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.4,
    marginBottom: 10,
    textAlign: 'center',
  },
  warningCardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    maxWidth: '100%',
  },
  warningCardPillName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    flexShrink: 1,
  },
  warningCardPillDigits: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
    fontVariant: ['tabular-nums'],
  },
  warningSheetDesc: {
    fontSize: 13.5,
    color: '#64748b',
    lineHeight: 19.5,
    textAlign: 'center',
    fontWeight: '500',
    maxWidth: 256,
  },
  warningCancelBtn: {
    height: 40,
    borderRadius: 12,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
});
