import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  applyStale,
  cite,
  collectGaps,
  emptyCase,
  loadCase,
  normalize,
  saveCase,
  sortEvents,
} from './case-store';
import { MemStorage } from '../test/helpers';
import type { CaseData, Source } from './types';

function src(id: string, ref: string, over: Partial<Source> = {}): Source {
  return {
    id,
    ref,
    title: 'T',
    date: '',
    type: 'Platform notice',
    text: 'x',
    location: '',
    verified: true,
    file: null,
    ...over,
  };
}

describe('normalize', () => {
  it('keeps well-formed refs and raises nextRef past the high-water mark', () => {
    const data = emptyCase();
    data.sources = [src('a', 'S2'), src('b', 'S5')];
    data.nextRef = 1;
    normalize(data);
    expect(data.sources.map(s => s.ref)).toEqual(['S2', 'S5']);
    expect(data.nextRef).toBe(6);
  });

  it('reassigns a missing ref from the start (legacy prototype export)', () => {
    const data = { sources: [{ id: 'old', title: 'Legacy notice' }], events: [] } as unknown as CaseData;
    normalize(data);
    expect(data.claims).toEqual([]);
    expect(data.sources[0].ref).toBe('S1');
    expect(data.nextRef).toBe(2);
  });

  it('reassigns malformed refs after the highest well-formed one', () => {
    const data = {
      sources: [{ id: 'a', ref: 'S1' }, { id: 'b' }, { id: 'c', ref: 'bad' }],
      events: [],
      claims: null,
    } as unknown as CaseData;
    normalize(data);
    expect(data.sources.map(s => s.ref)).toEqual(['S1', 'S2', 'S3']);
    expect(data.nextRef).toBe(4);
    expect(data.claims).toEqual([]);
  });
});

describe('cite', () => {
  const sources = [src('s1', 'S1')];

  it('names the ref for a known source', () => {
    expect(cite('s1', sources)).toBe('[S1]');
  });

  it('marks dangling references, keeping them visible', () => {
    expect(cite('gone', sources)).toBe('[MISSING SOURCE]');
  });

  it('marks unverified recollections', () => {
    expect(cite('', sources)).toBe('[My recollection — unverified]');
  });
});

describe('sortEvents', () => {
  it('sorts dated events and keeps undated ones last', () => {
    const events = [
      { id: 'b', date: '2026-03-12', text: 'x', sourceId: '' },
      { id: 'u', date: '', text: 'undated', sourceId: '' },
      { id: 'a', date: '2026-01-01', text: 'x', sourceId: '' },
    ];
    expect(sortEvents(events).map(e => e.id)).toEqual(['a', 'b', 'u']);
  });

  it('does not mutate the input', () => {
    const events = [
      { id: 'b', date: '2026-03-12', text: 'x', sourceId: '' },
      { id: 'a', date: '2026-01-01', text: 'x', sourceId: '' },
    ];
    sortEvents(events);
    expect(events.map(e => e.id)).toEqual(['b', 'a']);
  });
});

describe('saveCase / loadCase', () => {
  it('round-trips a saved draft', () => {
    const storage = new MemStorage();
    expect(saveCase({ ...emptyCase(), platform: 'Example' }, storage)).toBe(true);
    expect(loadCase(storage)?.platform).toBe('Example');
  });

  it('refuses drafts over the storage budget and leaves storage untouched', () => {
    const storage = new MemStorage();
    const data: CaseData = { ...emptyCase(), packet: 'x'.repeat(2_500_001) };
    expect(saveCase(data, storage)).toBe(false);
    expect(storage.saved).toBeNull();
  });

  it('returns null for corrupt or structurally invalid JSON', () => {
    const storage = new MemStorage();
    storage.setItem(STORAGE_KEY, 'not json');
    expect(loadCase(storage)).toBeNull();
    storage.setItem(STORAGE_KEY, JSON.stringify({ sources: [] })); // events missing
    expect(loadCase(storage)).toBeNull();
    storage.setItem(STORAGE_KEY, JSON.stringify({ sources: [], events: [] }));
    expect(loadCase(storage)).toEqual({ sources: [], events: [] });
  });
});

describe('collectGaps', () => {
  it('lists gaps in legacy order with exact strings', () => {
    const data = emptyCase();
    data.sources = [src('s1', 'S1', { verified: false })];
    data.events = [{ id: 'e1', date: '', text: 'Undated event', sourceId: '' }];
    data.claims = [{ id: 'c1', text: 'Unsupported claim text', quote: '', location: '', sourceId: '' }];
    expect(collectGaps(data)).toEqual([
      'Evidence not checked against original: S1 T',
      'Appeal deadline has not been recorded.',
      'Unverified event: undated — Undated event',
      'Unsupported claim: Unsupported claim text',
    ]);
  });

  it('flags broken citations and missing quotes', () => {
    const data = emptyCase();
    data.deadline = '2027-01-15';
    data.sources = [src('s1', 'S1')];
    data.events = [{ id: 'e1', date: '2026-01-01', text: 'x', sourceId: 'gone' }];
    data.claims = [
      { id: 'c1', text: 'broken', quote: '', location: '', sourceId: 'gone' },
      { id: 'c2', text: 'misquote', quote: 'not in text', location: '', sourceId: 's1' },
    ];
    expect(collectGaps(data)).toEqual([
      'Broken citation: 2026-01-01 — x',
      'Broken claim citation: broken',
      'Quote not found in cited excerpt: misquote',
    ]);
  });

  it('is silent for a fully sourced, verified case', () => {
    const data = emptyCase();
    data.deadline = '2027-01-15';
    data.sources = [src('s1', 'S1')];
    data.events = [{ id: 'e1', date: '2026-03-12', text: 'x', sourceId: 's1' }];
    data.claims = [{ id: 'c1', text: 'claim', quote: 'x', location: '', sourceId: 's1' }];
    expect(collectGaps(data)).toEqual([]);
  });
});

describe('applyStale', () => {
  it('marks a generated packet stale and leaves an empty case unmarked', () => {
    expect(applyStale({ ...emptyCase(), packet: 'draft' }).packetStale).toBe(true);
    expect(applyStale(emptyCase()).packetStale).toBe(false);
  });
});