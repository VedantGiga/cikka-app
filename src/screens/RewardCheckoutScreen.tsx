import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface RewardCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCheckoutScreen({ onNavigate, onBack, data }: RewardCheckoutScreenProps) {
  const [redeeming, setRedeeming] = useState(false);

  let item = {
    title: 'Grand Theft Auto VI',
    cat: 'ROCKSTAR GAMES',
    pts: '15,000 pts',
    icon: 'Gamepad2',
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
        // Safe fallback if data.item is not valid JSON
      }
    }
  }

  const handleConfirmRedeem = () => {
    if (redeeming) return;
    setRedeeming(true);
    setTimeout(() => {
      setRedeeming(false);
      onNavigate?.('mall-order-placed', {
        step: 'order-placed',
        item: typeof item === 'object' ? JSON.stringify(item) : item,
        mrpValue: '1000',
      });
    }, 1200);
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
            <CikkaIcon name={item.icon || 'Gamepad2'} size={32} color="rgba(255,255,255,0.3)" />
          </View>
          <View style={styles.productInfoArea}>
            <Text style={styles.brandText}>{item.cat || 'ROCKSTAR GAMES'}</Text>
            <Text style={styles.productTitleText} numberOfLines={1}>{item.title}</Text>
            <View style={styles.ptsRow}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.ptsText}>{item.pts || '15,000 pts'}</Text>
            </View>
          </View>
        </View>

        {/* POINTS & PAYMENT BREAKDOWN CARD */}
        <LinearGradient
          colors={['#1E1433', '#120B20']}
          start={{x: 0, y: 0}} end={{x: 1, y: 1}}
          style={styles.pointsCard}
        >
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>CI Points Used</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.breakdownPtsVal}>{item.pts || '15,000 pts'}</Text>
            </View>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Remaining Balance</Text>
            <Text style={styles.breakdownVal}>-6,796 pts</Text>
          </View>

          <View style={styles.breakdownRowGrand}>
            <Text style={styles.payableLabel}>Amount Payable</Text>
            <Text style={styles.payableVal}>₹0 – FREE</Text>
          </View>
        </LinearGradient>

        {/* DELIVERY ADDRESS */}
        <Text style={styles.sectionLabel}>DELIVERY ADDRESS</Text>
        <View style={styles.deliveryAddressCard}>
          <View style={styles.addressHeaderRow}>
            <View style={styles.locationPinBox}>
              <CikkaIcon name="MapPin" color="#A78BFA" size={16} />
            </View>
            <Text style={styles.addressTitle}>Home</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.changeBtnText}>Change</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.addressText}>
            123, Sample Street, Mumbai – 400001
          </Text>
        </View>

        {/* 100% FREE BANNER */}
        <View style={styles.freeBannerCard}>
          <View style={styles.packageIconBox}>
            <CikkaIcon name="Package" size={18} color="#10B981" />
          </View>
          <Text style={styles.freeBannerText}>
            This order is <Text style={styles.freeHighlight}>100% FREE</Text>. No hidden charges or delivery fees.
          </Text>
        </View>

      </ScrollView>

      {/* STICKY BOTTOM ACTION BUTTON */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.confirmBtnWrap}
          onPress={handleConfirmRedeem}
          disabled={redeeming}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            start={{x: 0, y: 0}} end={{x: 1, y: 0}}
            style={styles.confirmBtnGradient}
          >
            {redeeming ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.confirmBtnText}>Confirm & Place Order</Text>
                <CikkaIcon name="CheckCircle2" color="#fff" size={18} />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060309' },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 120 },

  sectionLabel: {
    fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.2, marginTop: 12, marginBottom: 10,
  },

  orderSummaryCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#110D1B', borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 16,
  },
  productThumbBox: {
    width: 64, height: 64, borderRadius: 16,
    backgroundColor: '#171224', alignItems: 'center', justifyContent: 'center',
    marginRight: 16,
  },
  productInfoArea: { flex: 1 },
  brandText: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginBottom: 4 },
  productTitleText: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 6 },
  ptsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ptsText: { fontSize: 15, fontWeight: '800', color: '#8B5CF6' },

  pointsCard: {
    borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: 'rgba(139, 92, 246, 0.25)',
    marginBottom: 20, gap: 14,
  },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  breakdownPtsVal: { fontSize: 15, fontWeight: '800', color: '#8B5CF6' },
  breakdownVal: { fontSize: 15, fontWeight: '800', color: '#fff' },
  breakdownRowGrand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 },
  payableLabel: { fontSize: 16, fontWeight: '800', color: '#fff' },
  payableVal: { fontSize: 16, fontWeight: '800', color: '#10B981' },

  deliveryAddressCard: {
    backgroundColor: '#110D1B', borderRadius: 20, padding: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 16,
  },
  addressHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  locationPinBox: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.15)', alignItems: 'center', justifyContent: 'center',
    marginRight: 10,
  },
  addressTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: '#fff' },
  changeBtnText: { fontSize: 14, fontWeight: '700', color: '#8B5CF6' },
  addressText: { fontSize: 13, color: 'rgba(255,255,255,0.45)', marginTop: 8, lineHeight: 18 },

  freeBannerCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0C261C', borderRadius: 20, padding: 18,
    borderWidth: 0,
    marginBottom: 20, gap: 14,
  },
  packageIconBox: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(16, 185, 129, 0.15)', alignItems: 'center', justifyContent: 'center',
  },
  freeBannerText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 18, fontWeight: '500' },
  freeHighlight: { fontWeight: '800', color: '#10B981' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#060309', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34,
  },
  confirmBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  confirmBtnGradient: {
    height: 56, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: 16,
  },
  confirmBtnText: { fontSize: 16, fontWeight: '700', color: '#fff', includeFontPadding: false },
});
