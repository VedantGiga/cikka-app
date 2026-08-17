import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface AuthPanScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthPanScreen({ onNavigate, onBack, data }: AuthPanScreenProps) {
  const [pan, setPan] = useState('');
  const [focused, setFocused] = useState(false);

  const handleVerify = () => {
    if (!pan || pan.length !== 10) {
      alert('Please enter a valid 10-character PAN number.');
      return;
    }
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(pan)) {
      alert('Invalid PAN format. Example: ABCDE1234F');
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
        colors={['rgba(107,46,210,0.1)', '#050507', '#050507']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 1 }}
        end={{ x: 0.5, y: 0 }}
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
          <CikkaIcon name="Shield" color="#A78BFA" size={24} />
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 52, paddingBottom: 48 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 28 },
  backIcon: { fontSize: 20, color: 'rgba(255,255,255,0.5)', lineHeight: 20 },
  backText: { fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  title: { fontSize: 26, fontWeight: '700', color: '#fff', letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 32 },
  label: {
    fontSize: 11, fontWeight: '500', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8,
  },
  panInput: {
    width: '100%', height: 52,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14, paddingHorizontal: 16,
    fontSize: 15, color: '#fff', letterSpacing: 2, marginBottom: 8,
  },
  panInputFocused: { borderColor: '#7C3AED' },
  hint: { fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 16 },
  securityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(124,58,237,0.05)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.15)',
    borderRadius: 12, padding: 12, marginBottom: 32,
  },
  securityText: { flex: 1, fontSize: 11, color: 'rgba(255,255,255,0.6)', lineHeight: 16 },
  verifyBtn: {
    width: '100%', height: 52, borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  verifyBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
