# Design record

Updated 2026-12-22 (affectUI pivot). This file records the visual system, why it looks
the way it does, and what was deliberately rejected. It is a design ledger: change a
token here first, then in the CSS.

## Direction

**Affect console** — an affectUI-sourced refresh of the record system. David,
2026-12-22: "I don't want a static old Web 2.0 look" … "I want it to feel current,
alive and new." The app reads as a modern product console: a deep neutral tray with
elevated cards on it, soft-tone pill badges carrying the record states, a light
gradient primary action with edge light, a sticky blurred header, a faint drifting
grid texture, and motion as entrance and feedback. The record system's identity
survives the pivot: monospace record language (section numbers, citation chips,
packet editor), semantic chip states that carry text, numbered sections, and a calm
hierarchy for a person working under stress.

Chosen by David on 2026-12-22 as **Path A** after the trade-offs were presented:
affectUI components are React 19 `.tsx` files, so literal adoption (Path B) would
break the offline single-file contract, rewrite all three suites, and reset the
verification history; Path C kept Night Record. Path A adapts the design language
only — no affectUI code, no dependencies, no Pro items.

## Reference lock — affectUI pivot (2026-12-22)

Design reference only. Free MIT items; no Pro purchase and no MCP spend — the same
line as the Refero decision.

| Resource | What it anchored here |
| --- | --- |
| affectUI theming docs | Token architecture (shared variables feeding components); radius scale (controls 10px, small parts 7px, cards 16px); `--aui-ease` `cubic-bezier(0.22,1,0.36,1)`; the dark-mode token pattern |
| affectUI Badge (free) | Soft-tone pill badges: tone background + matching text, leading dot, live pulse for a waiting state, the dark tone set (info `#16243f`, success `#123020`, warning `#3a2610`, neutral `#26262a`), tabular numerals |
| affectUI Button (free) | Dark-mode primary: light gradient with an edge-lit border and near-black text; secondary surface + border; destructive soft red fill; `:active` scale 0.97; focus-visible ring; 160 ms transitions |
| affectUI Card (free) | Tray/surface elevation model; layered shadows; the forced-colors border fallback; only interactive surfaces lift |
| affectUI accessibility docs | `:focus-visible` rings, aria-live status, every animation gated by `prefers-reduced-motion` |
| affectUI Grid Background (free) | The faint drifting grid texture, translated to CSS repeating-linear-gradient |

The earlier civic-rebuild reference lock (ten free resources: emil-design-eng,
frontend-design, taste-skill, impeccable, design-system-patterns, better-interface,
ui-research, adapt, interaction-design, libraries.dev recorded as not applicable) and
the Night Record primary references (Carbon dark theme, Linear restraint) remain in
force as history; their full table is preserved in git history at the Night Record
head.

## Tokens

All text pairs ≥ 4.5:1 (WCAG AA); control borders and the focus ring ≥ 3:1. Ratios
computed 2026-12-22 and enforced on every PR by `tests/contrast.cjs` (CI gate).

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--bg` | `#111113` | Page tray (affectUI dark) | — |
| `--surface` | `#19191b` | Cards, secondary buttons | — |
| `--sunken` | `#141417` | Inputs, packet editor | — |
| `--surf2` | `#26262a` | Hover washes, neutral chips | — |
| `--hairline` | `#2a2a2e` | Decorative structure rules | — (decorative) |
| `--line` | `#6b6b75` | Control borders | 3.58:1 bg / 3.33:1 surface / 3.49:1 sunken |
| `--line-hover` | `#8b8b95` | Control borders on hover | 5.59:1 bg / 5.20:1 surface / 5.45:1 sunken |
| `--text` | `#ededed` | Primary text | 16.11:1 bg / 15.00:1 surface / 15.70:1 sunken |
| `--muted` | `#a1a1a6` | Secondary text, placeholders, pending chips | 7.33:1 bg / 6.82:1 surface / 7.15:1 sunken / 5.86:1 surf2 |
| `--faint` | `#8b8b92` | Section numbers, meta lines | 5.57:1 bg / 5.19:1 surface |
| `--accent` | `#8ab4ff` | Links, category/citation chips | 9.03:1 bg / 8.40:1 surface |
| `--accent-hover` | `#a8c6ff` | Hover state | 10.95:1 bg |
| `--on-accent` | `#121213` | Primary-button text, selection | 17.03:1 grad-top / 14.76:1 grad-bottom / 8.96:1 on accent |
| `--grad-top` / `--grad-bottom` | `#f4f4f5` / `#e4e4e7` | Primary-button gradient | — (paired above) |
| `--green` / `--green-surface` | `#5fc88a` / `#123020` | Verified chip; `#status` feedback | 9.08:1 bg / 6.88:1 chip |
| `--amber` / `--amber-surface` | `#ffb35c` / `#3a2610` | Warnings, aging, advisory box | 10.65:1 bg / 8.09:1 chip |
| `--red` / `--red-surface` | `#ff8a7a` / `#3b1c14` | Destructive actions | 8.23:1 bg / 6.73:1 chip |
| `--info` / `--info-surface` | `#8ab4ff` / `#16243f` | Category + citation chips | 7.40:1 chip |
| `--focus` | `#7ab0ff` | Focus ring (3px solid, offset 2px) | 8.52:1 bg / 7.93:1 surface (≥ 3:1 required) |
| `--ease` | `cubic-bezier(0.22,1,0.36,1)` | affectUI `--aui-ease` | — |

