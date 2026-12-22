import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import type { CaseData } from '@/lib/types';
import { CiteChip } from '@/ui/CiteChip';
import { TrashIcon } from '@/ui/icons';
import type { CaseActions } from './types';

/** Section 5 — Claims and support. Each claim carries its citation chip; the
 * exact-quote rule is enforced in lib/flow (the message reaches the stack). */
export function Claims({ data, actions }: { data: CaseData; actions: CaseActions }) {
  const [text, setText] = useState('');
  const [quote, setQuote] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [location, setLocation] = useState('');

  const sourceOptions = [
    { value: '', label: 'My recollection (unverified)' },
    ...data.sources.map((s) => ({ value: s.id, label: `${s.ref} ${s.title}` })),
  ];

  function onAdd() {
    const r = actions.addClaim({ text, quote, location, sourceId });
    if (r.ok) {
      setText('');
      setQuote('');
      setLocation('');
    }
  }

  return (
    <Card>
      <CardHeader
        title="5. Claims and support"
        description="Record each material assertion separately. Quote a matching excerpt or mark the claim as your interpretation. Evidence IDs stay fixed when other items are removed."
        titleAs="h2"
      />
      <CardContent>
        <div className="form-grid">
          <TextArea
            className="span-2"
            label="Claim"
            placeholder="What do you want the reviewer to find?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            minRows={2}
          />
          <TextArea
            className="span-2"
            label="Exact supporting excerpt (optional)"
            placeholder="Copy wording from the evidence; leave blank for interpretation or missing support"
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            minRows={2}
          />
          <Select
            label="Supporting evidence"
            options={sourceOptions}
            value={sourceId}
            onChange={(v) => setSourceId(v)}
          />
          <TextField
            label="Location of the supporting excerpt (optional)"
            placeholder="Page, paragraph, timestamp, or message ID"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <div className="form-actions">
          <Button variant="secondary" onClick={onAdd}>
            Add claim
          </Button>
        </div>

        {data.claims.length === 0 ? (
          <EmptyState
            bare
            title="No claims yet"
            text="Record each material assertion separately above. Quote a matching excerpt or mark the claim as your interpretation."
          />
        ) : (
          <div className="item-list">
            {data.claims.map((c, i) => (
              <div key={c.id}>
                {i > 0 && <Separator />}
                <div className="item">
                  <div className="row">
                    <div className="item-main">
                      <div className="row-head">
                        <CiteChip sourceId={c.sourceId} sources={data.sources} />
                      </div>
                      <p>{c.text}</p>
                      {c.quote && <p className="excerpt">“{c.quote}”</p>}
                      {c.location && (
                        <small className="muted">Location: {c.location}</small>
                      )}
                    </div>
                    <IconButton
                      variant="ghost"
                      icon={TrashIcon}
                      label={`Remove claim: ${c.text.slice(0, 60)}`}
                      onClick={() => actions.deleteClaim(c)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}