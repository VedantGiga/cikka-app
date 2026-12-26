import CardStack, { CardStackItem, mapSavedCardsToStackItems } from '@/components/card/CardStack';
import { CardArtLayer, loadPresetArtMap, presetArtKey } from '@/components/card/LifestyleCardArt';
import { CikkaIcon } from '@/components/CikkaComponents';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { AtelierSkin } from '@/components/pay/atelier/AtelierCardSurface';
import { resolveBankGradient } from '@/components/pay/CikkaPayDeck3D';
import { HoldToDeleteButton } from '@/components/pay/HoldToDeleteButton';
import { CardArtMap, getPalette, loadCardArtMap } from '@/constants/cardAtelier';
import { AppCardItem, useCards } from '@/context/CardContext';
import { cardArtForSavedCard } from '@/utils/cardBin';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Reanimated, {
  Easing as ReanimatedEasing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path, Polyline, Rect } from 'react-native-svg';


export interface SavedCardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function SavedCardsScreen({ onNavigate, onBack }: SavedCardsScreenProps) {
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const unit = Math.min(1.24, Math.max(0.84, (screenWidth || 356) / 356));
  const { cards, removeCard } = useCards();
  const [cardToRemove, setCardToRemove] = useState<AppCardItem | null>(null);
  const [selectedCard, setSelectedCard] = useState<AppCardItem | null>(null);
  const [revealStackCard, setRevealStackCard] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const detailScrollRef = useRef<ScrollView>(null);
  const [cardArtMap, setCardArtMap] = useState<CardArtMap>({});
  const [presetArtMap, setPresetArtMap] = useState<Record<string, string>>({});
  const [stackLayout, setStackLayout] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const expandAnim = useSharedValue(0);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    let alive = true;
    loadCardArtMap().then((m) => alive && setCardArtMap(m));
    loadPresetArtMap().then((m) => alive && setPresetArtMap(m));
    return () => {
      alive = false;
    };
  }, [cards.length]);

  const stackCards = useMemo(
    () => mapSavedCardsToStackItems(cards, { artMap: cardArtMap, presetArtMap }),
    [cards, cardArtMap, presetArtMap]
  );

  // Responsive unit matching CardStack 1:1 so morphing lands with zero sub-pixel shift
  const stackUnit = stackLayout.width > 0 ? stackLayout.width / 356 : unit;
  const cardW = 296 * stackUnit;
  const cardH = 184 * stackUnit;
  const startTop = 282 * stackUnit;
  const frontCardBottom = startTop + cardH;
  const extraHalfHeight = (cardW - cardH) / 2;

  const tapHintTop =
    stackLayout.height > 0
      ? Math.max(
        frontCardBottom + 18,
        Math.min(
          frontCardBottom + Math.max(28, (stackLayout.height - frontCardBottom) * 0.52),
          stackLayout.height - Math.max(insets.bottom + 24, 36)
        )
      )
      : undefined;

  // Stable callback (reads latest state via refs) so the memoized CardStack doesn't re-render
  // every card when the details open/close.
  const selectedCardRef = useRef(selectedCard);
  selectedCardRef.current = selectedCard;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const finishOpenAnim = useCallback(() => {
    isAnimatingRef.current = false;
    setIsMorphing(false);
  }, []);

  const finishCloseAnim = useCallback((finished?: boolean) => {
    isAnimatingRef.current = false;
    if (finished) {
      // Reveal the underlying StackCard first, wait two frames so Reanimated's
      // UI-thread worklet commits opacity: 1 on StackCard, then unmount morphCard.
      setRevealStackCard(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSelectedCard(null);
          setRevealStackCard(false);
          setIsMorphing(false);
        });
      });
    } else {
      setIsMorphing(false);
    }
  }, []);

  const handleOpenCardDetail = useCallback((stackItem: CardStackItem) => {
    if (isAnimatingRef.current || selectedCardRef.current) return;
    const match = cardsRef.current.find((c) => c.id === stackItem.id);
    if (!match) return;
    isAnimatingRef.current = true;
    setRevealStackCard(false);
    setIsMorphing(true);
    expandAnim.value = 0;
    setSelectedCard(match);
    // Start the UI-thread morph on the frame after the detail view mounts
    requestAnimationFrame(() => {
      expandAnim.value = withTiming(
        1,
        { duration: 380, easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1) },
        () => {
          runOnJS(finishOpenAnim)();
        }
      );
    });
  }, [expandAnim, finishOpenAnim]);

  const handleCloseCardDetail = () => {
    if (isAnimatingRef.current || !selectedCard) return;
    isAnimatingRef.current = true;
    setIsMorphing(true);
    detailScrollRef.current?.scrollTo({ y: 0, animated: false });
    expandAnim.value = withTiming(
      0,
      { duration: 340, easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1) },
      (finished) => {
        runOnJS(finishCloseAnim)(finished);
      }
    );
  };

  const selectedAtelierArt = selectedCard ? cardArtMap[selectedCard.id] : undefined;
  const selectedAtelierPalette = selectedAtelierArt ? getPalette(selectedAtelierArt.paletteId) : null;
  const selectedArtId =
    selectedCard && !selectedAtelierArt
      ? cardArtForSavedCard(selectedCard) || presetArtMap[presetArtKey(selectedCard)]
      : undefined;
  const selectedGradient = selectedCard ? resolveBankGradient(selectedCard) : undefined;
  const selectedBgColor =
    (selectedAtelierPalette && selectedAtelierPalette.colors[0]) ||
    (selectedGradient && selectedGradient[0]) ||
    (selectedCard?.gradient && selectedCard.gradient[0]) ||
    selectedCard?.color ||
    '#18181b';
  const selectedContrast = useMemo(
    () =>
      resolveCardContrast({
        artId: selectedArtId,
        palette: selectedAtelierPalette,
        colors: selectedGradient ?? selectedCard?.gradient,
        color: selectedBgColor,
      }),
    [selectedArtId, selectedAtelierPalette, selectedGradient, selectedCard?.gradient, selectedBgColor]
  );

  const stackStageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandAnim.value, [0, 0.15, 1], [1, 0, 0], Extrapolation.CLAMP),
  }));

  const morphCardStyle = useAnimatedStyle(() => {
    const p = expandAnim.value;
    const translateY = interpolate(p, [0, 1], [startTop, extraHalfHeight + 34], Extrapolation.CLAMP);
    const rotateDeg = interpolate(p, [0, 1], [0, 90], Extrapolation.CLAMP);
    return {
      transform: [
        { translateY },
        { rotate: `${rotateDeg}deg` },
      ],
    };
  });

  const detailPanelStyle = useAnimatedStyle(() => {
    const p = expandAnim.value;
    return {
      opacity: interpolate(p, [0, 0.45, 1], [0, 0, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(p, [0, 0.45, 1], [24, 24, 0], Extrapolation.CLAMP) },
      ],
    };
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
      <View
        style={styles.stackStage}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width !== stackLayout.width || height !== stackLayout.height) {
            setStackLayout({ width, height });
          }
        }}
      >
        <Reanimated.View
          pointerEvents={selectedCard ? 'none' : 'auto'}
          style={[styles.stackStage, stackStageStyle]}
        >
          {cards.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No Cards Saved</Text>
              <Text style={styles.emptySub}>
                Link your credit cards to track dues and earn rewards.
              </Text>
            </View>
          ) : (
            <>
              <CardStack
                cards={stackCards}
                fullScreen
                hiddenCardId={revealStackCard ? null : selectedCard?.id}
                onCardPress={handleOpenCardDetail}
                style={{ backgroundColor: 'transparent' }}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.tapHintWrap,
                  tapHintTop !== undefined
                    ? { top: tapHintTop }
                    : { bottom: Math.max(insets.bottom + 34, 46) },
                ]}
              >
                <Text style={styles.tapHintText}>Tap on the card for details</Text>
              </View>
            </>
          )}
        </Reanimated.View>

        {selectedCard && (
          <ScrollView
            ref={detailScrollRef}
            style={StyleSheet.absoluteFill}
            contentContainerStyle={[
              styles.detailScrollContent,
              { paddingBottom: Math.max(insets.bottom + 32, 40) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* Card Moves Up, Scales Up, and Rotates Smoothly on UI Thread; Tap Again to Return */}
            <TouchableWithoutFeedback onPress={handleCloseCardDetail}>
              <Reanimated.View
                style={[
                  styles.morphCard,
                  {
                    width: cardW,
                    height: cardH,
                    borderRadius: 14 * stackUnit,
                    backgroundColor: selectedBgColor,
                  },
                  (isMorphing || revealStackCard) && styles.morphCardHandoff,
                  morphCardStyle,
                ]}
              >
                {!selectedArtId && !selectedAtelierArt && selectedGradient ? (
                  <LinearGradient
                    pointerEvents="none"
                    colors={selectedGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                ) : null}

                {selectedAtelierArt ? (
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <AtelierSkin art={selectedAtelierArt} />
                  </View>
                ) : selectedArtId ? (
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <CardArtLayer artId={selectedArtId} />
                    {selectedContrast.artScrimColor ? (
                      <View
                        style={[
                          StyleSheet.absoluteFill,
                          { backgroundColor: selectedContrast.artScrimColor },
                        ]}
                      />
                    ) : null}
                  </View>
                ) : null}

                <View style={[styles.vertCardInner, { padding: 18 * stackUnit }]}>
                  <View>
                    <Text
                      style={[
                        styles.vertBankName,
                        { fontSize: 18 * stackUnit, color: selectedContrast.topLeftInk },
                        selectedArtId ? textHaloForInk(selectedContrast.topLeftInk) : null,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedCard.bankName || selectedCard.name}
                    </Text>
                    <Text
                      style={[
                        styles.vertCardStatus,
                        {
                          fontSize: 12 * stackUnit,
                          marginTop: 2 * stackUnit,
                          color: withAlpha(
                            selectedContrast.topLeftInk,
                            selectedContrast.isLight ? 0.74 : 0.78
                          ),
                        },
                        selectedArtId ? textHaloForInk(selectedContrast.topLeftInk) : null,
                      ]}
                      numberOfLines={1}
                    >
                      {selectedCard.name}
                    </Text>
                  </View>

                  <View style={styles.vertCardFooter}>
                    <Text
                      style={[
                        styles.vertCardNumber,
                        { fontSize: 13 * stackUnit, color: selectedContrast.bottomLeftInk },
                        selectedArtId ? textHaloForInk(selectedContrast.bottomLeftInk) : null,
                      ]}
                    >
                      •••• •••• •••• {selectedCard.last4}
                    </Text>
                    <Reanimated.Text
                      style={[
                        styles.vertMetaValue,
                        {
                          fontSize: 11 * stackUnit,
                          color: withAlpha(selectedContrast.bottomRightInk, 0.84),
                        },
                        selectedArtId ? textHaloForInk(selectedContrast.bottomRightInk) : null,
                        detailPanelStyle,
                      ]}
                    >
                      EXP {selectedCard.expiry}
                    </Reanimated.Text>
                  </View>
                </View>
              </Reanimated.View>
            </TouchableWithoutFeedback>

            {/* Card Details Panel Below Rotated Card */}
            <Reanimated.View
              style={[
                styles.detailPanel,
                {
                  marginTop: extraHalfHeight * 2 + 44,
                },
                detailPanelStyle,
              ]}
            >
              <View style={styles.detailHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailCardTitle}>
                    {selectedCard.bankName || selectedCard.name}
                  </Text>
                  <Text style={styles.detailCardSub}>{selectedCard.name}</Text>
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
            </Reanimated.View>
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
            <TouchableOpacity
              style={styles.warningCloseBtn}
              activeOpacity={0.7}
              onPress={() => setCardToRemove(null)}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>

            <View style={styles.warningIconPlain}>
              <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="3 6 5 6 21 6" />
                <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <Line x1="10" y1="11" x2="10" y2="17" />
                <Line x1="14" y1="11" x2="14" y2="17" />
              </Svg>
            </View>

            <Text style={styles.warningSheetTitle}>Remove Card</Text>

            {cardToRemove ? (
              <View style={styles.warningCardPill}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="2" y="5" width="20" height="14" rx="2" />
                  <Line x1="2" y1="10" x2="22" y2="10" />
                </Svg>
                <Text style={styles.warningCardPillName} numberOfLines={1}>
                  {cardToRemove.name || 'Card'}
                </Text>
                {cardToRemove.last4 ? (
                  <Text style={styles.warningCardPillDigits}>•••• {cardToRemove.last4}</Text>
                ) : null}
              </View>
            ) : null}

            <Text style={styles.warningSheetDesc}>
              This card will be unlinked from Cikka Pay. You can add it again anytime.
            </Text>

            <View style={{ width: '100%', gap: 8, marginTop: 22 }}>
              <HoldToDeleteButton
                label="Hold to delete"
                deletingLabel="Removing..."
                height={50}
                borderRadius={15}
                fontSize={15}
                onComplete={async () => {
                  if (cardToRemove) {
                    const removedId = cardToRemove.id;
                    await removeCard(removedId);
                    setCardToRemove(null);
                    if (selectedCard?.id === removedId) {
                      handleCloseCardDetail();
                    }
                  }
                }}
              />

              <TouchableOpacity
                style={styles.warningCancelBtn}
                activeOpacity={0.65}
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

  stackStage: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
  },
  tapHintWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapHintText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
    letterSpacing: 0.2,
  },

  detailScrollContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 0,
  },
  morphCard: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 8,
  },
  morphCardHandoff: {
    shadowOpacity: 0,
    elevation: 0,
  },
  vertCardInner: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  vertBankName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  vertCardStatus: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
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
    fontSize: 13,
    color: '#ffffff',
    letterSpacing: 1.5,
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
  warningIconPlain: {
    marginBottom: 12,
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
