import { CikkaIcon, CikkaToastAlert } from '@/components/CikkaComponents';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Easing,
  Keyboard,
  KeyboardAvoidingView,
  Platform, ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View,
  Dimensions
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

  // Modal states and animations
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState<'terms' | 'privacy'>('terms');

  const modalFadeAnim = useRef(new Animated.Value(0)).current;
  const modalSlideAnim = useRef(new Animated.Value(1)).current;
  const modalScrollRef = useRef<ScrollView>(null);

  const openTermsModal = (tab: 'terms' | 'privacy' = 'terms') => {
    setActiveModalTab(tab);
    setShowTermsModal(true);

    Animated.parallel([
      Animated.timing(modalFadeAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(modalSlideAnim, {
        toValue: 0,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeTermsModal = () => {
    Animated.parallel([
      Animated.timing(modalFadeAnim, {
        toValue: 0,
        duration: 250,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(modalSlideAnim, {
        toValue: 1,
        duration: 300,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowTermsModal(false);
    });
  };

  const switchModalTab = (tab: 'terms' | 'privacy') => {
    setActiveModalTab(tab);
    modalScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const renderTermsContent = () => (
    <View style={styles.modalContentBody}>
      <Text style={styles.modalSubtitle}>Last Updated: 31st March 2026</Text>

      <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
      <Text style={styles.bodyText}>
        By accessing or using Cikka, you agree to these Terms of Service.
      </Text>

      <Text style={styles.sectionTitle}>2. Eligibility</Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>You must be at least 18 years old</Text>
        <Text style={styles.indentedText}>You must provide accurate and complete information</Text>
      </View>

      <Text style={styles.sectionTitle}>3. Nature of Service</Text>
      <Text style={styles.bodyText}>
        Cikka is a technology platform that facilitates:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Bill payments</Text>
        <Text style={styles.indentedText}>Financial transactions via UPI</Text>
        <Text style={styles.indentedText}>Rewards and benefits</Text>
      </View>
      <Text style={styles.calloutText}>
        Cikka is not a bank, NBFC, or payment system operator.
      </Text>

      <Text style={styles.sectionTitle}>4. Payment Processing</Text>
      <Text style={styles.bodyText}>
        Payments are executed via UPI and third-party infrastructure providers
      </Text>
      <Text style={styles.bodyText}>
        Cikka acts as a facilitator only
      </Text>
      <Text style={styles.bodyText}>
        We are not responsible for failures or delays caused by:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Banks</Text>
        <Text style={styles.indentedText}>UPI networks</Text>
        <Text style={styles.indentedText}>Billers</Text>
      </View>
      <Text style={styles.bodyText}>
        Users are responsible for verifying payment details before confirmation.
      </Text>

      <Text style={styles.sectionTitle}>5. Rewards (CI Points)</Text>
      <Text style={styles.bodyText}>
        CI Points are not cash and have no fixed monetary value
      </Text>
      <Text style={styles.bodyText}>
        Value may vary and change at any time
      </Text>
      <Text style={styles.bodyText}>
        Cikka may:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Modify reward rates</Text>
        <Text style={styles.indentedText}>Introduce limits or caps</Text>
        <Text style={styles.indentedText}>Expire or revoke points</Text>
      </View>
      <Text style={styles.bodyText}>
        Rewards may be withheld in cases of:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Fraud</Text>
        <Text style={styles.indentedText}>Abuse</Text>
        <Text style={styles.indentedText}>Suspicious activity</Text>
      </View>

      <Text style={styles.sectionTitle}>6. Refunds & Cancellations</Text>
      <Text style={styles.bodyText}>
        Cikka handles refund requests for transactions initiated through the platform
      </Text>
      <Text style={styles.bodyText}>
        Refund approval is subject to verification
      </Text>
      <Text style={styles.bodyText}>
        Refunds are typically processed within 5-10 business days
      </Text>
      <Text style={styles.bodyText}>
        Certain transactions may not be eligible for refunds
      </Text>

      <Text style={styles.sectionTitle}>7. User Responsibilities</Text>
      <Text style={styles.bodyText}>
        You agree not to:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Use Cikka for illegal activities</Text>
        <Text style={styles.indentedText}>Attempt to exploit rewards or system vulnerabilities</Text>
        <Text style={styles.indentedText}>Provide false or misleading information</Text>
      </View>

      <Text style={styles.sectionTitle}>8. Account Suspension</Text>
      <Text style={styles.bodyText}>
        Cikka may suspend or terminate accounts for:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Policy violations</Text>
        <Text style={styles.indentedText}>Fraudulent activity</Text>
        <Text style={styles.indentedText}>Legal or regulatory reasons</Text>
      </View>

      <Text style={styles.sectionTitle}>9. Limitation of Liability</Text>
      <Text style={styles.bodyText}>
        Cikka is not liable for:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Indirect or consequential losses</Text>
        <Text style={styles.indentedText}>Payment delays or failures from external systems</Text>
        <Text style={styles.indentedText}>Changes in rewards value</Text>
      </View>

      <Text style={styles.sectionTitle}>10. Intellectual Property</Text>
      <Text style={styles.bodyText}>
        All content, branding, and technology belong to Cikka and may not be used without permission.
      </Text>

      <Text style={styles.sectionTitle}>11. Modifications to Terms</Text>
      <Text style={styles.bodyText}>
        We may update these Terms at any time. Continued use of the platform constitutes acceptance.
      </Text>

      <Text style={styles.sectionTitle}>12. Dispute Resolution</Text>
      <Text style={styles.bodyText}>
        In case of disputes, users must contact Cikka support. Cikka will review and resolve issues at its discretion, subject to applicable laws.
      </Text>

      <Text style={styles.sectionTitle}>13. Governing Law</Text>
      <Text style={styles.bodyText}>
        These Terms are governed by the laws of India.
      </Text>

      <Text style={styles.sectionTitle}>14. Contact</Text>
      <View style={styles.contactCard}>
        <Text style={styles.contactCardLabel}>EMAIL SUPPORT</Text>
        <View style={styles.contactEmailRow}>
          <CikkaIcon name="Mail" color="#A78BFA" size={18} />
          <Text style={styles.contactEmailText}>support@cikka.club</Text>
        </View>
      </View>
    </View>
  );

  const renderPrivacyContent = () => (
    <View style={styles.modalContentBody}>
      <Text style={styles.modalSubtitle}>Last Updated: 31st March 2026</Text>

      <Text style={styles.sectionTitle}>1. Information We Collect</Text>
      <Text style={styles.bodyText}>
        We collect information you provide directly to us:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Personal details (name, email, phone number)</Text>
        <Text style={styles.indentedText}>Financial data (linked card metadata, transaction history)</Text>
        <Text style={styles.indentedText}>Device and app usage information</Text>
      </View>

      <Text style={styles.sectionTitle}>2. How We Use Information</Text>
      <Text style={styles.bodyText}>
        We use your information to:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Provide, maintain, and improve our services</Text>
        <Text style={styles.indentedText}>Process transactions and send confirmations</Text>
        <Text style={styles.indentedText}>Analyze usage trends and enhance user experience</Text>
        <Text style={styles.indentedText}>Detect, investigate, and prevent fraudulent activity</Text>
      </View>

      <Text style={styles.sectionTitle}>3. Sharing of Information</Text>
      <Text style={styles.bodyText}>
        We may share your data with:
      </Text>
      <View style={styles.indentedBlock}>
        <Text style={styles.indentedText}>Banking partners and payment gateways to process transactions</Text>
        <Text style={styles.indentedText}>Service providers operating on our behalf</Text>
        <Text style={styles.indentedText}>Law enforcement when required by legal obligation</Text>
      </View>

      <Text style={styles.sectionTitle}>4. Data Security</Text>
      <Text style={styles.bodyText}>
        We implement industry-standard security measures to protect your data, including end-to-end encryption.
      </Text>

      <Text style={styles.sectionTitle}>5. Your Rights</Text>
      <Text style={styles.bodyText}>
        You may request access to, correction, or deletion of your personal data by contacting support.
      </Text>

      <Text style={styles.sectionTitle}>6. Changes to Policy</Text>
      <Text style={styles.bodyText}>
        We may update this Policy. Continued use of Cikka constitutes agreement to the updated policy.
      </Text>

      <Text style={styles.sectionTitle}>7. Contact</Text>
      <View style={styles.contactCard}>
        <Text style={styles.contactCardLabel}>EMAIL SUPPORT</Text>
        <View style={styles.contactEmailRow}>
          <CikkaIcon name="Mail" color="#A78BFA" size={18} />
          <Text style={styles.contactEmailText}>support@cikka.club</Text>
        </View>
      </View>
    </View>
  );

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
      <LinearGradient
        colors={['#4c1d95', '#2e1065']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.upperSection}>
          {/* Subtle background glow circles */}
          <LinearGradient
            colors={['rgba(124, 58, 237, 0.18)', 'rgba(124, 58, 237, 0.05)', 'transparent']}
            locations={[0, 0.4, 0.85]}
            style={styles.bgGlowTopRight}
            start={{ x: 0.2, y: 0.2 }}
            end={{ x: 0.8, y: 0.8 }}
          />
          <LinearGradient
            colors={['rgba(79, 70, 229, 0.12)', 'rgba(79, 70, 229, 0.03)', 'transparent']}
            locations={[0, 0.4, 0.85]}
            style={styles.bgGlowBottomLeft}
            start={{ x: 0.8, y: 0.8 }}
            end={{ x: 0.2, y: 0.2 }}
          />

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
              colors={['#6d28d9', '#7c3aed', '#5b21b6']}
              style={styles.card}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {/* Background card circles */}
              <View style={styles.cardCircleTopRight} />
              <View style={styles.cardCircleBottomLeft} />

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
                <Text style={styles.footerLink} onPress={() => openTermsModal('terms')}>Terms &amp; Privacy Policy</Text>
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

      {/* Terms & Privacy Modal Overlay */}
      {showTermsModal && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {/* Smooth Fading Blurred Backdrop */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: modalFadeAnim }]}>
            <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
            <TouchableOpacity
              activeOpacity={1}
              style={styles.modalBackdrop}
              onPress={closeTermsModal}
            />
          </Animated.View>

          {/* Sheet Container */}
          <Animated.View
            style={[
              styles.modalSheet,
              {
                transform: [
                  {
                    translateY: modalSlideAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Dimensions.get('window').height],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.modalHeaderHandle} />

            {/* Header Row: Pills + Close Circle */}
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalPillsContainer}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => switchModalTab('terms')}
                  style={[
                    styles.modalPill,
                    activeModalTab === 'terms' ? styles.modalPillActive : styles.modalPillInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modalPillText,
                      activeModalTab === 'terms' ? styles.modalPillTextActive : styles.modalPillTextInactive,
                    ]}
                  >
                    Terms of Service
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => switchModalTab('privacy')}
                  style={[
                    styles.modalPill,
                    activeModalTab === 'privacy' ? styles.modalPillActive : styles.modalPillInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modalPillText,
                      activeModalTab === 'privacy' ? styles.modalPillTextActive : styles.modalPillTextInactive,
                    ]}
                  >
                    Privacy Policy
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={closeTermsModal}
                style={styles.modalCloseBtn}
              >
                <CikkaIcon name="X" color="rgba(255,255,255,0.8)" size={20} />
              </TouchableOpacity>
            </View>

            {/* Content ScrollView */}
            <ScrollView
              ref={modalScrollRef}
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {activeModalTab === 'terms' ? renderTermsContent() : renderPrivacyContent()}
            </ScrollView>
          </Animated.View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#4c1d95' },
  scroll: { flexGrow: 1, flexDirection: 'column', paddingBottom: 20 },

  /* Upper */
  upperSection: {
    paddingHorizontal: 24, paddingTop: 48, paddingBottom: 28, flexShrink: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  bgGlowTopRight: {
    position: 'absolute',
    top: -90,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  bgGlowBottomLeft: {
    position: 'absolute',
    bottom: -70,
    left: -70,
    width: 250,
    height: 250,
    borderRadius: 125,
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
    overflow: 'hidden',
  },
  cardCircleTopRight: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  cardCircleBottomLeft: {
    position: 'absolute',
    bottom: -40,
    left: -20,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(0,0,0,0.12)',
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
  },
  continueBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  arrowIcon: { fontSize: 24, color: '#fff', lineHeight: 24 },
  footerText: { fontSize: 12, color: 'rgba(255,255,255,0.35)', textAlign: 'center' },
  footerLink: { color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline' },

  /* Modal Styles */
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  modalSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '88%',
    backgroundColor: '#0F0C1B',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 24,
  },
  modalHeaderHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    marginBottom: 14,
  },
  modalPillsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  modalPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPillActive: {
    backgroundColor: '#7C3AED',
  },
  modalPillInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  modalPillText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalPillTextActive: {
    color: '#ffffff',
  },
  modalPillTextInactive: {
    color: 'rgba(255, 255, 255, 0.45)',
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 40,
  },
  modalContentBody: {
    flexDirection: 'column',
  },
  modalSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.35)',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 20,
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.65)',
    lineHeight: 22,
    marginBottom: 12,
  },
  indentedBlock: {
    paddingLeft: 16,
    marginBottom: 12,
    gap: 6,
  },
  indentedText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.65)',
    lineHeight: 22,
  },
  calloutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#A78BFA',
    lineHeight: 22,
    marginVertical: 14,
  },
  contactCard: {
    marginTop: 10,
    backgroundColor: '#090712',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.2)',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },
  contactCardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(167, 139, 250, 0.6)',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  contactEmailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactEmailText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 10,
  },
});
