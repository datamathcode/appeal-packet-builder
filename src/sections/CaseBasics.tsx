import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import { fmtYMD, parseYMD } from '@/lib/dates';
import type { CaseData } from '@/lib/types';
import type { CaseActions } from './types';

/** Section 1 — Case details. Field edits mark a generated packet stale and save. */
export function CaseBasics({ data, actions }: { data: CaseData; actions: CaseActions }) {
  return (
    <Card>
      <CardHeader
        title="1. Case details"
        description="Saved in this browser only. Export a copy before clearing browser data."
        titleAs="h2"
      />
      <CardContent>
        <div className="form-grid">
          <TextField
            label="Platform or service"
            placeholder="e.g., marketplace, social network"
            value={data.platform}
            onChange={(e) => actions.setField({ platform: e.target.value })}
          />
          <TextField
            label="Account or case reference"
            placeholder="Avoid passwords and access tokens"
            value={data.account}
            onChange={(e) => actions.setField({ account: e.target.value })}
          />
          <TextArea
            className="span-2"
            label="Decision being appealed"
            placeholder="What action was taken, and what do you want reversed?"
            value={data.decision}
            onChange={(e) => actions.setField({ decision: e.target.value })}
          />
          <TextArea
            className="span-2"
            label="Requested resolution"
            placeholder="Reinstate access, restore a listing, correct a record…"
            value={data.request}
            onChange={(e) => actions.setField({ request: e.target.value })}
          />
          <DatePicker
            label="Appeal deadline, if known"
            value={parseYMD(data.deadline)}
            onChange={(d) => actions.setField({ deadline: fmtYMD(d) })}
          />
        </div>
      </CardContent>
    </Card>
  );
}