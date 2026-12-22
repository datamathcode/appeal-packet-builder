const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { createIdbMock } = require('./idb-mock.cjs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'appeal-packet-builder.html'), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const tick = () => new Promise(r => setTimeout(r, 10));

function boot(seeded, idbOverride) {
  const elements = new Map();
  const el = id => {
    if (!elements.has(id)) elements.set(id, { value: '', files: [], innerHTML: '', textContent: '', hidden: true, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } });
    return elements.get(id);
  };
  const state = { saved: seeded ?? null, failSave: false, blobs: [], clickFn: null, idb: createIdbMock() };
  const context = {
    document: {
      getElementById: el,
      addEventListener(type, fn) { if (type === 'click') state.clickFn = fn; },
      createElement: () => ({ href: '', download: '', click() {}, remove() {} }),
      body: { append() {} },
    },
    localStorage: {
      getItem() { return state.saved || null; },
      setItem(_, value) { if (state.failSave) throw Error('quota'); state.saved = value; },
      removeItem() { state.saved = null; },
    },
    crypto: crypto.webcrypto, btoa, atob, TextDecoder, setTimeout() {}, confirm() { return true; },
    indexedDB: idbOverride || state.idb.indexedDB,
    URL: { createObjectURL(b) { state.blobs.push(b); return 'blob:mock'; }, revokeObjectURL() {} },
    Blob: class { constructor(parts, opts) { this.parts = parts; this.type = opts && opts.type; } },
  };
  vm.runInNewContext(script, context);
  state.el = el;
  state.store = () => state.idb.raw('appeal-packet-builder', 'originals');
  return state;
}

