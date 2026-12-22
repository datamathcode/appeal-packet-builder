import { bytesToBase64, sha256Hex } from '../lib/crypto';
import type { StorageLike } from '../lib/case-store';
import type { PickedFile } from '../lib/flow';

/** In-memory localStorage with the legacy suite's failSave switch. */
export class MemStorage implements StorageLike {
  map = new Map<string, string>();
  failSave = false;
  /** The value of the last successful setItem — legacy tests asserted on it. */
  saved: string | null = null;

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    if (this.failSave) throw Error('quota');
    this.map.set(key, value);
    this.saved = value;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

export async function sha(s: string): Promise<string> {
  return sha256Hex(new TextEncoder().encode(s));
}

export function b64(s: string): string {
  return bytesToBase64(new TextEncoder().encode(s));
}

export function decode(b64str: string): string {
  return atob(b64str);
}

/** A picked-file stub for text-ish originals (txt/eml). */
export function textFile(name: string, content: string): PickedFile {
  const bytes = new TextEncoder().encode(content);
  return { name, size: bytes.length, arrayBuffer: async () => bytes.buffer as ArrayBuffer };
}

/** A picked-file stub for binary originals (pdf/png) — exact bytes. */
export function binaryFile(name: string, bytes: Uint8Array): PickedFile {
  const copy = bytes.slice();
  return { name, size: copy.length, arrayBuffer: async () => copy.buffer as ArrayBuffer };
}

export const PNG_FIXTURE = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ...new TextEncoder().encode('Synthetic fixture'),
]);

/** YYYY-MM-DD in local calendar parts. */
export function fmtDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}