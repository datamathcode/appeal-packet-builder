import { HoverCard } from '@/components/ui/hover-card';
import { cite } from '@/lib/case-store';
import type { Source } from '@/lib/types';

/**
 * The [S1] citation chip used by the timeline and claims rows. When the cited
 * source still exists, a HoverCard previews it (title, kind, date, excerpt —
 * all of which are also on the page in the Evidence section, as the hover card
 * requires). Broken and recollection chips render as plain text.
 */
export function CiteChip({ sourceId, sources }: { sourceId: string; sources: Source[] }) {
  const label = cite(sourceId, sources);
  const s = sources.find((x) => x.id === sourceId);
  if (!s) return <span className="cite">{label}</span>;
  return (
    <HoverCard
      width={300}
      content={
        <div>
          <strong>
            [{s.ref}] {s.title}
          </strong>
          <p className="muted">
            {s.type}
            {s.date ? ` · ${s.date}` : ' · Date unknown'}
          </p>
          {s.text && <p>{s.text.length > 220 ? `${s.text.slice(0, 220)}…` : s.text}</p>}
        </div>
      }
    >
      <span className="cite" tabIndex={0}>
        {label}
      </span>
    </HoverCard>
  );
}