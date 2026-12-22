import { useCallback, useEffect, useRef, useState } from 'react';
import { GridBackground } from '@/components/ui/grid-background';
import { NotificationStack, type Notice } from '@/components/ui/notification-stack';
import { downloadBlob } from '@/lib/download';
import {
  addClaim as addClaimFlow,
  addEvent as addEventFlow,
  addSource as addSourceFlow,
  clearDraft as clearDraftFlow,
  createDeps,
  deleteClaim as deleteClaimFlow,
  deleteEvent as deleteEventFlow,
  deleteSource as deleteSourceFlow,
  downloadOriginalBytes as downloadOriginalBytesFlow,
  editEvent as editEventFlow,
  editSource as editSourceFlow,
  exportCase as exportCaseFlow,
  generate as generateFlow,
  importCase as importCaseFlow,
  migrateLegacyEmbedded,
  replaceEvent as replaceEventFlow,
  replaceSource as replaceSourceFlow,
  saveFields,
  savePacketText as savePacketTextFlow,
  type Deps,
} from '@/lib/flow';
import { emptyCase, loadCase } from '@/lib/case-store';
import type { CaseData } from '@/lib/types';
import { CaseBasics } from '@/sections/CaseBasics';
import { Claims } from '@/sections/Claims';
import { Evidence } from '@/sections/Evidence';
import { PacketSection } from '@/sections/PacketSection';
import { Review } from '@/sections/Review';
import { RouteGuide } from '@/sections/RouteGuide';
import { Timeline } from '@/sections/Timeline';
import type { CaseActions, NotifyOptions } from '@/sections/types';

const SUBTITLE =
  'Collect the record, trace each claim to a source, and prepare a reviewable appeal in your own words.';

/**
 * App — the state hub. All persistence, rollback and status messages live in
 * lib/flow; App owns the CaseData state, the notice stack and the action
 * surface the sections consume (sections/types.ts).
 */
