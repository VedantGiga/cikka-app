import { formatLastFetchedAgo } from '@/services/cardRefetch.service';
import { getBillpayHistory, BillpayHistoryItem } from '@/api/billpay';
import { apiRequest } from '@/api/client';
import { loadPresetArtMap } from '@/components/card/LifestyleCardArt';
import { CardItem, CikkaPayCardFace } from '@/components/pay/CikkaPayDeck3D';
import { CardArtMap, loadCardArtMap } from '@/constants/cardAtelier';
import { useAuth } from '@/context/AuthContext';
import { useCards } from '@/context/CardContext';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import { runTryAsync } from '@/utils/tryFlow';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';

import { hitSlopFor } from '@/constants/touch';
export interface CardStatementsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: {
    cardId?: string;
    bankName?: string;
    last4?: string;
    dueText?: string;
    dueAmount?: string;
    network?: string;
  };
}

type FilterMode = 'all' | 'bills' | 'orders';

interface CardStatementEntry {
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
    label: d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    ts: d.getTime(),
  };
}

function entryMatchesCard(
  candidates: Array<string | null | undefined>,
  cardId: string,
  last4: string
): boolean {
  const cleanId = cardId.trim();
  const cleanLast4 = last4.replace(/\D/g, '').slice(-4);
  for (const val of candidates) {
    if (!val) continue;
    const str = String(val).trim();
    if (cleanId && str === cleanId) return true;
    if (cleanLast4 && str.includes(cleanLast4)) return true;
  }
  return false;
}

