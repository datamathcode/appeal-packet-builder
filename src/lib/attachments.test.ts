/**
 * The hybrid IndexedDB storage suite — a direct port of the legacy
 * attachments.cjs contract (reviewed in #17/#20 and by Blancbot): bytes live
 * in IndexedDB, the case JSON keeps metadata only, exports re-embed, imports
 * verify checksums before touching storage, and every failure path leaves the
 * saved draft unchanged and says so honestly.
 */
import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, emptyCase } from './case-store';
import {
  addSource,
  clearDraft,
  createDeps,
  deleteSource,
  downloadOriginalBytes,
  exportCase,
  importCase,
  migrateLegacyEmbedded,
  STORAGE_FULL,
  type Deps,
} from './flow';
import { createIdbLayer, type IdbLike } from './idb';
import type { CaseData } from './types';
import { createIdbMock } from '../test/idb-mock';
import {
  b64,
  binaryFile,
  decode,
  MemStorage,
  PNG_FIXTURE,
  sha,
  textFile,
} from '../test/helpers';

const DB = 'appeal-packet-builder';
const STORE = 'originals';

interface Harness {
  mock: ReturnType<typeof createIdbMock>;
  storage: MemStorage;
  deps: Deps;
}

function harness(): Harness {
  const mock = createIdbMock();
  const storage = new MemStorage();
  const deps = createDeps({ localStorage: storage, indexedDB: mock.indexedDB });
  return { mock, storage, deps };
}

/** IndexedDB whose open() throws — the legacy suite's "broken IDB" variant. */
function brokenIdb(): IdbLike {
  return {
    open() {
      throw Error('blocked');
    },
  };
}

async function putRecord(h: Harness, id: string, content: string) {
  const layer = createIdbLayer(h.mock.indexedDB);
  const db = await layer.open();
  await layer.put(db, id, { sha256: await sha(content), base64: b64(content) });
}

function sourceWith(id: string, ref: string, sha256: string, over: Partial<CaseData['sources'][0]> = {}) {
  return {
    id,
    ref,
    title: 'T',
    date: '',
    type: 'Platform notice',
    text: 'x',
    location: '',
    verified: false,
    file: { name: 'a.txt', type: 'txt', size: 1, sha256 },
    ...over,
  };
}

