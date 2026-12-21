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

  const tampered = JSON.parse(backup);
  tampered.sources[0].file.base64 = btoa('another file with same length!!');
  el('importFile').files = [{ text: async () => JSON.stringify(tampered) }];
  await el('importFile').onchange({ target: el('importFile') });
  assert.equal(saved, imported, 'bad checksum must leave the saved case unchanged');

  el('sourceTitle').value = 'Oversize';
  el('sourceFile').files = [{ name: 'huge.pdf', size: 750001 }];
  await el('addSource').onclick();
  assert.equal(saved, imported, 'oversized original must leave the saved case unchanged');

  el('sourceTitle').value = 'Within limit, no storage room';
  el('sourceText').value = 'Manual evidence';
  el('sourceFile').files = [];
  failSave = true;
  await el('addSource').onclick();
  failSave = false;
  assert.equal(saved, imported, 'storage quota failure must leave the saved case unchanged');
  console.log('Attachment backup and integrity smoke test passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
