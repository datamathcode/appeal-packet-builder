// Pin the process timezone so the fixed-clock guideAge cases below are
// reproducible on any runner (Blancbot review, PR #19).
process.env.TZ = 'America/New_York';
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
for (const [service, decision, expected] of [
  ['claude', 'banned', 'appeal form'],
  ['claude', 'organization', 'Request a review'],
  ['claude', 'warning', 'usersafety@anthropic.com'],
  ['claude', 'other', 'support guidance'],
  ['gemini', 'disabled', 'notification banner'],
  ['gemini', 'response', 'response feedback'],
  ['gemini', 'other', 'No route is assumed'],
  ['openai', 'warning', 'warning email'],
  ['openai', 'temporary', 'suspension email'],
  ['openai', 'closure', 'closure email'],
  ['openai', 'security', 'different route'],
  ['openai', 'other', 'support guidance'],
]) {
  element('guideService').value = service;
  element('guideService').onchange();
  element('guideDecision').value = decision;
  element('guideDecision').onchange();
  assert.match(element('route').innerHTML, new RegExp(expected));
}
element('guideService').value = 'claude';
element('guideService').onchange();
assert.match(element('route').innerHTML, /Official provider guidance \(checked \d{4}-\d{2}-\d{2}\)/, 'the route must show its data-driven checked date');
element('noticeRoute').value = 'Notice says use account inbox';
element('noticeRoute').listeners.input();
element('accountType').value = 'API organization';
element('accountType').listeners.input();
element('region').value = 'US';
element('region').listeners.input();
element('sourceTitle').value = 'First notice';
element('sourceText').value = 'Your account was suspended on March 12.';
element('sourceLocation').value = 'Email subject and first paragraph';
element('addSource').onclick();
const first = JSON.parse(storage.values().next().value).sources[0];
assert.equal(first.ref, 'S1');

element('claimText').value = 'Suspended March 12';
element('claimSource').value = first.id;
element('claimQuote').value = 'account was suspended';
element('claimLocation').value = 'First paragraph';
element('addClaim').onclick();
element('eventText').value = 'Account was suspended';
element('eventSource').value = first.id;
element('addEvent').onclick();
element('generate').onclick();
assert.match(element('packet').value, /Suspended March 12 \[S1\]/);
assert.match(element('packet').value, /Route stated in notice: Notice says use account inbox/);
assert.match(element('packet').value, /Account type: API organization/);
assert.match(element('packet').value, /Original location: Email subject and first paragraph/);
assert.match(element('packet').value, /exact excerpt: “account was suspended” \(First paragraph\)/);

documentClick({ target: { closest: () => ({ dataset: { sourceDelete: first.id } }) } });
assert.equal(element('stale').hidden, false, 'an older packet must be marked stale');
assert.match(element('gaps').innerHTML, /Broken claim citation/);
assert.match(element('gaps').innerHTML, /Broken citation/);

element('sourceTitle').value = 'Second notice';
element('sourceText').value = 'Different decision';
element('addSource').onclick();
const state = JSON.parse(storage.values().next().value);
assert.equal(state.sources[0].ref, 'S2', 'deleted citation must never be reused');
assert.equal(state.claims[0].sourceId, first.id, 'broken references must remain visible');

// A prototype export had no claim list or persistent source reference.
storage.set('appeal-packet-builder-v1', JSON.stringify({
  platform: 'Example', account: '', decision: '', request: '', deadline: '', packet: '',
  sources: [{ id: 'old', title: 'Legacy notice', date: '', type: 'Platform notice', text: 'Notice' }],
  events: [{ id: 'event', date: '', text: 'Decision', sourceId: 'old' }],
}));
elements.clear();
vm.runInNewContext(script, context);
assert.match(element('sources').innerHTML, /\[S1\] Legacy notice/);
element('sourceTitle').value = 'New notice';
element('sourceText').value = 'New text';
element('addSource').onclick();
assert.equal(JSON.parse(storage.get('appeal-packet-builder-v1')).sources[1].ref, 'S2');

// Fixed-clock guideAge cases (Blancbot review, PR #19): today at a local
// midnight boundary, day 2, day 180 (no warning), and day 181 (warning).
assert.equal(new Date(2026, 11, 21).getTimezoneOffset(), 300, 'process timezone must be pinned to America/New_York');
function runWithFixedNow(fixedMs) {
  const els = new Map();
  const el = id => {
    if (!els.has(id)) els.set(id, { value: '', innerHTML: '', textContent: '', hidden: true, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; } });
    return els.get(id);
  };
  const store = new Map();
  class FixedDate extends Date {
    constructor(...args) { if (args.length === 0) super(fixedMs); else super(...args); }
    static now() { return fixedMs; }
  }
  vm.runInNewContext(script, {
    document: { getElementById: el, addEventListener() {} },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    crypto: require('node:crypto').webcrypto,
    setTimeout() {}, confirm() { return true; }, Date: FixedDate,
  });
  el('guideService').value = 'claude';
  el('guideService').onchange();
  return el('route').innerHTML;
}
let routeHtml = runWithFixedNow(Date.parse('2026-12-21T04:30:00Z')); // 2026-12-20 23:30 in New York
assert.match(routeHtml, /checked today/, 'a guide checked today must say so even late in the local day');
assert.doesNotMatch(routeHtml, /Aging guidance/);
routeHtml = runWithFixedNow(Date.parse('2026-12-22T17:00:00Z')); // 2026-12-22 12:00 in New York
assert.match(routeHtml, /checked 2 days ago/);
assert.doesNotMatch(routeHtml, /Aging guidance/);
routeHtml = runWithFixedNow(Date.parse('2027-06-18T16:00:00Z')); // day 180 after 2026-12-20
assert.doesNotMatch(routeHtml, /Aging guidance/, 'day 180 must not warn (the threshold is older than 180 days)');
routeHtml = runWithFixedNow(Date.parse('2027-06-19T16:00:00Z')); // day 181
assert.match(routeHtml, /Aging guidance/, 'day 181 must show the aging warning');
console.log('Citation and claim smoke test passed');
