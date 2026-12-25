import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain-JS repo tooling, not type-checked by tsc -b (tsconfig includes src only)
import { parseGuides, compareSnapshots, fingerprint, checkAll } from './revalidate-guides.mjs';

const FIXTURE = `export const GUIDES: Record<string, Guide> = {
  claude: {
    url: 'https://support.claude.com/en/articles/8241253-safeguards-warnings-and-appeals',
    checked: '2026-12-20',
    routes: {},
  },
  openai: {
    url: 'https://help.openai.com/en/articles/10562188',
    checked: '2026-12-21',
    routes: {},
  },
};`;

const GUIDES = [
  { service: 'claude', url: 'https://a.example/1', checked: '2026-12-20' },
  { service: 'openai', url: 'https://b.example/2', checked: '2026-12-21' },
];

function liveResult(overrides = {}) {
  return {
    service: 'claude',
    url: 'https://a.example/1',
    checked: '2026-12-20',
    status: 200,
    finalUrl: 'https://a.example/1',
    redirected: false,
    sha256: 'a'.repeat(64),
    bytes: 100,
    fetchedAt: '2026-12-22T00:00:00.000Z',
    ...overrides,
  };
}

function snapshotOf(...results) {
  return {
    toolVersion: 1,
    generatedAt: '2026-12-20T00:00:00.000Z',
    guides: Object.fromEntries(results.map((r) => [r.service, r])),
  };
}

describe('parseGuides (tools/revalidate-guides.mjs)', () => {
  it('extracts service, url, and checked date from the literal GUIDES table', () => {
    expect(parseGuides(FIXTURE)).toEqual([
      { service: 'claude', url: 'https://support.claude.com/en/articles/8241253-safeguards-warnings-and-appeals', checked: '2026-12-20' },
      { service: 'openai', url: 'https://help.openai.com/en/articles/10562188', checked: '2026-12-21' },
    ]);
  });

  it('returns an empty list for a source without the table (callers treat it as a tooling error)', () => {
    expect(parseGuides('export const GUIDES = {};')).toEqual([]);
  });
});

