import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Modal, Animated, Dimensions, TextInput
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

const { height } = Dimensions.get('window');

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);
const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

export interface RewardProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardProductScreen({ onNavigate, onBack, data }: RewardProductScreenProps) {
  let item: any = null;
  try {
    item = typeof data?.item === 'string' ? JSON.parse(data.item) : data?.item;
  } catch(e) {}

  if (!item) {
    item = {
      title: 'Helios',
      pts: '6,250',
      mrp: '₹ 1,000',
      icon: 'Watch'
    };
  }

  const [mrpValue, setMrpValue] = useState(parseInt(item.mrp?.replace(/[^0-9]/g, '') || '1000', 10));
  const [customAmount, setCustomAmount] = useState('');

  const oldPts = `${(Math.floor((mrpValue / 1000) * 7000)).toLocaleString()} CI Pts`;
  const calculatedPts = Math.floor((mrpValue / 1000) * 6250);

  const [modalType, setModalType] = useState<'none' | 'redeem' | 'terms' | 'confirm' | 'edit-value'>('none');
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Stagger entrance animations
  const enterAnims = useRef([...Array(5)].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.stagger(100, enterAnims.map(anim => 
      Animated.timing(anim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      })
    )).start();
  }, []);

  const openModal = (type: 'redeem' | 'terms' | 'confirm' | 'edit-value') => {
    setModalType(type);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 10, useNativeDriver: true })
    ]).start();
  };

  const closeModal = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: height, duration: 250, useNativeDriver: true })
    ]).start(() => setModalType('none'));
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <CikkaIcon name="ChevronLeft" size={24} color="#fff" />
          <Text style={styles.headerTitle}>{item.title}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* MAIN CARD */}
        <Reanimated.View sharedTransitionTag="couponCard">
          <AnimatedLinearGradient
            colors={['#1c162f', '#120f18']}
            start={{x: 0, y: 0}} end={{x: 0, y: 1}}
            style={[styles.mainCard, {
              opacity: enterAnims[0],
              transform: [{ translateY: enterAnims[0].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }]
            }]}
          >
            <View style={styles.iconCircle}>
              <CikkaIcon name={item.icon || 'Watch'} size={32} color="#10B981" />
            </View>
            <Text style={styles.giftCardText}>GIFT CARD WORTH</Text>
            <TouchableOpacity style={styles.priceRow} onPress={() => openModal('edit-value')} activeOpacity={0.7}>
              <Text style={styles.priceText}>₹{mrpValue.toLocaleString()}</Text>
              <CikkaIcon name="Edit2" size={16} color="#9CA3AF" style={{marginTop: 6}} />
            </TouchableOpacity>
          </AnimatedLinearGradient>
        </Reanimated.View>

        {/* POINTS INFO */}
        <Animated.View style={[styles.ptsContainer, {
          opacity: enterAnims[1],
          transform: [{ translateY: enterAnims[1].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }]
        }]}>
          <View style={styles.ptsRow}>
            <Text style={styles.oldPtsText}>{oldPts}</Text>
            <Text style={styles.newPtsText}>{calculatedPts.toLocaleString()} CI Pts</Text>
          </View>
          <Text style={styles.offerText}>SPECIALLY OFFERED FOR YOU!</Text>
        </Animated.View>

        {/* REDEEM BUTTON */}
        <AnimatedTouchableOpacity 
          style={[styles.redeemBtn, {
            opacity: enterAnims[2],
            transform: [{ translateY: enterAnims[2].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }]
          }]} 
          onPress={() => openModal('confirm')} 
          activeOpacity={0.85}
        >
          <Text style={styles.redeemBtnText}>Redeem with CI Points</Text>
          <CikkaIcon name="ArrowRight" size={18} color="#fff" />
        </AnimatedTouchableOpacity>

        {/* INFO BOXES */}
        <Animated.View style={[styles.infoRow, {
          opacity: enterAnims[3],
          transform: [{ translateY: enterAnims[3].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }]
        }]}>
          <View style={styles.infoBox}>
            <CikkaIcon name="Smartphone" size={20} color="#8B5CF6" />
            <Text style={styles.infoLabel}>REDEEM</Text>
            <Text style={styles.infoValue}>Online</Text>
          </View>
          <View style={styles.infoBox}>
            <CikkaIcon name="Calendar" size={20} color="#8B5CF6" />
            <Text style={styles.infoLabel}>EXPIRY</Text>
            <Text style={styles.infoValue}>1 year</Text>
          </View>
          <View style={styles.infoBox}>
            <CikkaIcon name="RefreshCw" size={20} color="#8B5CF6" />
            <Text style={styles.infoLabel}>USAGE</Text>
            <Text style={styles.infoValue}>Multiple times</Text>
          </View>
        </Animated.View>

        {/* BOTTOM LINKS */}
        <Animated.View style={[styles.linksContainer, {
          opacity: enterAnims[4],
          transform: [{ translateY: enterAnims[4].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }]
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
        </Animated.View>
      </ScrollView>

      {/* MODALS */}
      <Modal visible={modalType !== 'none'} transparent animationType="none">
        <View style={[styles.modalOverlay, modalType === 'confirm' && { justifyContent: 'center' }]}>
          
          {/* Animated blurred background */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnim, backgroundColor: 'rgba(0,0,0,0.5)' }]}>
            <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
            <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={closeModal} />
          </Animated.View>
          
          <Animated.View style={[{ transform: [{ translateY: slideAnim }] }, modalType === 'confirm' && { alignItems: 'center' }]}>
            
            {modalType === 'edit-value' && (
              <LinearGradient
                colors={['#201738', '#110C1E']}
                start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                style={styles.bottomSheet}
              >
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>Select Coupon Value</Text>
                  <TouchableOpacity style={styles.closeBtn} onPress={closeModal}>
                    <CikkaIcon name="X" size={16} color="#A1A1AA" />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.valueGrid}>
                  {[500, 1000, 2000, 5000, 7500, 10000].map(val => (
                    <TouchableOpacity 
                      key={val} 
                      style={styles.valueGridItem} 
                      onPress={() => {
                        setMrpValue(val);
                        closeModal();
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.valueGridItemText}>₹{val.toLocaleString()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.customAmountLabel}>OR ENTER CUSTOM AMOUNT</Text>
                
                <View style={styles.customAmountRow}>
                  <View style={styles.customAmountInputWrap}>
                    <Text style={styles.currencySymbol}>₹</Text>
                    <TextInput 
                      style={styles.customAmountInput} 
                      placeholder="Enter Coupon Code" 
                      placeholderTextColor="rgba(255,255,255,0.4)" 
                      keyboardType="numeric"
                      value={customAmount}
                      onChangeText={setCustomAmount}
                    />
                  </View>
                  <TouchableOpacity 
                    style={styles.applyBtn} 
                    onPress={() => {
                      const val = parseInt(customAmount.replace(/[^0-9]/g, ''), 10);
                      if (!isNaN(val) && val > 0) {
                        setMrpValue(val);
                        setCustomAmount('');
                      }
                      closeModal();
                    }}
                  >
                    <Text style={styles.applyBtnText}>Apply</Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            )}

            {modalType === 'redeem' && (
              <LinearGradient
                colors={['#201738', '#110C1E']}
                start={{x: 0, y: 0}} end={{x: 1, y: 1}}
                style={styles.bottomSheet}
              >
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>How to redeem</Text>
                  <TouchableOpacity style={styles.closeBtn} onPress={closeModal}>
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
                style={styles.bottomSheet}
              >
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>Terms & conditions</Text>
                  <TouchableOpacity style={styles.closeBtn} onPress={closeModal}>
                    <CikkaIcon name="X" size={16} color="#A1A1AA" />
                  </TouchableOpacity>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.stepText}>Comes with 1-year validity and is only redeemable on the brand's iOS/android app.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.stepText}>Multiple gift cards cannot be clubbed in one order and the user needs to add the Gift Card to their User Account.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.stepText}>The Gift Card can be redeemed multiple times until the value of the Gift Card is exhausted.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.stepText}>If the value of the service exceeds the value of the Gift Card, the difference must be paid by the user through other available payment modes.</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.stepText}>Issued by Pinelabs</Text>
                </View>
                <View style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.stepText}>Gift cards, once purchased, cannot be cancelled or refunded.</Text>
                </View>
              </LinearGradient>
            )}

            {modalType === 'confirm' && (
              <LinearGradient 
                colors={['#2A1D45', '#161320']} 
                start={{x: 0, y: 0}} end={{x: 0, y: 1}}
                style={styles.confirmSheet}
              >
                <Text style={styles.confirmPtsTitle}>{calculatedPts.toLocaleString()} CI Pts</Text>
                <Text style={styles.confirmSub}>CONFIRM REDEMPTION</Text>
                
                <View style={styles.confirmCard}>
                  <View style={styles.shieldWrap}>
                    <CikkaIcon name="Shield" size={24} color="#A78BFA" />
                  </View>
                  <Text style={styles.confirmBody}>You are exchanging your CI points for this premium reward.</Text>
                </View>
                
                <TouchableOpacity style={styles.redeemNowBtn} onPress={() => {
                   closeModal();
                   setTimeout(() => {
                     onNavigate?.('coupon-success', { mrpValue });
                   }, 300);
                }} activeOpacity={0.85}>
                  <Text style={styles.redeemBtnText}>Redeem Now</Text>
                  <CikkaIcon name="ArrowRight" size={16} color="#fff" />
                </TouchableOpacity>
              </LinearGradient>
            )}
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#131118' },
  header: {
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
  },
  backBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  headerTitle: {
    color: '#fff', fontSize: 18, fontWeight: '700',
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  mainCard: {
    borderRadius: 24, padding: 32, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.04)',
    marginTop: 12, marginBottom: 32,
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
  },
  giftCardText: {
    fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1.5, marginBottom: 8, textTransform: 'uppercase',
  },
  priceRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  priceText: {
    fontSize: 42, fontWeight: '900', color: '#fff', letterSpacing: -1,
  },

  ptsContainer: { alignItems: 'center', marginBottom: 28 },
  ptsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 8 },
  oldPtsText: { fontSize: 16, fontWeight: '600', color: 'rgba(255,255,255,0.3)', textDecorationLine: 'line-through', marginBottom: 4 },
  newPtsText: { fontSize: 26, fontWeight: '800', color: '#fff' },
  offerText: { fontSize: 11, fontWeight: '800', color: '#D97706', letterSpacing: 0.5 },

  redeemBtn: {
    backgroundColor: '#7C3AED', borderRadius: 16, height: 56,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    marginBottom: 32,
  },
  redeemBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  infoRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  infoBox: {
    flex: 1, backgroundColor: '#131118',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16, padding: 16, alignItems: 'center',
  },
  infoLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.4)', marginTop: 12, marginBottom: 4, letterSpacing: 0.5 },
  infoValue: { fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center' },

  linksContainer: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', paddingTop: 8 },
  linkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  linkIconWrap: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(139,92,246,0.15)',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  linkText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#fff' },
  linkDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginLeft: 40 },

  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBg: { ...StyleSheet.absoluteFillObject },
  
  bottomSheet: {
    backgroundColor: '#120E18', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: 24, paddingTop: 32, paddingBottom: 48,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  closeBtn: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#2A2534',
    alignItems: 'center', justifyContent: 'center',
  },
  
  stepRow: { flexDirection: 'row', marginBottom: 20, paddingRight: 20 },
  stepNum: { fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.5)', width: 24, marginTop: 2 },
  stepText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#fff', lineHeight: 22 },

  bulletRow: { flexDirection: 'row', marginBottom: 16, paddingRight: 10 },
  bullet: { fontSize: 16, color: 'rgba(255,255,255,0.5)', width: 20 },

  valueGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 28 },
  valueGridItem: {
    width: '48%', backgroundColor: '#1C1725',
    borderWidth: 1, borderColor: '#272033',
    borderRadius: 16, paddingVertical: 16, alignItems: 'center',
  },
  valueGridItemText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  customAmountLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.4)', marginBottom: 12, letterSpacing: 0.5 },
  customAmountRow: { flexDirection: 'row', gap: 12 },
  customAmountInputWrap: {
    flex: 1, backgroundColor: '#1C1725',
    borderWidth: 1, borderColor: '#272033',
    borderRadius: 14, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, height: 54,
  },
  currencySymbol: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.4)', marginRight: 8 },
  customAmountInput: { flex: 1, fontSize: 15, color: '#fff', fontWeight: '600' },
  applyBtn: {
    backgroundColor: '#35303D', borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, height: 54,
  },
  applyBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  confirmSheet: {
    margin: 24, borderRadius: 32, padding: 32,
    alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  confirmPtsTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 8 },
  confirmSub: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 24 },
  confirmCard: {
    backgroundColor: '#131118', borderRadius: 20, padding: 24,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center', width: '100%', marginBottom: 32,
  },
  shieldWrap: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(139,92,246,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  confirmBody: { fontSize: 14, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 22 },
  redeemNowBtn: {
    backgroundColor: '#7C3AED', borderRadius: 16, height: 56, width: '100%',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  }
});
