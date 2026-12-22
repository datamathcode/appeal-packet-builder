import type { Guide } from './types';
import { date } from './validate';

/**
 * Route guidance checked against the linked provider pages on 2026-12-20
 * (issue #1: 12/12 routes matched live official guidance). Data is frozen —
 * re-validation happens through the aging indicator, not silent edits.
 */
export const GUIDES: Record<string, Guide> = {
  claude: {
    url: 'https://support.claude.com/en/articles/8241253-safeguards-warnings-and-appeals',
    checked: '2026-12-20',
    routes: {
      banned: [
        'Account suspended or terminated',
        'Sign in with the affected account at claude.ai and use the appeal form shown there. The form requires sign-in.',
      ],
      organization: [
        'Organization on hold',
        'On the restricted account screen, select Request a review for the affected organization.',
      ],
      warning: [
        'Usage warning',
        'If you believe the warning was a mistake, the published guidance says to email usersafety@anthropic.com with relevant account details.',
      ],
      other: [
        'Login, subscription, or another issue',
        'Check Claude support guidance; a support issue is not automatically an account appeal.',
      ],
    },
  },
  gemini: {
    url: 'https://support.google.com/gemini/answer/18481641',
    checked: '2026-12-20',
    routes: {
      disabled: [
        'Gemini Apps account disabled',
        'Use the appeal option in the notification banner or the appeal link in the notification email.',
      ],
      response: [
        'Individual response blocked',
        'This may be response feedback rather than an account appeal. Check the message and Gemini Apps help.',
      ],
      other: [
        'Other restriction or login issue',
        'Check the exact notice and whether the restriction concerns Gemini Apps or your Google Account. No route is assumed.',
      ],
    },
  },
  openai: {
    url: 'https://help.openai.com/en/articles/10562188-openai-account-warnings-safety-suspensions-and-closures',
    checked: '2026-12-20',
    routes: {
      warning: [
        'Account warning',
        'Use the appeal link in the warning email. If unavailable, check the published appeal intake form.',
      ],
      temporary: [
        'Temporary safety suspension',
        'Use the appeal link in the suspension email; follow the specific notice for next steps.',
      ],
      closure: [
        'Permanent account closure',
        'Use the appeal link in the closure email. If unavailable, check the published account closure appeal form.',
      ],
      security: [
        'Security or verification restriction',
        'Follow the security or verification instructions in your notice; this is a different route from a safety suspension.',
      ],
      other: [
        'Login, billing, or other issue',
        'Check the exact notice and OpenAI support guidance. Do not assume this is a policy appeal.',
      ],
    },
  },
};

export const SERVICE_OPTIONS = [
  { value: '', label: 'Other / unknown' },
  { value: 'claude', label: 'Claude' },
  { value: 'gemini', label: 'Gemini Apps' },
  { value: 'openai', label: 'ChatGPT / OpenAI API' },
] as const;

export const SOURCE_TYPES = ['Platform notice', 'Correspondence', 'Screenshot', 'Other record'] as const;
export const DEFAULT_SOURCE_TYPE = 'Other record';

export const UNKNOWN_ROUTE_OPTIONS: Record<string, [string, string]> = {
  other: ['Unknown', 'Use the appeal path in your own notice. No provider route is selected.'],
};

export function routeOptionsFor(guideService: string): Record<string, [string, string]> {
  return GUIDES[guideService]?.routes ?? UNKNOWN_ROUTE_OPTIONS;
}

/**
 * Age of a checked date, in the reader's local calendar (the PR #19 fix:
 * local-midnight math, not UTC). Threshold: older than 180 days is stale.
 * `now` is injectable for fixed-clock tests.
 */
export function guideAge(checked: string, now: Date = new Date()): { age: string; stale: boolean } {
  if (!date(checked)) return { age: '', stale: false };
  const p = checked.split('-').map(Number);
  const days = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
      new Date(p[0], p[1] - 1, p[2]).getTime()) /
      86400000,
  );
  if (days < 0) return { age: '', stale: false };
  return {
    age:
      days === 0
        ? 'checked today'
        : days < 60
          ? `checked ${days} day${days === 1 ? '' : 's'} ago`
          : `checked ${Math.floor(days / 30)} months ago`,
    stale: days > 180,
  };
}