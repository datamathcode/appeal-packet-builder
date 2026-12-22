import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { GUIDES, routeOptionsFor, SERVICE_OPTIONS, guideAge } from '@/lib/guides';
import { fmtYMD, parseYMD } from '@/lib/dates';
import { Select } from '@/components/ui/select';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import type { CaseData } from '@/lib/types';
import type { CaseActions } from './types';

/** Section 2 — AI-service route guide. The route display is aria-live like the
 * legacy #route region, and every guidance string comes from the frozen route
 * table (lib/guides), never invented here. */
export function RouteGuide({ data, actions }: { data: CaseData; actions: CaseActions }) {
  const options = routeOptionsFor(data.guideService);
  const keys = Object.keys(options);
  const decision = keys.includes(data.guideDecision) ? data.guideDecision : (keys[0] ?? '');
  const route = options[decision];
  const guide = GUIDES[data.guideService];
  const { age, stale } = guide ? guideAge(guide.checked) : { age: '', stale: false };

  return (
    <Card>
      <CardHeader
        title="2. AI-service route guide"
        description="Choose the decision described in your notice. The routes below are guidance checked against the linked provider pages; each route shows its checked date and age. This is not a guarantee of eligibility. Follow your notice when it differs."
        titleAs="h2"
      />
      <CardContent>
        <div className="form-grid">
          <Select
            label="Service"
            options={[...SERVICE_OPTIONS]}
            value={data.guideService}
            onChange={(v) => {
              const next = routeOptionsFor(v);
              const nextKeys = Object.keys(next);
              actions.setField({
                guideService: v,
                guideDecision: nextKeys.includes(data.guideDecision) ? data.guideDecision : (nextKeys[0] ?? ''),
              });
            }}
          />
          <Select
            label="Decision"
            options={keys.map((k) => ({ value: k, label: options[k][0] }))}
            value={decision || null}
            onChange={(v) => actions.setField({ guideDecision: v })}
          />
          <TextArea
            className="span-2"
            label="Route or deadline stated in your own notice"
            placeholder="Record the wording and source; do not paste passwords or API keys"
            value={data.noticeRoute}
            onChange={(e) => actions.setField({ noticeRoute: e.target.value })}
          />
          <DatePicker
            label="Notice date"
            value={parseYMD(data.noticeDate)}
            onChange={(d) => actions.setField({ noticeDate: fmtYMD(d) })}
          />
          <TextField
            label="Country or region"
            placeholder="Where the affected account is based"
            value={data.region}
            onChange={(e) => actions.setField({ region: e.target.value })}
          />
          <TextField
            label="Account type"
            placeholder="Personal, creator, business, API…"
            value={data.accountType}
            onChange={(e) => actions.setField({ accountType: e.target.value })}
          />
          <TextField
            label="Earlier appeal attempts"
            placeholder="None, submitted, outcome unknown…"
            value={data.priorAppeals}
            onChange={(e) => actions.setField({ priorAppeals: e.target.value })}
          />
        </div>

        <div className="route-display" aria-live="polite">
          {route && (
            <>
              <strong>{route[0]}</strong>
              <p>{route[1]}</p>
              {guide && (
                <p className="route-meta">
                  <a href={guide.url} target="_blank" rel="noopener noreferrer">
                    Official provider guidance (checked {guide.checked})
                  </a>
                  {age && <span className="muted"> · {age}</span>}
                  {stale && (
                    <span className="inline-badge">
                      <Badge tone="warning" dot>
                        Aging guidance
                      </Badge>
                    </span>
                  )}
                </p>
              )}
            </>
          )}
        </div>

        <p className="muted">
          No deadline is inferred from the provider guide. Record the deadline and its source in case
          details and evidence.
        </p>
      </CardContent>
    </Card>
  );
}