describe('hybrid storage', () => {
  it('extracts a txt/eml draft without saving, then stores bytes in IndexedDB on the second pass', async () => {
    const h = harness();
    const content = 'Appeal notice: account disabled.';
    const first = await addSource(h.deps, emptyCase(), {
      title: 'Suspension notice', date: '2026-03-12', type: 'Platform notice',
      text: '', location: '', verified: true, file: textFile('notice.eml', content),
    });
    expect(first.saved).toBe(false);
    expect(first.extractedText).toBe(content);
    expect(h.storage.saved, 'the extraction step must not store bytes yet').toBeNull();
    expect(h.mock.raw(DB, STORE).size).toBe(0);

    const second = await addSource(h.deps, first.data, {
      title: 'Suspension notice', date: '2026-03-12', type: 'Platform notice',
      text: content, location: '', verified: true, file: textFile('notice.eml', content),
    });
    expect(second.saved).toBe(true);
    const json = JSON.parse(h.storage.saved!);
    expect(json.sources[0].verified).toBe(true);
    expect(json.sources[0].file.name).toBe('notice.eml');
    expect(json.sources[0].file.base64, 'the case JSON must not embed original bytes').toBeUndefined();
    expect(json.sources[0].text).toBe(content);
    expect(json.sources[0].file.sha256).toMatch(/^[a-f0-9]{64}$/);
    const rec = h.mock.raw(DB, STORE).get(second.data.sources[0].id);
    expect(rec, 'original bytes must live in IndexedDB').toBeTruthy();
    expect(rec!.sha256).toBe(await sha(content));
    expect(decode(rec!.base64)).toBe(content);
  });

  it('exports re-embed stored originals so backups stay self-contained', async () => {
    const h = harness();
    const content = 'Appeal notice: account disabled.';
    const added = await addSource(h.deps, emptyCase(), {
      title: 'Suspension notice', date: '2026-03-12', type: 'Platform notice',
      text: content, location: '', verified: true, file: textFile('notice.eml', content),
    });
    const exported = await exportCase(h.deps, added.data);
    expect(exported.ok).toBe(true);
    const parsed = JSON.parse(exported.json!);
    expect(parsed.sources[0].file.base64, 'export must re-embed original bytes').toBeTruthy();
    expect(decode(parsed.sources[0].file.base64)).toBe(content);
  });

  it('imports the metadata-only internal JSON by finding bytes in IndexedDB', async () => {
    const h = harness();
    const content = 'Appeal notice: account disabled.';
    const added = await addSource(h.deps, emptyCase(), {
      title: 'Suspension notice', date: '2026-03-12', type: 'Platform notice',
      text: content, location: '', verified: true, file: textFile('notice.eml', content),
    });
    const internalJson = h.storage.saved!;
    const storage2 = new MemStorage();
    const deps2 = createDeps({ localStorage: storage2, indexedDB: h.mock.indexedDB });
    const imported = await importCase(deps2, emptyCase(), internalJson);
    expect(imported.ok).toBe(true);
    expect(imported.message).toBe('Case imported.');
    const saved2 = JSON.parse(storage2.saved!);
    expect(saved2.sources[0].file.sha256).toBe(added.data.sources[0].file!.sha256);
    expect(saved2.sources[0].file.base64, 're-imported case JSON stays metadata-only').toBeUndefined();
  });

  it('keeps all three originals alive through an export/import round trip', async () => {
    const h = harness();
    let data = emptyCase();
    for (let i = 0; i < 3; i++) {
      const added = await addSource(h.deps, data, {
        title: `Notice ${i}`, date: '', type: 'Platform notice',
        text: `Text ${i}`, location: '', verified: false, file: textFile(`n${i}.txt`, `content ${i}`),
      });
      data = added.data;
    }
    const exported = await exportCase(h.deps, data);
    expect(exported.ok).toBe(true);
    const storage2 = new MemStorage();
    const deps2 = createDeps({ localStorage: storage2, indexedDB: h.mock.indexedDB });
    const imported = await importCase(deps2, emptyCase(), exported.json!);
    expect(imported.ok).toBe(true);
    expect(JSON.parse(storage2.saved!).sources).toHaveLength(3);
  });

  it('moves PDF bytes to IndexedDB and keeps the JSON metadata-only', async () => {
    const h = harness();
    const content = 'Synthetic PDF content';
    const added = await addSource(h.deps, emptyCase(), {
      title: 'PDF notice', date: '', type: 'Platform notice',
      text: 'Quoted wording from page 2', location: 'Page 2', verified: false,
      file: binaryFile('notice.pdf', new TextEncoder().encode(content)),
    });
    expect(added.saved).toBe(true);
    const json = JSON.parse(h.storage.saved!);
    expect(json.sources[0].file.base64).toBeUndefined();
    const rec = h.mock.raw(DB, STORE).get(added.data.sources[0].id);
    expect(decode(rec!.base64)).toBe(content);
  });

  it('names the manual workflow for a PDF without an excerpt and saves nothing', async () => {
    const h = harness();
    const before = h.storage.saved;
    const res = await addSource(h.deps, emptyCase(), {
      title: 'PDF notice', date: '', type: 'Platform notice',
      text: '', location: '', verified: false,
      file: binaryFile('notice.pdf', new TextEncoder().encode('x')),
    });
    expect(res.message).toMatch(/not extracted offline/);
    expect(res.saved).toBe(false);
    expect(h.storage.saved).toBe(before);
    expect(h.mock.raw(DB, STORE).size).toBe(0);
  });

  it('downloads the original bytes from IndexedDB', async () => {
    const h = harness();
    const added = await addSource(h.deps, emptyCase(), {
      title: 'PNG', date: '', type: 'Other record',
      text: 'Synthetic image record', location: '', verified: false,
      file: binaryFile('notice.png', PNG_FIXTURE),
    });
    const dl = await downloadOriginalBytes(h.deps, added.data.sources[0]);
    expect(dl.message).toBeUndefined();
    expect(dl.bytes).toBeTruthy();
    expect(new TextDecoder().decode(dl.bytes!)).toContain('Synthetic fixture');
  });
});

