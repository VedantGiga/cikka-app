import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import '@/utils/applyGlobalFont';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Fingerprint,
  ScanFace,
  Settings,
  Smartphone,
} from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';
import { runTryAsync } from '@/utils/tryFlow';

import { hitSlopFor } from '@/constants/touch';
const KEYCAPS_ILLUSTRATION = require('../../assets/images/protect-cikka-keycaps.jpg');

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
  const { height: windowHeight } = useWindowDimensions();
  const isShortScreen = windowHeight < 700;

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
    return await runTryAsync(
      async () => {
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
      },
      null,
      async () => {
        setIsBusy(false);
      }
    );
  };

  const handleRecheckDeviceLock = async () => {
    if (isBusy) return;
    setIsBusy(true);
    return await runTryAsync(
      async () => {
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
      },
      null,
      async () => {
        setIsBusy(false);
      }
    );
  };

  const handleOpenOsSettings = async () => {
    await openDeviceSecuritySettings();
  };

  const renderDeviceIcon = () => {
    if (biometricType === 'FACE_ID') return <ScanFace size={22} color="#111111" strokeWidth={1.9} />;
    if (biometricType === 'FINGERPRINT') return <Fingerprint size={22} color="#111111" strokeWidth={1.9} />;
    return <Smartphone size={22} color="#111111" strokeWidth={1.9} />;
  };

  const deviceSubtext =
    biometricType === 'FACE_ID'
      ? 'Face ID, fingerprint or PIN'
      : biometricType === 'FINGERPRINT'
        ? 'PIN, pattern or biometrics'
        : 'PIN, pattern or biometrics';

  const needsOsLockPrompt = !hasDeviceLock || showNoDeviceLockPrompt;
  const isLockActive = lockType === 'DEVICE_LOCK' || hasSecurityConfigured;

  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 16 : 12);
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 30 : 24);

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9F6EF" />

      {mode === 'settings' ? (
        <View style={styles.topBar}>
          <TouchableOpacity hitSlop={hitSlopFor(38)}
            style={styles.iconBtn}
            activeOpacity={0.75}
            onPress={onBack}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={20} color="#111111" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.topBarLabel}>Security &amp; App Lock</Text>
          <View style={styles.topBarSpacer} />
        </View>
      ) : (
        <View style={styles.onboardingHeader}>
          <CikkaLogo size={34} variant="solidBlack" />
        </View>
      )}

      <View style={styles.contentWrap}>
        {/* Title & Subtitle */}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>Protect Cikka</Text>
          <Text style={styles.subtitle}>
            Use your phone&apos;s screen lock to open Cikka.
          </Text>
        </View>

        {/* Centerpiece 3D Tactile Keycaps Illustration */}
        <View style={styles.heroWrap}>
          <Image
            source={KEYCAPS_ILLUSTRATION}
            style={[styles.heroImage, isShortScreen && styles.heroImageShort]}
            resizeMode="contain"
          />
        </View>

        {/* Device App Lock Card */}
        <View style={styles.optionsList}>
          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionCard,
                isLockActive && styles.optionCardActive,
              ]}
              activeOpacity={0.84}
              onPress={handleDeviceLockPress}
              disabled={isBusy}
            >
              <View style={styles.optionIconWrap}>{renderDeviceIcon()}</View>
              <View style={styles.optionTextCol}>
                <View style={styles.optionTitleRow}>
                  <Text style={styles.optionTitle}>Device App Lock</Text>
                  {isLockActive && (
                    <View style={styles.activePill}>
                      <Check size={11} color="#FFFFFF" strokeWidth={2.6} />
                      <Text style={styles.activePillText}>Active</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.optionSub}>{deviceSubtext}</Text>
              </View>
              {isBusy ? (
                <ActivityIndicator size="small" color="#111111" />
              ) : (
                <ChevronRight size={19} color="#3F3F46" strokeWidth={2} />
              )}
            </TouchableOpacity>

            {needsOsLockPrompt && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>
                  {deviceError || 'No phone lock found. Enable a screen lock in OS Settings first.'}
                </Text>
                <View style={styles.noticeActions}>
                  <TouchableOpacity hitSlop={hitSlopFor(36)}
                    style={styles.noticePrimaryBtn}
                    activeOpacity={0.85}
                    onPress={handleOpenOsSettings}
                  >
                    <Settings size={14} color="#FFFFFF" strokeWidth={2.2} />
                    <Text style={styles.noticePrimaryBtnText}>Open OS Settings</Text>
                  </TouchableOpacity>
                  <TouchableOpacity hitSlop={hitSlopFor(36)}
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
              activeOpacity={0.88}
              onPress={isLockActive ? onSuccess : handleDeviceLockPress}
              disabled={isBusy}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryActionBtnText}>
                  {isLockActive ? 'Continue' : 'Enable Device Lock'}
                </Text>
              )}
            </TouchableOpacity>

            {!isLockActive && (
              <TouchableOpacity hitSlop={hitSlopFor(40)}
                style={styles.skipBtn}
                activeOpacity={0.75}
                onPress={onSuccess}
              >
                <Text style={styles.skipBtnText}>I&apos;ll do this later</Text>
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
    backgroundColor: '#F9F6EF',
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  topBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(17, 17, 17, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#111111',
    letterSpacing: -0.2,
  },
  topBarSpacer: {
    width: 38,
  },
  onboardingHeader: {
    paddingTop: 10,
    alignItems: 'flex-start',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  contentWrap: {
    flex: 1,
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingTop: 18,
    paddingBottom: 18,
  },
  titleBlock: {
    marginBottom: 4,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    fontWeight: '700',
    color: '#111111',
    letterSpacing: -0.8,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    fontWeight: '400',
    color: '#4B5563',
    lineHeight: 21,
  },
  heroWrap: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  heroImage: {
    width: '108%',
    height: '100%',
    maxHeight: 340,
  },
  heroImageShort: {
    maxHeight: 240,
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
    shadowColor: '#18181B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(17, 17, 17, 0.04)',
  },
  optionCardActive: {
    borderColor: '#111111',
  },
  optionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#EDE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextCol: {
    flex: 1,
    gap: 2,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    color: '#111111',
    letterSpacing: -0.2,
  },
  optionSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    fontWeight: '400',
    color: '#6B7280',
    lineHeight: 18,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#111111',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  noticeBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(17, 17, 17, 0.08)',
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  noticeText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#3F3F46',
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
    backgroundColor: '#111111',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 36,
  },
  noticePrimaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  noticeSecondaryBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(17, 17, 17, 0.14)',
    paddingHorizontal: 14,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#18181B',
  },
  inlineError: {
    fontSize: 12.5,
    color: '#DC2626',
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
    height: 54,
    borderRadius: 999,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primaryActionBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  skipBtn: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  skipBtnText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
    textAlign: 'center',
  },
  footerNote: {
    fontSize: 12,
    fontWeight: '400',
    color: '#6B7280',
    textAlign: 'center',
  },
});
