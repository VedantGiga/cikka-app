import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { LinearGradient } from 'expo-linear-gradient';
import { bankIdFromName, filterCardArtLibrary, type CardArtVariant } from '@/constants/cardArtLibrary';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';

import { hitSlopFor } from '@/constants/touch';
const OPEN_MS = 320;
const OPEN_EASING = Easing.bezier(0.22, 1, 0.36, 1);

const NETWORK_LABEL: Record<string, string> = {
  VISA: 'Visa',
  MASTERCARD: 'Mastercard',
  RUPAY: 'RuPay',
  AMEX: 'American Express',
  DINERS: 'Diners Club',
  MAESTRO: 'Maestro',
  JCB: 'JCB',
  UNIONPAY: 'UnionPay',
};

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

interface CarouselVariantCardProps {
  variant: CardArtVariant & { popular?: boolean };
  index: number;
  cardW: number;
  cardH: number;
  snapInterval: number;
  scrollX: SharedValue<number>;
  selected: boolean;
  last4?: string;
  onPress: (index: number, artId: string) => void;
}

const CarouselVariantCard = React.memo(function CarouselVariantCard({
  variant,
  index,
  cardW,
  cardH,
  snapInterval,
  scrollX,
  selected,
  last4,
  onPress,
}: CarouselVariantCardProps) {
  const thumb = CARD_ART_THUMBS[variant.artId];
  const sheen = useSharedValue(0);
  const checkPop = useSharedValue(selected ? 1 : 0);
  const contrast = useMemo(() => resolveCardContrast({ artId: variant.artId }), [variant.artId]);

  useEffect(() => {
    checkPop.value = withSpring(selected ? 1 : 0, {
      damping: 14,
      stiffness: 260,
      mass: 0.7,
    });
    if (selected) {
      sheen.value = 0;
      sheen.value = withSequence(
        withTiming(1, { duration: 680, easing: Easing.bezier(0.3, 0, 0.2, 1) }),
        withTiming(1, { duration: 0 })
      );
    }
  }, [selected, checkPop, sheen]);

  const cardAnimStyle = useAnimatedStyle(() => {
    const center = index * snapInterval;
    const dist = (scrollX.value - center) / Math.max(1, snapInterval);
    const absDist = Math.abs(dist);
    const scale = interpolate(absDist, [0, 1, 2], [1, 0.86, 0.76], Extrapolation.CLAMP);
    const translateY = interpolate(absDist, [0, 1, 2], [0, 10, 16], Extrapolation.CLAMP);
    const opacity = interpolate(absDist, [0, 1, 2], [1, 0.76, 0.45], Extrapolation.CLAMP);
    const rotate = interpolate(dist, [-1, 0, 1], [-2.5, 0, 2.5], Extrapolation.CLAMP);

    return {
      opacity,
      transform: [{ translateY }, { scale }, { rotateZ: `${rotate}deg` }],
    };
  });

  const sheenStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sheen.value, [0, 0.2, 0.8, 1], [0, 0.75, 0.5, 0]),
    transform: [
      {
        translateX: interpolate(sheen.value, [0, 1], [-cardW * 0.7, cardW * 1.15]),
      },
      { rotate: '18deg' },
    ],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: checkPop.value,
    transform: [{ scale: interpolate(checkPop.value, [0, 1], [0.4, 1], Extrapolation.CLAMP) }],
  }));

  return (
    <Animated.View style={[styles.carouselItem, { width: cardW }, cardAnimStyle]}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onPress(index, variant.artId)}
        accessibilityRole="button"
        accessibilityLabel={`${variant.name}${selected ? ', selected' : ''}`}
      >
        <View
          style={[
            styles.cardFrame,
            { width: cardW, height: cardH },
            selected && styles.cardFrameSelected,
          ]}
        >
          <View style={[styles.artBox, { width: '100%', height: '100%' }]}>
            {thumb ? (
              <Image
                source={thumb}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
                fadeDuration={0}
              />
            ) : (
              <CardArtLayer artId={variant.artId} width={cardW} height={cardH} />
            )}

            {/* Subtle last-4 preview so user sees how their card will look */}
            {last4 ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.previewLast4,
                  { color: withAlpha(contrast.bottomLeftInk, 0.88) },
                  textHaloForInk(contrast.bottomLeftInk),
                ]}
              >
                •••• {last4}
              </Text>
            ) : null}

            {/* Glossy light sweep on selection */}
            <Animated.View pointerEvents="none" style={[styles.sheenWrap, sheenStyle]}>
              <LinearGradient
                colors={[
                  'rgba(255,255,255,0)',
                  'rgba(255,255,255,0.42)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>

          {/* Animated selection checkmark badge */}
          <Animated.View pointerEvents="none" style={[styles.checkBadge, badgeStyle]}>
            <Svg
              width={12}
              height={12}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Polyline points="20 6 9 17 4 12" />
            </Svg>
          </Animated.View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const CompactVariantTile = React.memo(function CompactVariantTile({
  artId,
  name,
  active,
  tileW,
  tileH,
  onSelect,
}: {
  artId: string;
  name: string;
  active: boolean;
  tileW: number;
  tileH: number;
  onSelect: () => void;
}) {
  const thumb = CARD_ART_THUMBS[artId];
  return (
    <TouchableOpacity
      activeOpacity={0.86}
      onPress={onSelect}
      style={[styles.tile, { width: tileW }, active && styles.tileActive]}
    >
      <View style={[styles.tileArtBox, { width: tileW - 8, height: tileH }]}>
        {thumb ? (
          <Image
            source={thumb}
            style={{ width: tileW - 8, height: tileH }}
            resizeMode="cover"
            fadeDuration={0}
          />
        ) : (
          <CardArtLayer artId={artId} width={tileW - 4} height={tileH} />
        )}
        {active ? (
          <View style={styles.checkBadgeSmall}>
            <Svg
              width={10}
              height={10}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={3.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Polyline points="20 6 9 17 4 12" />
            </Svg>
          </View>
        ) : null}
      </View>
      <Text style={[styles.tileName, active && styles.tileNameActive]} numberOfLines={1}>
        {name}
      </Text>
    </TouchableOpacity>
  );
});

export interface CardVariantPickerSheetProps {
  visible: boolean;
  /** 'pick' = variants available for the card; 'customize' = applied art + custom design. */
  mode?: 'pick' | 'customize';
  hasCustomArt?: boolean;
  /** Customize mode: switch back to the variant list. */
  onChangeVariant?: () => void;
  /** Bank and network as reported by Razorpay for the tokenised card. */
  bankName?: string;
  network?: string;
  /** Cikka bank id detected from the card number (IIN lookup). Falls back to the bank name. */
  bankId?: string | null;
  /** Detected card type from the IIN lookup (credit | debit | prepaid | unknown). */
  cardType?: string | null;
  /** consumer | business, from the card-number lookup (hides designs of the other kind). */
  subType?: string | null;
  /** Art ids other users with this card picked most, shown first. */
  suggestedArtIds?: string[];
  last4?: string;
  currentArtId?: string;
  /** Show at most this many designs (most popular first). Unset = all. */
  maxVariants?: number;
  /** Hide the design search box. */
  hideSearch?: boolean;
  /** The card is already known: offer only these designs (with a link to see the rest). */
  lockedArtIds?: string[];
  onAddCard: (artId: string) => void;
  /** Open the card customiser (colours / finish) instead of a bank design. */
  onCustomize: () => void;
  onClose: () => void;
}

/** Card Art picker with interactive snapping carousel, live preview, search filter, and sheen feedback. */
export function CardVariantPickerSheet({
  visible,
  mode = 'pick',
  hasCustomArt,
  onChangeVariant,
  bankName,
  network,
  bankId,
  cardType,
  subType,
  suggestedArtIds,
  last4,
  currentArtId,
  maxVariants,
  hideSearch,
  lockedArtIds,
  onAddCard,
  onCustomize,
  onClose,
}: CardVariantPickerSheetProps) {
  const insets = useSafeAreaInsets();
  const later = useSafeTimeout();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const resolvedBankId = bankId || bankIdFromName(bankName);
  // Callers often build the suggestions array inline (new identity every render). Key it by content so the
  // filter (and the open/reset effect that depends on it) only re-runs when the suggestions really change.
  const suggestionsKey = (suggestedArtIds || []).join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableSuggestions = useMemo(() => suggestedArtIds, [suggestionsKey]);

  const baseFilter = useMemo(
    () =>
      filterCardArtLibrary({
        bankId: resolvedBankId,
        network,
        cardType,
        subType,
        suggestions: stableSuggestions,
        showAll,
      }),
    [resolvedBankId, network, cardType, subType, stableSuggestions, showAll]
  );

  const filteredResult = useMemo(
    () =>
      filterCardArtLibrary({
        bankId: resolvedBankId,
        network,
        cardType,
        subType,
        suggestions: stableSuggestions,
        query,
        showAll,
      }),
    [resolvedBankId, network, cardType, subType, stableSuggestions, query, showAll]
  );

  // Memoised: a new array on every render would re-run the open/reset effect below on each render and make
  // the sheet flicker and jump back, so the user could not select a design.
  const [lockOverride, setLockOverride] = useState(false);
  const lockKey = (lockedArtIds || []).join(',');
  useEffect(() => {
    setLockOverride(false);
  }, [visible, lockKey, resolvedBankId]);
  const lockedActive =
    !!lockKey && !lockOverride && baseFilter.variants.some((v) => (lockedArtIds || []).includes(v.artId));
  const limitList = useMemo(
    () => <T extends { artId: string }>(list: T[]): T[] => {
      let out = list;
      if (lockedActive) {
        const only = out.filter((v) => (lockedArtIds || []).includes(v.artId));
        if (only.length) out = only;
      }
      return maxVariants ? out.slice(0, maxVariants) : out;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lockedActive, lockKey, maxVariants]
  );
  const allVariants = useMemo(() => limitList(baseFilter.variants), [baseFilter.variants, limitList]);
  const filteredVariants = useMemo(() => limitList(filteredResult.variants), [filteredResult.variants, limitList]);
  const hiddenCount = baseFilter.hiddenCount;
  const bankTotal = baseFilter.bankTotal;
  const [selected, setSelected] = useState<string | undefined>(currentArtId);
  const [activeIndex, setActiveIndex] = useState(0);

  // Never carry "show all" across cards or sheet re-opens: each card starts with the BIN-filtered view.
  useEffect(() => {
    setShowAll(false);
  }, [visible, resolvedBankId, network, cardType]);

  const sheetWidth = Math.min(winWidth - 28, 500);
  const cardW = Math.min(256, Math.round(sheetWidth * 0.64));
  const cardH = Math.round(cardW / 1.586);
  const itemGap = 14;
  const snapInterval = cardW + itemGap;
  const sidePad = Math.max(20, Math.round((sheetWidth - cardW) / 2));

  const tileW = Math.min(210, Math.round(sheetWidth * 0.54));
  const tileH = Math.round(tileW / 1.586);
  const networkLabel = network ? NETWORK_LABEL[String(network).toUpperCase()] || network : '';

  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);
  const sheetY = useSharedValue(winHeight * 0.55);
  const backdropOpacity = useSharedValue(0);
  const ctaScale = useSharedValue(1);

  const handleClose = useCallback(() => {
    backdropOpacity.value = withTiming(0, { duration: 180 });
    sheetY.value = withTiming(winHeight * 0.55, { duration: 220, easing: Easing.in(Easing.cubic) });
    later(onClose, 180);
  }, [backdropOpacity, sheetY, winHeight, onClose, later]);

  useEffect(() => {
    if (!visible) return;
    setQuery('');
    const initialIdx = currentArtId
      ? Math.max(
          0,
          allVariants.findIndex((v) => v.artId === currentArtId)
        )
      : 0;
    const initialArt = allVariants[initialIdx]?.artId ?? currentArtId;
    setActiveIndex(initialIdx);
    setSelected(initialArt);

    sheetY.value = winHeight * 0.55;
    backdropOpacity.value = 0;
    backdropOpacity.value = withTiming(1, { duration: 220 });
    sheetY.value = withTiming(0, { duration: OPEN_MS, easing: OPEN_EASING });

    scrollX.value = initialIdx * snapInterval;
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({ x: initialIdx * snapInterval, animated: false });
    }, 40);
    return () => clearTimeout(t);
  }, [visible, currentArtId, allVariants, snapInterval, sheetY, backdropOpacity, scrollX, winHeight]);

  // Reset carousel to index 0 when search query or showAll filter changes
  useEffect(() => {
    if (!visible) return;
    const keptIdx = selected ? filteredVariants.findIndex((v) => v.artId === selected) : -1;
    const nextIdx = keptIdx >= 0 ? keptIdx : 0;
    setActiveIndex(nextIdx);
    scrollX.value = nextIdx * snapInterval;
    if (filteredVariants.length > 0) {
      setSelected(filteredVariants[nextIdx].artId);
    }
    scrollRef.current?.scrollTo({ x: nextIdx * snapInterval, animated: false });
  }, [query, showAll, visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateIndexFromScroll = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(filteredVariants.length - 1, idx));
      setActiveIndex(clamped);
      const item = filteredVariants[clamped];
      if (item) setSelected(item.artId);
    },
    [filteredVariants]
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
    onMomentumEnd: (e) => {
      const idx = Math.round(e.contentOffset.x / Math.max(1, snapInterval));
      runOnJS(updateIndexFromScroll)(idx);
    },
  });

  const handleCardPress = useCallback(
    (index: number, artId: string) => {
      setActiveIndex(index);
      setSelected(artId);
      scrollRef.current?.scrollTo({ x: index * snapInterval, animated: true });
    },
    [snapInterval]
  );

  const handleApplyPress = useCallback(() => {
    if (!selected) return;
    ctaScale.value = withSequence(
      withTiming(0.95, { duration: 90 }),
      withSpring(1, { damping: 14, stiffness: 280 })
    );
    onAddCard(selected);
  }, [selected, ctaScale, onAddCard]);

  const activeVariant =
    filteredVariants.find((v) => v.artId === selected) ?? filteredVariants[activeIndex];

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, handleClose]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetY.value }],
  }));

  const ctaAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ctaScale.value }],
  }));

  const progressRatio =
    filteredVariants.length > 1 ? (activeIndex + 1) / filteredVariants.length : 1;

  const metaLine = [bankName, networkLabel, last4 ? `•••• ${last4}` : ''].filter(Boolean).join(' · ');

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none" onRequestClose={handleClose}>
      <View style={[styles.modalRoot, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} pointerEvents="none" />
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />

        <Animated.View
          style={[
            styles.sheet,
            {
              width: '100%',
              maxWidth: 500,
            },
            sheetAnimStyle,
          ]}
        >
          <View style={styles.sheetInnerClip}>
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>
                  {mode === 'customize' ? 'Customize your card art' : 'Choose your card art'}
                </Text>
                {mode === 'pick' && allVariants.length > 0 ? (
                  <View style={styles.countPill}>
                    <Text style={styles.countPillText}>{allVariants.length}</Text>
                  </View>
                ) : null}
              </View>
              {metaLine ? <Text style={styles.subtitle}>{metaLine}</Text> : null}
            </View>

            <TouchableOpacity hitSlop={hitSlopFor(32)}
              style={styles.closeBtn}
              activeOpacity={0.75}
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Svg
                width={15}
                height={15}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#475569"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {mode === 'customize' ? (
            <>
              <ScrollView
                horizontal
                contentContainerStyle={styles.row}
                showsHorizontalScrollIndicator={false}
              >
                {currentArtId && !hasCustomArt ? (
                  <CompactVariantTile
                    artId={currentArtId}
                    name="Applied design"
                    active
                    tileW={tileW}
                    tileH={tileH}
                    onSelect={handleClose}
                  />
                ) : null}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onCustomize}
                  style={[styles.tile, { width: tileW }, hasCustomArt && styles.tileActive]}
                >
                  <View style={[styles.tileArtBox, styles.customBox, { width: tileW - 8, height: tileH }]}>
                    <Text style={styles.customPlus}>+</Text>
                    <Text style={styles.customText}>
                      {hasCustomArt ? 'Edit custom design' : 'Custom design'}
                    </Text>
                  </View>
                  <Text style={[styles.tileName, hasCustomArt && styles.tileNameActive]} numberOfLines={1}>
                    {hasCustomArt ? 'Applied · Custom design' : 'Design your own'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>

              <TouchableOpacity style={styles.cta} activeOpacity={0.88} onPress={onCustomize}>
                <Text style={styles.ctaText}>
                  {hasCustomArt ? 'Edit custom design' : 'Create custom design'}
                </Text>
              </TouchableOpacity>

              {allVariants.length > 0 && onChangeVariant ? (
                <TouchableOpacity style={styles.secondary} activeOpacity={0.78} onPress={onChangeVariant}>
                  <Text style={styles.secondaryText}>Choose a different card variant</Text>
                </TouchableOpacity>
              ) : null}
            </>
          ) : (
            <>
              {/* Which card do you have? Tap the card name to narrow to that card's designs. */}
              {hideSearch && !lockedActive && allVariants.length > 1 ? (
                <View style={{ marginBottom: 10 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 6, paddingHorizontal: 4 }}>
                    Which card do you have?
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}>
                    {Array.from(new Set(allVariants.map((v) => v.name))).map((n) => {
                      const on = query === n;
                      return (
                        <TouchableOpacity
                          key={n}
                          activeOpacity={0.8}
                          onPress={() => setQuery(on ? '' : n)}
                          style={{
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            borderRadius: 999,
                            backgroundColor: on ? '#0B0B0F' : '#F1F5F9',
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '700', color: on ? '#fff' : '#334155' }}>{n}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              {/* Quick search filter when the bank has many variants */}
              {!hideSearch && !lockedActive && allVariants.length > 6 ? (
                <View style={styles.searchWrap}>
                  <Svg
                    width={15}
                    height={15}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <Circle cx="11" cy="11" r="7" />
                    <Line x1="20" y1="20" x2="16.2" y2="16.2" />
                  </Svg>
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={`Search ${bankName || 'card'} designs...`}
                    placeholderTextColor="#94A3B8"
                    style={styles.searchInput}
                    returnKeyType="search"
                    autoCorrect={false}
                    autoCapitalize="none"
                  />
                  {query.length > 0 ? (
                    <TouchableOpacity accessibilityLabel="Clear search"
                      onPress={() => setQuery('')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.searchClear}
                    >
                      <Svg
                        width={12}
                        height={12}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#475569"
                        strokeWidth={2.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <Line x1="18" y1="6" x2="6" y2="18" />
                        <Line x1="6" y1="6" x2="18" y2="18" />
                      </Svg>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}

              {filteredVariants.length > 0 ? (
                <>
                  {/* Interactive Snapping Carousel */}
                  <View style={styles.carouselBleed}>
                    <AnimatedScrollView
                      ref={scrollRef as any}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      decelerationRate="fast"
                      snapToInterval={snapInterval}
                      snapToAlignment="start"
                      scrollEventThrottle={16}
                      onScroll={onScroll}
                      onMomentumScrollEnd={(e) => {
                        if (Platform.OS === 'web') {
                          const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, snapInterval));
                          updateIndexFromScroll(idx);
                        }
                      }}
                      contentContainerStyle={{
                        paddingHorizontal: sidePad,
                        paddingVertical: 14,
                        gap: itemGap,
                      }}
                    >
                      {filteredVariants.map((v, idx) => (
                        <CarouselVariantCard
                          key={v.artId}
                          variant={v}
                          index={idx}
                          cardW={cardW}
                          cardH={cardH}
                          snapInterval={snapInterval}
                          scrollX={scrollX}
                          selected={selected === v.artId}
                          last4={last4}
                          onPress={handleCardPress}
                        />
                      ))}
                    </AnimatedScrollView>
                  </View>

                  {/* Live Selected Card Label & Counter */}
                  <View style={styles.selectionMeta}>
                    <Text style={styles.selectedName} numberOfLines={1}>
                      {activeVariant?.name || 'Select a design'}
                    </Text>
                    {activeVariant?.popular ? (
                      <View style={styles.popularPill}>
                        <Text style={styles.popularPillText}>Popular for your card</Text>
                      </View>
                    ) : null}
                    <Text style={styles.selectedHint}>
                      {filteredVariants.length > 1
                        ? `${Math.min(activeIndex + 1, filteredVariants.length)} of ${filteredVariants.length} · Swipe or tap to preview`
                        : 'Tap apply to set this design'}
                    </Text>

                    {filteredVariants.length > 1 ? (
                      filteredVariants.length <= 8 ? (
                        <View style={styles.dotsRow}>
                          {filteredVariants.map((v, i) => (
                            <TouchableOpacity
                              key={v.artId}
                              onPress={() => handleCardPress(i, v.artId)}
                              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                              style={[styles.dot, i === activeIndex && styles.dotActive]}
                            />
                          ))}
                        </View>
                      ) : (
                        <View style={styles.progressTrack}>
                          <View
                            style={[
                              styles.progressFill,
                              { width: `${Math.max(10, Math.round(progressRatio * 100))}%` },
                            ]}
                          />
                        </View>
                      )
                    ) : null}
                  </View>

                  {/* Primary Apply CTA */}
                  <Animated.View style={ctaAnimStyle}>
                    <TouchableOpacity
                      style={[styles.cta, !selected && styles.ctaDisabled]}
                      disabled={!selected}
                      activeOpacity={0.9}
                      onPress={handleApplyPress}
                    >
                      <Text style={styles.ctaText} numberOfLines={1}>
                        {activeVariant ? `Apply ${activeVariant.name}` : 'Apply card art'}
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>
                </>
              ) : (
                <View style={styles.empty}>
                  <Text style={styles.emptyTitle}>
                    {query.trim()
                      ? 'No matching designs'
                      : hiddenCount > 0
                        ? `No ${networkLabel || 'matching'} designs found`
                        : 'No designs yet'}
                  </Text>
                  <Text style={styles.emptyText}>
                    {query.trim()
                      ? `Nothing matched "${query.trim()}". Try a different name.`
                      : hiddenCount > 0
                        ? `We have ${bankTotal} ${bankName || 'bank'} designs, but none matched the detected card network/type.`
                        : `We don't have ${bankName || 'this bank'}'s card designs yet. You can still style your card your way.`}
                  </Text>
                  {query.trim() ? (
                    <TouchableOpacity style={styles.clearFilterBtn} onPress={() => setQuery('')}>
                      <Text style={styles.clearFilterBtnText}>Show all designs</Text>
                    </TouchableOpacity>
                  ) : hiddenCount > 0 ? (
                    <TouchableOpacity style={styles.clearFilterBtn} onPress={() => setShowAll(true)}>
                      <Text style={styles.clearFilterBtnText}>Show all {bankTotal} designs</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}

              {lockedActive ? (
                <TouchableOpacity style={styles.clearFilterBtn} activeOpacity={0.8} onPress={() => setLockOverride(true)}>
                  <Text style={styles.clearFilterBtnText}>Not your card? See all {bankName || ''} designs</Text>
                </TouchableOpacity>
              ) : null}

              {/* Secondary Custom Design Action */}
              <TouchableOpacity style={styles.secondaryPill} activeOpacity={0.8} onPress={onCustomize}>
                <Svg
                  width={15}
                  height={15}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <Path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
                </Svg>
                <Text style={styles.secondaryText}>Create a custom design instead</Text>
              </TouchableOpacity>
            </>
          )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  backdrop: {
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 20,
  },
  sheetInnerClip: {
    borderRadius: 33,
    overflow: 'hidden',
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 22,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#0F172A',
    paddingVertical: 0,
  },
  searchClear: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
    marginBottom: 4,
  },
  filterMetaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterMetaLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  popularPill: {
    marginTop: 4,
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: '#F3E8FF',
  },
  popularPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  carouselBleed: {
    marginHorizontal: -22,
  },
  carouselItem: {
    alignItems: 'center',
  },
  cardFrame: {
    borderRadius: 14,
    padding: 3,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  cardFrameSelected: {
    borderColor: '#0F172A',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 10,
  },
  artBox: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  previewLast4: {
    position: 'absolute',
    left: 12,
    bottom: 10,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  sheenWrap: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 72,
  },
  checkBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  checkBadgeSmall: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionMeta: {
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 14,
  },
  selectedName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  selectedHint: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#0F172A',
  },
  progressTrack: {
    width: 84,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    marginTop: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#0F172A',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 6,
    paddingRight: 8,
  },
  customBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customPlus: {
    fontSize: 28,
    fontWeight: '300',
    color: '#0F172A',
    lineHeight: 30,
  },
  customText: {
    marginTop: 2,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  tile: {
    padding: 4,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tileActive: {
    borderColor: '#0F172A',
  },
  tileArtBox: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  tileName: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
  tileNameActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  empty: {
    paddingVertical: 26,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 280,
  },
  clearFilterBtn: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  clearFilterBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  cta: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 4,
  },
  ctaDisabled: {
    opacity: 0.4,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondary: {
    marginTop: 10,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPill: {
    marginTop: 10,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
});