describe('import tamper protection', () => {
  async function embeddedBackup(): Promise<{ h: Harness; backup: Record<string, any>; before: string | null }> {
    const h = harness();
    const added = await addSource(h.deps, emptyCase(), {
      title: 'Suspension notice', date: '', type: 'Platform notice',
      text: 'Appeal notice: account disabled.', location: '', verified: true,
      file: textFile('notice.eml', 'Appeal notice: account disabled.'),
    });
    const exported = await exportCase(h.deps, added.data);
    return { h, backup: JSON.parse(exported.json!), before: h.storage.saved };
  }

  it('rejects tampered base64 with the checksum reason and no changes', async () => {
    const { h, backup, before } = await embeddedBackup();
    const b: string = backup.sources[0].file.base64;
    backup.sources[0].file.base64 = (b[0] === 'A' ? 'B' : 'A') + b.slice(1);
    const res = await importCase(h.deps, emptyCase(), JSON.stringify(backup));
    expect(res.ok).toBe(false);
    expect(res.message).toMatch(/Attachment checksum mismatch\. No changes made\./);
    expect(h.storage.saved).toBe(before);
    expect(res.data.sources).toHaveLength(0);
  });

  it('rejects a resized original with the size reason and no changes', async () => {
    const { h, backup, before } = await embeddedBackup();
    backup.sources[0].file.size += 1;
    const res = await importCase(h.deps, emptyCase(), JSON.stringify(backup));
    expect(res.message).toMatch(/Invalid attachment size\. No changes made\./);
    expect(h.storage.saved).toBe(before);
  });

  it('rejects an oversized original', async () => {
    const { h, backup, before } = await embeddedBackup();
    backup.sources[0].file.size = 750_001;
    const res = await importCase(h.deps, emptyCase(), JSON.stringify(backup));
    expect(res.message).toMatch(/Invalid attachment\. No changes made\./);
    expect(h.storage.saved).toBe(before);
  });

  it('rejects metadata-only sources whose bytes are missing, naming the source', async () => {
    const { backup } = await embeddedBackup();
    delete backup.sources[0].file.base64;
    const h2 = harness(); // fresh: no stored record for S1
    const res = await importCase(h2.deps, emptyCase(), JSON.stringify(backup));
    expect(res.message).toMatch(/Original bytes missing for S1/);
    expect(res.message).toMatch(/No changes made\./);
    expect(h2.storage.saved).toBeNull();
  });

  it('rejects invalid JSON with the parse reason', async () => {
    const h = harness();
    const before = h.storage.saved;
    const res = await importCase(h.deps, emptyCase(), 'not json{');
    expect(res.message).toMatch(/Invalid case JSON\. No changes made\./);
    expect(h.storage.saved).toBe(before);
  });

  it('rejects an invalid structure with its reason', async () => {
    const h = harness();
    const res = await importCase(h.deps, emptyCase(), JSON.stringify({ platform: 'X' }));
    expect(res.message).toMatch(/Case structure is not valid\. No changes made\./);
    expect(h.storage.saved).toBeNull();
  });
});

