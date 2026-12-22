import type { CaseData, Source, TimelineEvent } from './types';
import { STORAGE_BUDGET } from './validate';

export const STORAGE_KEY='appeal...r-v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function emptyCase(): CaseData {
  return {
    platform: '', account: '', decision: '', request: '', deadline: '',
    sources: [], events: [], claims: [], nextRef: 1,
    guideService: '', guideDecision: '', noticeRoute: '', noticeDate: '',
    region: '', accountType: '', priorAppeals: '', packet: '',
  };
}

/**
 * Repair citation refs (S1, S2, …): keep well-formed refs, reassign malformed
 * ones from the high-water mark, and raise nextRef past every existing ref.
 * Legacy normalize(), ported exactly.
 */
export function normalize(data: CaseData): void {
  data.claims = Array.isArray(data.claims) ? data.claims : [];
  let n = 1;
  for (const s of data.sources) {
    if (/^S[1-9]\d*$/.test(s.ref || '')) n = Math.max(n, Number(s.ref.slice(1)) + 1);
  }
  for (const s of data.sources) {
    if (!/^S[1-9]\d*$/.test(s.ref || '')) s.ref = 'S' + n++;
  }
  data.nextRef = Math.max(n, Number(data.nextRef) || 1);
}

/** Load the saved draft; null when absent or structurally invalid. */
export function loadCase(localStorage: StorageLike): CaseData | null {
  try {
    const x = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (x && Array.isArray(x.sources) && Array.isArray(x.events)) return x as CaseData;
  } catch {
    /* corrupt draft: fall through to empty */
  }
  return null;
}

/** Serialize within the storage budget. false on any failure — the previous
 * saved draft stays intact (legacy save(), ported exactly). */
export function saveCase(data: CaseData, localStorage: StorageLike): boolean {
  try {
    const json = JSON.stringify(data);
    if (json.length > STORAGE_BUDGET) throw Error('Case exceeds browser storage budget');
    localStorage.setItem(STORAGE_KEY, json);
    return true;
  } catch {
    return false;
  }
}

/** The citation chip text for an event/claim: [S1], [MISSING SOURCE], or the
 * unverified-recollection marker. */
export function cite(sourceId: string, sources: Source[]): string {
  const s = sources.find(s => s.id === sourceId);
  return s ? '[' + s.ref + ']' : sourceId ? '[MISSING SOURCE]' : '[My recollection — unverified]';
}

/** Undated events sort last ('9999' sentinel), same locale compare as legacy. */
export function sortEvents(events: TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
}

/** Pre-submission review gaps — exact strings from the legacy app. */
export function collectGaps(data: CaseData): string[] {
  const g: string[] = [];
  for (const s of data.sources) {
    if (!s.verified) g.push(`Evidence not checked against original: ${s.ref} ${s.title}`);
  }
  if (!data.deadline) g.push('Appeal deadline has not been recorded.');
  if (!data.sources.length) g.push('No supporting evidence has been added.');
  if (!data.events.length) g.push('No timeline events have been added.');
  for (const e of data.events) {
    if (!e.sourceId || !data.sources.some(s => s.id === e.sourceId)) {
      g.push(`${e.sourceId ? 'Broken citation' : 'Unverified event'}: ${e.date || 'undated'} — ${e.text.slice(0, 80)}`);
    }
  }
  for (const c of data.claims) {
    if (!c.sourceId) g.push(`Unsupported claim: ${c.text.slice(0, 80)}`);
    else if (!data.sources.some(s => s.id === c.sourceId)) g.push(`Broken claim citation: ${c.text.slice(0, 80)}`);
    else if (c.quote && !data.sources.find(s => s.id === c.sourceId)!.text.includes(c.quote)) {
      g.push(`Quote not found in cited excerpt: ${c.text.slice(0, 80)}`);
    }
  }
  return g;
}

/** The packet-stale rule: any change marks a generated packet stale. */
export function applyStale(data: CaseData): CaseData {
  return { ...data, packetStale: !!data.packet };
}