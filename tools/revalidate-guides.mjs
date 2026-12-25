#!/usr/bin/env node
/**
 * Route guidance re-validation (issue #16 part B).
 *
 * Re-checks each provider guidance URL in src/lib/guides.ts (HTTP status,
 * redirect target, SHA-256 content fingerprint) and compares the results
 * against the committed baseline in tools/guide-snapshots.json.
 *
 * The app itself never fetches remotely — the offline, dependency-free rule
 * stands (CONTRIBUTING.md). This script is repo tooling only: zero npm
 * dependencies, Node >= 18 (built-in fetch).
 *
 * Usage:
 *   node tools/revalidate-guides.mjs                 compare live pages vs baseline
 *   node tools/revalidate-guides.mjs --json          machine-readable report
 *   node tools/revalidate-guides.mjs --update-snapshots
 *       refresh the baseline; only writes when every link checks out.
 *       Snapshot and `checked`-date updates land through a reviewed pull
 *       request — this script never pushes and never edits guides.ts.
 *
 * Exit codes: 0 = clean, 1 = findings (broken link, content drift, redirect
 * drift, url change, missing/stale baseline, fetch error), 2 = tooling error.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUIDES_TS = path.join(ROOT, 'src', 'lib', 'guides.ts');
const SNAPSHOTS = path.join(ROOT, 'tools', 'guide-snapshots.json');
const USER_AGENT =
  'appeal-packet-builder-guide-revalidator/1.0 (+https://github.com/datamathcode/appeal-packet-builder)';
const TOOL_VERSION = 2;

/**
 * Extract {service, url, checked} from the literal GUIDES table in guides.ts.
 * Pure; exported for tests. Fails loudly (empty list) when the shape drifts —
 * callers treat an empty result as a tooling error, never as "no guides".
 */
export function parseGuides(source) {
  const re =
    /^\s{2}(\w+): \{\s*\n\s*url: '([^']+)',\s*\n\s*checked: '(\d{4}-\d{2}-\d{2})'/gm;
  const out = [];
  let m;
  while ((m = re.exec(source)) !== null) {
    out.push({ service: m[1], url: m[2], checked: m[3] });
  }
  return out;
}

/**
 * Compare live check results against the committed baseline.
 * Pure; exported for tests. `results` holds one successful check per guide
 * (fetch failures are recorded by the caller as fetch-error findings).
 * Returns a findings list: [{service, kind, detail}].
 *
 * Kinds: no-snapshot, stale-baseline, broken-link, content-drift,
 * redirect-drift, url-changed.
 */
export function compareSnapshots(guides, results, snapshots) {
  const findings = [];
  const base = (snapshots && snapshots.guides) || {};
  for (const g of guides) {
    const r = results.find((x) => x.service === g.service);
    if (!r) continue; // fetch-error already recorded by the caller
    const snap = base[g.service];
    if (!snap) {
      findings.push({ service: g.service, kind: 'no-snapshot', detail: 'guide is missing from the committed baseline' });
      continue;
    }
    if (g.url !== snap.url) {
      findings.push({ service: g.service, kind: 'url-changed', detail: `guides.ts URL ${snap.url} -> ${g.url}; refresh the baseline through a reviewed PR` });
    }
    if (r.status >= 400) {
      findings.push({ service: g.service, kind: 'broken-link', detail: `HTTP ${r.status} for ${r.url}` });
      continue;
    }
    if (r.sha256 !== snap.sha256) {
      findings.push({ service: g.service, kind: 'content-drift', detail: `page content changed since ${snap.fetchedAt} (sha256 ${String(snap.sha256).slice(0, 12)}... -> ${r.sha256.slice(0, 12)}...)` });
    }
    if (r.finalUrl !== snap.finalUrl) {
      findings.push({ service: g.service, kind: 'redirect-drift', detail: `final URL ${snap.finalUrl} -> ${r.finalUrl}` });
    }
  }
  for (const service of Object.keys(base)) {
    if (!guides.some((g) => g.service === service)) {
      findings.push({ service, kind: 'stale-baseline', detail: 'baseline entry no longer present in guides.ts' });
    }
  }
  return findings.sort((a, b) => a.service.localeCompare(b.service) || a.kind.localeCompare(b.kind));
}

/**
 * Fingerprint one help-center page: visible text plus link destinations.
 * Raw HTML is unstable across requests for these providers (measured
 * 2026-12-22: per-request session tokens in the raw body on all three pages,
 * and a 16-20-digit internal id in Google's help-center chrome), so hashing
 * raw bytes reports drift on every run. Extracted visible text is stable;
 * collapsing runs of 16+ digits removes the observed id noise (the measured
 * ids ran 19-20 digits) while staying above the E.164 maximum of 15 digits,
 * so phone numbers remain verbatim (Blancbot, PR #31: a 9-digit threshold
 * collapsed 10-11 digit phone numbers and made an edited phone number hash
 * identically).
 *
 * Link destinations are part of the fingerprint (Blancbot, PR #31 round 2:
 * stripping tags hid href edits — a changed appeal target with unchanged
 * anchor text would have reported clean). Script, style, and comment content
 * is removed BEFORE href extraction, so volatile ids and JSON-LD hrefs inside
 * them never enter the hash; fragment-only differences are ignored; the href
 * set is sorted and deduplicated so chrome reordering does not drift.
 * OpenAI's visible "Updated: N days ago" label advances daily without an
 * article edit; normalize that exact relative-age pattern, while retaining
 * the surrounding article text and link destinations in the hash.
 */
