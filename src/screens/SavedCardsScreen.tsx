import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Modal, TouchableWithoutFeedback, Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import Svg, { Path, Line } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { useCards, AppCardItem } from '@/context/CardContext';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { cardArtForSavedCard } from '@/utils/cardBin';

export interface SavedCardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function SavedCardsScreen({ onNavigate, onBack }: SavedCardsScreenProps) {
  const insets = useSafeAreaInsets();
  const { cards, removeCard } = useCards();
  const [cardToRemove, setCardToRemove] = useState<AppCardItem | null>(null);

  const bottomNavPadding = Math.max(insets.bottom + 12, Platform.OS === 'android' ? 36 : 24);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top > 0 ? insets.top + 8 : (Platform.OS === 'android' ? 44 : 52) }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Cards ({cards.length})</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 90, 110) }]} showsVerticalScrollIndicator={false}>
        <View style={styles.cardList}>
          {cards.map((card) => (
            <View key={card.id} style={[styles.cardItem, cardArtForSavedCard(card) ? { overflow: 'hidden' } : null]}>
              {cardArtForSavedCard(card) ? (
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <CardArtLayer artId={cardArtForSavedCard(card)!} />
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.25)' }]} />
                </View>
              ) : null}
              <View style={styles.cardTopRow}>
                <View style={styles.cardBankWrap}>
                  <Text style={styles.bankName}>{card.bankName || card.name}</Text>
                  <Text style={styles.cardName}>{card.name}</Text>
                </View>
                {cards.length > 1 && (
                  <TouchableOpacity
                    onPress={() => setCardToRemove(card)}
                    style={styles.deleteCardBtn}
                    activeOpacity={0.7}
                  >
                    <CikkaIcon name="Trash2" color="#ef4444" size={16} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.cardBottomRow}>
                <Text style={styles.cardNumber}>•••• •••• •••• {card.last4}</Text>
                <Text style={styles.cardExpiry}>EXP {card.expiry}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Floating Add Card Button */}
      <View style={[styles.bottomBar, { bottom: bottomNavPadding }]}>
        <TouchableOpacity
          style={styles.addCardBtn}
          onPress={() => onNavigate?.('add-card')}
          activeOpacity={0.85}
        >
          <CikkaIcon name="PlusCircle" color="#fff" size={18} />
          <Text style={styles.addCardBtnText}>Add card</Text>
        </TouchableOpacity>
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
                onPress={async () => {
                  if (cardToRemove) {
                    await removeCard(cardToRemove.id);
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
          </BottomSlideSheet>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  cardList: { gap: 14, paddingTop: 10 },
  cardItem: {
    backgroundColor: '#13111C',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18, padding: 18,
    justifyContent: 'space-between', height: 110,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardBankWrap: { flex: 1 },
  bankName: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 2 },
  cardName: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  cardType: { fontSize: 16, fontWeight: '900', color: '#3B82F6', fontStyle: 'italic' },
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardNumber: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: 'rgba(255,255,255,0.8)', letterSpacing: 2 },
  cardExpiry: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },

  bottomBar: {
    position: 'absolute', bottom: 28, left: 0, right: 0,
    alignItems: 'center', paddingHorizontal: 20,
  },
  deleteCardBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCardBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 28, paddingVertical: 14, borderRadius: 50,
    backgroundColor: '#7C3AED', elevation: 8, shadowColor: '#7C3AED', shadowOpacity: 0.4, shadowRadius: 10,
  },
  addCardBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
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
});
