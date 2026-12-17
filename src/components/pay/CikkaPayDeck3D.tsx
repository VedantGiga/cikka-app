import { CardArtLayer, loadPresetArtMap, presetArtKey } from '@/components/card/LifestyleCardArt';
import { CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { AtelierEmblem, AtelierSkin } from '@/components/pay/atelier/AtelierCardSurface';
import { CardArtMap, getPalette } from '@/constants/cardAtelier';
import '@/utils/applyGlobalFont';
import { cardArtForSavedCard } from '@/utils/cardBin';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';
import { CardFetchRow } from '@/components/pay/CardFetchRow';
import { getCardDueStatus, type AppCardItem } from '@/context/CardContext';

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
  network: 'mastercard' | 'visa' | 'rupay' | 'amex';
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
  /** Fetch Due tap handler (fetches only that card). */
  onFetchDue?: (cardId: string) => Promise<any>;
}

// Sizing: Crisp card deck with clean separation and side peek matching reference image
export const CARD_W = 280;
/** Real card proportions (ISO/IEC 7810 ID-1: 85.6 × 53.98 mm → 1.586). */
export const CARD_H = 177;
export const SPACING = 290;

function getHexLuminance(hex: string): number | null {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const LIGHT_PRESET_ARTS = new Set(['hdfc_pixel_yellow', 'hdfc_pixel_ice_blue']);
const LIGHT_TOP_RIGHT_PRESET_ARTS: Record<string, string> = {
  hdfc_pixel_yellow: '#111111',
  hdfc_pixel_ice_blue: '#111111',
  hdfc_regalia_gold: '#1E150E',
};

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
  return ['#18181b', '#27272a', '#09090b'];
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
  renderOverlay?: (helpers: { ink: any; inkSoft: any }) => React.ReactNode;
  /** When set, the face shows a Fetch Due button (if eligible). Without it only the status text shows. */
  onFetchDue?: (cardId: string) => Promise<any>;
  /** Show the bill-status row (updated ago / chips) on the face. */
  showFetchRow?: boolean;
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
  onFetchDue,
  renderOverlay,
  showFetchRow = false,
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
  const isLightPreset = !!presetArt && LIGHT_PRESET_ARTS.has(presetArt);
  const isLightGradient =
    !artPalette &&
    !presetArt &&
    (() => {
      const lums = cardGradientColors.map(getHexLuminance).filter((v): v is number => v !== null);
      return lums.length > 0 && lums.reduce((a, b) => a + b, 0) / lums.length > 0.55;
    })();

  const isLightSurface = Boolean(artPalette?.lightSurface || isLightPreset || isLightGradient);
  const ink = artPalette
    ? { color: artPalette.ink, ...deboss }
    : isLightPreset || isLightGradient
      ? { color: '#111111' }
      : null;
  const inkSoft = artPalette
    ? { color: artPalette.ink, opacity: 0.72, ...deboss }
    : isLightPreset || isLightGradient
      ? { color: '#111111', opacity: 0.72 }
      : null;

  const dueTagInk = artPalette
    ? { color: artPalette.ink, ...deboss }
    : presetArt
      ? LIGHT_TOP_RIGHT_PRESET_ARTS[presetArt]
        ? { color: LIGHT_TOP_RIGHT_PRESET_ARTS[presetArt] }
        : {
          color: '#FFFFFF',
          textShadowColor: 'rgba(0, 0, 0, 0.28)',
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 2,
        }
      : isLightGradient
        ? { color: '#111111' }
        : { color: 'rgba(255, 255, 255, 0.95)' };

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
          <CardArtLayer artId={presetArt} width={cardW} height={cardH} />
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
        renderOverlay({ ink, inkSoft })
      ) : (
        <>
          <View style={styles.cardHeaderRow}>
            <Text
              style={[
                styles.cardNameText,
                ink,
                isTablet && {
                  fontSize: Math.round(12.5 * tScale),
                  maxWidth: Math.round(170 * tScale),
                },
              ]}
              numberOfLines={1}
            >
              {card.name.toUpperCase()}
            </Text>
            <Text style={[styles.dueTagText, dueTagInk, isTablet && { fontSize: Math.round(12 * tScale) }]}>
              {card.dueText ? card.dueText.replace(/^due\s+/i, '') : 'in 4 days'}
            </Text>
          </View>

          {!hideBalance && !(showFetchRow && card.source) ? (
            <View style={styles.cardBalanceWrap}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={(e: any) => {
                  e?.stopPropagation?.();
                  onFetchDue?.(card.id);
                }}
                style={[
                  styles.fetchDueBtn,
                  isTablet && {
                    paddingVertical: Math.round(4 * tScale),
                    gap: Math.round(6 * tScale),
                  },
                ]}
              >
                <Svg
                  width={isTablet ? Math.round(13 * tScale) : 13}
                  height={isTablet ? Math.round(13 * tScale) : 13}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={isLightSurface ? '#18181b' : '#ffffff'}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Polyline points="23 4 23 10 17 10" />
                  <Path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </Svg>
                <Text
                  style={[
                    styles.fetchDueBtnText,
                    ink,
                    isTablet && { fontSize: Math.round(12.5 * tScale) },
                  ]}
                >
                  Fetch Due
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.cardBalanceWrap} />
          )}

          {showFetchRow && card.source ? (
            <CardFetchRow card={card.source} onFetch={onFetchDue} ink={inkSoft} scale={isTablet ? tScale : 1} />
          ) : null}

          <View style={styles.cardFooterRow}>
            <Text style={[styles.cardNumberText, inkSoft, isTablet && { fontSize: Math.round(14 * tScale), letterSpacing: 2 }]}>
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
  onFetchDue,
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

  const isDraggingRef = useRef(false);
  const hasMovedRef = useRef(false);
  const animatingToIndexRef = useRef<number | null>(null);
  const [isDraggingState, setIsDraggingState] = useState(false);

  // Preset card art saved when the card was linked (e.g. the onboarding test card).
  const [presetArtMap, setPresetArtMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    loadPresetArtMap().then((m) => alive && setPresetArtMap(m));
    return () => {
      alive = false;
    };
  }, [cards.length]);

  // Continuous carousel position:
  // Card 0: 0, Card 1: -spacing, Card 2: -2 * spacing
  const animX = useState(() => new Animated.Value(-currentIndex * spacing))[0];
  const expandAnim = useState(() => new Animated.Value(isExpanded ? 1 : 0))[0];
  const flipAnim = useState(() => new Animated.Value(isFlipped ? 1 : 0))[0];

  // Sync animX if currentIndex or spacing changes
  useEffect(() => {
    if (isDraggingRef.current) return;
    if (animatingToIndexRef.current === currentIndex) {
      animatingToIndexRef.current = null;
      return;
    }
    animatingToIndexRef.current = null;
    Animated.spring(animX, {
      toValue: -currentIndex * spacing,
      damping: 24,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [currentIndex, spacing]);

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

  const panResponder = useState(() => PanResponder.create({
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
      onDragStart?.();
      animX.stopAnimation();
    },
    onPanResponderMove: (_, gesture) => {
      if (isExpandedRef.current || !isDraggingRef.current) return;
      if (Math.abs(gesture.dx) > 4) {
        hasMovedRef.current = true;
      }
      const curIdx = currentIndexRef.current;
      const activeSpacing = spacingRef.current;
      const currentTargetX = -curIdx * activeSpacing;
      let newX = currentTargetX + gesture.dx;

      // Soft elastic edge friction if dragging beyond ends
      const minX = -(cardsRef.current.length - 1) * activeSpacing;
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
      const activeSpacing = spacingRef.current;
      let nextIndex = curIdx;

      // Responsive fling threshold: > 28px drag or flick velocity (|vx| > 0.18)
      if (gesture.dx < -28 || gesture.vx < -0.18) {
        nextIndex = Math.min(curIdx + 1, totalCards - 1);
      } else if (gesture.dx > 28 || gesture.vx > 0.18) {
        nextIndex = Math.max(curIdx - 1, 0);
      }

      // Wide swipe multi-card jump
      if (Math.abs(gesture.dx) > activeSpacing * 0.6) {
        const cardsMoved = Math.round(-gesture.dx / activeSpacing);
        nextIndex = Math.max(0, Math.min(totalCards - 1, curIdx + cardsMoved));
      }

      isDraggingRef.current = false;
      animatingToIndexRef.current = nextIndex;
      onDragEnd?.();

      Animated.spring(animX, {
        toValue: -nextIndex * activeSpacing,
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
      const activeSpacing = spacingRef.current;
      isDraggingRef.current = false;
      animatingToIndexRef.current = curIdx;
      onDragEnd?.();

      Animated.spring(animX, {
        toValue: -curIdx * activeSpacing,
        damping: 24,
        stiffness: 240,
        mass: 0.8,
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        hasMovedRef.current = false;
      }, 120);
    },
  }))[0];


  const cardRadius = isTablet ? Math.round(11 * tScale) : 11;

  /** Text colours for the card back so it stays readable on light card-art palettes. */
  const backInkFor = (card: CardItem) => {
    const art = artMap?.[card.id];
    if (!art) return { label: null, meta: null };
    const pal = getPalette(art.paletteId);
    return {
      label: { color: pal.ink, opacity: 0.6 },
      meta: { color: pal.ink },
    };
  };

  const renderCardContent = (card: CardItem, isCenter = false, hideBalance = false) => (
    <CikkaPayCardFace
      card={card}
      showFetchRow
      onFetchDue={isCenter ? onFetchDue : undefined}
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

  // PERF: build each card's Animated interpolation graph once per position instead of on every
  // render. Recreating ~15 native-driven nodes per card on each re-render forced the native
  // animation graph to detach/reattach, causing a hitch right as a swipe settled. Same values.
  const cardAnimNodes = React.useMemo(() => cards.map((_card, index) => {
    const cardOffset = index * spacing;
    const relativeX = Animated.add(animX, cardOffset);

    // 1:1 linear physical horizontal translation with zero distortion
    const translateX = relativeX;

    // 3D Arc Angle: -spacing -> +12deg, 0 -> 0deg, +spacing -> -12deg
    const rotateY = relativeX.interpolate({
      inputRange: [-spacing * 2, -spacing, 0, spacing, spacing * 2],
      outputRange: ['18deg', '12deg', '0deg', '-12deg', '-18deg'],
    });

    // Scale: Center is 1.0, peeks are 0.88, beyond is 0.78
    const scale = relativeX.interpolate({
      inputRange: [-spacing * 2, -spacing, 0, spacing, spacing * 2],
      outputRange: [0.78, 0.88, 1, 0.88, 0.78],
    });

    // Opacity: Keep center and adjacent left/right cards completely solid (1); fade only beyond
    const opacity = relativeX.interpolate({
      inputRange: [
        -spacing * 2.2,
        -spacing * 1.6,
        -spacing,
        0,
        spacing,
        spacing * 1.6,
        spacing * 2.2,
      ],
      outputRange: [0, 0.7, 1, 1, 1, 0.7, 0],
    });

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

    const flipRotateX = '0deg';

    const flipRotateZ = '0deg';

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

    const finalScale = Animated.multiply(Animated.multiply(scale, expandScale), flipScale);
    const finalOpacity = Animated.multiply(opacity, expandOpacity);
    const finalTranslateX = Animated.add(translateX, expandTranslateX);
    return { isCurrentCenter, translateY, rotateY, expandRotateZ, finalScale, finalOpacity, finalTranslateX, flipRotateX, flipRotateZ, frontFlipRotateY, backFlipRotateY };
  }), [cards.length, currentIndex, spacing, tScale, animX, expandAnim, flipAnim]);

  // Strictly 3 cards: indices 0, 1, 2
  // We map each card index i to its dynamic position:
  // s_i = (animX + i * spacing) / spacing
  return (
    <View
      pointerEvents="auto"
      style={[
        styles.deckContainer,
        isTablet && { height: cardH },
        Platform.OS === 'web' && ({
          cursor: isDraggingState ? 'grabbing' : 'pointer',
        } as any),
      ]}
      {...(!isExpanded ? panResponder.panHandlers : {})}
    >
      {cards.map((card, index) => {
        const { isCurrentCenter, translateY, rotateY, expandRotateZ, finalScale, finalOpacity, finalTranslateX, flipRotateX, flipRotateZ, frontFlipRotateY, backFlipRotateY } = cardAnimNodes[index];
        const zIndex = isCurrentCenter ? 50 : 20;

        return (
          <Animated.View
            key={card.id || index}
            ref={isCurrentCenter ? (activeCardRef as any) : undefined}
            collapsable={false}
            style={[
              styles.cardWrapper,
              isTablet && { width: cardW, height: cardH, borderRadius: Math.round(11 * tScale) },
              isCurrentCenter && styles.centerCardWrapper,
              {
                transform: [
                  { perspective: 1000 },
                  { translateX: finalTranslateX },
                  { translateY },
                  { rotateY },
                  { scale: finalScale },
                ],
                opacity: isCurrentCenter && hideActiveCard ? 0 : finalOpacity,
                zIndex,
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
              {isCurrentCenter ? (
                <View style={[styles.flipContainer, isTablet && { width: cardW, height: cardH }]}>
                  {/* Front face: rotates 90deg to portrait when expanded, and flips left-to-right around screen Y-axis */}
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
                    {renderCardContent(card, true, isExpanded)}
                  </Animated.View>

                  {/* Back face: upright portrait layout when card is 90deg vertical, flipping left-to-right */}
                  <Animated.View
                    style={[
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
                        ) : (cardArtForSavedCard(card as any) || presetArtMap[presetArtKey(card as any)]) ? (
                          <View style={[styles.artClip, { borderRadius: cardRadius }]}>
                            <CardArtLayer artId={(cardArtForSavedCard(card as any) || presetArtMap[presetArtKey(card as any)])} width={cardW} height={cardH} />
                            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,17,36,0.42)' }]} />
                          </View>
                        ) : null}
                      </LinearGradient>
                    </View>

                    {/* Upright portrait card details */}
                    <View style={[styles.cardBackBody, { padding: isTablet ? Math.round(16 * tScale) : 14 }]}>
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
                            {card.dueDate || card.dueText || '—'}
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
                            {(card.network || 'visa').toUpperCase()}
                          </Text>
                        </View>
                      </View>
                    </View>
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
    color: 'rgba(255, 255, 255, 0.95)',
    letterSpacing: 0.3,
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
