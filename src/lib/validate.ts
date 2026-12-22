import type { AttachmentMeta } from './types';

export const FILE_TYPES = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'txt', 'eml'] as const;
export const MAX_FILE_BYTES = 750_000;
export const MAX_BASE64_CHARS = 1_000_000;
export const STORAGE_BUDGET = 2_500_000;
export const MAX_ITEMS = 1000;
export const MAX_NAME_CHARS = 255;
export const EXTRACTION_LIMIT = 12_000;

/** Strict YYYY-MM-DD or empty — the same rule the legacy app applied to every date field. */
export function date(s: unknown): string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

export function clean(s: unknown): string {
  return String(s ?? '').trim();
}

/**
 * Validate an attachment record from imported JSON. Byte-identical semantics to
 * the legacy validFile(): type whitelist, integer size 1..750000, 64-hex sha256,
 * optional base64 (<=1,000,000 chars, base64 alphabet, decoded length must equal
 * size). Throws Error('Invalid attachment') or Error('Invalid attachment size').
 */
export function validFile(f: unknown): AttachmentMeta | null {
  if (!f) return null;
  const file = f as Record<string, unknown>;
  const type = String(file.type ?? '');
  const size = file.size;
  if (
    typeof file.name !== 'string' ||
    !(FILE_TYPES as readonly string[]).includes(type) ||
    !Number.isInteger(size) ||
    (size as number) < 1 ||
    (size as number) > MAX_FILE_BYTES ||
    !/^[a-f0-9]{64}$/.test(String(file.sha256 ?? ''))
  ) {
    throw Error('Invalid attachment');
  }
  const name = (file.name as string).slice(0, MAX_NAME_CHARS);
  const base64 = file.base64;
  if (base64 !== undefined) {
    if (
      typeof base64 !== 'string' ||
      base64.length > MAX_BASE64_CHARS ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)
    ) {
      throw Error('Invalid attachment');
    }
    const bin = atob(base64);
    if (bin.length !== size) throw Error('Invalid attachment size');
    return { name, type, size: size as number, sha256: String(file.sha256), base64 };
  }
  return { name, type, size: size as number, sha256: String(file.sha256) };
}