const MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * Parses Indian bank / Setu BBPS due dates into a local midnight Date.
 * Handles DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD (and ISO timestamps),
 * DD Mon YYYY, Mon DD, YYYY, ordinal suffixes (22nd Dec 2026), and yearless "22 Dec".
 */
export function parseIndianBankDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr
    .trim()
    .replace(/(\d+)(st|nd|rd|th)\b/gi, '$1')
    .replace(/\s+/g, ' ');
  if (!trimmed) return null;

  // 1. ISO YYYY-MM-DD or YYYY/MM/DD (with optional time) -> parse as local date to avoid UTC off-by-one
  const isoMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) return d;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY (Indian standard — must run BEFORE native Date() which assumes MM/DD/YYYY)
  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    let year = parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime()) && d.getMonth() === month && d.getDate() === day) return d;
  }

  // 3. DD Mon YYYY or DD-Mon-YYYY or DD Mon, YYYY
  const dMonYMatch = trimmed.match(/^(\d{1,2})[\s\-,]+([A-Za-z]{3,9})[\s\-,]+(\d{2,4})$/);
  if (dMonYMatch) {
    const day = parseInt(dMonYMatch[1], 10);
    const mIdx = MONTHS_SHORT.indexOf(dMonYMatch[2].slice(0, 3).toLowerCase());
    let year = parseInt(dMonYMatch[3], 10);
    if (year < 100) year += 2000;
    if (mIdx !== -1) {
      const d = new Date(year, mIdx, day);
      if (!Number.isNaN(d.getTime()) && d.getMonth() === mIdx && d.getDate() === day) return d;
    }
  }

  // 4. Mon DD, YYYY or Mon-DD-YYYY
  const monDYMatch = trimmed.match(/^([A-Za-z]{3,9})[\s\-]+(\d{1,2}),?[\s\-]+(\d{2,4})$/);
  if (monDYMatch) {
    const mIdx = MONTHS_SHORT.indexOf(monDYMatch[1].slice(0, 3).toLowerCase());
    const day = parseInt(monDYMatch[2], 10);
    let year = parseInt(monDYMatch[3], 10);
    if (year < 100) year += 2000;
    if (mIdx !== -1) {
      const d = new Date(year, mIdx, day);
      if (!Number.isNaN(d.getTime()) && d.getMonth() === mIdx && d.getDate() === day) return d;
    }
  }

  // 5. Yearless "22 Dec" or "22-Dec" or "Dec 22"
  const dMonNoYear = trimmed.match(/^(\d{1,2})[\s\-]+([A-Za-z]{3,9})$/) || trimmed.match(/^([A-Za-z]{3,9})[\s\-]+(\d{1,2})$/);
  if (dMonNoYear) {
    const isFirstNum = /^\d+$/.test(dMonNoYear[1]);
    const day = parseInt(isFirstNum ? dMonNoYear[1] : dMonNoYear[2], 10);
    const monStr = (isFirstNum ? dMonNoYear[2] : dMonNoYear[1]).slice(0, 3).toLowerCase();
    const mIdx = MONTHS_SHORT.indexOf(monStr);
    if (mIdx !== -1) {
      const now = new Date();
      let year = now.getFullYear();
      let d = new Date(year, mIdx, day);
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      // If parsed date is more than 180 days in the past, assume next year (e.g. Jan due date seen in Dec)
      if ((today.getTime() - d.getTime()) / (24 * 60 * 60 * 1000) > 180) {
        d = new Date(year + 1, mIdx, day);
      }
      if (!Number.isNaN(d.getTime()) && d.getMonth() === mIdx && d.getDate() === day) return d;
    }
  }

  // 6. Fallback native parse normalized to local midnight
  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) {
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }

  return null;
}

export function formatDueCountdownText(target: Date, now: Date = new Date()): string {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDay = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffDays = Math.round((targetDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) return `in ${diffDays} days`;
  if (diffDays === 1) return 'Due tomorrow';
  if (diffDays === 0) return 'Due today';
  return `${Math.abs(diffDays)} days overdue`;
}
