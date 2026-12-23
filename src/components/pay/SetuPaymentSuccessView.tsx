import '@/utils/applyGlobalFont';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline, Line, Circle } from 'react-native-svg';
import ViewShot, { captureRef } from 'react-native-view-shot';

import { runTryAsync } from '@/utils/tryFlow';
export interface SetuPaymentSuccessData {
  amount: string;
  title: string;
  completedAt: string;
  bConnectTxnId: string;
  billerName: string;
  customerName: string;
  paidVia: string;
  category: string;
}

export interface SetuPaymentSuccessViewProps {
  data: SetuPaymentSuccessData;
  onDone: () => void;
  /** Rewards this payment earned (from the server's decision). Shows the "Collect Rewards" button. */
  reward?: { cashback: number; ciPoints: number } | null;
  /** Still waiting for the server's reward decision (shows a quiet "Checking rewards…" line). */
  rewardChecking?: boolean;
  onCollectRewards?: () => void;
}

const CONFETTI_DOTS = [
  { x: 33, y: 10, r: 5, c: '#F59E0B' },
  { x: 24, y: 38, r: 3.5, c: '#3B82F6' },
  { x: 28, y: 70, r: 3, c: '#EC4899' },
  { x: 63, y: 6, r: 3, c: '#EF4444' },
  { x: 69, y: 34, r: 4.5, c: '#14B8A6' },
  { x: 66, y: 74, r: 3.5, c: '#F59E0B' },
  { x: 74, y: 56, r: 2.5, c: '#8B5CF6' },
];

