import '@/utils/applyGlobalFont';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';

export interface SetuPaymentFailureData {
  amount?: string;
  billerName?: string;
  reason?: string;
  failedAt?: string;
  refId?: string;
}

export interface SetuPaymentFailureViewProps {
  data: SetuPaymentFailureData;
  onRetry: () => void;
  onClose: () => void;
}

const DEFAULT_REASON = "Payment wasn't completed in your UPI app";

function formatAmount(raw?: string): string | null {
  const num = parseFloat(String(raw || '').replace(/,/g, ''));
  if (!Number.isFinite(num) || num <= 0) return null;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(num) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function formatTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function SetuPaymentFailureView({ data, onRetry, onClose }: SetuPaymentFailureViewProps) {
  const insets = useSafeAreaInsets();
  const scale = useRef(new Animated.Value(0.6)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [scale, fade]);

  const amount = formatAmount(data.amount);
  const when = formatTime(data.failedAt);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <View style={styles.brandRow}>
        <Text style={styles.brand}>Cikka Pay</Text>
        <View style={styles.pill}><Text style={styles.pillText}>Bharat Connect</Text></View>
      </View>

      <Animated.View style={[styles.body, { opacity: fade }]}>
        <Animated.View style={[styles.xCircle, { transform: [{ scale }] }]}>
          <Svg width={30} height={30} viewBox="0 0 24 24">
            <Line x1="6" y1="6" x2="18" y2="18" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
            <Line x1="18" y1="6" x2="6" y2="18" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
          </Svg>
        </Animated.View>

        <Text style={styles.title}>Payment failed</Text>
        {amount ? <Text style={styles.amount}>{amount}</Text> : null}
        <Text style={styles.reason}>{data.reason || DEFAULT_REASON}</Text>

        {(data.billerName || when || data.refId) ? (
          <View style={styles.card}>
            {data.billerName ? <Row label="Biller" value={data.billerName} /> : null}
            {when ? <Row label="Attempted on" value={when} /> : null}
            {data.refId ? <Row label="Reference" value={data.refId} /> : null}
          </View>
        ) : null}

        <View style={styles.hint}>
          <Text style={styles.hintText}>
            If money was debited from your account, it will be refunded automatically by your bank within 3–5 working days.
          </Text>
        </View>
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.85} onPress={onRetry}>
          <Text style={styles.primaryText}>Try again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.7} onPress={onClose}>
          <Text style={styles.secondaryText}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFillObject, backgroundColor: '#FFFFFF', zIndex: 120 },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  brand: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F1F5F9' },
  pillText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  body: { flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 48 },
  xCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 20, fontSize: 20, fontWeight: '700', color: '#0F172A' },
  amount: { marginTop: 8, fontSize: 34, fontWeight: '800', color: '#0F172A' },
  reason: { marginTop: 8, fontSize: 14, color: '#64748B', textAlign: 'center' },
  card: { alignSelf: 'stretch', marginTop: 28, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, gap: 12 },
  rowLabel: { fontSize: 13, color: '#64748B' },
  rowValue: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: '#0F172A' },
  hint: { alignSelf: 'stretch', marginTop: 16, padding: 14, borderRadius: 12, backgroundColor: '#FEF2F2' },
  hintText: { fontSize: 12, lineHeight: 18, color: '#991B1B' },
  footer: { paddingHorizontal: 20, gap: 10 },
  primaryBtn: { height: 52, borderRadius: 14, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondaryBtn: { height: 48, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#475569', fontSize: 15, fontWeight: '600' },
});
