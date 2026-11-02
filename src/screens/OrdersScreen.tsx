import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import Svg, { Path, Rect, Circle, Line, Polyline, Polygon } from 'react-native-svg';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface OrdersScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

interface OrderItem {
  id: string;
  title: string;
  brand: string;
  variant: string;
  image: string;
  price: string;
  cashPaid: string;
  date: string;
  deliveredDate?: string;
  returnWindowEnded?: boolean;
  status: 'IN_TRANSIT' | 'DELIVERED';
  statusText: string;
  statusSubtext: string;
  rewardWithdrawn: boolean;
  courier: string;
  rating?: number;
}

const ORDERS: OrderItem[] = [
  {
    id: 'CK-984210',
    title: 'Sony WH-1000XM5 Wireless Headphones',
    brand: 'Sony Audio',
    variant: 'Silver • Over-Ear Noise-Cancelling',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    price: '1,500 CI Points',
    cashPaid: '₹0.00',
    date: '29 Sep 2026',
    status: 'IN_TRANSIT',
    statusText: 'In Transit',
    statusSubtext: 'Dispatched via BlueDart (Est: 02 Oct 2026)',
    rewardWithdrawn: false,
    courier: 'BlueDart Express (AWB #849201938)',
  },
  {
    id: 'CK-973054',
    title: 'Apple AirPods Max Headphones',
    brand: 'Apple Luxe',
    variant: 'Space Grey • Smart Case Included',
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
    price: '2,200 CI Points',
    cashPaid: '₹0.00',
    date: '25 Sep 2026',
    deliveredDate: '28 Sep 2026',
    returnWindowEnded: false,
    status: 'DELIVERED',
    statusText: 'Delivered',
    statusSubtext: 'Delivered on Sep 28, 2026 to Home A/c',
    rewardWithdrawn: true,
    courier: 'Delhivery Surface (AWB #910283712)',
  },
  {
    id: 'CK-852109',
    title: 'Nespresso Vertuo Next Coffee Machine',
    brand: 'Nespresso Luxe',
    variant: 'Matte Black • Aeroccino Milk Frother',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80',
    price: '3,100 CI Points',
    cashPaid: '₹0.00',
    date: '12 Aug 2026',
    deliveredDate: '15 Aug 2026',
    returnWindowEnded: true,
    status: 'DELIVERED',
    statusText: 'Delivered',
    statusSubtext: 'Delivered on Aug 15, 2026',
    rewardWithdrawn: false,
    courier: 'BlueDart Express (AWB #772910384)',
  },
];

