import { CachedImage as Image } from '../components/ui/CachedImage';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Clipboard,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import Svg, { Path, Rect, Circle, Line, Polyline, Polygon } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest, isApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { ChangeAddressSheet } from '@/components/orders/ChangeAddressSheet';

import { hitSlopFor } from '@/constants/touch';
export interface OrdersScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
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
  status: 'PENDING' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED' | 'EXCHANGE';
  statusText: string;
  statusSubtext: string;
  rewardWithdrawn?: boolean;
  courier: string;
  trackingNumber?: string;
  trackingHistory?: TrackingStep[];
  rating?: number;
  canCancel?: boolean;
  /** True only while PENDING with no courier booked (seller hasn't packed yet). */
  canEditAddress?: boolean;
  shippingAddress?: string | null;
  pincode?: string | null;
  items?: Array<{
    id: string;
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
}

const cleanCourierDisplay = (courier?: string): string => {
  if (!courier) return 'Standard Delivery';
  let cleaned = courier
    .replace(/\b(BlueDart|Delhivery|DTDC|FedEx|Ecom Express|Shadowfax|Xpressbees|India Post)(\s+Express)?\b/gi, '')
    .replace(/\s*\/\s*/g, ' ')
    .replace(/Courier partner/gi, '')
    .replace(/\s*\(?0\.5kg\)?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleaned || cleaned === '3PL') {
    return 'Standard Delivery';
  }
  cleaned = cleaned.replace(/^\((.*)\)$/, '$1').trim();
  return cleaned || 'Standard Delivery';
};

const STATUS_ORDER = ['PENDING', 'PACKED', 'SHIPPED', 'DELIVERED'];

/** Timeline derived from the order status (GET /user/orders returns no tracking history). */
const buildTrackingHistory = (order: OrderItem): TrackingStep[] => {
  if (Array.isArray(order.trackingHistory) && order.trackingHistory.length > 0) return order.trackingHistory;
  if (order.status === 'CANCELLED' || order.status === 'RETURNED' || order.status === 'EXCHANGE') {
    return [
      { step: 'Order placed', date: formatOrderDate(order.date), done: true },
      { step: order.statusText, date: order.statusSubtext, done: true, current: true },
    ];
  }
  const reached = Math.max(0, STATUS_ORDER.indexOf(order.status));
  return [
    { step: 'Order placed', date: formatOrderDate(order.date), done: true, current: reached === 0 },
    { step: 'Packed', date: reached >= 1 ? 'Ready for pickup' : 'Pending', done: reached >= 1, current: reached === 1 },
    { step: 'In transit', date: reached >= 2 ? cleanCourierDisplay(order.courier) || 'On the way' : 'Pending', done: reached >= 2, current: reached === 2 },
    {
      step: 'Delivered',
      date: order.deliveredDate ? formatOrderDate(order.deliveredDate) : reached >= 3 ? 'Delivered' : 'Pending',
      done: reached >= 3,
      current: reached === 3,
    },
  ];
};

