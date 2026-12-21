import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon } from '../CikkaComponents';
import CikkaBlurBackdrop from './CikkaBlurBackdrop';


export interface LegalTermsModalProps {
  visible: boolean;
  initialTab?: 'terms' | 'privacy';
  onClose: () => void;
}

export const LegalTermsModal: React.FC<LegalTermsModalProps> = ({
  visible,
  initialTab = 'terms',
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const [modalMounted, setModalMounted] = useState(visible);
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>(initialTab);
  const [isClosing, setIsClosing] = useState(false);
  const [segmentWidth, setSegmentWidth] = useState(Math.max(SCREEN_WIDTH - 48, 260));
  const [legalContentWidth, setLegalContentWidth] = useState(Math.max(SCREEN_WIDTH - 48, 260));

  const termsScrollRef = useRef<ScrollView>(null);
  const privacyScrollRef = useRef<ScrollView>(null);

  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT || 800)).current;
  const tabAnim = useRef(new Animated.Value(initialTab === 'privacy' ? 1 : 0)).current;
  const sheetAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const tabAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const isClosingRef = useRef(false);
  const activeTabRef = useRef<'terms' | 'privacy'>(activeTab);
  activeTabRef.current = activeTab;
  const legalContentWidthRef = useRef(legalContentWidth);
  legalContentWidthRef.current = legalContentWidth;

  const pagerPanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        !isClosingRef.current &&
        Math.abs(g.dx) > 10 &&
        Math.abs(g.dx) > Math.abs(g.dy) * 1.25,
      onPanResponderGrant: () => {
        tabAnimRef.current?.stop();
      },
      onPanResponderMove: (_, g) => {
        const base = activeTabRef.current === 'privacy' ? 1 : 0;
        const w = Math.max(1, legalContentWidthRef.current);
        const nextVal = Math.max(0, Math.min(1, base - g.dx / w));
        tabAnim.setValue(nextVal);
      },
      onPanResponderRelease: (_, g) => {
        const w = Math.max(1, legalContentWidthRef.current);
        const current = activeTabRef.current;
        let target: 'terms' | 'privacy' = current;
        if (current === 'terms' && (g.dx < -Math.min(48, w * 0.16) || g.vx < -0.35)) {
          target = 'privacy';
        } else if (current === 'privacy' && (g.dx > Math.min(48, w * 0.16) || g.vx > 0.35)) {
          target = 'terms';
        }
        setActiveTab(target);
        tabAnimRef.current?.stop();
        tabAnimRef.current = Animated.spring(tabAnim, {
          toValue: target === 'privacy' ? 1 : 0,
          damping: 24,
          mass: 0.72,
          stiffness: 260,
          useNativeDriver: true,
        });
        tabAnimRef.current.start();
      },
      onPanResponderTerminate: () => {
        const target = activeTabRef.current;
        tabAnimRef.current?.stop();
        tabAnimRef.current = Animated.spring(tabAnim, {
          toValue: target === 'privacy' ? 1 : 0,
          damping: 24,
          mass: 0.72,
          stiffness: 260,
          useNativeDriver: true,
        });
        tabAnimRef.current.start();
      },
    })
  ).current;

  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();
      sheetAnimRef.current?.stop();
      tabAnimRef.current?.stop();
      isClosingRef.current = false;
      setIsClosing(false);
      setActiveTab(initialTab);

      backdropAnim.setValue(0);
      sheetAnim.setValue(SCREEN_HEIGHT || 800);
      tabAnim.setValue(initialTab === 'privacy' ? 1 : 0);
      setModalMounted(true);

      requestAnimationFrame(() => {
        termsScrollRef.current?.scrollTo({ y: 0, animated: false });
        privacyScrollRef.current?.scrollTo({ y: 0, animated: false });

        sheetAnimRef.current = Animated.parallel([
          Animated.timing(backdropAnim, {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.spring(sheetAnim, {
            toValue: 0,
            damping: 26,
            mass: 0.78,
            stiffness: 270,
            useNativeDriver: true,
          }),
        ]);
        sheetAnimRef.current.start();
      });
    } else if (modalMounted && !isClosingRef.current) {
      handleClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialTab]);

  const switchLegalTab = (type: 'terms' | 'privacy') => {
    if (type === activeTab || isClosingRef.current) return;
    setActiveTab(type);
    tabAnimRef.current?.stop();
    tabAnimRef.current = Animated.spring(tabAnim, {
      toValue: type === 'privacy' ? 1 : 0,
      damping: 24,
      mass: 0.72,
      stiffness: 260,
      useNativeDriver: true,
    });
    tabAnimRef.current.start();
  };

  const handleClose = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    sheetAnimRef.current?.stop();

    sheetAnimRef.current = Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(sheetAnim, {
        toValue: SCREEN_HEIGHT || 800,
        duration: 200,
        easing: Easing.bezier(0.32, 0, 0.67, 0),
        useNativeDriver: true,
      }),
    ]);
    sheetAnimRef.current.start(() => {
      setModalMounted(false);
      setIsClosing(false);
      isClosingRef.current = false;
      onClose();
    });
  };

  return (
    <Modal
      visible={modalMounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <CikkaBlurBackdrop
          inModal
          opacityAnim={backdropAnim}
          isClosing={isClosing}
          darkness="rgba(8, 6, 16, 0.56)"
          blurIntensity={16}
          onPress={handleClose}
        />

        <Animated.View
          style={[
            styles.modalSheet,
            {
              paddingBottom: Math.max(insets.bottom + 18, Platform.OS === 'android' ? 36 : 28),
              transform: [{ translateY: sheetAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
            locations={[0, 0.2, 0.42, 0.72]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />
          {/* Top Sheet Drag Indicator Pill */}
          <View style={styles.modalDragHandle} />

          {/* Segmented Switcher Pill with Smooth Sliding Indicator */}
          <View
            style={styles.legalSegmentWrap}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0) setSegmentWidth(w);
            }}
          >
            {segmentWidth > 8 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.legalSegmentActivePill,
                  {
                    width: (segmentWidth - 8) / 2,
                    transform: [
                      {
                        translateX: tabAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, (segmentWidth - 8) / 2],
                        }),
                      },
                    ],
                  },
                ]}
              />
            )}
            <TouchableOpacity
              style={styles.legalSegmentBtn}
              onPress={() => switchLegalTab('terms')}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.legalSegmentText,
                  activeTab === 'terms' && styles.legalSegmentTextActive,
                ]}
              >
                Terms of Service
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.legalSegmentBtn}
              onPress={() => switchLegalTab('privacy')}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.legalSegmentText,
                  activeTab === 'privacy' && styles.legalSegmentTextActive,
                ]}
              >
                Privacy Policy
              </Text>
            </TouchableOpacity>
          </View>

          {/* Modal Header (Constant height across both tabs to prevent layout jumps) */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.modalTitle}>
                {activeTab === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
              </Text>
              <Text style={styles.modalSubtitle} numberOfLines={1}>
                {activeTab === 'terms'
                  ? 'Cikka User Agreement & Platform Rules'
                  : 'How Cikka Collects & Protects Your Data'}
              </Text>
            </View>
            <TouchableOpacity accessibilityLabel="Close"
              onPress={handleClose}
              style={styles.modalCloseBtn}
              activeOpacity={0.75}
            >
              <CikkaIcon name="X" size={16} color="#334155" />
            </TouchableOpacity>
          </View>

          {/* Pre-mounted 2-Pane Sliding Pager for Glitch-Free Tab Switching & Horizontal Swipe */}
          <View
            style={styles.legalPagerViewport}
            {...pagerPanResponder.panHandlers}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0 && Math.abs(w - legalContentWidth) > 1) {
                setLegalContentWidth(w);
              }
            }}
          >
            <Animated.View
              style={[
                styles.legalPagerTrack,
                {
                  width: legalContentWidth * 2,
                  transform: [
                    {
                      translateX: tabAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -legalContentWidth],
                      }),
                    },
                  ],
                },
              ]}
            >
              <ScrollView
                ref={termsScrollRef}
                style={[styles.legalScroll, { width: legalContentWidth }]}
                contentContainerStyle={{ paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                {/* ── TERMS OF SERVICE ── */}
                <View style={styles.legalContentBody}>
                  <Text style={styles.legalDateBadge}>Last Updated: 31st March 2026</Text>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>1. Acceptance of Terms</Text>
                    <Text style={styles.modalText}>
                      By accessing or using Cikka, you agree to these Terms of Service.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>2. Eligibility</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>You must be at least 18 years old</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>You must provide accurate and complete information</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>3. Nature of Service</Text>
                    <Text style={[styles.modalText, { marginBottom: 6 }]}>
                      Cikka is a technology platform that facilitates:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Bill payments</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Financial transactions via UPI</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Rewards and benefits</Text>
                    </View>
                    <Text style={[styles.modalText, { marginTop: 6, fontFamily: 'Inter_500Medium', color: '#111827' }]}>
                      Cikka is not a bank, NBFC, or payment system operator.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>4. Payment Processing</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Payments are executed via UPI and third-party infrastructure providers</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Cikka acts as a facilitator only</Text>
                    </View>
                    <Text style={[styles.modalText, { marginTop: 6, marginBottom: 4 }]}>
                      We are not responsible for failures or delays caused by:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Banks</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>UPI networks</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Billers</Text>
                    </View>
                    <Text style={[styles.modalText, { marginTop: 6 }]}>
                      Users are responsible for verifying payment details before confirmation.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>5. Rewards (CI Points)</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>CI Points are not cash and have no fixed monetary value</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Value may vary and change at any time</Text>
                    </View>
                    <Text style={[styles.modalText, { marginTop: 6, marginBottom: 4 }]}>
                      Cikka may:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Modify reward rates</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Introduce limits or caps</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Expire or revoke points</Text>
                    </View>
                    <Text style={[styles.modalText, { marginTop: 6, marginBottom: 4 }]}>
                      Rewards may be withheld in cases of:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Fraud</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Abuse</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Suspicious activity</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>6. Refunds &amp; Cancellations</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Cikka handles refund requests for transactions initiated through the platform</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Refund approval is subject to verification</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Refunds are typically processed within 5-10 business days</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Certain transactions may not be eligible for refunds</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>7. User Responsibilities</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      You agree not to:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Use Cikka for illegal activities</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Attempt to exploit rewards or system vulnerabilities</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Provide false or misleading information</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>8. Account Suspension</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      Cikka may suspend or terminate accounts for:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Policy violations</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Fraudulent activity</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Legal or regulatory reasons</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>9. Limitation of Liability</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      Cikka is not liable for:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Indirect or consequential losses</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Payment delays or failures from external systems</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Changes in rewards value</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>10. Intellectual Property</Text>
                    <Text style={styles.modalText}>
                      All content, branding, and technology belong to Cikka and may not be used without permission.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>11. Modifications to Terms</Text>
                    <Text style={styles.modalText}>
                      We may update these Terms at any time. Continued use of the platform constitutes acceptance.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>12. Dispute Resolution</Text>
                    <Text style={styles.modalText}>
                      In case of disputes, users must contact Cikka support. Cikka will review and resolve issues at its discretion, subject to applicable laws.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>13. Governing Law</Text>
                    <Text style={styles.modalText}>
                      These Terms are governed by the laws of India.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>14. Contact</Text>
                    <Text style={[styles.modalText, { marginBottom: 6 }]}>
                      Email Support:
                    </Text>
                    <View style={styles.legalContactBox}>
                      <CikkaIcon name="Mail" size={16} color="#7C3AED" />
                      <Text style={styles.legalContactEmail}>support@cikka.club</Text>
                    </View>
                  </View>
                </View>
              </ScrollView>

              <ScrollView
                ref={privacyScrollRef}
                style={[styles.legalScroll, { width: legalContentWidth }]}
                contentContainerStyle={{ paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                {/* ── PRIVACY POLICY ── */}
                <View style={styles.legalContentBody}>
                  <Text style={styles.legalDateBadge}>Last Updated: 31st March 2026</Text>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>1. Overview</Text>
                    <Text style={[styles.modalText, { marginBottom: 6 }]}>
                      Cikka (“we”, “our”, “us”) is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our platform.
                    </Text>
                    <Text style={[styles.modalText, { fontFamily: 'Inter_500Medium', color: '#111827' }]}>
                      By using Cikka, you agree to the terms of this Privacy Policy.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>2. Information We Collect</Text>
                    <Text style={styles.legalSubTitle}>a. Personal Information</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Name</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Mobile number</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Email address</Text>
                    </View>

                    <Text style={styles.legalSubTitle}>b. Transaction Data</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Bill payment details</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Transaction amounts</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Payment status</Text>
                    </View>

                    <Text style={styles.legalSubTitle}>c. Device &amp; Usage Data</Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>IP address</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Device type</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>App/browser activity</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>3. Payment Information</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      Cikka does not store sensitive financial information such as:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Full card numbers</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>CVV</Text>
                    </View>
                    <Text style={[styles.modalText, { marginTop: 6 }]}>
                      All payments are processed via secure third-party payment infrastructure and UPI networks.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>4. How We Use Your Information</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      We use your data to:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Enable bill payments and transactions</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Process and manage CI Points and rewards</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Provide customer support</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Improve product experience</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Detect and prevent fraud</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>5. Data Sharing</Text>
                    <Text style={[styles.modalText, { marginBottom: 6, fontFamily: 'Inter_600SemiBold', color: '#111827' }]}>
                      We do not sell your personal data.
                    </Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      We may share information with:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Payment and infrastructure partners</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Bill payment systems (e.g., BBPS)</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Service providers (hosting, analytics)</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Legal authorities when required</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>6. Data Security</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      We implement industry-standard measures including:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Encrypted data transmission</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Secure infrastructure</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Access control mechanisms</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>7. Data Retention</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      We retain data only as long as necessary for:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Service delivery</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Legal and regulatory compliance</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>8. Your Rights</Text>
                    <Text style={[styles.modalText, { marginBottom: 4 }]}>
                      You may:
                    </Text>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Request access to your data</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Request account deletion</Text>
                    </View>
                    <View style={styles.legalBulletRow}>
                      <Text style={styles.legalBulletDot}>•</Text>
                      <Text style={styles.legalBulletText}>Opt out of non-essential communication</Text>
                    </View>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>9. Third-Party Services</Text>
                    <Text style={styles.modalText}>
                      Cikka may integrate with third-party services. We are not responsible for their privacy practices.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>10. Updates to This Policy</Text>
                    <Text style={styles.modalText}>
                      We may update this policy periodically. Continued use of Cikka means acceptance of updates.
                    </Text>
                  </View>

                  <View style={styles.legalSection}>
                    <Text style={styles.legalSectionTitle}>11. Contact Us</Text>
                    <Text style={[styles.modalText, { marginBottom: 6 }]}>
                      Email Support:
                    </Text>
                    <View style={styles.legalContactBox}>
                      <CikkaIcon name="Mail" size={16} color="#7C3AED" />
                      <Text style={styles.legalContactEmail}>support@cikka.club</Text>
                    </View>
                  </View>
                </View>
              </ScrollView>
            </Animated.View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#F3F3F6',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    height: '84%',
    maxHeight: 720,
    borderWidth: 0,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 20,
  },
  legalPagerViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  legalPagerTrack: {
    flex: 1,
    flexDirection: 'row',
  },
  legalScroll: {
    flexGrow: 0,
    height: '100%',
  },
  modalDragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  legalSegmentWrap: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    borderRadius: 11,
    padding: 4,
    marginBottom: 16,
  },
  legalSegmentActivePill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  legalSegmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    zIndex: 1,
  },
  legalSegmentText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#475569',
  },
  legalSegmentTextActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0F172A',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15, 23, 42, 0.08)',
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    color: '#0F172A',
    letterSpacing: -0.35,
  },
  modalSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#475569',
    marginTop: 2,
  },
  legalContentBody: {
    paddingTop: 2,
  },
  legalSection: {
    paddingBottom: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(15, 23, 42, 0.07)',
  },
  legalSectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    color: '#0F172A',
    letterSpacing: -0.15,
    marginBottom: 6,
  },
  legalDateBadge: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#475569',
    marginBottom: 16,
  },
  legalSubTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#1E293B',
    marginTop: 10,
    marginBottom: 4,
  },
  legalBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 5,
    paddingLeft: 2,
  },
  legalBulletDot: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 21,
  },
  legalBulletText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 21,
  },
  legalContactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 8,
    marginBottom: 6,
  },
  legalContactEmail: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#0F172A',
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 21,
  },
});

export default LegalTermsModal;
