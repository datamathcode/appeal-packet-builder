# Design record

Updated 2026-12-22. This file records the visual system, why it looks the way it does,
and what was deliberately rejected. It is a design ledger: change a token here first,
then in the CSS.

## Direction

Night Record. An engineered dark record system: the app reads as a case record at
night — layered slate surfaces, hairline structure, monospace as the record language
(section numbers, citation chips, packet editor), and one blue reserved for the record
system (links, primary actions, focus, category chips). The tool serves a person under
stress preparing an appeal; the design's job is to be calm, legible, and focused, never
to decorate. Chosen by David on 2026-12-22 from three built and tested options (civic
precision, Night Record, the case file); see the decision log.

## Reference lock

The rebuild was directed to pull from ten free design resources. What each contributed:

| Resource | What it anchored here |
| --- | --- |
| emil-design-eng (Kowalski) | Motion rules: named-property transitions on a custom ease-out curve (`cubic-bezier(0.23,1,0.32,1)`), `:active` scale 0.97, `@starting-style` entrances from `translateY(4px)` + opacity, never `transition: all`, never `scale(0)`, no animation on keyboard-initiated actions |
| libraries.dev skill | Considered and recorded as not applicable: its nine effect libraries are React packages; this app is dependency-free vanilla HTML and must stay so (offline audit). Its "design systems are code" framing still informed the token-first CSS |
| frontend-design (Anthropic) | Anti-slop rules: no eyebrow, no badge, no cream+serif cluster, no identical-card kit, no decorative numbering (the numbers are a true sequence); subject grounding — the record/case language comes from what the tool actually is |
| taste-skill | One dominant idea (the record system), everything else quiet; "taste is trained"; no decorative rules, marks, or invented chrome |
| impeccable | Detector discipline applied: no status-chip soup (four semantic chip states, each carrying text), no side-tab borders, no cards-in-cards, no pulsing dots; findings verified, not vibes |
| design-system-patterns (Wshobson) | Primitive → semantic token hierarchy in `:root`; component states as classes (`.tag-pending`, `.tag-verified`, `.tag-warn`); theming architecture — a future light theme is a token swap, not a rewrite |
| better-interface (Krehel) | Accessibility triggers: visible focus ring on every control, contrast floor, meaning never by color alone, destructive actions get distinct treatment (outlined danger button) |
| ui-research (Kowalski) | Research before design: conventions checked against real products (Carbon, Linear, GitHub dark) before any CSS was written; three options were built and tested rather than one guessed |
| adapt (pbakaus) | Responsive rules: `pointer: coarse` touch targets, safe-area insets, `viewport-fit=cover`, no horizontal overflow at 320 px, native widgets stay native |
| interaction-design (Wshobson) | Timing scale: press feedback 100–160 ms, transitions under the 300 ms cap, reduced motion honored |

Primary references outside the ten: Carbon Design System's dark theme (layered gray
surfaces, a single interactive blue, high-craft detail) and Linear (restraint: one
accent, quiet hierarchy, no decorative chrome).

## Tokens

All text pairs verified ≥ 4.5:1 (WCAG AA); control borders ≥ 3:1. Exact ratios
re-audited on the Night Record head, 2026-12-22.

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--bg` | `#15181d` | Page canvas (blue-slate, not near-black) | — |
| `--surface` | `#1c2026` | Cards, secondary buttons, file-input button | — |
| `--sunken` | `#1a1e24` | Inputs, packet editor | — |
| `--surf2` | `#232830` | Chips | — |
| `--hairline` | `#343a43` | Decorative structure rules | — (decorative) |
| `--text` | `#e9ecef` | Primary text | 15.0:1 on `--bg`; 14.1:1 on `--sunken` |
| `--muted` | `#a8b0ba` | Secondary text, placeholders | 8.1:1 on `--bg`; 7.6:1 on `--sunken` |
| `--line` | `#666f7b` | Control borders | 3.5:1 / 3.2:1 / 3.3:1 on bg / surface / sunken |
| `--accent` | `#6ba3ff` | Links, primary buttons, focus chips | 7.0:1 (`--on-accent` text on it); 7.0:1 as link on `--bg`; 5.9:1 on `--surf2` |
| `--accent-hover` | `#8db8ff` | Hover state | 8.8:1 on `--bg` |
| `--on-accent` | `#15181d` | Text on accent | — (paired above) |
| `--green` / `--green-surface` | `#7dd3a0` / `#1d3327` | Verified chip; `#status` feedback | 7.5:1 |
| `--amber` / `--amber-surface` | `#e8c476` / `#33290f` | Warnings, `MISSING SOURCE`, advisory box | 8.6:1 |
| `--red` / `--red-surface` | `#f28b82` / `#2a1a1a` | Destructive actions | 7.5:1 on `--bg`; 7.0:1 on `--red-surface` |
| `--focus` | `#8ab4f8` | Focus ring (3px solid, offset 2px) | 8.4:1 against `--bg` (≥ 3:1 required) |

