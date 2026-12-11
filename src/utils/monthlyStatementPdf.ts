import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// @ts-ignore - expo-file-system/legacy runtime export in Expo SDK 54
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';

const fmtInr = (n: number) =>
  `₹${(Number(n) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const esc = (v: any) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildMonthlyStatementHtml(params: {
  month: any;
  userName?: string | null;
  userPhone?: string | null;
}): string {
  const { month, userName, userPhone } = params;
  const payTotal = Number(month?.payTotal || 0);
  const mallTotal = Number(month?.mallTotal || 0);
  const overallTotal = payTotal + mallTotal;
  const payCount = Number(month?.payCount || 0);
  const mallCount = Number(month?.mallCount || 0);
  const totalTxns = payCount + mallCount;
  const entries: any[] = Array.isArray(month?.entries) ? month.entries : [];

  const rowsHtml = entries
    .map((entry, idx) => {
      const isPay = entry.kind === 'pay';
      const title = isPay
        ? entry.payItem?.billerName || 'BBPS Bill Payment'
        : entry.orderItem?.title || 'Cikka Mall Order';
      const refId = isPay
        ? `TXN: ${entry.payItem?.bbpsTxnId || entry.payItem?.id || entry.id}`
        : `Order: ${entry.orderItem?.id || entry.id}`;
      const method = isPay
        ? entry.payItem?.paymentMethod || 'Cikka Pay'
        : entry.orderItem?.paymentMethod || 'Cikka Pay';
      const dateShort = String(entry.dateLabel || '').split(',')[0] || 'Recent';
      const imgUri = !isPay ? entry.orderItem?.image || entry.orderItem?.productImage : null;

      const isReward = entry.kind === 'reward';
      const channelBadge = isPay
        ? `<span class="icon-box"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><line x1="2" y1="10" x2="22" y2="10"/><circle cx="6.5" cy="14.5" r="1.5" fill="#6D28D9"/><path d="M16 13a2.5 2.5 0 0 1 0 3.5" stroke-dasharray="1 1"/><path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5"/></svg></span><span>Cikka Pay</span>`
        : isReward
          ? `<span class="icon-box"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg></span><span>Rewards</span>`
          : imgUri
            ? `<img src="${esc(imgUri)}" class="thumb" /><span>Cikka Mall</span>`
            : `<span class="icon-box"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1.5 12H4.5L6 8z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/><circle cx="12" cy="14" r="1.5" fill="#6D28D9"/></svg></span><span>Cikka Mall</span>`;

      return `
        <tr class="${idx % 2 === 1 ? 'alt' : ''}">
          <td>${esc(dateShort)}</td>
          <td><div class="channel">${channelBadge}</div></td>
          <td class="bold">${esc(title)}</td>
          <td class="mono">${esc(refId)}</td>
          <td>${esc(method)}</td>
          <td class="right bold">${esc(fmtInr(entry.amountNum))}</td>
          <td class="right">
            <div class="paid">Paid</div>
            <div class="due-sub">Remaining Due: ₹0.00</div>
          </td>
        </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Cikka Club - ${esc(month?.monthTitle)} Statement</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #ffffff; color: #111827; padding: 0; }
    .accent { height: 8px; background: linear-gradient(90deg, #7C3AED 0%, #6D28D9 100%); width: 100%; }
    .page { padding: 28px 32px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .brand-row { display: flex; align-items: center; gap: 10px; }
    .brand-title { font-size: 24px; font-weight: 800; color: #4C1D95; letter-spacing: -0.5px; }
    .brand-sub { font-size: 11px; color: #6B7280; margin-top: 4px; }
    .user-box { text-align: right; font-size: 12px; color: #374151; line-height: 1.5; }
    .user-box .ms { font-weight: 700; color: #111827; }
    .user-box .name { font-weight: 700; color: #111827; margin-top: 6px; font-size: 13px; }
    .title { font-size: 20px; font-weight: 800; color: #2E1065; margin-bottom: 4px; }
    .subtitle { font-size: 12px; color: #6B7280; margin-bottom: 20px; }
    .grid { display: flex; gap: 16px; margin-bottom: 24px; }
    .card { flex: 1; border: 1px solid #EDE9FE; border-radius: 10px; overflow: hidden; }
    .card-summary { border-left: 4px solid #5B21B6; }
    .card-hd { background: #F5F3FF; color: #5B21B6; font-size: 13px; font-weight: 700; padding: 10px 14px; border-bottom: 1px solid #EDE9FE; }
    .row { display: flex; justify-content: space-between; padding: 9px 14px; font-size: 12px; border-bottom: 1px solid #F3F4F6; }
    .row:last-child { border-bottom: none; }
    .val { font-weight: 700; color: #111827; }
    .highlight { background: #F5F3FF; font-weight: 800; color: #2E1065; }
    .badge { display: inline-block; background: #DCFCE7; color: #15803D; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 99px; margin-top: 3px; }
    .section-title { font-size: 15px; font-weight: 800; color: #2E1065; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden; font-size: 11px; }
    th { background: #F9FAFB; color: #6B7280; font-size: 10px; font-weight: 700; text-align: left; padding: 9px 10px; border-bottom: 1px solid #E5E7EB; }
    td { padding: 9px 10px; border-bottom: 1px solid #F3F4F6; vertical-align: middle; color: #374151; }
    tr.alt td { background: #FAFAFA; }
    .right { text-align: right; }
    .bold { font-weight: 700; color: #111827; }
    .mono { font-family: monospace; font-size: 10px; }
    .channel { display: flex; align-items: center; gap: 6px; font-weight: 600; color: #1F2937; }
    .icon-box { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 5px; background: #F5F3FF; font-size: 12px; }
    .thumb { width: 22px; height: 22px; border-radius: 5px; object-fit: cover; }
    .paid { color: #16A34A; font-weight: 700; font-size: 11px; }
    .due-sub { color: #6B7280; font-size: 9px; margin-top: 1px; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #F3F4F6; text-align: center; font-size: 10px; color: #9CA3AF; }
  </style>
</head>
<body>
  <div class="accent"></div>
  <div class="page">
    <div class="header">
      <div>
        <div class="brand-title">Cikka Club</div>
        <div class="brand-sub">Credit Card Ecosystem &amp; Rewards</div>
      </div>
      <div class="user-box">
        <div class="ms">Member Services</div>
        <div>support@cikka.club</div>
        <div class="name">${esc(userName || 'Cikka Member')}</div>
        <div>${esc(userPhone || '+91 —')}</div>
        <div>Statement Period: ${esc(month?.monthTitle)}</div>
      </div>
    </div>

    <div class="title">Monthly Credit &amp; Spending Statement</div>
    <div class="subtitle">Statement Period: ${esc(month?.monthTitle)}</div>

    <div class="grid">
      <div class="card card-summary">
        <div class="card-hd">Summary</div>
        <div class="row"><span>Total paid on Cikka Pay</span><span class="val">${esc(fmtInr(payTotal))}</span></div>
        <div class="row"><span>Total spent on Cikka Mall</span><span class="val">${esc(fmtInr(mallTotal))}</span></div>
        <div class="row"><span>Total Dues Paid</span><span class="val">${esc(fmtInr(overallTotal))}</span></div>
        <div class="row highlight"><span>Overall Total Amount</span><span>${esc(fmtInr(overallTotal))}</span></div>
      </div>
      <div class="card card-summary">
        <div class="card-hd">Activity &amp; Dues</div>
        <div class="row"><span>Transactions on Cikka Pay</span><span class="val">${payCount}</span></div>
        <div class="row"><span>Transactions on Cikka Mall</span><span class="val">${mallCount}</span></div>
        <div class="row"><span>Total Transactions</span><span class="val">${totalTxns}</span></div>
        <div class="row">
          <div><div>Remaining Due Balance</div><div style="font-size:10px;color:#9CA3AF;">(as of 1st of month)</div></div>
          <div class="right"><div class="val">₹0.00</div><span class="badge">✓ Paid</span></div>
        </div>
      </div>
    </div>

    <div class="section-title">Payments &amp; Transactions</div>
    <table>
      <thead>
        <tr>
          <th>DATE</th>
          <th>TYPE &amp; CHANNEL</th>
          <th>DESCRIPTION / MERCHANT</th>
          <th>TXN / ORDER ID</th>
          <th>PAYMENT METHOD</th>
          <th class="right">AMOUNT</th>
          <th class="right">STATUS / DUE</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="footer">cikka.club</div>
  </div>
</body>
</html>`;
}

