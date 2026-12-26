import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest, isApiError } from '@/api/client';
import { UserAddressItem, useAddress } from '@/context/AddressContext';

/**
 * Change the delivery address of an order before the seller packs it.
 * The backend applies the new address to every order from the same checkout and
 * re-checks that none of them has been packed (PATCH /user/orders/:id/shipping-address).
 */
export type AddressChangeResult = { shippingAddress: string; pincode: string; updatedOrders: string[]; changesLeft: number };

interface Props {
  visible: boolean;
  orderId: string; // internal id or order number
  currentAddress?: string | null;
  onClose: () => void;
  onChanged: (r: AddressChangeResult) => void;
  /** Open the add-address screen (the new address then appears in this list). */
  onAddNewAddress: () => void;
  /** Order was packed / limit reached → hand over to support. */
  onContactSupport: () => void;
}

const lineOf = (a: UserAddressItem) =>
  [a.houseNo || a.flatNo, a.street].filter((x) => x && String(x).trim()).join(', ') || a.fullAddr;

export const ChangeAddressSheet: React.FC<Props> = ({
  visible, orderId, currentAddress, onClose, onChanged, onAddNewAddress, onContactSupport,
}) => {
  const insets = useSafeAreaInsets();
  const { addresses, refreshAddresses } = useAddress() as any;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; needsSupport: boolean } | null>(null);

  useEffect(() => {
    if (!visible) return;
    setSelectedId(null);
    setError(null);
    refreshAddresses?.().catch?.(() => { });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const list: UserAddressItem[] = Array.isArray(addresses) ? addresses : [];
  const selected = list.find((a) => a.id === selectedId) || null;

  const submit = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ success: boolean } & AddressChangeResult>(
        `/user/orders/${encodeURIComponent(orderId)}/shipping-address`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: selected.name,
            phone: selected.phone,
            line: lineOf(selected),
            landmark: selected.landmark || '',
            city: selected.city,
            state: selected.state || '',
            pincode: selected.pincode,
          }),
        }
      );
      if (res?.success) onChanged(res);
    } catch (err) {
      const code = isApiError(err) ? (err.body?.code as string | undefined) : undefined;
      const message = (isApiError(err) && (err.body?.error || err.message)) || "Couldn't update the address. Please try again.";
      setError({ message, needsSupport: code === 'ALREADY_PACKED' || code === 'LIMIT_REACHED' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 20 }]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Change delivery address</Text>
        <Text style={styles.sub}>
          Applies to every item from this checkout. You can change it up to 2 times, until the seller packs your order.
        </Text>
        {currentAddress ? (
          <Text style={styles.current} numberOfLines={2}>Current: {currentAddress}</Text>
        ) : null}

        <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 10, paddingVertical: 6 }}>
          {list.length === 0 ? (
            <Text style={styles.empty}>No saved addresses yet. Add one to continue.</Text>
          ) : (
            list.map((a) => {
              const on = a.id === selectedId;
              return (
                <TouchableOpacity key={a.id} activeOpacity={0.85} onPress={() => setSelectedId(a.id)}
                  style={[styles.card, on && styles.cardOn]}>
                  <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardName}>{a.name}{a.tagLabel || a.tag ? `  ·  ${a.tagLabel || a.tag}` : ''}</Text>
                    <Text style={styles.cardAddr} numberOfLines={3}>{a.fullAddr}</Text>
                    <Text style={styles.cardPhone}>{a.phone}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>

        <TouchableOpacity onPress={onAddNewAddress} activeOpacity={0.8} style={styles.addBtn}>
          <Text style={styles.addBtnText}>+ Add a new address</Text>
        </TouchableOpacity>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error.message}</Text>
            {error.needsSupport ? (
              <TouchableOpacity onPress={onContactSupport} activeOpacity={0.8}>
                <Text style={styles.errorLink}>Contact support →</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <TouchableOpacity
          disabled={!selected || saving}
          onPress={submit}
          activeOpacity={0.85}
          style={[styles.cta, (!selected || saving) && styles.ctaOff]}
        >
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>Deliver here</Text>}
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
  sheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 34,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#e2e8f0', marginBottom: 14 },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 12.5, color: '#64748b', marginTop: 4, lineHeight: 18 },
  current: { fontSize: 12, color: '#475569', marginTop: 10, backgroundColor: '#f8fafc', padding: 10, borderRadius: 12 },
  empty: { fontSize: 13, color: '#64748b', paddingVertical: 16, textAlign: 'center' },
  card: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#fff' },
  cardOn: { borderColor: '#7c3aed', backgroundColor: '#faf5ff' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioOn: { borderColor: '#7c3aed' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#7c3aed' },
  cardName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  cardAddr: { fontSize: 12.5, color: '#475569', marginTop: 3, lineHeight: 18 },
  cardPhone: { fontSize: 12, color: '#64748b', marginTop: 3 },
  addBtn: { paddingVertical: 12, alignItems: 'center' },
  addBtnText: { fontSize: 13.5, fontWeight: '700', color: '#7c3aed' },
  errorBox: { backgroundColor: '#fef2f2', borderRadius: 12, padding: 12, marginBottom: 10 },
  errorText: { fontSize: 12.5, color: '#b91c1c', lineHeight: 18 },
  errorLink: { fontSize: 13, fontWeight: '700', color: '#7c3aed', marginTop: 6 },
  cta: { height: 52, borderRadius: 999, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  ctaOff: { backgroundColor: '#cbd5e1' },
  ctaText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});

export default ChangeAddressSheet;