## Decisions

- **Dark is the P0 theme, not a toggle.** David chose Night Record from three built
  options. The semantic token layer keeps a future light theme a token swap
  (design-system-patterns), so the choice is not a dead end.
- **Blue is reserved for the record system.** Links, primary actions, focus, and
  category chips. State colors (green, amber, red) never double as decoration, and
  chip text always carries the meaning — color never alone.
- **Monospace is the record language,** carried over from the civic rebuild: section
  numbers, citation chips (`[S1]`), and the packet editor share `ui-monospace`.
  Section numbers are muted, not accent: static markers must not compete with
  interactive elements.
- **The canvas is blue-slate `#15181d`, not near-black.** `#0B0B0B`/`#111` tints are a
  flagged template default; layered surfaces (`--surface`, `--sunken`, `--surf2`)
  carry hierarchy instead of shadows-as-elevation.
- **Hairline rules carry structure.** No cards-in-cards, no side-tab accents, no
  gradient washes.
- **Native widgets stay native.** Date inputs and file pickers use platform rendering
  (adapt: platform-first, zero dependencies). The file input's button is styled via
  `::file-selector-button`; browsers without the pseudo-element degrade gracefully.
- **Motion is feedback, not decoration.** 160 ms ease-out on hover and press,
  `@starting-style` entrance on list items, `::selection` restyled to the accent (an
  unseen detail), everything off under `prefers-reduced-motion: reduce` (verified:
  transitions compute to 0s).
- **Webfonts and icon sets remain forbidden** by the offline, dependency-free contract
  (`tests/static-audit.cjs` asserts no remote assets). System stacks only
  (`ui-sans-serif` / `ui-monospace`, confirmed in computed styles).

## Rejected

- **Civic precision (white document):** built, tested, and merged (PR #10 `3fd3daf`,
  comment fix #11 `768b703`), then superseded by David's choice of Night Record. Kept
  in git history; its ledger content is preserved in the decision log below.
- **The case file (manila folder tabs + exhibit stamps):** built and tested; rejected —
  the highest costume risk for a tool used under stress. Vision review flagged the
  folder tabs as decorative even after strengthening them.
- **Carbon's exact gray ramp (`#161616` family):** too close to the flagged near-black
  defaults; shifted to blue-slate with layered surfaces.
- **A single acid-green or vermilion accent on dark:** a flagged AI-slop combination;
  the calm blue `#6ba3ff` replaced it.
- **Light-theme toggle in P0:** scope. The token layer is ready for it.
- **libraries.dev effect libraries:** dependency violation (React packages) in a
  single-file vanilla app.
- **Stepper or progress sidebar:** the workflow is not strictly linear — evidence,
  timeline, and claims are independent — and a sidebar rail fights the single-file
  offline constraint and mobile stacking. The numbered sections plus hairlines carry
  the sequence.

## Verification

- Three Node suites pass on the Night Record head (static audit: 28 form controls,
  labels, offline assets; smoke; attachments), as they did for all three options
  before selection.
- Chromium pass 20 (BROWSER_VERIFICATION.md): canvas computes `rgb(21, 24, 29)`;
  keyboard `:focus-visible` ring (3px solid `rgb(138, 180, 248)`) confirmed with real
  Tab presses; category, pending, and verified chips render in their audited colors;
  packet editor computes `rgb(26, 30, 36)` with `rgb(233, 236, 239)` text; toolbar
  actions on one row at 1280 px; no horizontal overflow at 320/390/768 px; emulated
  reduced motion computes transitions to 0s.
- Screenshots of all three options were reviewed at 1280 and 390 px; the case-file
  option's tab strengthening and the Night Record vision review ("professional… does
  not look like a broken dark mode") are recorded in the session log.

## Decision log

- **2026-12-20:** casework-desk direction (warm paper, deep ink, restrained teal,
  serif display face). Superseded.
- **2026-12-22:** civic-precision rebuild directed from ten free design resources
  (PR #10 `3fd3daf`, comment fix #11 `768b703`): continuous white document, structural
  rules, monospace record markers, semantic chip states, WCAG-audited palette.
  Superseded same day.
- **2026-12-22:** three built and tested options presented for David's choice —
  A civic precision, B Night Record, C the case file. David chose B. Night Record
  applied on branch `ui/night-record`.