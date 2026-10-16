import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Modal, Animated, Dimensions, TextInput, ActivityIndicator, Platform
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import CasinoSlotCounter from '@/components/common/CasinoSlotCounter';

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
  const [isProcessing, setIsProcessing] = useState(false);

  const oldPts = `${(Math.floor((mrpValue / 1000) * 7000)).toLocaleString()} CI Pts`;
  const calculatedPts = Math.floor((mrpValue / 1000) * 6250);

  const [modalType, setModalType] = useState<'none' | 'redeem' | 'terms' | 'confirm' | 'edit-value'>('none');
  const [isClosingModal, setIsClosingModal] = useState(false);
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
    setIsClosingModal(false);
    setModalType(type);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 10, useNativeDriver: true })
    ]).start();
  };

  const closeModal = () => {
    setIsClosingModal(true);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: height, duration: 220, useNativeDriver: true })
    ]).start(() => {
      setModalType('none');
      setIsClosingModal(false);
    });
  };

  if (item?.isRealProduct) {
    return (
      <View style={styles.container}>
        {/* REAL PRODUCT HEADER OVERLAY */}
        <View style={styles.realHeader}>
          <TouchableOpacity style={styles.realBackBtn} onPress={() => onBack ? onBack() : onNavigate?.('rewards')} activeOpacity={0.7}>
            <CikkaIcon name="ArrowLeft" size={18} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.headerCartBtnWrap} 
            onPress={() => onNavigate?.('reward-cart', { item: typeof item === 'object' ? JSON.stringify(item) : item })}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#7C3AED', '#4F46E5']}
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={styles.headerCartBtnGradient}
            >
              <CikkaIcon name="ShoppingBag" size={14} color="#fff" />
              <Text style={styles.headerCartBtnText}>Add to C-Cart</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.realScrollContent} showsVerticalScrollIndicator={false}>
          {/* HERO BANNER AREA */}
          <View style={styles.bannerContainer}>
            <CikkaIcon name={item.icon || 'Gamepad2'} size={96} color="rgba(255,255,255,0.22)" />
            <LinearGradient 
              colors={['transparent', 'rgba(5,3,10,0.2)', 'rgba(5,3,10,0.75)', '#05030A']} 
              locations={[0, 0.45, 0.8, 1]}
              style={StyleSheet.absoluteFill} 
            />
          </View>

          {/* CONTENT SECTION */}
          <View style={styles.realContentBody}>
            {/* BRAND & TITLE */}
            <Text style={styles.brandText}>{item.cat || 'ROCKSTAR GAMES'}</Text>
            <Text style={styles.realTitleText}>{item.title || 'Grand Theft Auto VI'}</Text>

            {/* POINTS & BADGE ROW */}
            <View style={styles.ptsBadgeRow}>
              <View style={styles.ptsRowInner}>
                <CikkaIcon name="Sparkles" color="#8B5CF6" size={18} />
                <Text style={styles.realPtsValue}>{item.pts || '15,000'} pts</Text>
              </View>
              <View style={styles.freeRedemptionBadge}>
                <Text style={styles.freeRedemptionText}>FREE Redemption</Text>
              </View>
            </View>

            {/* DESCRIPTION */}
            <Text style={styles.realDescText}>
              Redeem this product using your CI Points. No payment required – it's completely free for you.
            </Text>

            {/* YOUR BALANCE CARD */}
            <LinearGradient
              colors={['#1E1433', '#120B20']}
              start={{x: 0, y: 0}} end={{x: 1, y: 1}}
              style={styles.balanceCard}
            >
              <View style={styles.sparkleIconBox}>
                <CikkaIcon name="Sparkles" size={20} color="#A78BFA" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.balanceTitle}>Your Balance: 8,204 pts</Text>
                <Text style={styles.balanceSub}>After redemption: -6,796 pts</Text>
              </View>
            </LinearGradient>

            {/* DELIVERY INFO CARD */}
            <View style={styles.deliveryCard}>
              <Text style={styles.deliveryTitle}>Delivery Info</Text>
              <Text style={styles.deliverySub}>
                Delivered within 5–7 business days. Free shipping on all reward redemptions.
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* BOTTOM FIXED ACTION BUTTON */}
        <View style={styles.bottomFixedContainer}>
          <TouchableOpacity 
            style={styles.goToCartBtnWrap} 
            onPress={() => onNavigate?.('reward-cart', { item: typeof item === 'object' ? JSON.stringify(item) : item })}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#7C3AED', '#4F46E5']}
              start={{x: 0, y: 0}} end={{x: 1, y: 0}}
              style={styles.goToCartBtnGradient}
            >
              <CikkaIcon name="ShoppingBag" size={18} color="#fff" />
              <Text style={styles.goToCartText}>Go to C-Cart</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => onBack ? onBack() : onNavigate?.('rewards')}>
          <CikkaIcon name="ChevronLeft" size={24} color="#fff" />
          <Text style={styles.headerTitle}>{item.title}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* MAIN CARD */}
        <Reanimated.View {...({ sharedTransitionTag: "couponCard" } as any)}>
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
              <CasinoSlotCounter
                value={mrpValue}
                currency="₹"
                fontSize={32}
                color="#FFFFFF"
                fontWeight="900"
                digitHeight={40}
                digitWidth={20}
              />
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
            <CasinoSlotCounter
              value={calculatedPts}
              currency=""
              suffix=" CI Pts"
              fontSize={24}
              color="#FFFFFF"
              fontWeight="900"
              digitHeight={30}
              digitWidth={15}
            />
          </View>
          <Text style={styles.offerText}>SPECIALLY OFFERED FOR YOU!</Text>
        </Animated.View>

        {/* REDEEM BUTTON */}
        <AnimatedTouchableOpacity 
          style={[styles.mainRedeemBtnWrap, {
            opacity: enterAnims[2],
            transform: [{ translateY: enterAnims[2].interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }]
          }]} 
          onPress={() => openModal('confirm')} 
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            start={{x: 0, y: 0}} end={{x: 1, y: 0}}
            style={styles.mainRedeemBtnGradient}
          >
            <Text style={styles.mainRedeemText}>Redeem with CI Points</Text>
            <CikkaIcon name="ArrowRight" size={18} color="#fff" />
          </LinearGradient>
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
          <CikkaBlurBackdrop
            opacityAnim={fadeAnim}
            isClosing={isClosingModal}
            onPress={closeModal}
          />
          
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
                
                <TouchableOpacity 
                  style={styles.redeemNowBtnWrap} 
                  onPress={() => {
                     if (isProcessing) return;
                     setIsProcessing(true);
                     setTimeout(() => {
                       setIsProcessing(false);
                       closeModal();
                       setTimeout(() => {
                         onNavigate?.('coupon-success', { mrpValue });
                       }, 200);
                     }, 1000);
                  }} 
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#7C3AED', '#4F46E5']}
                    start={{x: 0, y: 0}} end={{x: 1, y: 0}}
                    style={styles.redeemNowBtnGradient}
                  >
                    {isProcessing ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.redeemNowText}>Processing...</Text>
                      </View>
                    ) : (
                      <>
                        <Text style={styles.redeemNowText}>Redeem Now</Text>
                        <CikkaIcon name="ArrowRight" size={18} color="#fff" />
                      </>
                    )}
                  </LinearGradient>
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
  ptsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 8 },
  oldPtsText: { fontSize: 16, fontWeight: '600', color: 'rgba(255,255,255,0.3)', textDecorationLine: 'line-through' },
  newPtsText: { fontSize: 26, fontWeight: '800', color: '#fff' },
  offerText: { fontSize: 11, fontWeight: '800', color: '#D97706', letterSpacing: 0.5 },

  mainRedeemBtnWrap: {
    width: '100%', borderRadius: 16, overflow: 'hidden', marginBottom: 24,
  },
  mainRedeemBtnGradient: {
    height: 56, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: 16,
  },
  mainRedeemText: {
    color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center', includeFontPadding: false,
  },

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
    margin: 20, borderRadius: 32, paddingVertical: 36, paddingHorizontal: 24,
    alignItems: 'center', width: '90%',
    borderWidth: 0,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5, shadowRadius: 24, elevation: 12,
  },
  confirmPtsTitle: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 6 },
  confirmSub: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 24 },
  confirmCard: {
    backgroundColor: '#130E20', borderRadius: 20, paddingVertical: 28, paddingHorizontal: 20,
    borderWidth: 0,
    alignItems: 'center', width: '100%', marginBottom: 28,
  },
  shieldWrap: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(139,92,246,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  confirmBody: { fontSize: 14, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 22 },

  redeemNowBtnWrap: {
    width: '100%', borderRadius: 16, overflow: 'hidden',
  },
  redeemNowBtnGradient: {
    height: 56, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 16,
  },
  redeemNowText: {
    color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center', includeFontPadding: false,
  },

  // REAL PRODUCT STYLES MATCHING SCREENSHOT EXACTLY
  realHeader: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 54, paddingHorizontal: 20, paddingBottom: 16, zIndex: 20,
  },
  realBackBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerCartBtnWrap: { borderRadius: 20, overflow: 'hidden' },
  headerCartBtnGradient: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20,
  },
  headerCartBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  realScrollContent: { paddingBottom: 120 },
  bannerContainer: {
    height: 420, backgroundColor: '#18171C', width: '100%',
    alignItems: 'center', justifyContent: 'center', paddingBottom: 60, marginBottom: 16,
    position: 'relative',
  },
  realContentBody: { paddingHorizontal: 20 },
  brandText: { fontSize: 11, fontWeight: '800', color: '#8B5CF6', letterSpacing: 1.2, marginBottom: 6 },
  realTitleText: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 14 },
  ptsBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  ptsRowInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  realPtsValue: { fontSize: 22, fontWeight: '800', color: '#8B5CF6' },
  freeRedemptionBadge: {
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    borderWidth: 1, borderColor: 'rgba(124, 58, 237, 0.25)',
    borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4,
  },
  freeRedemptionText: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  realDescText: { fontSize: 14, color: 'rgba(255,255,255,0.6)', lineHeight: 22, marginBottom: 24 },
  
  balanceCard: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(139, 92, 246, 0.25)',
    borderRadius: 20, padding: 20, marginBottom: 16,
  },
  sparkleIconBox: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  balanceTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  balanceSub: { fontSize: 13, fontWeight: '600', color: '#A78BFA' },
  
  deliveryCard: {
    backgroundColor: '#111015', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20, padding: 20, marginBottom: 20,
  },
  deliveryTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 6 },
  deliverySub: { fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 20 },

  bottomFixedContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#05030A', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
  },
  goToCartBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  goToCartBtnGradient: {
    height: 56, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: 16,
  },
  goToCartText: { color: '#fff', fontSize: 16, fontWeight: '700', includeFontPadding: false },
});