## Decisions

- **Cards on a tray, not a flat document.** David's pivot replaced Night Record's
  hairline-separated flat flow with elevated affectUI-style cards (surface on tray,
  layered shadows, 16px radius) and a staggered load entrance.
- **The primary action is the brightest thing on the page.** affectUI's dark-mode
  primary: a light gradient with edge light and near-black text (14.8–17:1). Blue
  stays reserved for links, chips, and focus adjacency.
- **Pulse is state-bearing or absent.** The earlier ledger rejected pulsing dots as
  decoration; affectUI's badge language pulses a genuinely waiting state — only
  "Not yet verified" pulses. Meaning survives; decoration does not return.
- **Control borders keep the repo's 3:1 tier.** affectUI's dark hairline (`#2a2a2e`)
  measures ≈1.3:1 and fails the gate; controls use `--line #6b6b75` (3.3–3.6:1) and
  decorative rules keep `#2a2a2e`. Where the source library and the repo gate
  disagree, the gate wins.
- **`color-scheme: dark`.** Native widgets (date pickers, select arrows, scrollbars,
  checkboxes) render dark without custom drawing; the offline contract stays intact.
- **Monospace is still the record language** — section numbers, citation chips
  (`[S1]`), and the packet editor. Section numbers stay quiet (faint, not accent).
- **Motion is entrance and feedback.** Staggered card entrance, row blur-in
  (`@starting-style`), hover washes, notice entrance, 160 ms hover/press, active
  scale 0.97, and a 90 s grid drift — everything off under
  `prefers-reduced-motion`; forced-colors keeps card, button, and chip edges.
- **Texture sits beneath content.** The drifting grid lives at z-index 0 behind the
  opaque card stack; it never touches text contrast.
- **Webfonts and icon sets remain forbidden** by the offline, dependency-free
  contract (`tests/static-audit.cjs` asserts no remote assets). System stacks only.

## Rejected

- **Literal affectUI adoption (React rewrite):** presented 2026-12-22 as Path B —
  it breaks the offline single-file contract, rewrites all three suites, and resets
  the verification history. David confirmed Path A.
- **affectUI's exact control hairlines (`#2a2a2e`):** fails the repo's ≥3:1
  control-border gate (≈1.3:1).
- **Night Record's flat hairline document:** superseded by David's 2026-12-22 pivot
  ("static old Web 2.0 look"); preserved in git history.
- Earlier rejections stand as recorded in the Night Record ledger: civic precision
  as the final look, the case file, Carbon's exact grays, a single acid accent, the
  light-theme toggle in P0, libraries.dev effect libraries (dependency violation),
  and the stepper/progress sidebar.

## Verification

- Four Node suites pass on the redesign head: static audit (28 form controls,
  labels, offline assets, reduced-motion block), smoke, attachments, and the new
  **contrast audit** (22 text pairs ≥ 4.5:1; 8 ring/border pairs ≥ 3:1), wired into
  CI as a fourth step.
- Browser verification of the new system — card stack and sticky header at
  320–1280 px, motion states, emulated reduced motion, forced colors, chip pulses —
  is scheduled as **pass 23** in a throwaway Cua Space and will be recorded in
  BROWSER_VERIFICATION.md when run.
- Night Record's pass-20 evidence (BROWSER_VERIFICATION.md) covers the superseded
  system and stays as history.

## Decision log

- **2026-12-20:** casework-desk direction (warm paper, deep ink, restrained teal,
  serif display face). Superseded.
- **2026-12-22:** civic-precision rebuild directed from ten free design resources
  (PR #10 `3fd3daf`, comment fix #11 `768b703`): continuous white document,
  structural rules, monospace record markers, semantic chip states, WCAG-audited
  palette. Superseded same day.
- **2026-12-22:** three built and tested options presented for David's choice —
  A civic precision, B Night Record, C the case file. David chose B. Night Record
  applied on branch `ui/night-record`.
- **2026-12-22 (later):** David pivoted the design source to affectUI — "I don't
  want a static old Web 2.0 look"; "I want it to feel current, alive and new."
  Trade-offs presented (A vanilla adaptation / B React rewrite / C keep Night
  Record); David confirmed **Path A**. Affect Console applied: new token layer,
  card stack, badge language, gradient primary, motion layer, and the contrast
  gate.