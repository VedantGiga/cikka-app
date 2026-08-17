import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  ScrollView, Image, Switch
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface CartScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function CartScreen({ onNavigate, onBack }: CartScreenProps) {
  const [qty1, setQty1] = useState(1);
  const [qty2, setQty2] = useState(1);
  const [redeemCashback, setRedeemCashback] = useState(true);

  const price1 = 24990;
  const price2 = 8499;
  const itemTotal = price1 * qty1 + price2 * qty2;
  const discount = redeemCashback ? 500 : 0;
  const grandTotal = itemTotal - discount;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Delivery Info Card ── */}
        <View style={styles.deliveryCard}>
          <View style={styles.deliveryIconWrap}>
            <CikkaIcon name="Clock" color="#A78BFA" size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.deliveryTitle}>Delivery in 4-5 Days</Text>
            <Text style={styles.deliverySub}>Delivery at Home</Text>
          </View>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.changeText}>Change</Text>
          </TouchableOpacity>
        </View>

        {/* ── Items List ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>ITEMS ({qty1 + qty2})</Text>

          {/* Item 1 */}
          <View style={styles.itemRow}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&q=80' }}
              style={styles.itemImg}
            />
            <View style={styles.itemMeta}>
              <Text style={styles.itemName}>Sony Headphones</Text>
              <Text style={styles.itemSub}>Black • Wireless</Text>
              <Text style={styles.itemPrice}>₹{price1.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.qtyBox}>
              <TouchableOpacity onPress={() => setQty1(Math.max(1, qty1 - 1))} style={styles.qtyBtn}>
                <Text style={styles.qtyBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyText}>{qty1}</Text>
              <TouchableOpacity onPress={() => setQty1(qty1 + 1)} style={styles.qtyBtn}>
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Item 2 */}
          <View style={styles.itemRow}>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&q=80' }}
              style={styles.itemImg}
            />
            <View style={styles.itemMeta}>
              <Text style={styles.itemName}>Nike Air Max</Text>
              <Text style={styles.itemSub}>Size 9 • White</Text>
              <Text style={styles.itemPrice}>₹{price2.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.qtyBox}>
              <TouchableOpacity onPress={() => setQty2(Math.max(1, qty2 - 1))} style={styles.qtyBtn}>
                <Text style={styles.qtyBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyText}>{qty2}</Text>
              <TouchableOpacity onPress={() => setQty2(qty2 + 1)} style={styles.qtyBtn}>
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── Offers & Savings ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>OFFERS & SAVINGS</Text>

          {/* Redeem Cashback Toggle */}
          <LinearGradient colors={['rgba(34,197,94,0.2)', 'rgba(34,197,94,0.08)']} style={styles.redeemBanner}>
            <View style={styles.redeemIconWrap}>
              <CikkaIcon name="Wallet" color="#4ADE80" size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.redeemTitle}>Redeem Cashback</Text>
              <Text style={styles.redeemSub}>Use up to ₹500 cashback</Text>
            </View>
            <Switch
              value={redeemCashback}
              onValueChange={setRedeemCashback}
              trackColor={{ false: 'rgba(255,255,255,0.15)', true: '#22C55E' }}
              thumbColor="#fff"
            />
          </LinearGradient>

          {/* Coupon Row */}
          <TouchableOpacity style={styles.couponRow} activeOpacity={0.8}>
            <View style={styles.couponLeft}>
              <CikkaIcon name="Tag" color="#A78BFA" size={18} />
              <Text style={styles.couponText}>Apply Coupon</Text>
            </View>
            <CikkaIcon name="ChevronRight" color="rgba(255,255,255,0.3)" size={16} />
          </TouchableOpacity>
        </View>

        {/* ── Bill Details ── */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>BILL DETAILS</Text>

          <View style={styles.billRow}>
            <Text style={styles.billText}>Item Total</Text>
            <Text style={styles.billValue}>₹{itemTotal.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.billRow}>
            <Text style={styles.billText}>Delivery Fee</Text>
            <Text style={[styles.billValue, { color: '#4ADE80' }]}>Free</Text>
          </View>

          {discount > 0 && (
            <View style={styles.billRow}>
              <Text style={styles.billText}>Discount</Text>
              <Text style={[styles.billValue, { color: '#4ADE80' }]}>-₹{discount}</Text>
            </View>
          )}

          <View style={styles.dividerDashed} />

          <View style={styles.billRowGrand}>
            <Text style={styles.grandText}>Grand Total</Text>
            <Text style={styles.grandValue}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </ScrollView>

      {/* ── Bottom Sticky Pay Bar ── */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomSavingsRow}>
          <View>
            <Text style={styles.savingsLabel}>Total Savings</Text>
            <Text style={styles.savingsVal}>₹{discount}.00</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.toPayLabel}>To Pay</Text>
            <Text style={styles.toPayVal}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.checkoutBtn}
          onPress={() => onNavigate?.('mall-checkout', { grandTotal })}
          activeOpacity={0.85}
        >
          <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
          <CikkaIcon name="ArrowRight" color="#fff" size={18} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  scrollContent: { paddingHorizontal: 16, paddingBottom: 130, gap: 14 },

  deliveryCard: {
    backgroundColor: '#1C1C1C', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#2A2A2A',
    flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  deliveryIconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: 'rgba(124,58,237,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  deliveryTitle: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 2 },
  deliverySub: { fontSize: 12, color: '#888' },
  changeText: { fontSize: 12, fontWeight: '700', color: '#A78BFA' },

  sectionCard: {
    backgroundColor: '#161616', borderRadius: 16, padding: 16,
  },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#888',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14,
  },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemImg: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#f5f5f5' },
  itemMeta: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  itemSub: { fontSize: 11, color: '#666', marginBottom: 4 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: '#fff' },

  qtyBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#2A2A2A', borderRadius: 8, overflow: 'hidden', height: 30,
  },
  qtyBtn: { width: 28, height: 30, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, color: '#ccc', fontWeight: '600' },
  qtyText: { fontSize: 13, fontWeight: '700', color: '#fff', width: 22, textAlign: 'center' },

  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 14 },
  dividerDashed: { height: 1, borderTopWidth: 1, borderColor: '#333', borderStyle: 'dashed', marginVertical: 12 },

  redeemBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 12, padding: 12, marginBottom: 10,
  },
  redeemIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: 'rgba(34,197,94,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  redeemTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 2 },
  redeemSub: { fontSize: 11, color: '#4ADE80' },

  couponRow: {
    backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  couponLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  couponText: { fontSize: 13, color: '#fff', fontWeight: '600' },

  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  billText: { fontSize: 13, color: '#ccc' },
  billValue: { fontSize: 13, fontWeight: '600', color: '#fff' },

  billRowGrand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grandText: { fontSize: 15, fontWeight: '800', color: '#fff' },
  grandValue: { fontSize: 18, fontWeight: '800', color: '#fff' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#111', borderTopWidth: 1, borderTopColor: '#222',
    paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24,
  },
  bottomSavingsRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  savingsLabel: { fontSize: 11, color: '#888', marginBottom: 2 },
  savingsVal: { fontSize: 13, fontWeight: '700', color: '#4ADE80' },
  toPayLabel: { fontSize: 11, color: '#888', marginBottom: 2 },
  toPayVal: { fontSize: 18, fontWeight: '800', color: '#fff' },

  checkoutBtn: {
    height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  checkoutBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
