import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { getMatchingCardArts } from '@/constants/cardArtLibrary';

export interface CardVariantPickerSheetProps {
  visible: boolean;
  /** Bank and network as reported by Razorpay for the tokenised card. */
  bankName?: string;
  network?: string;
  last4?: string;
  currentArtId?: string;
  onAddCard: (artId: string) => void;
  /** Open the card customiser (colours / finish) instead of a bank design. */
  onCustomize: () => void;
  onClose: () => void;
}

const NETWORK_LABEL: Record<string, string> = {
  VISA: 'Visa',
  MASTERCARD: 'Mastercard',
  RUPAY: 'RuPay',
  AMEX: 'American Express',
  DINERS: 'Diners Club',
};

/** Card Art (after tokenisation): pick the exact card variant from the bank-wise art library. */
export function CardVariantPickerSheet({
  visible,
  bankName,
  network,
  last4,
  currentArtId,
  onAddCard,
  onCustomize,
  onClose,
}: CardVariantPickerSheetProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const variants = useMemo(() => getMatchingCardArts(bankName, network), [bankName, network]);
  const [selected, setSelected] = useState<string | undefined>(currentArtId);

  useEffect(() => {
    if (visible) setSelected(currentArtId);
  }, [visible, currentArtId]);

  const tileW = Math.min(170, (Math.min(width, 480) - 22 * 2 - 12) / 2);
  const tileH = Math.round(tileW / 1.586);
  const networkLabel = network ? NETWORK_LABEL[String(network).toUpperCase()] || network : '';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Choose your card</Text>
        <Text style={styles.subtitle}>
          {[bankName, networkLabel, last4 ? `•••• ${last4}` : ''].filter(Boolean).join(' · ')}
        </Text>

        {variants.length > 0 ? (
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
            {variants.map((v) => {
              const active = selected === v.artId;
              return (
                <TouchableOpacity
                  key={v.artId}
                  activeOpacity={0.85}
                  onPress={() => setSelected(v.artId)}
                  style={[styles.tile, { width: tileW }, active && styles.tileActive]}
                >
                  <View style={[styles.artBox, { width: tileW - 8, height: tileH }]}>
                    <CardArtLayer artId={v.artId} width={tileW - 8} height={tileH} />
                  </View>
                  <Text style={[styles.tileName, active && styles.tileNameActive]} numberOfLines={1}>{v.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              We don't have {bankName || 'this bank'}'s card designs yet. You can still style your card your way.
            </Text>
          </View>
        )}

        {variants.length > 0 ? (
          <TouchableOpacity
            style={[styles.cta, !selected && styles.ctaDisabled]}
            disabled={!selected}
            activeOpacity={0.88}
            onPress={() => selected && onAddCard(selected)}
          >
            <Text style={styles.ctaText}>Add Card</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity style={styles.secondary} activeOpacity={0.8} onPress={onCustomize}>
          <Text style={styles.secondaryText}>Customize colours instead</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(9,9,15,0.45)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#e2e8f0', marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  subtitle: { fontSize: 12.5, fontWeight: '600', color: '#64748b', marginTop: 3, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 6 },
  tile: { padding: 4, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  tileActive: { borderColor: '#7c3aed' },
  artBox: { borderRadius: 10, overflow: 'hidden', backgroundColor: '#0f172a' },
  tileName: { marginTop: 6, fontSize: 12, fontWeight: '600', color: '#334155', textAlign: 'center' },
  tileNameActive: { color: '#7c3aed' },
  empty: { paddingVertical: 18 },
  emptyText: { fontSize: 13, color: '#475569', lineHeight: 19 },
  cta: { marginTop: 14, height: 50, borderRadius: 25, backgroundColor: '#1c1a27', alignItems: 'center', justifyContent: 'center' },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondary: { marginTop: 10, height: 42, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 13.5, fontWeight: '700', color: '#7c3aed' },
});
