import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog, AlertDialog } from '@/components/ui/dialog';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { IconButton } from '@/components/ui/icon-button';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import { fmtYMD, parseYMD } from '@/lib/dates';
import { DEFAULT_SOURCE_TYPE, SOURCE_TYPES } from '@/lib/guides';
import type { CaseData, Source } from '@/lib/types';
import { MoreIcon, PencilIcon, TrashIcon, DownloadIcon } from '@/ui/icons';
import type { CaseActions } from './types';

const FILE_ACCEPT =
  '.pdf,.png,.jpg,.jpeg,.webp,.txt,.eml,application/pdf,image/png,image/jpeg,image/webp,text/plain,message/rfc822';

/** Section 3 — Evidence. The original file rides the hybrid storage path
 * (lib/flow): bytes go to IndexedDB, metadata to the draft. Row actions live
 * behind one ⋯ menu (Edit / Download original / Remove, danger). */
export function Evidence({ data, actions }: { data: CaseData; actions: CaseActions }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState<string>(DEFAULT_SOURCE_TYPE);
  const [location, setLocation] = useState('');
  const [text, setText] = useState('');
  const [verified, setVerified] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState<Source | null>(null);
  const [edTitle, setEdTitle] = useState('');
  const [edText, setEdText] = useState('');
  const [edDate, setEdDate] = useState('');
  const [edError, setEdError] = useState('');

  const [deleting, setDeleting] = useState<Source | null>(null);

  async function onAdd() {
    if (busy) return;
    setBusy(true);
    try {
      const picked = file
        ? { name: file.name, size: file.size, arrayBuffer: () => file.arrayBuffer() }
        : null;
      const r = await actions.addSource({ title, date, type, text, location, verified, file: picked });
      if (r.saved) {
        setTitle('');
        setDate('');
        setType(DEFAULT_SOURCE_TYPE);
        setLocation('');
        setText('');
        setVerified(false);
        setFile(null);
        if (fileRef.current) fileRef.current.value = '';
      }
      if (r.extractedText !== undefined) setText(r.extractedText);
    } catch {
      actions.notify('Could not read the selected file.', { title: 'Evidence', badge: 'Attention', persistent: true });
    } finally {
      setBusy(false);
    }
  }

  function openEdit(s: Source) {
    setEditing(s);
    setEdTitle(s.title);
    setEdText(s.text);
    setEdDate(s.date);
    setEdError('');
  }

  function saveEdit() {
    if (!editing) return;
    const r = actions.editSource(editing, { title: edTitle, text: edText, date: edDate });
    if (r.ok) setEditing(null);
    else setEdError(r.message);
  }

  return (
    <Card>
      <CardHeader
        title="3. Evidence"
        description="Paste the relevant excerpt from each notice or message. Give it a name that you can match to the original document."
        titleAs="h2"
      />
      <CardContent>
        <div className="form-grid">
          <TextField
            label="Source title"
            placeholder="Notice email — 12 March"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <DatePicker
            label="Date received"
            value={parseYMD(date)}
            onChange={(d) => setDate(fmtYMD(d))}
          />
          <Select
            label="Type"
            options={SOURCE_TYPES.map((t) => ({ value: t, label: t }))}
            value={type}
            onChange={(v) => setType(v)}
          />
          <TextField
            label="Where in the original?"
            placeholder="Page 2, paragraph 3; email subject; screenshot region…"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <TextArea
            className="span-2"
            label="Excerpt or description"
            placeholder="Paste exact relevant wording; mark your own summaries clearly"
            value={text}
            onChange={(e) => setText(e.target.value)}
            minRows={3}
          />
        </div>

        <FormField
          label="Original file (optional; PDF, image, text, or .eml; up to 750 KB)"
          hint="The original is stored separately in this browser and included in JSON backups. Large files are rejected before saving. Text and email extraction is a draft to verify. PDFs and images cannot be extracted offline: type the relevant wording from the original into the excerpt field and record where it appears (page, section, or region)."
        >
          <div className="file-row">
            <input
              ref={fileRef}
              type="file"
              accept={FILE_ACCEPT}
              hidden
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              Choose file
            </Button>
            {file && (
              <>
                <Badge>{`${file.name} · ${file.size} bytes`}</Badge>
                <IconButton
                  variant="ghost"
                  size="sm"
                  icon={TrashIcon}
                  label={`Remove selected file ${file.name}`}
                  onClick={() => {
                    setFile(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                />
              </>
            )}
          </div>
        </FormField>

        <Checkbox
          label="I checked the excerpt, date, and location against the original"
          checked={verified}
          onChange={(e) => setVerified(e.target.checked)}
        />

        <div className="form-actions">
          <Button variant="secondary" loading={busy} onClick={onAdd}>
            Add evidence
          </Button>
        </div>

        {data.sources.length === 0 ? (
          <EmptyState
            bare
            title="No evidence yet"
            text="No supporting evidence has been added. Paste an excerpt, or attach the original file, above."
          />
        ) : (
          <div className="item-list">
            {data.sources.map((s, i) => (
              <div key={s.id}>
                {i > 0 && <Separator />}
                <div className="item">
                  <div className="row">
                    <div className="item-main">
                      <div className="row-head">
                        <span className="ref-chip">[{s.ref}]</span>
                        <strong>{s.title}</strong>
                        <span className="muted">
                          {s.type} · {s.date || 'Date unknown'}
                        </span>
                        <Badge tone={s.verified ? 'success' : 'warning'} dot>
                          {s.verified ? 'Compared with original' : 'Not yet verified'}
                        </Badge>
                      </div>
                      <p>{s.text}</p>
                      {s.location && (
                        <small className="muted">Original location: {s.location}</small>
                      )}
                      {s.file && (
                        <p className="muted file-meta">
                          Original: {s.file.name} · {s.file.size} bytes · SHA-256{' '}
                          <code>{s.file.sha256}</code>
                        </p>
                      )}
                    </div>
                    <DropdownMenu
                      align="end"
                      aria-label={`Actions for ${s.ref} ${s.title}`}
                      items={[
                        { label: 'Edit', icon: PencilIcon, onSelect: () => openEdit(s) },
                        ...(s.file
                          ? [{ label: 'Download original', icon: DownloadIcon, onSelect: () => void actions.downloadOriginal(s) }]
                          : []),
                        {
                          label: 'Remove',
                          icon: TrashIcon,
                          danger: true,
                          divider: true,
                          onSelect: () => setDeleting(s),
                        },
                      ]}
                      trigger={({ triggerProps }) => (
                        <IconButton
                          variant="ghost"
                          icon={MoreIcon}
                          label={`Actions for ${s.ref} ${s.title}`}
                          title=""
                          {...triggerProps}
                        />
                      )}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Dialog
          open={!!editing}
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title={editing ? `Edit ${editing.ref}` : 'Edit evidence'}
          description="Editing the excerpt or date downgrades a verified item to unverified."
          size="md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={saveEdit}>Save evidence</Button>
            </>
          }
        >
          <div className="dialog-form">
            <TextField
              label="Source title"
              value={edTitle}
              onChange={(e) => setEdTitle(e.target.value)}
              error={edError || undefined}
            />
            <TextArea
              label="Excerpt or description"
              value={edText}
              onChange={(e) => setEdText(e.target.value)}
              minRows={4}
            />
            <DatePicker
              label="Date received"
              value={parseYMD(edDate)}
              onChange={(d) => setEdDate(fmtYMD(d))}
            />
          </div>
        </Dialog>

        <AlertDialog
          open={!!deleting}
          onOpenChange={(o) => {
            if (!o) setDeleting(null);
          }}
          title={deleting ? `Remove ${deleting.ref}?` : 'Remove evidence?'}
          description="Remove this evidence? Linked timeline events will become unverified."
          confirmLabel="Remove"
          cancelLabel="Keep"
          danger
          onConfirm={async () => {
            if (deleting) await actions.deleteSource(deleting);
            setDeleting(null);
          }}
        />
      </CardContent>
    </Card>
  );
}