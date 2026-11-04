import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  Image,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSecurity } from '../context/SecurityContext';

export interface AppLockScreenProps {
  onUnlockSuccess?: () => void;
}

export default function AppLockScreen({ onUnlockSuccess }: AppLockScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    unlockApp,
    unlockWithPin,
    lockType,
    hasDeviceLock,
    isPrompting,
  } = useSecurity();

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Auto-trigger Android popup on mount if using DEVICE_LOCK
  useEffect(() => {
    let isMounted = true;
    if (lockType === 'DEVICE_LOCK' && hasDeviceLock) {
      const timer = setTimeout(async () => {
        if (!isMounted) return;
        const success = await unlockApp();
        if (success && isMounted) {
          onUnlockSuccess?.();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [lockType, hasDeviceLock, unlockApp, onUnlockSuccess]);

  const handleUnlockPress = async () => {
    if (lockType === 'CIKKA_PIN') {
      setEnteredPin('');
      setPinError('');
      setPinModalVisible(true);
      return;
    }

    // Default: native Android Device Lock
    if (isPrompting) return;
    const success = await unlockApp();
    if (success) {
      onUnlockSuccess?.();
    }
  };

  const handlePinSubmit = async (pin: string) => {
    if (pin.length !== 4) return;
    setIsVerifying(true);
    setPinError('');
    try {
      const res = await unlockWithPin(pin);
      if (res.success) {
        setPinModalVisible(false);
        onUnlockSuccess?.();
      } else {
        setPinError(res.error || 'Incorrect PIN');
        setEnteredPin('');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09070c" />

      {/* Main Centered Content: Large Cikka Logo & Frosted Unlock Button Below It */}
      <View
        style={[
          styles.contentWrap,
          {
            paddingTop: Math.max(insets.top, 36),
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
      >
        <View style={styles.centerSection}>
          <Image
            source={require('../../assets/images/image.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          <TouchableOpacity
            style={styles.frostedUnlockButton}
            onPress={handleUnlockPress}
            activeOpacity={0.7}
            disabled={isPrompting}
          >
            <BlurView intensity={25} tint="dark" style={styles.frostedInner}>
              <Text style={styles.unlockButtonText}>Unlock Cikka</Text>
            </BlurView>
          </TouchableOpacity>
        </View>
      </View>

      {/* Cikka PIN Modal if user chose Cikka PIN */}
      {pinModalVisible && (
        <Modal
          visible={pinModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setPinModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.pinCard}>
              <Text style={styles.pinCardTitle}>Enter 4-digit PIN</Text>
              <TextInput
                style={styles.pinInput}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                autoFocus
                value={enteredPin}
                onChangeText={(val) => {
                  setEnteredPin(val);
                  setPinError('');
                  if (val.length === 4) {
                    handlePinSubmit(val);
                  }
                }}
              />
              {pinError ? <Text style={styles.pinErrorText}>{pinError}</Text> : null}
              {isVerifying ? (
                <ActivityIndicator size="small" color="#7C3AED" style={{ marginTop: 12 }} />
              ) : null}
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setPinModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#09070c',
    zIndex: 99999,
  },
  contentWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  centerSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 220,
    height: 110,
  },
  frostedUnlockButton: {
    marginTop: 32,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 0,
    borderColor: 'transparent',
  },
  frostedInner: {
    paddingVertical: 14,
    paddingHorizontal: 36,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  unlockButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  pinCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#13101C',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pinCardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 20,
  },
  pinInput: {
    width: 160,
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#7C3AED',
    color: '#FFFFFF',
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 12,
  },
  pinErrorText: {
    fontSize: 13,
    color: '#EF4444',
    marginTop: 10,
  },
  cancelBtn: {
    marginTop: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  cancelText: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});
