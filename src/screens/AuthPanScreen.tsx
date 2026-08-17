import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';

export interface AuthPanScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthPanScreen({ onNavigate, onBack, data }: AuthPanScreenProps) {
  const [pan, setPan] = useState('');
  const [focused, setFocused] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const handleVerify = () => {
    if (!pan || pan.length !== 10) {
      setToastMsg('Please enter a valid 10-character PAN number.');
      setToastVisible(true);
      return;
    }
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(pan)) {
      setToastMsg('Invalid PAN format. Example: ABCDE1234F');
      setToastVisible(true);
      return;
    }
    onNavigate?.('auth-verify', { ...data, pan });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        colors={['#050507', '#050507', 'rgba(124, 58, 237, 0.14)']}
        locations={[0, 0.82, 1.0]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backIcon}>‹</Text>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.title}>Identity Check</Text>
        <Text style={styles.subtitle}>Enter your PAN to fetch credit details</Text>

        {/* PAN input */}
        <Text style={styles.label}>PAN NUMBER</Text>
        <TextInput
          style={[styles.panInput, focused && styles.panInputFocused]}
          value={pan}
          onChangeText={t => setPan(t.toUpperCase())}
          placeholder="ENTER PAN"
          placeholderTextColor="rgba(255,255,255,0.3)"
          maxLength={10}
          autoCapitalize="characters"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <Text style={styles.hint}>As per RBI guidelines, PAN is mandatory.</Text>

        {/* Security badge */}
        <View style={styles.securityBadge}>
          <CikkaIcon name="Shield" color="#A78BFA" size={28} />
          <Text style={styles.securityText}>
            256-bit encryption active. Your data is routed directly to verified bureau networks.
          </Text>
        </View>

        {/* Verify button */}
        <TouchableOpacity
          style={styles.verifyBtn}
          activeOpacity={0.85}
          onPress={handleVerify}
        >
          <Text style={styles.verifyBtnText}>Verify Identity</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Premium Cikka Toast Alert */}
      <CikkaToastAlert
        visible={toastVisible}
        message={toastMsg}
        type="error"
        onDismiss={() => setToastVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scroll: { flexGrow: 1, paddingHorizontal: 26, paddingTop: 56, paddingBottom: 48 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 30 },
  backIcon: { fontSize: 24, color: 'rgba(255,255,255,0.6)', lineHeight: 24 },
  backText: { fontSize: 15, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  title: { fontSize: 30, fontWeight: '800', color: '#fff', letterSpacing: -0.8, marginBottom: 8 },
  subtitle: { fontSize: 15, color: 'rgba(255,255,255,0.5)', marginBottom: 36 },
  label: {
    fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10,
  },
  panInput: {
    width: '100%', height: 60,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18, paddingHorizontal: 20,
    fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: 3, marginBottom: 10,
  },
  panInputFocused: { borderColor: '#A78BFA', backgroundColor: 'rgba(167,139,250,0.06)' },
  hint: { fontSize: 13, color: 'rgba(255,255,255,0.4)', lineHeight: 18, marginBottom: 24 },
  securityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: 'rgba(124,58,237,0.08)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.2)',
    borderRadius: 16, padding: 16, marginBottom: 36,
  },
  securityText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 19 },
  verifyBtn: {
    width: '100%', height: 60, borderRadius: 18,
    backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },
  verifyBtnText: { fontSize: 17, fontWeight: '800', color: '#fff', letterSpacing: 0.3 },
});
