import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import { API_BASE_URL, LOCAL_BACKEND_FALLBACK } from '@/config/api.config';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
  ActivityIndicator
} from 'react-native';

export interface AuthPanScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthPanScreen({ onNavigate, onBack, data }: AuthPanScreenProps) {
  const [pan, setPan] = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const handleVerify = async () => {
    const formattedPan = (pan || '').toUpperCase().trim();

    if (!formattedPan || formattedPan.length !== 10) {
      setToastMsg('Please enter a valid 10-character PAN number.');
      setToastVisible(true);
      return;
    }

    // Allow dev bypass AAAAA1111A or standard PAN format
    const isDevBypass = formattedPan === 'AAAAA1111A';
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (!isDevBypass && !panRegex.test(formattedPan)) {
      setToastMsg('Invalid PAN format. Example: ABCDE1234F');
      setToastVisible(true);
      return;
    }

    try {
      setLoading(true);

      const candidateBaseUrls = Array.from(new Set([
        API_BASE_URL,
        'http://localhost:4000/api',
        'http://10.0.2.2:4000/api',
        'http://192.168.31.141:4000/api',
        LOCAL_BACKEND_FALLBACK,
      ]));

      let lastError = 'Unable to connect to verification server.';
      let verificationSuccess = false;
      let resData: any = null;

      for (const baseUrl of candidateBaseUrls) {
        try {
          const endpoint = `${baseUrl}/kyc/verify-pan`;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);

          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pan: formattedPan }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);
          const json = await response.json();

          if (response.ok && json.success) {
            verificationSuccess = true;
            resData = json.data;
            break;
          } else {
            lastError = json.message || json.error || 'PAN verification failed.';
          }
        } catch (err: any) {
          lastError = err.message || 'Network request failed.';
        }
      }

      if (verificationSuccess && resData) {
        onNavigate?.('auth-verify', {
          ...data,
          pan: formattedPan,
          registeredName: resData.registeredName,
          category: resData.category,
          isDevBypass: resData.isDevBypass || isDevBypass,
        });
      } else {
        setToastMsg(lastError);
        setToastVisible(true);
      }
    } catch (err: any) {
      setToastMsg(err.message || 'Verification error occurred.');
      setToastVisible(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient
        colors={['#050507', '#050507', 'rgba(107, 46, 210, 0.08)']}
        locations={[0, 0.92, 1.0]}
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
        <Text style={styles.subtitle}>Enter your PAN to verify identity with InstantPay</Text>

        {/* PAN input */}
        <Text style={styles.label}>PAN Number</Text>
        <TextInput
          style={[styles.panInput, focused && styles.panInputFocused]}
          value={pan}
          onChangeText={t => setPan(t.toUpperCase())}
          placeholder="ENTER PAN (e.g. ABCDE1234F)"
          placeholderTextColor="rgba(255,255,255,0.3)"
          maxLength={10}
          autoCapitalize="characters"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={!loading}
        />
        <Text style={styles.hint}>As per RBI guidelines, PAN verification is mandatory.</Text>

        {/* Security badge matching finalscreen2.html */}
        <View style={styles.securityBadge}>
          <CikkaIcon name="ShieldCheck" color="#A78BFA" size={24} />
          <Text style={styles.securityText}>
            256-bit InstantPay API active. Your PAN is authenticated directly against NSDL/Income Tax databases.
          </Text>
        </View>

        {/* Verify button */}
        <TouchableOpacity
          style={[styles.verifyBtn, loading && { opacity: 0.7 }]}
          activeOpacity={0.85}
          onPress={handleVerify}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.verifyBtnText}>Verify Identity</Text>
          )}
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
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 52, paddingBottom: 48 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 28 },
  backIcon: { fontSize: 24, color: 'rgba(255,255,255,0.5)', lineHeight: 24 },
  backText: { fontSize: 13, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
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
  panInputFocused: { borderColor: '#7c3aed' },
  hint: { fontSize: 11, color: 'rgba(255,255,255,0.3)', marginBottom: 16 },
  securityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(124,58,237,0.05)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.15)',
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 32,
  },
  securityText: { flex: 1, fontSize: 11, color: 'rgba(255,255,255,0.6)', lineHeight: 16.5 },
  verifyBtn: {
    width: '100%', height: 52, borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },
  verifyBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
