import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  Fingerprint,
  Lock,
  ScanFace,
  Settings,
  Smartphone,
} from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';

import { runTryAsync } from '@/utils/tryFlow';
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
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const {
    lockType,
    hasSecurityConfigured,
    hasDeviceLock,
    biometricType,
    setDeviceLockChoice,
    refreshDeviceCapabilities,
    openDeviceSecuritySettings,
  } = useSecurity();

  const [deviceError, setDeviceError] = useState('');
  const [showNoDeviceLockPrompt, setShowNoDeviceLockPrompt] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    refreshDeviceCapabilities().catch(() => {});
  }, [refreshDeviceCapabilities]);

  useEffect(() => {
    if (hasDeviceLock) {
      setShowNoDeviceLockPrompt(false);
      setDeviceError('');
    }
  }, [hasDeviceLock]);

  const handleDeviceLockPress = async () => {
    if (isBusy) return;
    setDeviceError('');
    setIsBusy(true);
    return await runTryAsync(async () => {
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
    }, null, async () => {
      setIsBusy(false);
    });
  };

  const handleRecheckDeviceLock = async () => {
    if (isBusy) return;
    setIsBusy(true);
    return await runTryAsync(async () => {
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
    }, null, async () => {
      setIsBusy(false);
    });
  };

  const handleOpenOsSettings = async () => {
    await openDeviceSecuritySettings();
  };

  const renderDeviceIcon = () => {
    if (biometricType === 'FACE_ID') return <ScanFace size={22} color="#FFFFFF" strokeWidth={1.8} />;
    if (biometricType === 'FINGERPRINT') return <Fingerprint size={22} color="#FFFFFF" strokeWidth={1.8} />;
    return <Smartphone size={22} color="#FFFFFF" strokeWidth={1.8} />;
  };

  const deviceSubtext =
    biometricType === 'FACE_ID'
      ? 'OS Face ID, fingerprint, or phone PIN'
      : biometricType === 'FINGERPRINT'
        ? 'OS fingerprint, face, or phone PIN'
        : 'Default Android PIN, pattern, or biometrics';

  const needsOsLockPrompt = !hasDeviceLock || showNoDeviceLockPrompt;
  const isLockActive = lockType === 'DEVICE_LOCK' || hasSecurityConfigured;

  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 16 : 12);
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);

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
            <Lock size={20} color="#FFFFFF" strokeWidth={1.8} />
          </View>
          <Text style={styles.title}>Protect Cikka</Text>
          <Text style={styles.subtitle}>
            Secure your account using your phone's native biometrics or screen lock.
          </Text>
        </View>

        <View style={styles.optionsList}>
          {/* OS System Device Lock Card */}
          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionCard,
                isLockActive && styles.optionCardActive,
              ]}
              activeOpacity={0.8}
              onPress={handleDeviceLockPress}
              disabled={isBusy}
            >
              <View style={styles.optionIconWrap}>{renderDeviceIcon()}</View>
              <View style={styles.optionTextCol}>
                <View style={styles.optionTitleRow}>
                  <Text style={styles.optionTitle}>Device App Lock</Text>
                  {isLockActive && (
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
        </View>
      </View>

      {/* Bottom CTA Actions */}
      <View style={styles.bottomWrap}>
        {mode === 'onboarding' ? (
          <>
            <TouchableOpacity
              style={styles.primaryActionBtn}
              activeOpacity={0.85}
              onPress={isLockActive ? onSuccess : handleDeviceLockPress}
              disabled={isBusy}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <Text style={styles.primaryActionBtnText}>
                  {isLockActive ? 'Continue' : 'Enable Device Lock'}
                </Text>
              )}
            </TouchableOpacity>

            {!isLockActive && (
              <TouchableOpacity
                style={styles.skipBtn}
                activeOpacity={0.75}
                onPress={onSuccess}
              >
                <Text style={styles.skipBtnText}>I'll do this later</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <Text style={styles.footerNote}>
            Asks only when reopened after closing Cikka.
          </Text>
        )}
      </View>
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
    width: 44,
    height: 44,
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
  bottomWrap: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 10,
    paddingBottom: 6,
  },
  primaryActionBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primaryActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
  },
  skipBtn: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  skipBtnText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#71717A',
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 12,
    fontWeight: '400',
    color: '#52525B',
    textAlign: 'center',
  },
});
