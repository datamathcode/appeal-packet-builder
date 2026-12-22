import { describe, expect, it } from 'vitest';
import {
  GUIDES,
  SERVICE_OPTIONS,
  SOURCE_TYPES,
  UNKNOWN_ROUTE_OPTIONS,
  guideAge,
  routeOptionsFor,
} from './guides';

// Fixed-clock fixtures from the legacy smoke suite (Blancbot review, PR #19).
// TZ is pinned to America/New_York in vite.config.ts.
const NOW_LOCAL_EVENING = new Date('2026-12-21T04:30:00Z'); // Dec 20, 23:30 in New York
const NOW_TWO_DAYS = new Date('2026-12-22T17:00:00Z');
const NOW_DAY_180 = new Date('2027-06-18T16:00:00Z');
const NOW_DAY_181 = new Date('2027-06-19T16:00:00Z');

describe('GUIDES route data (issue #1: 12/12 routes matched live guidance 2026-12-20)', () => {
  const routeExpectations: [string, string, string][] = [
    ['claude', 'banned', 'appeal form'],
    ['claude', 'organization', 'Request a review'],
    ['claude', 'warning', 'usersafety@anthropic.com'],
    ['claude', 'other', 'support guidance'],
    ['gemini', 'disabled', 'notification banner'],
    ['gemini', 'response', 'response feedback'],
    ['gemini', 'other', 'No route is assumed'],
    ['openai', 'warning', 'warning email'],
    ['openai', 'temporary', 'suspension email'],
    ['openai', 'closure', 'closure email'],
    ['openai', 'security', 'different route'],
    ['openai', 'other', 'support guidance'],
  ];

  it.each(routeExpectations)('%s/%s guidance names the expected path', (service, decision, expected) => {
    const route = GUIDES[service]?.routes[decision];
    expect(route, `${service}/${decision} must exist`).toBeTruthy();
    expect(route![1]).toContain(expected);
  });

  it('every route carries a non-empty label and guidance', () => {
    for (const guide of Object.values(GUIDES)) {
      for (const [key, route] of Object.entries(guide.routes)) {
        expect(route[0].length, `${key} label`).toBeGreaterThan(0);
        expect(route[1].length, `${key} guidance`).toBeGreaterThan(0);
      }
    }
  });

  it('every guide shows a data-driven checked date', () => {
    for (const guide of Object.values(GUIDES)) {
      expect(guide.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('routes only reference official provider help domains', () => {
    expect(GUIDES.claude.url).toMatch(/^https:\/\/support\.claude\.com\//);
    expect(GUIDES.gemini.url).toMatch(/^https:\/\/support\.google\.com\//);
    expect(GUIDES.openai.url).toMatch(/^https:\/\/help\.openai\.com\//);
  });
});

describe('routeOptionsFor', () => {
  it('falls back to the unknown route for unknown services', () => {
    expect(routeOptionsFor('')).toEqual(UNKNOWN_ROUTE_OPTIONS);
    expect(routeOptionsFor('nope')).toEqual(UNKNOWN_ROUTE_OPTIONS);
  });

  it('returns the guide routes for known services', () => {
    expect(routeOptionsFor('claude')).toEqual(GUIDES.claude.routes);
    expect(Object.keys(routeOptionsFor('gemini'))).toEqual(['disabled', 'response', 'other']);
  });
});

describe('guideAge (fixed clock, local-calendar math — the PR #19 fix)', () => {
  it('runs in the pinned timezone', () => {
    expect(new Date(2026, 11, 21).getTimezoneOffset()).toBe(300);
  });

  it('says "checked today" late in the local day', () => {
    expect(guideAge('2026-12-20', NOW_LOCAL_EVENING)).toEqual({ age: 'checked today', stale: false });
  });

  it('counts days', () => {
    expect(guideAge('2026-12-20', NOW_TWO_DAYS)).toEqual({ age: 'checked 2 days ago', stale: false });
  });

  it('uses one day for a single day', () => {
    expect(guideAge('2026-12-20', new Date('2026-12-21T17:00:00Z')).age).toBe('checked 1 day ago');
  });

  it('switches to months past 60 days', () => {
    expect(guideAge('2026-12-20', NOW_DAY_180)).toEqual({ age: 'checked 6 months ago', stale: false });
  });

  it('day 180 must not warn (threshold is older than 180 days)', () => {
    expect(guideAge('2026-12-20', NOW_DAY_180).stale).toBe(false);
  });

  it('day 181 must show the aging warning', () => {
    expect(guideAge('2026-12-20', NOW_DAY_181).stale).toBe(true);
  });

  it('renders nothing for future or invalid dates', () => {
    expect(guideAge('2027-01-01', NOW_LOCAL_EVENING)).toEqual({ age: '', stale: false });
    expect(guideAge('not-a-date', NOW_LOCAL_EVENING)).toEqual({ age: '', stale: false });
    expect(guideAge('', NOW_LOCAL_EVENING)).toEqual({ age: '', stale: false });
  });
});

describe('select options', () => {
  it('service select carries the unknown option first', () => {
    expect(SERVICE_OPTIONS[0]).toEqual({ value: '', label: 'Other / unknown' });
    expect(SERVICE_OPTIONS.map(o => o.value)).toEqual(['', 'claude', 'gemini', 'openai']);
  });

  it('source types include the import default', () => {
    expect(SOURCE_TYPES).toContain('Other record');
  });
});