describe('quota, rollback, and honest partial failures', () => {
  it('rolls the IndexedDB write back when the draft save hits a quota', async () => {
    const h = harness();
    const before = h.storage.saved;
    h.storage.failSave = true;
    const res = await addSource(h.deps, emptyCase(), {
      title: 'T', date: '', type: 'Other record', text: 'x', location: '', verified: false,
      file: textFile('quota.txt', 'quota'),
    });
    expect(res.saved).toBe(false);
    expect(res.message).toBe(STORAGE_FULL);
    expect(res.data).toEqual(emptyCase());
    expect(h.storage.saved).toBe(before);
    expect(h.mock.raw(DB, STORE).size, 'quota rollback must delete the orphan record').toBe(0);
  });

  it('deleting a source deletes its stored original', async () => {
    const h = harness();
    const added = await addSource(h.deps, emptyCase(), {
      title: 'T', date: '', type: 'Platform notice', text: 'x', location: '', verified: false,
      file: textFile('a.txt', 'x'),
    });
    const id = added.data.sources[0].id;
    const del = await deleteSource(h.deps, added.data, id);
    expect(del.ok).toBe(true);
    expect(h.mock.raw(DB, STORE).has(id)).toBe(false);
    expect(del.data.sources).toHaveLength(0);
  });

  it('reports a partial failure when a source delete cannot reach IndexedDB', async () => {
    const storage = new MemStorage();
    const deps = createDeps({ localStorage: storage, indexedDB: brokenIdb() });
    const seed: CaseData = {
      ...emptyCase(),
      nextRef: 2,
      sources: [sourceWith('s1', 'S1', await sha('x'))],
    };
    const res = await deleteSource(deps, seed, 's1');
    expect(res.message).toMatch(/could not be deleted/);
    expect(res.data.sources).toHaveLength(0);
    expect(JSON.parse(storage.saved!).sources).toHaveLength(0);
  });

  it('keeps the stored original when the revised draft cannot be saved (PR #24 review)', async () => {
    const h = harness();
    const added = await addSource(h.deps, emptyCase(), {
      title: 'T', date: '', type: 'Platform notice', text: 'x', location: '', verified: false,
      file: textFile('a.txt', 'x'),
    });
    const id = added.data.sources[0].id;
    expect(h.mock.raw(DB, STORE).has(id)).toBe(true);
    h.storage.failSave = true; // every save from here throws, like a full quota
    const res = await deleteSource(h.deps, added.data, id);
    expect(res.ok).toBe(false);
    expect(res.message).toBe(STORAGE_FULL);
    expect(res.data).toEqual(added.data);
    expect(
      h.mock.raw(DB, STORE).has(id),
      'the original must survive a failed save — the saved draft still references it',
    ).toBe(true);
    h.storage.failSave = false;
    const ok = await deleteSource(h.deps, added.data, id);
    expect(ok.ok).toBe(true);
    expect(h.mock.raw(DB, STORE).has(id)).toBe(false);
  });

  it('preserves guideDecision and packetStale across an export/import round trip (PR #24 review)', async () => {
    const h = harness();
    const data: CaseData = {
      ...emptyCase(),
      guideService: 'claude',
      guideDecision: 'warning',
      packet: 'Generated draft text',
      packetStale: true,
    };
    const exported = await exportCase(h.deps, data);
    expect(exported.ok).toBe(true);
    const storage2 = new MemStorage();
    const deps2 = createDeps({ localStorage: storage2, indexedDB: h.mock.indexedDB });
    const imported = await importCase(deps2, emptyCase(), exported.json!);
    expect(imported.ok).toBe(true);
    const saved2 = JSON.parse(storage2.saved!);
    expect(saved2.guideService).toBe('claude');
    expect(saved2.guideDecision, 'the chosen route must survive the round trip').toBe('warning');
    expect(saved2.packet).toBe('Generated draft text');
    expect(saved2.packetStale, 'a stale packet must stay stale').toBe(true);
  });

  it('drops a guideDecision that does not belong to the imported service', async () => {
    const h = harness();
    const json = JSON.stringify({
      ...emptyCase(),
      guideService: 'claude',
      guideDecision: 'disabled', // a Gemini-only decision key
    });
    const res = await importCase(h.deps, emptyCase(), json);
    expect(res.ok).toBe(true);
    expect(JSON.parse(h.storage.saved!).guideDecision).toBe('');
  });

  it('clear with a broken IndexedDB removes the draft and reports the partial failure', async () => {
    const storage = new MemStorage();
    const deps = createDeps({ localStorage: storage, indexedDB: brokenIdb() });
    storage.setItem(STORAGE_KEY, JSON.stringify(emptyCase()));
    const res = await clearDraft(deps);
    expect(storage.getItem(STORAGE_KEY), 'clear must still remove the localStorage draft').toBeNull();
    expect(res.message).toMatch(/could not be removed/);
    expect(res.message).not.toMatch(/^Browser draft cleared\.$/);
    expect(res.data).toEqual(emptyCase());
  });

  it('clear with working storage empties both stores and says so', async () => {
    const h = harness();
    const added = await addSource(h.deps, emptyCase(), {
      title: 'T', date: '', type: 'Platform notice', text: 'x', location: '', verified: false,
      file: textFile('a.txt', 'x'),
    });
    expect(h.mock.raw(DB, STORE).size).toBe(1);
    const res = await clearDraft(h.deps);
    expect(res.message).toMatch(/^Browser draft cleared\./);
    expect(h.storage.getItem(STORAGE_KEY)).toBeNull();
    expect(h.mock.raw(DB, STORE).size, 'clear must empty the IndexedDB store').toBe(0);
    expect(res.data).toEqual(emptyCase());
    expect(added.saved).toBe(true);
  });

  it('export refuses when a stored original is missing, with counts', async () => {
    const h = harness();
    const orphan: CaseData = {
      ...emptyCase(),
      nextRef: 3,
      sources: [sourceWith('orphan1', 'S1', await sha('x')), sourceWith('orphan2', 'S2', await sha('y'))],
    };
    const res = await exportCase(h.deps, orphan);
    expect(res.ok).toBe(false);
    expect(res.json).toBeUndefined();
    expect(res.message).toMatch(/^2 stored originals are missing; re-import the JSON backup/);
  });

  it('download refuses with the missing-bytes message', async () => {
    const h = harness();
    const orphan: CaseData = {
      ...emptyCase(),
      nextRef: 2,
      sources: [sourceWith('orphan1', 'S1', await sha('x'))],
    };
    const dl = await downloadOriginalBytes(h.deps, orphan.sources[0]);
    expect(dl.bytes).toBeUndefined();
    expect(dl.message).toMatch(/Original bytes are missing/);
  });
});

