import React, { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardArtLayer } from '@/components/card/LifestyleCardArt';
import { bankIdFromName, filterCardArtLibrary } from '@/constants/cardArtLibrary';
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
  popular,
  onSelect,
}: {
  artId: string;
  name: string;
  active: boolean;
  tileW: number;
  tileH: number;
  popular?: boolean;
  onSelect: (artId: string) => void;
}) {
  const thumb = CARD_ART_THUMBS[artId];
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={() => onSelect(artId)} style={[styles.tile, { width: tileW }]}>
      <View style={[styles.artBox, active && styles.artBoxActive, { width: tileW - 4, height: tileH }]}>
        {thumb ? (
          <Image source={thumb} style={{ width: tileW - 4, height: tileH }} resizeMode="cover" fadeDuration={0} />
        ) : (
          <CardArtLayer artId={artId} width={tileW - 4} height={tileH} />
        )}
      </View>
      <Text style={[styles.tileName, active && styles.tileNameActive]} numberOfLines={1}>{name}</Text>
      {popular ? <Text style={styles.popularTag}>Popular for your card</Text> : null}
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
  /** Art ids other users with this card picked most, shown first. */
  suggestedArtIds?: string[];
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
  bankId,
  cardType,
  suggestedArtIds,
  last4,
  currentArtId,
  onAddCard,
  onCustomize,
  onClose,
}: CardVariantPickerSheetProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [showAll, setShowAll] = useState(false);
  const resolvedBankId = bankId || bankIdFromName(bankName);
  const filtered = useMemo(
    () => filterCardArtLibrary({ bankId: resolvedBankId, network, cardType, suggestions: suggestedArtIds, showAll }),
    [resolvedBankId, network, cardType, suggestedArtIds, showAll]
  );
  const variants = filtered.variants;
  const [selected, setSelected] = useState<string | undefined>(currentArtId);

  useEffect(() => {
    if (visible) setSelected(currentArtId);
  }, [visible, currentArtId]);

  // Never keep "show all" across cards/opens: each card starts with the filtered view.
  useEffect(() => {
    setShowAll(false);
  }, [visible, resolvedBankId, network, cardType]);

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
              <TouchableOpacity activeOpacity={0.85} onPress={onCustomize} style={[styles.tile, { width: tileW }]}>
                <View style={[styles.artBox, styles.customBox, hasCustomArt && styles.artBoxActive, { width: tileW - 4, height: tileH }]}>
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
              <>
              <Text style={styles.countLine}>
                {showAll
                  ? `Showing all ${filtered.bankTotal} ${bankName || 'bank'} variants`
                  : `Showing ${variants.length} variant${variants.length === 1 ? '' : 's'} for your card`}
              </Text>
              <ScrollView horizontal contentContainerStyle={styles.row} showsHorizontalScrollIndicator={false}>
                {variants.map((v) => (
                  <VariantTile key={v.artId} artId={v.artId} name={v.name} active={selected === v.artId} tileW={tileW} tileH={tileH} popular={v.popular} onSelect={setSelected} />
                ))}
              </ScrollView>
              {filtered.hiddenCount > 0 && !showAll ? (
                <TouchableOpacity activeOpacity={0.8} onPress={() => setShowAll(true)} style={styles.showAll}>
                  <Text style={styles.showAllText}>Show all {bankName || 'bank'} variants</Text>
                </TouchableOpacity>
              ) : null}
              </>
            ) : (
              <View style={styles.empty}>
                {filtered.reason === 'filtered' ? (
                  <>
                    <Text style={styles.emptyText}>No variants match your card's network.</Text>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => setShowAll(true)} style={styles.showAll}>
                      <Text style={styles.showAllText}>Show all {bankName || 'bank'} variants</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <Text style={styles.emptyText}>
                    {filtered.reason === 'bank_has_no_arts'
                      ? `Card art for ${bankName || 'this bank'} is coming soon. Your card is linked with the default look, and you can still style it your way.`
                      : "We couldn't tell which bank issued this card. Your card is linked with the default look, and you can still style it your way."}
                  </Text>
                )}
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
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 14,
  },
  handle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 2, backgroundColor: '#e2e8f0', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3 },
  subtitle: { fontSize: 12.5, fontWeight: '600', color: '#64748b', marginTop: 3, marginBottom: 16 },
  row: { flexDirection: 'row', gap: 14, paddingBottom: 8, paddingRight: 8 },
  customBox: { backgroundColor: '#f8fafc', borderWidth: 1.5, borderColor: '#cbd5e1', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  customPlus: { fontSize: 28, fontWeight: '300', color: '#0f172a', lineHeight: 30 },
  customText: { marginTop: 2, fontSize: 12.5, fontWeight: '700', color: '#0f172a' },
  tile: { alignItems: 'center' },
  artBox: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
  },
  artBoxActive: {
    borderWidth: 2,
    borderColor: '#18181b',
    shadowColor: '#09090b',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5,
  },
  tileName: { marginTop: 8, fontSize: 12, fontWeight: '600', color: '#475569', textAlign: 'center' },
  popularTag: { marginTop: 2, fontSize: 10.5, fontWeight: '700', color: '#7c3aed' },
  tileNameActive: { color: '#09090b', fontWeight: '800' },
  empty: { paddingVertical: 18 },
  countLine: { fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 8 },
  showAll: { alignSelf: 'flex-start', paddingVertical: 8 },
  showAllText: { fontSize: 13, fontWeight: '700', color: '#7c3aed' },
  emptyText: { fontSize: 13, color: '#475569', lineHeight: 19 },
  cta: { marginTop: 14, height: 50, borderRadius: 25, backgroundColor: '#1c1a27', alignItems: 'center', justifyContent: 'center' },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondary: { marginTop: 10, height: 42, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 13.5, fontWeight: '700', color: '#0f172a' },
});
