import { CardArtLayer, loadPresetArtMap, presetArtKey } from '@/components/card/LifestyleCardArt';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';
import { CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { AtelierEmblem, AtelierSkin } from '@/components/pay/atelier/AtelierCardSurface';
import { CardArtMap, getPalette } from '@/constants/cardAtelier';
import { formatCardDueBadgeText, type AppCardItem } from '@/context/CardContext';
import '@/utils/applyGlobalFont';
import { cardArtForSavedCard } from '@/utils/cardBin';
import {
  DARK_CARD_INK,
  LIGHT_CARD_INK,
  resolveCardContrast,
  textHaloForInk,
  withAlpha,
} from '@/utils/cardContrast';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';

export interface CardItem {
  id: string;
  artId?: string;
  name: string;
  cardType?: string;
  last4: string;
  dueText: string;
  balance: string;
  dueAmount?: string;
  minDue?: string;
  dueDate?: string;
  dueDay?: number;
  dueMonthIdx?: number;
  dueYear?: number;
  cardholder?: string;
  registeredNumber?: string;
  billNumber?: string;
  gradient: [string, string];
  network: 'mastercard' | 'visa' | 'rupay' | 'amex' | 'diners' | 'unknown';
  /** Full stored card (fetch state, billAmount, lastFetchedAt, isPrimary, streakCount...) for the on-card fetch row. */
  source?: AppCardItem;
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
  /** Card Atelier styles keyed by card id. */
  artMap?: CardArtMap;
  /** Ref attached to the centered (active) card, used for shared-element transitions. */
  activeCardRef?: React.Ref<View>;
  /** Hide the active card (while it is "lifted" into another screen). */
  hideActiveCard?: boolean;
}

// Sizing: Crisp card deck with clean separation and side peek matching reference image
export const CARD_W = 280;
/** Real card proportions (ISO/IEC 7810 ID-1: 85.6 × 53.98 mm → 1.586). */
export const CARD_H = 177;
export const SPACING = 290;
/** Silky critically-damped settle: glides smoothly into place without jitter. */
const DECK_SPRING_REANIMATED = {
  damping: 26,
  stiffness: 210,
  mass: 0.85,
  overshootClamping: true,
} as const;

interface DeckSwipeLayerProps {
  index: number;
  spacing: number;
  scrollX: SharedValue<number>;
  isCurrentCenter: boolean;
  hideActiveCard: boolean;
  cardW: number;
  cardH: number;
  isTablet: boolean;
  tScale: number;
  activeCardRef?: React.Ref<View>;
  children: React.ReactNode;
}

const DeckSwipeLayer = React.memo(function DeckSwipeLayer({
  index,
  spacing,
  scrollX,
  isCurrentCenter,
  hideActiveCard,
  cardW,
  cardH,
  isTablet,
  tScale,
  activeCardRef,
  children,
}: DeckSwipeLayerProps) {
  const swipeStyle = useAnimatedStyle(() => {
    const relX = scrollX.value + index * spacing;
    const rotateY = interpolate(
      relX,
      [-spacing * 2, -spacing, 0, spacing, spacing * 2],
      [18, 12, 0, -12, -18],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      relX,
      [-spacing * 2, -spacing, 0, spacing, spacing * 2],
      [0.78, 0.88, 1, 0.88, 0.78],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      relX,
      [-spacing * 2.2, -spacing * 1.6, -spacing, 0, spacing, spacing * 1.6, spacing * 2.2],
      [0, 0.7, 1, 1, 1, 0.7, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity: isCurrentCenter && hideActiveCard ? 0 : opacity,
      transform: [
        { perspective: 1000 },
        { translateX: relX },
        { rotateY: `${rotateY}deg` },
        { scale },
      ],
    };
  }, [index, spacing, isCurrentCenter, hideActiveCard]);

  return (
    <Reanimated.View
      ref={isCurrentCenter ? (activeCardRef as any) : undefined}
      collapsable={false}
      style={[
        styles.cardWrapper,
        isTablet && { width: cardW, height: cardH, borderRadius: Math.round(11 * tScale) },
        isCurrentCenter && styles.centerCardWrapper,
        { zIndex: isCurrentCenter ? 50 : 20 },
        swipeStyle,
      ]}
    >
      {children}
    </Reanimated.View>
  );
});

export function resolveBankGradient(card: CardItem): [string, string, ...string[]] {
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
  return ['#475569', '#334155'];
}

export interface CikkaPayCardFaceProps {
  card: CardItem;
  artMap?: CardArtMap;
  presetArtMap?: Record<string, any>;
  cardW?: number;
  cardH?: number;
  cardRadius?: number;
  isTablet?: boolean;
  tScale?: number;
  hideBalance?: boolean;
  renderOverlay?: (helpers: {
    ink: any;
    inkSoft: any;
    isLightSurface: boolean;
    hasSplitBrightZone: boolean;
    presetArt?: string;
  }) => React.ReactNode;
}

/**
 * Renders the front face of a Cikka Pay credit card, including custom Atelier art,
 * preset globe/mesh skins, due summary, masked number, and the on-card fetch row (no card network is ever drawn).
 */
export function CikkaPayCardFace({
  card,
  artMap,
  presetArtMap = {},
  cardW = CARD_W,
  cardH = CARD_H,
  cardRadius = 11,
  isTablet = false,
  tScale = 1,
  hideBalance = false,
  renderOverlay,
}: CikkaPayCardFaceProps) {
  const cardGradientColors = resolveBankGradient(card);
  const art = artMap?.[card.id];
  const presetArt = !art
    ? cardArtForSavedCard(card as any) || presetArtMap[presetArtKey(card as any)]
    : undefined;
  const artPalette = art ? getPalette(art.paletteId) : null;
  const deboss =
    art?.finish === 'metallic'
      ? {
        textShadowColor: artPalette?.lightSurface ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.22)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 0.5,
      }
      : null;
  const contrast = resolveCardContrast({
    artId: presetArt,
    palette: artPalette,
    colors: cardGradientColors,
  });

  const ink = artPalette
    ? { color: contrast.inkColor, ...deboss }
    : {
      color: contrast.inkColor,
      ...(presetArt ? textHaloForInk(contrast.inkColor) : {}),
    };
  const inkSoft = artPalette
    ? { color: contrast.inkColor, opacity: 0.74, ...deboss }
    : {
      color: contrast.inkSoftColor,
      ...(presetArt ? textHaloForInk(contrast.inkColor) : {}),
    };

  const titleInk = artPalette
    ? { color: contrast.topLeftInk, ...deboss }
    : {
      color: contrast.topLeftInk,
      ...(presetArt ? textHaloForInk(contrast.topLeftInk) : {}),
    };

  const numberInk = artPalette
    ? { color: contrast.bottomLeftInk, opacity: 0.76, ...deboss }
    : {
      color: withAlpha(contrast.bottomLeftInk, contrast.isLight ? 0.78 : 0.86),
      ...(presetArt ? textHaloForInk(contrast.bottomLeftInk) : {}),
    };

  const dueTagInk = artPalette
    ? { color: contrast.topRightInk, ...deboss }
    : {
      color: contrast.topRightInk,
      ...(presetArt ? textHaloForInk(contrast.topRightInk) : {}),
    };

  return (
    <LinearGradient
      // A bank design covers the whole card: no coloured base under it (it bled at the edges).
      colors={presetArt ? (['transparent', 'transparent'] as const) : cardGradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.cardGradient,
        {
          width: cardW,
          height: cardH,
          borderRadius: cardRadius,
          padding: isTablet ? Math.round(16 * tScale) : 16,
        },
        (art || presetArt) && { overflow: 'hidden' },
      ]}
    >
      {presetArt ? (
        <View pointerEvents="none" style={[styles.artClip, { borderRadius: cardRadius }]}>
          {CARD_ART_THUMBS[presetArt] ? (
            <Image
              source={CARD_ART_THUMBS[presetArt]}
              style={{ width: cardW, height: cardH }}
              resizeMode="cover"
              fadeDuration={0}
            />
          ) : (
            <CardArtLayer artId={presetArt} width={cardW} height={cardH} />
          )}
        </View>
      ) : null}
      {art ? (
        <View pointerEvents="none" style={[styles.artClip, { borderRadius: cardRadius }]}>
          <AtelierSkin art={art} />
        </View>
      ) : null}
      {art && art.emblem !== 'none' && artPalette ? (
        <View pointerEvents="none" style={styles.atelierEmblemWrap}>
          <AtelierEmblem emblem={art.emblem} color={artPalette.accent} scale={0.8} />
        </View>
      ) : null}

      {renderOverlay ? (
        renderOverlay({
          ink,
          inkSoft,
          isLightSurface: contrast.isLight,
          hasSplitBrightZone: contrast.hasSplitBrightZone,
          presetArt,
        })
      ) : (
        <>
          <View style={styles.cardHeaderRow}>
            <Text
              style={[
                styles.cardNameText,
                titleInk,
                isTablet && {
                  fontSize: Math.round(11.5 * tScale),
                  letterSpacing: 0.7,
                },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {/kotak\s+mahindra/i.test(card.name || '')
                ? 'KOTAK MAHINDRA'
                : String(card.name || '').toUpperCase()}
            </Text>
            <Text
              style={[
                styles.dueTagText,
                dueTagInk,
                isTablet && { fontSize: Math.round(11.5 * tScale) },
              ]}
              numberOfLines={1}
            >
              {formatCardDueBadgeText(card.dueText)}
            </Text>
          </View>

          <View style={styles.cardBalanceWrap} />

          <View style={styles.cardFooterRow}>
            <Text
              style={[
                styles.cardNumberText,
                numberInk,
                isTablet && { fontSize: Math.round(14 * tScale), letterSpacing: 2 },
              ]}
              numberOfLines={1}
            >
              •••• •••• •••• {card.last4}
            </Text>
          </View>
        </>
      )}
    </LinearGradient>
  );
}

export function CikkaPayDeck3D({
  artMap,
  activeCardRef,
  hideActiveCard = false,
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
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const isCompactTabletHeight = isTablet && winHeight < 860;
  const tScale = isTablet
    ? (isCompactTabletHeight
      ? Math.min(1.38, Math.max(1.25, Math.min(winWidth, winHeight) / 560))
      : Math.min(1.55, Math.max(1.35, Math.min(winWidth, winHeight) / 520)))
    : 1;
  const cardW = isTablet ? Math.round(CARD_W * tScale) : CARD_W;
  const cardH = isTablet ? Math.round(CARD_H * tScale) : CARD_H;
  const spacing = isTablet ? Math.round(SPACING * tScale) : SPACING;
  const spacingRef = useRef(spacing);

  // Use mutable refs so PanResponder callbacks ALWAYS see the latest state
  const currentIndexRef = useRef(currentIndex);
  const cardsRef = useRef(cards);
  const isExpandedRef = useRef(isExpanded);

  // Sync "latest value" refs right after each commit (before any touch can be handled).
  useLayoutEffect(() => {
    spacingRef.current = spacing;
    currentIndexRef.current = currentIndex;
    cardsRef.current = cards;
    isExpandedRef.current = isExpanded;
  });

  const hasMovedRef = useRef(false);
  const animatingToIndexRef = useRef<number | null>(null);
  const isDraggingSV = useSharedValue(false);
  const dragStartX = useSharedValue(-currentIndex * spacing);

  // Preset card art saved when the card was linked (e.g. the onboarding test card).
  const [presetArtMap, setPresetArtMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    loadPresetArtMap().then((m) => alive && setPresetArtMap(m));
    return () => {
      alive = false;
    };
  }, [cards.length]);

  // Continuous UI-thread carousel position:
  // Card 0: 0, Card 1: -spacing, Card 2: -2 * spacing
  const scrollX = useSharedValue(-currentIndex * spacing);
  const expandAnim = useState(() => new Animated.Value(isExpanded ? 1 : 0))[0];
  const flipAnim = useState(() => new Animated.Value(isFlipped ? 1 : 0))[0];

  // Sync scrollX if currentIndex or spacing changes externally (e.g. tapping side card)
  useEffect(() => {
    if (isDraggingSV.value) return;
    if (animatingToIndexRef.current === currentIndex) {
      animatingToIndexRef.current = null;
      return;
    }
    animatingToIndexRef.current = null;
    scrollX.value = withSpring(-currentIndex * spacing, DECK_SPRING_REANIMATED);
  }, [currentIndex, spacing, scrollX, isDraggingSV]);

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

  const handleGestureStartJS = React.useCallback(() => {
    hasMovedRef.current = false;
    onDragStart?.();
  }, [onDragStart]);

  const handleGestureCommitJS = React.useCallback(
    (nextIndex: number) => {
      animatingToIndexRef.current = nextIndex;
      onDragEnd?.();
      if (nextIndex !== currentIndexRef.current) {
        if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
        onCardChange(nextIndex);
      }
      setTimeout(() => {
        hasMovedRef.current = false;
      }, 120);
    },
    [onCardChange, onDragEnd]
  );

  const handleGestureFinalizeJS = React.useCallback(() => {
    onDragEnd?.();
    setTimeout(() => {
      hasMovedRef.current = false;
    }, 120);
  }, [onDragEnd]);

  const panGesture = React.useMemo(() => {
    const totalCards = cards.length;
    return Gesture.Pan()
      .enabled(!isExpanded && totalCards > 1)
      .activeOffsetX([-8, 8])
      .failOffsetY([-12, 12])
      .onStart(() => {
        'worklet';
        cancelAnimation(scrollX);
        isDraggingSV.value = true;
        dragStartX.value = scrollX.value;
        runOnJS(handleGestureStartJS)();
      })
      .onUpdate((e) => {
        'worklet';
        let nextX = dragStartX.value + e.translationX;
        const minX = -(totalCards - 1) * spacing;
        const maxX = 0;
        if (nextX > maxX) {
          nextX = maxX + (nextX - maxX) * 0.28;
        } else if (nextX < minX) {
          nextX = minX + (nextX - minX) * 0.28;
        }
        scrollX.value = nextX;
      })
      .onEnd((e) => {
        'worklet';
        const baseIndex = Math.max(
          0,
          Math.min(totalCards - 1, Math.round(-dragStartX.value / Math.max(1, spacing)))
        );
        let nextIndex = baseIndex;

        if (e.translationX < -28 || e.velocityX < -220) {
          nextIndex = Math.min(baseIndex + 1, totalCards - 1);
        } else if (e.translationX > 28 || e.velocityX > 220) {
          nextIndex = Math.max(baseIndex - 1, 0);
        }

        if (Math.abs(e.translationX) > spacing * 0.6) {
          const cardsMoved = Math.round(-e.translationX / Math.max(1, spacing));
          nextIndex = Math.max(0, Math.min(totalCards - 1, baseIndex + cardsMoved));
        }

        const clampedVelocity = Math.max(-2200, Math.min(2200, e.velocityX || 0));
        isDraggingSV.value = false;
        scrollX.value = withSpring(-nextIndex * spacing, {
          ...DECK_SPRING_REANIMATED,
          velocity: clampedVelocity,
        });
        runOnJS(handleGestureCommitJS)(nextIndex);
      })
      .onFinalize(() => {
        'worklet';
        if (isDraggingSV.value) {
          isDraggingSV.value = false;
          const fallbackIdx = Math.max(
            0,
            Math.min(totalCards - 1, Math.round(-scrollX.value / Math.max(1, spacing)))
          );
          scrollX.value = withSpring(-fallbackIdx * spacing, DECK_SPRING_REANIMATED);
          runOnJS(handleGestureFinalizeJS)();
        }
      });
  }, [
    cards.length,
    isExpanded,
    spacing,
    scrollX,
    dragStartX,
    isDraggingSV,
    handleGestureStartJS,
    handleGestureCommitJS,
    handleGestureFinalizeJS,
  ]);


  const cardRadius = isTablet ? Math.round(11 * tScale) : 11;

  /** Text & scrim colours for the card back so it stays readable on all palettes, gradients and preset arts. */
  const backInkFor = (card: CardItem) => {
    const art = artMap?.[card.id];
    const pal = art ? getPalette(art.paletteId) : null;
    const presetArt = !art
      ? cardArtForSavedCard(card as any) || presetArtMap[presetArtKey(card as any)]
      : undefined;
    const contrast = resolveCardContrast({
      artId: presetArt,
      palette: pal,
      colors: resolveBankGradient(card),
    });
    const baseColor = pal ? contrast.inkColor : contrast.isLight ? DARK_CARD_INK : LIGHT_CARD_INK;
    const halo = presetArt ? textHaloForInk(baseColor) : {};
    return {
      isLight: contrast.isLight,
      presetArt,
      scrimColor: contrast.isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(7, 17, 36, 0.46)',
      label: { color: withAlpha(baseColor, contrast.isLight ? 0.66 : 0.72), ...halo },
      meta: { color: baseColor, ...halo },
    };
  };

  const renderCardContent = (card: CardItem, _isCenter = false, hideBalance = false) => (
    <CikkaPayCardFace
      card={card}
      artMap={artMap}
      presetArtMap={presetArtMap}
      cardW={cardW}
      cardH={cardH}
      cardRadius={cardRadius}
      isTablet={isTablet}
      tScale={tScale}
      hideBalance={hideBalance}
    />
  );

  const cardAnimNodes = React.useMemo(() => cards.map((_card, index) => {
    const isCurrentCenter = index === currentIndex;
    const translateY = isCurrentCenter
      ? expandAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 38],
        extrapolate: 'clamp',
      })
      : 0;

    const expandScale = isCurrentCenter
      ? expandAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.24],
        extrapolate: 'clamp',
      })
      : 1;

    const expandRotateZ = isCurrentCenter
      ? expandAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '90deg'],
        extrapolate: 'clamp',
      })
      : '0deg';

    const flipScale = isCurrentCenter
      ? flipAnim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [1, 1.05, 1],
        extrapolate: 'clamp',
      })
      : 1;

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
        outputRange: [0, index < currentIndex ? -Math.round(360 * tScale) : Math.round(360 * tScale)],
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

    const finalScale = Animated.multiply(expandScale, flipScale);

    return {
      isCurrentCenter,
      translateY,
      expandRotateZ,
      finalScale,
      expandOpacity,
      expandTranslateX,
      frontFlipRotateY,
      backFlipRotateY,
    };
}), [cards.length, currentIndex, tScale, expandAnim, flipAnim]);