describe('import overwrite restores overwritten originals', () => {
  const ovId = 'ov1';

  async function seedOverwrite() {
    const h = harness();
    await putRecord(h, ovId, 'Original bytes');
    const seed: CaseData = {
      ...emptyCase(),
      nextRef: 2,
      sources: [sourceWith(ovId, 'S1', await sha('Original bytes'), { title: 'Original', text: 'orig' })],
    };
    h.storage.setItem(STORAGE_KEY, JSON.stringify(seed));
    const replacement = JSON.stringify({
      platform: 'X', account: '', decision: '', request: '', deadline: '', packet: '',
      sources: [{
        id: ovId, ref: 'S1', title: 'Replacement', date: '', type: 'Platform notice',
        text: 'rep', location: '', verified: false,
        file: {
          name: 'rep.txt', type: 'txt', size: 26,
          sha256: await sha('Replacement original bytes'),
          base64: b64('Replacement original bytes'),
        },
      }],
      events: [], claims: [], nextRef: 2,
    });
    return { h, seed, replacement, before: h.storage.saved };
  }

  it('restores the overwritten record when the import save fails', async () => {
    const { h, seed, replacement, before } = await seedOverwrite();
    h.storage.failSave = true;
    const res = await importCase(h.deps, seed, replacement);
    expect(res.ok).toBe(false);
    expect(h.storage.saved, 'a failed import save must leave the case unchanged').toBe(before);
    const restored = h.mock.raw(DB, STORE).get(ovId)!;
    expect(restored.base64).toBe(b64('Original bytes'));
    expect(restored.sha256).toBe(await sha('Original bytes'));
  });

  it('replaces the record and saves metadata-only JSON on success', async () => {
    const { h, seed, replacement } = await seedOverwrite();
    const res = await importCase(h.deps, seed, replacement);
    expect(res.ok).toBe(true);
    const savedJson = JSON.parse(h.storage.saved!);
    expect(savedJson.sources[0].file.sha256).toBe(await sha('Replacement original bytes'));
    expect(savedJson.sources[0].file.base64).toBeUndefined();
    expect(decode(h.mock.raw(DB, STORE).get(ovId)!.base64)).toBe('Replacement original bytes');
  });

  it('restores the true original when duplicate ids force a LIFO rollback', async () => {
    const h = harness();
    await putRecord(h, 'dup1', 'true original');
    const seed: CaseData = {
      ...emptyCase(),
      nextRef: 2,
      sources: [sourceWith('dup1', 'S1', await sha('true original'))],
    };
    h.storage.setItem(STORAGE_KEY, JSON.stringify(seed));
    const dupJson = JSON.stringify({
      platform: 'X', sources: [
        {
          id: 'dup1', ref: 'S1', title: 'First', date: '', type: 'Platform notice',
          text: 'a', location: '', verified: false,
          file: { name: 'a.txt', type: 'txt', size: 1, sha256: await sha('A'), base64: b64('A') },
        },
        {
          id: 'dup1', ref: 'S2', title: 'Second', date: '', type: 'Platform notice',
          text: 'b', location: '', verified: false,
          file: { name: 'b.txt', type: 'txt', size: 1, sha256: await sha('B'), base64: b64('B') },
        },
      ],
      events: [], claims: [], nextRef: 2,
    });
    h.storage.failSave = true;
    const before = h.storage.saved;
    const res = await importCase(h.deps, seed, dupJson);
    expect(res.ok).toBe(false);
    expect(h.storage.saved).toBe(before);
    const restored = h.mock.raw(DB, STORE).get('dup1')!;
    expect(
      decode(restored.base64),
      'duplicate-id rollback must restore the true original, not an intermediate import',
    ).toBe('true original');
  });
});