/** The API sends ISO dates; older payloads may already be display strings. */
function formatOrderDate(value?: string): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function OrdersScreen({ onNavigate, onBack, data }: OrdersScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'delivered' | 'transit' | 'cancelled'>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedOrderForTracking, setSelectedOrderForTracking] = useState<OrderItem | null>(null);
  const [shipwayLoading, setShipwayLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const fetchOrders = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);

    try {
      // The signed-in buyer's own orders (user token; no phone lookup). Follows next_cursor.
      const all: OrderItem[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < 5; page++) {
        const query: string = cursor ? `?limit=50&cursor=${encodeURIComponent(cursor)}` : '?limit=50';
        const res: { success: boolean; orders: OrderItem[]; next_cursor?: string | null } = await apiRequest(
          `/user/orders/my-orders${query}`
        );
        if (!res?.success || !Array.isArray(res.orders)) break;
        all.push(...res.orders);
        cursor = res.next_cursor || null;
        if (!cursor) break;
      }
      setOrders(all);
      setLoadError('');
    } catch (err: any) {
      console.warn('[OrdersScreen] Fetch error:', err.message);
      setOrders([]);
      setLoadError(
        isApiError(err) && err.status === 401
          ? 'Please sign in to see your orders.'
          : 'Could not load your orders. Pull down to try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /** Fetch real-time Shipway tracking scans for an order (gracefully keeps fallback timeline in dev). */
  const fetchShipwayTracking = useCallback(async (order: OrderItem) => {
    setShipwayLoading(true);
    try {
      const swRes = await apiRequest<{
        success?: boolean;
        tracking?: {
          awbno?: string;
          awb?: string;
          courier?: string;
          courier_name?: string;
          current_status?: string;
          scans?: Array<{ status?: string; location?: string; time?: string; date?: string }>;
          shipment_track_activities?: Array<{ activity?: string; location?: string; date?: string }>;
        };
        data?: any;
      }>(`/shipway/tracking/${encodeURIComponent(order.id)}`).catch(() => null);

      const t = swRes?.tracking || swRes?.data;
      if (t) {
        const rawScans = Array.isArray(t.scans)
          ? t.scans
          : Array.isArray(t.shipment_track_activities)
            ? t.shipment_track_activities
            : [];
        const liveSteps: TrackingStep[] = rawScans.map((s: any, idx: number) => ({
          step: String(s.status || s.activity || 'In Transit'),
          date: [s.location, s.time || s.date].filter(Boolean).join(' • ') || 'Updated via Shipway',
          done: true,
          current: idx === 0,
        }));

        setSelectedOrderForTracking((current) => {
          if (!current || current.id !== order.id) return current;
          return {
            ...current,
            courier: t.courier_name || t.courier || current.courier,
            trackingNumber: t.awbno || t.awb || current.trackingNumber,
            statusSubtext: t.current_status || current.statusSubtext,
            ...(liveSteps.length > 0 ? { trackingHistory: liveSteps } : {}),
          };
        });
      }
    } catch {
      // Development fallback: buildTrackingHistory(order) renders clean status milestones
    } finally {
      setShipwayLoading(false);
    }
  }, []);

  /** Open one order and refresh it from GET /user/orders/:id + live Shipway tracking. */
  const openOrder = useCallback(async (order: OrderItem) => {
    setSelectedOrderForTracking(order);
    void fetchShipwayTracking(order);
    try {
      const res = await apiRequest<{ success: boolean; order?: OrderItem }>(
        `/user/orders/${encodeURIComponent(order.internalId || order.id)}`
      );
      if (res?.success && res.order) {
        const fresh = res.order;
        setSelectedOrderForTracking((current) => (current && current.id === order.id ? { ...current, ...fresh } : current));
        setOrders((prev) => prev.map((o) => (o.id === fresh.id ? fresh : o)));
      }
    } catch (err: any) {
      console.warn('[OrdersScreen] Order detail notice:', err?.message);
    }
  }, [fetchShipwayTracking]);

  useEffect(() => {
    fetchOrders(false);
  }, [fetchOrders]);

  const handledHighlightRef = useRef<string | null>(null);
  useEffect(() => {
    const rawTarget = data?.highlightOrderId || data?.orderNumber || '';
    const highlightId = typeof rawTarget === 'string' ? rawTarget.trim() : String(rawTarget || '').trim();
    if (!highlightId || loading || handledHighlightRef.current === highlightId) return;
    const lowerTarget = highlightId.toLowerCase();
    const match = orders.find(
      (o) =>
        o.id === highlightId ||
        o.internalId === highlightId ||
        o.id.toLowerCase() === lowerTarget ||
        (o.internalId && o.internalId.toLowerCase() === lowerTarget)
    );
    if (match) {
      handledHighlightRef.current = highlightId;
      openOrder(match);
    }
  }, [data?.highlightOrderId, data?.orderNumber, loading, orders, openOrder]);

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

  // Cancel before dispatch: POST /user/orders/:id/cancel (allowed only while PENDING / PACKED).
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const submitCancelOrder = async (order: OrderItem) => {
    const key = (order as any).internalId || order.id;
    setCancellingOrderId(order.id);
    try {
      const res = await apiRequest<{ success: boolean; refund?: { pointsRestored?: number; cashbackRestored?: number; cashRefunded?: number } }>(
        `/user/orders/${encodeURIComponent(key)}/cancel`,
        { method: 'POST', body: JSON.stringify({ reason: 'mind' }) }
      );
      if (!res?.success) throw new Error('Could not cancel this order. Please try again.');
      const r = res.refund || {};
      const parts = [
        r.pointsRestored ? `${r.pointsRestored.toLocaleString('en-IN')} CI Points are back in your Rewards Wallet.` : '',
        r.cashbackRestored ? `₹${r.cashbackRestored} cashback is back in your Rewards Wallet.` : '',
        r.cashRefunded ? `₹${r.cashRefunded} will reach your original payment method in 2 to 4 business days.` : '',
      ].filter(Boolean);
      setSelectedOrderForTracking(null);
      Alert.alert('Order cancelled', parts.join('\n\n') || `Order #${order.id} has been cancelled.`);
      fetchOrders(false);
    } catch (err: any) {
      const msg = (isApiError(err) && (err.body?.error || err.message)) || err?.message || 'Could not cancel this order. Please try again.';
      Alert.alert('Could not cancel', msg);
      fetchOrders(false);
    } finally {
      setCancellingOrderId(null);
    }
  };

  // ── Delivery address change (only before the seller packs) ──
  const [addressSheetOrder, setAddressSheetOrder] = useState<OrderItem | null>(null);
  const openAddressSupport = (order: OrderItem) => {
    setAddressSheetOrder(null);
    setSelectedOrderForTracking(null);
    onNavigate?.('help-support', { orderId: order.id, topic: 'address-change' });
  };

  const handleCancelOrder = (order: OrderItem) => {
    Alert.alert(
      'Cancel this order?',
      `Order #${order.id} will be cancelled. CI Points and cashback you used go back to your Rewards Wallet, and any amount you paid is refunded to the original payment method.`,
      [
        { text: 'Keep order', style: 'cancel' },
        { text: 'Cancel order', style: 'destructive', onPress: () => submitCancelOrder(order) },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* ── TOP HEADER ── */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 20) }]}>
        <TouchableOpacity accessibilityLabel="Go back"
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
        <TouchableOpacity accessibilityLabel="Refresh" hitSlop={hitSlopFor(36)}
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
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 16 + Math.max(insets.bottom, 12) }]}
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
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.5}>
                <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3 -4 z" />
                <Line x1="3" y1="6" x2="21" y2="6" />
                <Path d="M16 10a4 4 0 0 1-8 0" />
              </Svg>
            </View>
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptySubtitle}>
              {loadError
                ? loadError
                : filter === 'delivered'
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
            const imgUri = order.image || (order.items?.[0] as any)?.image || (order.items?.[0] as any)?.productImage || '';
            const showFallback = !imgUri || failedImages[order.id];

            return (
              <View
                key={order.id}
                style={{
                  flexDirection: 'row',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F1F5F9',
                }}
              >
                {/* Left: Large Rounded Product Image + Top-Left Black Status Pill */}
                <View
                  style={{
                    width: 114,
                    height: 118,
                    borderRadius: 18,
                    backgroundColor: '#F3F4F6',
                    overflow: 'hidden',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  {!showFallback ? (
                    <Image
                      source={{ uri: imgUri }}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [order.id]: true }))
                      }
                    />
                  ) : (
                    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={1.8}>
                      <Path d="M12 2L2 7l10 5 10-5-10-5z" fill="#0F172A" />
                      <Path d="M2 12l10 5 10-5" stroke="#64748B" />
                      <Path d="M2 17l10 5 10-5" stroke="#94A3B8" />
                    </Svg>
                  )}

                  <View
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      backgroundColor: '#09090B',
                      borderRadius: 999,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF' }}>
                      {order.statusText}
                    </Text>
                  </View>
                </View>

                {/* Right: Title, Subtitle, Price, Delivery Subtext & Black Pill CTA */}
                <View style={{ flex: 1, marginLeft: 14, justifyContent: 'space-between' }}>
                  <View>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A' }} numberOfLines={1}>
                      {order.title}
                    </Text>
                    <Text style={{ fontSize: 12.5, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                      {order.brand ? `${order.brand} · ` : ''}{formatOrderDate(order.date)}
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 4 }}>
                      {order.price}
                    </Text>
                    {!!order.statusSubtext && (
                      <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                        {order.statusSubtext}
                      </Text>
                    )}
                  </View>

                  <TouchableOpacity
                    style={{
                      marginTop: 10,
                      backgroundColor: '#09090B',
                      borderRadius: 999,
                      paddingVertical: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    activeOpacity={0.85}
                    onPress={() => openOrder(order)}
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.4 }}>
                      {isDelivered ? 'VIEW DETAILS' : 'TRACK ORDER'}
                    </Text>
                  </TouchableOpacity>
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
        animationType="fade"
        onRequestClose={() => setSelectedOrderForTracking(null)}
      >
        <CikkaBlurBackdrop
          inModal
          onPress={() => setSelectedOrderForTracking(null)}
        />
        <BottomSlideSheet visible={Boolean(selectedOrderForTracking)} style={[styles.modalSheetContainer, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
          <View style={styles.modalDragHandle} />

          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Order Tracking</Text>
              <Text style={styles.modalSub}>Order #{selectedOrderForTracking?.id}</Text>
            </View>
            <TouchableOpacity accessibilityLabel="Close tracking" hitSlop={hitSlopFor(32)}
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
                <Text style={styles.courierName}>{cleanCourierDisplay(selectedOrderForTracking?.courier)}</Text>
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
                {shipwayLoading
                  ? 'Syncing live courier status via Shipway…'
                  : 'Real-time automated status syncing via Shipway.'}
              </Text>
              {selectedOrderForTracking ? (
                <TouchableOpacity
                  onPress={() => fetchShipwayTracking(selectedOrderForTracking)}
                  activeOpacity={0.75}
                  style={{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: '#f5f3ff' }}
                >
                  <Text style={{ fontSize: 11.5, fontFamily: 'Inter_700Bold', color: '#7c3aed' }}>
                    {shipwayLoading ? 'Refreshing…' : '↻ Refresh Live Tracking'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {selectedOrderForTracking?.shippingAddress ? (
              <View style={[styles.courierInfoCard, { backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }]}>
                <Text style={styles.timelineStepDate}>DELIVERY ADDRESS</Text>
                <Text style={[styles.courierName, { fontSize: 13, fontWeight: '600' }]}>
                  {selectedOrderForTracking.shippingAddress}
                  {selectedOrderForTracking.pincode &&
                    !selectedOrderForTracking.shippingAddress.includes(selectedOrderForTracking.pincode)
                    ? `, ${selectedOrderForTracking.pincode}`
                    : ''}
                </Text>
              </View>
            ) : null}

            {selectedOrderForTracking?.canEditAddress ? (
              <TouchableOpacity
                style={styles.editAddressBtn}
                activeOpacity={0.8}
                onPress={() => setAddressSheetOrder(selectedOrderForTracking)}
              >
                <Text style={styles.editAddressBtnText}>Edit Shipping Address</Text>
              </TouchableOpacity>
            ) : selectedOrderForTracking &&
              (selectedOrderForTracking.status === 'PACKED' || selectedOrderForTracking.status === 'SHIPPED') ? (
              <TouchableOpacity activeOpacity={0.8} onPress={() => openAddressSupport(selectedOrderForTracking)}>
                <Text style={styles.addressSupportText}>
                  Already packed by the seller, so the address can't be edited here. Change address? Contact support →
                </Text>
              </TouchableOpacity>
            ) : null}

            {/* Stepper Timeline */}
            <View style={styles.timelineContainer}>
              <Text style={styles.timelineHeading}>Tracking Milestones</Text>
              {(selectedOrderForTracking ? buildTrackingHistory(selectedOrderForTracking) : []).map((step, idx, arr) => (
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

            {/* Shown only before dispatch (server sets canCancel for PENDING / PACKED) */}
            {selectedOrderForTracking?.canCancel && (
              <TouchableOpacity
                style={[styles.cancelBtn, cancellingOrderId === selectedOrderForTracking.id && { opacity: 0.6 }]}
                activeOpacity={0.8}
                disabled={cancellingOrderId === selectedOrderForTracking.id}
                onPress={() => handleCancelOrder(selectedOrderForTracking)}
              >
                <Text style={styles.cancelBtnText}>
                  {cancellingOrderId === selectedOrderForTracking.id ? 'Cancelling…' : 'Cancel Order'}
                </Text>
              </TouchableOpacity>
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </BottomSlideSheet>
      </Modal>

      <ChangeAddressSheet
        visible={!!addressSheetOrder}
        orderId={addressSheetOrder?.internalId || addressSheetOrder?.id || ''}
        currentAddress={addressSheetOrder?.shippingAddress}
        onClose={() => setAddressSheetOrder(null)}
        onAddNewAddress={() => {
          setAddressSheetOrder(null);
          setSelectedOrderForTracking(null);
          onNavigate?.('add-address', { from: 'orders' });
        }}
        onContactSupport={() => addressSheetOrder && openAddressSupport(addressSheetOrder)}
        onChanged={(r) => {
          const changed = new Set(r.updatedOrders);
          const apply = (o: OrderItem): OrderItem =>
            changed.has(o.id) ? { ...o, shippingAddress: r.shippingAddress, pincode: r.pincode } : o;
          setOrders((prev) => prev.map(apply));
          setSelectedOrderForTracking((cur) => (cur ? apply(cur) : cur));
          setAddressSheetOrder(null);
          Alert.alert(
            'Address updated',
            r.updatedOrders.length > 1
              ? `All ${r.updatedOrders.length} items from this checkout will be delivered to the new address.`
              : 'Your order will be delivered to the new address.'
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  editAddressBtn: {
    marginTop: 10,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    backgroundColor: '#faf5ff',
    alignItems: 'center',
  },
  editAddressBtnText: { fontSize: 13.5, fontWeight: '700', color: '#7c3aed' },
  addressSupportText: { marginTop: 10, fontSize: 12.5, lineHeight: 18, color: '#64748b' },
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    padding: 4,
    marginHorizontal: 18,
    marginTop: 8,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#09090B',
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: -0.1,
  },
  tabTextActive: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scrollArea: {
    flex: 1,
    backgroundColor: '#ffffff',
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
    color: '#64748b',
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
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748b',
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
    backgroundColor: 'rgba(226, 232, 240, 0.85)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.75)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        } as any)
      : {}),
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  orderDate: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  orderIdText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  orderStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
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
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productBrand: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7c3aed',
    textTransform: 'uppercase',
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 18,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#059669',
    marginTop: 2,
  },
  cardStatusSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cardStatusSubtext: {
    fontSize: 12,
    color: '#64748b',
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
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackOrderBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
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
    maxHeight: '82%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 20,
  },
  modalDragHandle: {
    width: 44,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#cbd5e1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    paddingTop: 14,
  },
  courierInfoCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.18)',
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
    color: '#0f172a',
  },
  awbCopyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(124, 58, 237, 0.12)',
  },
  awbText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7c3aed',
  },
  courierSubtext: {
    fontSize: 11.5,
    color: '#64748b',
    lineHeight: 16,
  },
  timelineContainer: {
    paddingHorizontal: 6,
    marginBottom: 24,
  },
  timelineHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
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
    backgroundColor: '#e2e8f0',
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
    backgroundColor: '#e2e8f0',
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
    color: '#94a3b8',
  },
  timelineStepTitleDone: {
    color: '#0f172a',
    fontWeight: '700',
  },
  timelineStepTitleCurrent: {
    color: '#7c3aed',
    fontWeight: '800',
  },
  timelineStepDate: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  cancelBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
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
