import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import { RazorpayModal } from '@/components/RazorpayModal';

export interface RewardCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCheckoutScreen({ onNavigate, onBack, data }: RewardCheckoutScreenProps) {
  const [redeeming, setRedeeming] = useState(false);
  const [razorpayModalVisible, setRazorpayModalVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  let item = {
    title: 'Sony WH-1000XM5 Wireless Headphones',
    cat: 'PREMIUM ELECTRONICS',
    pts: '1,000 pts',
    icon: 'Headphones',
  };

  if (data?.item) {
    if (typeof data.item === 'object') {
      item = { ...item, ...data.item };
    } else if (typeof data.item === 'string') {
      try {
        const parsed = JSON.parse(data.item);
        if (parsed && typeof parsed === 'object') {
          item = { ...item, ...parsed };
        }
      } catch (e) {
        // Safe fallback
      }
    }
  }

  const productValue = Number(data?.mrpValue) || 1000;
  const platformFeeTotal = 11.79; // ₹9.99 Base + ₹1.80 GST (18%)

  const handleStartRedemption = () => {
    setErrorMsg('');
    setRazorpayModalVisible(true);
  };

  const handlePaymentSuccess = (result: {
    payment_id: string;
    order_id: string;
    message: string;
    rawResponse?: any;
  }) => {
    setRazorpayModalVisible(false);
    setRedeeming(false);

    const rwData = result.rawResponse || {};
    const finalOrderId = rwData.order_id || result.order_id;
    const finalRedemptionId = rwData.redemption_id || `RDM-${Math.floor(100000 + Math.random() * 900000)}`;

    onNavigate?.('mall-order-placed', {
      step: 'order-placed',
      orderId: finalOrderId,
      redemptionId: finalRedemptionId,
      paymentId: result.payment_id,
      carrier: rwData.courier || 'Delhivery 3PL Express',
      total: `₹${platformFeeTotal} (Platform Fee) · ₹${productValue} Product FREE via CI Points`,
      paymentMethod: 'Cikka Corporate Funding · Razorpay Route (T+7)',
      item: typeof item === 'object' ? JSON.stringify(item) : item,
    });
  };

  const handlePaymentFailure = (errorMessage: string) => {
    setRazorpayModalVisible(false);
    setRedeeming(false);
    if (errorMessage && !errorMessage.includes('cancelled')) {
      setErrorMsg(errorMessage);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#170F2B', '#090510', '#060309']} style={StyleSheet.absoluteFill} />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Redeem Reward</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ORDER SUMMARY */}
        <Text style={styles.sectionLabel}>ORDER SUMMARY</Text>
        <View style={styles.orderSummaryCard}>
          <View style={styles.productThumbBox}>
            <CikkaIcon name={item.icon || 'Package'} size={32} color="#A78BFA" />
          </View>
          <View style={styles.productInfoArea}>
            <Text style={styles.brandText}>{item.cat || 'CIKKA REWARDS PARTNER'}</Text>
            <Text style={styles.productTitleText} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.ptsRow}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.ptsText}>{item.pts || '1,000 pts'}</Text>
              <Text style={styles.mrpText}>(₹{productValue.toLocaleString('en-IN')} Value)</Text>
            </View>
          </View>
        </View>

        {/* CIKKA CORPORATE FUNDING BADGE */}
        <View style={styles.fundingBadgeCard}>
          <View style={styles.fundingDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.fundingTitle}>100% Cikka Corporate Funded</Text>
            <Text style={styles.fundingSub}>
              Cikka purchases this physical item directly from the verified merchant partner using corporate funds on your behalf.
            </Text>
          </View>
        </View>

        {/* POINTS & PAYMENT BREAKDOWN CARD */}
        <LinearGradient
          colors={['#1E1433', '#120B20']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pointsCard}
        >
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Product Value (Gross MRP)</Text>
            <Text style={styles.breakdownVal}>₹{productValue.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>CI Points Redeemed</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.breakdownPtsVal}>-{item.pts || '1,000 pts'}</Text>
            </View>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Product Cash Price</Text>
            <Text style={styles.freeGreenVal}>₹0 – 100% FREE</Text>
          </View>

          <View style={styles.dividerLine} />

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Customer Platform Fee</Text>
            <Text style={styles.breakdownVal}>₹9.99</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>GST on Platform Fee (18%)</Text>
            <Text style={styles.breakdownVal}>₹1.80</Text>
          </View>

          <View style={styles.breakdownRowGrand}>
            <View>
              <Text style={styles.payableLabel}>Total Amount Payable</Text>
              <Text style={styles.payableSub}>Authorized via Razorpay Gateway</Text>
            </View>
            <Text style={styles.payableVal}>₹{platformFeeTotal.toFixed(2)}</Text>
          </View>
        </LinearGradient>

        {/* DELIVERY ADDRESS */}
        <Text style={styles.sectionLabel}>DELIVERY ADDRESS</Text>
        <View style={styles.deliveryAddressCard}>
          <View style={styles.addressHeaderRow}>
            <View style={styles.locationPinBox}>
              <CikkaIcon name="MapPin" color="#A78BFA" size={16} />
            </View>
            <Text style={styles.addressTitle}>Home Delivery</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.changeBtnText}>Change</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.addressText}>
            Flat 402, Prestige Towers, BKC, Bandra East, Mumbai, MH – 400051
          </Text>
        </View>

        {/* ERROR MESSAGE IF ANY */}
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* STICKY BOTTOM ACTION BUTTON */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.confirmBtnWrap}
          onPress={handleStartRedemption}
          disabled={redeeming}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmBtnGradient}
          >
            {redeeming ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.confirmBtnText}>
                  Pay Platform Fee (₹{platformFeeTotal.toFixed(2)}) & Redeem
                </Text>
                <CikkaIcon name="CheckCircle2" color="#fff" size={18} />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* RAZORPAY PAYMENT MODAL FOR PLATFORM FEE */}
      <RazorpayModal
        visible={razorpayModalVisible}
        amount={platformFeeTotal}
        productName={`Rewards Platform Fee · ${item.title}`}
        description="Rewards Order Platform Processing Fee (18% GST Incl.)"
        pincode="400051"
        verifyEndpoint="/rewards/confirm-redemption"
        verifyPayloadExtra={{
          product_name: item.title,
          product_value: productValue,
          points_burned: 1000,
          customer_name: 'Sujal Sharma',
          customer_email: 'sujal@cikka.club',
          customer_phone: '9876549812',
          delivery_address: 'Flat 402, Prestige Towers, BKC, Bandra East, Mumbai, MH - 400051',
          pincode: '400051',
          city: 'Mumbai',
          pickup_pincode: '122008',
          carrier_name: 'Delhivery 3PL Express (0.5kg)',
        }}
        onClose={() => setRazorpayModalVisible(false)}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060309' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 120 },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.2,
    marginTop: 12,
    marginBottom: 10,
  },

  orderSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  productThumbBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  productInfoArea: { flex: 1 },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
    marginBottom: 4,
  },
  productTitleText: { fontSize: 17, fontWeight: '800', color: '#fff', marginBottom: 6 },
  ptsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ptsText: { fontSize: 15, fontWeight: '800', color: '#8B5CF6' },
  mrpText: { fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },

  fundingBadgeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  fundingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#8B5CF6',
    marginTop: 5,
  },
  fundingTitle: { fontSize: 13, fontWeight: '800', color: '#C4B5FD', marginBottom: 2 },
  fundingSub: { fontSize: 11.5, color: 'rgba(255,255,255,0.6)', lineHeight: 16 },

  pointsCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    marginBottom: 20,
    gap: 12,
  },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { fontSize: 13.5, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  breakdownPtsVal: { fontSize: 14.5, fontWeight: '800', color: '#8B5CF6' },
  breakdownVal: { fontSize: 14.5, fontWeight: '700', color: '#fff' },
  freeGreenVal: { fontSize: 14.5, fontWeight: '800', color: '#10B981' },

  dividerLine: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 4,
  },

  breakdownRowGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  payableLabel: { fontSize: 15, fontWeight: '800', color: '#fff' },
  payableSub: { fontSize: 10.5, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  payableVal: { fontSize: 18, fontWeight: '900', color: '#8B5CF6' },

  deliveryAddressCard: {
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 16,
  },
  addressHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  locationPinBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  addressTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: '#fff' },
  changeBtnText: { fontSize: 13, fontWeight: '700', color: '#8B5CF6' },
  addressText: { fontSize: 12.5, color: 'rgba(255,255,255,0.5)', marginTop: 8, lineHeight: 18 },

  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 16,
  },
  errorText: { color: '#F87171', fontSize: 13, textAlign: 'center', fontWeight: '600' },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#060309',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 34,
  },
  confirmBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  confirmBtnGradient: {
    height: 56,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
  },
  confirmBtnText: { fontSize: 15, fontWeight: '800', color: '#fff', includeFontPadding: false },
});
