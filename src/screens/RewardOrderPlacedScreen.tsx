import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon } from '@/components/CikkaComponents';
import { useAuth } from '@/context/AuthContext';

export interface RewardOrderPlacedScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardOrderPlacedScreen({ onNavigate, onBack, data }: RewardOrderPlacedScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const orderId = data?.orderId || data?.redemptionId || '#CK-696976';
  const formattedOrderId = orderId.startsWith('#') ? orderId : `#${orderId}`;

  // Authentic user delivery address
  const activeAddress = data?.address || (user as any)?.address || 'Flat 402, Prestige Towers, BKC';

  const handleFinish = () => {
    if (onNavigate) {
      onNavigate('rewards');
    } else if (onBack) {
      onBack();
    }
  };

  return (
    <View style={styles.container}>
      {/* ── HEADER: < Order Confirmed!   ✕ (Exact to Image 4) ── */}
      <View style={[styles.header, { paddingTop: insets.top > 0 ? insets.top + 8 : (Platform.OS === 'android' ? 44 : 52) }]}>
        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={handleFinish}
          activeOpacity={0.8}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <CikkaIcon name="ArrowLeft" size={18} color="#0F172A" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Order Confirmed!</Text>

        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={handleFinish}
          activeOpacity={0.8}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <CikkaIcon name="X" size={18} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, Platform.OS === 'android' ? 44 : 32) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── TOP HERO CONFIRMATION ── */}
        <View style={styles.heroWrap}>
          {/* Soft Glowing Purple Check Circle */}
          <View style={styles.purpleCircleOuter}>
            <View style={styles.purpleCircleInner}>
              <CikkaIcon name="Check" size={32} color="#8B5CF6" />
            </View>
          </View>

          <Text style={styles.orderPlacedTitle}>Order Placed Successfully!</Text>
          <Text style={styles.orderPlacedSub}>
            Order ID: <Text style={styles.orderIdBold}>{formattedOrderId}</Text> • Redeemed via CI Points (₹0 Cash)
          </Text>
          <Text style={styles.estimatedDeliveryText}>Estimated Delivery: Sunday, 27 Sep 2026</Text>
        </View>

        {/* ── DELIVERY TRACKER CARD (Exact to Image 4) ── */}
        <View style={styles.trackerCard}>
          <Text style={styles.trackerCardTitle}>DELIVERY TRACKER</Text>

          <View style={styles.timelineList}>
            {/* Step 1: Order Placed & Verified */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={styles.stepCircleFilled}>
                  <CikkaIcon name="Check" size={14} color="#FFFFFF" />
                </View>
                <View style={styles.stepConnectingLine} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepTitleDark}>Order Placed & Verified</Text>
                <Text style={styles.stepSubtitle}>Just now • CI Points Authorized (₹0 Cash)</Text>
              </View>
            </View>

            {/* Step 2: Quality Check & Packaging */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={styles.stepCircleFilled}>
                  <Text style={styles.stepNumberFilled}>2</Text>
                </View>
                <View style={styles.stepConnectingLine} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepTitlePurple}>Quality Check & Packaging</Text>
                <Text style={styles.stepSubtitle}>In Progress at Cikka Luxury Hub</Text>
              </View>
            </View>

            {/* Step 3: Dispatched from Warehouse */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={styles.stepCircleOutline}>
                  <Text style={styles.stepNumberOutline}>3</Text>
                </View>
                <View style={styles.stepConnectingLine} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepTitleMuted}>Dispatched from Warehouse</Text>
                <Text style={styles.stepSubtitle}>Expected Tomorrow 09:00 AM</Text>
              </View>
            </View>

            {/* Step 4: Out for Delivery */}
            <View style={styles.timelineStep}>
              <View style={styles.stepIndicatorCol}>
                <View style={styles.stepCircleOutline}>
                  <Text style={styles.stepNumberOutline}>4</Text>
                </View>
                <View style={styles.stepConnectingLine} />
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepTitleMuted}>Out for Delivery</Text>
                <Text style={styles.stepSubtitle}>By Express Courier Partner</Text>
              </View>
            </View>

            {/* Step 5: Delivered to Doorstep */}
            <View style={[styles.timelineStep, { marginBottom: 0 }]}>
              <View style={styles.stepIndicatorCol}>
                <View style={styles.stepCircleOutline}>
                  <Text style={styles.stepNumberOutline}>5</Text>
                </View>
              </View>
              <View style={styles.stepContentCol}>
                <Text style={styles.stepTitleMuted}>Delivered to Doorstep</Text>
                <Text style={styles.stepSubtitle} numberOfLines={2}>
                  {activeAddress}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── THANKS! BOTTOM BUTTON (Exact to Image 4) ── */}
        <TouchableOpacity style={styles.thanksBtn} activeOpacity={0.88} onPress={handleFinish}>
          <Text style={styles.thanksBtnText}>Thanks!</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFC',
  },

  /* Header */
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 40,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAFC',
  },
  circleIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },

  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },

  /* Hero Confirmation */
  heroWrap: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  purpleCircleOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#EDE9FE',
  },
  purpleCircleInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderPlacedTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  orderPlacedSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 4,
  },
  orderIdBold: {
    fontWeight: '800',
    color: '#334155',
  },
  estimatedDeliveryText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#8B5CF6',
    textAlign: 'center',
    marginTop: 4,
  },

  /* Delivery Tracker Card */
  trackerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 22,
    marginTop: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  trackerCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 22,
  },
  timelineList: {
    paddingLeft: 4,
  },
  timelineStep: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  stepIndicatorCol: {
    alignItems: 'center',
    width: 30,
    marginRight: 14,
  },
  stepCircleFilled: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberFilled: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  stepConnectingLine: {
    width: 2,
    height: 36,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  stepCircleOutline: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberOutline: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '800',
  },
  stepContentCol: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 3,
  },
  stepTitleDark: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 3,
  },
  stepTitlePurple: {
    fontSize: 14,
    fontWeight: '800',
    color: '#8B5CF6',
    marginBottom: 3,
  },
  stepTitleMuted: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 3,
  },
  stepSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 16,
  },

  /* Thanks! Button */
  thanksBtn: {
    backgroundColor: '#000000',
    borderRadius: 999,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  thanksBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
});
