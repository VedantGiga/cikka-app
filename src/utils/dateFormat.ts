const MONTHS = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

/**
 * Safely parses ISO timestamps, "Nov 28, 2026", "Nov 28, 2026, 12:26 PM",
 * "28 Nov 2026 · 12:26 PM", or "28/11/2026" without ever producing Invalid Date.
 */
export function parseFlexibleDate(raw?: string | number | Date | null, fallback?: string | null): Date | null {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  if (typeof raw === 'number') {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const str = String(raw || '').trim();
  if (str) {
    const cleaned = str.replace(/·/g, ' ').replace(/\s+/g, ' ').trim();
    const direct = new Date(cleaned);
    if (!Number.isNaN(direct.getTime())) return direct;

    // "28 Nov 2026 ..." or "28 Nov 2026, 12:26 PM"
    const dmyMon = cleaned.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})(?:[\s,]+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?)?/i);
    if (dmyMon) {
      const mIdx = MONTHS.indexOf(dmyMon[2].slice(0, 3).toLowerCase());
      if (mIdx !== -1) {
        let h = dmyMon[4] ? parseInt(dmyMon[4], 10) : 0;
        const min = dmyMon[5] ? parseInt(dmyMon[5], 10) : 0;
        const ap = (dmyMon[6] || '').toUpperCase();
        if (ap === 'PM' && h < 12) h += 12;
        if (ap === 'AM' && h === 12) h = 0;
        const d = new Date(parseInt(dmyMon[3], 10), mIdx, parseInt(dmyMon[1], 10), h, min);
        if (!Number.isNaN(d.getTime())) return d;
      }
    }

    // "Nov 28, 2026 ..."
    const monDmy = cleaned.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})(?:[\s,]+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?)?/i);
    if (monDmy) {
      const mIdx = MONTHS.indexOf(monDmy[1].slice(0, 3).toLowerCase());
      if (mIdx !== -1) {
        let h = monDmy[4] ? parseInt(monDmy[4], 10) : 0;
        const min = monDmy[5] ? parseInt(monDmy[5], 10) : 0;
        const ap = (monDmy[6] || '').toUpperCase();
        if (ap === 'PM' && h < 12) h += 12;
        if (ap === 'AM' && h === 12) h = 0;
        const d = new Date(parseInt(monDmy[3], 10), mIdx, parseInt(monDmy[2], 10), h, min);
        if (!Number.isNaN(d.getTime())) return d;
      }
    }

    // "28/11/2026" or "28-11-2026"
    const dmyNum = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmyNum) {
      const d = new Date(parseInt(dmyNum[3], 10), parseInt(dmyNum[2], 10) - 1, parseInt(dmyNum[1], 10));
      if (!Number.isNaN(d.getTime())) return d;
    }
  }

  if (fallback && fallback !== raw) {
    return parseFlexibleDate(fallback, null);
  }
  return null;
}

/**
 * Formats a receipt timestamp as "28 Nov 2026 · 12:26 PM".
 * If `primary` is date-only (e.g. "Nov 28, 2026" from Setu list), borrows time from `fallback` if available.
 */
export function formatReceiptDateTime(primary?: string | null, fallback?: string | null): string {
  const d = parseFlexibleDate(primary, fallback);
  if (!d) return primary?.trim() || '—';

  let timeSource = d;
  const primaryHasTime = /\d{1,2}:\d{2}|T\d{2}:\d{2}/.test(String(primary || ''));
  if (!primaryHasTime && fallback) {
    const fb = parseFlexibleDate(fallback, null);
    if (fb) {
      timeSource = new Date(d.getFullYear(), d.getMonth(), d.getDate(), fb.getHours(), fb.getMinutes());
    }
  }

  const datePart = timeSource.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = timeSource.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

/** Formats a compact receipt date & time as "28 Nov · 12:26 PM". */
export function formatReceiptDateShort(primary?: string | null, fallback?: string | null): string {
  const d = parseFlexibleDate(primary, fallback);
  if (!d) return primary?.trim() || '';

  let timeSource = d;
  const primaryHasTime = /\d{1,2}:\d{2}|T\d{2}:\d{2}/.test(String(primary || ''));
  if (!primaryHasTime && fallback) {
    const fb = parseFlexibleDate(fallback, null);
    if (fb) {
      timeSource = new Date(d.getFullYear(), d.getMonth(), d.getDate(), fb.getHours(), fb.getMinutes());
    }
  }

  const datePart = timeSource.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
  const timePart = timeSource.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

