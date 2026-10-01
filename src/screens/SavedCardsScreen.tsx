import React from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface SavedCardsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const SAVED_CARDS = [
  { id: '1', bank: 'HDFC Bank', name: 'Regalia Credit Card', number: '•••• •••• •••• 4291', expiry: '12/28', type: 'VISA', bg: ['#1E1B4B', '#0F172A'] as const },
  { id: '2', bank: 'SBI Card', name: 'SimplyCLICK Credit Card', number: '•••• •••• •••• 7823', expiry: '09/27', type: 'VISA', bg: ['#0C4A6E', '#0369A1'] as const },
  { id: '3', bank: 'ICICI Bank', name: 'Sapphiro Credit Card', number: '•••• •••• •••• 1044', expiry: '05/29', type: 'MC', bg: ['#4C1D95', '#1E1B4B'] as const },
];

export default function SavedCardsScreen({ onNavigate, onBack }: SavedCardsScreenProps) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Cards</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.cardList}>
          {SAVED_CARDS.map((card) => (
            <View key={card.id} style={styles.cardItem}>
              <View style={styles.cardTopRow}>
                <View style={styles.cardBankWrap}>
                  <Text style={styles.bankName}>{card.bank}</Text>
                  <Text style={styles.cardName}>{card.name}</Text>
                </View>
                <Text style={styles.cardType}>{card.type}</Text>
              </View>

              <View style={styles.cardBottomRow}>
                <Text style={styles.cardNumber}>{card.number}</Text>
                <Text style={styles.cardExpiry}>EXP {card.expiry}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Floating Add Card Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.addCardBtn}
          onPress={() => onNavigate?.('add-card')}
          activeOpacity={0.85}
        >
          <CikkaIcon name="PlusCircle" color="#fff" size={18} />
          <Text style={styles.addCardBtnText}>Add card</Text>
        </TouchableOpacity>
      </View>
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
  addCardBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 28, paddingVertical: 14, borderRadius: 50,
    backgroundColor: '#7C3AED', elevation: 8, shadowColor: '#7C3AED', shadowOpacity: 0.4, shadowRadius: 10,
  },
  addCardBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
