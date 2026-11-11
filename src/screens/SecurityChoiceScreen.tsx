import '@/utils/applyGlobalFont';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Delete,
  Fingerprint,
  KeyRound,
  Lock,
  ScanFace,
  Settings,
  Smartphone,
} from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';

export interface SecurityChoiceScreenProps {
  onSuccess?: () => void;
  onBack?: () => void;
  mode?: 'onboarding' | 'settings';
}

type PinStep = 'none' | 'create' | 'confirm';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'DEL'],
];

export default function SecurityChoiceScreen({
  onSuccess,
  onBack,
  mode = 'onboarding',
}: SecurityChoiceScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    lockType,
    hasDeviceLock,
    biometricType,
    setDeviceLockChoice,
    setCikkaPinChoice,
    refreshDeviceCapabilities,
    openDeviceSecuritySettings,
  } = useSecurity();

  const [pinStep, setPinStep] = useState<PinStep>('none');
  const [firstPin, setFirstPin] = useState('');
  const [activePin, setActivePin] = useState('');
  const [pinError, setPinError] = useState('');
  const [deviceError, setDeviceError] = useState('');
  const [showNoDeviceLockPrompt, setShowNoDeviceLockPrompt] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    refreshDeviceCapabilities().catch(() => {});
  }, [refreshDeviceCapabilities]);

  useEffect(() => {
    if (hasDeviceLock) {
      setShowNoDeviceLockPrompt(false);
      setDeviceError('');
    }
  }, [hasDeviceLock]);

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 7, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -7, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  };

  const handleDeviceLockPress = async () => {
    if (isBusy) return;
    setDeviceError('');
    setIsBusy(true);
    try {
      const result = await setDeviceLockChoice();
      if (result.success) {
        setShowNoDeviceLockPrompt(false);
        onSuccess?.();
        return;
      }
      if (result.notEnrolled) {
        setShowNoDeviceLockPrompt(true);
        setDeviceError('No device lock found. Enable a phone lock in OS Settings first.');
      } else if (result.error && !result.error.toLowerCase().includes('cancel')) {
        setDeviceError('Could not verify device lock. Try again.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRecheckDeviceLock = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const status = await refreshDeviceCapabilities();
      if (status.hasDeviceLock) {
        setShowNoDeviceLockPrompt(false);
        setDeviceError('');
        const res = await setDeviceLockChoice();
        if (res.success) {
          onSuccess?.();
        }
      } else {
        setShowNoDeviceLockPrompt(true);
        setDeviceError('Still no phone lock set. Turn on a screen lock in OS Settings.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenOsSettings = async () => {
    await openDeviceSecuritySettings();
  };

  const openPinSetup = () => {
    setDeviceError('');
    setFirstPin('');
    setActivePin('');
    setPinError('');
    setPinStep('create');
  };

  const closePinSetup = () => {
    if (isBusy) return;
    setFirstPin('');
    setActivePin('');
    setPinError('');
    setPinStep('none');
  };

  const handlePinKey = async (key: string) => {
    if (isBusy) return;
    setPinError('');

    if (key === 'DEL') {
      setActivePin((prev) => prev.slice(0, -1));
      return;
    }
    if (!key || activePin.length >= 4) return;

    const next = activePin + key;
    setActivePin(next);

    if (next.length < 4) return;

    if (pinStep === 'create') {
      setTimeout(() => {
        setFirstPin(next);
        setActivePin('');
        setPinStep('confirm');
      }, 110);
      return;
    }

    if (pinStep === 'confirm') {
      if (next !== firstPin) {
        setPinError('PINs didn’t match');
        triggerShake();
        setTimeout(() => {
          setActivePin('');
        }, 380);
        return;
      }

      setIsBusy(true);
      try {
        await setCikkaPinChoice(next);
        setPinStep('none');
        setFirstPin('');
        setActivePin('');
        onSuccess?.();
      } finally {
        setIsBusy(false);
      }
    }
  };

  const renderDeviceIcon = () => {
    if (biometricType === 'FACE_ID') return <ScanFace size={20} color="#FFFFFF" strokeWidth={1.9} />;
    if (biometricType === 'FINGERPRINT') return <Fingerprint size={20} color="#FFFFFF" strokeWidth={1.9} />;
    return <Smartphone size={20} color="#FFFFFF" strokeWidth={1.9} />;
  };

  const deviceSubtext =
    biometricType === 'FACE_ID'
      ? 'OS Face ID, fingerprint, or phone PIN'
      : biometricType === 'FINGERPRINT'
        ? 'OS fingerprint, face, or phone PIN'
        : 'Phone fingerprint, face, PIN, or pattern';

  const needsOsLockPrompt = !hasDeviceLock || showNoDeviceLockPrompt;
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 16 : 12);
  const bottomPad = Math.max(insets.bottom, 24);

  if (pinStep !== 'none') {
    return (
      <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />

        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.75}
            onPress={closePinSetup}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.topBarLabel}>Cikka PIN</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.pinBody}>
          <View style={styles.pinHeaderBlock}>
            <View style={styles.emblemBox}>
              <KeyRound size={20} color="#FFFFFF" strokeWidth={1.9} />
            </View>
            <Text style={styles.pinTitle}>
              {pinStep === 'create' ? 'Set 4-digit PIN' : 'Confirm PIN'}
            </Text>
            <Text style={styles.pinSub}>
              {pinStep === 'create' ? 'Enter a PIN for Cikka.' : 'Re-enter your 4-digit PIN.'}
            </Text>
          </View>

          <Animated.View style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < activePin.length;
              return <View key={idx} style={[styles.dot, filled && styles.dotFilled]} />;
            })}
          </Animated.View>

          <View style={styles.feedbackSlot}>
            {isBusy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : pinError ? (
              <Text style={styles.feedbackText}>{pinError}</Text>
            ) : null}
          </View>

          <View style={styles.keypadWrap}>
            {KEYPAD_ROWS.map((row, rIdx) => (
              <View key={rIdx} style={styles.keypadRow}>
                {row.map((key, kIdx) => {
                  if (!key) {
                    return <View key={`empty-${kIdx}`} style={styles.keyEmpty} />;
                  }
                  if (key === 'DEL') {
                    return (
                      <TouchableOpacity
                        key="del"
                        style={styles.keyAction}
                        activeOpacity={0.6}
                        onPress={() => handlePinKey('DEL')}
                        disabled={isBusy}
                        accessibilityLabel="Delete digit"
                      >
                        <Delete size={22} color="#A1A1AA" strokeWidth={1.8} />
                      </TouchableOpacity>
                    );
                  }
                  return (
                    <TouchableOpacity
                      key={key}
                      style={styles.keyButton}
                      activeOpacity={0.65}
                      onPress={() => handlePinKey(key)}
                      disabled={isBusy}
                    >
                      <Text style={styles.keyDigit}>{key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {mode === 'settings' ? (
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.75}
            onPress={onBack}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.topBarLabel}>Security &amp; App Lock</Text>
          <View style={styles.topBarSpacer} />
        </View>
      ) : (
        <View style={styles.onboardingHeader}>
          <CikkaLogo size={36} variant="solidWhite" />
        </View>
      )}

      <View style={styles.contentWrap}>
        <View style={styles.titleBlock}>
          <View style={styles.emblemBox}>
            <Lock size={19} color="#FFFFFF" strokeWidth={1.9} />
          </View>
          <Text style={styles.title}>App Lock</Text>
          <Text style={styles.subtitle}>
            Choose Device Lock or a 4-digit Cikka PIN.
          </Text>
        </View>

        <View style={styles.optionsList}>
          {/* Option 1: OS Device Lock */}
          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionCard,
                mode === 'settings' && lockType === 'DEVICE_LOCK' && styles.optionCardActive,
              ]}
              activeOpacity={0.8}
              onPress={handleDeviceLockPress}
              disabled={isBusy}
            >
              <View style={styles.optionIconWrap}>{renderDeviceIcon()}</View>
              <View style={styles.optionTextCol}>
                <View style={styles.optionTitleRow}>
                  <Text style={styles.optionTitle}>Device Lock</Text>
                  {mode === 'settings' && lockType === 'DEVICE_LOCK' && (
                    <View style={styles.activePill}>
                      <Check size={11} color="#000000" strokeWidth={2.6} />
                      <Text style={styles.activePillText}>Active</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.optionSub}>{deviceSubtext}</Text>
              </View>
              {isBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <ChevronRight size={18} color="#71717A" strokeWidth={2} />
              )}
            </TouchableOpacity>

            {needsOsLockPrompt && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  {deviceError || 'No phone lock found. Enable a screen lock in OS Settings first.'}
                </Text>
                <View style={styles.noticeActions}>
                  <TouchableOpacity
                    style={styles.noticePrimaryBtn}
                    activeOpacity={0.85}
                    onPress={handleOpenOsSettings}
                  >
                    <Settings size={14} color="#000000" strokeWidth={2.2} />
                    <Text style={styles.noticePrimaryBtnText}>Open OS Settings</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.noticeSecondaryBtn}
                    activeOpacity={0.8}
                    onPress={handleRecheckDeviceLock}
                    disabled={isBusy}
                  >
                    <Text style={styles.noticeSecondaryBtnText}>Refresh</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {!needsOsLockPrompt && Boolean(deviceError) && (
              <Text style={styles.inlineError}>{deviceError}</Text>
            )}
          </View>

          {/* Option 2: 4-Digit Cikka PIN */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              mode === 'settings' && lockType === 'CIKKA_PIN' && styles.optionCardActive,
            ]}
            activeOpacity={0.8}
            onPress={openPinSetup}
            disabled={isBusy}
          >
            <View style={styles.optionIconWrap}>
              <KeyRound size={20} color="#FFFFFF" strokeWidth={1.9} />
            </View>
            <View style={styles.optionTextCol}>
              <View style={styles.optionTitleRow}>
                <Text style={styles.optionTitle}>4-digit Cikka PIN</Text>
                {mode === 'settings' && lockType === 'CIKKA_PIN' && (
                  <View style={styles.activePill}>
                    <Check size={11} color="#000000" strokeWidth={2.6} />
                    <Text style={styles.activePillText}>Active</Text>
                  </View>
                )}
              </View>
              <Text style={styles.optionSub}>
                {mode === 'settings' && lockType === 'CIKKA_PIN'
                  ? 'Change your 4-digit PIN'
                  : 'Create a 4-digit numeric PIN'}
              </Text>
            </View>
            <ChevronRight size={18} color="#71717A" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.footerNote}>
        Asks only when reopened after closing Cikka.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  topBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  topBarSpacer: {
    width: 38,
  },
  onboardingHeader: {
    paddingTop: 12,
    alignItems: 'flex-start',
  },
  contentWrap: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  titleBlock: {
    marginBottom: 28,
  },
  emblemBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#8E8E93',
    lineHeight: 20,
  },
  optionsList: {
    gap: 12,
  },
  optionGroup: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D0D10',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 14,
  },
  optionCardActive: {
    borderColor: 'rgba(255,255,255,0.38)',
    backgroundColor: '#141418',
  },
  optionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextCol: {
    flex: 1,
    gap: 3,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  optionSub: {
    fontSize: 13,
    fontWeight: '400',
    color: '#8E8E93',
    lineHeight: 18,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#000000',
  },
  noticeBox: {
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  noticeText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#D4D4D8',
    lineHeight: 18,
  },
  noticeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  noticePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 36,
  },
  noticePrimaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
  },
  noticeSecondaryBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#E4E4E7',
  },
  inlineError: {
    fontSize: 12.5,
    color: '#A1A1AA',
    paddingHorizontal: 4,
  },
  footerNote: {
    fontSize: 12,
    fontWeight: '400',
    color: '#52525B',
    textAlign: 'center',
    paddingBottom: 6,
  },

  /* PIN Keypad */
  pinBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
  },
  pinHeaderBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  pinTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  pinSub: {
    fontSize: 14,
    color: '#8E8E93',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginBottom: 14,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'transparent',
  },
  dotFilled: {
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  feedbackSlot: {
    height: 22,
    justifyContent: 'center',
    marginBottom: 24,
  },
  feedbackText: {
    fontSize: 13,
    color: '#D4D4D8',
    fontWeight: '500',
  },
  keypadWrap: {
    width: '100%',
    gap: 14,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  keyButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyAction: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: {
    width: 72,
    height: 72,
  },
  keyDigit: {
    fontSize: 25,
    fontWeight: '500',
    color: '#FFFFFF',
  },
});