export function fingerprint(html) {
  const shell = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const hrefs = [...new Set(
    [...shell.matchAll(/href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
      .map((m) => (m[1] ?? m[2] ?? '').split('#')[0].trim())
      .filter(Boolean),
  )].sort();
  const text = shell
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\d{16,}/g, '#')
    // Help-center chrome advances this relative timestamp every day even
    // when the article and its appeal destinations have not changed.
    .replace(/Updated: \d+ days? ago\b/g, 'Updated: [relative date]');
  const combined = `${text}\nHREFS\n${hrefs.join('\n')}`;
  return { sha256: createHash('sha256').update(combined).digest('hex'), textBytes: text.length };
}

/**
 * Check every guide, collecting results and fetch-error findings. `checkFn`
 * is injectable so tests can exercise the fetch-error path without live
 * network (Blancbot, PR #31). A fetch error is a finding, not a crash:
 * a transient network blip must not silently pass the gate.
 */
export async function checkAll(guides, checkFn = checkGuide) {
  const results = [];
  const findings = [];
  for (const g of guides) {
    try {
      results.push(await checkFn(g));
    } catch (err) {
      findings.push({ service: g.service, kind: 'fetch-error', detail: err && err.message ? err.message : String(err) });
    }
  }
  return { results, findings };
}

/** Fetch one guide URL and fingerprint the response. Throws on network errors. */
export async function checkGuide(g, { timeoutMs = 20000 } = {}) {
  const res = await fetch(g.url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
  });
  const body = await res.text();
  const fp = fingerprint(body);
  return {
    service: g.service,
    url: g.url,
    checked: g.checked,
    status: res.status,
    finalUrl: res.url,
    redirected: res.redirected,
    sha256: fp.sha256,
    bytes: body.length,
    textBytes: fp.textBytes,
    fetchedAt: new Date().toISOString(),
  };
}

function fail(message) {
  console.error(`revalidate-guides: ${message}`);
  process.exit(2);
}

async function main(argv) {
  const update = argv.includes('--update-snapshots');
  const asJson = argv.includes('--json');

  let source;
  try {
    source = readFileSync(GUIDES_TS, 'utf8');
  } catch {
    fail(`cannot read ${path.relative(ROOT, GUIDES_TS)}`);
  }
  const guides = parseGuides(source);
  if (guides.length === 0) {
    fail('extraction found 0 guides — the GUIDES table shape in src/lib/guides.ts changed; update parseGuides');
  }

  let snapshots = null;
  if (!update) {
    try {
      snapshots = JSON.parse(readFileSync(SNAPSHOTS, 'utf8'));
    } catch {
      fail(`no readable baseline at tools/guide-snapshots.json — run --update-snapshots and land it through a reviewed PR`);
    }
  }

  const { results, findings } = await checkAll(guides);

  if (update) {
    const bad = results.filter((r) => r.status >= 400);
    const allFindings = [
      ...findings,
      ...bad.map((r) => ({ service: r.service, kind: 'broken-link', detail: `HTTP ${r.status} for ${r.url}` })),
    ];
    if (allFindings.length > 0) {
      report(allFindings, results, asJson, false);
      console.error('revalidate-guides: baseline NOT written (findings above must be resolved first)');
      process.exit(1);
    }
    const doc = {
      toolVersion: TOOL_VERSION,
      generatedAt: new Date().toISOString(),
      guides: Object.fromEntries(results.map((r) => [r.service, r])),
    };
    writeFileSync(SNAPSHOTS, `${JSON.stringify(doc, null, 2)}\n`);
    if (asJson) {
      console.log(JSON.stringify({ ok: true, written: true, count: results.length, generatedAt: doc.generatedAt }, null, 2));
    } else {
      console.log(`Baseline written: ${results.length} guides checked clean at ${doc.generatedAt}.`);
      console.log('Land the snapshot (and any checked-date update) through a reviewed PR — never a direct push to main.');
    }
    process.exit(0);
  }

  findings.push(...compareSnapshots(guides, results, snapshots));
  report(findings, results, asJson, true);
  process.exit(findings.length > 0 ? 1 : 0);
}

function report(findings, results, asJson, includeResults) {
  if (asJson) {
    console.log(JSON.stringify({
      ok: findings.length === 0,
      findings,
      ...(includeResults ? { results } : {}),
    }, null, 2));
    return;
  }
  for (const r of results) {
    const drift = findings.some((f) => f.service === r.service);
    console.log(`${drift ? 'FINDING' : 'ok     '} ${r.service}: HTTP ${r.status}, ${r.bytes} bytes, final ${r.finalUrl}${r.redirected ? ' (redirected)' : ''}`);
  }
  if (findings.length === 0) {
    console.log('\nClean: every guide link resolves and matches the committed baseline fingerprint.');
    return;
  }
  console.log(`\n${findings.length} finding(s):`);
  for (const f of findings) {
    console.log(`- [${f.kind}] ${f.service}: ${f.detail}`);
  }
}

// CLI entry guard: run only when executed directly, never on import — the
// test suite imports the pure helpers above (Blancbot, PR #31: an unguarded
// main() made `npm test` hit the live provider pages and could exit the
// runner with the CLI's code when fetch failed).
const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === path.resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2));
}
