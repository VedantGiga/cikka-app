import '@/utils/applyGlobalFont';
import React, { useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  PanResponder,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface CardItem {
  id: string;
  name: string;
  cardType?: string;
  last4: string;
  dueText: string;
  balance: string;
  gradient: [string, string];
  network: 'mastercard' | 'visa' | 'rupay';
}

interface CikkaPayDeck3DProps {
  cards: CardItem[];
  currentIndex: number;
  onCardChange: (index: number) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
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
}: CikkaPayDeck3DProps) {
  // Use mutable refs so PanResponder callbacks ALWAYS see the latest state
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  // Continuous carousel position:
  // Card 0: 0, Card 1: -SPACING, Card 2: -2 * SPACING
  const animX = useRef(new Animated.Value(-currentIndex * SPACING)).current;
  const expandAnim = useRef(new Animated.Value(isExpanded ? 1 : 0)).current;

  // Sync animX if currentIndex changes externally
  useEffect(() => {
    Animated.spring(animX, {
      toValue: -currentIndex * SPACING,
      damping: 24,
      stiffness: 220,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [currentIndex]);

  useEffect(() => {
    Animated.spring(expandAnim, {
      toValue: isExpanded ? 1 : 0,
      damping: 18,
      mass: 0.85,
      stiffness: 180,
      useNativeDriver: true,
    }).start();
  }, [isExpanded]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => {
        if (isExpanded) return false;
        // Claim when horizontal swipe exceeds 8px and dominates vertical motion
        return (
          Math.abs(gesture.dx) > 8 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2
        );
      },
      onMoveShouldSetPanResponderCapture: (_, gesture) => {
        if (isExpanded) return false;
        return (
          Math.abs(gesture.dx) > 8 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2
        );
      },
      onPanResponderGrant: () => {
        animX.stopAnimation();
      },
      onPanResponderMove: (_, gesture) => {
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
        const curIdx = currentIndexRef.current;
        const totalCards = cardsRef.current.length;
        let nextIndex = curIdx;

        // Fling threshold: > 45px drag or high velocity (> 0.35)
        if (gesture.dx < -45 || gesture.vx < -0.35) {
          nextIndex = Math.min(curIdx + 1, totalCards - 1);
        } else if (gesture.dx > 45 || gesture.vx > 0.35) {
          nextIndex = Math.max(curIdx - 1, 0);
        }

        Animated.spring(animX, {
          toValue: -nextIndex * SPACING,
          damping: 22,
          stiffness: 220,
          mass: 0.75,
          useNativeDriver: true,
        }).start();

        if (nextIndex !== curIdx) {
          onCardChange(nextIndex);
        }
      },
      onPanResponderTerminate: () => {
        const curIdx = currentIndexRef.current;
        Animated.spring(animX, {
          toValue: -curIdx * SPACING,
          damping: 22,
          stiffness: 220,
          mass: 0.75,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const renderCardContent = (card: CardItem) => {
    return (
      <LinearGradient
        colors={card.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardGradient}
      >
        {/* Row 1: Bank Name & Due Tag Pill */}
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardNameText} numberOfLines={1}>
            {card.name.toUpperCase()}
          </Text>
          <View style={styles.dueTagPill}>
            <View style={styles.dueDot} />
            <Text style={styles.dueTagText}>{card.dueText}</Text>
          </View>
        </View>

        {/* Row 2: Total Due & Large Balance */}
        <View style={styles.cardBalanceWrap}>
          <Text style={styles.totalDueLabel}>TOTAL DUE</Text>
          <Text style={styles.balanceAmountText}>{card.balance}</Text>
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
    <View style={styles.deckContainer} {...panResponder.panHandlers}>
      {cards.slice(0, 3).map((card, index) => {
        const cardOffset = index * SPACING;
        const relativeX = Animated.add(animX, cardOffset);

        // s ranges: -2 (left offscreen), -1 (left peek), 0 (center), 1 (right peek), 2 (right offscreen)
        const translateX = relativeX.interpolate({
          inputRange: [-SPACING * 2, -SPACING, 0, SPACING, SPACING * 2],
          outputRange: [-SPACING * 1.6, -SPACING, 0, SPACING, SPACING * 1.6],
        });

        // 3D Arc Angle: s = -1 -> +14deg, s = 0 -> 0deg, s = +1 -> -14deg (subtle elegant perspective)
        const rotateY = relativeX.interpolate({
          inputRange: [-SPACING * 2, -SPACING, 0, SPACING, SPACING * 2],
          outputRange: ['22deg', '14deg', '0deg', '-14deg', '-22deg'],
        });

        // Scale: Center is 1.0, peeks are 0.88
        const scale = relativeX.interpolate({
          inputRange: [-SPACING * 2, -SPACING, 0, SPACING, SPACING * 2],
          outputRange: [0.76, 0.88, 1, 0.88, 0.76],
        });

        // Opacity: Visible in center and peeks
        const opacity = relativeX.interpolate({
          inputRange: [
            -SPACING * 2,
            -SPACING * 1.4,
            -SPACING,
            0,
            SPACING,
            SPACING * 1.4,
            SPACING * 2,
          ],
          outputRange: [0, 0.4, 0.95, 1, 0.95, 0.4, 0],
        });

        const isCurrentCenter = index === currentIndex;
        const translateY = isCurrentCenter
          ? expandAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -20],
            })
          : 0;

        const expandScale = isCurrentCenter
          ? expandAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 1.08],
            })
          : 1;

        const expandTranslateX = !isCurrentCenter
          ? expandAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, index < currentIndex ? -400 : 400],
            })
          : 0;

        const expandOpacity = !isCurrentCenter
          ? expandAnim.interpolate({
              inputRange: [0, 0.4, 1],
              outputRange: [1, 0.2, 0],
            })
          : 1;

        const finalScale = Animated.multiply(scale, expandScale);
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
                if (isCurrentCenter) {
                  onToggleExpand();
                } else {
                  onCardChange(index);
                }
              }}
              style={styles.touchArea}
            >
              {renderCardContent(card)}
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
  },
  cardWrapper: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    borderRadius: 22,
    backgroundColor: '#0c0a14',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  centerCardWrapper: {
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.38,
    shadowRadius: 18,
    elevation: 10,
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
  dueTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(88, 28, 135, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.4)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    gap: 5,
  },
  dueDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#c084fc',
    shadowColor: '#c084fc',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  dueTagText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#e9d5ff',
  },
  cardBalanceWrap: {
    marginVertical: 2,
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
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardNumberText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 1.6,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  networkLogoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