export default function App() {
  const depsRef = useRef<Deps | null>(null);
  if (!depsRef.current) depsRef.current = createDeps();
  const deps = depsRef.current;

  const [data, setData] = useState<CaseData | null>(null);
  const dataRef = useRef<CaseData | null>(null);
  dataRef.current = data;

  const [notices, setNotices] = useState<Notice[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const noticeSeq = useRef(0);

  const notify = useCallback((message: string, opts: NotifyOptions = {}) => {
    if (!message) return;
    const id = `notice-${++noticeSeq.current}`;
    const title = opts.title ?? 'Appeal Packet Builder';
    setNotices((ns) => [
      ...ns.slice(-2),
      { id, badge: opts.badge ?? 'Notice', title, text: message },
    ]);
    // Issue #25: mirror the new notice into the hidden live region so
    // assistive technology announces status changes — the vendored
    // NotificationStack renders no aria-live and must not be edited. Written
    // on add only, so auto-dismissal never re-announces an older notice.
    setAnnouncement(`${title}. ${message}`);
    if (!opts.persistent) {
      setTimeout(() => setNotices((ns) => ns.filter((n) => n.id !== id)), 6500);
    }
  }, []);

  /* Boot: load the draft, then run the one-time embedded-bytes migration. */
  useEffect(() => {
    let alive = true;
    (async () => {
      const loaded = loadCase(deps.localStorage);
      const base = loaded ?? emptyCase();
      const mig = await migrateLegacyEmbedded(deps, base);
      if (!alive) return;
      setData(mig.data);
      if (mig.message) notify(mig.message, { title: 'Storage' });
    })();
    return () => {
      alive = false;
    };
  }, [deps, notify]);

  const commit = useCallback(
    (r: { ok: boolean; message: string; data: CaseData }, title: string, badge?: string) => {
      setData(r.data);
      if (r.message) notify(r.message, { title, badge });
      return r;
    },
    [notify],
  );

  const attention = useCallback(
    (message: string, title: string) =>
      notify(message, { title, badge: 'Attention', persistent: true }),
    [notify],
  );

  const actions: CaseActions = {
    setField(patch) {
      const cur = dataRef.current;
      if (!cur) return;
      const r = saveFields(deps, { ...cur, ...patch });
      if (!r.ok) {
        attention(r.message, 'Storage');
        return;
      }
      setData(r.data);
    },

    async addSource(input) {
      const cur = dataRef.current;
      if (!cur) return { ok: false, saved: false, message: '', data: emptyCase() };
      const r = await addSourceFlow(deps, cur, input);
      setData(r.data);
      if (r.message) {
        // The two-step extraction notices are guidance, not failures.
        const twoStep = !!r.extractedText || r.message.endsWith('again.');
        notify(r.message, {
          title: 'Evidence',
          badge: r.ok ? 'Done' : twoStep ? 'Notice' : 'Attention',
          persistent: !r.ok && !twoStep,
        });
      }
      return r;
    },

    editSource(source, input) {
      const cur = dataRef.current;
      if (!cur) return { ok: false, message: '' };
      const v = editSourceFlow(source, input);
      if (!v.ok || !v.value) return { ok: false, message: v.message };
      const r = replaceSourceFlow(deps, cur, v.value);
      if (!r.ok) {
        attention(r.message, 'Evidence');
        return { ok: false, message: r.message };
      }
      setData(r.data);
      return { ok: true, message: '' };
    },

    async deleteSource(source) {
      const cur = dataRef.current;
      if (!cur) return;
      const r = await deleteSourceFlow(deps, cur, source.id);
      if (!r.ok) {
        attention(r.message || 'Could not remove evidence.', 'Evidence');
        return;
      }
      setData(r.data);
      if (r.message) attention(r.message, 'Evidence');
    },

    async downloadOriginal(source) {
      const r = await downloadOriginalBytesFlow(deps, source);
      if (r.message) {
        attention(r.message, 'Evidence');
        return;
      }
      if (r.bytes && source.file) {
        downloadBlob(new Blob([r.bytes as BlobPart], { type: 'application/octet-stream' }), source.file.name);
      }
    },

    addEvent(input) {
      const cur = dataRef.current;
      if (!cur) return { ok: false };
      const r = addEventFlow(deps, cur, input);
      if (!r.ok) {
        notify(r.message, { title: 'Timeline' });
        return { ok: false };
      }
      setData(r.data);
      return { ok: true };
    },

    editEvent(event, input) {
      const cur = dataRef.current;
      if (!cur) return { ok: false, message: '' };
      const v = editEventFlow(event, input);
      if (!v.ok || !v.value) return { ok: false, message: v.message };
      const r = replaceEventFlow(deps, cur, v.value);
      if (!r.ok) {
        attention(r.message, 'Timeline');
        return { ok: false, message: r.message };
      }
      setData(r.data);
      return { ok: true, message: '' };
    },

    deleteEvent(event) {
      const cur = dataRef.current;
      if (!cur) return;
      commit(deleteEventFlow(deps, cur, event.id), 'Timeline');
    },

    addClaim(input) {
      const cur = dataRef.current;
      if (!cur) return { ok: false };
      const r = addClaimFlow(deps, cur, input);
      if (!r.ok) {
        notify(r.message, { title: 'Claims' });
        return { ok: false };
      }
      setData(r.data);
      return { ok: true };
    },

    deleteClaim(claim) {
      const cur = dataRef.current;
      if (!cur) return;
      commit(deleteClaimFlow(deps, cur, claim.id), 'Claims');
    },

    savePacketText(packet) {
      const cur = dataRef.current;
      if (!cur) return;
      const r = savePacketTextFlow(deps, cur, packet);
      if (!r.ok) {
        attention(r.message, 'Packet');
        return;
      }
      setData(r.data);
    },

    generate() {
      const cur = dataRef.current;
      if (!cur) return;
      commit(generateFlow(deps, cur), 'Packet', 'Done');
    },

    async exportCase() {
      const cur = dataRef.current;
      if (!cur) return;
      const r = await exportCaseFlow(deps, cur);
      if (r.json) downloadBlob(new Blob([r.json], { type: 'application/json' }), 'appeal-case.json');
      if (r.message) {
        notify(r.message, { title: 'Backup', badge: r.ok ? 'Done' : 'Attention', persistent: !r.ok });
      }
    },

    async importCaseJson(json) {
      const cur = dataRef.current;
      if (!cur) return;
      const r = await importCaseFlow(deps, cur, json);
      setData(r.data);
      if (r.message) {
        notify(r.message, { title: 'Import', badge: r.ok ? 'Done' : 'Attention', persistent: !r.ok });
      }
    },

    async clearDraft() {
      const r = await clearDraftFlow(deps);
      setData(r.data);
      const partial = r.message.includes('could not be removed');
      notify(r.message, { title: 'Storage', badge: partial ? 'Attention' : 'Done', persistent: partial });
    },

    notify,
  };

  const shell = (
    <div className="app-shell">
      <header className="app-header">
        <h1>Appeal Packet Builder</h1>
        <p>{SUBTITLE}</p>
      </header>
      {data && (
        <main>
          <CaseBasics data={data} actions={actions} />
          <RouteGuide data={data} actions={actions} />
          <Evidence data={data} actions={actions} />
          <Timeline data={data} actions={actions} />
          <Claims data={data} actions={actions} />
          <Review data={data} actions={actions} />
          <PacketSection data={data} actions={actions} />
        </main>
      )}
    </div>
  );

  return (
    <GridBackground className="app-grid" size={34} speed={6} direction="diagonal" fade={80}>
      {/* Issue #25: hidden live region mirroring the latest notification. */}
      <div aria-live="polite" role="status" className="sr-only">{announcement}</div>
      <NotificationStack
        notices={notices}
        onDismiss={(n) => setNotices((ns) => ns.filter((x) => x.id !== n.id))}
      />
      {shell}
    </GridBackground>
  );
}