describe('fingerprint (tools/revalidate-guides.mjs)', () => {
  it('ignores a help-center relative updated age but detects changed guidance', () => {
    const a = fingerprint('<p>Updated: 9 days ago</p><p>Use the appeal link in your email.</p>');
    const b = fingerprint('<p>Updated: 10 days ago</p><p>Use the appeal link in your email.</p>');
    const changed = fingerprint('<p>Updated: 10 days ago</p><p>Use a different appeal link.</p>');
    expect(a.sha256).toBe(b.sha256);
    expect(a.sha256).not.toBe(changed.sha256);
  });
  it('ignores per-request noise: a volatile 16+ digit id in chrome text does not change the hash', () => {
    const a = fingerprint('<html><body><nav>main menu 1205006152844391316 true</nav><article>Use the appeal link in the warning email.</article></body></html>');
    const b = fingerprint('<html><body><nav>main menu 16607304166409243951 true</nav><article>Use the appeal link in the warning email.</article></body></html>');
    expect(a.sha256).toBe(b.sha256);
  });

  it('ignores scripts, styles, comments, and markup around the visible text', () => {
    const a = fingerprint('<html><head><style>.x{color:red}</style><script>var t="abc123";</script></head><body><!-- c --><p>Sign in with the affected account and use the appeal form.</p></body></html>');
    const b = fingerprint('<html><body><p>Sign in with the affected account and use the appeal form.</p></body></html>');
    expect(a.sha256).toBe(b.sha256);
  });

  it('changes when real guidance content changes', () => {
    const a = fingerprint('<p>Use the appeal link in the warning email.</p>');
    const b = fingerprint('<p>Use the appeal link in the warning email, then contact usersafety@example.com.</p>');
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('keeps short digit runs (dates, phone numbers) verbatim so real edits still drift', () => {
    const a = fingerprint('<p>Checked March 12, 2026 — call 18005550123.</p>');
    const b = fingerprint('<p>Checked March 13, 2026 — call 18005550123.</p>');
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('keeps phone numbers verbatim: an edited 11-digit number changes the hash (Blancbot, PR #31)', () => {
    const a = fingerprint('<p>Call 18005550123 for assistance.</p>');
    const b = fingerprint('<p>Call 18005550124 for assistance.</p>');
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('keeps E.164-maximum 15-digit numbers verbatim so the longest phone edits still drift', () => {
    const a = fingerprint('<p>+123****2345</p>');
    const b = fingerprint('<p>+123****2346</p>');
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('includes link destinations: an edited href changes the hash even with identical anchor text (Blancbot, PR #31 round 2)', () => {
    const a = fingerprint('<p>Use <a href="https://support.example/appeal-v1">the appeal form</a>.</p>');
    const b = fingerprint('<p>Use <a href="https://support.example/appeal-v2">the appeal form</a>.</p>');
    expect(a.sha256).not.toBe(b.sha256);
  });

  it('ignores fragment-only href differences (same destination, different anchor)', () => {
    const a = fingerprint('<p><a href="https://x.example/appeal#top">the form</a></p>');
    const b = fingerprint('<p><a href="https://x.example/appeal#section-2">the form</a></p>');
    expect(a.sha256).toBe(b.sha256);
  });

  it('never picks up hrefs from script or style content', () => {
    const a = fingerprint('<p>the form</p><script>var u = "https://evil.example/volatile-1";</script>');
    const b = fingerprint('<p>the form</p><script>var u = "https://evil.example/volatile-2";</script>');
    expect(a.sha256).toBe(b.sha256);
  });
});

describe('checkAll (tools/revalidate-guides.mjs)', () => {
  const guides = [
    { service: 'claude', url: 'https://a.example/1', checked: '2026-12-20' },
    { service: 'openai', url: 'https://b.example/2', checked: '2026-12-21' },
  ];

  it('collects fetch-error findings through an injected stub, without live network', async () => {
    const stub = async (g) => {
      if (g.service === 'claude') throw new Error('network down');
      return {
        service: g.service, url: g.url, checked: g.checked, status: 200,
        finalUrl: g.url, redirected: false, sha256: 'x'.repeat(64),
        bytes: 1, textBytes: 1, fetchedAt: '2026-12-22T00:00:00.000Z',
      };
    };
    const { results, findings } = await checkAll(guides, stub);
    expect(results).toHaveLength(1);
    expect(findings).toEqual([{ service: 'claude', kind: 'fetch-error', detail: 'network down' }]);
  });

  it('returns every result and no findings when every check succeeds', async () => {
    const stub = async (g) => ({
      service: g.service, url: g.url, checked: g.checked, status: 200,
      finalUrl: g.url, redirected: false, sha256: 'x'.repeat(64),
      bytes: 1, textBytes: 1, fetchedAt: '2026-12-22T00:00:00.000Z',
    });
    const { results, findings } = await checkAll(guides, stub);
    expect(results).toHaveLength(2);
    expect(findings).toEqual([]);
  });
});

describe('compareSnapshots (tools/revalidate-guides.mjs)', () => {
  const claude = liveResult();
  const openai = liveResult({ service: 'openai', url: 'https://b.example/2', finalUrl: 'https://b.example/2', sha256: 'b'.repeat(64) });

  it('is clean when statuses, fingerprints, and targets match the baseline', () => {
    expect(compareSnapshots(GUIDES, [claude, openai], snapshotOf(claude, openai))).toEqual([]);
  });

  it('flags content drift when the SHA-256 fingerprint changed', () => {
    const drifted = liveResult({ sha256: 'c'.repeat(64) });
    const findings = compareSnapshots(GUIDES, [drifted, openai], snapshotOf(claude, openai));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ service: 'claude', kind: 'content-drift' });
  });

  it('flags a broken link when the live status is >= 400', () => {
    const broken = liveResult({ status: 404 });
    const findings = compareSnapshots(GUIDES, [broken, openai], snapshotOf(claude, openai));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ service: 'claude', kind: 'broken-link' });
    // A broken link does not also report fingerprint drift.
    expect(findings.some((f) => f.kind === 'content-drift')).toBe(false);
  });

  it('flags redirect drift when the final URL moved', () => {
    const moved = liveResult({ finalUrl: 'https://a.example/moved/1', redirected: true });
    const findings = compareSnapshots(GUIDES, [moved, openai], snapshotOf(claude, openai));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ service: 'claude', kind: 'redirect-drift' });
  });

  it('flags a URL change in guides.ts against the baseline', () => {
    const changed = liveResult({ url: 'https://a.example/1-v2' });
    const findings = compareSnapshots(
      [{ service: 'claude', url: 'https://a.example/1-v2', checked: '2026-12-20' }, GUIDES[1]],
      [changed, openai],
      snapshotOf(claude, openai),
    );
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ service: 'claude', kind: 'url-changed' });
  });

  it('flags a guide that is missing from the baseline', () => {
    const findings = compareSnapshots(GUIDES, [claude, openai], snapshotOf(claude));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ service: 'openai', kind: 'no-snapshot' });
  });

  it('flags a baseline entry no longer present in guides.ts', () => {
    const ghost = liveResult({ service: 'ghost', url: 'https://ghost.example/9', finalUrl: 'https://ghost.example/9' });
    const findings = compareSnapshots(GUIDES, [claude, openai], snapshotOf(claude, openai, ghost));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ service: 'ghost', kind: 'stale-baseline' });
  });
});
