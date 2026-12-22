import { base64ToBytes, bytesToBase64, newId, sha256Hex } from './crypto';
import {
  STORAGE_KEY,
  applyStale,
  emptyCase,
  normalize,
  saveCase,
  type StorageLike,
} from './case-store';
import { createIdbLayer, type IdbLike } from './idb';
import { generatePacket } from './packet';
import type { AttachmentMeta, CaseData, Claim, Source, TimelineEvent } from './types';
import {
  EXTRACTION_LIMIT,
  FILE_TYPES,
  MAX_FILE_BYTES,
  MAX_ITEMS,
  MAX_NAME_CHARS,
  clean,
  date,
  validFile,
} from './validate';
import { routeOptionsFor } from './guides';

export interface Deps {
  localStorage: StorageLike;
  indexedDB?: IdbLike;
}

export function createDeps(overrides: Partial<Deps> = {}): Deps {
  return {
    localStorage: overrides.localStorage ?? (globalThis.localStorage as unknown as StorageLike),
    indexedDB: overrides.indexedDB ?? (globalThis.indexedDB as unknown as IdbLike | undefined),
  };
}

export const STORAGE_FULL =
  'Browser storage is full. Remove the new file or export a backup; the previous saved draft is intact.';

const MISSING_BYTES =
  'Original bytes are missing in this browser. Re-import the JSON backup or re-attach the file.';

export interface FlowResult {
  ok: boolean;
  message: string;
}

/* ------------------------------------------------------------------ */
/* Evidence (sources)                                                  */
/* ------------------------------------------------------------------ */

