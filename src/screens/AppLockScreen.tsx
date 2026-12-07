import '@/utils/applyGlobalFont';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fingerprint, Lock, ScanFace, Settings } from 'lucide-react-native';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useSecurity } from '@/context/SecurityContext';
import { setAndroidNavBarDark } from '@/utils/navigationBar';

import { runTryAsync } from '@/utils/tryFlow';
export interface AppLockScreenProps {
  onUnlockSuccess?: () => void;
}

export default function AppLockScreen({ onUnlockSuccess }: AppLockScreenProps) {
  const insets = useSafeAreaInsets();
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

  // If already unlocked, dismiss instantly
  if (!isLocked) return null;

  useEffect(() => {
    setAndroidNavBarDark();
    return () => {
      setAndroidNavBarDark();
    };
  }, []);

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

  // Auto-prompt native device unlock on mount
  useEffect(() => {
    if (hasDeviceLock && !needsOsSetup) {
      const timer = setTimeout(() => {
        handleDeviceUnlock();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [hasDeviceLock, needsOsSetup]);

  const renderDeviceBadgeIcon = () => {
    if (biometricType === 'FACE_ID') return <ScanFace size={28} color="#FFFFFF" strokeWidth={1.8} />;
    if (biometricType === 'FINGERPRINT') return <Fingerprint size={28} color="#FFFFFF" strokeWidth={1.8} />;
    return <Lock size={26} color="#FFFFFF" strokeWidth={1.8} />;
  };

  const unlockMethodLabel =
    biometricType === 'FACE_ID'
      ? 'Face ID or phone PIN'
      : biometricType === 'FINGERPRINT'
        ? 'Fingerprint or phone PIN'
        : 'System lock (PIN, pattern, or biometrics)';

  const topPad = Math.max(insets.top, 24);
  const bottomPad = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 28);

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
          textBreakStrategy="simple"
        >
          {needsOsSetup || !hasDeviceLock ? 'No device lock found' : 'Cikka is locked'}
        </Text>
        <Text
          style={styles.subtitle}
          numberOfLines={2}
          textBreakStrategy="simple"
        >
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
              <Text style={styles.primaryBtnText} textBreakStrategy="simple">Unlock</Text>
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
    paddingHorizontal: 16,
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
    letterSpacing: Platform.OS === 'ios' ? -0.3 : 0,
    marginBottom: 6,
    textAlign: 'center',
    width: '100%',
    lineHeight: 32,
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
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontSize: 16,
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
    paddingHorizontal: 20,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E4E4E7',
    paddingHorizontal: 8,
    textAlign: 'center',
  },
});
