import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, Image
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface OrdersScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const ORDERS = [
  {
    id: '8291',
    item: 'Sony WH-1000XM5 Headphones',
    brand: 'Sony',
    pts: '2,499 pts',
    status: 'Delivered',
    date: '15 Aug 2026',
    statusColor: '#22C55E',
    img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&q=80',
  },
  {
    id: '8284',
    item: 'Nike Air Jordan 1 Retro',
    brand: 'Nike',
    pts: '1,300 pts',
    status: 'In Transit',
    date: '12 Aug 2026',
    statusColor: '#3B82F6',
    img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&q=80',
  },
];

export default function OrdersScreen({ onNavigate, onBack }: OrdersScreenProps) {
  const [filter, setFilter] = useState<'all' | 'delivered' | 'transit'>('all');

  const filteredOrders = ORDERS.filter(o => {
    if (filter === 'delivered') return o.status === 'Delivered';
    if (filter === 'transit') return o.status === 'In Transit';
    return true;
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'transit' && styles.filterChipActive]}
          onPress={() => setFilter('transit')}
        >
          <Text style={[styles.filterText, filter === 'transit' && styles.filterTextActive]}>In Transit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'delivered' && styles.filterChipActive]}
          onPress={() => setFilter('delivered')}
        >
          <Text style={[styles.filterText, filter === 'delivered' && styles.filterTextActive]}>Delivered</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.orderList}>
          {filteredOrders.map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderTop}>
                <Image source={{ uri: order.img }} style={styles.itemImg} resizeMode="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.brandText}>{order.brand}</Text>
                  <Text style={styles.itemName}>{order.item}</Text>
                  <Text style={styles.ptsText}>{order.pts}</Text>
                </View>
              </View>

              <View style={styles.orderDivider} />

              <View style={styles.orderBottom}>
                <View style={styles.statusWrap}>
                  <View style={[styles.statusDot, { backgroundColor: order.statusColor }]} />
                  <Text style={[styles.statusText, { color: order.statusColor }]}>{order.status}</Text>
                </View>
                <Text style={styles.dateText}>{order.date}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  filterRow: {
    flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  filterChipActive: {
    backgroundColor: '#7C3AED', borderColor: '#7C3AED',
  },
  filterText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
  filterTextActive: { color: '#fff', fontWeight: '700' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  orderList: { gap: 14 },
  orderCard: {
    backgroundColor: '#13111C',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18, padding: 16,
  },
  orderTop: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  itemImg: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#1E1E1E' },
  brandText: { fontSize: 10, color: '#A78BFA', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 },
  itemName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 4 },
  ptsText: { fontSize: 13, fontWeight: '700', color: '#FBBF24' },

  orderDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: 12 },

  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontWeight: '700' },
  dateText: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
});
