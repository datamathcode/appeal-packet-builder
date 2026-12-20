const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'appeal-packet-builder.html'), 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];
const elements = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, { value: '', innerHTML: '', textContent: '', onclick: null, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } });
  return elements.get(id);
}
const storage = new Map();
let documentClick;
const context = {
  document: { getElementById: element, addEventListener(type, fn) { if (type === 'click') documentClick = fn; } },
  localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
  crypto: require('node:crypto').webcrypto,
  setTimeout() {},
  confirm() { return true; },
  prompt() { throw Error('Unexpected prompt'); },
};
vm.runInNewContext(script, context);
element('sourceTitle').value = 'First notice';
element('sourceText').value = 'Your account was suspended on March 12.';
element('addSource').onclick();
const first = JSON.parse(storage.values().next().value).sources[0];
assert.equal(first.ref, 'S1');

element('claimText').value = 'Suspended March 12';
element('claimSource').value = first.id;
element('claimQuote').value = 'account was suspended';
element('addClaim').onclick();
element('eventText').value = 'Account was suspended';
element('eventSource').value = first.id;
element('addEvent').onclick();
element('generate').onclick();
assert.match(element('packet').value, /Suspended March 12 \[S1\]/);

documentClick({ target: { closest: () => ({ dataset: { sourceDelete: first.id } }) } });
assert.match(element('gaps').innerHTML, /Broken claim citation/);
assert.match(element('gaps').innerHTML, /Broken citation/);

element('sourceTitle').value = 'Second notice';
element('sourceText').value = 'Different decision';
element('addSource').onclick();
const state = JSON.parse(storage.values().next().value);
assert.equal(state.sources[0].ref, 'S2', 'deleted citation must never be reused');
assert.equal(state.claims[0].sourceId, first.id, 'broken references must remain visible');
console.log('Citation and claim smoke test passed');
