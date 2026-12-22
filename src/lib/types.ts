export interface AttachmentMeta {
  name: string;
  type: string;
  size: number;
  sha256: string;
  /** Embedded bytes. Present only in exports/imports; internally bytes live in IndexedDB. */
  base64?: string;
}

export interface Source {
  id: string;
  ref: string;
  title: string;
  date: string;
  type: string;
  text: string;
  location: string;
  verified: boolean;
  file: AttachmentMeta | null;
}

export interface TimelineEvent {
  id: string;
  date: string;
  text: string;
  sourceId: string;
}

export interface Claim {
  id: string;
  text: string;
  quote: string;
  location: string;
  sourceId: string;
}

export interface CaseData {
  platform: string;
  account: string;
  decision: string;
  request: string;
  deadline: string;
  sources: Source[];
  events: TimelineEvent[];
  claims: Claim[];
  nextRef: number;
  guideService: string;
  guideDecision: string;
  noticeRoute: string;
  noticeDate: string;
  region: string;
  accountType: string;
  priorAppeals: string;
  packet: string;
  packetStale?: boolean;
}

export interface IdbRecord {
  sha256: string;
  base64: string;
}

/** A guide route: [label, guidance]. */
export type GuideRoute = [string, string];

export interface Guide {
  url: string;
  checked: string;
  routes: Record<string, GuideRoute>;
}