function formatSuccessAmount(raw: string): string {
  const num = parseFloat(String(raw || '0').replace(/,/g, ''));
  if (!Number.isFinite(num) || num <= 0) return '₹0';
  if (Number.isInteger(num)) {
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const SetuPaymentSuccessView: React.FC<SetuPaymentSuccessViewProps> = ({ data, onDone, reward, rewardChecking, onCollectRewards }) => {
  const insets = useSafeAreaInsets();
  const receiptShotRef = useRef<ViewShot>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const checkScale = useState(() => new Animated.Value(0.3))[0];
  const checkOpacity = useState(() => new Animated.Value(0))[0];
  const ringScale = useState(() => new Animated.Value(0.75))[0];
  const ringOpacity = useState(() => new Animated.Value(0.55))[0];
  const contentY = useState(() => new Animated.Value(20))[0];
  const contentOpacity = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(checkOpacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(80),
        Animated.parallel([
          Animated.timing(contentY, {
            toValue: 0,
            duration: 380,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 320,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 1.45,
          duration: 1600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 1600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [checkOpacity, checkScale, contentOpacity, contentY, ringOpacity, ringScale]);

  const handleDownloadReceipt = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    return await runTryAsync(async () => {
      if (Platform.OS !== 'web' && receiptShotRef.current) {
        const uri = await captureRef(receiptShotRef, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
        });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: 'Download Payment Receipt',
          });
          return;
        }
      }
      await Share.share({
        title: 'Cikka Pay Payment Receipt',
        message: [
          `Cikka Pay · Bharat Connect Receipt`,
          `Amount Paid: ${formatSuccessAmount(data.amount)}`,
          `Status: ${data.title}`,
          data.completedAt ? `Completed on: ${data.completedAt}` : '',
          data.bConnectTxnId ? `B-Connect Transaction ID: ${data.bConnectTxnId}` : '',
          data.billerName ? `Biller: ${data.billerName}` : '',
          data.customerName ? `Customer name: ${data.customerName}` : '',
          `Paid via: ${data.paidVia || 'UPI'}`,
        ]
          .filter(Boolean)
          .join('\n'),
      });
    }, async () => {
      // User dismissed share sheet
    }, async () => {
      setIsDownloading(false);
    });
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20), paddingBottom: Math.max(insets.bottom, 20) }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Minimal Brand Header */}
        <View style={styles.brandRow}>
          <Text style={styles.brandText}>Cikka Pay</Text>
          <View style={styles.verifiedPill}>
            <View style={styles.verifiedDot} />
            <Text style={styles.verifiedPillText}>Bharat Connect</Text>
          </View>
        </View>

        {/* Animated Checkmark + Receipt Card (captured for Download Receipt) */}
        <ViewShot ref={receiptShotRef} options={{ format: 'png', quality: 1 }} style={styles.captureWrap}>
          <View style={styles.checkArea}>
            {/* Celebration dots around the check (like Setu's own success page) */}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: checkOpacity }]}>
              {CONFETTI_DOTS.map((d, i) => (
                <View key={i} style={{ position: 'absolute', left: `${d.x}%`, top: `${d.y}%`, width: d.r * 2, height: d.r * 2, borderRadius: d.r, backgroundColor: d.c }} />
              ))}
            </Animated.View>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  opacity: ringOpacity,
                  transform: [{ scale: ringScale }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.checkCircle,
                {
                  opacity: checkOpacity,
                  transform: [{ scale: checkScale }],
                },
              ]}
            >
              <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="20 6 9 17 4 12" />
              </Svg>
            </Animated.View>
          </View>

          <Animated.View
            style={[
              styles.heroTextWrap,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentY }],
              },
            ]}
          >
            <Text style={styles.amountText}>{formatSuccessAmount(data.amount)}</Text>
            <Text style={styles.titleText}>{data.title || 'Payment successful!'}</Text>
            {Boolean(data.completedAt) && (
              <Text style={styles.completedText}>Completed on {data.completedAt}</Text>
            )}
          </Animated.View>

          <Animated.View
            style={[
              styles.detailsCard,
              {
                opacity: contentOpacity,
                transform: [{ translateY: contentY }],
              },
            ]}
          >
            <Text style={styles.detailsHeading}>Payment details</Text>

            {Boolean(data.bConnectTxnId) && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>B-Connect Transaction ID</Text>
                <Text style={styles.detailValue} selectable>{data.bConnectTxnId}</Text>
              </View>
            )}

            {Boolean(data.billerName) && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Biller</Text>
                <Text style={styles.detailValue}>{data.billerName}</Text>
              </View>
            )}

            {Boolean(data.customerName) && (
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Customer name</Text>
                <Text style={styles.detailValue}>{data.customerName}</Text>
              </View>
            )}

            <View style={[styles.detailItem, { marginBottom: 0 }]}>
              <Text style={styles.detailLabel}>Paid via</Text>
              <Text style={styles.detailValue}>{data.paidVia || 'UPI'}</Text>
            </View>
          </Animated.View>
        </ViewShot>

        {/* Download Receipt Action */}
        <Animated.View
          style={[
            styles.actionsWrap,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentY }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.downloadBtn}
            activeOpacity={0.75}
            onPress={handleDownloadReceipt}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <ActivityIndicator size="small" color="#2563EB" />
            ) : (
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <Polyline points="7 10 12 15 17 10" />
                <Line x1="12" y1="15" x2="12" y2="3" />
              </Svg>
            )}
            <Text style={styles.downloadBtnText}>
              {isDownloading ? 'Preparing receipt…' : 'Download receipt'}
            </Text>
          </TouchableOpacity>

          <View style={styles.hintBox}>
            <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="12" cy="12" r="10" />
              <Line x1="12" y1="16" x2="12" y2="12" />
              <Line x1="12" y1="8" x2="12.01" y2="8" />
            </Svg>
            <Text style={styles.hintText}>
              You can view your receipts in Payment History in Cikka Pay or on your Profile page.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      <View style={[styles.footerBar, { paddingBottom: Math.max(insets.bottom + 10, 18) }]}>
        {reward && (reward.ciPoints > 0 || reward.cashback > 0) ? (
          <>
            <TouchableOpacity style={styles.collectBtn} activeOpacity={0.88} onPress={onCollectRewards}>
              <Text style={styles.collectBtnText}>Collect Rewards</Text>
              <Text style={styles.collectBtnSub}>
                {[
                  reward.cashback > 0 ? `₹${reward.cashback.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '',
                  reward.ciPoints > 0 ? `${reward.ciPoints.toLocaleString('en-IN')} CI Points` : '',
                ].filter(Boolean).join('  ·  ')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.doneLink} activeOpacity={0.7} onPress={onDone}>
              <Text style={styles.doneLinkText}>Done</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {rewardChecking ? <Text style={styles.checkingText}>Checking your rewards…</Text> : null}
            <TouchableOpacity style={styles.doneBtn} activeOpacity={0.85} onPress={onDone}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF',
    zIndex: 120,
    justifyContent: 'space-between',
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingBottom: 24,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 12,
  },
  brandText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  verifiedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  verifiedPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  captureWrap: {
    backgroundColor: '#FFFFFF',
    paddingTop: 8,
    paddingBottom: 6,
  },
  checkArea: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 92,
    marginBottom: 8,
  },
  pulseRing: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(22, 163, 74, 0.16)',
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  heroTextWrap: {
    alignItems: 'center',
    marginBottom: 22,
  },
  amountText: {
    fontSize: 34,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.8,
  },
  titleText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 6,
  },
  completedText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 6,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  detailsHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  detailItem: {
    marginBottom: 14,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  actionsWrap: {
    marginTop: 18,
    alignItems: 'center',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  downloadBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#2563EB',
  },
  hintBox: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    width: '100%',
  },
  hintText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#475569',
    lineHeight: 18,
  },
  footerBar: {
    paddingHorizontal: 22,
    paddingTop: 10,
    backgroundColor: '#FFFFFF',
  },
  doneBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  collectBtn: {
    borderRadius: 16,
    paddingVertical: 12,
    backgroundColor: '#6D28D9',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6D28D9',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  collectBtnText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.1 },
  collectBtnSub: { marginTop: 2, fontSize: 12.5, fontWeight: '600', color: 'rgba(255,255,255,0.82)' },
  doneLink: { alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  doneLinkText: { fontSize: 14.5, fontWeight: '700', color: '#475569' },
  checkingText: { textAlign: 'center', fontSize: 12.5, fontWeight: '500', color: '#94A3B8', marginBottom: 10 },
});

export default SetuPaymentSuccessView;