export interface PickedFile {
  name: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface AddSourceInput {
  title: string;
  date: string;
  type: string;
  text: string;
  location: string;
  verified: boolean;
  file?: PickedFile | null;
}

export interface AddSourceResult extends FlowResult {
  data: CaseData;
  saved: boolean;
  /** Present when a txt/eml file yielded a draft excerpt (nothing saved yet). */
  extractedText?: string;
}

export async function addSource(
  deps: Deps,
  data: CaseData,
  input: AddSourceInput,
): Promise<AddSourceResult> {
  const layer = createIdbLayer(deps.indexedDB);
  const title = clean(input.title);
  const location = clean(input.location);
  const picked = input.file ?? null;
  let text = clean(input.text);
  let attachment: AttachmentMeta | null = null;

  if (!title) return { ok: false, saved: false, message: 'Add a source title.', data };
  if (picked) {
    const ext = picked.name.split('.').pop()!.toLowerCase();
    if (!(FILE_TYPES as readonly string[]).includes(ext) || picked.size > MAX_FILE_BYTES || !picked.size) {
      return { ok: false, saved: false, message: 'Choose a supported, non-empty file under 750 KB.', data };
    }
    const bytes = new Uint8Array(await picked.arrayBuffer());
    const hash = await sha256Hex(bytes);
    attachment = {
      name: picked.name.slice(0, MAX_NAME_CHARS),
      type: ext,
      size: bytes.length,
      sha256: hash,
      base64: bytesToBase64(bytes),
    };
    if (!text && (ext === 'txt' || ext === 'eml')) {
      return {
        ok: false,
        saved: false,
        message: 'Draft excerpt extracted. Review and edit it, then select Add evidence again.',
        data,
        extractedText: new TextDecoder().decode(bytes).slice(0, EXTRACTION_LIMIT),
      };
    }
    if (!text && ['pdf', 'png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
      return {
        ok: false,
        saved: false,
        message:
          'PDFs and images are not extracted offline. Type the relevant wording into the excerpt field, note its page or region, then select Add evidence again.',
        data,
      };
    }
  }
  if (!text) return { ok: false, saved: false, message: 'Add an excerpt or description for this evidence.', data };

  const sid = newId();
  if (layer.available && attachment) {
    try {
      const db = await layer.open();
      await layer.put(db, sid, { sha256: attachment.sha256, base64: attachment.base64! });
      // Bytes now live in IndexedDB; keep metadata only in the draft JSON.
      attachment = { name: attachment.name, type: attachment.type, size: attachment.size, sha256: attachment.sha256 };
    } catch {
      /* keep embedded bytes */
    }
  }
  const next: CaseData = {
    ...data,
    sources: [
      ...data.sources,
      {
        id: sid,
        ref: 'S' + data.nextRef,
        title,
        date: date(input.date),
        type: input.type,
        text,
        location,
        verified: input.verified,
        file: attachment,
      },
    ],
    nextRef: data.nextRef + 1,
  };
  if (!saveCase(next, deps.localStorage)) {
    // Roll back exactly like the legacy app: the draft keeps no trace and the
    // IDB record is removed when it was written.
    await layer.withIdb(db => layer.del(db, sid));
    return { ok: false, saved: false, message: STORAGE_FULL, data };
  }
  return {
    ok: true,
    saved: true,
    message: attachment ? 'Original saved in this browser. Export a JSON backup.' : 'Evidence added.',
    data: next,
  };
}

export interface EditResult<T> extends FlowResult {
  value?: T;
}

/** Edit validation + the verified downgrade rule: editing the text or date of
 * a verified source downgrades it to unverified. */
export function editSource(
  x: Source,
  input: { title: string; text: string; date: string },
): EditResult<Source> {
  const title = clean(input.title);
  const text = clean(input.text);
  const d = date(input.date);
  if (!title || !text || (input.date && !d)) {
    return { ok: false, message: 'Title, excerpt, or date is invalid.' };
  }
  return {
    ok: true,
    message: '',
    value: { ...x, title, text, date: d, verified: x.verified && text === x.text && d === x.date },
  };
}

export function editEvent(
  x: TimelineEvent,
  input: { date: string; text: string },
): EditResult<TimelineEvent> {
  const text = clean(input.text);
  const d = date(input.date);
  if (!text || (input.date && !d)) {
    return { ok: false, message: 'Event or date is invalid.' };
  }
  return { ok: true, message: '', value: { ...x, date: d, text } };
}

export async function deleteSource(
  deps: Deps,
  data: CaseData,
  sourceId: string,
): Promise<FlowResult & { data: CaseData }> {
  const layer = createIdbLayer(deps.indexedDB);
  const gone = data.sources.find(s => s.id === sourceId);
  if (!gone) return { ok: false, message: '', data };
  // Save the revised draft FIRST (PR #24 review): if localStorage refuses the
  // save, the stored original must survive — the saved draft still references
  // the source, so deleting the bytes first would orphan that reference. The
  // bytes are deleted only once the draft no longer points at them; a failed
  // delete then leaves an orphan record, reported as the partial failure.
  const next: CaseData = { ...data, sources: data.sources.filter(s => s.id !== sourceId) };
  next.packetStale = !!next.packet;
  if (!saveCase(next, deps.localStorage)) return { ok: false, message: STORAGE_FULL, data };
  const idbOk = await layer.withIdb(db => layer.del(db, sourceId));
  const partial = !!gone.file && idbOk !== true;
  return {
    ok: true,
    message: partial
      ? 'Evidence removed from the draft, but its stored original could not be deleted.'
      : '',
    data: next,
  };
}

/* ------------------------------------------------------------------ */
/* Claims and events                                                   */
/* ------------------------------------------------------------------ */

function applyChange(
  deps: Deps,
  data: CaseData,
  mutate: (d: CaseData) => void,
): FlowResult & { data: CaseData } {
  const next: CaseData = {
    ...data,
    sources: [...data.sources],
    events: [...data.events],
    claims: [...data.claims],
  };
  mutate(next);
  next.packetStale = !!next.packet;
  if (!saveCase(next, deps.localStorage)) return { ok: false, message: STORAGE_FULL, data };
  return { ok: true, message: '', data: next };
}

export function addClaim(
  deps: Deps,
  data: CaseData,
  input: { text: string; quote: string; location: string; sourceId: string },
): FlowResult & { data: CaseData } {
  const text = clean(input.text);
  const quote = clean(input.quote);
  const location = clean(input.location);
  if (!text) return { ok: false, message: 'Describe the claim first.', data };
  if (quote && (!input.sourceId || !data.sources.find(s => s.id === input.sourceId)?.text.includes(quote))) {
    return { ok: false, message: 'Exact quote must appear in the selected evidence excerpt.', data };
  }
  return applyChange(deps, data, d => {
    d.claims.push({ id: newId(), text, quote, location, sourceId: input.sourceId });
  });
}

export function deleteClaim(deps: Deps, data: CaseData, claimId: string): FlowResult & { data: CaseData } {
  return applyChange(deps, data, d => {
    d.claims = d.claims.filter(c => c.id !== claimId);
  });
}

export function addEvent(
  deps: Deps,
  data: CaseData,
  input: { date: string; text: string; sourceId: string },
): FlowResult & { data: CaseData } {
  const text = clean(input.text);
  if (!text) return { ok: false, message: 'Describe the event first.', data };
  return applyChange(deps, data, d => {
    d.events.push({ id: newId(), date: date(input.date), text, sourceId: input.sourceId });
  });
}

export function deleteEvent(deps: Deps, data: CaseData, eventId: string): FlowResult & { data: CaseData } {
  return applyChange(deps, data, d => {
    d.events = d.events.filter(e => e.id !== eventId);
  });
}

/** Apply an edited source in place (UI wires the dialog form to this). */
export function replaceSource(
  deps: Deps,
  data: CaseData,
  source: Source,
): FlowResult & { data: CaseData } {
  return applyChange(deps, data, d => {
    d.sources = d.sources.map(s => (s.id === source.id ? source : s));
  });
}

export function replaceEvent(
  deps: Deps,
  data: CaseData,
  event: TimelineEvent,
): FlowResult & { data: CaseData } {
  return applyChange(deps, data, d => {
    d.events = d.events.map(e => (e.id === event.id ? event : e));
  });
}

/** Field edits (section 1 + guide fields): mark the packet stale, save. */
export function saveFields(deps: Deps, data: CaseData): FlowResult & { data: CaseData } {
  const next = applyStale(data);
  if (!saveCase(next, deps.localStorage)) return { ok: false, message: STORAGE_FULL, data };
  return { ok: true, message: '', data: next };
}

/** Packet textarea edits: persist the text; staleness is managed by generate. */
export function savePacketText(deps: Deps, data: CaseData, packet: string): FlowResult & { data: CaseData } {
  const next = { ...data, packet };
  if (!saveCase(next, deps.localStorage)) return { ok: false, message: STORAGE_FULL, data };
  return { ok: true, message: '', data: next };
}

/** Generate replaces the packet and clears the stale flag (UI confirms first). */
export function generate(deps: Deps, data: CaseData): FlowResult & { data: CaseData } {
  const next: CaseData = { ...data, packet: generatePacket(data), packetStale: false };
  if (!saveCase(next, deps.localStorage)) return { ok: false, message: STORAGE_FULL, data };
  return { ok: true, message: 'Packet generated. Review before sending.', data: next };
}

/* ------------------------------------------------------------------ */
/* Export / import / clear / download / migration                      */
/* ------------------------------------------------------------------ */

export async function exportCase(
  deps: Deps,
  data: CaseData,
): Promise<FlowResult & { json?: string }> {
  const layer = createIdbLayer(deps.indexedDB);
  const out: CaseData = JSON.parse(JSON.stringify(data));
  let missing = 0;
  for (const source of out.sources) {
    const f = source.file;
    if (!f) continue;
    const rec = await layer.withIdb(db => layer.get(db, source.id));
    if (rec && rec.sha256 === f.sha256) f.base64 = rec.base64;
    else if (f.base64 === undefined) missing++;
  }
  if (missing) {
    return {
      ok: false,
      message: `${missing} stored original${missing > 1 ? 's are' : ' is'} missing; re-import the JSON backup or re-attach the file before exporting.`,
    };
  }
  return { ok: true, message: '', json: JSON.stringify(out, null, 2) };
}

/** Sanitize an imported JSON object into a CaseData; validFile() may throw. */
function sanitizeCase(x: Record<string, any>): CaseData {
  const guideService = ['claude', 'gemini', 'openai'].includes(x.guideService) ? x.guideService : '';
  const routeKeys = Object.keys(routeOptionsFor(guideService));
  const rawDecision = typeof x.guideDecision === 'string' ? x.guideDecision : '';
  const incoming: CaseData = {
    platform: clean(x.platform),
    account: clean(x.account),
    decision: clean(x.decision),
    request: clean(x.request),
    deadline: date(x.deadline),
    sources: (x.sources as any[]).map(s => ({
      id: String(s.id),
      ref: String(s.ref),
      title: clean(s.title),
      date: date(s.date),
      type: clean(s.type),
      text: clean(s.text),
      location: clean(s.location),
      verified: s.verified === true,
      file: validFile(s.file),
    })),
    events: (x.events as any[]).map(e => ({
      id: String(e.id),
      date: date(e.date),
      text: clean(e.text),
      sourceId: String(e.sourceId || ''),
    })),
    claims: (Array.isArray(x.claims) ? (x.claims as any[]) : []).map(c => ({
      id: String(c.id),
      text: clean(c.text),
      quote: clean(c.quote),
      location: clean(c.location),
      sourceId: String(c.sourceId || ''),
    })),
    nextRef: Math.max(1, Math.floor(Number(x.nextRef) || 1)),
    guideService,
    // Keep the selected route when it is a valid decision for the imported
    // service (PR #24 review); a mismatch falls back to '' and the route
    // display resolves its first option, exactly as an unset choice does.
    guideDecision: routeKeys.includes(rawDecision) ? rawDecision : '',
    noticeRoute: clean(x.noticeRoute),
    noticeDate: date(x.noticeDate),
    region: clean(x.region),
    accountType: clean(x.accountType),
    priorAppeals: clean(x.priorAppeals),
    packet: clean(x.packet),
    // A stale packet must stay stale across an export/import round trip
    // (PR #24 review); otherwise the field is derived from packet edits.
    packetStale: x.packetStale === true,
  };
  return incoming;
}

export async function importCase(
  deps: Deps,
  data: CaseData,
  jsonText: string,
): Promise<FlowResult & { data: CaseData }> {
  const layer = createIdbLayer(deps.indexedDB);
  let x: Record<string, any>;
  try {
    x = JSON.parse(jsonText);
  } catch {
    return { ok: false, message: 'Invalid case JSON. No changes made.', data };
  }
  if (
    !x ||
    !Array.isArray(x.sources) ||
    !Array.isArray(x.events) ||
    x.sources.length > MAX_ITEMS ||
    x.events.length > MAX_ITEMS
  ) {
    return { ok: false, message: 'Case structure is not valid. No changes made.', data };
  }

  const written: { id: string; prev?: { sha256: string; base64: string } }[] = [];
  const restoreWritten = async () => {
    for (const w of written.reverse()) {
      if (w.prev) await layer.withIdb(db => layer.put(db, w.id, w.prev!));
      else await layer.withIdb(db => layer.del(db, w.id));
    }
  };

  try {
    const incoming = sanitizeCase(x);
    normalize(incoming);
    // Verify every original's bytes BEFORE touching storage.
    for (const source of incoming.sources) {
      const f = source.file;
      if (!f) continue;
      let bytes: Uint8Array;
      if (f.base64 !== undefined) {
        bytes = base64ToBytes(f.base64);
      } else {
        const rec = await layer.withIdb(db => layer.get(db, source.id));
        if (!rec || rec.sha256 !== f.sha256) {
          throw Error(`Original bytes missing for ${source.ref}; import the JSON backup with embedded originals`);
        }
        bytes = base64ToBytes(rec.base64);
      }
      if ((await sha256Hex(bytes)) !== f.sha256) throw Error('Attachment checksum mismatch');
    }
    // Move embedded bytes into IndexedDB, then strip them from the draft.
    if (layer.available) {
      try {
        const db = await layer.open();
        for (const source of incoming.sources) {
          const f = source.file;
          if (!f || f.base64 === undefined) continue;
          const prev = await layer.get(db, source.id);
          await layer.put(db, source.id, { sha256: f.sha256, base64: f.base64 });
          written.push({ id: source.id, prev });
        }
        for (const source of incoming.sources) {
          const f = source.file;
          if (f && f.base64 !== undefined) delete f.base64;
        }
      } catch {
        await restoreWritten();
      }
    }
    if (!saveCase(incoming, deps.localStorage)) {
      await restoreWritten();
      return { ok: false, message: STORAGE_FULL, data };
    }
    return { ok: true, message: 'Case imported.', data: incoming };
  } catch (err) {
    return {
      ok: false,
      message: `${(err && (err as Error).message) || 'Import failed'}. No changes made.`,
      data,
    };
  }
}

export async function clearDraft(deps: Deps): Promise<FlowResult & { data: CaseData }> {
  const layer = createIdbLayer(deps.indexedDB);
  const cleared = await layer.withIdb(db => layer.clear(db));
  const idbCleared = !layer.available || cleared === true;
  deps.localStorage.removeItem(STORAGE_KEY);
  return {
    ok: true,
    message: idbCleared
      ? 'Browser draft cleared.'
      : 'Browser draft cleared, but stored originals could not be removed; clear browser site data to delete them.',
    data: emptyCase(),
  };
}

/** Resolve the stored original's bytes for download, or explain why not. */
export async function downloadOriginalBytes(
  deps: Deps,
  source: Source,
): Promise<{ bytes?: Uint8Array; message?: string }> {
  const layer = createIdbLayer(deps.indexedDB);
  const f = source.file;
  if (!f) return { message: MISSING_BYTES };
  const rec = await layer.withIdb(db => layer.get(db, source.id));
  if (rec && rec.sha256 === f.sha256) return { bytes: base64ToBytes(rec.base64) };
  if (f.base64) return { bytes: base64ToBytes(f.base64) };
  return { message: MISSING_BYTES };
}

/**
 * One-time upgrade of drafts that embedded original bytes in localStorage:
 * move them to IndexedDB, strip the embedded copies, save. Idempotent — a
 * re-boot finds nothing to do. Silent no-op when IndexedDB is unavailable.
 */
export async function migrateLegacyEmbedded(
  deps: Deps,
  data: CaseData,
): Promise<FlowResult & { data: CaseData }> {
  const layer = createIdbLayer(deps.indexedDB);
  if (!layer.available) return { ok: true, message: '', data };
  let changed = false;
  try {
    const db = await layer.open();
    for (const s of data.sources) {
      const f = s.file;
      if (f && typeof f.base64 === 'string') {
        await layer.put(db, s.id, { sha256: f.sha256, base64: f.base64 });
        delete f.base64;
        changed = true;
      }
    }
  } catch {
    return { ok: true, message: '', data };
  }
  if (changed) {
    saveCase(data, deps.localStorage);
    return {
      ok: true,
      message: 'Draft upgraded: original files now use expanded browser storage.',
      data,
    };
  }
  return { ok: true, message: '', data };
}