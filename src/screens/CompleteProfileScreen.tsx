/**
 * Complete Profile — collects email, address and (optionally) an alternate number.
 * All completion state, reward figures, and boost labels come strictly from the production API.
 */
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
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
import PartyPoppers from '@/components/common/PartyPoppers';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  LayoutAnimation,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SMOOTH_LAYOUT = LayoutAnimation.create(
  240,
  LayoutAnimation.Types.easeInEaseOut,
  LayoutAnimation.Properties.opacity
);
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline } from 'react-native-svg';

export interface CompleteProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const INK = '#0F172A';
const MUTED = '#64748B';
const SUBTLE = '#94A3B8';
const ACCENT = '#7C3AED';
const ACCENT_SOFT = '#F3E8FF';
const EMERALD = '#10B981';

const errText = (e: unknown, fallback: string) => {
  if (!isApiError(e)) return fallback;
  const raw = (e.body?.message as string) || (e.body?.error as string) || e.message || fallback;
  if (/invalid token role/i.test(raw) || e.status === 401) {
    return 'Your session expired. Please sign in again to load your profile.';
  }
  return raw;
};

function Check({ size = 12, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={3.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Polyline points="20 6 9 17 4 12" />
    </Svg>
  );
}

function Chevron({ color = '#94A3B8' }: { color?: string }) {
  return (
    <Svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Polyline points="9 18 15 12 9 6" />
    </Svg>
  );
}

function Mark({ done }: { done: boolean }) {
  return (
    <View style={[styles.mark, done && styles.markDone]}>
      {done ? <Check size={11} /> : null}
    </View>
  );
}

/** One row of the profile details card. Tapping toggles an inline editor. */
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
      <TouchableOpacity
        style={styles.rowHead}
        onPress={onPress}
        activeOpacity={0.65}
        disabled={!onPress}
      >
        <Mark done={done} />
        <View style={{ flex: 1 }}>
          <View style={styles.rowTitleLine}>
            <Text style={styles.rowTitle}>{title}</Text>
            {optional ? (
              <View style={styles.optionalPill}>
                <Text style={styles.optionalPillText}>Optional</Text>
              </View>
            ) : null}
          </View>
          <Text style={[styles.rowValue, !value && styles.rowValueEmpty]} numberOfLines={1}>
            {value || (done ? 'Added' : 'Not added')}
          </Text>
        </View>
        {onPress ? (
          <View style={[styles.actionChip, open && styles.actionChipCancel]}>
            <Text style={[styles.rowAction, open && styles.rowActionCancel]}>
              {open ? 'Cancel' : done ? 'Edit' : 'Add'}
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>
      {open && children ? <View style={styles.rowBody}>{children}</View> : null}
    </View>
  );
}

function PrimaryButton({
  label,
  onPress,
  busy,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.btn, busy && { opacity: 0.7 }]}
      onPress={onPress}
      disabled={busy}
      activeOpacity={0.85}
    >
      {busy ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.btnText}>{label}</Text>}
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
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const vpScaleRef = useViewportScaleRef();

  const scrollRef = useRef<ScrollView>(null);
  const emailInputRef = useRef<TextInput>(null);
  const altPhoneInputRef = useRef<TextInput>(null);
  const altOtpInputRef = useRef<TextInput>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openRef = useRef<'email' | 'alt' | null>(null);
  openRef.current = open;

  const scrollOpenFieldIntoView = useCallback((target: 'email' | 'alt' | null) => {
    if (!target) return;
    requestAnimationFrame(() => {
      if (target === 'alt') {
        scrollRef.current?.scrollToEnd({ animated: true });
      } else {
        scrollRef.current?.scrollTo({ y: 200, animated: true });
      }
    });
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = (e?.endCoordinates?.height || 0) / vpScaleRef.current;
      setKeyboardHeight(h);
      if (openRef.current) {
        setTimeout(() => scrollOpenFieldIntoView(openRef.current), 60);
      }
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, [scrollOpenFieldIntoView]);

  const handleBackPress = useCallback(() => {
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    Keyboard.dismiss();
    onBack?.();
  }, [onBack]);

  const load = useCallback(async () => {
    try {
      const next = await getProfileCompletion();
      setStatus(next);
      setLoadError(null);
    } catch (e) {
      setLoadError(errText(e, 'Could not load your profile. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh whenever the screen comes back into view (e.g. after adding an address).
  const [focusCount, setFocusCount] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setFocusCount((n) => n + 1);
      load();
    }, [load])
  );

  const toggle = (key: 'email' | 'alt') => {
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    setEmailError(null);
    setAltError(null);
    if (open === key) {
      Keyboard.dismiss();
      LayoutAnimation.configureNext(SMOOTH_LAYOUT);
      setOpen(null);
      return;
    }
    if (key === 'email') setEmail(status?.items.email.value || '');
    if (key === 'alt') {
      setAltStep('enter');
      setAltPhone('');
      setAltOtp('');
    }
    LayoutAnimation.configureNext(SMOOTH_LAYOUT);
    setOpen(key);
    focusTimerRef.current = setTimeout(() => {
      if (key === 'email') {
        emailInputRef.current?.focus();
      } else if (status?.items.alternatePhone.state !== 'done') {
        altPhoneInputRef.current?.focus();
      }
      scrollOpenFieldIntoView(key);
    }, 160);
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
      Keyboard.dismiss();
      LayoutAnimation.configureNext(SMOOTH_LAYOUT);
      setOpen(null);
    } catch (e) {
      setEmailError(errText(e, 'Could not save email. Please try again.'));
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
      LayoutAnimation.configureNext(SMOOTH_LAYOUT);
      setAltStep('otp');
      setAltOtp('');
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
      focusTimerRef.current = setTimeout(() => {
        altOtpInputRef.current?.focus();
        scrollOpenFieldIntoView('alt');
      }, 140);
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
      Keyboard.dismiss();
      LayoutAnimation.configureNext(SMOOTH_LAYOUT);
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
      Keyboard.dismiss();
      LayoutAnimation.configureNext(SMOOTH_LAYOUT);
      setOpen(null);
    } catch (e) {
      setAltError(errText(e, 'Could not remove the number. Please try again.'));
    } finally {
      setAltBusy(false);
    }
  };

  const it = status?.items;
  const steps = it ? [it.email.state === 'done', it.address.state === 'done'] : [];
  const stepsDone = steps.filter(Boolean).length;
  const pct = steps.length ? stepsDone / steps.length : 0;
  const allRequiredDone = Boolean(status?.profileComplete || status?.bonus.credited || (steps.length > 0 && stepsDone === steps.length));

  // Party poppers: every time the screen is viewed with a completed profile.
  const [partyKey, setPartyKey] = useState(0);
  const statusReady = status != null;
  useEffect(() => {
    if (statusReady && allRequiredDone && focusCount > 0) setPartyKey((k) => k + 1);
  }, [statusReady, allRequiredDone, focusCount]);

  const cashRupees = Number(status?.bonus?.cashRupees || 0);
  const ciPoints = Number(status?.bonus?.ciPoints || 0);
  const hasBonusValues = cashRupees > 0 || ciPoints > 0;
  const boostLabel = (status?.boost?.displayLabel || status?.boost?.label || '').trim();

  let statusEyebrow = 'PROFILE STATUS';
  let statusCopy = '';
  if (status) {
    if (status.bonus.credited) {
      statusEyebrow = 'UNLOCKED';
      statusCopy = 'Your welcome bonus has been credited to your Rewards Wallet.';
    } else if (allRequiredDone) {
      statusEyebrow = 'COMPLETED';
      statusCopy = 'Your required details are saved and up to date.';
    } else {
      statusEyebrow = 'INCOMPLETE';
      if (ciPoints > 0 && boostLabel) {
        statusCopy = `Add your remaining details to earn ${ciPoints.toLocaleString('en-IN')} CI points and ${boostLabel} rewards on your next transaction.`;
      } else if (ciPoints > 0) {
        statusCopy = `Add your remaining details to earn ${ciPoints.toLocaleString('en-IN')} CI points.`;
      } else {
        statusCopy = 'Add your email and delivery address to finish setting up your profile.';
      }
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient
        colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
        locations={[0, 0.22, 0.48, 0.8]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Header */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 18) }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleBackPress}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke={INK}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.topLabel}>MEMBER PROFILE</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={ACCENT} size="large" />
          <Text style={styles.loadingText}>Loading your profile…</Text>
        </View>
      ) : loadError || !status || !it ? (
        <View style={styles.center}>
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Couldn’t load profile</Text>
            <Text style={styles.errorText}>{loadError || 'Something went wrong.'}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              activeOpacity={0.85}
              onPress={() => {
                setLoading(true);
                setLoadError(null);
                load();
              }}
            >
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingBottom: Math.max(
                insets.bottom + 32,
                keyboardHeight > 0 ? keyboardHeight + 48 : 40
              ),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
            <Text style={styles.title}>
              {allRequiredDone ? 'You’re all set' : 'Complete your profile'}
            </Text>
            <Text style={styles.subtitle}>
              {allRequiredDone
                ? 'Manage your contact and delivery details below.'
                : 'Finish the required steps to unlock your account benefits.'}
            </Text>

            {/* Status / Dynamic Rewards Card (strictly API-driven, zero hardcoded figures) */}
            <View style={styles.card}>
              <LinearGradient
                colors={['#1E1038', '#2E1659', '#140B26']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.cardTop}>
                <View style={styles.eyebrowRow}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: allRequiredDone ? EMERALD : '#C4B5FD' },
                    ]}
                  />
                  <Text style={styles.cardEyebrow}>{statusEyebrow}</Text>
                </View>

                {boostLabel ? (
                  <View style={styles.boostChip}>
                    <Svg width={10} height={10} viewBox="0 0 24 24" fill="#E9D7A5">
                      <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                    </Svg>
                    <Text style={styles.boostChipText}>{boostLabel}</Text>
                  </View>
                ) : null}
              </View>

              {hasBonusValues ? (
                <Text style={styles.cardAmount}>
                  {cashRupees > 0 ? `₹${cashRupees.toLocaleString('en-IN')}` : ''}
                  {cashRupees > 0 && ciPoints > 0 ? (
                    <Text style={styles.cardAmountPlus}>{`  +  ${ciPoints.toLocaleString('en-IN')} CI`}</Text>
                  ) : ciPoints > 0 ? (
                    `${ciPoints.toLocaleString('en-IN')} CI`
                  ) : null}
                </Text>
              ) : null}

              <Text style={[styles.cardText, !hasBonusValues && { marginTop: 12 }]}>
                {statusCopy}
              </Text>

              <View style={styles.cardFoot}>
                <View style={styles.track}>
                  <LinearGradient
                    colors={allRequiredDone ? [EMERALD, '#34D399'] : ['#E9D7A5', '#C4B5FD']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.trackFill, { width: `${Math.max(6, Math.round(pct * 100))}%` }]}
                  />
                </View>
                <Text style={[styles.trackLabel, allRequiredDone && { color: '#6EE7B7' }]}>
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
                  ref={emailInputRef}
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email address"
                  placeholderTextColor={SUBTLE}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  selectionColor={ACCENT}
                />
                {emailError ? <Text style={styles.fieldError}>{emailError}</Text> : null}
                <PrimaryButton label="Save email" onPress={saveEmail} busy={emailBusy} />
              </Row>

              <TouchableOpacity
                style={[styles.row, styles.rowBorder]}
                onPress={() => onNavigate?.('add-address')}
                activeOpacity={0.65}
              >
                <View style={styles.rowHead}>
                  <Mark done={it.address.state === 'done'} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>Address</Text>
                    <Text style={[styles.rowValue, it.address.count === 0 && styles.rowValueEmpty]}>
                      {it.address.count > 0
                        ? `${it.address.count} ${it.address.count === 1 ? 'address' : 'addresses'} saved`
                        : 'Not added'}
                    </Text>
                  </View>
                  <Chevron color={SUBTLE} />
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
                    <Text style={styles.helper}>
                      You can log in with this number. Verification codes go to your primary number.
                    </Text>
                    {altError ? <Text style={styles.fieldError}>{altError}</Text> : null}
                    <TouchableOpacity
                      style={styles.ghostBtn}
                      onPress={removeAlt}
                      disabled={altBusy}
                      activeOpacity={0.75}
                    >
                      {altBusy ? (
                        <ActivityIndicator color="#DC2626" size="small" />
                      ) : (
                        <Text style={styles.ghostBtnText}>Remove number</Text>
                      )}
                    </TouchableOpacity>
                  </>
                ) : altStep === 'enter' ? (
                  <>
                    <View style={styles.phoneInput}>
                      <Text style={styles.prefix}>+91</Text>
                      <TextInput
                        ref={altPhoneInputRef}
                        style={styles.phoneField}
                        value={altPhone}
                        onChangeText={(v) => setAltPhone(v.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit mobile number"
                        placeholderTextColor={SUBTLE}
                        keyboardType="number-pad"
                        selectionColor={ACCENT}
                      />
                    </View>
                    {altError ? <Text style={styles.fieldError}>{altError}</Text> : null}
                    <PrimaryButton label="Send verification code" onPress={sendAltOtp} busy={altBusy} />
                  </>
                ) : (
                  <>
                    <Text style={styles.helper}>Enter the 6-digit code sent to +91 {altPhone}</Text>
                    <TextInput
                      ref={altOtpInputRef}
                      style={[styles.input, styles.otpInput]}
                      value={altOtp}
                      onChangeText={(v) => setAltOtp(v.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      placeholderTextColor="#CBD5E1"
                      keyboardType="number-pad"
                      selectionColor={ACCENT}
                    />
                    {altError ? <Text style={styles.fieldError}>{altError}</Text> : null}
                    <PrimaryButton label="Verify code" onPress={verifyAltOtp} busy={altBusy} />
                    <TouchableOpacity
                      onPress={() => setAltStep('enter')}
                      style={{ alignSelf: 'center', marginTop: 12 }}
                    >
                      <Text style={styles.link}>Change number</Text>
                    </TouchableOpacity>
                  </>
                )}
              </Row>
            </View>

            <View style={styles.footRow}>
              <Svg
                width={13}
                height={13}
                viewBox="0 0 24 24"
                fill="none"
                stroke={MUTED}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </Svg>
              <Text style={styles.footnote}>End-to-end encrypted · Never shared</Text>
            </View>
          </ScrollView>
      )}
      <PartyPoppers playKey={partyKey} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F3F6' },
  topBar: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  topLabel: { fontSize: 11, letterSpacing: 2, color: '#475569', fontWeight: '700' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  loadingText: { fontSize: 13.5, color: '#475569', fontWeight: '600' },
  errorCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  errorTitle: { fontSize: 16, fontWeight: '800', color: INK, marginBottom: 6 },
  errorText: { color: MUTED, fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#09090B',
  },
  retryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },

  scroll: { paddingHorizontal: 20, paddingTop: 8 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: INK, letterSpacing: -0.6 },
  subtitle: { marginTop: 4, fontSize: 13.5, lineHeight: 19, color: '#475569', fontWeight: '500' },

  card: {
    marginTop: 18,
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    shadowColor: '#1E1038',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 8,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  cardEyebrow: { fontSize: 10.5, letterSpacing: 1.8, fontWeight: '800', color: '#E9D7A5' },
  boostChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(233,215,165,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(233,215,165,0.28)',
  },
  boostChipText: { fontSize: 11, fontWeight: '700', color: '#E9D7A5' },
  cardAmount: { marginTop: 14, fontSize: 34, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1 },
  cardAmountPlus: { fontSize: 17, fontWeight: '700', color: '#DDD6FE', letterSpacing: -0.2 },
  cardText: { marginTop: 8, fontSize: 13, lineHeight: 19, color: 'rgba(237,233,254,0.84)', fontWeight: '500' },
  cardFoot: { marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  trackFill: { height: 5, borderRadius: 3 },
  trackLabel: { fontSize: 12.5, fontWeight: '700', color: '#EDE9FE', fontVariant: ['tabular-nums'] },

  section: {
    marginTop: 26,
    marginBottom: 10,
    marginLeft: 4,
    fontSize: 11,
    letterSpacing: 1.6,
    fontWeight: '800',
    color: MUTED,
  },
  group: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  row: { paddingHorizontal: 18 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: INK, letterSpacing: -0.2 },
  optionalPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  optionalPillText: { fontSize: 10, fontWeight: '700', color: MUTED },
  rowValue: { marginTop: 2, fontSize: 13, color: MUTED, fontWeight: '500' },
  rowValueEmpty: { color: SUBTLE },
  actionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: ACCENT_SOFT,
  },
  actionChipCancel: { backgroundColor: '#F1F5F9' },
  rowAction: { fontSize: 12.5, fontWeight: '700', color: ACCENT },
  rowActionCancel: { color: '#475569' },
  rowBody: { paddingBottom: 18, paddingLeft: 36 },

  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markDone: { backgroundColor: ACCENT, borderColor: ACCENT },

  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    fontSize: 14.5,
    fontWeight: '500',
    color: INK,
    backgroundColor: '#F8FAFC',
  },
  otpInput: { textAlign: 'center', letterSpacing: 10, fontSize: 20, fontWeight: '700' },
  phoneInput: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
  },
  prefix: { fontSize: 14.5, color: MUTED, marginRight: 10, fontWeight: '700' },
  phoneField: { flex: 1, fontSize: 14.5, fontWeight: '500', color: INK, height: '100%' },
  helper: { fontSize: 12.5, color: MUTED, lineHeight: 18, marginBottom: 10 },
  fieldError: { marginTop: 8, fontSize: 12.5, fontWeight: '600', color: '#DC2626' },

  btn: {
    marginTop: 12,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
  ghostBtn: {
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: { color: '#DC2626', fontSize: 13.5, fontWeight: '700' },
  link: { color: ACCENT, fontSize: 13, fontWeight: '700' },

  footRow: { marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  footnote: { fontSize: 12, color: MUTED, fontWeight: '500' },
});