const SHORT_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function getStatementPdfFilename(month: any): string {
  const mk = String(month?.monthKey || '');
  const match = mk.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const year = match[1];
    const monthIdx = parseInt(match[2], 10) - 1;
    const shortMonth = SHORT_MONTHS[monthIdx] || 'statement';
    return `${shortMonth}-${year}.pdf`;
  }
  const fallback = String(month?.shortMonthName || month?.monthTitle || 'statement')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${fallback || 'statement'}.pdf`;
}

export async function downloadMonthlyStatementPdf(params: {
  month: any;
  userName?: string | null;
  userPhone?: string | null;
}): Promise<void> {
  const html = buildMonthlyStatementHtml(params);
  if (Platform.OS === 'web') {
    const win = typeof window !== 'undefined' ? window.open('', '_blank') : null;
    if (win) {
      win.document.write(html);
      win.document.close();
      win.focus();
      win.print();
    }
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  const filename = getStatementPdfFilename(params.month);
  const targetUri = `${FileSystem.documentDirectory}${filename}`;

  await FileSystem.deleteAsync(targetUri, { idempotent: true });
  await FileSystem.moveAsync({ from: uri, to: targetUri });

  if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
    const STORAGE_KEY = '@cikka_downloads_dir_uri';
    let dirUri = await AsyncStorage.getItem(STORAGE_KEY);

    if (!dirUri) {
      const initialUri = FileSystem.StorageAccessFramework.getUriForDirectoryInRoot('Download');
      const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync(initialUri ?? undefined);
      if (permissions.granted && permissions.directoryUri) {
        const pickedUri = String(permissions.directoryUri);
        dirUri = pickedUri;
        await AsyncStorage.setItem(STORAGE_KEY, pickedUri);
      }
    }

    if (dirUri) {
      const base64 = await FileSystem.readAsStringAsync(targetUri, { encoding: 'base64' });
      const destUri = await FileSystem.StorageAccessFramework.createFileAsync(
        dirUri,
        filename,
        'application/pdf'
      );
      await FileSystem.writeAsStringAsync(destUri, base64, { encoding: 'base64' });
      Alert.alert('Downloaded', `${filename} saved to Downloads.`);
      return;
    }
  }

  Alert.alert('Downloaded', `${filename} saved to app documents.`);
}
