import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

/** Last-20 history (incoming and outgoing) for one tab. */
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
  const { fetchLedgerPage } = useWallet();
  const [rows, setRows] = useState<LedgerItem[]>([]);
  const [holds, setHolds] = useState<LedgerHold[]>([]);
  const [loading, setLoading] = useState(false);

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
      setRows([]);
      setHolds([]);
      load();
    }
  }, [visible, load]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{tab === 'points' ? 'CI Points History' : 'Cashback History'}</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.close}>Close</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSub}>Last 20 entries, money in and out</Text>
        {loading && rows.length === 0 ? (
          <ActivityIndicator color="#A78BFA" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(i, idx) => i.id || String(idx)}
            ListHeaderComponent={
              holds.length > 0 ? (
                <View>
                  {holds.map((h) => <WalletHoldRow key={`hold_${h.id}`} hold={h} tab={tab} />)}
                </View>
              ) : null
            }
            renderItem={({ item }) => <WalletHistoryRow item={item} tab={tab} />}
            initialNumToRender={12}
            windowSize={7}
            removeClippedSubviews={Platform.OS === 'android'}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24, paddingHorizontal: 18 }}
            ListEmptyComponent={<Text style={styles.empty}>No activity yet.</Text>}
          />
        )}
      </View>
    </Modal>
  );
}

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
