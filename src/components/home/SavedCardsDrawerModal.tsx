import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  Modal,
  Animated,
  Easing,
  Platform,
  TouchableWithoutFeedback,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Line, Polyline } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { useCards } from '@/context/CardContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 76, 292);
const CARD_GAP = 14;
const CARD_SNAP_INTERVAL = CARD_WIDTH + CARD_GAP;
const CARD_SIDE_INSET = (SCREEN_WIDTH - CARD_WIDTH) / 2;

export interface SavedCardsDrawerModalProps {
  visible: boolean;
  onClose: () => void;
  onAddCard: () => void;
}

interface SavedCardItem {
  id: string;
  name: string;
  last: string;
  limit: string;
  used: string;
  balance: string;
  dueText: string;
  color: string;
  network?: string;
  cardholder?: string;
}

export default function SavedCardsDrawerModal({
  visible,
  onClose,
  onAddCard,
}: SavedCardsDrawerModalProps) {
  const { cards, removeCard } = useCards();
  const [cardToRemove, setCardToRemove] = useState<{ id: string; name: string } | null>(null);

  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT || 750)).current;
  const [rendered, setRendered] = useState(visible);

  const defaultCards: SavedCardItem[] = [
    { id: '1', name: 'HDFC REGALIA', last: '4821', limit: '1,50,000', used: '28,450', balance: '₹28,450.00', dueText: 'Due in 4 days', color: '#093a74', network: 'mastercard', cardholder: 'SUJAL P' },
    { id: '2', name: 'ICICI BANK', last: '9012', limit: '2,00,000', used: '14,200', balance: '₹14,200.00', dueText: 'Due in 12 days', color: '#7c2d12', network: 'visa', cardholder: 'SUJAL P' },
    { id: '3', name: 'AXIS BANK', last: '3341', limit: '3,00,000', used: '8,900', balance: '₹8,900.00', dueText: 'Due in 18 days', color: '#861f41', network: 'rupay', cardholder: 'SUJAL P' },
  ];

  const displayCards: SavedCardItem[] =
    cards && cards.length > 0
      ? cards.map((c) => ({
          id: c.id,
          name: (c.bankName || c.name || 'CREDIT CARD').toUpperCase(),
          last: c.last4 || '4821',
          limit: c.limit || '1,50,000',
          used: c.used || '28,450',
          balance: c.balance || c.dueAmount || '₹28,450.00',
          dueText: c.dueText || 'Due in 4 days',
          color: (c.gradient && c.gradient[0]) || c.color || '#093a74',
          network: (c.network as any) || 'mastercard',
          cardholder: c.cardholder || 'SUJAL P',
        }))
      : defaultCards;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      sheetAnim.setValue(SCREEN_HEIGHT || 750);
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
          toValue: SCREEN_HEIGHT || 750,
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
    <>
      <Modal
        visible={true}
        transparent
        animationType="none"
        onRequestClose={onClose}
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          {/* Stationary Ambient Blur Backdrop (Minimal blurred effects on home page) */}
          <CikkaBlurBackdrop opacityAnim={backdropAnim} onPress={onClose} />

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
                  setTimeout(() => onAddCard(), 150);
                }}
              >
                <Text style={styles.addCardCapsuleBtnText}>+Add</Text>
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
                decelerationRate="fast"
                snapToInterval={CARD_SNAP_INTERVAL}
                snapToAlignment="start"
                disableIntervalMomentum={true}
                style={styles.cardsScrollView}
                contentContainerStyle={[
                  styles.cardsCarouselContent,
                  { paddingHorizontal: CARD_SIDE_INSET },
                ]}
              >
                {displayCards.map((c, i) => (
                  <View
                    key={c.id}
                    style={[
                      styles.metalCreditCard,
                      {
                        backgroundColor:
                          i === 0
                            ? '#07152b'
                            : i === 1
                              ? '#2b0b08'
                              : '#280816',
                      },
                    ]}
                  >
                    {/* Rich Bank Gradient */}
                    <LinearGradient
                      colors={
                        i === 0
                          ? ['#07152b', '#004c8f', '#031b38']
                          : i === 1
                            ? ['#2b0b08', '#a32a19', '#40100c']
                            : ['#280816', '#861f41', '#3b091e']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />

                    {/* Ambient Metallic Gloss Overlay */}
                    <LinearGradient
                      colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.02)', 'rgba(0,0,0,0.25)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />

                    {/* Top Row: Bank Name & Brand Network Badge */}
                    <View style={styles.cardTopRow}>
                      <View>
                        <Text style={styles.cardBankTitle}>{c.name || 'CREDIT CARD'}</Text>
                        <Text style={styles.cardVerifiedTag}>LINKED &amp; VERIFIED</Text>
                      </View>
                      {/* Mastercard / Network Logo */}
                      <View style={styles.mastercardLogoWrap}>
                        <View style={[styles.mcCircle, { backgroundColor: '#eb001b' }]} />
                        <View style={[styles.mcCircle, { backgroundColor: '#f79e1b', marginLeft: -8 }]} />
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
                        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={2}>
                          <Path d="M8.5 14.5A4.5 4.5 0 0 0 12 16a4.5 4.5 0 0 0 3.5-1.5" />
                          <Path d="M6 12a8.5 8.5 0 0 1 12 0" />
                          <Path d="M3.5 9.5a12.5 12.5 0 0 1 17 0" />
                        </Svg>
                      </View>

                      {/* Monospace Masked Card Number */}
                      <Text style={styles.cardMaskedDigits}>•••• •••• •••• {c.last || '4821'}</Text>
                    </View>

                    {/* Bottom Section: Cardholder, Outstanding & Remove Card Button */}
                    <View style={styles.cardBottomRow}>
                      <View style={styles.cardMetaRow}>
                        <View>
                          <Text style={styles.cardMetaLabel}>CARDHOLDER</Text>
                          <Text style={styles.cardMetaValue}>{c.cardholder || 'SUJAL P'}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.cardMetaLabel}>OUTSTANDING</Text>
                          <Text style={styles.cardOutstandingValue}>{c.balance || '₹28,450.00'}</Text>
                        </View>
                      </View>

                      {/* Minimal & Visible Remove Saved Card Button */}
                      <TouchableOpacity
                        style={styles.cardRemoveBtn}
                        activeOpacity={0.75}
                        onPress={() => setCardToRemove({ id: c.id, name: c.name || 'Credit Card' })}
                      >
                        <Svg width={13.5} height={13.5} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                          <Polyline points="3 6 5 6 21 6" />
                          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </Svg>
                        <Text style={styles.cardRemoveBtnText}>Remove Saved Card</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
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

      {/* ── CARD REMOVAL CONFIRMATION MODAL ── */}
      <Modal
        visible={!!cardToRemove}
        transparent
        animationType="fade"
        onRequestClose={() => setCardToRemove(null)}
      >
        <View style={styles.blurModalOverlay}>
          <TouchableWithoutFeedback onPress={() => setCardToRemove(null)}>
            <BlurView
              intensity={8}
              tint="light"
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
          </TouchableWithoutFeedback>

          <View style={styles.warningCardSheet}>
            <View style={styles.warningIconCircle}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
                onPress={() => {
                  if (cardToRemove) {
                    removeCard(cardToRemove.id);
                    setCardToRemove(null);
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
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  bottomSheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
  },
  cardsDrawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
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
    overflow: 'visible',
  },
  cardsCarouselContent: {
    gap: CARD_GAP,
    paddingVertical: 10,
  },
  metalCreditCard: {
    width: CARD_WIDTH,
    height: 420,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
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
  cardRemoveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    height: 34,
    borderRadius: 10,
  },
  cardRemoveBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  cardsDoneBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  cardsDoneBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  blurModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  warningCardSheet: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 20,
  },
  warningIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  warningSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
  },
  warningSheetDesc: {
    fontSize: 13.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
  },
  warningConfirmBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningConfirmBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  warningCancelBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningCancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
});

