import React, { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { getMatchingCardArts } from '@/constants/cardArtLibrary';
import { CARD_ART_THUMBS } from '@/constants/cardArtThumbs.generated';

/**
 * One design tile. Uses the pre-rendered WebP thumbnail (native decode) instead of parsing the
 * full card-art SVG (some are 100 KB+ / 500+ paths), which made the sheet slow to open and to scroll.
 * Memoised so changing the selection only re-renders the two tiles that change.
 */
const VariantTile = React.memo(function VariantTile({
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
  onSelect: (artId: string) => void;
}) {
  const thumb = CARD_ART_THUMBS[artId];
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onSelect(artId)} style={[styles.tile, { width: tileW }, active && styles.tileActive]}>
      <View style={[styles.artBox, { width: tileW - 8, height: tileH }]}>
        {thumb ? (
          <Image source={thumb} style={{ width: tileW - 8, height: tileH }} resizeMode="cover" fadeDuration={0} />
        ) : (
          <CardArtLayer artId={artId} width={tileW - 8} height={tileH} />
        )}
      </View>
      <Text style={[styles.tileName, active && styles.tileNameActive]} numberOfLines={1}>{name}</Text>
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
  mode = 'pick',
  hasCustomArt,
  onChangeVariant,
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

  const tileW = Math.min(230, Math.round(Math.min(width, 480) * 0.58));
  const tileH = Math.round(tileW / 1.586);
  const networkLabel = network ? NETWORK_LABEL[String(network).toUpperCase()] || network : '';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.handle} />
        {mode === 'customize' ? (
          <>
            <Text style={styles.title}>Customize your card art</Text>
            <Text style={styles.subtitle}>
              {[bankName, networkLabel, last4 ? `•••• ${last4}` : ''].filter(Boolean).join(' · ')}
            </Text>
                <ScrollView horizontal contentContainerStyle={styles.row} showsHorizontalScrollIndicator={false}>
              {currentArtId && !hasCustomArt ? (
                <VariantTile artId={currentArtId} name="Applied design" active tileW={tileW} tileH={tileH} onSelect={() => onClose()} />
              ) : null}
              <TouchableOpacity activeOpacity={0.85} onPress={onCustomize} style={[styles.tile, { width: tileW }, hasCustomArt && styles.tileActive]}>
                <View style={[styles.artBox, styles.customBox, { width: tileW - 8, height: tileH }]}>
                  <Text style={styles.customPlus}>+</Text>
                  <Text style={styles.customText}>{hasCustomArt ? 'Edit custom design' : 'Custom design'}</Text>
                </View>
                <Text style={[styles.tileName, hasCustomArt && styles.tileNameActive]} numberOfLines={1}>
                  {hasCustomArt ? 'Applied · Custom design' : 'Design your own'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
            <TouchableOpacity style={styles.cta} activeOpacity={0.88} onPress={onCustomize}>
              <Text style={styles.ctaText}>{hasCustomArt ? 'Edit custom design' : 'Create custom design'}</Text>
            </TouchableOpacity>
            {variants.length > 0 && onChangeVariant ? (
              <TouchableOpacity style={styles.secondary} activeOpacity={0.8} onPress={onChangeVariant}>
                <Text style={styles.secondaryText}>Choose a different card variant</Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.title}>Variants available for your card</Text>
            <Text style={styles.subtitle}>
              {[bankName, networkLabel, last4 ? `•••• ${last4}` : ''].filter(Boolean).join(' · ')}
            </Text>
                {variants.length > 0 ? (
              <ScrollView horizontal contentContainerStyle={styles.row} showsHorizontalScrollIndicator={false}>
                {variants.map((v) => (
                  <VariantTile key={v.artId} artId={v.artId} name={v.name} active={selected === v.artId} tileW={tileW} tileH={tileH} onSelect={setSelected} />
                ))}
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
                <Text style={styles.ctaText}>Apply card art</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity style={styles.secondary} activeOpacity={0.8} onPress={onCustomize}>
              <Text style={styles.secondaryText}>Create a custom design instead</Text>
            </TouchableOpacity>
          </>
        )}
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
  row: { flexDirection: 'row', gap: 12, paddingBottom: 6, paddingRight: 8 },
  customBox: { backgroundColor: '#f1f5f9', borderWidth: 1.5, borderColor: '#cbd5e1', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  customPlus: { fontSize: 28, fontWeight: '300', color: '#0f172a', lineHeight: 30 },
  customText: { marginTop: 2, fontSize: 12.5, fontWeight: '700', color: '#0f172a' },
  tile: { padding: 4, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  tileActive: { borderColor: '#0f172a' },
  artBox: { borderRadius: 10, overflow: 'hidden', backgroundColor: '#0f172a' },
  tileName: { marginTop: 6, fontSize: 12, fontWeight: '600', color: '#334155', textAlign: 'center' },
  tileNameActive: { color: '#0f172a', fontWeight: '800' },
  empty: { paddingVertical: 18 },
  emptyText: { fontSize: 13, color: '#475569', lineHeight: 19 },
  cta: { marginTop: 14, height: 50, borderRadius: 25, backgroundColor: '#1c1a27', alignItems: 'center', justifyContent: 'center' },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondary: { marginTop: 10, height: 42, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 13.5, fontWeight: '700', color: '#0f172a' },
});
