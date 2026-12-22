import { describe, expect, it } from 'vitest';
import { fmtYMD, parseYMD } from './dates';

describe('parseYMD / fmtYMD', () => {
  it('round-trips a valid date in the local calendar', () => {
    const d = parseYMD('2026-12-22');
    expect(d).toBeInstanceOf(Date);
    expect(d!.getFullYear()).toBe(2026);
    expect(d!.getMonth()).toBe(11);
    expect(d!.getDate()).toBe(22);
    expect(fmtYMD(d)).toBe('2026-12-22');
  });

  it('parses at local midnight, not UTC', () => {
    const d = parseYMD('2026-03-01')!;
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(fmtYMD(d)).toBe('2026-03-01');
  });

  it('rejects malformed and impossible dates', () => {
    expect(parseYMD('')).toBeNull();
    expect(parseYMD('12/03/2026')).toBeNull();
    expect(parseYMD('2026-13-01')).toBeNull();
    expect(parseYMD('2026-02-30')).toBeNull();
    expect(parseYMD('2026-12-22')).toBeInstanceOf(Date);
  });

  it('formats null as the empty string', () => {
    expect(fmtYMD(null)).toBe('');
  });

  it('handles year boundaries', () => {
    expect(fmtYMD(parseYMD('2027-01-01'))).toBe('2027-01-01');
    expect(fmtYMD(parseYMD('2026-12-31'))).toBe('2026-12-31');
  });
});