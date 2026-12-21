import { CardFetchRow } from '@/components/pay/CardFetchRow';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { cardArtForSavedCard } from '@/utils/cardBin';
import { resolveCardContrast, textHaloForInk, withAlpha } from '@/utils/cardContrast';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

const CARD_GAP = 14;

export interface SavedCardsDrawerModalProps {
  visible: boolean;
  onClose: () => void;
  onAddCard: () => void;
}

interface SavedCardItem {
  id: string;
  name: string;
  last: string;
  used: string;
  balance: string;
  dueText: string;
  color: string;
  network?: string;
  cardholder?: string;
  artId?: string;
}

export default function SavedCardsDrawerModal({
  visible,
  onClose,
  onAddCard,
}: SavedCardsDrawerModalProps) {
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const cardWidth = Math.min(Math.max(winWidth - 76, 224), 292);
  const cardHeight = Math.min(420, Math.round(Math.max(300, winHeight * 0.50)));
  const cardSnapInterval = cardWidth + CARD_GAP;
  const offscreenY = Math.max(winHeight, 750);
  const later = useSafeTimeout();
  const { user } = useAuth();
  const { cards, fetchDueForCard } = useCards();

  const backdropAnim = useState(() => new Animated.Value(0))[0];
  const sheetAnim = useState(() => new Animated.Value(offscreenY))[0];
  const [rendered, setRendered] = useState(visible);

  const defaultCardholder =
    user?.name
      ? user.name.toUpperCase()
      : 'CIKKA MEMBER';

  const displayCards: SavedCardItem[] = (cards || []).map((c) => {
    const isFederal =
      /federal/i.test(c.bankName || '') ||
      /federal/i.test(c.name || '') ||
      c.bankType === 'federal';
    return {
      id: c.id,
      name: (c.bankName || c.name || 'CREDIT CARD').toUpperCase(),
      last: c.last4 || '4821',
      used: c.used || '0',
      balance: c.balance || c.dueAmount || '₹0.00',
      dueText: c.dueText || 'Due in 4 days',
      color: isFederal ? '#0d9488' : ((c.gradient && c.gradient[0]) || c.color || '#093a74'),
      network: (c.network as any) || 'mastercard',
      cardholder: c.cardholder || defaultCardholder,
      artId: cardArtForSavedCard(c),
    };
  });

  useEffect(() => {
    if (visible) {
      setRendered(true);
      sheetAnim.setValue(offscreenY);
      backdropAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(sheetAnim, {
          toValue: 0,
          damping: 28,
          stiffness: 240,
          mass: 0.85,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: offscreenY,
          duration: 220,
          easing: Easing.bezier(0.32, 0, 0.67, 0),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
      });
    }
  }, [visible]);

  if (!visible && !rendered) return null;

  return (
    <Modal
      visible={true}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <View style={[styles.modalOverlay, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
        {/* Stationary Ambient Backdrop (inModal prevents Android dimezisBlurView white flash) */}
        <CikkaBlurBackdrop
          inModal
          opacityAnim={backdropAnim}
          darkness="rgba(15, 23, 42, 0.42)"
          onPress={onClose}
        />

        {/* Bottom Sheet Popup Container */}
        <Animated.View
          style={[
            styles.bottomSheetContainer,
            { transform: [{ translateY: sheetAnim }] },
          ]}
        >
          {/* Header: Saved Cards (count) on left, +Add pill button on right */}
          <View style={styles.cardsDrawerHeader}>
            <Text style={styles.savedCardsHeaderTitle}>Saved Cards ({displayCards.length})</Text>
            <TouchableOpacity
              style={styles.addCardCapsuleBtn}
              activeOpacity={0.85}
              onPress={() => {
                onClose();
                later(() => onAddCard(), 150);
              }}
            >
              <Text style={styles.addCardCapsuleBtnText}>add new</Text>
            </TouchableOpacity>
          </View>

          {displayCards.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No Cards Saved</Text>
              <Text style={styles.emptySub}>Link your credit cards to track dues and earn rewards.</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              decelerationRate="fast"
              snapToInterval={cardSnapInterval}
              snapToAlignment="start"
              disableIntervalMomentum={true}
              style={styles.cardsScrollView}
              contentContainerStyle={[
                styles.cardsCarouselContent,
                { paddingHorizontal: Math.max(16, (winWidth - 28 - cardWidth) / 2) },
              ]}
            >
              {displayCards.map((c, i) => {
                const gradColors: readonly [string, string, string] = /federal/i.test(c.name || '')
                  ? ['#0d9488', '#083344', '#042f2e']
                  : i === 0
                    ? ['#07152b', '#004c8f', '#031b38']
                    : i === 1
                      ? ['#2b0b08', '#a32a19', '#40100c']
                      : ['#280816', '#861f41', '#3b091e'];
                const contrast = resolveCardContrast({ artId: c.artId, colors: gradColors });
                const halo = c.artId ? textHaloForInk(contrast.inkColor) : null;
                return (
                <View
                  key={c.id}
                  // PERF: cache each static card as a GPU texture so swiping doesn't redraw gradients/shadows
                  renderToHardwareTextureAndroid
                  shouldRasterizeIOS
                  style={[
                    styles.metalCreditCard,
                    {
                      width: cardWidth,
                      height: cardHeight,
                      backgroundColor: gradColors[0],
                    },
                  ]}
                >
                  {/* Rich Bank Gradient */}
                  <LinearGradient
                    colors={gradColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Card art (rotated to fit this vertical card) */}
                  {c.artId ? (
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        width: cardHeight,
                        height: cardWidth,
                        left: (cardWidth - cardHeight) / 2,
                        top: (cardHeight - cardWidth) / 2,
                        transform: [{ rotate: '90deg' }],
                      }}
                    >
                      <CardArtLayer artId={c.artId} width={cardHeight} height={cardWidth} />
                    </View>
                  ) : null}

                  {/* Ambient Metallic Gloss Overlay */}
                  <LinearGradient
                    colors={
                      contrast.isLight
                        ? ['rgba(255,255,255,0.26)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.20)']
                        : ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.02)', 'rgba(0,0,0,0.25)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />

                  {/* Top Row: Bank Name */}
                  <View style={styles.cardTopRow}>
                    <View>
                      <Text style={[styles.cardBankTitle, { color: contrast.inkColor }, halo]}>
                        {c.name || 'CREDIT CARD'}
                      </Text>
                      <Text style={[styles.cardVerifiedTag, { color: contrast.inkSoftColor }, halo]}>
                        LINKED &amp; VERIFIED
                      </Text>
                    </View>
                    <View style={{ maxWidth: '55%', alignItems: 'flex-end' }}>
                      <CardFetchRow
                        card={cards.find((x) => x.id === c.id)}
                        onFetch={fetchDueForCard}
                        ink={{ color: contrast.inkColor }}
                      />
                    </View>
                  </View>

                  {/* Middle Section: Gold EMV Chip, Contactless Wave & Masked Digits */}
                  <View style={styles.cardMiddleRow}>
                    <View style={styles.chipContactlessRow}>
                      {/* Gold Brass EMV Smart Chip */}
                      <View style={styles.emvChipBox}>
                        <LinearGradient
                          colors={['#fde68a', '#f59e0b', '#b45309']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={StyleSheet.absoluteFill}
                        />
                        <View style={styles.chipGridLineH} />
                        <View style={styles.chipGridLineV} />
                        <View style={styles.chipCenterCircle} />
                      </View>

                      {/* Contactless Wave SVG */}
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={withAlpha(contrast.inkColor, 0.8)} strokeWidth={2}>
                        <Path d="M8.5 14.5A4.5 4.5 0 0 0 12 16a4.5 4.5 0 0 0 3.5-1.5" />
                        <Path d="M6 12a8.5 8.5 0 0 1 12 0" />
                        <Path d="M3.5 9.5a12.5 12.5 0 0 1 17 0" />
                      </Svg>
                    </View>

                    {/* Monospace Masked Card Number */}
                    <Text style={[styles.cardMaskedDigits, { color: contrast.inkColor }, halo]}>
                      •••• •••• •••• {c.last || '4821'}
                    </Text>
                  </View>

                  {/* Bottom Section: Cardholder & Outstanding */}
                  <View style={styles.cardBottomRow}>
                    <View style={styles.cardMetaRow}>
                      <View>
                        <Text style={[styles.cardMetaLabel, { color: contrast.inkSoftColor }, halo]}>
                          CARDHOLDER
                        </Text>
                        <Text style={[styles.cardMetaValue, { color: contrast.inkColor }, halo]}>
                          {c.cardholder || 'CIKKA MEMBER'}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.cardMetaLabel, { color: contrast.inkSoftColor }, halo]}>
                          OUTSTANDING
                        </Text>
                        <Text style={[styles.cardOutstandingValue, { color: contrast.inkColor }, halo]}>
                          {c.balance || '₹28,450.00'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              );
              })}
            </ScrollView>
          )}

          {/* Bottom Sticky Done Button */}
          <TouchableOpacity
            style={styles.cardsDoneBtn}
            activeOpacity={0.88}
            onPress={onClose}
          >
            <Text style={styles.cardsDoneBtnText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
  },
  bottomSheetContainer: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 34,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 0,
  },
  cardsDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 4,
  },
  savedCardsHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  addCardCapsuleBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#0f172a',
  },
  addCardCapsuleBtnText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  cardsScrollView: {
    marginHorizontal: -20,
    overflow: 'hidden',
  },
  cardsCarouselContent: {
    gap: CARD_GAP,
    paddingVertical: 10,
  },
  metalCreditCard: {
    width: 268,
    height: 390,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 0,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardBankTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  cardVerifiedTag: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 1.2,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  mastercardLogoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mcCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    opacity: 0.95,
  },
  cardMiddleRow: {
    gap: 16,
    marginVertical: 'auto',
  },
  chipContactlessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emvChipBox: {
    width: 38,
    height: 26,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.8)',
  },
  chipGridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 12,
    height: 1,
    backgroundColor: 'rgba(120, 53, 15, 0.4)',
  },
  chipGridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 13,
    width: 1,
    backgroundColor: 'rgba(120, 53, 15, 0.4)',
  },
  chipCenterCircle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    left: 15,
    top: 9,
    borderWidth: 1,
    borderColor: 'rgba(120, 53, 15, 0.4)',
  },
  cardMaskedDigits: {
    fontSize: 16.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#ffffff',
    letterSpacing: 2.6,
    marginTop: 2,
  },
  cardBottomRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    paddingTop: 12,
    gap: 10,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardMetaLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  cardMetaValue: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  cardOutstandingValue: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#6ee7b7',
    marginTop: 2,
  },
  cardsDoneBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 2,
  },
  cardsDoneBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
  },
});

