import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { width } = Dimensions.get('window');

export interface AuthMobileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function AuthMobileScreen({ onNavigate, onBack }: AuthMobileScreenProps) {
  const [mobileNumber, setMobileNumber] = useState('');
  const [consentChecked, setConsentChecked] = useState(true);

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#4C1D95', '#2E1065']} style={StyleSheet.absoluteFill} />
      
      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false} bounces={false}>
        
        {/* Upper Brand Section */}
        <View style={styles.upperSection}>
          <Text style={styles.brandHeader}>CIKKA</Text>
          <Text style={styles.title}>Your Credit Cards, Smarter.</Text>
          <Text style={styles.subtitle}>Pay bills, earn rewards & manage all your cards in one place.</Text>
 
          {/* Floating Credit Card Mockup */}
          <LinearGradient colors={['#6D28D9', '#7C3AED', '#5B21B6']} style={styles.cardDrift}>
            {/* Top row */}
            <View style={styles.cardTopRow}>
              <View style={styles.cardLogoOuter}>
                <View style={styles.cardLogoInner} />
              </View>
              <CikkaIcon name="Wifi" color="rgba(255,255,255,0.6)" size={20} style={{ transform: [{ rotate: '90deg' }] }} />
            </View>

            {/* Card number */}
            <View style={styles.cardNumSection}>
              <Text style={styles.cardNumLabel}>CREDIT CARD NUMBER</Text>
              <Text style={styles.cardNumValue}>4321 2134 1167 9876</Text>
            </View>

            {/* Card bottom */}
            <View style={styles.cardBottomRow}>
              <View>
                <Text style={styles.cardMetaLabel}>NAME</Text>
                <Text style={styles.cardMetaValue}>Sujal P</Text>
              </View>
              <View>
                <Text style={styles.cardMetaLabel}>EXP. DATE</Text>
                <Text style={styles.cardMetaValue}>08/28</Text>
              </View>
              {/* Mastercard circles logo */}
              <View style={styles.mastercardLogo}>
                <View style={[styles.mcCircle, { backgroundColor: '#EB001B', left: 0 }]} />
                <View style={[styles.mcCircle, { backgroundColor: '#F79E1B', left: 12 }]} />
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Bottom Form Sheet */}
        <LinearGradient colors={['#161026', '#0A0810']} style={styles.bottomSheet}>
          <View style={styles.dragHandle} />

          <Text style={styles.sheetTitle}>Welcome to Cikka</Text>
          <Text style={styles.sheetSub}>Enter your mobile number to begin</Text>

          <Text style={styles.inputLabel}>MOBILE NUMBER</Text>
          <View style={styles.inputBox}>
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

          {/* Consent Checkbox */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setConsentChecked(!consentChecked)}
            style={styles.consentRow}
          >
            <View style={[styles.checkbox, consentChecked && styles.checkboxActive]}>
              {consentChecked && <CikkaIcon name="Check" color="#fff" size={14} />}
            </View>
            <Text style={styles.consentText}>
              Please allow Cikka to access your credit details from RBI-approved institutions.
            </Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              if (mobileNumber.length !== 10) {
                alert('Please enter a valid 10-digit mobile number.');
                return;
              }
              onNavigate?.('auth-otp', { phone: mobileNumber });
            }}
            style={styles.continueBtn}
          >
            <Text style={styles.continueBtnText}>Continue and Get OTP</Text>
            <CikkaIcon name="ChevronRight" color="#fff" size={18} />
          </TouchableOpacity>

          <Text style={styles.footerText}>
            By continuing you agree to our <Text style={styles.footerLink}>Terms & Privacy Policy</Text>
          </Text>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  scrollBody: { flexGrow: 1, justifyContent: 'space-between' },
  upperSection: { paddingHorizontal: 24, paddingTop: 52, paddingBottom: 28 },
  brandHeader: { fontSize: 11, fontWeight: '700', color: 'rgba(167,139,250,0.9)', letterSpacing: 2, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.8, lineHeight: 32, marginBottom: 8 },
  subtitle: { fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 18, marginBottom: 24 },
  cardDrift: {
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cardLogoOuter: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  cardLogoInner: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#7C3AED' },
  cardNumSection: { marginBottom: 16 },
  cardNumLabel: { fontSize: 10, color: 'rgba(255,255,255,0.5)', letterSpacing: 0.5, marginBottom: 4 },
  cardNumValue: { fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: 3 },
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardMetaLabel: { fontSize: 9, color: 'rgba(255,255,255,0.4)', letterSpacing: 0.5, marginBottom: 2 },
  cardMetaValue: { fontSize: 13, fontWeight: '600', color: '#fff' },
  mastercardLogo: { width: 32, height: 20, position: 'relative' },
  mcCircle: { width: 20, height: 20, borderRadius: 10, position: 'absolute' },
  bottomSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 16,
    flex: 1,
    justifyContent: 'flex-end',
  },
  dragHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 6 },
  sheetSub: { fontSize: 14, color: 'rgba(255,255,255,0.5)', marginBottom: 24 },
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
    overflow: 'hidden',
  },
  countryCode: { height: '100%', justifyContent: 'center', paddingHorizontal: 16, borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.06)' },
  countryCodeText: { color: '#A78BFA', fontWeight: '600', fontSize: 16 },
  textInput: { flex: 1, height: '100%', color: '#fff', fontSize: 16, fontWeight: '500', paddingHorizontal: 16, letterSpacing: 1 },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 24 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxActive: { backgroundColor: '#7C3AED' },
  consentText: { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 17 },
  continueBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#6366F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  continueBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footerText: { fontSize: 11, color: 'rgba(255,255,255,0.3)', textAlign: 'center' },
  footerLink: { color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline' },
});
