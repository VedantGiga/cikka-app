import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput, Dimensions, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface AuthPanScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthPanScreen({ onNavigate, onBack, data }: AuthPanScreenProps) {
  const [pan, setPan] = useState('');
  const [dob, setDob] = useState('');

  const handleVerify = () => {
    // 1. PAN Regex validation (5 letters, 4 digits, 1 letter)
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(pan)) {
      Alert.alert('Invalid PAN', 'Please enter a valid 10-character PAN card number (e.g., ABCDE1234F).');
      return;
    }

    // 2. DOB Simple validation (DD/MM/YYYY)
    const dobRegex = /^\d{2}\/\d{2}\/\d{4}$/;
    if (!dobRegex.test(dob)) {
      Alert.alert('Invalid Date of Birth', 'Please enter a valid date in DD/MM/YYYY format.');
      return;
    }

    // Navigate to Auth Verify screen passing details
    onNavigate?.('auth-verify', { pan, dob, phone: data?.phone });
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#4C1D95', '#2E1065']} style={StyleSheet.absoluteFill} />

      <ScrollView contentContainerStyle={styles.scrollBody} bounces={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#fff" size={20} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Identity Verification</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Upper Brand Section */}
        <View style={styles.upperSection}>
          <Text style={styles.title}>Confirm Identity</Text>
          <Text style={styles.subtitle}>
            Enter your Permanent Account Number (PAN) details to retrieve your credit score securely.
          </Text>
        </View>

        {/* Bottom Form Sheet */}
        <LinearGradient colors={['#161026', '#0A0810']} style={styles.bottomSheet}>
          <View style={styles.dragHandle} />

          <Text style={styles.sheetTitle}>PAN Card Details</Text>
          <Text style={styles.sheetSub}>Information must match your official PAN card.</Text>

          {/* PAN Card Input */}
          <Text style={styles.inputLabel}>PAN NUMBER</Text>
          <View style={styles.inputBox}>
            <CikkaIcon name="CreditCard" color="rgba(255,255,255,0.4)" size={18} style={styles.inputIcon} />
            <TextInput
              style={styles.textInput}
              value={pan}
              onChangeText={(t) => setPan(t.toUpperCase())}
              placeholder="ABCDE1234F"
              placeholderTextColor="rgba(255,255,255,0.22)"
              maxLength={10}
              autoCapitalize="characters"
            />
          </View>

          {/* DOB Input */}
          <Text style={styles.inputLabel}>DATE OF BIRTH (DD/MM/YYYY)</Text>
          <View style={styles.inputBox}>
            <CikkaIcon name="Calendar" color="rgba(255,255,255,0.4)" size={18} style={styles.inputIcon} />
            <TextInput
              style={styles.textInput}
              value={dob}
              onChangeText={setDob}
              placeholder="DD/MM/YYYY"
              placeholderTextColor="rgba(255,255,255,0.22)"
              maxLength={10}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleVerify}
            style={styles.continueBtn}
          >
            <Text style={styles.continueBtnText}>Verify and Fetch Credit Score</Text>
            <CikkaIcon name="ChevronRight" color="#fff" size={18} />
          </TouchableOpacity>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollBody: { flexGrow: 1, justifyContent: 'space-between' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  upperSection: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 28 },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.8, marginBottom: 8 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 18 },
  bottomSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 16,
    flex: 1,
    justifyContent: 'flex-end',
  },
  dragHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 6 },
  sheetSub: { fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 24 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 8 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    height: 56,
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  inputIcon: { marginRight: 12 },
  textInput: { flex: 1, height: '100%', color: '#fff', fontSize: 16, fontWeight: '500' },
  continueBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 16,
  },
  continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
