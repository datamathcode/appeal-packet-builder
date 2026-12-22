import { describe, expect, it } from 'vitest';
import { emptyCase } from './case-store';
import { addClaim, addEvent, addSource, createDeps, generate } from './flow';
import { generatePacket } from './packet';
import { MemStorage, textFile } from '../test/helpers';
import type { CaseData } from './types';

/** Rebuilds the legacy smoke suite's case: one source, one claim with an
 * exact excerpt, one undated event, then generate. */
async function smokeCase(): Promise<CaseData> {
  const storage = new MemStorage();
  const deps = createDeps({ localStorage: storage });
  let data: CaseData = {
    ...emptyCase(),
    noticeRoute: 'Notice says use account inbox',
    accountType: 'API organization',
    region: 'US',
  };
  const added = await addSource(deps, data, {
    title: 'First notice',
    date: '',
    type: 'Platform notice',
    text: 'Your account was suspended on March 12.',
    location: 'Email subject and first paragraph',
    verified: false,
    file: null,
  });
  data = added.data;
  const claimed = addClaim(deps, data, {
    text: 'Suspended March 12',
    quote: 'account was suspended',
    location: 'First paragraph',
    sourceId: data.sources[0].id,
  });
  data = claimed.data;
  const evented = addEvent(deps, data, {
    date: '',
    text: 'Account was suspended',
    sourceId: data.sources[0].id,
  });
  data = evented.data;
  return generate(deps, data).data;
}

describe('generatePacket (legacy smoke regexes)', () => {
  it('carries fields, citations, and excerpts into the packet', async () => {
    const packet = generatePacket(await smokeCase());
    expect(packet).toMatch(/^# Appeal packet$/m);
    expect(packet).toMatch(/Suspended March 12 \[S1\]/);
    expect(packet).toMatch(/Route stated in notice: Notice says use account inbox/);
    expect(packet).toMatch(/Account type: API organization/);
    expect(packet).toMatch(/Original location: Email subject and first paragraph/);
    expect(packet).toMatch(/exact excerpt: “account was suspended” \(First paragraph\)/);
    expect(packet).toMatch(/Platform: \[add platform\]/);
    expect(packet).toMatch(/Guide selection: Other \/ unknown/);
    expect(packet).toMatch(/Provider guidance: \[none selected\]/);
    expect(packet).toMatch(/- Date unknown: Account was suspended \[S1\]/);
    expect(packet).toMatch(/NOT YET VERIFIED/);
  });

  it('names the selected provider route and guidance URL', async () => {
    const base = await smokeCase();
    const packet = generatePacket({ ...base, guideService: 'claude', guideDecision: 'banned' });
    expect(packet).toMatch(/Guide selection: Account suspended or terminated/);
    expect(packet).toMatch(/Provider guidance: https:\/\/support\.claude\.com\//);
  });

  it('marks claims without excerpts as interpretations', async () => {
    const storage = new MemStorage();
    const deps = createDeps({ localStorage: storage });
    const added = await addSource(deps, emptyCase(), {
      title: 'Notice', date: '', type: 'Platform notice', text: 'T', location: '', verified: false, file: null,
    });
    const claimed = addClaim(deps, added.data, {
      text: 'Interpretation only', quote: '', location: '', sourceId: '',
    });
    const packet = generatePacket(claimed.data);
    expect(packet).toContain(
      '- Interpretation only [My recollection — unverified] — interpretation or excerpt not supplied',
    );
  });

  it('sorts undated events last in the timeline', async () => {
    const storage = new MemStorage();
    const deps = createDeps({ localStorage: storage });
    let data = emptyCase();
    const a = await addEvent(deps, data, { date: '2026-05-01', text: 'Later', sourceId: '' });
    data = a.data;
    const b = addEvent(deps, data, { date: '', text: 'Undated', sourceId: '' });
    data = b.data;
    const c = addEvent(deps, data, { date: '2026-01-01', text: 'Earlier', sourceId: '' });
    data = c.data;
    const packet = generatePacket(data);
    const timeline = packet.split('## Timeline')[1].split('## Claims')[0];
    expect(timeline.indexOf('Earlier')).toBeLessThan(timeline.indexOf('Later'));
    expect(timeline.indexOf('Later')).toBeLessThan(timeline.indexOf('Undated'));
  });

  it('renders placeholder lines for an empty case', () => {
    const packet = generatePacket(emptyCase());
    const placeholders = [
      '[add platform]',
      '[add reference]',
      '[confirm deadline]',
      '[confirm notice date]',
      '[confirm]',
      '[describe the decision]',
      '[Add dated events and link evidence.]',
      '[Add reviewed claims and supporting evidence.]',
      '[Explain the specific error, missing context, or corrective action. Distinguish facts from interpretation.]',
      '[state the action requested]',
      '[Add source records.]',
      '[Confirm recipient, applicable appeal procedure, deadline, accuracy, and attachments.]',
    ];
    for (const ph of placeholders) expect(packet).toContain(ph);
  });

  it('marks verification state and names stored originals in the evidence index', async () => {
    const storage = new MemStorage();
    const deps = createDeps({ localStorage: storage });
    const verified = await addSource(deps, emptyCase(), {
      title: 'Verified notice', date: '2026-03-12', type: 'Platform notice', text: 'Text', location: '', verified: true, file: null,
    });
    const withFile = await addSource(deps, verified.data, {
      title: 'Unverified with file', date: '', type: 'Other record', text: 'T2', location: '', verified: false,
      file: textFile('a.txt', 'bytes'),
    });
    const packet = generatePacket(withFile.data);
    expect(packet).toContain('Verification: compared with original by user');
    expect(packet).toContain('Verification: NOT YET VERIFIED');
    expect(packet).toMatch(/Original: a\.txt; SHA-256 [a-f0-9]{64}; attach this file separately\./);
  });
});