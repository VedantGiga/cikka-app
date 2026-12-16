/**
 * Complete Profile — collects email, an address and (optionally) an alternate number.
 * Together with TRACES verification of the PAN + name, completing it unlocks the ₹50 cashback +
 * 300 CI Points welcome bonus and a one-time reward boost (multiplier comes from the backend).
 */
import { isApiError } from '@/api/client';
import {
  getProfileCompletion,
  ProfileCompletionStatus,
  removeAlternatePhone,
  saveProfileDetails,
  sendAlternatePhoneOtp,
  verifyAlternatePhoneOtp,
} from '@/api/profileCompletion';
import '@/utils/applyGlobalFont';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline } from 'react-native-svg';

export interface CompleteProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const INK = '#f5f3ff'; // primary text on dark
const MUTED = '#8b8798';
const LINE = 'rgba(255,255,255,0.07)';
const ACCENT = '#c4b5fd';
const GOLD = '#e9d7a5';

const errText = (e: unknown, fallback: string) =>
  isApiError(e) ? (e.body?.message as string) || e.message || fallback : fallback;


function Check({ size = 12, color = '#fff' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="20 6 9 17 4 12" />
    </Svg>
  );
}

function Chevron({ color = '#a1a1aa' }: { color?: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="9 18 15 12 9 6" />
    </Svg>
  );
}

function Mark({ done }: { done: boolean }) {
  return <View style={[styles.mark, done && styles.markDone]}>{done ? <Check size={11} /> : null}</View>;
}

/** One row of the details list. Tapping toggles an inline editor (children). */
function Row({
  title,
  value,
  done,
  optional,
  open,
  onPress,
  last,
  children,
}: {
  title: string;
  value?: string | null;
  done: boolean;
  optional?: boolean;
  open?: boolean;
  onPress?: () => void;
  last?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <TouchableOpacity style={styles.rowHead} onPress={onPress} activeOpacity={0.6} disabled={!onPress}>
        <Mark done={done} />
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>
            {title}
            {optional ? <Text style={styles.rowOptional}>  Optional</Text> : null}
          </Text>
          <Text style={[styles.rowValue, !value && styles.rowValueEmpty]} numberOfLines={1}>
            {value || (done ? '' : 'Not added')}
          </Text>
        </View>
        {onPress ? <Text style={styles.rowAction}>{open ? 'Cancel' : done ? 'Edit' : 'Add'}</Text> : null}
      </TouchableOpacity>
      {open && children ? <View style={styles.rowBody}>{children}</View> : null}
    </View>
  );
}

function PrimaryButton({ label, onPress, busy }: { label: string; onPress: () => void; busy?: boolean }) {
  return (
    <TouchableOpacity style={[styles.btn, busy && { opacity: 0.7 }]} onPress={onPress} disabled={busy} activeOpacity={0.85}>
      {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.btnText}>{label}</Text>}
    </TouchableOpacity>
  );
}