export default function CardStatementsScreen({
  onNavigate,
  onBack,
  data,
}: CardStatementsScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { user, token } = useAuth();
  const { cards } = useCards();

  const [cardArtMap, setCardArtMap] = useState<CardArtMap>({});
  const [presetArtMap, setPresetArtMap] = useState<Record<string, any>>({});

  useEffect(() => {
    let alive = true;
    loadCardArtMap()
      .then((m) => {
        if (alive) setCardArtMap(m);
      })
      .catch(() => {});
    loadPresetArtMap()
      .then((m) => {
        if (alive) setPresetArtMap(m);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const paramCardId = String(data?.cardId || '');
  const paramLast4 = String(data?.last4 || '').replace(/\D/g, '').slice(-4);

  const matchedCard = useMemo(() => {
    return (
      cards.find((c) => paramCardId && c.id === paramCardId) ||
      cards.find((c) => paramLast4 && String(c.last4 || '').replace(/\D/g, '').slice(-4) === paramLast4) ||
      null
    );
  }, [cards, paramCardId, paramLast4]);

  const bankName = matchedCard?.bankName || matchedCard?.name || String(data?.bankName || 'Credit Card');
  const last4 = String(matchedCard?.last4 || paramLast4 || '••••').replace(/\D/g, '').slice(-4) || '••••';
  const dueAmount =
    typeof matchedCard?.billAmount === 'number'
      ? `₹${matchedCard.billAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : matchedCard?.dueAmount || matchedCard?.balance || String(data?.dueAmount || '₹0.00');
  const dueText = matchedCard?.dueText || String(data?.dueText || 'No dues');
  const minDue = matchedCard?.minDue && matchedCard.minDue !== '₹0.00' ? matchedCard.minDue : '—';
  const dueDateLabel = matchedCard?.dueDate || '—';
  const cardId = matchedCard?.id || paramCardId;

  const [filter, setFilter] = useState<FilterMode>('all');
  const [entries, setEntries] = useState<CardStatementEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<CardStatementEntry | null>(null);

  const cardItemForFace = useMemo<CardItem>(() => {
    const netRaw = String(matchedCard?.network || data?.network || 'visa').toLowerCase();
    const network: CardItem['network'] =
      netRaw === 'mastercard' || netRaw === 'rupay' || netRaw === 'amex' ? netRaw : 'visa';
    return {
      ...(matchedCard ? (matchedCard as any) : {}),
      id: cardId || `card_${last4}`,
      artId: matchedCard?.artId,
      name: matchedCard?.name || bankName,
      last4,
      dueText,
      balance: matchedCard?.balance || dueAmount,
      dueAmount,
      minDue: matchedCard?.minDue,
      dueDate: matchedCard?.dueDate,
      cardholder: matchedCard?.cardholder || user?.name || 'CIKKAMEMBER',
      gradient: matchedCard?.gradient || ['#18181B', '#09090B'],
      network,
    };
  }, [matchedCard, data?.network, cardId, bankName, last4, dueText, dueAmount, user?.name]);

  const heroCardW = Math.min(windowWidth - 36, 360);
  const heroCardH = Math.round(heroCardW * 0.65);
  const holderDisplay = matchedCard?.cardholder || user?.name || 'CIKKAMEMBER';

  const loadCardStatements = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      return await runTryAsync(
        async () => {
          const [billsResult, ordersResult] = await Promise.allSettled([
            token ? getBillpayHistory() : Promise.resolve([] as BillpayHistoryItem[]),
            token
              ? apiRequest<{ success: boolean; orders?: any[] }>('/user/orders/my-orders?limit=50')
              : Promise.resolve({ success: false, orders: [] }),
          ]);

          const nextEntries: CardStatementEntry[] = [];

          if (billsResult.status === 'fulfilled' && Array.isArray(billsResult.value)) {
            for (const item of billsResult.value) {
              const matches = entryMatchesCard(
                [item.paidVia, item.mobileNumber, item.billerName, item.refId],
                cardId,
                last4
              );
              if (!matches) continue;

              const amt = parseAmountNumber(item.amountPaid || item.billAmount || 0);
              const { label, ts } = formatDateCompact(item.paidOn || item.createdAt);
              nextEntries.push({
                id: `bill_${item.id}`,
                kind: 'bill',
                title: item.billerName || item.category || 'Card Bill Payment',
                subtitle: item.category ? item.category.replace(/_/g, ' ') : 'Bill Settlement',
                amount: amt,
                amountDisplay: `₹${amt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
                dateLabel: label,
                timestamp: ts,
                reference: item.bbpsTxnId || item.refId || item.setuOrderId || item.id,
                statusLabel:
                  item.status === 'FAILED'
                    ? 'Failed'
                    : item.status === 'REFUNDED'
                      ? 'Refunded'
                      : 'Settled',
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
              const matches = entryMatchesCard(
                [ord.paymentMethod, ord.cardLast4, ord.last4, ord.cardId],
                cardId,
                last4
              );
              if (!matches) continue;

              const amt = parseAmountNumber(ord.totalAmount ?? ord.price ?? 0);
              const { label, ts } = formatDateCompact(ord.date || ord.createdAt);
              nextEntries.push({
                id: `order_${ord.id}`,
                kind: 'order',
                title: ord.title || (ord.items && ord.items[0]?.name) || 'Cikka Mall Order',
                subtitle: ord.brand || 'Cikka Commerce',
                amount: amt,
                amountDisplay:
                  amt > 0
                    ? `₹${amt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                    : String(ord.price || '₹0'),
                dateLabel: label,
                timestamp: ts,
                reference: String(ord.id || ord.internalId || ''),
                statusLabel: ord.statusText || ord.status || 'Confirmed',
              });
            }
          }

          nextEntries.sort((a, b) => b.timestamp - a.timestamp);
          setEntries(nextEntries);
        },
        async (err) => {
          console.warn('[CardStatementsScreen] Failed to load card statements:', err);
        },
        async () => {
          setLoading(false);
          setRefreshing(false);
        }
      );
    },
    [token, cardId, last4]
  );

  useEffect(() => {
    loadCardStatements(false);
  }, [loadCardStatements]);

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

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <LinearGradient
        colors={['#ECE7FD', '#F4F3FA', '#F7F7FA']}
        locations={[0, 0.25, 0.65]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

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
            onPress={() => (onBack ? onBack() : onNavigate?.('pay'))}
            accessibilityLabel="Go back"
          >
            <Svg
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              stroke="#09090B"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Polyline points="15 18 9 12 15 6" />
            </Svg>
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {bankName}
            </Text>
            <Text style={styles.headerSubtitle}>•••• {last4} Statement</Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 48) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCardStatements(true)}
            tintColor="#09090B"
            colors={['#09090B']}
          />
        }
      >
        {/* Exact Card Design & Color with Statement Details */}
        <View style={styles.cardHeroWrap}>
          <View
            style={[
              styles.cardHeroShadowBox,
              { width: heroCardW, height: heroCardH, borderRadius: 18 },
            ]}
          >
            <CikkaPayCardFace
              card={cardItemForFace}
              artMap={cardArtMap}
              presetArtMap={presetArtMap}
              cardW={heroCardW}
              cardH={heroCardH}
              cardRadius={18}
              renderOverlay={({ ink, inkSoft, isLightSurface, hasSplitBrightZone, presetArt }) => (
                <>
                  {presetArt ? (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        {
                          backgroundColor: isLightSurface
                            ? 'rgba(255, 255, 255, 0.34)'
                            : hasSplitBrightZone
                              ? 'rgba(7, 13, 26, 0.32)'
                              : 'rgba(7, 13, 26, 0.14)',
                        },
                      ]}
                    />
                  ) : null}
                  <View style={styles.folioOverlayInner}>
                  <View style={styles.folioTopRow}>
                    <Text style={[styles.folioEyebrow, ink]} numberOfLines={1}>
                      {(matchedCard?.name || bankName).toUpperCase()} •••• {last4}
                    </Text>
                    <Text style={[styles.folioDueText, inkSoft]}>{dueText}</Text>
                  </View>

                  <View>
                    <Text style={[styles.folioVolumeLabel, inkSoft]}>TOTAL SETTLED ON CARD</Text>
                    <Text style={[styles.folioVolumeValue, ink]}>
                      ₹{totals.totalSum.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </Text>
                  </View>

                  <View style={styles.folioFooterBlock}>
                    <View style={styles.folioFooterRow}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[styles.folioMetaLabel, inkSoft]}>CARDHOLDER</Text>
                        <Text style={[styles.folioMetaVal, ink]} numberOfLines={1}>
                          {holderDisplay.toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'center', paddingHorizontal: 6 }}>
                        <Text style={[styles.folioMetaLabel, inkSoft]}>CURRENT DUE</Text>
                        <Text style={[styles.folioMetaVal, ink]}>{dueAmount}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', flex: 0.7 }}>
                        <Text style={[styles.folioMetaLabel, inkSoft]}>ENTRIES</Text>
                        <Text style={[styles.folioMetaVal, ink]}>{entries.length}</Text>
                      </View>
                    </View>
                    <View style={styles.folioFooterRow}>
                      <View>
                        <Text style={[styles.folioMetaLabel, inkSoft]}>MINIMUM DUE</Text>
                        <Text style={[styles.folioMetaVal, ink]}>{minDue}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.folioMetaLabel, inkSoft]}>DUE DATE</Text>
                        <Text style={[styles.folioMetaVal, ink]}>{dueDateLabel}</Text>
                      </View>
                    </View>
                  </View>
                </View>
                </>
              )}
            />
          </View>
        </View>
        {matchedCard?.lastFetchedAt ? (
          <Text style={styles.lastFetchedText}>
            {formatLastFetchedAgo(matchedCard.lastFetchedAt)}
          </Text>
        ) : null}

        {/* Summary Bento Row */}
        <View style={styles.bentoRow}>
          <TouchableOpacity
            style={[styles.bentoCard, filter === 'bills' && styles.bentoCardActive]}
            activeOpacity={0.85}
            onPress={() => setFilter((prev) => (prev === 'bills' ? 'all' : 'bills'))}
          >
            <Text style={[styles.bentoLabel, filter === 'bills' && styles.bentoLabelActive]}>
              BILL PAYMENTS
            </Text>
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
            <Text style={[styles.bentoLabel, filter === 'orders' && styles.bentoLabelActive]}>
              CARD PURCHASES
            </Text>
            <Text style={styles.bentoAmount}>
              ₹{totals.ordersSum.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Text>
            <Text style={styles.bentoCount}>{totals.ordersCount} orders</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'bills', label: 'Bill Pay' },
              { id: 'orders', label: 'Mall Orders' },
            ] as const
          ).map((tabItem) => {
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

        {/* Card Statement Transactions */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color="#09090B" />
          </View>
        ) : filteredEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No statements yet for •••• {last4}</Text>
            <Text style={styles.emptySub}>
              Bill payments and Cikka Mall purchases made with your {bankName} card will appear
              here.
            </Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {filteredEntries.map((entry, idx) => (
              <TouchableOpacity
                key={entry.id}
                activeOpacity={0.8}
                onPress={() => setSelectedEntry(entry)}
                style={[
                  styles.entryRow,
                  idx < filteredEntries.length - 1 && styles.entryRowBorder,
                ]}
              >
                <View style={styles.entryLeft}>
                  <Text style={styles.entryTitle} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  <Text style={styles.entrySub} numberOfLines={1}>
                    {entry.dateLabel} • {entry.subtitle}
                  </Text>
                </View>

                <View style={styles.entryRight}>
                  <Text
                    style={[
                      styles.entryAmount,
                      entry.isFailed && styles.entryAmountFailed,
                    ]}
                  >
                    {entry.amountDisplay}
                  </Text>
                  <Text
                    style={[
                      styles.entryStatus,
                      entry.isFailed ? styles.entryStatusFailed : styles.entryStatusOk,
                    ]}
                  >
                    {entry.statusLabel}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Receipt Detail Modal */}
      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEntry(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedEntry(null)}
        >
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalEyebrow}>
              {bankName.toUpperCase()} •••• {last4}
            </Text>
            <Text style={styles.modalTitle}>{selectedEntry?.title}</Text>
            <Text style={styles.modalAmount}>{selectedEntry?.amountDisplay}</Text>

            <View style={styles.modalMetaBox}>
              <View style={styles.modalMetaRow}>
                <Text style={styles.modalMetaKey}>Date</Text>
                <Text style={styles.modalMetaVal}>{selectedEntry?.dateLabel}</Text>
              </View>
              <View style={styles.modalMetaRow}>
                <Text style={styles.modalMetaKey}>Status</Text>
                <Text style={styles.modalMetaVal}>{selectedEntry?.statusLabel}</Text>
              </View>
              <View style={styles.modalMetaRow}>
                <Text style={styles.modalMetaKey}>Reference</Text>
                <Text style={styles.modalMetaVal} numberOfLines={1}>
                  {selectedEntry?.reference || '—'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.modalCloseBtn}
              activeOpacity={0.85}
              onPress={() => setSelectedEntry(null)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7FA',
  },
  headerBar: {
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 12,
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    fontWeight: '700',
    color: '#09090B',
  },
  headerSubtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 1,
  },
  headerSpacer: {
    width: 38,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  cardHeroWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 4,
  },
  cardHeroShadowBox: {
    borderRadius: 18,
    shadowColor: '#09090B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 10,
  },
  folioOverlayInner: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  folioFooterBlock: {
    gap: 10,
  },
  lastFetchedText: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 10,
  },
  folioTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  folioEyebrow: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: 'rgba(255,255,255,0.95)',
    flexShrink: 1,
    marginRight: 8,
  },
  folioDueText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.3,
  },
  folioVolumeLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: 'rgba(255,255,255,0.65)',
  },
  folioVolumeValue: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.5,
  },
  folioFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  folioMetaLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.65)',
    letterSpacing: 0.5,
  },
  folioMetaVal: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 1,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bentoCardActive: {
    borderColor: '#09090B',
    backgroundColor: '#F4F4F5',
  },
  bentoLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    fontWeight: '600',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  bentoLabelActive: {
    color: '#09090B',
  },
  bentoAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    fontWeight: '700',
    color: '#09090B',
    marginTop: 4,
  },
  bentoCount: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterPillActive: {
    backgroundColor: '#09090B',
    borderColor: '#09090B',
  },
  filterPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    fontWeight: '600',
    color: '#3F3F46',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  loadingWrap: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 19,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 6,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  entryRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  entryLeft: {
    flex: 1,
    gap: 2,
  },
  entryTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: '#09090B',
  },
  entrySub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#6B7280',
  },
  entryRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  entryAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14.5,
    fontWeight: '700',
    color: '#09090B',
  },
  entryAmountFailed: {
    color: '#DC2626',
  },
  entryStatus: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    fontWeight: '600',
  },
  entryStatusOk: {
    color: '#059669',
  },
  entryStatusFailed: {
    color: '#DC2626',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  modalHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D1D5DB',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalEyebrow: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
    letterSpacing: 0.6,
  },
  modalTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
  },
  modalAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    fontWeight: '700',
    color: '#09090B',
    marginTop: 6,
    marginBottom: 16,
  },
  modalMetaBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    marginBottom: 18,
  },
  modalMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalMetaKey: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#6B7280',
  },
  modalMetaVal: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: '#111827',
    flexShrink: 1,
    textAlign: 'right',
  },
  modalCloseBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
