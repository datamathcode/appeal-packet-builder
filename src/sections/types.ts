import type { AddSourceInput, AddSourceResult } from '@/lib/flow';
import type { CaseData, Claim, Source, TimelineEvent } from '@/lib/types';

export interface NotifyOptions {
  /** Short context label on the notice, e.g. "Evidence". */
  title?: string;
  /** Pill label, e.g. "Done", "Notice", "Attention". */
  badge?: string;
  /** Keep until dismissed (errors and partial failures stay). */
  persistent?: boolean;
}

/**
 * The single mutation surface App exposes to the sections. Every method owns
 * its persistence, rollback and status messages (in lib/flow); sections only
 * render and reset local form state. Methods that can fail in a way the user
 * must see return a result; the rest notify through the stack directly.
 */
export interface CaseActions {
  /** Case-detail and guide fields: mark the packet stale, save. */
  setField(patch: Partial<CaseData>): void;

  /** Evidence: returns the result so the section can reset the form or
   * prefill the extracted draft excerpt. */
  addSource(input: AddSourceInput): Promise<AddSourceResult>;
  /** Edit dialog validation; ok:false keeps the dialog open with the message. */
  editSource(source: Source, input: { title: string; text: string; date: string }): { ok: boolean; message: string };
  deleteSource(source: Source): Promise<void>;
  downloadOriginal(source: Source): Promise<void>;

  addEvent(input: { date: string; text: string; sourceId: string }): { ok: boolean };
  editEvent(event: TimelineEvent, input: { date: string; text: string }): { ok: boolean; message: string };
  deleteEvent(event: TimelineEvent): void;

  addClaim(input: { text: string; quote: string; location: string; sourceId: string }): { ok: boolean };
  deleteClaim(claim: Claim): void;

  /** Packet textarea edits: persist; staleness is managed by generate. */
  savePacketText(packet: string): void;
  generate(): void;

  exportCase(): Promise<void>;
  importCaseJson(json: string): Promise<void>;
  clearDraft(): Promise<void>;

  notify(message: string, opts?: NotifyOptions): void;
}