export default function CompleteProfileScreen({ onNavigate, onBack }: CompleteProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<ProfileCompletionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState<'email' | 'alt' | null>(null);

  const [email, setEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  const [altPhone, setAltPhone] = useState('');
  const [altOtp, setAltOtp] = useState('');
  const [altStep, setAltStep] = useState<'enter' | 'otp'>('enter');
  const [altBusy, setAltBusy] = useState(false);
  const [altError, setAltError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setStatus(await getProfileCompletion());
      setLoadError(null);
    } catch (e) {
      setLoadError(errText(e, 'Could not load your profile. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh whenever the screen comes back into view (e.g. after adding an address).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const toggle = (key: 'email' | 'alt') => {
    setEmailError(null);
    setAltError(null);
    if (open === key) {
      setOpen(null);
      return;
    }
    if (key === 'email') setEmail(status?.items.email.value || '');
    if (key === 'alt') {
      setAltStep('enter');
      setAltPhone('');
      setAltOtp('');
    }
    setOpen(key);
  };

  const saveEmail = async () => {
    setEmailError(null);
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailBusy(true);
    try {
      setStatus(await saveProfileDetails({ email: value }));
      setOpen(null);
    } catch (e) {
      setEmailError(errText(e, 'Could not save. Please try again.'));
    } finally {
      setEmailBusy(false);
    }
  };

  const sendAltOtp = async () => {
    setAltError(null);
    const digits = altPhone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setAltError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setAltBusy(true);
    try {
      await sendAlternatePhoneOtp(digits);
      setAltStep('otp');
      setAltOtp('');
    } catch (e) {
      setAltError(errText(e, 'Could not send the code. Please try again.'));
    } finally {
      setAltBusy(false);
    }
  };

  const verifyAltOtp = async () => {
    setAltError(null);
    if (!/^\d{6}$/.test(altOtp)) {
      setAltError('Enter the 6-digit code.');
      return;
    }
    setAltBusy(true);
    try {
      setStatus(await verifyAlternatePhoneOtp(altPhone.replace(/\D/g, ''), altOtp));
      setOpen(null);
    } catch (e) {
      setAltError(errText(e, 'That code is incorrect.'));
    } finally {
      setAltBusy(false);
    }
  };

  const removeAlt = async () => {
    setAltBusy(true);
    setAltError(null);
    try {
      setStatus(await removeAlternatePhone());
      setOpen(null);
    } catch (e) {
      setAltError(errText(e, 'Could not remove the number. Please try again.'));
    } finally {
      setAltBusy(false);
    }
  };

  const it = status?.items;
  // Only the steps the user does themselves (PAN + name are checked silently in the background).
  const steps = it ? [it.email.state === 'done', it.address.state === 'done'] : [];
  const stepsDone = steps.filter(Boolean).length;
  const pct = steps.length ? stepsDone / steps.length : 0;

  let rewardLine = '';
  if (status) {
    if (status.bonus.credited) rewardLine = 'Your welcome bonus is in your Rewards Wallet.';
    else if (status.profileComplete) rewardLine = 'All done. Your rewards are being unlocked.';
    else rewardLine = `Complete your profile details, and get ${status.bonus.ciPoints} CI points & ${status.boost.displayLabel || status.boost.label} rewards on next transaction.`;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      {/* Ambient glow */}
      <LinearGradient
        colors={['rgba(124,58,237,0.28)', 'rgba(124,58,237,0.06)', 'transparent']}
        style={styles.glow}
        pointerEvents="none"
      />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.6} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.topLabel}>MEMBER PROFILE</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : loadError || !status || !it ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{loadError || 'Something went wrong.'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); load(); }}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 48 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.title}>
              {status.profileComplete ? 'You’re all set' : 'Complete your\nprofile'}
            </Text>

            {/* Reward card */}
            <View style={styles.card}>
              <LinearGradient
                colors={['#2a1650', '#140b26', '#0d0a14']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={['rgba(233,215,165,0.18)', 'transparent']}
                start={{ x: 1, y: 0 }}
                end={{ x: 0.3, y: 0.7 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.cardTop}>
                <Text style={styles.cardEyebrow}>{status.bonus.credited ? 'UNLOCKED' : 'WELCOME PRIVILEGE'}</Text>
                <View style={styles.boostChip}>
                  <Svg width={10} height={10} viewBox="0 0 24 24" fill={GOLD}>
                    <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </Svg>
                  <Text style={styles.boostChipText}>{status.boost.displayLabel || status.boost.label}</Text>
                </View>
              </View>
              <Text style={styles.cardAmount}>
                ₹{status.bonus.cashRupees}
                <Text style={styles.cardAmountPlus}>  +  {status.bonus.ciPoints} CI</Text>
              </Text>
              <Text style={styles.cardText}>{rewardLine}</Text>

              <View style={styles.cardFoot}>
                <View style={styles.track}>
                  <LinearGradient
                    colors={[GOLD, '#c4b5fd']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.trackFill, { width: `${Math.max(4, Math.round(pct * 100))}%` }]}
                  />
                </View>
                <Text style={styles.trackLabel}>
                  {stepsDone}/{steps.length}
                </Text>
              </View>
            </View>

            <Text style={styles.section}>DETAILS</Text>
            <View style={styles.group}>
              <Row
                title="Email"
                value={it.email.value}
                done={it.email.state === 'done'}
                open={open === 'email'}
                onPress={() => toggle('email')}
              >
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor="#55515f"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  selectionColor={ACCENT}
                />
                {emailError ? <Text style={styles.fieldError}>{emailError}</Text> : null}
                <PrimaryButton label="Save" onPress={saveEmail} busy={emailBusy} />
              </Row>

              <TouchableOpacity style={[styles.row, styles.rowBorder]} onPress={() => onNavigate?.('add-address')} activeOpacity={0.6}>
                <View style={styles.rowHead}>
                  <Mark done={it.address.state === 'done'} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>Address</Text>
                    <Text style={[styles.rowValue, it.address.count === 0 && styles.rowValueEmpty]}>
                      {it.address.count > 0 ? `${it.address.count} saved` : 'Not added'}
                    </Text>
                  </View>
                  <Chevron color="#55515f" />
                </View>
              </TouchableOpacity>

              <Row
                title="Alternate number"
                optional
                value={it.alternatePhone.value ? `+91 ${it.alternatePhone.value}` : null}
                done={it.alternatePhone.state === 'done'}
                open={open === 'alt'}
                onPress={() => toggle('alt')}
                last
              >
                {it.alternatePhone.state === 'done' ? (
                  <>
                    <Text style={styles.helper}>You can log in with this number. Codes are sent to your main number.</Text>
                    {altError ? <Text style={styles.fieldError}>{altError}</Text> : null}
                    <TouchableOpacity style={styles.ghostBtn} onPress={removeAlt} disabled={altBusy}>
                      {altBusy ? <ActivityIndicator color="#f87171" size="small" /> : <Text style={styles.ghostBtnText}>Remove number</Text>}
                    </TouchableOpacity>
                  </>
                ) : altStep === 'enter' ? (
                  <>
                    <View style={styles.phoneInput}>
                      <Text style={styles.prefix}>+91</Text>
                      <TextInput
                        style={styles.phoneField}
                        value={altPhone}
                        onChangeText={(v) => setAltPhone(v.replace(/\D/g, '').slice(0, 10))}
                        placeholder="Mobile number"
                        placeholderTextColor="#55515f"
                        keyboardType="number-pad"
                        autoFocus
                        selectionColor={ACCENT}
                      />
                    </View>
                    {altError ? <Text style={styles.fieldError}>{altError}</Text> : null}
                    <PrimaryButton label="Send code" onPress={sendAltOtp} busy={altBusy} />
                  </>
                ) : (
                  <>
                    <Text style={styles.helper}>Enter the 6-digit code sent to +91 {altPhone}</Text>
                    <TextInput
                      style={[styles.input, styles.otpInput]}
                      value={altOtp}
                      onChangeText={(v) => setAltOtp(v.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      placeholderTextColor="#3f3b48"
                      keyboardType="number-pad"
                      autoFocus
                      selectionColor={ACCENT}
                    />
                    {altError ? <Text style={styles.fieldError}>{altError}</Text> : null}
                    <PrimaryButton label="Verify" onPress={verifyAltOtp} busy={altBusy} />
                    <TouchableOpacity onPress={() => setAltStep('enter')} style={{ alignSelf: 'center', marginTop: 14 }}>
                      <Text style={styles.link}>Change number</Text>
                    </TouchableOpacity>
                  </>
                )}
              </Row>
            </View>

            <View style={styles.footRow}>
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#55515f" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </Svg>
              <Text style={styles.footnote}>End-to-end encrypted. Never shared.</Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07060a' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 },
  topBar: { height: 52, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: LINE,
  },
  topLabel: { fontSize: 11, letterSpacing: 2.4, color: MUTED, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorText: { color: MUTED, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  retryBtn: { marginTop: 16, paddingHorizontal: 22, paddingVertical: 11, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  retryText: { color: INK, fontWeight: '600', fontSize: 14 },

  scroll: { paddingHorizontal: 22, paddingTop: 18 },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '700', color: INK, letterSpacing: -1 },

  card: {
    marginTop: 26,
    borderRadius: 24,
    padding: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(233,215,165,0.18)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardEyebrow: { fontSize: 10.5, letterSpacing: 2.2, fontWeight: '700', color: GOLD },
  boostChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(233,215,165,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(233,215,165,0.25)',
  },
  boostChipText: { fontSize: 11, fontWeight: '700', color: GOLD, letterSpacing: 0.4 },
  cardAmount: { marginTop: 18, fontSize: 40, fontWeight: '700', color: '#ffffff', letterSpacing: -1.2 },
  cardAmountPlus: { fontSize: 18, fontWeight: '600', color: '#d8d0ec', letterSpacing: -0.2 },
  cardText: { marginTop: 8, fontSize: 13.5, lineHeight: 20, color: '#a8a2b8' },
  cardFoot: { marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  trackFill: { height: 4, borderRadius: 2 },
  trackLabel: { fontSize: 12, fontWeight: '600', color: '#d8d0ec', fontVariant: ['tabular-nums'] },

  section: { marginTop: 36, marginBottom: 12, fontSize: 11, letterSpacing: 2.2, fontWeight: '600', color: MUTED },
  group: { borderRadius: 20, borderWidth: 1, borderColor: LINE, backgroundColor: 'rgba(255,255,255,0.03)', overflow: 'hidden' },
  row: { paddingHorizontal: 18 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: LINE },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 18 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: INK, letterSpacing: -0.2 },
  rowOptional: { fontSize: 12, fontWeight: '500', color: '#55515f' },
  rowValue: { marginTop: 3, fontSize: 13, color: MUTED },
  rowValueEmpty: { color: '#55515f' },
  rowAction: { fontSize: 13.5, fontWeight: '600', color: ACCENT },
  rowBody: { paddingBottom: 18, paddingLeft: 36 },

  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markDone: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },

  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 16,
    fontSize: 15,
    color: INK,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  otpInput: { textAlign: 'center', letterSpacing: 10, fontSize: 20, fontWeight: '600' },
  phoneInput: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 16,
  },
  prefix: { fontSize: 15, color: MUTED, marginRight: 10, fontWeight: '500' },
  phoneField: { flex: 1, fontSize: 15, color: INK, height: '100%' },
  helper: { fontSize: 13, color: MUTED, lineHeight: 19, marginBottom: 12 },
  fieldError: { marginTop: 8, fontSize: 12.5, color: '#f87171' },

  btn: { marginTop: 12, height: 48, borderRadius: 14, backgroundColor: '#f5f3ff', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#0d0a14', fontSize: 15, fontWeight: '700', letterSpacing: -0.1 },
  ghostBtn: { height: 46, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(248,113,113,0.3)', alignItems: 'center', justifyContent: 'center' },
  ghostBtnText: { color: '#f87171', fontSize: 14, fontWeight: '600' },
  link: { color: ACCENT, fontSize: 13, fontWeight: '600' },

  footRow: { marginTop: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  footnote: { fontSize: 12, color: '#55515f' },
});