describe('legacy migration', () => {
  it('moves embedded bytes into IndexedDB, idempotently', async () => {
    const h = harness();
    const content = 'old.eml text';
    const legacyData: CaseData = {
      ...emptyCase(),
      nextRef: 2,
      sources: [{
        id: 'legacy1', ref: 'S1', title: 'old.eml', date: '', type: 'Correspondence',
        text: content, location: '', verified: false,
        file: { name: 'old.eml', type: 'eml', size: content.length, sha256: await sha(content), base64: b64(content) },
      }],
    };
    h.storage.setItem(STORAGE_KEY, JSON.stringify(legacyData));

    const res = await migrateLegacyEmbedded(h.deps, legacyData);
    expect(res.message).toMatch(/Draft upgraded/);
    const mrec = h.mock.raw(DB, STORE).get('legacy1')!;
    expect(mrec.sha256).toBe(await sha(content));
    expect(decode(mrec.base64)).toBe(content);
    const slim = JSON.parse(h.storage.saved!);
    expect(slim.sources[0].file.base64, 'the migrated case JSON must not keep bytes').toBeUndefined();
    expect(slim.sources[0].file.name).toBe('old.eml');

    // Re-boot over migrated JSON: nothing to do, nothing rewritten.
    const before = h.storage.saved;
    const res2 = await migrateLegacyEmbedded(h.deps, slim as CaseData);
    expect(res2.message).toBe('');
    expect(h.storage.saved, 'a re-boot over migrated JSON must not rewrite the draft').toBe(before);
    expect(decode(h.mock.raw(DB, STORE).get('legacy1')!.base64)).toBe(content);
  });

  it('skips silently when IndexedDB is unavailable', async () => {
    const storage = new MemStorage();
    const deps = createDeps({ localStorage: storage }); // no indexedDB
    const data: CaseData = {
      ...emptyCase(),
      nextRef: 2,
      sources: [{
        id: 'legacy1', ref: 'S1', title: 'old.eml', date: '', type: 'Correspondence',
        text: 'x', location: '', verified: false,
        file: { name: 'old.eml', type: 'eml', size: 1, sha256: await sha('x'), base64: b64('x') },
      }],
    };
    const before = JSON.stringify(data);
    const res = await migrateLegacyEmbedded(deps, data);
    expect(res.message).toBe('');
    expect(JSON.stringify(data)).toBe(before);
  });
});