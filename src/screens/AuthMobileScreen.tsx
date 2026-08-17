import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  KeyboardAvoidingView, TextInput, Platform, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface AuthMobileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function AuthMobileScreen({ onNavigate, onBack }: AuthMobileScreenProps) {
  const [mobileNumber, setMobileNumber] = useState('');
  const [consentChecked, setConsentChecked] = useState(true);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient colors={['#4C1D95', '#2E1065']} style={StyleSheet.absoluteFill} />
      {/* Decorative blobs */}
      <View style={styles.blobTopRight} pointerEvents="none" />
      <View style={styles.blobBottomLeft} pointerEvents="none" />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ── UPPER SECTION ── */}
        <View style={styles.upperSection}>
          {/* Brand */}
          <Text style={styles.brandLabel}>Cikka</Text>
          <Text style={styles.title}>{'Your Credit Cards,\nSmarter.'}</Text>
          <Text style={styles.subtitle}>{'Pay bills, earn rewards & manage\nall your cards in one place.'}</Text>

          {/* Full-width credit card mockup */}
          <LinearGradient
            colors={['#6D28D9', '#7C3AED', '#5B21B6']}
            style={styles.card}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.cardCircleTop} />
            <View style={styles.cardCircleBottom} />

            {/* Top row: logo + wifi */}
            <View style={styles.cardTopRow}>
              <View style={styles.cardLogoOuter}>
                <View style={styles.cardLogoInner} />
              </View>
              <CikkaIcon name="Wifi" color="rgba(255,255,255,0.55)" size={20} />
            </View>

            {/* Card number */}
            <View style={styles.cardNumWrap}>
              <Text style={styles.cardNumLabel}>CREDIT CARD NUMBER</Text>
              <Text style={styles.cardNum}>4321 2134 1167 9876</Text>
            </View>

            {/* Bottom row */}
            <View style={styles.cardBottomRow}>
              <View>
                <Text style={styles.cardMeta}>NAME</Text>
                <Text style={styles.cardMetaVal}>Sujal P</Text>
              </View>
              <View>
                <Text style={styles.cardMeta}>EXP. DATE</Text>
                <Text style={styles.cardMetaVal}>08/28</Text>
              </View>
              {/* Mastercard logo */}
              <View style={styles.mcWrap}>
                <View style={[styles.mcCircle, { backgroundColor: '#EB001B', left: 0 }]} />
                <View style={[styles.mcCircle, { backgroundColor: '#F79E1B', left: 16 }]} />
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* ── BOTTOM FORM SHEET ── */}
        <LinearGradient colors={['#161026', '#0A0810']} style={styles.sheet}>
          <View style={styles.dragHandle} />

          <Text style={styles.sheetTitle}>Welcome to Cikka</Text>
          <Text style={styles.sheetSub}>Enter your mobile number to begin</Text>

          <Text style={styles.inputLabel}>MOBILE NUMBER</Text>
          <View style={styles.inputRow}>
            <View style={styles.countryCode}>
              <Text style={styles.countryCodeText}>+91</Text>
            </View>
            <TextInput
              style={styles.textInput}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="Enter mobile number"
              placeholderTextColor="rgba(255,255,255,0.3)"
            />
          </View>

          {/* Consent */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setConsentChecked(!consentChecked)}
            style={styles.consentRow}
          >
            <View style={[styles.checkbox, consentChecked && styles.checkboxChecked]}>
              {consentChecked && <CikkaIcon name="Check" color="#fff" size={13} />}
            </View>
            <Text style={styles.consentText}>
              Please allow Cikka to access your credit details from RBI-approved institutions.
            </Text>
          </TouchableOpacity>

          {/* CTA */}
          <View style={styles.ctaWrap}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.continueBtn}
              onPress={() => {
                if (mobileNumber.length !== 10) {
                  alert('Please enter a valid 10-digit mobile number.');
                  return;
                }
                onNavigate?.('auth-otp', { phone: mobileNumber });
              }}
            >
              <Text style={styles.continueBtnText}>Continue and Get OTP</Text>
              <Text style={styles.arrowIcon}>›</Text>
            </TouchableOpacity>

            <Text style={styles.footerText}>
              By continuing you agree to our{' '}
              <Text style={styles.footerLink}>Terms &amp; Privacy Policy</Text>
            </Text>
          </View>
        </LinearGradient>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2E1065' },
  blobTopRight: {
    position: 'absolute', top: -60, right: -60,
    width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(124,58,237,0.3)',
  },
  blobBottomLeft: {
    position: 'absolute', top: 280, left: -40,
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(79,70,229,0.2)',
  },
  scroll: { flexGrow: 1, flexDirection: 'column' },

  /* Upper */
  upperSection: {
    paddingHorizontal: 24, paddingTop: 48, paddingBottom: 32, flexShrink: 0,
  },
  brandLabel: {
    fontSize: 11, fontWeight: '700',
    color: 'rgba(167,139,250,0.9)', letterSpacing: 2, marginBottom: 6,
  },
  title: {
    fontSize: 28, fontWeight: '800', color: '#fff',
    letterSpacing: -0.8, lineHeight: 33, marginBottom: 8,
  },
  subtitle: {
    fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 20, marginBottom: 24,
  },

  /* Card */
  card: {
    borderRadius: 20, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 18,
    overflow: 'hidden', elevation: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, shadowRadius: 15,
  },
  cardCircleTop: {
    position: 'absolute', top: -30, right: -30,
    width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  cardCircleBottom: {
    position: 'absolute', bottom: -40, left: -20,
    width: 130, height: 130, borderRadius: 65,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  cardTopRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 20,
  },
  cardLogoOuter: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center', justifyContent: 'center',
  },
  cardLogoInner: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#7C3AED' },
  cardNumWrap: { marginBottom: 16 },
  cardNumLabel: {
    fontSize: 11, color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5, marginBottom: 5, textTransform: 'uppercase',
  },
  cardNum: { fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: 3 },
  cardBottomRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
  },
  cardMeta: {
    fontSize: 9, color: 'rgba(255,255,255,0.4)',
    letterSpacing: 0.5, marginBottom: 3, textTransform: 'uppercase',
  },
  cardMetaVal: { fontSize: 13, fontWeight: '600', color: '#fff' },
  mcWrap: { width: 40, height: 24, position: 'relative' },
  mcCircle: { width: 24, height: 24, borderRadius: 12, position: 'absolute' },

  /* Sheet */
  sheet: {
    flex: 1, minHeight: 360,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 24, paddingTop: 16, paddingBottom: 32,
  },
  dragHandle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignSelf: 'center', marginBottom: 20,
  },
  sheetTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 8 },
  sheetSub: { fontSize: 14, color: 'rgba(255,255,255,0.5)', marginBottom: 24 },
  inputLabel: {
    fontSize: 11, fontWeight: '700',
    color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#151515',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16, height: 56, marginBottom: 20, overflow: 'hidden',
  },
  countryCode: {
    height: '100%', justifyContent: 'center', paddingHorizontal: 16,
    borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.06)',
  },
  countryCodeText: { color: '#A78BFA', fontWeight: '600', fontSize: 16 },
  textInput: {
    flex: 1, height: '100%', color: '#fff',
    fontSize: 16, fontWeight: '500', paddingHorizontal: 16, letterSpacing: 1,
  },
  consentRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 'auto' as any,
  },
  checkbox: {
    width: 20, height: 20, borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  checkboxChecked: { backgroundColor: 'rgba(124,58,237,0.8)' },
  consentText: { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 18 },
  ctaWrap: { marginTop: 24 },
  continueBtn: {
    width: '100%', height: 56, borderRadius: 16, backgroundColor: '#6366F1',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginBottom: 16,
  },
  continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  arrowIcon: { fontSize: 22, color: '#fff', lineHeight: 22 },
  footerText: { fontSize: 11, color: 'rgba(255,255,255,0.3)', textAlign: 'center' },
  footerLink: { color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline' },
});
