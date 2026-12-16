import React, { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { UnlockCardArt3D, preloadUnlockCardArt } from './UnlockCardArt3D';

preloadUnlockCardArt();
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';

export interface SaveCardOneTapSheetProps {
  visible: boolean;
  bankName?: string;
  last4?: string;
  busy?: boolean;
  error?: string | null;
  /** Called only after the consent box is ticked. */
  onContinue: () => void;
  onClose: () => void;
}

/** Card Art prompt: add the card's details once to unlock its exact design. Same centred popup style as "Remove Card". */
export function SaveCardOneTapSheet({ visible, bankName, last4, busy, error, onContinue, onClose }: SaveCardOneTapSheetProps) {
  const insets = useSafeAreaInsets();
  const [consent, setConsent] = useState(false);

  useEffect(() => {
    if (visible) setConsent(false);
  }, [visible]);

  const close = () => {
    if (!busy) onClose();
  };

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
      <View style={[styles.overlay, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
        <TouchableWithoutFeedback onPress={close}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <BottomSlideSheet visible={visible} style={styles.card}>
          <View style={styles.handle} />
          <View style={styles.hero}>
            <UnlockCardArt3D />
          </View>

          <Text style={styles.title}>Unlock Card Art</Text>
          <Text style={styles.desc}>
            Add your card details once to see designs for your{' '}
            <Text style={styles.descStrong}>{bankName || 'card'}</Text>
            {last4 ? <Text> ending <Text style={styles.descStrong}>{last4}</Text></Text> : null}.
          </Text>

          <TouchableOpacity
            style={styles.consentRow}
            activeOpacity={0.8}
            onPress={() => setConsent((v) => !v)}
            disabled={busy}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consent }}
          >
            <View style={[styles.checkbox, consent && styles.checkboxOn]}>
              {consent ? (
                <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="20 6 9 17 4 12" />
                </Svg>
              ) : null}
            </View>
            <Text style={styles.consentText}>Securely save this card as per RBI guidelines</Text>
          </TouchableOpacity>

          <Text style={styles.fine}>₹1 is charged to verify your card and refunded instantly.</Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.confirmBtn, (!consent || busy) && styles.confirmBtnDisabled]}
              activeOpacity={0.88}
              disabled={!consent || busy}
              onPress={onContinue}
            >
              {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.confirmBtnText}>Continue</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} activeOpacity={0.7} onPress={close} disabled={busy}>
              <Text style={styles.cancelBtnText}>Not now</Text>
            </TouchableOpacity>
          </View>
        </BottomSlideSheet>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end', paddingHorizontal: 14 },
  card: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 20,
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#e2e8f0', marginBottom: 16 },
  hero: { width: 300, height: 214, alignItems: 'center', justifyContent: 'center', marginTop: -6, marginBottom: 8 },
  title: { fontSize: 19, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3, marginBottom: 8, textAlign: 'center' },
  desc: { fontSize: 14, color: '#4b5563', lineHeight: 20, textAlign: 'center', fontWeight: '500' },
  descStrong: { fontWeight: '800', color: '#111827' },
  consentRow: { flexDirection: 'row', gap: 10, marginTop: 20, alignItems: 'center', alignSelf: 'stretch' },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: '#09090b', borderColor: '#09090b' },
  consentText: { flex: 1, fontSize: 13, color: '#334155', fontWeight: '600', lineHeight: 18 },
  fine: { fontSize: 11.5, color: '#94a3b8', marginTop: 12, textAlign: 'center' },
  error: { fontSize: 12.5, color: '#dc2626', fontWeight: '600', marginTop: 10, textAlign: 'center' },
  actions: { width: '100%', gap: 10, marginTop: 20 },
  confirmBtn: {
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
  confirmBtnDisabled: { opacity: 0.4 },
  confirmBtnText: { fontSize: 15, fontWeight: '800', color: '#ffffff', letterSpacing: 0.2 },
  cancelBtn: { height: 44, borderRadius: 14, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: '#475569' },
});

