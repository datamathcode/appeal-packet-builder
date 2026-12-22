import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { AlertDialog } from '@/components/ui/dialog';
import { TextArea } from '@/components/ui/text-area';
import { downloadBlob } from '@/lib/download';
import { MAX_ITEMS } from '@/lib/validate';
import type { CaseData } from '@/lib/types';
import type { CaseActions } from './types';

/** Section 7 — Editable appeal packet. Toolbar, stale banner and the packet
 * textarea follow the legacy app; every confirmation uses its exact legacy
 * question. Imports pre-validate (JSON + structure) before the confirm opens,
 * like the legacy handler. */
export function PacketSection({ data, actions }: { data: CaseData; actions: CaseActions }) {
  const importRef = useRef<HTMLInputElement>(null);
  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [confirmDownload, setConfirmDownload] = useState(false);
  const [pendingImport, setPendingImport] = useState<string | null>(null);

  function onGenerate() {
    if (data.packet) setConfirmGenerate(true);
    else actions.generate();
  }

  function downloadMd() {
    if (data.packetStale) {
      setConfirmDownload(true);
      return;
    }
    doDownloadMd();
  }

  function doDownloadMd() {
    downloadBlob(new Blob([data.packet], { type: 'text/markdown' }), 'appeal-packet.md');
  }

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(data.packet);
      actions.notify('Packet copied.', { title: 'Packet', badge: 'Done' });
    } catch {
      actions.notify('Clipboard unavailable. Select the packet text and copy it manually.', {
        title: 'Packet',
        badge: 'Attention',
        persistent: true,
      });
    }
  }

  async function onImportFile(file: File) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      actions.notify('Invalid case JSON. No changes made.', {
        title: 'Import',
        badge: 'Attention',
        persistent: true,
      });
      return;
    }
    const x = parsed as { sources?: unknown; events?: unknown };
    if (
      !Array.isArray(x.sources) ||
      !Array.isArray(x.events) ||
      x.sources.length > MAX_ITEMS ||
      x.events.length > MAX_ITEMS
    ) {
      actions.notify('Case structure is not valid. No changes made.', {
        title: 'Import',
        badge: 'Attention',
        persistent: true,
      });
      return;
    }
    setPendingImport(await file.text());
  }

  return (
    <Card>
      <CardHeader
        title="7. Editable appeal packet"
        description="Generating replaces text in the editor. Edits save automatically. Exported case data includes pasted evidence."
        titleAs="h2"
        action={
          data.packetStale ? (
            <Badge tone="warning" dot>
              Stale
            </Badge>
          ) : undefined
        }
      />
      <CardContent>
        <div className="toolbar">
          <Button onClick={onGenerate}>Generate from case</Button>
          <Button variant="secondary" onClick={onCopy}>
            Copy
          </Button>
          <Button variant="secondary" onClick={downloadMd}>
            Download .md
          </Button>
          <Button variant="secondary" onClick={() => void actions.exportCase()}>
            Export case .json
          </Button>
          <Button variant="secondary" onClick={() => importRef.current?.click()}>
            Import case .json
          </Button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onImportFile(f);
              e.target.value = '';
            }}
          />
        </div>

        {data.packetStale && (
          <div className="warn-box" role="note">
            The packet predates case changes. Regenerate and review it before export.
          </div>
        )}

        <TextArea
          aria-label="Editable appeal packet"
          value={data.packet}
          onChange={(e) => actions.savePacketText(e.target.value)}
          minRows={16}
          className="packet-area"
        />
      </CardContent>

      <AlertDialog
        open={confirmGenerate}
        onOpenChange={setConfirmGenerate}
        title="Generate packet?"
        description="Replace the current packet text with a newly generated draft?"
        confirmLabel="Replace packet"
        cancelLabel="Keep current"
        onConfirm={() => {
          actions.generate();
          setConfirmGenerate(false);
        }}
      />

      <AlertDialog
        open={confirmDownload}
        onOpenChange={setConfirmDownload}
        title="Packet is stale"
        description="This packet predates case changes. Download anyway?"
        confirmLabel="Download anyway"
        cancelLabel="Regenerate first"
        onConfirm={() => {
          doDownloadMd();
          setConfirmDownload(false);
        }}
      />

      <AlertDialog
        open={pendingImport !== null}
        onOpenChange={(o) => {
          if (!o) setPendingImport(null);
        }}
        title="Import case?"
        description="Replace the current browser draft with this imported case?"
        confirmLabel="Replace draft"
        cancelLabel="Keep current"
        onConfirm={async () => {
          if (pendingImport !== null) await actions.importCaseJson(pendingImport);
          setPendingImport(null);
        }}
      />
    </Card>
  );
}