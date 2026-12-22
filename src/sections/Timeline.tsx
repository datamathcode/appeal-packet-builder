import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { TextArea } from '@/components/ui/text-area';
import { fmtYMD, parseYMD } from '@/lib/dates';
import { sortEvents } from '@/lib/case-store';
import type { CaseData, TimelineEvent } from '@/lib/types';
import { CiteChip } from '@/ui/CiteChip';
import { MoreIcon, PencilIcon, TrashIcon } from '@/ui/icons';
import type { CaseActions } from './types';

/** Section 4 — Sourced timeline. Events sort by date (undated last), like the
 * legacy app; every row carries its citation chip. */
export function Timeline({ data, actions }: { data: CaseData; actions: CaseActions }) {
  const [date, setDate] = useState('');
  const [text, setText] = useState('');
  const [sourceId, setSourceId] = useState('');

  const [editing, setEditing] = useState<TimelineEvent | null>(null);
  const [edDate, setEdDate] = useState('');
  const [edText, setEdText] = useState('');
  const [edError, setEdError] = useState('');

  const sourceOptions = [
    { value: '', label: 'My recollection (unverified)' },
    ...data.sources.map((s) => ({ value: s.id, label: `${s.ref} ${s.title}` })),
  ];

  function onAdd() {
    const r = actions.addEvent({ date, text, sourceId });
    if (r.ok) {
      setText('');
      setDate('');
    }
  }

  function openEdit(e: TimelineEvent) {
    setEditing(e);
    setEdDate(e.date);
    setEdText(e.text);
    setEdError('');
  }

  function saveEdit() {
    if (!editing) return;
    const r = actions.editEvent(editing, { date: edDate, text: edText });
    if (r.ok) setEditing(null);
    else setEdError(r.message);
  }

  const events = sortEvents(data.events);

  return (
    <Card>
      <CardHeader
        title="4. Sourced timeline"
        description="Link each event to an evidence item. If no document supports it, mark it as your recollection."
        titleAs="h2"
      />
      <CardContent>
        <div className="form-grid">
          <DatePicker
            label="Event date"
            value={parseYMD(date)}
            onChange={(d) => setDate(fmtYMD(d))}
          />
          <TextArea
            className="span-2"
            label="What happened"
            placeholder="One factual event per entry"
            value={text}
            onChange={(e) => setText(e.target.value)}
            minRows={2}
          />
          <Select
            className="span-2"
            label="Supporting source"
            options={sourceOptions}
            value={sourceId}
            onChange={(v) => setSourceId(v)}
          />
        </div>
        <div className="form-actions">
          <Button variant="secondary" onClick={onAdd}>
            Add event
          </Button>
        </div>

        {events.length === 0 ? (
          <EmptyState
            bare
            title="No timeline events yet"
            text="Add one factual event per entry above. Link each event to an evidence item, or mark it as your recollection."
          />
        ) : (
          <div className="item-list">
            {events.map((e, i) => {
              const label = `Actions for event ${e.date || 'undated'}: ${e.text.slice(0, 40)}`;
              return (
                <div key={e.id}>
                  {i > 0 && <Separator />}
                  <div className="item">
                    <div className="row">
                      <div className="item-main">
                        <div className="row-head">
                          <span className="muted nowrap">{e.date || 'Date unknown'}</span>
                          <CiteChip sourceId={e.sourceId} sources={data.sources} />
                        </div>
                        <p>{e.text}</p>
                      </div>
                      <DropdownMenu
                        align="end"
                        aria-label={label}
                        items={[
                          { label: 'Edit', icon: PencilIcon, onSelect: () => openEdit(e) },
                          {
                            label: 'Remove',
                            icon: TrashIcon,
                            danger: true,
                            divider: true,
                            onSelect: () => actions.deleteEvent(e),
                          },
                        ]}
                        trigger={({ triggerProps }) => (
                          <IconButton
                            variant="ghost"
                            icon={MoreIcon}
                            label={label}
                            title=""
                            {...triggerProps}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Dialog
          open={!!editing}
          onOpenChange={(o) => {
            if (!o) setEditing(null);
          }}
          title="Edit event"
          size="md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={saveEdit}>Save event</Button>
            </>
          }
        >
          <div className="dialog-form">
            <DatePicker
              label="Event date"
              value={parseYMD(edDate)}
              onChange={(d) => setEdDate(fmtYMD(d))}
            />
            <TextArea
              label="What happened"
              value={edText}
              onChange={(e) => setEdText(e.target.value)}
              minRows={3}
              error={edError || undefined}
            />
          </div>
        </Dialog>
      </CardContent>
    </Card>
  );
}