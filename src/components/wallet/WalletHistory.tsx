import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ScaledModal as Modal, useScaledWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';
import { LedgerHold, LedgerItem, useWallet } from '@/context/WalletContext';
import { formatLedgerEntry } from '@/utils/ledgerDisplay';

export type HistoryTab = 'cashback' | 'points';

const deltaFor = (item: LedgerItem, tab: HistoryTab): number =>
  Number(tab === 'points' ? item.points_delta : item.cash_paise_delta) || 0;

/** The MAIN-pool leg of a withdrawal mirrors the wallet leg; show only the wallet leg. */
const isMainWithdrawLeg = (item: LedgerItem): boolean =>
  item.pool === 'MAIN' && /^WITHDRAW_TO_MAIN/i.test(item.tx_type || '');

export function entriesForTab(ledger: LedgerItem[], tab: HistoryTab): LedgerItem[] {
  if (!Array.isArray(ledger)) return [];
  return ledger.filter((i) => deltaFor(i, tab) !== 0 && !isMainWithdrawLeg(i));
}

export function outgoingForTab(ledger: LedgerItem[], tab: HistoryTab, max: number): LedgerItem[] {
  return entriesForTab(ledger, tab)
    .filter((i) => deltaFor(i, tab) < 0)
    .slice(0, max);
}

function statusOf(item: LedgerItem): 'HOLD' | 'RELEASED' | 'REVERSED' | null {
  const s = String(item.status || '').toUpperCase();
  if (s === 'HOLD' || s === 'RELEASED' || s === 'REVERSED') return s;
  if (/^DEBIT_REFUND/i.test(item.tx_type || '')) return 'REVERSED';
  return null;
}

const STATUS_COLORS: Record<string, { bg: string; fg: string }> = {
  HOLD: { bg: 'rgba(245,158,11,0.16)', fg: '#FBBF24' },
  RELEASED: { bg: 'rgba(16,185,129,0.16)', fg: '#34D399' },
  REVERSED: { bg: 'rgba(239,68,68,0.16)', fg: '#F87171' },
};

export const WalletHistoryRow = React.memo(function WalletHistoryRow({
  item,
  tab,
}: {
  item: LedgerItem;
  tab: HistoryTab;
}) {
  const delta = deltaFor(item, tab);
  const isIn = delta > 0;
  const isWithdraw = /^WITHDRAW_TO_MAIN/i.test(item.tx_type || '');
  const { title, subtitleType } = formatLedgerEntry(item.description, item.tx_type, isIn);
  const label = isWithdraw ? 'Withdrawn from Rewards Wallet' : title;
  const kind = isWithdraw ? 'Withdrawal' : subtitleType;
  const status = statusOf(item);
  const date = item.created_at
    ? new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Recent';
  const amount =
    tab === 'points'
      ? `${Math.abs(delta).toLocaleString('en-IN')} pts`
      : `₹${(Math.abs(delta) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const color = isIn ? '#10B981' : '#EF4444';
  return (
    <View style={styles.row}>
      <View style={[styles.dirBadge, { backgroundColor: isIn ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.14)' }]}>
        <Text style={[styles.dirText, { color }]}>{isIn ? 'IN' : 'OUT'}</Text>
      </View>
      <View style={{ flex: 1, paddingHorizontal: 12 }}>
        <Text style={styles.title} numberOfLines={1}>{label}</Text>
        <Text style={styles.sub} numberOfLines={1}>{date} • {kind}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.amount, { color }]}>{isIn ? '+' : '-'}{amount}</Text>
        {status ? (
          <View style={[styles.statusChip, { backgroundColor: STATUS_COLORS[status].bg }]}>
            <Text style={[styles.statusText, { color: STATUS_COLORS[status].fg }]}>{status}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});

export const WalletHoldRow = React.memo(function WalletHoldRow({ hold, tab }: { hold: LedgerHold; tab: HistoryTab }) {
  const amount =
    tab === 'points'
      ? `${(Number(hold.points) || 0).toLocaleString('en-IN')} pts`
      : `₹${((Number(hold.cash_paise) || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <View style={styles.row}>
      <View style={[styles.dirBadge, { backgroundColor: 'rgba(245,158,11,0.14)' }]}>
        <Text style={[styles.dirText, { color: '#FBBF24' }]}>IN</Text>
      </View>
      <View style={{ flex: 1, paddingHorizontal: 12 }}>
        <Text style={styles.title} numberOfLines={1}>{hold.label || (hold.source === 'REFERRAL' ? 'Referral reward' : 'Bill payment reward')}</Text>
        <Text style={styles.sub} numberOfLines={2}>
          {hold.source === 'REFERRAL' ? "Releases when your friend's payment is confirmed" : 'Releases when your bill payment is confirmed'}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.amount, { color: '#FBBF24' }]}>+{amount}</Text>
        <View style={[styles.statusChip, { backgroundColor: STATUS_COLORS.HOLD.bg }]}>
          <Text style={[styles.statusText, { color: STATUS_COLORS.HOLD.fg }]}>HOLD</Text>
        </View>
      </View>
    </View>
  );
});

