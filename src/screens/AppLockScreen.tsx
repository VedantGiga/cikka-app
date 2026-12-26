import '@/utils/applyGlobalFont';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  InteractionManager,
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
import { Fingerprint, Lock, ScanFace, Settings } from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import { runTryAsync } from '@/utils/tryFlow';

import { hitSlopFor } from '@/constants/touch';
const KEYCAPS_ILLUSTRATION = require('../../assets/images/protect-cikka-keycaps.jpg');

export interface AppLockScreenProps {
  onUnlockSuccess?: () => void;
}

export default function AppLockScreen({ onUnlockSuccess }: AppLockScreenProps) {
  useAdaptiveAndroidNavBar('dark'); // same style the rest of the app uses: no restyle -> no window relayout
  const insets = useSafeAreaInsets();
  const { height: winHeight } = useWindowDimensions();
  const isShortScreen = winHeight < 700;

  const {
    isLocked,
    hasDeviceLock,
    biometricType,
    isPrompting,
    unlockApp,
    openDeviceSecuritySettings,
  } = useSecurity();

  const [deviceNotice, setDeviceNotice] = useState('');
  const [needsOsSetup, setNeedsOsSetup] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  // Auto-prompt at most once per lock session. Re-prompting whenever device-lock status changed made the
  // screen loop (prompt -> cancel -> status refresh -> prompt ...) on phones whose prompt closes itself.
  const autoPromptedRef = useRef(false);

  useEffect(() => {
    if (hasDeviceLock) {
      setNeedsOsSetup(false);
    }
  }, [hasDeviceLock]);

  const handleDeviceUnlock = async () => {
    if (isPrompting || isVerifying) return;
    setDeviceNotice('');
    setIsVerifying(true);
    return await runTryAsync(async () => {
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
    }, null, async () => {
      setIsVerifying(false);
    });
  };

  // Auto-prompt native device unlock once, after the screen has settled and the app is in the foreground.
  useEffect(() => {
    if (!isLocked || !hasDeviceLock || needsOsSetup || autoPromptedRef.current) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const task = InteractionManager.runAfterInteractions(() => {
      timer = setTimeout(() => {
        if (cancelled || autoPromptedRef.current) return;
        if (AppState.currentState !== 'active') return; // the OS would cancel the prompt; user taps Unlock instead
        autoPromptedRef.current = true;
        handleDeviceUnlock();
      }, 450);
    });
    return () => { cancelled = true; task.cancel(); if (timer) clearTimeout(timer); };
  }, [isLocked, hasDeviceLock, needsOsSetup]);

  // If already unlocked, dismiss instantly (placed after all hooks so hook order never changes)
  if (!isLocked) return null;

  const renderDeviceBadgeIcon = () => {
    if (biometricType === 'FACE_ID') return <ScanFace size={22} color="#111111" strokeWidth={1.9} />;
    if (biometricType === 'FINGERPRINT') return <Fingerprint size={22} color="#111111" strokeWidth={1.9} />;
    return <Lock size={20} color="#111111" strokeWidth={1.9} />;
  };

  const unlockMethodLabel =
    biometricType === 'FACE_ID'
      ? 'Face ID or phone PIN'
      : biometricType === 'FINGERPRINT'
        ? 'Fingerprint or phone PIN'
        : 'PIN, pattern or biometrics';

  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 16 : 12);
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 30 : 24);
  const showOsSetup = needsOsSetup || !hasDeviceLock;

  return (
    <View style={[styles.overlay, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Top Cikka Logo (matches Protect Cikka) */}
      <View style={styles.header}>
        <CikkaLogo size={34} variant="solidBlack" />
      </View>

      <View style={styles.contentWrap}>
        {/* Title & Subtitle */}
        <View style={styles.titleBlock}>
          <Text
            style={styles.title}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            textBreakStrategy="simple"
          >
            {showOsSetup ? 'No device lock found' : 'Cikka is locked'}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2} textBreakStrategy="simple">
            {showOsSetup
              ? deviceNotice || 'Enable a phone lock in OS Settings first.'
              : deviceNotice || 'Use your phone\u2019s screen lock to open Cikka.'}
          </Text>
        </View>

        {/* Centerpiece 3D Keycaps Illustration */}
        <View style={styles.heroWrap}>
          <Image
            source={KEYCAPS_ILLUSTRATION}
            style={[styles.heroImage, isShortScreen && styles.heroImageShort]}
            resizeMode="contain"
          />
        </View>

        {/* Device App Lock Status Card */}
        <View style={styles.infoCard}>
          <View style={styles.optionIconWrap}>{renderDeviceBadgeIcon()}</View>
          <View style={styles.optionTextCol}>
            <Text style={styles.optionTitle}>Device App Lock</Text>
            <Text style={styles.optionSub}>{unlockMethodLabel}</Text>
          </View>
        </View>
      </View>

      {/* Bottom CTA Actions */}
      <View style={styles.bottomActions}>
        {showOsSetup ? (
          <>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.88}
              onPress={() => openDeviceSecuritySettings()}
            >
              <Settings size={16} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.primaryBtnText}>Open OS Settings</Text>
            </TouchableOpacity>
            <TouchableOpacity hitSlop={hitSlopFor(40)}
              style={styles.secondaryBtn}
              activeOpacity={0.75}
              onPress={handleDeviceUnlock}
              disabled={isPrompting || isVerifying}
            >
              <Text style={styles.secondaryBtnText}>Try again</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.88}
            onPress={handleDeviceUnlock}
            disabled={isPrompting || isVerifying}
          >
            {isPrompting || isVerifying ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryBtnText} textBreakStrategy="simple">
                Unlock
              </Text>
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
    backgroundColor: '#F9F6EF',
    zIndex: 999998,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  header: {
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
  infoCard: {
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
  optionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextCol: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
    fontWeight: '600',
    color: '#111111',
  },
  optionSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    fontWeight: '400',
    color: '#6B7280',
  },
  bottomActions: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 10,
    paddingBottom: 6,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#09090B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  secondaryBtn: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  secondaryBtnText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    fontWeight: '500',
    color: '#4B5563',
    textAlign: 'center',
  },
});
