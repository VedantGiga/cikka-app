import '@/utils/applyGlobalFont';
import React, { useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Vibration,
  Animated,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete, Fingerprint, KeyRound, Lock, ScanFace, Settings } from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';
import { setAndroidNavBarDark, setAndroidNavBarLight } from '@/utils/navigationBar';

export interface AppLockScreenProps {
  onUnlockSuccess?: () => void;
}

export default function AppLockScreen({ onUnlockSuccess }: AppLockScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    lockType,
    hasDeviceLock,
    hasBiometrics,
    biometricType,
    isPrompting,
    unlockApp,
    unlockWithPin,
    refreshDeviceCapabilities,
    openDeviceSecuritySettings,
  } = useSecurity();

  const [deviceNotice, setDeviceNotice] = useState('');
  const [needsOsSetup, setNeedsOsSetup] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  // 6-digit PIN state
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setAndroidNavBarLight();
    return () => {
      setAndroidNavBarDark();
    };
  }, []);

  useEffect(() => {
    if (hasDeviceLock) {
      setNeedsOsSetup(false);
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

  const handleDeviceUnlock = async () => {
    if (isPrompting || isVerifying) return;
    setDeviceNotice('');
    setIsVerifying(true);
    try {
      const status = await refreshDeviceCapabilities();
      if (!status.hasDeviceLock) {
        setNeedsOsSetup(true);
        setDeviceNotice('No phone lock found. Enable one in OS Settings first.');
        return;
      }

      const res = await unlockApp();
      if (res.success) {
        onUnlockSuccess?.();
      } else if (res.notEnrolled) {
        setNeedsOsSetup(true);
        setDeviceNotice('No phone lock found. Enable one in OS Settings first.');
      } else if (res.error && res.error.toLowerCase().includes('cancel')) {
        setDeviceNotice('Canceled. Tap Unlock to try again.');
      } else if (res.error) {
        setDeviceNotice('Could not verify. Try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  // 6-Digit PIN handlers
  const handlePinDigitPress = async (digit: string) => {
    if (enteredPin.length >= 6 || isVerifying) return;
    setPinError('');
    const next = enteredPin + digit;
    setEnteredPin(next);

    try {
      Vibration.vibrate(10);
    } catch {}

    if (next.length === 6) {
      setIsVerifying(true);
      try {
        const res = await unlockWithPin(next);
        if (res.success) {
          onUnlockSuccess?.();
        } else {
          triggerShake();
          setPinError(res.error || 'Incorrect PIN');
          setTimeout(() => {
            setEnteredPin('');
          }, 350);
        }
      } finally {
        setIsVerifying(false);
      }
    }
  };

  const handlePinDelete = () => {
    if (enteredPin.length > 0) {
      try {
        Vibration.vibrate(8);
      } catch {}
      setEnteredPin(enteredPin.slice(0, -1));
      setPinError('');
    }
  };

  const renderDeviceBadgeIcon = () => {
    if (biometricType === 'FACE_ID') return <ScanFace size={26} color="#FFFFFF" strokeWidth={1.8} />;
    if (biometricType === 'FINGERPRINT') return <Fingerprint size={26} color="#FFFFFF" strokeWidth={1.8} />;
    return <Lock size={24} color="#FFFFFF" strokeWidth={1.8} />;
  };

  const unlockMethodLabel =
    biometricType === 'FACE_ID'
      ? 'Face ID or phone PIN'
      : biometricType === 'FINGERPRINT'
        ? 'Fingerprint or phone PIN'
        : 'System lock (PIN, pattern, or biometrics)';

  const topPad = Math.max(insets.top, 24);
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);

  // ── Render 6-Digit PIN Keypad Screen ──
  if (lockType === 'CIKKA_PIN') {
    return (
      <View style={[styles.overlay, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />

        <View style={styles.logoHeader}>
          <CikkaLogo size={36} variant="solidWhite" />
        </View>

        <View style={styles.pinCenter}>
          <View style={styles.badgeCircle}>
            <KeyRound size={26} color="#FFFFFF" strokeWidth={1.8} />
          </View>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
            Enter Cikka PIN
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            Enter your 6-digit PIN to access Cikka
          </Text>

          {/* 6 Dots */}
          <Animated.View
            style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
          >
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const isFilled = idx < enteredPin.length;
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
            [hasBiometrics ? 'biometric' : '', '0', 'delete'],
          ].map((row, rIdx) => (
            <View key={rIdx} style={styles.keypadRow}>
              {row.map((item, cIdx) => {
                if (item === '') {
                  return <View key={cIdx} style={styles.keyEmpty} />;
                }
                if (item === 'biometric') {
                  return (
                    <TouchableOpacity
                      key={cIdx}
                      style={styles.keyBtn}
                      activeOpacity={0.7}
                      onPress={handleDeviceUnlock}
                    >
                      {biometricType === 'FACE_ID' ? (
                        <ScanFace size={24} color="#FFFFFF" strokeWidth={1.8} />
                      ) : (
                        <Fingerprint size={24} color="#FFFFFF" strokeWidth={1.8} />
                      )}
                    </TouchableOpacity>
                  );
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
                    disabled={isVerifying}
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

  // ── Render OS Device Lock Screen ──
  return (
    <View style={[styles.overlay, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      <View style={styles.logoHeader}>
        <CikkaLogo size={38} variant="solidWhite" />
      </View>

      <View style={styles.deviceCenter}>
        <View style={styles.badgeCircle}>{renderDeviceBadgeIcon()}</View>
        <Text
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {needsOsSetup || !hasDeviceLock ? 'No device lock found' : 'Cikka is locked'}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {needsOsSetup || !hasDeviceLock
            ? deviceNotice || 'Enable a phone lock in OS Settings first.'
            : deviceNotice || unlockMethodLabel}
        </Text>
      </View>

      <View style={styles.bottomActions}>
        {needsOsSetup || !hasDeviceLock ? (
          <>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              onPress={() => openDeviceSecuritySettings()}
            >
              <Settings size={16} color="#000000" strokeWidth={2.2} />
              <Text style={styles.primaryBtnText}>Open OS Settings</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.8}
              onPress={handleDeviceUnlock}
              disabled={isPrompting || isVerifying}
            >
              <Text style={styles.secondaryBtnText}>Try again</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={handleDeviceUnlock}
            disabled={isPrompting || isVerifying}
          >
            {isPrompting || isVerifying ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <Text style={styles.primaryBtnText}>Unlock</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    zIndex: 999998,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoHeader: {
    paddingTop: 12,
    alignItems: 'center',
  },
  deviceCenter: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  pinCenter: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
    marginVertical: 14,
  },
  badgeCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
    width: '100%',
    paddingHorizontal: 8,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
    width: '100%',
    paddingHorizontal: 8,
  },
  bottomActions: {
    width: '100%',
    maxWidth: 360,
    gap: 10,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
    paddingHorizontal: 8,
    textAlign: 'center',
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E4E4E7',
    paddingHorizontal: 8,
    textAlign: 'center',
  },

  // 6-digit PIN styles
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 26,
    marginBottom: 8,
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
    marginTop: 8,
    textAlign: 'center',
  },
  keypadWrap: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    marginBottom: 10,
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
