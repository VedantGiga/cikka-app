import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Animated, Platform } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import Reanimated from 'react-native-reanimated';
import BrandVoucherShareModal from '@/components/rewards/BrandVoucherShareModal';
import { setAndroidNavBarDark, setAndroidNavBarLight } from '@/utils/navigationBar';

import { hitSlopFor } from '@/constants/touch';

export interface CouponSuccessScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function CouponSuccessScreen({ onNavigate, onBack, data }: CouponSuccessScreenProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const mrpValue = parseInt(data?.mrpValue || '1000', 10);
  
  const [modalType, setModalType] = useState<'none' | 'redeem' | 'terms'>('none');
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isClosingModal, setIsClosingModal] = useState(false);
  const slideAnim = useState(() => new Animated.Value(height))[0];
  const fadeAnim = useState(() => new Animated.Value(0))[0];

  const waveAnim = useState(() => new Animated.Value(0))[0];
  const enterAnims = useState(() => [...Array(5)].map(() => new Animated.Value(0)))[0];

  useEffect(() => {
    setAndroidNavBarLight();
    return () => {
      setAndroidNavBarDark();
    };
  }, []);

  useEffect(() => {
    // Looping wave pulse animation
    Animated.loop(
      Animated.timing(waveAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();

    // Entrance animations
    Animated.stagger(100, enterAnims.map(anim => 
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      })
    )).start();
  }, []);

  const openModal = (type: 'redeem' | 'terms') => {
    setIsClosingModal(false);
    setModalType(type);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 11, useNativeDriver: true }),
    ]).start();
  };

  const closeModal = () => {
    setIsClosingModal(true);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: height, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setModalType('none');
      setIsClosingModal(false);
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1D1236', '#0E0918', '#08050E']} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, Platform.OS === 'android' ? 44 : 32) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        
        {/* TOP CLOSE BUTTON */}
        <View style={styles.topBar}>
          <View style={{ flex: 1 }} />
          <TouchableOpacity accessibilityLabel="Go back" hitSlop={hitSlopFor(28)}
            style={styles.closeBtn}
            onPress={() => {
              if (onNavigate) {
                onNavigate('rewards');
              } else if (onBack) {
                onBack();
              }
            }}
            activeOpacity={0.7}
          >
            <CikkaIcon name="X" size={14} color="#A1A1AA" />
          </TouchableOpacity>
        </View>

        {/* SUCCESS ICON HEADER WITH CONTINUOUS PULSING CIRCULAR WAVE */}
        <Animated.View style={[styles.successHeader, {
          opacity: enterAnims[0],
          transform: [{ translateY: enterAnims[0].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }]
        }]}>
          <View style={styles.iconWaveWrapper}>
            <Animated.View style={[styles.successIconWaveOuter3, {
              transform: [{
                scale: waveAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] })
              }],
              opacity: waveAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.7, 0.1] })
            }]} />

            <Animated.View style={[styles.successIconWaveOuter2, {
              transform: [{
                scale: waveAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] })
              }],
              opacity: waveAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.5, 0.9, 0.3] })
            }]} />

            <Animated.View style={[styles.successIconWaveOuter1, {
              transform: [{
                scale: waveAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] })
              }],
              opacity: waveAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.7, 1, 0.5] })
            }]} />

            <View style={styles.successIconInner}>
              <CikkaIcon name="Check" size={24} color="#fff" />
            </View>
          </View>
          
          <Text style={styles.successSubTitle}>CARD SUCCESSFULLY GENERATED</Text>
          <Text style={styles.successTitle}>Your card is ready to use</Text>
          <Text style={styles.successDate}>25 August 2026 at 2:07 am</Text>
        </Animated.View>

        {/* OUTER CARD CONTAINER */}
        <Reanimated.View {...({ sharedTransitionTag: "couponCard" } as any)} style={styles.outerCardContainer}>
          
          {/* INNER GIFT CARD */}
          <LinearGradient
            colors={['#1A132E', '#0F0A1B']}
            start={{x: 0, y: 0}} end={{x: 1, y: 1}}
            style={styles.innerGiftCard}
          >
            <View style={styles.iconCircle}>
              <CikkaIcon name="Watch" size={28} color="#10B981" />
            </View>
            <Text style={styles.giftCardText}>GIFT CARD WORTH</Text>
            <Text style={styles.priceText}>₹{mrpValue.toLocaleString()}</Text>
          </LinearGradient>
          
          {/* CARD NO. & PIN BOX */}
          <View style={styles.detailsBox}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Card no.</Text>
              <View style={styles.detailValRow}>
                <Text style={styles.detailValText}>9000000332304506</Text>
                <CikkaIcon name="Copy" size={14} color="#8E8A9F" />
              </View>
            </View>
            
            <View style={styles.detailDivider} />
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PIN</Text>
              <View style={styles.detailValRow}>
                <Text style={styles.detailValText}>110891</Text>
                <CikkaIcon name="Copy" size={14} color="#8E8A9F" />
              </View>
            </View>
          </View>

          {/* SHARE BUTTON */}
          <TouchableOpacity
            style={styles.shareBtnWrap}
            activeOpacity={0.7}
            onPress={() => setIsShareModalOpen(true)}
          >
            <CikkaIcon name="Share2" size={16} color="#fff" />
            <Text style={styles.shareBtnText}>Share</Text>
          </TouchableOpacity>

        </Reanimated.View>

        {/* INFO BOXES */}
        <Animated.View style={[styles.infoRow, {
          opacity: enterAnims[2],
          transform: [{ translateY: enterAnims[2].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }]
        }]}>
          <View style={styles.infoBox}>
            <CikkaIcon name="Smartphone" size={20} color="#8B5CF6" />
            <Text style={styles.infoLabel}>REDEEM</Text>
            <Text style={styles.infoValue}>Online</Text>
          </View>
          <View style={styles.infoBox}>
            <CikkaIcon name="Calendar" size={20} color="#8B5CF6" />
            <Text style={styles.infoLabel}>EXPIRY</Text>
            <Text style={styles.infoValue}>
              {(() => {
                const raw = data?.validTill;
                if (raw && !/never|no\s*expiry|na$|n\/a/i.test(String(raw).trim())) {
                  const d = new Date(raw);
                  return Number.isNaN(d.getTime())
                    ? String(raw)
                    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
                }
                const m = data?.voucherExpiryInMonths;
                return typeof m === 'number' && m > 0 ? `${m} ${m === 1 ? 'Month' : 'Months'}` : 'Never Expires';
              })()}
            </Text>
          </View>
          <View style={styles.infoBox}>
            <CikkaIcon name="RefreshCw" size={20} color="#8B5CF6" />
            <Text style={styles.infoLabel}>USAGE</Text>
            <Text style={styles.infoValue}>Multiple times</Text>
          </View>
        </Animated.View>

        {/* BOTTOM LINKS */}
        <Animated.View style={[styles.linksContainer, {
          opacity: enterAnims[3],
          transform: [{ translateY: enterAnims[3].interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }]
        }]}>
          <TouchableOpacity style={styles.linkRow} onPress={() => openModal('redeem')} activeOpacity={0.7}>
            <View style={styles.linkIconWrap}>
              <CikkaIcon name="HelpCircle" size={16} color="#A78BFA" />
            </View>
            <Text style={styles.linkText}>How to redeem</Text>
            <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
          </TouchableOpacity>
          
          <View style={styles.linkDivider} />
          
          <TouchableOpacity style={styles.linkRow} onPress={() => openModal('terms')} activeOpacity={0.7}>
            <View style={styles.linkIconWrap}>
              <CikkaIcon name="FileText" size={16} color="#A78BFA" />
            </View>
            <Text style={styles.linkText}>Terms & conditions</Text>
            <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
          </TouchableOpacity>
          
          <View style={styles.linkDivider} />
          
          <TouchableOpacity style={styles.linkRow} onPress={() => onNavigate?.('help-support')} activeOpacity={0.7}>
            <View style={styles.linkIconWrap}>
              <CikkaIcon name="MessageSquare" size={16} color="#A78BFA" />
            </View>
            <Text style={styles.linkText}>Contact support</Text>
            <CikkaIcon name="ChevronRight" size={16} color="rgba(255,255,255,0.4)" />
          </TouchableOpacity>
          
          <View style={styles.linkDivider} />
        </Animated.View>
        
      </ScrollView>

      {/* BLURRED MODALS */}
      <Modal visible={modalType !== 'none'} transparent animationType="none" onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <CikkaBlurBackdrop
            opacityAnim={fadeAnim}
            isClosing={isClosingModal}
            onPress={closeModal}
          />
          
          <Animated.View style={[{ transform: [{ translateY: slideAnim }] }]}>
            {modalType === 'redeem' && (
              <LinearGradient
                colors={['#201738', '#110C1E']}
                start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                style={[styles.bottomSheet, { paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 28) }]}
              >
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>How to redeem</Text>
                  <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(28)} style={styles.modalCloseBtn} onPress={closeModal}>
                    <CikkaIcon name="X" size={16} color="#A1A1AA" />
                  </TouchableOpacity>
                </View>
                <View style={styles.stepRow}>
                  <Text style={styles.stepNum}>1</Text>
                  <Text style={styles.stepText}>
                    Go to the brand's android/iOS app or website. Enter the mobile number and proceed with OTP verification.
                  </Text>
                </View>
                <View style={styles.stepRow}>
                  <Text style={styles.stepNum}>2</Text>
                  <Text style={styles.stepText}>
                    Select the product and add it to the cart. Select proceed to pay.
                  </Text>
                </View>
                <View style={styles.stepRow}>
                  <Text style={styles.stepNum}>3</Text>
                  <Text style={styles.stepText}>
                    All vouchers linked to your mobile number will be visible. You can click on redeem button to redeem the gift card. After the redemption the gift card amount will be added to the brand's wallet.
                  </Text>
                </View>
              </LinearGradient>
            )}

            {modalType === 'terms' && (
              <LinearGradient
                colors={['#201738', '#110C1E']}
                start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                style={[styles.bottomSheet, { paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 28) }]}
              >
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>Terms & conditions</Text>
                  <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(28)} style={styles.modalCloseBtn} onPress={closeModal}>
                    <CikkaIcon name="X" size={16} color="#A1A1AA" />
                  </TouchableOpacity>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.bulletText}>No expiry date — redeemable anytime on the brand's iOS/Android app or website.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.bulletText}>Multiple gift cards cannot be clubbed in one order and the user needs to add the Gift Card to their User Account.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.bulletText}>The Gift Card can be redeemed multiple times until the value of the Gift Card is exhausted.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.bulletText}>If the value of the service exceeds the value of the Gift Card, the difference must be paid by the user through other available payment modes.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.bulletText}>Issued by Pinelabs</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.bulletText}>Gift cards, once purchased, cannot be cancelled or refunded.</Text>
                </View>
              </LinearGradient>
            )}
          </Animated.View>
        </View>
      </Modal>

      {/* BRAND VOUCHER SHARE MODAL */}
      <BrandVoucherShareModal
        visible={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        brand={
          data?.brand || {
            id: data?.brandId || 'c1',
            title: data?.brandName || data?.title || 'Gift Card',
            logoUrl: data?.brandLogo || data?.logoUrl || data?.image,
          }
        }
        voucher={{
          amount: mrpValue,
          cardNumber: data?.cardNumber || '9000000332304506',
          cardPin: data?.pin || '110891',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#08050E' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 60 },
  
  topBar: { flexDirection: 'row', marginBottom: 8 },
  closeBtn: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },

  successHeader: { alignItems: 'center', marginBottom: 28 },

  // CONTINUOUS PULSING CIRCULAR WAVE RINGS
  iconWaveWrapper: {
    width: 104, height: 104, alignItems: 'center', justifyContent: 'center',
    marginBottom: 20, position: 'relative',
  },
  successIconWaveOuter3: {
    position: 'absolute',
    width: 104, height: 104, borderRadius: 52,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  successIconWaveOuter2: {
    position: 'absolute',
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  successIconWaveOuter1: {
    position: 'absolute',
    width: 66, height: 66, borderRadius: 33,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  successIconInner: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#10B981',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#10B981', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 16,
  },

  successSubTitle: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.5)', letterSpacing: 0.8, marginBottom: 8 },
  successTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 6 },
  successDate: { fontSize: 13, color: 'rgba(255,255,255,0.45)', fontWeight: '500' },

  // EXACT CARD STRUCTURE MATCHING SCREENSHOT
  outerCardContainer: {
    backgroundColor: '#120D20',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
    padding: 16,
    marginBottom: 20,
  },
  innerGiftCard: {
    borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(139, 92, 246, 0.15)',
    paddingVertical: 26, paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 14,
  },
  iconCircle: {
    width: 54, height: 54, borderRadius: 27,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
    borderWidth: 1, borderColor: 'rgba(124, 58, 237, 0.25)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  giftCardText: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.5)', letterSpacing: 1.2, marginBottom: 6 },
  priceText: { fontSize: 36, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  
  detailsBox: {
    backgroundColor: '#19132A',
    borderRadius: 16,
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 16, paddingVertical: 8,
    marginBottom: 14,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  detailLabel: { fontSize: 14, color: '#8E8A9F', fontWeight: '500' },
  detailValRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailValText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  detailDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.04)' },

  shareBtnWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 4 },
  shareBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  // INFO ROW & LINKS
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  infoBox: {
    width: '31%', backgroundColor: '#120D20',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16, paddingVertical: 18, alignItems: 'center',
  },
  infoLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.45)', marginTop: 12, marginBottom: 4, letterSpacing: 0.5 },
  infoValue: { fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center' },

  linksContainer: {
    backgroundColor: 'transparent',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  linkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  linkIconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  linkText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#fff' },
  linkDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)' },

  // MODAL STYLES
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'transparent' },
  modalBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 8, 20, 0.32)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(5px)',
      WebkitBackdropFilter: 'blur(5px)',
    } as any) : {}),
  },
  
  bottomSheet: {
    backgroundColor: '#161124', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 24, paddingTop: 24, paddingBottom: 48,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  modalCloseBtn: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#2A2534',
    alignItems: 'center', justifyContent: 'center',
  },
  stepRow: { flexDirection: 'row', marginBottom: 18, paddingRight: 10 },
  stepNum: { fontSize: 15, fontWeight: '800', color: 'rgba(255,255,255,0.4)', width: 24, lineHeight: 22 },
  stepText: { flex: 1, fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 22, fontWeight: '500' },
  bulletRow: { flexDirection: 'row', marginBottom: 16, paddingRight: 10 },
  bullet: { fontSize: 16, color: 'rgba(255,255,255,0.4)', width: 20, lineHeight: 22 },
  bulletText: { flex: 1, fontSize: 14, color: 'rgba(255,255,255,0.85)', lineHeight: 22, fontWeight: '500' },
});
