import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Line } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { useCards, AppCardItem } from '@/context/CardContext';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import CardStack, { CardStackItem, mapSavedCardsToStackItems } from '@/components/card/CardStack';
import { cardArtForSavedCard } from '@/utils/cardBin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface SavedCardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function SavedCardsScreen({ onNavigate, onBack }: SavedCardsScreenProps) {
  const insets = useSafeAreaInsets();
  const { cards, removeCard } = useCards();
  const [cardToRemove, setCardToRemove] = useState<AppCardItem | null>(null);
  const [selectedCard, setSelectedCard] = useState<AppCardItem | null>(null);
  const expandAnim = useRef(new Animated.Value(0)).current;
  const isAnimatingRef = useRef(false);
  const stackCards = useMemo(() => mapSavedCardsToStackItems(cards), [cards]);

  const unit = SCREEN_WIDTH / 356;
  const cardW = 296 * unit;
  const cardH = 184 * unit;
  const startTop = 282 * unit;
  const extraHalfHeight = (cardW - cardH) / 2;

  // Stable callback (reads latest state via refs) so the memoized CardStack doesn't re-render
  // every card when the details open/close.
  const selectedCardRef = useRef(selectedCard);
  selectedCardRef.current = selectedCard;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const handleOpenCardDetail = useCallback((stackItem: CardStackItem) => {
    if (isAnimatingRef.current || selectedCardRef.current) return;
    const match = cardsRef.current.find((c) => c.id === stackItem.id);
    if (!match) return;
    isAnimatingRef.current = true;
    expandAnim.setValue(0);
    setSelectedCard(match);
    // PERF: start the morph on the frame AFTER the details view mounts, so its first frames
    // aren't swallowed by the mount (same timing/curve as before).
    requestAnimationFrame(() => {
      Animated.timing(expandAnim, {
        toValue: 1,
        duration: 460,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        isAnimatingRef.current = false;
      });
    });
  }, [expandAnim]);

  const handleCloseCardDetail = () => {
    if (isAnimatingRef.current || !selectedCard) return;
    isAnimatingRef.current = true;
    Animated.timing(expandAnim, {
      toValue: 0,
      duration: 420,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      isAnimatingRef.current = false;
      if (finished) {
        setSelectedCard(null);
      }
    });
  };

  const selectedArtId = selectedCard ? cardArtForSavedCard(selectedCard) : undefined;
  const selectedBgColor =
    (selectedCard?.gradient && selectedCard.gradient[0]) || selectedCard?.color || '#18181b';

  const cardTranslateY = expandAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [startTop, extraHalfHeight + 48, extraHalfHeight + 34],
  });
  const cardScale = expandAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 1.08, 1.03],
  });
  const cardRotate = expandAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: ['0deg', '0deg', '90deg'],
  });
  const stackOpacity = expandAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [1, 0.35, 0],
  });
  const detailOpacity = expandAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0, 0, 1],
  });
  const detailTranslateY = expandAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [28, 28, 0],
  });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#ffffff', '#ffffff', '#F4F5F9', '#DFE2EC', '#C3C8DA']}
        locations={[0, 0.44, 0.68, 0.86, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top > 0 ? insets.top + 8 : Platform.OS === 'android' ? 44 : 52 },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              if (selectedCard) {
                handleCloseCardDetail();
              } else {
                onBack?.();
              }
            }}
            activeOpacity={0.8}
          >
            <CikkaIcon name="ArrowLeft" color="#0f172a" size={18} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {selectedCard ? 'Card Details' : `Saved Cards (${cards.length})`}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.headerAddBtn}
          onPress={() => onNavigate?.('add-card')}
          activeOpacity={0.85}
        >
          <CikkaIcon name="PlusCircle" color="#fff" size={15} />
          <Text style={styles.headerAddBtnText}>Add card</Text>
        </TouchableOpacity>
      </View>

      {/* Stack + Animated Expanded Card Detail */}
      <View style={{ flex: 1 }}>
        <Animated.View
          pointerEvents={selectedCard ? 'none' : 'auto'}
          style={{ flex: 1, opacity: stackOpacity }}
        >
          {cards.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No Cards Saved</Text>
              <Text style={styles.emptySub}>
                Link your credit cards to track dues and earn rewards.
              </Text>
            </View>
          ) : (
            <CardStack
              cards={stackCards}
              fullScreen
              hiddenCardId={selectedCard?.id}
              onCardPress={handleOpenCardDetail}
              style={{ backgroundColor: 'transparent' }}
            />
          )}
        </Animated.View>

        {selectedCard && (
          <ScrollView
            style={StyleSheet.absoluteFill}
            contentContainerStyle={[
              styles.detailScrollContent,
              { paddingBottom: Math.max(insets.bottom + 32, 40) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* Card Moves Up, Scales Up, Then Tilts Vertically; Tap Again to Return Smoothly */}
            <TouchableWithoutFeedback onPress={handleCloseCardDetail}>
              <Animated.View
                style={[
                  styles.morphCard,
                  {
                    width: cardW,
                    height: cardH,
                    borderRadius: 12 * unit,
                    backgroundColor: selectedBgColor,
                    transform: [
                      { translateY: cardTranslateY },
                      { scale: cardScale },
                      { rotate: cardRotate },
                    ],
                  },
                ]}
              >
                {selectedArtId ? (
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <CardArtLayer artId={selectedArtId} />
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.22)' }]} />
                  </View>
                ) : null}

                <View style={[styles.vertCardInner, { padding: 18 * unit }]}>
                  <View>
                    <Text style={[styles.vertBankName, { fontSize: 18 * unit }]} numberOfLines={1}>
                      {selectedCard.bankName || selectedCard.name}
                    </Text>
                    <Text style={[styles.vertCardStatus, { fontSize: 12 * unit }]} numberOfLines={1}>
                      {selectedCard.name}
                    </Text>
                  </View>

                  <View style={styles.vertCardFooter}>
                    <Text style={[styles.vertCardNumber, { fontSize: 13 * unit }]}>
                      •••• •••• •••• {selectedCard.last4}
                    </Text>
                    <Text style={[styles.vertMetaValue, { fontSize: 11 * unit }]}>
                      EXP {selectedCard.expiry}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            </TouchableWithoutFeedback>

            {/* Card Details Panel Below Rotated Card */}
            <Animated.View
              style={[
                styles.detailPanel,
                {
                  marginTop: extraHalfHeight * 2 + 44,
                  opacity: detailOpacity,
                  transform: [{ translateY: detailTranslateY }],
                },
              ]}
            >
              <View style={styles.detailHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailCardTitle}>
                    {selectedCard.bankName || selectedCard.name}
                  </Text>
                  <Text style={styles.detailCardSub}>{selectedCard.name}</Text>
                </View>
                <View style={styles.networkBadge}>
                  <Text style={styles.networkBadgeText}>
                    {(selectedCard.network || 'CARD').toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.detailGrid}>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Card Number</Text>
                  <Text style={styles.detailValue}>•••• {selectedCard.last4}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Expiry</Text>
                  <Text style={styles.detailValue}>{selectedCard.expiry}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Outstanding</Text>
                  <Text style={styles.detailValue}>
                    {selectedCard.dueAmount || selectedCard.balance || '₹0.00'}
                  </Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Due Status</Text>
                  <Text style={styles.detailValue}>
                    {selectedCard.dueText || selectedCard.dueDate || 'Up to date'}
                  </Text>
                </View>
                {selectedCard.limit ? (
                  <View style={styles.detailCell}>
                    <Text style={styles.detailLabel}>Credit Limit</Text>
                    <Text style={styles.detailValue}>{selectedCard.limit}</Text>
                  </View>
                ) : null}
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Cardholder</Text>
                  <Text style={styles.detailValue} numberOfLines={1}>
                    {selectedCard.cardholder || 'Cikka Member'}
                  </Text>
                </View>
              </View>

              <View style={styles.detailActions}>
                <TouchableOpacity
                  style={styles.payBillBtn}
                  activeOpacity={0.86}
                  onPress={() => onNavigate?.('pay')}
                >
                  <Text style={styles.payBillBtnText}>Pay Card Bill</Text>
                </TouchableOpacity>

                {cards.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeOutlineBtn}
                    activeOpacity={0.82}
                    onPress={() => setCardToRemove(selectedCard)}
                  >
                    <CikkaIcon name="Trash2" color="#ef4444" size={16} />
                    <Text style={styles.removeOutlineBtnText}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          </ScrollView>
        )}
      </View>

      {/* ── CARD REMOVAL BLURRED WARNING POPUP ── */}
      <Modal
        visible={!!cardToRemove}
        transparent
        animationType="fade"
        onRequestClose={() => setCardToRemove(null)}
      >
        <View style={styles.blurModalOverlay}>
          <TouchableWithoutFeedback onPress={() => setCardToRemove(null)}>
            <BlurView
              intensity={Platform.OS === 'ios' ? 45 : 30}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          </TouchableWithoutFeedback>

          <BottomSlideSheet visible={Boolean(cardToRemove)} style={styles.warningCardSheet}>
            <View style={styles.warningIconCircle}>
              <Svg
                width={28}
                height={28}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ef4444"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M10.29 3.86L1.82 18a2 2 0 0 1 1.71 3h16.94a2 2 0 0 1 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <Line x1="12" y1="9" x2="12" y2="13" />
                <Line x1="12" y1="17" x2="12.01" y2="17" />
              </Svg>
            </View>

            <Text style={styles.warningSheetTitle}>Remove Card</Text>
            <Text style={styles.warningSheetDesc}>
              Your <Text style={{ fontWeight: '800', color: '#111827' }}>{cardToRemove?.name || 'Card'}</Text> card will be removed and you can add it further by adding the correct details.
            </Text>

            <View style={{ width: '100%', gap: 10, marginTop: 20 }}>
              <TouchableOpacity
                style={styles.warningConfirmBtn}
                activeOpacity={0.88}
                onPress={async () => {
                  if (cardToRemove) {
                    const removedId = cardToRemove.id;
                    await removeCard(removedId);
                    setCardToRemove(null);
                    if (selectedCard?.id === removedId) {
                      handleCloseCardDetail();
                    }
                  }
                }}
              >
                <Text style={styles.warningConfirmBtnText}>OK, understand</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.warningCancelBtn}
                activeOpacity={0.7}
                onPress={() => setCardToRemove(null)}
              >
                <Text style={styles.warningCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </BottomSlideSheet>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 19, fontWeight: '700', color: '#0f172a' },
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#1f2329',
    borderWidth: 1,
    borderColor: '#323842',
  },
  headerAddBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  detailScrollContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  morphCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 14,
  },
  vertCardInner: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  vertBankName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.4,
  },
  vertCardStatus: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.72)',
    letterSpacing: 0.8,
    marginTop: 3,
  },
  vertCardMiddle: {
    gap: 14,
  },
  emvChip: {
    width: 36,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#f59e0b',
    opacity: 0.9,
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  emvChipLine: {
    height: 1.5,
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: 1,
  },
  vertCardNumber: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#ffffff',
    letterSpacing: 1.4,
  },
  vertCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  vertMetaLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  vertMetaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },

  detailPanel: {
    width: '100%',
    marginTop: 22,
    backgroundColor: '#f8fafc',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  detailCardSub: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  networkBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'transparent',
  },
  networkBadgeText: {
    fontSize: 11,
    fontWeight: '400',
    color: '#000000',
    letterSpacing: 0.6,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  detailCell: {
    width: '48%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  detailActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  payBillBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#1f2329',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBillBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  removeOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  removeOutlineBtnText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700',
  },

  blurModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  warningCardSheet: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 24,
  },
  warningIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  warningSheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  warningSheetDesc: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  warningConfirmBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  warningConfirmBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  warningCancelBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 72,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 19,
  },
});
