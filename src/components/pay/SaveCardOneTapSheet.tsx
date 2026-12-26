import React, { useEffect, useState } from 'react';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, BackHandler, Keyboard, Platform, StyleSheet, Text, TouchableOpacity, TextInput, TouchableWithoutFeedback, View } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Svg, { Polyline } from 'react-native-svg';
import { UnlockCardArt3D, preloadUnlockCardArt } from './UnlockCardArt3D';

preloadUnlockCardArt();

const OPEN_MS = 340;
const OPEN_EASING = Easing.bezier(0.22, 1, 0.36, 1); // smooth ease-out, no overshoot

export interface SaveCardOneTapSheetProps {
  visible: boolean;
  bankName?: string;
  last4?: string;
  busy?: boolean;
  error?: string | null;
  /** Called only after the consent box is ticked. */
  onContinue: (cardNumber: string) => void;
  onClose: () => void;
}

/** Card Art prompt: add the card's details once to unlock its exact design. Same centred popup style as "Remove Card". */
export function SaveCardOneTapSheet({ visible, bankName, last4, busy, error, onContinue, onClose }: SaveCardOneTapSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: winHeight } = useWindowDimensions();
  const [number, setNumber] = useState('');
  // Slide is one UI-thread translate (no opacity on the big card: fading a shadowed view makes Android
  // redraw it off-screen every frame). The card is cached as a texture while it moves, and the art
  // only starts animating once the card has arrived, so just one thing moves at a time.
  const offset = (winHeight || 844) * 0.6;
  const y = useSharedValue(offset);
  const backdrop = useSharedValue(0);
  const [moving, setMoving] = useState(true);
  const [artReady, setArtReady] = useState(false);

  // The sheet lives in a Modal that the OS does not resize for the keyboard, so lift it ourselves:
  // bottom padding follows the keyboard height, and the art banner collapses when the space left is tight.
  const [kbHeight, setKbHeight] = useState(0);
  const vpScaleRef = useViewportScaleRef();
  const kb = useSharedValue(0);
  useEffect(() => {
    if (!visible) {
      setKbHeight(0);
      kb.value = 0;
      return;
    }
    const show = (e: any) => {
      const h = Math.round((e?.endCoordinates?.height || 0) / vpScaleRef.current);
      setKbHeight(h);
      kb.value = withTiming(h, { duration: Platform.OS === 'ios' ? Math.round(e?.duration || 250) : 200, easing: OPEN_EASING });
    };
    const hide = () => {
      setKbHeight(0);
      kb.value = withTiming(0, { duration: 180, easing: OPEN_EASING });
    };
    const subs = Platform.OS === 'ios'
      ? [Keyboard.addListener('keyboardWillShow', show), Keyboard.addListener('keyboardWillHide', hide)]
      : [Keyboard.addListener('keyboardDidShow', show), Keyboard.addListener('keyboardDidHide', hide)];
    return () => subs.forEach((s) => s.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const basePad = Math.max(insets.bottom + 8, 16);
  const overlayStyle = useAnimatedStyle(() => ({ paddingBottom: kb.value > 0 ? kb.value + 8 : basePad }));
  // Roughly what the sheet needs with the art banner (px); collapse the banner if the keyboard leaves less.
  const compact = kbHeight > 0 && (winHeight || 844) - kbHeight < 640;

  useEffect(() => {
    if (!visible) {
      setArtReady(false);
      return;
    }
    setMoving(true);
    y.value = offset;
    backdrop.value = 0;
    backdrop.value = withTiming(1, { duration: 220 });
    y.value = withTiming(0, { duration: OPEN_MS, easing: OPEN_EASING }, (done) => {
      if (done) {
        runOnJS(setMoving)(false);
        runOnJS(setArtReady)(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  useEffect(() => {
    if (visible) setNumber('');
  }, [visible]);

  const close = () => {
    if (!busy) onClose();
  };

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, busy, onClose]);

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none" onRequestClose={close}>
      <Animated.View style={[styles.overlay, overlayStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} pointerEvents="none" />
        <TouchableWithoutFeedback onPress={close}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.card, sheetStyle]}>
          <View style={styles.handle} />
          <View style={[styles.hero, compact && styles.heroCompact]}>
            {compact ? null : <UnlockCardArt3D play={visible} bankName={bankName} />}
          </View>

          <Text style={styles.title}>Unlock Card Art</Text>
          <Text style={styles.desc}>
            Enter your card number to see designs for your{' '}
            <Text style={styles.descStrong}>{bankName || 'card'}</Text>
            {last4 ? <Text> ending <Text style={styles.descStrong}>{last4}</Text></Text> : null}.
          </Text>

          <TextInput
            style={styles.numberInput}
            value={number}
            onChangeText={(t) => setNumber(t.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim())}
            placeholder="Card number"
            placeholderTextColor="#94a3b8"
            keyboardType="number-pad"
            maxLength={23}
            editable={!busy}
            autoComplete="off"
            importantForAutofill="no"
            textContentType="none"
            secureTextEntry={false}
          />
          <Text style={styles.fine}>Only the first 6 and last 4 digits are checked. Nothing is charged and the full number is never stored.</Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.confirmBtn, (number.replace(/\D/g, '').length < 13 || busy) && styles.confirmBtnDisabled]}
              activeOpacity={0.88}
              disabled={number.replace(/\D/g, '').length < 13 || busy}
              onPress={() => { const n = number; setNumber(''); onContinue(n); }}
            >
              {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.confirmBtnText}>Continue</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} activeOpacity={0.7} onPress={close} disabled={busy}>
              <Text style={styles.cancelBtnText}>Not now</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 14 },
  backdrop: { backgroundColor: 'rgba(15, 23, 42, 0.45)' },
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
  hero: { alignSelf: 'stretch', marginHorizontal: -22, height: 186, alignItems: 'center', justifyContent: 'center', marginTop: -4, marginBottom: 8 },
  heroCompact: { height: 0, marginTop: 0, marginBottom: 0, overflow: 'hidden' },
  title: { fontSize: 19, fontWeight: '800', color: '#0f172a', letterSpacing: -0.3, marginBottom: 8, textAlign: 'center' },
  desc: { fontSize: 14, color: '#4b5563', lineHeight: 20, textAlign: 'center', fontWeight: '500' },
  descStrong: { fontWeight: '800', color: '#111827' },
  numberInput: { alignSelf: 'stretch', marginTop: 20, height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: '#e2e8f0', paddingHorizontal: 14, fontSize: 16, fontWeight: '400', color: '#0f172a', letterSpacing: 1 },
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

