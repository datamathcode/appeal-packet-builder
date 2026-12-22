import { describe, expect, it } from 'vitest';
import { sha256Hex } from './crypto';
import { MAX_FILE_BYTES, clean, date, validFile } from './validate';

const sha = async (s: string) => sha256Hex(new TextEncoder().encode(s));

describe('date', () => {
  it('accepts only strict YYYY-MM-DD', () => {
    expect(date('2026-12-22')).toBe('2026-12-22');
    expect(date('2026-12-2')).toBe('');
    expect(date('26-12-22')).toBe('');
    expect(date('2026-12-22T00:00')).toBe('');
    expect(date('')).toBe('');
  });

  it('does not range-check (legacy rule: format only)', () => {
    expect(date('2026-13-45')).toBe('2026-13-45');
  });

  it('rejects non-strings', () => {
    expect(date(null)).toBe('');
    expect(date(undefined)).toBe('');
    expect(date(20261222)).toBe('');
  });
});

describe('clean', () => {
  it('trims and stringifies, treating nullish as empty', () => {
    expect(clean('  x ')).toBe('x');
    expect(clean(null)).toBe('');
    expect(clean(undefined)).toBe('');
    expect(clean(42)).toBe('42');
  });
});

describe('validFile', () => {
  it('accepts metadata-only attachments', async () => {
    const meta = { name: 'a.txt', type: 'txt', size: 1, sha256: await sha('x') };
    expect(validFile(meta)).toEqual(meta);
  });

  it('accepts attachments whose base64 decodes to exactly size bytes', async () => {
    const base64 = btoa('xy');
    const meta = { name: 'a.txt', type: 'txt', size: 2, sha256: await sha('xy'), base64 };
    expect(validFile(meta)).toEqual(meta);
  });

  it('returns null for missing files', () => {
    expect(validFile(null)).toBeNull();
    expect(validFile(undefined)).toBeNull();
  });

  it('rejects unknown types', async () => {
    const h = await sha('x');
    expect(() => validFile({ name: 'a.exe', type: 'exe', size: 1, sha256: h })).toThrow('Invalid attachment');
  });

  it('rejects empty, fractional, and oversized sizes', async () => {
    const h = await sha('x');
    expect(() => validFile({ name: 'a.txt', type: 'txt', size: 0, sha256: h })).toThrow('Invalid attachment');
    expect(() => validFile({ name: 'a.txt', type: 'txt', size: 1.5, sha256: h })).toThrow('Invalid attachment');
    expect(() =>
      validFile({ name: 'a.txt', type: 'txt', size: MAX_FILE_BYTES + 1, sha256: h }),
    ).toThrow('Invalid attachment');
  });

  it('rejects malformed sha256', () => {
    expect(() => validFile({ name: 'a.txt', type: 'txt', size: 1, sha256: 'XYZ' })).toThrow('Invalid attachment');
  });

  it('rejects malformed base64', async () => {
    const h = await sha('x');
    expect(() =>
      validFile({ name: 'a.txt', type: 'txt', size: 1, sha256: h, base64: 'not!base64' }),
    ).toThrow('Invalid attachment');
  });

  it('rejects base64 whose decoded length differs from size', async () => {
    const h = await sha('x');
    expect(() =>
      validFile({ name: 'a.txt', type: 'txt', size: 2, sha256: h, base64: btoa('x') }),
    ).toThrow('Invalid attachment size');
  });

  it('slices over-long names to 255 characters', async () => {
    const long = 'n'.repeat(300);
    const out = validFile({ name: long, type: 'txt', size: 1, sha256: await sha('x') })!;
    expect(out.name).toHaveLength(255);
  });
});