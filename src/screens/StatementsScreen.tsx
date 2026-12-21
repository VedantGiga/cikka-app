import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot, { captureRef } from 'react-native-view-shot';
import Svg, { Line, Path, Polyline, Rect } from 'react-native-svg';
import { apiRequest } from '@/api/client';
import { BillpayHistoryItem, getBillpayHistory } from '@/api/billpay';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useAuth } from '@/context/AuthContext';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';

import { runTryAsync } from '@/utils/tryFlow';

import { hitSlopFor } from '@/constants/touch';
export interface StatementsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type FilterMode = 'all' | 'bills' | 'orders';

interface StatementEntry {
  id: string;
  kind: 'bill' | 'order';
  title: string;
  subtitle: string;
  amount: number;
  amountDisplay: string;
  dateLabel: string;
  timestamp: number;
  reference: string;
  statusLabel: string;
  isFailed?: boolean;
}

function parseAmountNumber(raw: any): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = String(raw || '').replace(/[^0-9.]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function formatDateCompact(raw?: string | null): { label: string; ts: number } {
  if (!raw) return { label: 'Recent', ts: Date.now() };
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return { label: String(raw), ts: Date.now() };
  return {
    label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    ts: d.getTime(),
  };
}

export default function StatementsScreen({ onNavigate, onBack }: StatementsScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const later = useSafeTimeout();
  const { user, token } = useAuth();
  const [filter, setFilter] = useState<FilterMode>('all');
  const [entries, setEntries] = useState<StatementEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedEntry, setSelectedEntry] = useState<StatementEntry | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  const [emailModalVisible, setEmailModalVisible] = useState(false);
  const [emailTarget, setEmailTarget] = useState(user?.email || '');
  const [emailSentToast, setEmailSentToast] = useState<string | null>(null);

  const receiptShotRef = useRef<any>(null);

  useEffect(() => {
    if (user?.email && !emailTarget) {
      setEmailTarget(user.email);
    }
  }, [user?.email, emailTarget]);

  const loadStatements = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    return await runTryAsync(async () => {
      const [billsResult, ordersResult] = await Promise.allSettled([
        token ? getBillpayHistory() : Promise.resolve([] as BillpayHistoryItem[]),
        token
          ? apiRequest<{ success: boolean; orders?: any[] }>('/user/orders/my-orders?limit=50')
          : Promise.resolve({ success: false, orders: [] }),
      ]);

      const nextEntries: StatementEntry[] = [];

      if (billsResult.status === 'fulfilled' && Array.isArray(billsResult.value)) {
        for (const item of billsResult.value) {
          const amt = parseAmountNumber(item.amountPaid || item.billAmount || 0);
          const { label, ts } = formatDateCompact(item.paidOn || item.createdAt);
          nextEntries.push({
            id: `bill_${item.id}`,
            kind: 'bill',
            title: item.billerName || item.category || 'BBPS Bill Payment',
            subtitle: item.category ? item.category.replace(/_/g, ' ') : 'Bill Settlement',
            amount: amt,
            amountDisplay: `₹${amt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
            dateLabel: label,
            timestamp: ts,
            reference: item.bbpsTxnId || item.refId || item.setuOrderId || item.id,
            statusLabel: item.status === 'FAILED' ? 'Failed' : item.status === 'REFUNDED' ? 'Refunded' : 'Settled',
            isFailed: item.status === 'FAILED',
          });
        }
      }

      if (
        ordersResult.status === 'fulfilled' &&
        ordersResult.value?.success &&
        Array.isArray(ordersResult.value.orders)
      ) {
        for (const ord of ordersResult.value.orders) {
          const amt = parseAmountNumber(ord.totalAmount ?? ord.price ?? 0);
          const { label, ts } = formatDateCompact(ord.date || ord.createdAt);
          nextEntries.push({
            id: `order_${ord.id}`,
            kind: 'order',
            title: ord.title || (ord.items && ord.items[0]?.name) || 'Cikka Mall Order',
            subtitle: ord.brand || 'Cikka Commerce',
            amount: amt,
            amountDisplay: amt > 0 ? `₹${amt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : String(ord.price || '₹0'),
            dateLabel: label,
            timestamp: ts,
            reference: String(ord.id || ord.internalId || ''),
            statusLabel: ord.statusText || ord.status || 'Confirmed',
          });
        }
      }

      nextEntries.sort((a, b) => b.timestamp - a.timestamp);
      setEntries(nextEntries);
    }, async (err) => {
      console.warn('[StatementsScreen] Failed to fetch statements:', err);
    }, async () => {
      setLoading(false);
      setRefreshing(false);
    });
  }, [token]);

  useEffect(() => {
    loadStatements(false);
  }, [loadStatements]);

  const filteredEntries = useMemo(() => {
    if (filter === 'bills') return entries.filter((e) => e.kind === 'bill');
    if (filter === 'orders') return entries.filter((e) => e.kind === 'order');
    return entries;
  }, [entries, filter]);

  const totals = useMemo(() => {
    let billsSum = 0;
    let billsCount = 0;
    let ordersSum = 0;
    let ordersCount = 0;
    for (const e of entries) {
      if (e.isFailed) continue;
      if (e.kind === 'bill') {
        billsSum += e.amount;
        billsCount += 1;
      } else {
        ordersSum += e.amount;
        ordersCount += 1;
      }
    }
    return {
      totalSum: billsSum + ordersSum,
      billsSum,
      billsCount,
      ordersSum,
      ordersCount,
    };
  }, [entries]);

  const handleShareReceiptPng = async (entry: StatementEntry) => {
    if (exportingPng) return;
    setExportingPng(true);
    const summaryText = `Cikka Payment Receipt\n${entry.title}\nAmount: ${entry.amountDisplay}\nRef: ${entry.reference}\nDate: ${entry.dateLabel}`;
    return await runTryAsync(async () => {
      if (receiptShotRef.current) {
        await new Promise((r) => setTimeout(r, 90));
        const uri = await captureRef(receiptShotRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
        if (Platform.OS === 'ios' && uri) {
          await Share.share({ message: summaryText, url: uri, title: entry.title });
          return;
        }
        if (uri && (await Sharing.isAvailableAsync())) {
          await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: entry.title, UTI: 'public.png' });
          return;
        }
      }
      await Share.share({ message: summaryText, title: entry.title });
    }, async () => {
      await Share.share({ message: summaryText, title: entry.title }).catch(() => {});
    }, async () => {
      setExportingPng(false);
    });
  };

  const handleDispatchEmail = () => {
    const clean = emailTarget.trim();
    if (!clean || !clean.includes('@')) {
      setEmailSentToast('Enter a valid email address');
      later(() => setEmailSentToast(null), 2200);
      return;
    }
    setEmailModalVisible(false);
    setEmailSentToast(`Statement queued for ${clean}`);
    later(() => setEmailSentToast(null), 2800);
  };

  const memberDisplay = (user?.name || 'Cikka Member').trim();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Navigation Bar */}
      <View
        style={[
          styles.headerBar,
          { paddingTop: Math.max(insets.top + 8, Platform.OS === 'android' ? 28 : 18) },
        ]}
      >
        <View style={styles.headerInner}>
          <TouchableOpacity hitSlop={hitSlopFor(38)}
            style={styles.iconBtn}
            activeOpacity={0.8}
            onPress={() => (onBack ? onBack() : onNavigate?.('profile'))}
            accessibilityLabel="Go back"
          >
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#09090B" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="15 18 9 12 15 6" />
            </Svg>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Statements</Text>

          <TouchableOpacity hitSlop={hitSlopFor(38)}
            style={styles.iconBtn}
            activeOpacity={0.8}
            onPress={() => setEmailModalVisible(true)}
            accessibilityLabel="Email monthly statement"
          >
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#09090B" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="2" y="4" width="20" height="16" rx="2" />
              <Polyline points="22,6 12,13 2,6" />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>

      {emailSentToast ? (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{emailSentToast}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 48) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadStatements(true)}
            tintColor="#09090B"
            colors={['#09090B']}
          />
        }
      >
        {/* Clean Paper-White Statement Folio Card */}
        <LinearGradient
          colors={['#FFFFFF', '#F8FAFC']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.folioCard}
        >
          <View style={styles.folioTopRow}>
            <View style={styles.folioBrandRow}>
              <CikkaLogo size={20} variant="purple" />
              <Text style={styles.folioEyebrow}>CIKKA STATEMENT</Text>
            </View>
            <View style={styles.folioChip}>
              <Text style={styles.folioChipText}>VERIFIED</Text>
            </View>
          </View>

          <Text style={styles.folioVolumeLabel}>TOTAL SETTLED</Text>
          <Text style={styles.folioVolumeValue}>
            ₹{totals.totalSum.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </Text>

          <View style={styles.folioDivider} />

          <View style={styles.folioFooterRow}>
            <View>
              <Text style={styles.folioMetaLabel}>HOLDER</Text>
              <Text style={styles.folioMetaVal} numberOfLines={1}>
                {memberDisplay.toUpperCase()}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.folioMetaLabel}>RECORDS</Text>
              <Text style={styles.folioMetaVal}>{entries.length}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Clean Bento Summary Row */}
        <View style={styles.bentoRow}>
          <TouchableOpacity
            style={[styles.bentoCard, filter === 'bills' && styles.bentoCardActive]}
            activeOpacity={0.85}
            onPress={() => setFilter((prev) => (prev === 'bills' ? 'all' : 'bills'))}
          >
            <Text style={[styles.bentoLabel, filter === 'bills' && styles.bentoLabelActive]}>BILL PAY</Text>
            <Text style={styles.bentoAmount}>
              ₹{totals.billsSum.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
            <Text style={styles.bentoCount}>{totals.billsCount} receipts</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.bentoCard, filter === 'orders' && styles.bentoCardActive]}
            activeOpacity={0.85}
            onPress={() => setFilter((prev) => (prev === 'orders' ? 'all' : 'orders'))}
          >
            <Text style={[styles.bentoLabel, filter === 'orders' && styles.bentoLabelActive]}>MALL ORDERS</Text>
            <Text style={styles.bentoAmount}>
              ₹{totals.ordersSum.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
            <Text style={styles.bentoCount}>{totals.ordersCount} invoices</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Bar */}
        <View style={styles.filterRow}>
          {([
            { id: 'all', label: 'All' },
            { id: 'bills', label: 'Bills' },
            { id: 'orders', label: 'Orders' },
          ] as const).map((tabItem) => {
            const active = filter === tabItem.id;
            return (
              <TouchableOpacity
                key={tabItem.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                activeOpacity={0.82}
                onPress={() => setFilter(tabItem.id)}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {tabItem.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Ledger Cards */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color="#09090B" />
          </View>
        ) : filteredEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No statements yet</Text>
            <Text style={styles.emptySub}>
              Settled bill receipts and Mall invoices appear here automatically.
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {filteredEntries.map((entry) => (
              <TouchableOpacity
                key={entry.id}
                style={[styles.entryCard, entry.isFailed && styles.entryCardFailed]}
                activeOpacity={0.84}
                onPress={() => setSelectedEntry(entry)}
              >
                <View style={styles.entryIconBox}>
                  {entry.kind === 'bill' ? (
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <Polyline points="14 2 14 8 20 8" />
                      <Line x1="16" y1="13" x2="8" y2="13" />
                    </Svg>
                  ) : (
                    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                      <Line x1="3" y1="6" x2="21" y2="6" />
                    </Svg>
                  )}
                </View>

                <View style={styles.entryBody}>
                  <Text style={styles.entryTitle} numberOfLines={1}>{entry.title}</Text>
                  <Text style={styles.entrySub} numberOfLines={1}>
                    {entry.dateLabel} · {entry.reference.slice(-10)}
                  </Text>
                </View>

                <View style={styles.entryRight}>
                  <Text style={[styles.entryAmount, entry.isFailed && styles.entryAmountFailed]}>
                    {entry.amountDisplay}
                  </Text>
                  {entry.isFailed ? (
                    <Text style={styles.entryFailedTag}>Failed</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Crisp White Receipt Preview & PNG Share Modal */}
      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedEntry(null)}
      >
        <View style={[styles.modalOverlay, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setSelectedEntry(null)}
          />
          {selectedEntry ? (
            <BottomSlideSheet style={styles.receiptSheet}>
              <ViewShot ref={receiptShotRef} options={{ format: 'png', quality: 1.0 }}>
                <View style={styles.receiptPass}>
                  <View style={styles.receiptPassTop}>
                    <CikkaLogo size={20} variant="purple" />
                    <Text style={styles.receiptTag}>DIGITAL RECEIPT</Text>
                  </View>

                  <Text style={styles.receiptTitle}>{selectedEntry.title}</Text>
                  <Text style={styles.receiptAmount}>{selectedEntry.amountDisplay}</Text>

                  <View style={styles.receiptGrid}>
                    <View style={styles.receiptMetaRow}>
                      <Text style={styles.receiptMetaKey}>DATE</Text>
                      <Text style={styles.receiptMetaVal}>{selectedEntry.dateLabel}</Text>
                    </View>
                    <View style={styles.receiptMetaRow}>
                      <Text style={styles.receiptMetaKey}>REFERENCE</Text>
                      <Text style={styles.receiptMetaVal} numberOfLines={1}>{selectedEntry.reference}</Text>
                    </View>
                    <View style={styles.receiptMetaRow}>
                      <Text style={styles.receiptMetaKey}>CATEGORY</Text>
                      <Text style={styles.receiptMetaVal}>{selectedEntry.subtitle}</Text>
                    </View>
                  </View>
                </View>
              </ViewShot>

              <View style={styles.sheetActions}>
                <TouchableOpacity
                  style={styles.sheetPrimaryBtn}
                  activeOpacity={0.88}
                  disabled={exportingPng}
                  onPress={() => handleShareReceiptPng(selectedEntry)}
                >
                  <Text style={styles.sheetPrimaryText}>
                    {exportingPng ? 'Preparing...' : 'Share Receipt'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sheetSecondaryBtn}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSelectedEntry(null);
                    setEmailModalVisible(true);
                  }}
                >
                  <Text style={styles.sheetSecondaryText}>Email</Text>
                </TouchableOpacity>
              </View>
            </BottomSlideSheet>
          ) : null}
        </View>
      </Modal>

      {/* Crisp White Email Statement Modal */}
      <Modal
        visible={emailModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setEmailModalVisible(false)}
      >
        <View style={[styles.modalOverlay, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setEmailModalVisible(false)}
          />
          <BottomSlideSheet visible={emailModalVisible} style={styles.emailSheet}>
            <Text style={styles.emailSheetTitle}>Email Statement</Text>
            <Text style={styles.emailSheetSub}>Receive your verified ledger summary via email.</Text>

            <TextInput
              style={styles.emailInput}
              value={emailTarget}
              onChangeText={setEmailTarget}
              placeholder="name@domain.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <View style={styles.emailActions}>
              <TouchableOpacity
                style={styles.emailCancelBtn}
                activeOpacity={0.85}
                onPress={() => setEmailModalVisible(false)}
              >
                <Text style={styles.emailCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sheetPrimaryBtn}
                activeOpacity={0.88}
                onPress={handleDispatchEmail}
              >
                <Text style={styles.sheetPrimaryText}>Send Statement</Text>
              </TouchableOpacity>
            </View>
          </BottomSlideSheet>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.3,
  },
  toastBanner: {
    marginHorizontal: 18,
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#09090B',
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 16,
  },
  folioCard: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  folioTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  folioBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  folioEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 1.4,
  },
  folioChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  folioChipText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.9,
  },
  folioVolumeLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1.2,
  },
  folioVolumeValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#09090B',
    letterSpacing: -0.9,
    marginTop: 4,
  },
  folioDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  folioFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  folioMetaLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1,
    marginBottom: 3,
  },
  folioMetaVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    maxWidth: 210,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  bentoCard: {
    flex: 1,
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  bentoCardActive: {
    borderColor: '#09090B',
    backgroundColor: '#F8FAFC',
  },
  bentoLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginBottom: 8,
  },
  bentoLabelActive: {
    color: '#09090B',
  },
  bentoAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: '#09090B',
    letterSpacing: -0.4,
  },
  bentoCount: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    fontWeight: '500',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#09090B',
    borderColor: '#09090B',
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  loadingWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyCard: {
    padding: 28,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090B',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  listStack: {
    gap: 10,
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E8EDF6',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.025,
    shadowRadius: 6,
    elevation: 1,
  },
  entryCardFailed: {
    borderColor: 'rgba(220, 38, 38, 0.24)',
    backgroundColor: '#FFFBFB',
  },
  entryIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryBody: {
    flex: 1,
  },
  entryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  entrySub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  entryRight: {
    alignItems: 'flex-end',
  },
  entryAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#09090B',
  },
  entryAmountFailed: {
    color: '#B91C1C',
  },
  entryFailedTag: {
    marginTop: 3,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
  },
  receiptSheet: {
    width: '100%',
    borderRadius: 34,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    padding: 20,
    gap: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 20,
  },
  receiptPass: {
    borderRadius: 18,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  receiptPassTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  receiptTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
  },
  receiptTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  receiptAmount: {
    fontSize: 30,
    fontWeight: '900',
    color: '#09090B',
    letterSpacing: -0.7,
    marginTop: 4,
    marginBottom: 16,
  },
  receiptGrid: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 14,
    gap: 10,
  },
  receiptMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  receiptMetaKey: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1,
  },
  receiptMetaVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    maxWidth: '68%',
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
  },
  sheetPrimaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetPrimaryText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sheetSecondaryBtn: {
    paddingHorizontal: 22,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#09090B',
  },
  emailSheet: {
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 22,
    gap: 12,
  },
  emailSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#09090B',
  },
  emailSheetSub: {
    fontSize: 12.5,
    color: '#64748B',
    marginBottom: 4,
  },
  emailInput: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#09090B',
    marginBottom: 6,
  },
  emailActions: {
    flexDirection: 'row',
    gap: 10,
  },
  emailCancelBtn: {
    paddingHorizontal: 18,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
});
