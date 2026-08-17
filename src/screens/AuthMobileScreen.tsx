import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform, ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export interface AuthMobileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function AuthMobileScreen({ onNavigate, onBack }: AuthMobileScreenProps) {
  const [mobileNumber, setMobileNumber] = useState('');
  const [consentChecked, setConsentChecked] = useState(true);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Floating animation for the credit card
  const floatAnim = useRef(new Animated.Value(0)).current;

  // Keyboard slide animation for the form sheet
  const keyboardSlideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 3D Credit card floating animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -14,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Keyboard slide listeners
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const targetOffset = Platform.OS === 'ios' 
        ? -e.endCoordinates.height + 40
        : -e.endCoordinates.height + 60;
      
      Animated.timing(keyboardSlideAnim, {
        toValue: targetOffset,
        duration: e.duration || 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      Animated.timing(keyboardSlideAnim, {
        toValue: 0,
        duration: e.duration || 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [floatAnim, keyboardSlideAnim]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <LinearGradient colors={['#5121A1', '#451A89', '#3D1C85']} style={StyleSheet.absoluteFill} />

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
          <Text style={styles.brandLabel}>CIKKA</Text>
          <Text style={styles.title}>{'Your Credit Cards,\nSmarter.'}</Text>
          <Text style={styles.subtitle}>{'Pay bills, earn rewards & manage\nall your cards in one place.'}</Text>

          {/* Full-width floating credit card mockup */}
          <Animated.View
            style={[
              styles.cardWrapper,
              { transform: [{ translateY: floatAnim }] },
            ]}
          >
            <LinearGradient
              colors={['#8B5CF6', '#6D28D9', '#4C1D95']}
              style={styles.card}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {/* Top row: logo + wifi */}
              <View style={styles.cardTopRow}>
                <View style={styles.cardLogoOuter}>
                  <View style={styles.cardLogoInner} />
                </View>
                <CikkaIcon name="Wifi" color="rgba(255,255,255,0.75)" size={22} />
              </View>

              {/* Card number */}
              <View style={styles.cardNumWrap}>
                <Text style={styles.cardNumLabel}>CREDIT CARD NUMBER</Text>
                <Text style={styles.cardNum}>4321  2134  1167  9876</Text>
              </View>

              {/* Bottom row */}
              <View style={styles.cardBottomRow}>
                <View>
                  <Text style={styles.cardMeta}>CARD HOLDER</Text>
                  <Text style={styles.cardMetaVal}>SUJAL P</Text>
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
          </Animated.View>
        </View>

        {/* ── BOTTOM FORM SHEET (Animated Slide Upward with Keyboard) ── */}
        <Animated.View
          style={[
            styles.animatedSheetWrap,
            { transform: [{ translateY: keyboardSlideAnim }] },
          ]}
        >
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
                    setToastMsg('Please enter a valid 10-digit mobile number.');
                    setToastVisible(true);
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
        </Animated.View>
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
  container: { flex: 1, backgroundColor: '#5121A1' },
  scroll: { flexGrow: 1, flexDirection: 'column', paddingBottom: 20 },

  /* Upper */
  upperSection: {
    paddingHorizontal: 24, paddingTop: 48, paddingBottom: 28, flexShrink: 0,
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
    fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 20, marginBottom: 20,
  },

  /* Floating Card Wrapper & Card */
  cardWrapper: {
    marginVertical: 8,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.55,
    shadowRadius: 28,
    elevation: 15,
  },
  card: {
    borderRadius: 24,
    paddingHorizontal: 26,
    paddingTop: 24,
    paddingBottom: 22,
    minHeight: 205,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  cardTopRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 22,
  },
  cardLogoOuter: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4,
  },
  cardLogoInner: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#7C3AED' },
  cardNumWrap: { marginBottom: 18 },
  cardNumLabel: {
    fontSize: 11, color: 'rgba(255,255,255,0.55)',
    letterSpacing: 0.8, marginBottom: 6, textTransform: 'uppercase', fontWeight: '600',
  },
  cardNum: { fontSize: 20, fontWeight: '800', color: '#fff', letterSpacing: 3.5 },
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

  /* Sheet & Animated Wrapper */
  animatedSheetWrap: {
    flex: 1,
    marginBottom: -350,
  },
  sheet: {
    flex: 1, minHeight: 500,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 26, paddingTop: 20, paddingBottom: 380,
  },
  dragHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'center', marginBottom: 22,
  },
  sheetTitle: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 10 },
  sheetSub: { fontSize: 15, color: 'rgba(255,255,255,0.5)', marginBottom: 28 },
  inputLabel: {
    fontSize: 12, fontWeight: '700',
    color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#151515',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18, height: 60, marginBottom: 24, overflow: 'hidden',
  },
  countryCode: {
    height: '100%', justifyContent: 'center', paddingHorizontal: 18,
    borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.06)',
  },
  countryCodeText: { color: '#A78BFA', fontWeight: '600', fontSize: 17 },
  textInput: {
    flex: 1, height: '100%', color: '#fff',
    fontSize: 17, fontWeight: '500', paddingHorizontal: 18, letterSpacing: 1,
  },
  consentRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 14, marginBottom: 28,
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  checkboxChecked: { backgroundColor: 'rgba(124,58,237,0.8)' },
  consentText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 20 },
  ctaWrap: { marginTop: 20 },
  continueBtn: {
    width: '100%', height: 60, borderRadius: 18, backgroundColor: '#6366F1',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, marginBottom: 18,
    shadowColor: '#6366F1', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8,
  },
  continueBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  arrowIcon: { fontSize: 24, color: '#fff', lineHeight: 24 },
  footerText: { fontSize: 12, color: 'rgba(255,255,255,0.35)', textAlign: 'center' },
  footerLink: { color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline' },
});