(async () => {
  const s = boot();
  const { el } = s;

  // --- hybrid save: bytes go to IndexedDB, the case JSON keeps metadata only ---
  const bytes = new TextEncoder().encode('Appeal notice: account disabled.');
  el('sourceTitle').value = 'Notice email';
  el('sourceFile').files = [{ name: 'notice.eml', size: bytes.length, arrayBuffer: async () => bytes.buffer }];
  await el('addSource').onclick();
  assert.equal(s.saved, null, 'extracted draft requires another user action before saving');
  assert.equal(el('sourceText').value, 'Appeal notice: account disabled.');
  assert.equal(s.store().size, 0, 'the first extraction step must not store bytes yet');
  el('sourceVerified').checked = true;
  await el('addSource').onclick();
  const original = JSON.parse(s.saved);
  assert.equal(original.sources[0].verified, true);
  assert.equal(original.sources[0].file.name, 'notice.eml');
  assert.equal(original.sources[0].file.base64, undefined, 'hybrid storage: the case JSON must not embed original bytes');
  assert.equal(original.sources[0].text, 'Appeal notice: account disabled.');
  const rec = s.store().get(original.sources[0].id);
  assert.ok(rec, 'hybrid storage: original bytes must live in IndexedDB');
  assert.equal(rec.sha256, sha('Appeal notice: account disabled.'));
  assert.equal(Buffer.from(rec.base64, 'base64').toString(), 'Appeal notice: account disabled.');
  assert.match(original.sources[0].file.sha256, /^[a-f0-9]{64}$/);

  // --- export re-embeds bytes: backups stay self-contained ---
  await el('export').onclick();
  const exported = JSON.parse(s.blobs.at(-1).parts[0]);
  assert.ok(exported.sources[0].file.base64, 'export must re-embed original bytes');
  assert.equal(Buffer.from(exported.sources[0].file.base64, 'base64').toString(), 'Appeal notice: account disabled.');

  // --- importing the metadata-only internal JSON finds bytes in IndexedDB ---
  const backup = s.saved;
  el('importFile').files = [{ text: async () => backup }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(JSON.parse(s.saved).sources[0].file.sha256, original.sources[0].file.sha256);
  assert.equal(JSON.parse(s.saved).sources[0].file.base64, undefined, 're-imported case JSON stays metadata-only');
  const imported = s.saved;

  // --- export-style backup with embedded bytes drives the tamper tests ---
  const withBytes = JSON.parse(backup);
  withBytes.sources[0].file.base64 = s.store().get(withBytes.sources[0].id).base64;
  const withBytesJson = JSON.stringify(withBytes);

  // Flip one Base64 character: same decoded length, different bytes, so the
  // import must fail on the SHA-256 check rather than the size check.
  const tampered = JSON.parse(withBytesJson);
  const good = tampered.sources[0].file.base64;
  tampered.sources[0].file.base64 = (good[0] === 'A' ? 'B' : 'A') + good.slice(1);
  el('importFile').files = [{ text: async () => JSON.stringify(tampered) }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(s.saved, imported, 'bad checksum must leave the saved case unchanged');
  assert.match(el('status').textContent, /Attachment checksum mismatch\. No changes made\./, 'a tampered import must name the checksum reason');

  // A replacement with a different decoded length must fail the size check.
  const resized = JSON.parse(withBytesJson);
  resized.sources[0].file.base64 = btoa('shorter!!');
  el('importFile').files = [{ text: async () => JSON.stringify(resized) }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(s.saved, imported, 'size-tampered import must leave the saved case unchanged');
  assert.match(el('status').textContent, /Invalid attachment size\. No changes made\./, 'a resized original must name the size reason');

  // Metadata-only JSON whose bytes are gone must fail with a specific message.
  const orphan = JSON.parse(backup);
  s.store().delete(orphan.sources[0].id);
  el('importFile').files = [{ text: async () => JSON.stringify(orphan) }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(s.saved, imported, 'missing-bytes import must leave the saved case unchanged');
  assert.match(el('status').textContent, /Original bytes missing for S1/, 'missing bytes must name the source');
  s.store().set(orphan.sources[0].id, { sha256: orphan.sources[0].file.sha256, base64: withBytes.sources[0].file.base64 });

  el('importFile').files = [{ text: async () => 'not json' }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(s.saved, imported, 'invalid JSON must leave the saved case unchanged');
  assert.match(el('status').textContent, /Invalid case JSON\. No changes made\./, 'invalid JSON must name the parse failure');

  el('importFile').files = [{ text: async () => '{"sources":{},"events":[]}' }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(s.saved, imported, 'invalid structure must leave the saved case unchanged');
  assert.match(el('status').textContent, /Case structure is not valid\. No changes made\./, 'invalid structure must name its reason');

  el('sourceTitle').value = 'Oversize';
  el('sourceFile').files = [{ name: 'huge.pdf', size: 750001 }];
  await el('addSource').onclick();
  assert.equal(s.saved, imported, 'oversized original must leave the saved case unchanged');

  // --- PDF and image originals: manual workflow, bytes still go to IndexedDB ---
  for (const [name, content] of [['notice.pdf', '%PDF-1.4\nSynthetic fixture'], ['screen.png', '\x89PNG\r\nSynthetic fixture']]) {
    const fileBytes = new TextEncoder().encode(content);
    el('sourceTitle').value = name;
    el('sourceText').value = `Manually checked description of ${name}`;
    el('sourceFile').files = [{ name, size: fileBytes.length, arrayBuffer: async () => fileBytes.buffer }];
    await el('addSource').onclick();
    const current = JSON.parse(s.saved);
    const last = current.sources.at(-1);
    assert.equal(last.file.base64, undefined, 'hybrid storage keeps bytes out of the case JSON');
    const r2 = s.store().get(last.id);
    assert.ok(r2, 'original bytes must be in IndexedDB');
    assert.equal(Buffer.from(r2.base64, 'base64').toString(), content);
  }

  // A PDF or image attached without an excerpt must point to the manual workflow, not save.
  const beforeManual = s.saved;
  el('sourceTitle').value = 'PDF notice, no excerpt';
  el('sourceText').value = '';
  el('sourceFile').files = [{ name: 'manual.pdf', size: 18, arrayBuffer: async () => new TextEncoder().encode('%PDF-1.4 synthetic').buffer }];
  await el('addSource').onclick();
  assert.match(el('status').textContent, /not extracted offline/, 'a PDF without an excerpt must name the manual workflow');
  assert.equal(s.saved, beforeManual, 'the manual-workflow hint must not save a source');
  el('sourceFile').files = [];

  const allOriginals = s.saved;
  el('importFile').files = [{ text: async () => allOriginals }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(JSON.parse(s.saved).sources.length, 3, 'all three originals survive import');

  // --- Download original reads the bytes from IndexedDB ---
  const pngId = JSON.parse(s.saved).sources.at(-1).id;
  s.blobs.length = 0;
  await s.clickFn({ target: { closest: () => ({ dataset: { sourceDownload: pngId } }) } });
  const dlBlob = s.blobs.at(-1);
  assert.ok(dlBlob, 'download must produce a blob');
  assert.equal(Buffer.from(dlBlob.parts[0]).toString(), '\x89PNG\r\nSynthetic fixture');

  // --- missing bytes: download and export refuse with a specific message ---
  s.store().delete(pngId);
  s.blobs.length = 0;
  await s.clickFn({ target: { closest: () => ({ dataset: { sourceDownload: pngId } }) } });
  assert.equal(s.blobs.length, 0, 'missing bytes must not produce a download');
  assert.match(el('status').textContent, /Original bytes are missing/);
  await el('export').onclick();
  assert.equal(s.blobs.length, 0, 'export must refuse when an original is missing');
  assert.match(el('status').textContent, /missing; re-import the JSON backup/);

  // --- quota failure on addSource rolls the IndexedDB write back ---
  const beforeQuota = s.saved;
  const storeBefore = s.store().size;
  el('sourceTitle').value = 'Within limit, no storage room';
  el('sourceText').value = 'Manual evidence';
  el('sourceFile').files = [{ name: 'quota.txt', size: 5, arrayBuffer: async () => new TextEncoder().encode('quota').buffer }];
  s.failSave = true;
  await el('addSource').onclick();
  s.failSave = false;
  await tick();
  assert.equal(s.saved, beforeQuota, 'storage quota failure must leave the case unchanged');
  assert.equal(s.store().size, storeBefore, 'quota rollback must delete the orphan IndexedDB record');

  // --- removing a source deletes its stored original ---
  const delTarget = JSON.parse(s.saved).sources[0];
  await s.clickFn({ target: { closest: () => ({ dataset: { sourceDelete: delTarget.id } }) } });
  await tick();
  assert.equal(s.store().has(delTarget.id), false, 'deleting a source must delete its stored original');

  // --- import overwrite: a failed import save must restore overwritten originals ---
  const s3 = boot();
  const ovBytes = new TextEncoder().encode('Appeal notice: account disabled.');
  s3.el('sourceTitle').value = 'Notice email';
  s3.el('sourceFile').files = [{ name: 'notice.eml', size: ovBytes.length, arrayBuffer: async () => ovBytes.buffer }];
  await s3.el('addSource').onclick();
  s3.el('sourceText').value = 'Appeal notice: account disabled.';
  await s3.el('addSource').onclick();
  const ovCase = JSON.parse(s3.saved);
  const ovId = ovCase.sources[0].id;
  const ovRec = s3.store().get(ovId);
  assert.ok(ovRec, 'setup: the original must be stored');
  const ovBefore = s3.saved;
  const replacement = new TextEncoder().encode('Replacement original bytes');
  const ovJson = JSON.parse(s3.saved);
  ovJson.sources[0].file = { name: 'new.eml', type: 'eml', size: replacement.length, sha256: sha('Replacement original bytes'), base64: btoa('Replacement original bytes') };
  s3.failSave = true;
  s3.el('importFile').files = [{ text: async () => JSON.stringify(ovJson) }];
  await s3.el('importFile').onchange({ target: s3.el('importFile') });
  s3.failSave = false;
  assert.equal(s3.saved, ovBefore, 'a failed import save must leave the case unchanged');
  const restored = s3.store().get(ovId);
  assert.equal(restored.base64, ovRec.base64, 'a failed import save must restore the overwritten original');
  assert.equal(restored.sha256, ovRec.sha256, 'the restored record must keep its original checksum');
  // The same import succeeds when storage allows: new bytes replace the old record.
  s3.el('importFile').files = [{ text: async () => JSON.stringify(ovJson) }];
  await s3.el('importFile').onchange({ target: s3.el('importFile') });
  assert.equal(JSON.parse(s3.saved).sources[0].file.sha256, sha('Replacement original bytes'));
  assert.equal(Buffer.from(s3.store().get(ovId).base64, 'base64').toString(), 'Replacement original bytes');

  // --- clear with a broken IndexedDB reports a partial failure, not success ---
  const blockedSeed = JSON.stringify({ platform: 'X', sources: [{ id: 'c1', ref: 'S1', title: 'T', date: '', type: 'Platform notice', text: 'x', location: '', verified: false, file: { name: 'a.txt', type: 'txt', size: 1, sha256: sha('x') } }], events: [], claims: [] });
  const s4 = boot(blockedSeed, { open() { throw Error('blocked'); } });
  await s4.el('clear').onclick();
  assert.equal(s4.saved, null, 'clear must still remove the localStorage draft');
  assert.match(s4.el('status').textContent, /could not be removed/, 'a failed IDB clear must not claim the originals were removed');

  // --- clear with working storage empties both stores and says so ---
  const s5 = boot();
  const cBytes = new TextEncoder().encode('clear test');
  s5.el('sourceTitle').value = 'Clear me';
  s5.el('sourceText').value = 'x';
  s5.el('sourceFile').files = [{ name: 'c.txt', size: cBytes.length, arrayBuffer: async () => cBytes.buffer }];
  await s5.el('addSource').onclick();
  assert.equal(s5.store().size, 1, 'setup: one stored original');
  await s5.el('clear').onclick();
  assert.equal(s5.saved, null);
  assert.match(s5.el('status').textContent, /^Browser draft cleared\./, 'a successful clear must claim success');
  assert.equal(s5.store().size, 0, 'clear must empty the IndexedDB store');

  // --- source delete with a broken IndexedDB reports a partial failure ---
  const s6 = boot(blockedSeed, { open() { throw Error('blocked'); } });
  await s6.clickFn({ target: { closest: () => ({ dataset: { sourceDelete: 'c1' } }) } });
  await tick();
  assert.match(s6.el('status').textContent, /could not be deleted/, 'a failed IDB delete must not pass silently');
  assert.equal(JSON.parse(s6.saved).sources.length, 0, 'the source is still removed from the draft');

  // --- duplicate source ids in one import: rollback restores the true original ---
  const s7 = boot();
  const dBytes = new TextEncoder().encode('Appeal notice: account disabled.');
  s7.el('sourceTitle').value = 'Notice email';
  s7.el('sourceFile').files = [{ name: 'notice.eml', size: dBytes.length, arrayBuffer: async () => dBytes.buffer }];
  await s7.el('addSource').onclick();
  s7.el('sourceText').value = 'Appeal notice: account disabled.';
  await s7.el('addSource').onclick();
  const dupCase = JSON.parse(s7.saved);
  const dupId = dupCase.sources[0].id;
  const dupRec = s7.store().get(dupId);
  assert.ok(dupRec, 'setup: the original must be stored');
  const beforeDup = s7.saved;
  const dupJson = JSON.parse(s7.saved);
  dupJson.sources = [
    { ...dupJson.sources[0], file: { name: 'a.eml', type: 'eml', size: 5, sha256: sha('aaaaa'), base64: btoa('aaaaa') } },
    { ...dupJson.sources[0], file: { name: 'b.eml', type: 'eml', size: 5, sha256: sha('bbbbb'), base64: btoa('bbbbb') } },
  ];
  s7.failSave = true;
  s7.el('importFile').files = [{ text: async () => JSON.stringify(dupJson) }];
  await s7.el('importFile').onchange({ target: s7.el('importFile') });
  s7.failSave = false;
  assert.equal(s7.saved, beforeDup, 'the failed import must leave the case unchanged');
  const dupRestored = s7.store().get(dupId);
  assert.equal(dupRestored.base64, dupRec.base64, 'duplicate-id rollback must restore the true original, not an intermediate import');

  // --- migration: a legacy draft with embedded bytes upgrades, idempotently ---
  const legacySha = sha('old.eml text');
  const legacyJson = JSON.stringify({
    platform: 'Legacy', account: '', decision: '', request: '', deadline: '', packet: '',
    sources: [{ id: 'legacy1', ref: 'S1', title: 'Old notice', date: '', type: 'Platform notice', text: 'Notice', location: '', verified: true, file: { name: 'old.eml', type: 'eml', size: 11, sha256: legacySha, base64: btoa('old.eml text') } }],
    events: [], claims: [], nextRef: 2,
  });
  const m = boot(legacyJson);
  await tick(); await tick();
  const mrec = m.store().get('legacy1');
  assert.ok(mrec, 'migration must move legacy bytes into IndexedDB');
  assert.equal(mrec.sha256, legacySha);
  assert.equal(Buffer.from(mrec.base64, 'base64').toString(), 'old.eml text');
  const slim = JSON.parse(m.saved);
  assert.equal(slim.sources[0].file.base64, undefined, 'the migrated case JSON must not keep bytes');
  assert.equal(slim.sources[0].file.name, 'old.eml');
  assert.match(m.el('status').textContent, /Draft upgraded/);
  // A second boot over the migrated draft is a no-op.
  const m2 = boot(m.saved);
  await tick(); await tick();
  assert.equal(m2.saved, m.saved, 'a re-boot over migrated JSON must not rewrite the draft');
  assert.equal(m.store().get('legacy1').base64, mrec.base64, 'migration must not corrupt the stored record');

  console.log('Attachment backup and integrity smoke test passed');
})().catch(error => { console.error(error); process.exitCode = 1; });