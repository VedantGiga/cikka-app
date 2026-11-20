import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';
import React, { useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
  Animated,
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

export default function SecurityChoiceScreen({
  onSuccess,
  onBack,
  mode = 'onboarding',
}: SecurityChoiceScreenProps) {
  useAdaptiveAndroidNavBar('dark');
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

  const [deviceError, setDeviceError] = useState('');
  const [showNoDeviceLockPrompt, setShowNoDeviceLockPrompt] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  // 6-digit PIN Setup States
  const [isPinSetupActive, setIsPinSetupActive] = useState(false);
  const [pinStep, setPinStep] = useState<1 | 2>(1);
  const [firstPin, setFirstPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [pinError, setPinError] = useState('');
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
    try {
      Vibration.vibrate([20, 30, 20]);
    } catch {}
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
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

  // 6-digit PIN Keypad actions
  const handlePinDigitPress = async (digit: string) => {
    if (currentPin.length >= 6) return;
    setPinError('');
    const nextPin = currentPin + digit;
    setCurrentPin(nextPin);

    try {
      Vibration.vibrate(10);
    } catch {}

    if (nextPin.length === 6) {
      if (pinStep === 1) {
        // Advance to confirm step
        setTimeout(() => {
          setFirstPin(nextPin);
          setCurrentPin('');
          setPinStep(2);
        }, 160);
      } else {
        // Confirm step check
        if (nextPin === firstPin) {
          setIsBusy(true);
          try {
            const res = await setCikkaPinChoice(nextPin);
            if (res.success) {
              onSuccess?.();
            } else {
              setPinError(res.error || 'Failed to set PIN');
              triggerShake();
              setCurrentPin('');
              setPinStep(1);
              setFirstPin('');
            }
          } finally {
            setIsBusy(false);
          }
        } else {
          // Mismatch
          triggerShake();
          setPinError("PINs didn't match. Please try again.");
          setTimeout(() => {
            setCurrentPin('');
            setPinStep(1);
            setFirstPin('');
          }, 350);
        }
      }
    }
  };

  const handlePinDelete = () => {
    if (currentPin.length > 0) {
      try {
        Vibration.vibrate(8);
      } catch {}
      setCurrentPin(currentPin.slice(0, -1));
      setPinError('');
    }
  };

  const handleCancelPinSetup = () => {
    setIsPinSetupActive(false);
    setPinStep(1);
    setFirstPin('');
    setCurrentPin('');
    setPinError('');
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
        : 'Default Android PIN, pattern, or biometrics';

  const needsOsLockPrompt = !hasDeviceLock || showNoDeviceLockPrompt;
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 16 : 12);
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);

  // ── Render 6-Digit PIN Setup View ──
  if (isPinSetupActive) {
    return (
      <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />

        {/* Top Bar with Cancel */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.75}
            onPress={handleCancelPinSetup}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.topBarLabel}>Cikka PIN</Text>
          <View style={styles.topBarSpacer} />
        </View>

        {/* Center PIN Indicators */}
        <View style={styles.pinCenterWrap}>
          <View style={styles.emblemBox}>
            <KeyRound size={20} color="#FFFFFF" strokeWidth={2} />
          </View>
          <Text style={styles.title}>
            {pinStep === 1 ? 'Create 6-Digit PIN' : 'Confirm 6-Digit PIN'}
          </Text>
          <Text style={styles.subtitle}>
            {pinStep === 1
              ? 'Choose a custom 6-digit PIN for Cikka'
              : 'Re-enter your 6-digit PIN to confirm'}
          </Text>

          {/* 6 Dots */}
          <Animated.View
            style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const isFilled = idx < currentPin.length;
              return (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    isFilled && styles.dotFilled,
                    Boolean(pinError) && styles.dotError,
                  ]}
                />
              );
            })}
          </Animated.View>

          {Boolean(pinError) && <Text style={styles.pinErrorText}>{pinError}</Text>}
        </View>

        {/* Numeric Keypad */}
        <View style={styles.keypadWrap}>
          {[
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
            ['', '0', 'delete'],
          ].map((row, rIdx) => (
            <View key={rIdx} style={styles.keypadRow}>
              {row.map((item, cIdx) => {
                if (item === '') {
                  return <View key={cIdx} style={styles.keyEmpty} />;
                }
                if (item === 'delete') {
                  return (
                    <TouchableOpacity
                      key={cIdx}
                      style={styles.keyBtn}
                      activeOpacity={0.7}
                      onPress={handlePinDelete}
                    >
                      <Delete size={22} color="#FFFFFF" strokeWidth={1.8} />
                    </TouchableOpacity>
                  );
                }
                return (
                  <TouchableOpacity
                    key={cIdx}
                    style={styles.keyBtn}
                    activeOpacity={0.7}
                    onPress={() => handlePinDigitPress(item)}
                    disabled={isBusy}
                  >
                    <Text style={styles.keyDigitText}>{item}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    );
  }

  // ── Render Main Lock Choice View ──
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
          <Text style={styles.title}>Secure Your Cikka</Text>
          <Text style={styles.subtitle}>
            Choose how you would like to unlock Cikka when opening the app.
          </Text>
        </View>

        <View style={styles.optionsList}>
          {/* Option 1: OS System Device Lock */}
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

          {/* Option 2: Custom 6-digit Cikka PIN */}
          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionCard,
                mode === 'settings' && lockType === 'CIKKA_PIN' && styles.optionCardActive,
              ]}
              activeOpacity={0.8}
              onPress={() => setIsPinSetupActive(true)}
              disabled={isBusy}
            >
              <View style={styles.optionIconWrap}>
                <KeyRound size={20} color="#FFFFFF" strokeWidth={1.9} />
              </View>
              <View style={styles.optionTextCol}>
                <View style={styles.optionTitleRow}>
                  <Text style={styles.optionTitle}>Cikka PIN</Text>
                  {mode === 'settings' && lockType === 'CIKKA_PIN' && (
                    <View style={styles.activePill}>
                      <Check size={11} color="#000000" strokeWidth={2.6} />
                      <Text style={styles.activePillText}>Active</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.optionSub}>Custom 6-digit PIN with 1-time confirmation</Text>
              </View>
              <ChevronRight size={18} color="#71717A" strokeWidth={2} />
            </TouchableOpacity>
          </View>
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

  // 6-digit PIN view styles
  pinCenterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 28,
    marginBottom: 12,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  dotError: {
    borderColor: '#EF4444',
  },
  pinErrorText: {
    color: '#F87171',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 10,
    textAlign: 'center',
  },
  keypadWrap: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    marginBottom: 8,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  keyBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: {
    width: 74,
    height: 74,
  },
  keyDigitText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '600',
  },
});
