import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { AppCardItem } from '@/context/CardContext';
import { daysUntilDue, formatTimeUntil, formatUpdatedAgo, getCardFetchUi } from '@/services/cardRefetch.service';

type FetchOutcome = { ok: boolean; code?: string; message?: string } | undefined | null | void;

/**
 * Compact bill-status line drawn ON a card face: "₹X · Updated Y ago", cooldown text, a Fetch Due
 * pill (only when eligible and onFetch is given) and the Golden Hour / streak chips.
 * Pay Now is separate and is never blocked by this.
 */
export function CardFetchRow({
  card,
  onFetch,
  ink,
  scale = 1,
  hideButton = false,
}: {
  card?: AppCardItem | null;
  onFetch?: (cardId: string) => Promise<FetchOutcome>;
  ink?: { color?: string } | null;
  scale?: number;
  hideButton?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => setNote(''), [card?.id]);

  if (!card) return null;
  const ui = getCardFetchUi(card, now);
  const updated = formatUpdatedAgo(card.lastFetchedAt, now);
  const amount =
    typeof card.billAmount === 'number'
      ? `₹${card.billAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '';
  const daysLeft = daysUntilDue(card);
  const golden = !!card.isPrimary && daysLeft !== null && daysLeft >= 0 && daysLeft <= 6;
  const streak = (card.streakCount || 0) >= 2;
  const showBtn = !hideButton && !!onFetch && ui.state === 'eligible';
  const mainLine = card.lastFetchedAt ? [amount, updated].filter(Boolean).join(' · ') : '';
  let subLine = '';
  if (ui.state === 'cooldown' && formatTimeUntil(ui.until, now)) subLine = `Next fetch in ${formatTimeUntil(ui.until, now)}`;
  else if (ui.state === 'exhausted') subLine = 'Tap Pay Now for live due';
  if (note) subLine = note;
  if (!showBtn && !mainLine && !subLine && !golden && !streak) return null;

  const run = async () => {
    if (busy || !onFetch) return;
    setBusy(true);
    setNote('');
    try {
      const out: any = await onFetch(card.id);
      if (out && !out.ok && out.code !== 'FETCH_COOLDOWN' && out.code !== 'LADDER_EXHAUSTED') setNote(out.message || '');
    } catch {
      /* cached bill stays; no error screen */
    } finally {
      setBusy(false);
    }
  };

  const f = (n: number) => Math.round(n * scale);
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          {mainLine ? (
            <Text style={[styles.main, ink, { fontSize: f(10) }]} numberOfLines={1}>{mainLine}</Text>
          ) : null}
          {subLine ? (
            <Text style={[styles.main, ink, { fontSize: f(9.5), opacity: 0.75 }]} numberOfLines={1}>{subLine}</Text>
          ) : null}
        </View>
        {showBtn ? (
          <TouchableOpacity
            style={[styles.btn, { height: f(24), paddingHorizontal: f(11), borderRadius: f(12) }]}
            onPress={run}
            disabled={busy}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Fetch Due"
          >
            {busy ? <ActivityIndicator size="small" color="#fff" /> : <Text style={[styles.btnText, { fontSize: f(11) }]}>Fetch Due</Text>}
          </TouchableOpacity>
        ) : null}
      </View>
      {golden || streak ? (
        <View style={styles.chips}>
          {golden ? <Text style={[styles.chip, { fontSize: f(9) }]}>Golden Hour: 1.1x rewards</Text> : null}
          {streak ? <Text style={[styles.chip, { fontSize: f(9) }]}>{card.streakCount}-month streak</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  main: { fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  btn: { minWidth: 70, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  chip: { fontWeight: '800', color: '#92400e', backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 8, overflow: 'hidden' },
});