export default function OrdersScreen({ onNavigate, onBack }: OrdersScreenProps) {
  const [filter, setFilter] = useState<'all' | 'delivered' | 'transit'>('all');

  const filteredOrders = ORDERS.filter((o) => {
    if (filter === 'delivered') return o.status === 'DELIVERED';
    if (filter === 'transit') return o.status === 'IN_TRANSIT';
    return true;
  });

  const showToast = (msg: string) => {
    if (typeof alert !== 'undefined') {
      alert(msg);
    } else {
      Alert.alert('Notice', msg);
    }
  };

  const handleExchangeOrder = (order: OrderItem) => {
    let parsedPrice = 1500;
    if (order.price) {
      const num = parseInt(order.price.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(num) && num > 0) parsedPrice = num;
    }
    const exchangeContext = {
      originalOrderId: order.id,
      originalOrderTitle: order.title,
      originalOrderPrice: parsedPrice,
      originalOrderImage: order.image,
      originalOrderVariant: order.variant,
    };
    onNavigate?.('mall', { exchangeContext: JSON.stringify(exchangeContext) });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#0f172a" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
          onPress={() => setFilter('all')}
          activeOpacity={0.8}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            All ({ORDERS.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'transit' && styles.filterChipActive]}
          onPress={() => setFilter('transit')}
          activeOpacity={0.8}
        >
          <Text style={[styles.filterText, filter === 'transit' && styles.filterTextActive]}>
            In Transit ({ORDERS.filter((o) => o.status === 'IN_TRANSIT').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'delivered' && styles.filterChipActive]}
          onPress={() => setFilter('delivered')}
          activeOpacity={0.8}
        >
          <Text style={[styles.filterText, filter === 'delivered' && styles.filterTextActive]}>
            Delivered ({ORDERS.filter((o) => o.status === 'DELIVERED').length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.orderList}>
          {filteredOrders.map((order) => {
            const isInTransit = order.status === 'IN_TRANSIT';
            const isDelivered = order.status === 'DELIVERED';

            return (
              <View key={order.id} style={styles.exactOrderCard}>
                {/* Top Row: Order ID + Date on Left, Status Badge on Right */}
                <View style={styles.orderCardHeaderRow}>
                  <Text style={styles.orderCardIdDateText}>
                    <Text style={styles.orderCardIdBold}>{order.id}</Text>
                    <Text style={{ color: '#94a3b8' }}>  •  </Text>
                    <Text style={styles.orderCardDateText}>{order.date}</Text>
                  </Text>

                  <View style={styles.orderStatusBadge}>
                    <View
                      style={[
                        styles.orderStatusDot,
                        isInTransit && { backgroundColor: '#f59e0b' },
                        isDelivered && { backgroundColor: '#10b981' },
                      ]}
                    />
                    <Text
                      style={[
                        styles.orderStatusBadgeText,
                        isInTransit && { color: '#b45309' },
                        isDelivered && { color: '#1e293b' },
                      ]}
                    >
                      {isInTransit ? 'IN TRANSIT' : 'DELIVERED'}
                    </Text>
                  </View>
                </View>

                {/* Product Details Box */}
                <View style={styles.exactOrderProductBox}>
                  {order.image ? (
                    <Image source={{ uri: order.image }} style={styles.exactOrderProductImg} />
                  ) : (
                    <View style={[styles.exactOrderProductImg, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' }]}>
                      <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                        <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </Svg>
                    </View>
                  )}
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <Text style={styles.exactOrderBrandTag}>{order.brand.toUpperCase()}</Text>
                    <Text style={styles.exactOrderTitleText} numberOfLines={1}>
                      {order.title}
                    </Text>
                    <Text style={styles.exactOrderVariantText}>{order.variant}</Text>
                    <View style={styles.exactOrderPriceRow}>
                      <Text style={styles.exactOrderPointsText}>{order.price}</Text>
                      <Text style={styles.exactOrderCashText}>{order.cashPaid || '₹0.00'}</Text>
                    </View>
                  </View>
                </View>

                {/* Delivery Subtext / Status Info */}
                {isInTransit ? (
                  <Text style={styles.exactOrderSubtext}>{order.statusSubtext}</Text>
                ) : (
                  <View style={styles.exactOrderDeliveredInfoRow}>
                    <Text style={styles.exactOrderDeliveredSubtext} numberOfLines={1}>
                      {order.statusSubtext}
                    </Text>
                    {order.rewardWithdrawn && (
                      <TouchableOpacity
                        style={styles.exactOrderWithdrawnBadge}
                        activeOpacity={0.7}
                        onPress={() => showToast('Reward points have already been credited/withdrawn to destination account.')}
                      >
                        <Text style={styles.exactOrderWithdrawnText}>Reward Withdrawn</Text>
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                          <Circle cx="12" cy="12" r="10" />
                          <Line x1="12" y1="16" x2="12" y2="12" />
                          <Line x1="12" y1="8" x2="12.01" y2="8" strokeWidth={2.4} />
                        </Svg>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Action Buttons Row */}
                {isInTransit && (
                  <View style={styles.exactOrderActionsRowEnd}>
                    <TouchableOpacity
                      style={styles.orderLavenderBtn}
                      activeOpacity={0.8}
                      onPress={() => showToast(`🚚 Live tracking for order ${order.id} with ${order.courier}`)}
                    >
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                        <Rect x="1" y="3" width="15" height="13" rx="1" />
                        <Polygon points="16 8 20 8 23 11 23 16 16 16 8" />
                        <Circle cx="5.5" cy="18.5" r="2.5" />
                        <Circle cx="18.5" cy="18.5" r="2.5" />
                      </Svg>
                      <Text style={styles.orderLavenderBtnText}>Track Order</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.orderCancelLightBtn}
                      activeOpacity={0.8}
                      onPress={() => showToast(`Order ${order.id} cancellation requested.`)}
                    >
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                        <Circle cx="12" cy="12" r="10" />
                        <Line x1="15" y1="9" x2="9" y2="15" />
                        <Line x1="9" y1="9" x2="15" y2="15" />
                      </Svg>
                      <Text style={styles.orderCancelLightBtnText}>Cancel Order</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {isDelivered && (
                  <View style={{ marginTop: 12 }}>
                    {order.returnWindowEnded ? (
                      /* Window Ended Layout (Matching Reference Photo 3) */
                      <View style={styles.exactOrderActionsRow}>
                        <View style={styles.orderWindowEndedBtn}>
                          <Text style={styles.orderWindowEndedBtnText}>7-Day Window Ended</Text>
                        </View>

                        <TouchableOpacity
                          style={styles.orderLightBtn}
                          activeOpacity={0.8}
                          onPress={() => showToast(`Rate product: ${order.title}`)}
                        >
                          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                            <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                          </Svg>
                          <Text style={styles.orderLightBtnText}>
                            {order.rating ? `${order.rating}★ Rated` : 'Rate Product'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.orderLightBtn}
                          activeOpacity={0.8}
                          onPress={() => showToast(`📥 Downloading Invoice for ${order.id}...`)}
                        >
                          <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                            <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <Polyline points="7 10 12 15 17 10" />
                            <Line x1="12" y1="15" x2="12" y2="3" />
                          </Svg>
                          <Text style={styles.orderLightBtnText}>Invoice</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      /* Within 7 Days Layout (Matching Reference Photo 2) */
                      <View style={{ gap: 8 }}>
                        <View style={styles.exactOrderActionsRow}>
                          <TouchableOpacity
                            style={styles.orderLavenderBtn}
                            activeOpacity={0.8}
                            onPress={() => showToast(`Exchange requested for ${order.id}`)}
                          >
                            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <Polyline points="23 4 23 10 17 10" />
                              <Path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                              <Polyline points="1 20 1 14 7 14" />
                              <Path d="M3.51 9a9 9 0 0 1 2.12-3.36L1 14" />
                            </Svg>
                            <Text style={styles.orderLavenderBtnText}>Exchange Item</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.orderLightBtn}
                            activeOpacity={0.8}
                            onPress={() => showToast(`Return requested for ${order.id}`)}
                          >
                            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <Polyline points="9 14 4 9 9 4" />
                              <Path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                            </Svg>
                            <Text style={styles.orderLightBtnText}>Return Item</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.orderLightBtn}
                            activeOpacity={0.8}
                            onPress={() => showToast(`Rate product: ${order.title}`)}
                          >
                            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </Svg>
                            <Text style={styles.orderLightBtnText}>
                              {order.rating ? `${order.rating}★ Rated` : 'Rate Product'}
                            </Text>
                          </TouchableOpacity>
                        </View>

                        <View style={styles.exactOrderActionsRowEnd}>
                          <TouchableOpacity
                            style={styles.orderLightBtn}
                            activeOpacity={0.8}
                            onPress={() => showToast(`📥 Downloading Invoice for ${order.id}...`)}
                          >
                            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                              <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                              <Polyline points="7 10 12 15 17 10" />
                              <Line x1="12" y1="15" x2="12" y2="3" />
                            </Svg>
                            <Text style={styles.orderLightBtnText}>Invoice</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  filterText: {
    fontSize: 12.5,
    color: '#64748b',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  orderList: {
    gap: 16,
  },
  exactOrderCard: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 20,
    padding: 16,
  },
  orderCardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderCardIdDateText: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderCardIdBold: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  orderCardDateText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
  },
  orderStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  orderStatusDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.5,
  },
  orderStatusBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  exactOrderProductBox: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#edf2f7',
    borderRadius: 16,
    padding: 12,
    marginTop: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  exactOrderProductImg: {
    width: 66,
    height: 66,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
  },
  exactOrderBrandTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#8c9ba8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  exactOrderTitleText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  exactOrderVariantText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  exactOrderPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  exactOrderPointsText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#0f172a',
  },
  exactOrderCashText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  exactOrderSubtext: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 12,
  },
  exactOrderDeliveredInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  exactOrderDeliveredSubtext: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
    marginRight: 8,
  },
  exactOrderWithdrawnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  exactOrderWithdrawnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  exactOrderActionsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  exactOrderActionsRowEnd: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  orderLavenderBtn: {
    height: 38,
    paddingHorizontal: 16,
    backgroundColor: '#f5f3ff',
    borderWidth: 1,
    borderColor: '#ede9fe',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  orderLavenderBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderLightBtn: {
    height: 38,
    paddingHorizontal: 15,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderLightBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
  },
  orderCancelLightBtn: {
    height: 38,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  orderCancelLightBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  orderWindowEndedBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#e2e8f0',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderWindowEndedBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
  },
});