return (
  <GestureDetector gesture={panGesture}>
  <View
    pointerEvents="auto"
    style={[
      styles.deckContainer,
      isTablet && { height: cardH },
      Platform.OS === 'web' && ({
        cursor: 'pointer',
      } as any),
    ]}
  >
    {cards.map((card, index) => {
      const { isCurrentCenter, translateY, expandRotateZ, finalScale, expandOpacity, expandTranslateX, frontFlipRotateY, backFlipRotateY } = cardAnimNodes[index];

      return (
        <DeckSwipeLayer
          key={card.id || `deck-${index}`}
          index={index}
          spacing={spacing}
          scrollX={scrollX}
          isCurrentCenter={isCurrentCenter}
          hideActiveCard={hideActiveCard}
          cardW={cardW}
          cardH={cardH}
          isTablet={isTablet}
          tScale={tScale}
          activeCardRef={activeCardRef}
        >
        <Animated.View
          collapsable={false}
          style={[
            { width: '100%', height: '100%' },
            {
              transform: [
                { translateX: expandTranslateX },
                { translateY },
                { scale: finalScale },
              ],
              opacity: expandOpacity,
            },
          ]}
        >
          {/* Subtle soft natural gradient shadow pool below card (fades out when rotated 90deg) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.gradientShadowPool,
              isCurrentCenter && styles.centerGradientShadowPool,
              { overflow: 'hidden' },
              isCurrentCenter && {
                opacity: Animated.multiply(
                  expandAnim.interpolate({
                    inputRange: [0, 0.35],
                    outputRange: [1, 0],
                    extrapolate: 'clamp',
                  }),
                  flipAnim.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [1, 0.25, 1],
                  })
                ),
                transform: [
                  {
                    scaleX: flipAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [1, 0.12, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={
                isCurrentCenter
                  ? ['rgba(15, 12, 30, 0.40)', 'rgba(20, 16, 40, 0.18)', 'rgba(30, 24, 55, 0.05)', 'transparent']
                  : ['rgba(15, 12, 30, 0.25)', 'rgba(20, 16, 40, 0.10)', 'transparent']
              }
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
          </Animated.View>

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
              isTablet && { borderRadius: Math.round(11 * tScale) },
              Platform.OS === 'web' && ({
                cursor: isCurrentCenter ? 'pointer' : (isExpanded ? 'default' : 'pointer'),
              } as any),
            ]}
          >
            <View style={[styles.flipContainer, isTablet && { width: cardW, height: cardH }]}>
              {/* Front face: kept mounted in the same tree structure for all cards so swipes never hitch */}
              <Animated.View
                style={[
                  styles.flipFace,
                  isTablet && { width: cardW, height: cardH },
                  {
                    transform: [
                      { perspective: 1000 },
                      { rotateY: frontFlipRotateY },
                      { rotateZ: expandRotateZ },
                    ],
                  },
                ]}
              >
                {renderCardContent(card, isCurrentCenter, isCurrentCenter && isExpanded)}
              </Animated.View>

              {/* Back face: only mounted for the active center card */}
              {isCurrentCenter ? (
                <Animated.View
                  style={
                    [
                      styles.flipFaceBackPortrait,
                      {
                        width: cardH,
                        height: cardW,
                        left: (cardW - cardH) / 2,
                        top: (cardH - cardW) / 2,
                        borderRadius: cardRadius,
                        transform: [
                          { perspective: 1000 },
                          { rotateY: backFlipRotateY },
                        ],
                      },
                    ]}
                >
                  {/* Rotated card skin background matching the vertical front card */}
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      width: cardW,
                      height: cardH,
                      left: (cardH - cardW) / 2,
                      top: (cardW - cardH) / 2,
                      borderRadius: cardRadius,
                      overflow: 'hidden',
                      transform: [{ rotateZ: '90deg' }],
                    }}
                  >
                    <LinearGradient
                      colors={resolveBankGradient(card)}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{ width: cardW, height: cardH }}
                    >
                      {artMap?.[card.id] ? (
                        <View style={[styles.artClip, { borderRadius: cardRadius }]}>
                          <AtelierSkin art={artMap[card.id]} />
                        </View>
                      ) : backInkFor(card).presetArt ? (
                        <View style={[styles.artClip, { borderRadius: cardRadius }]}>
                          {(() => {
                            const backArtId = backInkFor(card).presetArt!;
                            return CARD_ART_THUMBS[backArtId] ? (
                              <Image
                                source={CARD_ART_THUMBS[backArtId]}
                                style={{ width: cardW, height: cardH }}
                                resizeMode="cover"
                                fadeDuration={0}
                              />
                            ) : (
                              <CardArtLayer artId={backArtId} width={cardW} height={cardH} />
                            );
                          })()}
                          <View style={[StyleSheet.absoluteFill, { backgroundColor: backInkFor(card).scrimColor }]} />
                        </View>
                      ) : null}
                    </LinearGradient>
                  </View>

                  {/* Upright portrait card details */}
                  < View style={[styles.cardBackBody, { padding: isTablet ? Math.round(16 * tScale) : 14 }]} >
                    <View style={styles.cardBackHeaderRow}>
                      <Text
                        style={[
                          styles.cardBackBankTitle,
                          backInkFor(card).meta,
                          isTablet && { fontSize: Math.round(11 * tScale) },
                        ]}
                        numberOfLines={1}
                      >
                        {card.name.toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.cardBackLast4,
                          backInkFor(card).label,
                          isTablet && { fontSize: Math.round(10 * tScale) },
                        ]}
                      >
                        •••• {card.last4}
                      </Text>
                    </View>

                    <View style={styles.cardBackField}>
                      <Text style={[styles.cardBackLabel, backInkFor(card).label, isTablet && { fontSize: Math.round(8 * tScale) }]}>FULL NAME</Text>
                      <Text style={[styles.cardBackMeta, backInkFor(card).meta, isTablet && { fontSize: Math.round(11.5 * tScale) }]} numberOfLines={1}>
                        {card.cardholder || '—'}
                      </Text>
                    </View>

                    <View style={styles.cardBackField}>
                      <Text style={[styles.cardBackLabel, backInkFor(card).label, isTablet && { fontSize: Math.round(8 * tScale) }]}>REGISTERED NUMBER</Text>
                      <Text style={[styles.cardBackMeta, backInkFor(card).meta, isTablet && { fontSize: Math.round(11.5 * tScale) }]} numberOfLines={1}>
                        {card.registeredNumber || defaultRegisteredNumber || '—'}
                      </Text>
                    </View>

                    <View style={styles.cardBackRow}>
                      <View style={styles.cardBackCol}>
                        <Text style={[styles.cardBackLabel, backInkFor(card).label, isTablet && { fontSize: Math.round(8 * tScale) }]}>DUE DATE</Text>
                        <Text style={[styles.cardBackMeta, backInkFor(card).meta, isTablet && { fontSize: Math.round(11 * tScale) }]} numberOfLines={1}>
                          {card.dueDate || (card.dueText && !/due\s*upcoming|no\s*due/i.test(card.dueText) ? card.dueText : '—')}
                        </Text>
                      </View>
                      <View style={[styles.cardBackCol, { alignItems: 'flex-end' }]}>
                        <Text style={[styles.cardBackLabel, backInkFor(card).label, isTablet && { fontSize: Math.round(8 * tScale) }]}>TOTAL DUE</Text>
                        <Text style={[styles.cardBackMeta, backInkFor(card).meta, isTablet && { fontSize: Math.round(11 * tScale) }]} numberOfLines={1}>
                          {card.dueAmount || card.balance || '—'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardBackRow}>
                      <View style={styles.cardBackCol}>
                        <Text style={[styles.cardBackLabel, backInkFor(card).label, isTablet && { fontSize: Math.round(8 * tScale) }]}>MINIMUM DUE</Text>
                        <Text style={[styles.cardBackMeta, backInkFor(card).meta, isTablet && { fontSize: Math.round(11 * tScale) }]} numberOfLines={1}>
                          {card.minDue || '—'}
                        </Text>
                      </View>
                      <View style={[styles.cardBackCol, { alignItems: 'flex-end' }]}>
                        <Text style={[styles.cardBackLabel, backInkFor(card).label, isTablet && { fontSize: Math.round(8 * tScale) }]}>CARD NETWORK</Text>
                        <Text style={[styles.cardBackMeta, backInkFor(card).meta, isTablet && { fontSize: Math.round(11 * tScale) }]} numberOfLines={1}>
                          {card.network && card.network !== 'unknown' ? card.network.toUpperCase() : '—'}
                        </Text>
                      </View>
                    </View>
                  </View >
                </Animated.View>
              ) : null}
            </View>
          </TouchableOpacity >
        </Animated.View >
        </DeckSwipeLayer>
      );
    })}
  </View >
  </GestureDetector>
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
    borderRadius: 11,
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
  },
  centerGradientShadowPool: {
    bottom: -16,
    left: 20,
    right: 20,
    height: 32,
    borderRadius: 16,
  },
  touchArea: {
    width: '100%',
    height: '100%',
    borderRadius: 11,
    ...(Platform.OS === 'web' && ({
      touchAction: 'none',
      userSelect: 'none',
      WebkitUserSelect: 'none',
    } as any)),
  },
  atelierEmblemWrap: {
    position: 'absolute',
    right: 54,
    bottom: 13,
    opacity: 0.9,
  },
  cardGradient: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 11,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardNameText: {
    flexShrink: 1,
    fontSize: 11.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 0.7,
  },
  dueTagText: {
    flexShrink: 0,
    fontSize: 11.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 0.1,
  },
  cardBalanceWrap: {
    marginVertical: 2,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  fetchDueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    backgroundColor: 'transparent',
  },
  fetchDueBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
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
  artClip: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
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
  flipFaceBackPortrait: {
    position: 'absolute',
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
  },
  cardBackGradient: {
    padding: 14,
    justifyContent: 'center',
  },
  cardBackBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardBackHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.16)',
  },
  cardBackBankTitle: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.9,
  },
  cardBackLast4: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.78)',
    fontVariant: ['tabular-nums'],
  },
  cardBackField: {
    gap: 1,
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
