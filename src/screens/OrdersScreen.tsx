import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Modal,
  Clipboard,
} from 'react-native';
import Svg, { Path, Rect, Circle, Line, Polyline, Polygon } from 'react-native-svg';
import { apiRequest } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface OrdersScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export interface TrackingStep {
  step: string;
  date: string;
  done: boolean;
  current?: boolean;
}

export interface OrderItem {
  id: string;
  internalId?: string;
  title: string;
  brand: string;
  variant: string;
  image: string;
  price: string;
  totalAmount?: number;
  cashPaid?: string;
  date: string;
  deliveredDate?: string;
  returnWindowEnded?: boolean;
  status: 'PENDING' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  statusText: string;
  statusSubtext: string;
  rewardWithdrawn?: boolean;
  courier: string;
  trackingNumber?: string;
  trackingHistory?: TrackingStep[];
  rating?: number;
  canCancel?: boolean;
  items?: Array<{
    id: string;
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export default function OrdersScreen({ onNavigate, onBack }: OrdersScreenProps) {
  const { user, token } = useAuth();
  const [filter, setFilter] = useState<'all' | 'delivered' | 'transit' | 'cancelled'>('all');
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedOrderForTracking, setSelectedOrderForTracking] = useState<OrderItem | null>(null);

  const fetchOrders = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);

