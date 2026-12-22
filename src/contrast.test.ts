import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * Contrast gate (ported from the Path A tests/contrast.cjs, PR #22 branch).
 *
 * Two static layers:
 *  1. Every audited token pair in src/index.css meets the WCAG floor:
 *     text >= 4.5:1, control borders and focus rings >= 3:1.
 *  2. Token coverage: every var(--aui-*) referenced by an installed affectUI
 *     component is defined in src/index.css, so the palette cannot drift
 *     silently when components are added or updated.
 *
 * Composite hover/state pairs (Blancbot's #22 carry-forward) are computed
 * inside the components' own styles and cannot be resolved statically here;
 * they are verified as computed styles in the Cua Space browser pass
 * (BROWSER_VERIFICATION.md). The gate fails loudly if a referenced token is
 * missing, which is the static half of that risk.
 */

const css = readFileSync(join(__dirname, 'index.css'), 'utf8');

/** Hex-valued tokens (the palette). */
const hexTokens: Record<string, string> = {};
for (const m of css.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) {
  hexTokens[m[1]] = m[2];
}

/** Every --aui-* name defined, whatever the value shape. */
const definedAui = new Set<string>();
for (const m of css.matchAll(/--(aui-[a-z0-9-]+)\s*:/g)) definedAui.add(m[1]);

function lum(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(a: string, b: string): number {
  const la = lum(a);
  const lb = lum(b);
  const hi = la > lb ? la : lb;
  const lo = la > lb ? lb : la;
  return (hi + 0.05) / (lo + 0.05);
}

/** Text pairs: foreground on its real backgrounds, >= 4.5:1. */
const TEXT_PAIRS: [string, string][] = [
  ['aui-ink', 'bg'],
  ['aui-ink', 'aui-surface'],
  ['aui-ink', 'sunken'],
  ['aui-ink', 'aui-subtle'],
  ['aui-muted', 'bg'],
  ['aui-muted', 'aui-surface'],
  ['aui-muted', 'sunken'],
  ['aui-muted', 'aui-subtle'],
  ['aui-placeholder', 'aui-surface'],
  ['aui-on-primary', 'aui-primary'],
  ['aui-info', 'bg'],
  ['aui-info', 'aui-surface'],
  ['aui-info', 'aui-info-soft'],
  ['aui-success', 'bg'],
  ['aui-success', 'aui-surface'],
  ['aui-success', 'aui-success-soft'],
  ['aui-warning', 'bg'],
  ['aui-warning', 'aui-surface'],
  ['aui-warning', 'aui-warning-soft'],
  ['aui-danger', 'bg'],
  ['aui-danger', 'aui-surface'],
  ['aui-danger', 'aui-danger-soft'],
  // warn-box: ink text on the amber-soft tray
  ['aui-ink', 'aui-warning-soft'],
];

/** Control borders and focus rings: >= 3:1. */
const BORDER_PAIRS: [string, string][] = [
  ['aui-focus', 'bg'],
  ['aui-focus', 'aui-surface'],
  ['aui-border-strong', 'bg'],
  ['aui-border-strong', 'aui-surface'],
  ['aui-border-strong', 'sunken'],
];

describe('contrast gate', () => {
  it('meets 4.5:1 for every audited text pair', () => {
    for (const [fg, bg] of TEXT_PAIRS) {
      expect(hexTokens[fg], `token --${fg} missing from index.css`).toBeDefined();
      expect(hexTokens[bg], `token --${bg} missing from index.css`).toBeDefined();
      const r = ratio(hexTokens[fg], hexTokens[bg]);
      expect(r, `--${fg} on --${bg}: ${r.toFixed(2)}:1 < 4.5:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('meets 3:1 for every control border and focus ring', () => {
    for (const [fg, bg] of BORDER_PAIRS) {
      const r = ratio(hexTokens[fg], hexTokens[bg]);
      expect(r, `--${fg} on --${bg}: ${r.toFixed(2)}:1 < 3:1`).toBeGreaterThanOrEqual(3);
    }
  });

  it('defines every --aui-* token the installed components reference', () => {
    const dir = join(__dirname, 'components', 'ui');
    const referenced = new Set<string>();
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.tsx')) continue;
      const src = readFileSync(join(dir, file), 'utf8');
      for (const m of src.matchAll(/var\((--aui-[a-z0-9-]+)/g)) referenced.add(m[1]);
    }
    expect(referenced.size, 'components reference no --aui-* tokens?').toBeGreaterThan(10);
    // referenced keeps the leading "--" from var(--aui-*); definedAui does not.
    const missing = [...referenced].filter((t) => !definedAui.has(t.replace(/^--/, '')));
    expect(missing, `undefined tokens referenced by components: ${missing.join(', ')}`).toEqual([]);
  });
});