type HistoryFilter = 'all' | 'in' | 'out';

function formatHistoryDate(iso?: string): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Last-20 history (incoming and outgoing) for one tab, matching 2.html Obsidian Edition. */
export function WalletHistorySheet({
  visible,
  tab,
  onClose,
}: {
  visible: boolean;
  tab: HistoryTab;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useScaledWindowDimensions();
  const { fetchLedgerPage } = useWallet();
  const [rows, setRows] = useState<LedgerItem[]>([]);
  const [holds, setHolds] = useState<LedgerHold[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [modalMounted, setModalMounted] = useState(visible);

  const slideX = useSharedValue(screenWidth || 440);

  useEffect(() => {
    if (visible) {
      setModalMounted(true);
      slideX.value = screenWidth || 440;
      slideX.value = withTiming(0, { duration: 400, easing: Easing.bezier(0.22, 1, 0.36, 1) });
    } else if (modalMounted) {
      slideX.value = withTiming(
        (screenWidth || 440) * 1.02,
        { duration: 320, easing: Easing.bezier(0.4, 0, 0.2, 1) },
        (finished) => {
          if (finished) runOnJS(setModalMounted)(false);
        }
      );
    }
  }, [visible, screenWidth, slideX, modalMounted]);

  const pageAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideX.value }],
  }));

  const load = useCallback(async () => {
    setLoading(true);
    let collected: LedgerItem[] = [];
    let cursor: string | null = null;
    let firstHolds: LedgerHold[] = [];
    for (let page = 0; page < 5 && collected.length < 20; page++) {
      const res = await fetchLedgerPage(50, cursor);
      if (page === 0) firstHolds = res.holds;
      collected = collected.concat(entriesForTab(res.entries, tab));
      cursor = res.nextCursor;
      if (!cursor) break;
    }
    setHolds(firstHolds.filter((h) => (tab === 'points' ? Number(h.points) : Number(h.cash_paise)) > 0));
    setRows(collected.slice(0, 20));
    setLoading(false);
  }, [fetchLedgerPage, tab]);

  useEffect(() => {
    if (visible) {
      setFilter('all');
      setRows([]);
      setHolds([]);
      load();
    }
  }, [visible, load]);

  const filteredRows = useMemo(() => {
    if (filter === 'all') return rows;
    return rows.filter((item) => {
      const d = deltaFor(item, tab);
      return filter === 'in' ? d >= 0 : d < 0;
    });
  }, [rows, filter, tab]);

  const isCashback = tab === 'cashback';

  return (
    <Modal visible={modalMounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[hpStyles.screen, pageAnimStyle]}>
        {/* Obsidian Hero Header matching 2.html .hp-header */}
        <View style={[hpStyles.header, { paddingTop: insets.top + 14 }]}>
          <LinearGradient
            colors={
              isCashback
                ? ['#030405', '#07090b', '#0c1a17']
                : ['#040307', '#0b0712', '#24103c']
            }
            locations={[0, 0.5, 1]}
            start={{ x: 0, y: 0.15 }}
            end={{ x: 1, y: 0.72 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
            <Defs>
              <RadialGradient id="hpCornerGlow" cx="98%" cy="4%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={isCashback ? '#10b981' : '#eb4498'}
                  stopOpacity={isCashback ? '0.28' : '0.38'}
                />
                <Stop offset="100%" stopColor={isCashback ? '#10b981' : '#eb4498'} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#hpCornerGlow)" />
          </Svg>

          <View style={hpStyles.navRow}>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [hpStyles.backBtn, pressed && hpStyles.pressedFade]}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Polyline points="15 18 9 12 15 6" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </Pressable>
            <View>
              <Text style={hpStyles.title}>
                {isCashback ? 'Cashback History' : 'CI Points History'}
              </Text>
              <Text style={hpStyles.sub}>
                Showing {filteredRows.length} of last 20 rewards
              </Text>
            </View>
          </View>

          <View style={hpStyles.filtersRow}>
            {([
              { id: 'all', label: 'All' },
              { id: 'in', label: 'Incoming' },
              { id: 'out', label: 'Outgoing' },
            ] as const).map((f) => {
              const active = filter === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setFilter(f.id)}
                  style={[hpStyles.filterBtn, active && hpStyles.filterBtnActive]}
                >
                  <Text style={[hpStyles.filterText, active && hpStyles.filterTextActive]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Scrollable White Card Body */}
        <ScrollView
          style={hpStyles.scroll}
          contentContainerStyle={[hpStyles.scrollContent, { paddingBottom: Math.max(24, insets.bottom + 18) }]}
          showsVerticalScrollIndicator={false}
        >
          {loading && rows.length === 0 ? (
            <ActivityIndicator color={isCashback ? '#0f8a5f' : '#4e50e3'} style={{ marginTop: 40 }} />
          ) : (
            <View style={hpStyles.card}>
              {holds.map((h) => {
                const holdAmt = isCashback
                  ? `+₹${(Number(h.cash_paise || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                  : `+${Math.floor(Number(h.points || 0)).toLocaleString('en-IN')} CI`;
                return (
                  <View key={`hold_${h.id}`} style={hpStyles.txItem}>
                    <View style={hpStyles.txLeft}>
                      <View style={[hpStyles.txIcon, hpStyles.txIconHold]}>
                        <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                          <Line x1="17" y1="7" x2="7" y2="17" stroke="#b45309" strokeWidth={2.4} strokeLinecap="round" />
                          <Polyline points="17 17 7 17 7 7" stroke="#b45309" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                      </View>
                      <View style={hpStyles.txInfo}>
                        <Text style={hpStyles.txTitle} numberOfLines={1}>
                          {h.label || 'Pending reward'}
                        </Text>
                        <Text style={hpStyles.txMeta} numberOfLines={1}>
                          On hold · {formatHistoryDate(h.created_at)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[hpStyles.txAmount, hpStyles.txAmountHold]}>{holdAmt}</Text>
                  </View>
                );
              })}

              {filteredRows.length === 0 && holds.length === 0 ? (
                <View style={hpStyles.emptyWrap}>
                  <Text style={hpStyles.emptyText}>No rewards in this filter</Text>
                </View>
              ) : (
                filteredRows.map((item, idx) => {
                  const delta = deltaFor(item, tab);
                  const isIn = delta >= 0;
                  const isWithdraw = /^WITHDRAW_TO_MAIN/i.test(item.tx_type || '');
                  const fmt = formatLedgerEntry(item.description, item.tx_type, isIn);
                  const label = isWithdraw ? 'Withdrawn to Main Account' : fmt.title || 'Wallet Reward';
                  const abs = isCashback ? Math.abs(delta) / 100 : Math.abs(delta);
                  const signed = isCashback
                    ? `${isIn ? '+' : '-'}₹${abs.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                    : `${isIn ? '+' : '-'}${Math.floor(abs).toLocaleString('en-IN')} CI`;
                  const isLast = idx === filteredRows.length - 1;
                  return (
                    <View key={item.id || String(idx)} style={[hpStyles.txItem, isLast && hpStyles.txItemLast]}>
                      <View style={hpStyles.txLeft}>
                        <View style={[hpStyles.txIcon, isIn ? hpStyles.txIconIn : hpStyles.txIconOut]}>
                          {isIn ? (
                            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                              <Line x1="17" y1="7" x2="7" y2="17" stroke="#15803d" strokeWidth={2.4} strokeLinecap="round" />
                              <Polyline points="17 17 7 17 7 7" stroke="#15803d" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                            </Svg>
                          ) : (
                            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                              <Line x1="7" y1="17" x2="17" y2="7" stroke="#16161d" strokeWidth={2.4} strokeLinecap="round" />
                              <Polyline points="7 7 17 7 17 17" stroke="#16161d" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                            </Svg>
                          )}
                        </View>
                        <View style={hpStyles.txInfo}>
                          <Text style={hpStyles.txTitle} numberOfLines={1}>
                            {label}
                          </Text>
                          <Text style={hpStyles.txMeta} numberOfLines={1}>
                            {formatHistoryDate(item.created_at)}
                          </Text>
                        </View>
                      </View>
                      <Text style={[hpStyles.txAmount, isIn ? hpStyles.txAmountIn : hpStyles.txAmountOut]}>
                        {signed}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          )}
          <Text style={hpStyles.countNote}>Displays up to the last 20 wallet rewards</Text>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const hpStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f4f4f6',
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    position: 'relative',
    overflow: 'hidden',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: '#ffffff',
  },
  sub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: 1,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  filterBtnActive: {
    backgroundColor: '#ffffff',
    borderColor: '#ffffff',
  },
  filterText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  filterTextActive: {
    color: '#111218',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#ececf0',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  txItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f4',
  },
  txItemLast: {
    borderBottomWidth: 0,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txIconIn: {
    backgroundColor: '#ecf7f0',
  },
  txIconOut: {
    backgroundColor: '#f1f1f4',
  },
  txIconHold: {
    backgroundColor: '#fef3c7',
  },
  txInfo: {
    flex: 1,
    minWidth: 0,
  },
  txTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    fontWeight: '600',
    color: '#141620',
    letterSpacing: -0.15,
  },
  txMeta: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11.5,
    fontWeight: '500',
    color: '#848899',
    marginTop: 2,
  },
  txAmount: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  txAmountIn: {
    color: '#15803d',
  },
  txAmountOut: {
    color: '#16161d',
  },
  txAmountHold: {
    color: '#b45309',
  },
  emptyWrap: {
    paddingVertical: 28,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: '#848899',
  },
  countNote: {
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    fontSize: 11.5,
    color: '#8b8fa0',
    paddingTop: 14,
    paddingBottom: 8,
  },
  pressedFade: {
    opacity: 0.78,
  },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18 },
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.5)', fontSize: 12.5, paddingHorizontal: 18, marginTop: 4, marginBottom: 12 },
  close: { color: '#A78BFA', fontSize: 15, fontWeight: '700' },
  empty: { color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginTop: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  dirBadge: { width: 42, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dirText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  title: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
  sub: { color: 'rgba(255,255,255,0.45)', fontSize: 12, marginTop: 2 },
  amount: { fontSize: 14.5, fontWeight: '800' },
  statusChip: { marginTop: 4, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
});