    try {
      const userPhone = user?.phone || '';
      const queryParam = userPhone ? `?phone=${encodeURIComponent(userPhone)}` : '';
      const res = await apiRequest<{
        success: boolean;
        orders: OrderItem[];
      }>(`/user/orders/my-orders${queryParam}`);

      if (res && res.success && Array.isArray(res.orders)) {
        setOrders(res.orders);
      } else {
        // If empty or non-array, set empty
        setOrders([]);
      }
    } catch (err: any) {
      console.warn('[OrdersScreen] Fetch error:', err.message);
      // Fallback empty list
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.phone]);

  useEffect(() => {
    fetchOrders(false);
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'delivered') return o.status === 'DELIVERED';
      if (filter === 'transit') return o.status === 'SHIPPED' || o.status === 'PACKED' || o.status === 'PENDING';
      if (filter === 'cancelled') return o.status === 'CANCELLED';
      return true;
    });
  }, [filter, orders]);

  const showToast = (msg: string) => {
    Alert.alert('Notice', msg);
  };

  const handleCopyAwb = (awb: string) => {
    try {
      Clipboard.setString(awb);
      Alert.alert('Copied', `AWB #${awb} copied to clipboard!`);
    } catch {
      Alert.alert('AWB Tracking ID', awb);
    }
  };

  const handleCancelOrder = (order: OrderItem) => {
    Alert.alert(
      'Cancel Order',
      `Are you sure you want to cancel order #${order.id}? Any CI Points or payment debited will be refunded immediately.`,
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Confirm Cancellation',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiRequest<{ success: boolean; message?: string }>(
                `/user/orders/${order.internalId || order.id}/cancel`,
                { method: 'POST' }
              );
              if (res && res.success) {
                Alert.alert('Success', 'Order cancelled successfully.');
                setSelectedOrderForTracking(null);
                fetchOrders(true);
              } else {
                throw new Error(res?.message || 'Failed to cancel order');
              }
            } catch (err: any) {
              Alert.alert('Cancellation Error', err.message || 'Unable to cancel order at this stage.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* ── TOP HEADER ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.5}>
            <Path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <TouchableOpacity
          onPress={() => fetchOrders(true)}
          style={styles.refreshBtn}
          activeOpacity={0.7}
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2}>
            <Path d="M23 4v6h-6M1 20v-6h6" strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* ── TABS ROW ── */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, filter === 'all' && styles.tabBtnActive]}
          onPress={() => setFilter('all')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, filter === 'all' && styles.tabTextActive]}>
            All ({orders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, filter === 'transit' && styles.tabBtnActive]}
          onPress={() => setFilter('transit')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, filter === 'transit' && styles.tabTextActive]}>
            In Transit ({orders.filter((o) => o.status === 'SHIPPED' || o.status === 'PACKED' || o.status === 'PENDING').length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, filter === 'delivered' && styles.tabBtnActive]}
          onPress={() => setFilter('delivered')}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, filter === 'delivered' && styles.tabTextActive]}>
            Delivered ({orders.filter((o) => o.status === 'DELIVERED').length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── SCROLLABLE LIST ── */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchOrders(true)} tintColor="#7c3aed" />}
      >
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.loadingText}>Fetching your orders...</Text>
          </View>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={1.5}>
                <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3 -4 z" />
                <Line x1="3" y1="6" x2="21" y2="6" />
                <Path d="M16 10a4 4 0 0 1-8 0" />
              </Svg>
            </View>
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'delivered'
                ? "You haven't received any deliveries yet."
                : filter === 'transit'
                ? "You don't have any orders in transit right now."
                : "You haven't placed any orders yet. Discover curated luxury on Cikka Mall."}
            </Text>
            <TouchableOpacity
              style={styles.exploreMallBtn}
              activeOpacity={0.85}
              onPress={() => onNavigate?.('mall')}
            >
              <Text style={styles.exploreMallText}>Explore Cikka Mall</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredOrders.map((order) => {
            const isDelivered = order.status === 'DELIVERED';
            const isCancelled = order.status === 'CANCELLED';
            const isInTransit = order.status === 'SHIPPED' || order.status === 'PACKED' || order.status === 'PENDING';

            return (
              <View key={order.id} style={styles.card}>
                {/* Top Row: Date, ID & Status Badge */}
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderDate}>{order.date}</Text>
                    <Text style={styles.orderIdText}>Order #{order.id}</Text>
                  </View>
                  <View style={styles.orderStatusBadge}>
                    <View
                      style={[
                        styles.orderStatusDot,
                        isInTransit && { backgroundColor: '#f59e0b' },
                        isDelivered && { backgroundColor: '#10b981' },
                        isCancelled && { backgroundColor: '#ef4444' },
                      ]}
                    />
                    <Text
                      style={[
                        styles.orderStatusBadgeText,
                        isInTransit && { color: '#b45309' },
                        isDelivered && { color: '#047857' },
                        isCancelled && { color: '#b91c1c' },
                      ]}
                    >
                      {order.statusText.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Middle Row: Product Image + Info */}
                <View style={styles.cardBody}>
                  <Image source={{ uri: order.image }} style={styles.productImage} />
                  <View style={styles.productInfo}>
                    <Text style={styles.productBrand} numberOfLines={1}>
                      {order.brand}
                    </Text>
                    <Text style={styles.productTitle} numberOfLines={2}>
                      {order.title}
                    </Text>
                    <Text style={styles.productPrice}>{order.price}</Text>
                  </View>
                </View>

                {/* Subtext info (tracking / delivery) */}
                <View style={styles.cardStatusSubRow}>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2}>
                    <Rect x="1" y="3" width="15" height="13" />
                    <Polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                    <Circle cx="5.5" cy="18.5" r="2.5" />
                    <Circle cx="18.5" cy="18.5" r="2.5" />
                  </Svg>
                  <Text style={styles.cardStatusSubtext} numberOfLines={1}>
                    {order.statusSubtext}
                  </Text>
                </View>

                {/* Card Action Buttons */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.trackOrderBtn}
                    activeOpacity={0.8}
                    onPress={() => setSelectedOrderForTracking(order)}
                  >
                    <Text style={styles.trackOrderBtnText}>View Tracking Timeline</Text>
                  </TouchableOpacity>

                  {isDelivered && (
                    <TouchableOpacity
                      style={styles.reviewOrderBtn}
                      activeOpacity={0.8}
                      onPress={() => {
                        const firstItem = order.items?.[0];
                        onNavigate?.('ratings-reviews', {
                          id: firstItem?.productId || order.id,
                          title: order.title,
                          brand: order.brand,
                          image: order.image,
                          autoOpenReviewModal: true,
                        });
                      }}
                    >
                      <Text style={styles.reviewOrderBtnText}>Write Review</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ── INTERACTIVE TRACKING TIMELINE MODAL ── */}
      <Modal
        visible={Boolean(selectedOrderForTracking)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedOrderForTracking(null)}
      >
        <CikkaBlurBackdrop
          inModal
          onPress={() => setSelectedOrderForTracking(null)}
        />
        <View style={styles.modalSheetContainer}>
          <View style={styles.modalDragHandle} />

          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Order Tracking</Text>
              <Text style={styles.modalSub}>Order #{selectedOrderForTracking?.id}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setSelectedOrderForTracking(null)}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.5}>
                <Path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
            {/* Courier & AWB Card */}
            <View style={styles.courierInfoCard}>
              <View style={styles.courierTopRow}>
                <Text style={styles.courierName}>{selectedOrderForTracking?.courier}</Text>
                {selectedOrderForTracking?.trackingNumber && (
                  <TouchableOpacity
                    style={styles.awbCopyBadge}
                    activeOpacity={0.7}
                    onPress={() => handleCopyAwb(selectedOrderForTracking.trackingNumber!)}
                  >
                    <Text style={styles.awbText}>AWB: {selectedOrderForTracking.trackingNumber}</Text>
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2.5}>
                      <Rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </Svg>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.courierSubtext}>
                Real-time automated status syncing via Cikka Logistics Hub.
              </Text>
            </View>

            {/* Stepper Timeline */}
            <View style={styles.timelineContainer}>
              <Text style={styles.timelineHeading}>Tracking Milestones</Text>
              {selectedOrderForTracking?.trackingHistory?.map((step, idx, arr) => (
                <View key={idx} style={styles.timelineRow}>
                  <View style={styles.timelineIndicatorCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        step.done && styles.timelineDotDone,
                        step.current && styles.timelineDotCurrent,
                      ]}
                    />
                    {idx < arr.length - 1 && (
                      <View
                        style={[
                          styles.timelineLine,
                          step.done && styles.timelineLineDone,
                        ]}
                      />
                    )}
                  </View>
                  <View style={styles.timelineContentCol}>
                    <Text
                      style={[
                        styles.timelineStepTitle,
                        step.done && styles.timelineStepTitleDone,
                        step.current && styles.timelineStepTitleCurrent,
                      ]}
                    >
                      {step.step}
                    </Text>
                    <Text style={styles.timelineStepDate}>{step.date}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Cancel Action if permitted */}
            {selectedOrderForTracking?.canCancel && (
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => handleCancelOrder(selectedOrderForTracking)}
              >
                <Text style={styles.cancelBtnText}>Cancel Order</Text>
              </TouchableOpacity>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070c',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 54,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  tabBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  tabBtnActive: {
    backgroundColor: '#0f172a',
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  scrollArea: {
    flex: 1,
    backgroundColor: '#050408',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '500',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  exploreMallBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
    backgroundColor: '#7c3aed',
  },
  exploreMallText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#120f18',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  orderDate: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  orderIdText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#f8fafc',
  },
  orderStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  orderStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  orderStatusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cardBody: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  productImage: {
    width: 70,
    height: 70,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: '#a78bfa',
    textTransform: 'uppercase',
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f8fafc',
    lineHeight: 18,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#10b981',
    marginTop: 2,
  },
  cardStatusSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cardStatusSubtext: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '500',
    flex: 1,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  trackOrderBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackOrderBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#f8fafc',
  },
  reviewOrderBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewOrderBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  modalSheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: SCREEN_HEIGHT * 0.82,
    backgroundColor: '#110e17',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  modalDragHandle: {
    width: 44,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f8fafc',
  },
  modalSub: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '500',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    paddingTop: 14,
  },
  courierInfoCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
    marginBottom: 20,
    gap: 6,
  },
  courierTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  courierName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#e2e8f0',
  },
  awbCopyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
  },
  awbText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#a78bfa',
  },
  courierSubtext: {
    fontSize: 11.5,
    color: '#94a3b8',
    lineHeight: 16,
  },
  timelineContainer: {
    paddingHorizontal: 6,
    marginBottom: 24,
  },
  timelineHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 16,
  },
  timelineRow: {
    flexDirection: 'row',
    minHeight: 56,
  },
  timelineIndicatorCol: {
    alignItems: 'center',
    width: 24,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  timelineDotDone: {
    backgroundColor: '#10b981',
  },
  timelineDotCurrent: {
    backgroundColor: '#7c3aed',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 4,
  },
  timelineLineDone: {
    backgroundColor: '#10b981',
  },
  timelineContentCol: {
    flex: 1,
    paddingLeft: 12,
    paddingBottom: 16,
  },
  timelineStepTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  timelineStepTitleDone: {
    color: '#e2e8f0',
    fontWeight: '700',
  },
  timelineStepTitleCurrent: {
    color: '#a78bfa',
    fontWeight: '800',
  },
  timelineStepDate: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  cancelBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ef4444',
  },
});
