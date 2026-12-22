const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'appeal-packet-builder.html'), 'utf8');

// Hex tokens from the inline stylesheet (:root is the only place they are defined).
const tokens = {};
for (const m of html.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) tokens[m[1]] = m[2];

function lum(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const f = c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function ratio(a, b) {
  const la = lum(a), lb = lum(b);
  const hi = la > lb ? la : lb, lo = la > lb ? lb : la;
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_PAIRS = [
  ['text', 'bg'], ['text', 'surface'], ['text', 'sunken'],
  ['muted', 'bg'], ['muted', 'surface'], ['muted', 'sunken'], ['muted', 'surf2'],
  ['faint', 'bg'], ['faint', 'surface'],
  ['accent', 'bg'], ['accent', 'surface'], ['accent-hover', 'bg'],
  ['on-accent', 'grad-top'], ['on-accent', 'grad-bottom'], ['on-accent', 'accent'],
  ['green', 'bg'], ['green', 'green-surface'],
  ['amber', 'bg'], ['amber', 'amber-surface'],
  ['red', 'bg'], ['red', 'red-surface'],
  ['info', 'info-surface'],
];
const RING_PAIRS = [['focus', 'bg'], ['focus', 'surface']];
const BORDER_PAIRS = [
  ['line', 'bg'], ['line', 'surface'], ['line', 'sunken'],
  ['line-hover', 'bg'], ['line-hover', 'surface'], ['line-hover', 'sunken'],
];

for (const [name] of [...TEXT_PAIRS, ...RING_PAIRS, ...BORDER_PAIRS]) {
  assert.ok(tokens[name], `token --${name} missing from the stylesheet`);
}
let checked = 0;
for (const [fg, bg] of TEXT_PAIRS) {
  const r = ratio(tokens[fg], tokens[bg]);
  assert.ok(r >= 4.5, `--${fg} on --${bg}: ${r.toFixed(2)}:1 < 4.5:1`);
  checked++;
}
for (const [fg, bg] of [...RING_PAIRS, ...BORDER_PAIRS]) {
  const r = ratio(tokens[fg], tokens[bg]);
  assert.ok(r >= 3, `--${fg} on --${bg}: ${r.toFixed(2)}:1 < 3:1`);
  checked++;
}
console.log(`Palette contrast audit passed (${TEXT_PAIRS.length} text pairs >= 4.5:1, ${RING_PAIRS.length + BORDER_PAIRS.length} ring/border pairs >= 3:1, ${checked} checks)`);