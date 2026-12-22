import { GUIDES } from './guides';
import { cite, sortEvents } from './case-store';
import type { CaseData } from './types';

/**
 * The appeal packet generator — byte-identical output to the legacy app
 * (verified against the legacy smoke suite's regexes). Pure: no state, no DOM.
 */
export function generatePacket(data: CaseData): string {
  const ev = sortEvents(data.events);
  const lines = [
    '# Appeal packet',
    '',
    '## Case',
    `Platform: ${data.platform || '[add platform]'}`,
    `Account or case reference: ${data.account || '[add reference]'}`,
    `Appeal deadline: ${data.deadline || '[confirm deadline]'}`,
    `Notice date: ${data.noticeDate || '[confirm notice date]'}`,
    `Country or region: ${data.region || '[confirm]'}`,
    `Account type: ${data.accountType || '[confirm]'}`,
    `Earlier appeals: ${data.priorAppeals || '[confirm]'}`,
    `Guide selection: ${GUIDES[data.guideService]?.routes[data.guideDecision]?.[0] || 'Other / unknown'}`,
    `Provider guidance: ${GUIDES[data.guideService]?.url || '[none selected]'}`,
    `Route stated in notice: ${data.noticeRoute || '[check original notice]'}`,
    '',
    '## Decision being appealed',
    data.decision || '[describe the decision]',
    '',
    '## Timeline',
    ...(ev.length
      ? ev.map(e => `- ${e.date || 'Date unknown'}: ${e.text} ${cite(e.sourceId, data.sources)}`)
      : ['[Add dated events and link evidence.]']),
    '',
    '## Claims for review',
    ...(data.claims.length
      ? data.claims.map(
          c =>
            `- ${c.text} ${cite(c.sourceId, data.sources)}${
              c.quote
                ? ` — exact excerpt: “${c.quote}”${c.location ? ` (${c.location})` : ''}`
                : ' — interpretation or excerpt not supplied'
            }`,
        )
      : ['[Add reviewed claims and supporting evidence.]']),
    '',
    '## Why I request review',
    '[Explain the specific error, missing context, or corrective action. Distinguish facts from interpretation.]',
    '',
    '## Requested resolution',
    data.request || '[state the action requested]',
    '',
    '## Evidence index',
    ...(data.sources.length
      ? data.sources.map(
          s =>
            `${cite(s.id, data.sources)} ${s.title} (${s.type}; ${s.date || 'date unknown'})\n${s.text}\n` +
            `Verification: ${s.verified ? 'compared with original by user' : 'NOT YET VERIFIED'}` +
            `${s.location ? `\nOriginal location: ${s.location}` : ''}` +
            `${s.file ? `\nOriginal: ${s.file.name}; SHA-256 ${s.file.sha256}; attach this file separately.` : ''}`,
        )
      : ['[Add source records.]']),
    '',
    '## Before sending',
    '[Confirm recipient, applicable appeal procedure, deadline, accuracy, and attachments.]',
  ];
  return lines.join('\n');
}