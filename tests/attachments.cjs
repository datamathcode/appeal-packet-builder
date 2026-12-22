const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'appeal-packet-builder.html'), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];
const elements = new Map();
const el = id => {
  if (!elements.has(id)) elements.set(id, { value: '', files: [], innerHTML: '', textContent: '', hidden: true, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } });
  return elements.get(id);
};
let saved;
let failSave = false;
const context = { document: { getElementById: el, addEventListener() {} }, localStorage: {
  getItem() { return saved || null; }, setItem(_, value) { if (failSave) throw Error('quota'); saved = value; }, removeItem() { saved = null; },
}, crypto: require('node:crypto').webcrypto, btoa, atob, TextDecoder, setTimeout() {}, confirm() { return true; } };
vm.runInNewContext(script, context);

(async () => {
  const bytes = new TextEncoder().encode('Appeal notice: account disabled.');
  el('sourceTitle').value = 'Notice email';
  el('sourceFile').files = [{ name: 'notice.eml', size: bytes.length, arrayBuffer: async () => bytes.buffer }];
  await el('addSource').onclick();
  assert.equal(saved, undefined, 'extracted draft requires another user action before saving');
  assert.equal(el('sourceText').value, 'Appeal notice: account disabled.');
  el('sourceVerified').checked = true;
  await el('addSource').onclick();
  const original = JSON.parse(saved);
  assert.equal(original.sources[0].verified, true);
  assert.equal(original.sources[0].file.name, 'notice.eml');
  assert.equal(original.sources[0].text, 'Appeal notice: account disabled.');
  assert.equal(Buffer.from(original.sources[0].file.base64, 'base64').toString(), 'Appeal notice: account disabled.');
  assert.match(original.sources[0].file.sha256, /^[a-f0-9]{64}$/);

  const backup = saved;
  el('importFile').files = [{ text: async () => backup }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(JSON.parse(saved).sources[0].file.sha256, original.sources[0].file.sha256);
  const imported = saved;

  // Tamper with one Base64 character: same decoded length, different bytes, so
  // the import must fail on the SHA-256 check rather than the size check.
  const tampered = JSON.parse(backup);
  const good = tampered.sources[0].file.base64;
  tampered.sources[0].file.base64 = (good[0] === 'A' ? 'B' : 'A') + good.slice(1);
  el('importFile').files = [{ text: async () => JSON.stringify(tampered) }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(saved, imported, 'bad checksum must leave the saved case unchanged');
  assert.match(el('status').textContent, /Attachment checksum mismatch\. No changes made\./, 'a tampered import must name the checksum reason');

  // A replacement with a different decoded length must fail the size check.
  const resized = JSON.parse(backup);
  resized.sources[0].file.base64 = btoa('shorter!!');
  el('importFile').files = [{ text: async () => JSON.stringify(resized) }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(saved, imported, 'size-tampered import must leave the saved case unchanged');
  assert.match(el('status').textContent, /Invalid attachment size\. No changes made\./, 'a resized original must name the size reason');

  el('importFile').files = [{ text: async () => 'not json' }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(saved, imported, 'invalid JSON must leave the saved case unchanged');
  assert.match(el('status').textContent, /Invalid case JSON\. No changes made\./, 'invalid JSON must name the parse failure');

  el('importFile').files = [{ text: async () => '{"sources":{},"events":[]}' }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(saved, imported, 'invalid structure must leave the saved case unchanged');
  assert.match(el('status').textContent, /Case structure is not valid\. No changes made\./, 'invalid structure must name its reason');

  el('sourceTitle').value = 'Oversize';
  el('sourceFile').files = [{ name: 'huge.pdf', size: 750001 }];
  await el('addSource').onclick();
  assert.equal(saved, imported, 'oversized original must leave the saved case unchanged');

  for (const [name, content] of [['notice.pdf', '%PDF-1.4\nSynthetic fixture'], ['screen.png', '\x89PNG\r\nSynthetic fixture']]) {
    const fileBytes = new TextEncoder().encode(content);
    el('sourceTitle').value = name;
    el('sourceText').value = `Manually checked description of ${name}`;
    el('sourceFile').files = [{ name, size: fileBytes.length, arrayBuffer: async () => fileBytes.buffer }];
    await el('addSource').onclick();
    const current = JSON.parse(saved);
    assert.equal(Buffer.from(current.sources.at(-1).file.base64, 'base64').toString(), content);
  }

  // A PDF or image attached without an excerpt must point to the manual workflow, not save.
  const beforeManual = saved;
  el('sourceTitle').value = 'PDF notice, no excerpt';
  el('sourceText').value = '';
  el('sourceFile').files = [{ name: 'manual.pdf', size: 18, arrayBuffer: async () => new TextEncoder().encode('%PDF-1.4 synthetic').buffer }];
  await el('addSource').onclick();
  assert.match(el('status').textContent, /not extracted offline/, 'a PDF without an excerpt must name the manual workflow');
  assert.equal(saved, beforeManual, 'the manual-workflow hint must not save a source');
  el('sourceFile').files = [];

  const allOriginals = saved;
  el('importFile').files = [{ text: async () => allOriginals }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(JSON.parse(saved).sources.length, 3, 'all three originals survive import');
  const beforeQuota = saved;

  el('sourceTitle').value = 'Within limit, no storage room';
  el('sourceText').value = 'Manual evidence';
  el('sourceFile').files = [];
  failSave = true;
  await el('addSource').onclick();
  failSave = false;
  assert.equal(saved, beforeQuota, 'storage quota failure must leave originals unchanged');
  console.log('Attachment backup and integrity smoke test passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
