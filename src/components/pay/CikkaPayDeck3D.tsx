import { CIKKA_BANKS } from '@/components/home/BankPickerModal';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface CardItem {
  id: string;
  name: string;
  cardType?: string;
  last4: string;
  dueText: string;
  balance: string;
  dueAmount?: string;
  minDue?: string;
  dueDate?: string;
  cardholder?: string;
  registeredNumber?: string;
  billNumber?: string;
  gradient: [string, string];
  network: 'mastercard' | 'visa' | 'rupay' | 'amex';
}

interface CikkaPayDeck3DProps {
  cards: CardItem[];
  currentIndex: number;
  onCardChange: (index: number) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isFlipped?: boolean;
  defaultRegisteredNumber?: string;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

// Sizing: Crisp card deck with clean separation and side peek matching reference image
export const CARD_W = 280;
export const CARD_H = 164;
export const SPACING = 290;

export function CikkaPayDeck3D({
  cards,
  currentIndex,
  onCardChange,
  isExpanded,
  onToggleExpand,
  isFlipped = false,
  defaultRegisteredNumber,
  onDragStart,
  onDragEnd,
}: CikkaPayDeck3DProps) {
  // Use mutable refs so PanResponder callbacks ALWAYS see the latest state
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const isExpandedRef = useRef(isExpanded);
  isExpandedRef.current = isExpanded;

  const isDraggingRef = useRef(false);
  const hasMovedRef = useRef(false);
  const animatingToIndexRef = useRef<number | null>(null);
  const [isDraggingState, setIsDraggingState] = useState(false);

  // Continuous carousel position:
  // Card 0: 0, Card 1: -SPACING, Card 2: -2 * SPACING
  const animX = useRef(new Animated.Value(-currentIndex * SPACING)).current;
  const expandAnim = useRef(new Animated.Value(isExpanded ? 1 : 0)).current;
  const flipAnim = useRef(new Animated.Value(isFlipped ? 1 : 0)).current;

  // Sync animX if currentIndex changes externally or on card select
  useEffect(() => {
    if (isDraggingRef.current) return;
    if (animatingToIndexRef.current === currentIndex) {
      animatingToIndexRef.current = null;
      return;
    }
    animatingToIndexRef.current = null;
    Animated.spring(animX, {
      toValue: -currentIndex * SPACING,
      damping: 24,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [currentIndex]);

  useEffect(() => {
    Animated.spring(expandAnim, {
      toValue: isExpanded ? 1 : 0,
      damping: 20,
      mass: 0.8,
      stiffness: 190,
      useNativeDriver: true,
    }).start();
  }, [isExpanded]);

  useEffect(() => {
    Animated.timing(flipAnim, {
      toValue: isFlipped ? 1 : 0,
      duration: 560,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start();
  }, [isFlipped]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => {
        if (isExpandedRef.current) return false;
        // Claim as soon as horizontal swipe exceeds 4px and dominates vertical motion
        return (
          Math.abs(gesture.dx) > 4 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 0.6
        );
      },
      onMoveShouldSetPanResponderCapture: (_, gesture) => {
        if (isExpandedRef.current) return false;
        return (
          Math.abs(gesture.dx) > 4 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 0.6
        );
      },
      // Never allow parent ScrollView to steal the gesture once dragging starts!
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        if (isExpandedRef.current) return;
        isDraggingRef.current = true;
        hasMovedRef.current = false;
        setIsDraggingState(true);
        onDragStart?.();
        animX.stopAnimation();
      },
      onPanResponderMove: (_, gesture) => {
        if (isExpandedRef.current || !isDraggingRef.current) return;
        if (Math.abs(gesture.dx) > 4) {
          hasMovedRef.current = true;
        }
        const curIdx = currentIndexRef.current;
        const currentTargetX = -curIdx * SPACING;
        let newX = currentTargetX + gesture.dx;

        // Soft elastic edge friction if dragging beyond ends
        const minX = -(cardsRef.current.length - 1) * SPACING;
        const maxX = 0;
        if (newX > maxX) {
          newX = maxX + (newX - maxX) * 0.28;
        } else if (newX < minX) {
          newX = minX + (newX - minX) * 0.28;
        }
        animX.setValue(newX);
      },
      onPanResponderRelease: (_, gesture) => {
        if (isExpandedRef.current || !isDraggingRef.current) return;
        const curIdx = currentIndexRef.current;
        const totalCards = cardsRef.current.length;
        let nextIndex = curIdx;

        // Responsive fling threshold: > 28px drag or flick velocity (|vx| > 0.18)
        if (gesture.dx < -28 || gesture.vx < -0.18) {
          nextIndex = Math.min(curIdx + 1, totalCards - 1);
        } else if (gesture.dx > 28 || gesture.vx > 0.18) {
          nextIndex = Math.max(curIdx - 1, 0);
        }

        // Wide swipe multi-card jump
        if (Math.abs(gesture.dx) > SPACING * 0.6) {
          const cardsMoved = Math.round(-gesture.dx / SPACING);
          nextIndex = Math.max(0, Math.min(totalCards - 1, curIdx + cardsMoved));
        }

        isDraggingRef.current = false;
        setIsDraggingState(false);
        animatingToIndexRef.current = nextIndex;
        onDragEnd?.();

        Animated.spring(animX, {
          toValue: -nextIndex * SPACING,
          damping: 24,
          stiffness: 240,
          mass: 0.8,
          useNativeDriver: true,
        }).start();

        if (nextIndex !== curIdx) {
          onCardChange(nextIndex);
        }

        setTimeout(() => {
          hasMovedRef.current = false;
        }, 120);
      },
      onPanResponderTerminate: () => {
        if (!isDraggingRef.current) return;
        const curIdx = currentIndexRef.current;
        isDraggingRef.current = false;
        setIsDraggingState(false);
        animatingToIndexRef.current = curIdx;
        onDragEnd?.();

        Animated.spring(animX, {
          toValue: -curIdx * SPACING,
          damping: 24,
          stiffness: 240,
          mass: 0.8,
          useNativeDriver: true,
        }).start();

        setTimeout(() => {
          hasMovedRef.current = false;
        }, 120);
      },
    })
  ).current;

  const resolveBankGradient = (card: CardItem): [string, string, ...string[]] => {
    const rawName = (card.name || '').toLowerCase().trim();
    const rawBank = ((card as any).bankName || '').toLowerCase().trim();
    const rawType = ((card as any).bankType || '').toLowerCase().trim();

    const match = CIKKA_BANKS.find((b) => {
      if (b.id === 'other') return false;
      if (rawType && b.id === rawType) return true;
      if (rawName && (rawName.includes(b.id) || b.name.toLowerCase().includes(rawName))) return true;
      if (rawBank && (rawBank.includes(b.id) || b.name.toLowerCase().includes(rawBank))) return true;
      return false;
    });

    if (match) return match.bgGradient;
    if (card.gradient && card.gradient.length >= 2) return card.gradient;
    return ['#18181b', '#27272a', '#09090b'];
  };

  const renderCardContent = (card: CardItem) => {
    const cardGradientColors = resolveBankGradient(card);

    return (
      <LinearGradient
        colors={cardGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardGradient}
      >
        {/* Row 1: Bank Name & Due Tag */}
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardNameText} numberOfLines={1}>
            {card.name.toUpperCase()}
          </Text>
          <Text style={styles.dueTagText}>
            {card.dueText ? card.dueText.replace(/^due\s+/i, '') : 'in 4 days'}
          </Text>
        </View>

        {/* Row 2: Total Due & Minimum Payable */}
        <View style={styles.cardBalanceWrap}>
          <View style={styles.cardBalanceRow}>
            <View>
              <Text style={styles.totalDueLabel}>TOTAL DUE</Text>
              <Text style={styles.balanceAmountText}>{card.balance || card.dueAmount || '₹0.00'}</Text>
            </View>
            {card.minDue && card.minDue !== '₹0.00' && card.minDue !== '₹0' && card.minDue !== '0' ? (
              <View style={styles.minDueWrap}>
                <Text style={styles.minDueLabel}>MIN PAYABLE</Text>
                <Text style={styles.minDueAmountText}>{card.minDue}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Row 3: Number & Network Logo */}
        <View style={styles.cardFooterRow}>
          <Text style={styles.cardNumberText}>
            •••• •••• •••• {card.last4}
          </Text>
          <View style={styles.networkLogoWrap}>
            {card.network === 'visa' ? (
              <Svg width={28} height={16} viewBox="0 0 28 16">
                <Circle cx="8" cy="8" r="7" fill="#1434cb" opacity={0.9} />
                <Circle cx="20" cy="8" r="7" fill="#f79e1b" opacity={0.85} />
              </Svg>
            ) : (
              <Svg width={28} height={16} viewBox="0 0 28 16">
                <Circle cx="8" cy="8" r="7" fill="#eb001b" opacity={0.95} />
                <Circle cx="20" cy="8" r="7" fill="#f79e1b" opacity={0.9} />
              </Svg>
            )}
          </View>
        </View>
      </LinearGradient>
    );
  };

  // Strictly 3 cards: indices 0, 1, 2
  // We map each card index i to its dynamic position:
  // s_i = (animX + i * SPACING) / SPACING
  return (
    <View
      pointerEvents="auto"
      style={[
        styles.deckContainer,
        Platform.OS === 'web' && ({
          cursor: isDraggingState ? 'grabbing' : 'pointer',
        } as any),
      ]}
      {...(!isExpanded ? panResponder.panHandlers : {})}
    >
      {cards.map((card, index) => {
        const cardOffset = index * SPACING;
        const relativeX = Animated.add(animX, cardOffset);

        // 1:1 linear physical horizontal translation with zero distortion
        const translateX = relativeX;

        // 3D Arc Angle: -SPACING -> +12deg, 0 -> 0deg, +SPACING -> -12deg
        const rotateY = relativeX.interpolate({
          inputRange: [-SPACING * 2, -SPACING, 0, SPACING, SPACING * 2],
          outputRange: ['18deg', '12deg', '0deg', '-12deg', '-18deg'],
        });

        // Scale: Center is 1.0, peeks are 0.88, beyond is 0.78
        const scale = relativeX.interpolate({
          inputRange: [-SPACING * 2, -SPACING, 0, SPACING, SPACING * 2],
          outputRange: [0.78, 0.88, 1, 0.88, 0.78],
        });

        // Opacity: Center is 1.0, peeks are 0.95, beyond fades gracefully
        const opacity = relativeX.interpolate({
          inputRange: [
            -SPACING * 2.2,
            -SPACING * 1.5,
            -SPACING,
            0,
            SPACING,
            SPACING * 1.5,
            SPACING * 2.2,
          ],
          outputRange: [0, 0.5, 0.95, 1, 0.95, 0.5, 0],
        });

        const isCurrentCenter = index === currentIndex;
        const translateY = isCurrentCenter
          ? expandAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -10],
            extrapolate: 'clamp',
          })
          : 0;

        const expandScale = isCurrentCenter
          ? expandAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.05],
            extrapolate: 'clamp',
          })
          : 1;

        const flipScale = isCurrentCenter
          ? flipAnim.interpolate({
            inputRange: [0, 0.45, 1],
            outputRange: [1, 1.24, 1.18],
            extrapolate: 'clamp',
          })
          : 1;

        const flipRotateX = isCurrentCenter
          ? flipAnim.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: ['0deg', '-12deg', '0deg'],
          })
          : '0deg';

        const flipRotateZ = isCurrentCenter
          ? flipAnim.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: ['0deg', '2.5deg', '0deg'],
          })
          : '0deg';

        const frontFlipRotateY = isCurrentCenter
          ? flipAnim.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', '180deg'],
          })
          : '0deg';

        const backFlipRotateY = isCurrentCenter
          ? flipAnim.interpolate({
            inputRange: [0, 1],
            outputRange: ['180deg', '360deg'],
          })
          : '180deg';

        const expandTranslateX = !isCurrentCenter
          ? expandAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, index < currentIndex ? -360 : 360],
            extrapolate: 'clamp',
          })
          : 0;

        const expandOpacity = !isCurrentCenter
          ? expandAnim.interpolate({
            inputRange: [0, 0.4, 1],
            outputRange: [1, 0.2, 0],
            extrapolate: 'clamp',
          })
          : 1;

        const finalScale = Animated.multiply(Animated.multiply(scale, expandScale), flipScale);
        const finalOpacity = Animated.multiply(opacity, expandOpacity);
        const finalTranslateX = Animated.add(translateX, expandTranslateX);
        const zIndex = isCurrentCenter ? 50 : 20;

        return (
          <Animated.View
            key={card.id || index}
            style={[
              styles.cardWrapper,
              isCurrentCenter && styles.centerCardWrapper,
              {
                transform: [
                  { perspective: 1000 },
                  { translateX: finalTranslateX },
                  { translateY },
                  { rotateY },
                  { scale: finalScale },
                ],
                opacity: finalOpacity,
                zIndex,
              },
            ]}
          >
            {/* Subtle soft natural gradient shadow pool below card */}
            <LinearGradient
              colors={
                isCurrentCenter
                  ? ['rgba(15, 12, 30, 0.40)', 'rgba(20, 16, 40, 0.18)', 'rgba(30, 24, 55, 0.05)', 'transparent']
                  : ['rgba(15, 12, 30, 0.25)', 'rgba(20, 16, 40, 0.10)', 'transparent']
              }
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[
                styles.gradientShadowPool,
                isCurrentCenter && styles.centerGradientShadowPool,
              ]}
            />

            <TouchableOpacity
              activeOpacity={1}
              onPress={() => {
                if (hasMovedRef.current) return;
                if (isCurrentCenter) {
                  onToggleExpand();
                } else {
                  if (!isExpanded) {
                    onCardChange(index);
                  }
                }
              }}
              style={[
                styles.touchArea,
                Platform.OS === 'web' && ({
                  cursor: isCurrentCenter ? 'pointer' : (isExpanded ? 'default' : 'pointer'),
                } as any),
              ]}
            >
              {isCurrentCenter ? (
                <View style={styles.flipContainer}>
                  <Animated.View
                    style={[
                      styles.flipFace,
                      {
                        transform: [
                          { perspective: 900 },
                          { rotateX: flipRotateX },
                          { rotateZ: flipRotateZ },
                          { rotateY: frontFlipRotateY },
                        ],
                      },
                    ]}
                  >
                    {renderCardContent(card)}
                  </Animated.View>
                  <Animated.View
                    style={[
                      styles.flipFace,
                      styles.flipFaceBack,
                      {
                        transform: [
                          { perspective: 900 },
                          { rotateX: flipRotateX },
                          { rotateZ: flipRotateZ },
                          { rotateY: backFlipRotateY },
                        ],
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={resolveBankGradient(card)}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.cardGradient, styles.cardBackGradient]}
                    >
                      <View style={styles.cardBackBody}>
                        <View style={styles.cardBackRow}>
                          <View style={styles.cardBackCol}>
                            <Text style={styles.cardBackLabel}>REGISTERED NUMBER</Text>
                            <Text style={styles.cardBackMeta} numberOfLines={1}>
                              {card.registeredNumber || defaultRegisteredNumber || '—'}
                            </Text>
                          </View>
                          <View style={[styles.cardBackCol, { alignItems: 'flex-end' }]}>
                            <Text style={styles.cardBackLabel}>FULL NAME</Text>
                            <Text style={styles.cardBackMeta} numberOfLines={1}>
                              {card.cardholder || '—'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.cardBackRow}>
                          <View style={styles.cardBackCol}>
                            <Text style={styles.cardBackLabel}>DUE DATE</Text>
                            <Text style={styles.cardBackMeta} numberOfLines={1}>
                              {card.dueDate || card.dueText || '—'}
                            </Text>
                          </View>
                          <View style={[styles.cardBackCol, { alignItems: 'flex-end' }]}>
                            <Text style={styles.cardBackLabel}>TOTAL DUE</Text>
                            <Text style={styles.cardBackMeta} numberOfLines={1}>
                              {card.dueAmount || card.balance || '—'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.cardBackRow}>
                          <View style={styles.cardBackCol}>
                            <Text style={styles.cardBackLabel}>MINIMUM DUE</Text>
                            <Text style={styles.cardBackMeta} numberOfLines={1}>
                              {card.minDue || '—'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </LinearGradient>
                  </Animated.View>
                </View>
              ) : (
                renderCardContent(card)
              )}
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  deckContainer: {
    width: '100%',
    height: CARD_H,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
    overflow: 'visible',
    ...(Platform.OS === 'web' && ({
      touchAction: 'none',
      userSelect: 'none',
      WebkitUserSelect: 'none',
    } as any)),
  },
  cardWrapper: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    borderRadius: 22,
    backgroundColor: 'transparent',
  },
  centerCardWrapper: {
  },
  gradientShadowPool: {
    position: 'absolute',
    bottom: -14,
    left: 24,
    right: 24,
    height: 28,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  centerGradientShadowPool: {
    bottom: -16,
    left: 20,
    right: 20,
    height: 32,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 8,
  },
  touchArea: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    ...(Platform.OS === 'web' && ({
      touchAction: 'none',
      userSelect: 'none',
      WebkitUserSelect: 'none',
    } as any)),
  },
  cardGradient: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 22,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardNameText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 1.2,
    maxWidth: 170,
  },
  dueTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#c084fc',
    letterSpacing: 0.3,
  },
  cardBalanceWrap: {
    marginVertical: 2,
  },
  cardBalanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  totalDueLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 0.8,
  },
  balanceAmountText: {
    fontSize: 25,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  minDueWrap: {
    alignItems: 'flex-end',
    paddingBottom: 2,
  },
  minDueLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 0.8,
  },
  minDueAmountText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#e2e8f0',
    letterSpacing: -0.2,
    marginTop: 1,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardNumberText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 1.6,
    fontFamily: 'Inter_600SemiBold',
  },
  networkLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipContainer: {
    width: CARD_W,
    height: CARD_H,
  },
  flipFace: {
    width: CARD_W,
    height: CARD_H,
    backfaceVisibility: 'hidden',
  },
  flipFaceBack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardBackGradient: {
    padding: 14,
    justifyContent: 'center',
  },
  cardBackBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardBackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardBackCol: {
    flex: 1,
  },
  cardBackLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 0.8,
    marginBottom: 1,
  },
  cardBackMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: '#f8fafc',
  },
});
