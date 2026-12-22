/*
 * Local-calendar date helpers. The app stores dates as 'YYYY-MM-DD' strings
 * (the legacy contract); affectUI's DatePicker works in local Date objects at
 * local midnight, so conversions live here — never in UTC.
 */
const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Parse a 'YYYY-MM-DD' string to a local-midnight Date, or null when the
 * string is malformed or not a real calendar date (2026-02-30 → null). */
export function parseYMD(s: string): Date | null {
  if (!YMD.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? dt : null;
}

/** Format a Date back to 'YYYY-MM-DD' in the local calendar ('' for null). */
export function fmtYMD(d: Date | null): string {
  if (!d) return '';
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(d.getFullYear(), 4)}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}