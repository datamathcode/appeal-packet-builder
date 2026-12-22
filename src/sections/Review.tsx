import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { AlertDialog } from '@/components/ui/dialog';
import { collectGaps } from '@/lib/case-store';
import type { CaseData } from '@/lib/types';
import type { CaseActions } from './types';

/** Section 6 — Review before sending. The disclaimer, the gap list and the
 * privacy note are the legacy strings, verbatim; gaps come from
 * collectGaps(data), never re-derived here. */
export function Review({ data, actions }: { data: CaseData; actions: CaseActions }) {
  const [clearing, setClearing] = useState(false);
  const gaps = collectGaps(data);

  return (
    <Card>
      <CardHeader
        title="6. Review before sending"
        titleAs="h2"
        action={
          gaps.length > 0 ? (
            <Badge tone="warning" count={gaps.length} aria-label={`${gaps.length} evidence gaps`} />
          ) : undefined
        }
      />
      <CardContent>
        <div className="warn-box" role="note">
          This tool organizes your account of events. Check original records, dates, platform rules,
          and recipient details yourself. It does not determine whether a decision was lawful or
          promise an outcome.
        </div>

        <h3 className="sub-head">Evidence gaps</h3>
        {gaps.length === 0 ? (
          <p className="ok-text">
            Every timeline event has an identified source. Review the cited originals for accuracy.
          </p>
        ) : (
          <ul className="gap-list">
            {gaps.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        )}

        <h3 className="sub-head">Privacy</h3>
        <p className="muted">
          Everything stays in this browser unless you export it. Remove private information you do
          not need to share. Anyone with access to this browser profile may see the saved draft.
        </p>

        <AlertDialog
          open={clearing}
          onOpenChange={setClearing}
          title="Clear this browser draft?"
          description="Delete the saved draft from this browser? Export first if you need a copy."
          confirmLabel="Delete draft"
          cancelLabel="Keep draft"
          danger
          onConfirm={async () => {
            await actions.clearDraft();
            setClearing(false);
          }}
        />

        <div className="form-actions">
          <Button variant="destructive" onClick={() => setClearing(true)}>
            Clear this browser draft
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}