import '@/utils/applyGlobalFont';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete, Fingerprint, Lock, ScanFace, Settings } from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';

export interface AppLockScreenProps {
  onUnlockSuccess?: () => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'DEL'],
];

export default function AppLockScreen({ onUnlockSuccess }: AppLockScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    lockType,
    hasDeviceLock,
    biometricType,
    isPrompting,
    unlockApp,
    unlockWithPin,
    refreshDeviceCapabilities,
    openDeviceSecuritySettings,
  } = useSecurity();

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [deviceNotice, setDeviceNotice] = useState('');
  const [needsOsSetup, setNeedsOsSetup] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (lockType === 'DEVICE_LOCK' && hasDeviceLock) {
      setNeedsOsSetup(false);
    }
  }, [lockType, hasDeviceLock]);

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

  const handleKeyPress = async (key: string) => {
    if (isVerifying) return;
    setPinError('');

    if (key === 'DEL') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (!key || pin.length >= 4) return;

    const nextPin = pin + key;
    setPin(nextPin);

    if (nextPin.length < 4) return;

    setIsVerifying(true);
    try {
      const res = await unlockWithPin(nextPin);
      if (res.success) {
        setPin('');
        onUnlockSuccess?.();
      } else {
        setPinError(res.error || 'Incorrect PIN');
        triggerShake();
        setTimeout(() => {
          setPin('');
        }, 380);
      }
    } finally {
      setIsVerifying(false);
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
        : 'Device lock';

  const topPad = Math.max(insets.top, 24);
  const bottomPad = Math.max(insets.bottom, 28);

  return (
    <View style={[styles.overlay, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      <View style={styles.logoHeader}>
        <CikkaLogo size={38} variant="solidWhite" />
      </View>

      {lockType === 'CIKKA_PIN' ? (
        <View style={styles.pinCenter}>
          <Text style={styles.title}>Enter PIN</Text>
          <Text style={styles.subtitle}>Unlock Cikka</Text>

          <Animated.View style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
            {[0, 1, 2, 3].map((idx) => (
              <View key={idx} style={[styles.dot, idx < pin.length && styles.dotFilled]} />
            ))}
          </Animated.View>

          <View style={styles.feedbackSlot}>
            {isVerifying ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : pinError ? (
              <Text style={styles.feedbackText}>{pinError}</Text>
            ) : null}
          </View>

          <View style={styles.keypadWrap}>
            {KEYPAD_ROWS.map((row, rIdx) => (
              <View key={rIdx} style={styles.keypadRow}>
                {row.map((key, kIdx) => {
                  if (!key) return <View key={`empty-${kIdx}`} style={styles.keyEmpty} />;
                  if (key === 'DEL') {
                    return (
                      <TouchableOpacity
                        key="del"
                        style={styles.keyAction}
                        activeOpacity={0.6}
                        onPress={() => handleKeyPress('DEL')}
                        disabled={isVerifying}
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
                      onPress={() => handleKeyPress(key)}
                      disabled={isVerifying}
                    >
                      <Text style={styles.keyDigit}>{key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.deviceCenter}>
          <View style={styles.badgeCircle}>{renderDeviceBadgeIcon()}</View>
          <Text style={styles.title}>
            {needsOsSetup || !hasDeviceLock ? 'No device lock found' : 'Cikka is locked'}
          </Text>
          <Text style={styles.subtitle}>
            {needsOsSetup || !hasDeviceLock
              ? deviceNotice || 'Enable a phone lock in OS Settings first.'
              : deviceNotice || unlockMethodLabel}
          </Text>
        </View>
      )}

      {lockType !== 'CIKKA_PIN' && (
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
      )}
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
    maxWidth: 320,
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
    marginBottom: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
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
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#111114',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E4E4E7',
  },

  /* PIN layout */
  pinCenter: {
    flex: 1,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 28,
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
