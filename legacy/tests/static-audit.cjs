const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'appeal-packet-builder.html'), 'utf8');

const ids = [...html.matchAll(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"[^>]*>/g)];
for (const [tag, id] of ids) {
  assert.ok(tag.includes('hidden') || html.includes(`for="${id}"`) || tag.includes('aria-label='), `Missing label for ${id}`);
}
assert.match(html, /<html lang="en">/);
assert.match(html, /prefers-reduced-motion:reduce/);
assert.match(html, /role="status" aria-live="polite"/);
assert.match(html, /aria-label="Remove claim:/);
assert.match(html, /aria-label="Edit event:/);
assert.match(html, /aria-label="Remove .*?\$\{esc\(s\.ref\)/);
assert.ok(!/<script\b[^>]*src=|<link\b[^>]*href=/.test(html), 'Standalone app must not load remote scripts or CSS');
console.log(`Static accessibility and offline audit passed (${ids.length} form controls)`);
