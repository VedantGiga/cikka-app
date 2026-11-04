import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Image,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useSecurity } from '../context/SecurityContext';

export interface SecurityChoiceScreenProps {
  onSuccess?: () => void;
}

type ChoiceType = 'DEVICE_LOCK' | 'CIKKA_PIN';

export default function SecurityChoiceScreen({ onSuccess }: SecurityChoiceScreenProps) {
  const insets = useSafeAreaInsets();
  const { setDeviceLockChoice, setCikkaPinChoice, hasDeviceLock } = useSecurity();

  const [selectedChoice, setSelectedChoice] = useState<ChoiceType>('DEVICE_LOCK');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    setErrorMessage('');

    if (selectedChoice === 'DEVICE_LOCK') {
      if (!hasDeviceLock) {
        setErrorMessage('No screen lock detected. Please set up a lock in Android Settings first.');
        return;
      }

      setLoading(true);
      try {
        const success = await setDeviceLockChoice();
        if (success) {
          onSuccess?.();
        } else {
          setErrorMessage('Screen lock verification was canceled. Please try again.');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Verification failed');
      } finally {
        setLoading(false);
      }
    } else {
      // CIKKA_PIN
      if (pin.length !== 4) {
        setErrorMessage('Please enter a 4-digit PIN');
        return;
      }
      if (pin !== confirmPin) {
        setErrorMessage('PINs do not match. Please verify.');
        return;
      }

      setLoading(true);
      try {
        await setCikkaPinChoice(pin);
        onSuccess?.();
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to save PIN');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#09070c" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollWrap,
          {
            paddingTop: Math.max(insets.top, 36) + 20,
            paddingBottom: Math.max(insets.bottom, 24) + 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View style={styles.header}>
          <Image
            source={require('../../assets/images/image.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Set screen lock</Text>
          <Text style={styles.subtitle}>
            You will need to unlock Cikka each time you open the app
          </Text>
        </View>

        {/* Options List (Google Pay style radio cards) */}
        <View style={styles.optionsWrap}>
          {/* Option 1: Use your screen lock */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              selectedChoice === 'DEVICE_LOCK' && styles.optionCardActive,
            ]}
            onPress={() => {
              setSelectedChoice('DEVICE_LOCK');
              setErrorMessage('');
            }}
            activeOpacity={0.8}
          >
            {/* Radio indicator */}
            <View style={styles.radioContainer}>
              <View
                style={[
                  styles.radioOuter,
                  selectedChoice === 'DEVICE_LOCK' && styles.radioOuterActive,
                ]}
              >
                {selectedChoice === 'DEVICE_LOCK' && <View style={styles.radioInner} />}
              </View>
            </View>

            <View style={styles.cardContent}>
              <View style={styles.iconCircle}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#A78BFA" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                  <Path d="M12 18h.01" />
                </Svg>
              </View>
              <View style={styles.cardTextWrap}>
                <Text style={styles.optionTitle}>Use your screen lock</Text>
                <Text style={styles.optionDesc}>
                  Use your existing phone screen lock (PIN, pattern, or fingerprint)
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Option 2: Create 4-digit Cikka PIN */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              selectedChoice === 'CIKKA_PIN' && styles.optionCardActive,
            ]}
            onPress={() => {
              setSelectedChoice('CIKKA_PIN');
              setErrorMessage('');
            }}
            activeOpacity={0.8}
          >
            {/* Radio indicator */}
            <View style={styles.radioContainer}>
              <View
                style={[
                  styles.radioOuter,
                  selectedChoice === 'CIKKA_PIN' && styles.radioOuterActive,
                ]}
              >
                {selectedChoice === 'CIKKA_PIN' && <View style={styles.radioInner} />}
              </View>
            </View>

            <View style={styles.cardContent}>
              <View style={styles.iconCircle}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#A78BFA" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </Svg>
              </View>
              <View style={styles.cardTextWrap}>
                <Text style={styles.optionTitle}>Create 4-digit Cikka PIN</Text>
                <Text style={styles.optionDesc}>
                  Create a separate 4-digit PIN just for Cikka
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* PIN Entry Fields if Cikka PIN is selected */}
        {selectedChoice === 'CIKKA_PIN' && (
          <View style={styles.pinSection}>
            <View style={styles.pinFieldWrap}>
              <Text style={styles.pinLabel}>Enter 4-digit PIN</Text>
              <TextInput
                style={styles.pinInput}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                placeholder="••••"
                placeholderTextColor="#6B7280"
                value={pin}
                onChangeText={setPin}
              />
            </View>

            <View style={styles.pinFieldWrap}>
              <Text style={styles.pinLabel}>Confirm 4-digit PIN</Text>
              <TextInput
                style={styles.pinInput}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                placeholder="••••"
                placeholderTextColor="#6B7280"
                value={confirmPin}
                onChangeText={setConfirmPin}
              />
            </View>
          </View>
        )}

        {/* Error message */}
        {errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}

        {/* Bottom Continue Button (solid, NO gradient) */}
        <View style={styles.footerWrap}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinue}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.continueButtonText}>Continue</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070c',
  },
  scrollWrap: {
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    minHeight: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    width: 120,
    height: 48,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  optionsWrap: {
    gap: 16,
    marginBottom: 24,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 18,
  },
  optionCardActive: {
    borderColor: '#7C3AED',
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
  },
  radioContainer: {
    marginRight: 14,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterActive: {
    borderColor: '#7C3AED',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#7C3AED',
  },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(124, 58, 237, 0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 12,
    color: '#9CA3AF',
    lineHeight: 16,
  },
  pinSection: {
    gap: 16,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  pinFieldWrap: {
    gap: 6,
  },
  pinLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#D1D5DB',
  },
  pinInput: {
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 18,
    letterSpacing: 6,
  },
  errorText: {
    fontSize: 13,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  footerWrap: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  continueButton: {
    height: 52,
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

