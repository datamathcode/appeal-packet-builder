# Design record

Updated 2026-12-22. This file records the visual system, why it looks the way it does,
and what was deliberately rejected. It is a design ledger: change a token here first,
then in the CSS.

## Direction

Civic precision. The page is a case document, not a card dashboard: one continuous
white sheet, structural rules between numbered sections, monospace as the record
language (section numbers, citation chips, packet editor), and one accent blue used
only for things that act or cite. The tool serves a person under stress preparing an
appeal; the design's job is to be calm, legible, and trustworthy, never to decorate.

## Reference lock

The rebuild was directed to pull from ten free design resources. What each contributed:

| Resource | What it anchored here |
| --- | --- |
| emil-design-eng (Kowalski) | Motion rules: named-property transitions on a custom ease-out curve, `:active` scale 0.97, no hover lift on frequent controls, `@starting-style` entrances, reduced-motion kill switch |
| libraries.dev skill | Skill-install mechanics and the "design systems are code" framing; token-first CSS |
| frontend-design (Anthropic) | Anti-slop rules: no cream canvas, no serif display face, no eyebrow labels, no badges, no side-tab borders; numbered sections only because the workflow is a true sequence; every written element does one job |
| taste-skill | Restraint bar: when in doubt, remove; details must earn their place |
| impeccable | Detector discipline: findings are specific and verified, not vibes; this repo's visual checks follow the same pattern |
| design-system-patterns (Wshobson) | Token hierarchy: semantic tokens (`--ink`, `--accent`, `--line-strong`) above raw values; component states as classes (`.tag-pending`, `.tag-verified`, `.tag-warn`) |
| better-interface (Krehel) | Accessibility triggers: visible focus, no color-only state, distinct destructive treatment; the chip-vs-button affordance confusion raised in visual review was fixed |
| ui-research (Kowalski) | Research before design: the current UI was screenshotted and critiqued before any CSS was written |
| adapt (pbakaus) | Responsive rules: `pointer: coarse` touch targets, safe-area insets, content-driven breakpoints, no hover dependence |
| interaction-design (Wshobson) | Timing: 150–160 ms feedback transitions, under the 300 ms cap |

## Tokens

All text pairs verified ≥ 4.5:1 (WCAG AA); control borders ≥ 3:1. Audited 2026-12-22.

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--ink` | `#1b1f23` | Primary text | 16.6:1 on white |
| `--ink-soft` | `#3d454d` | Body content | 10.9:1 |
| `--muted` | `#4a5560` | Helper text | 7.6:1 |
| `--accent` | `#005ea2` | Links, citation chips, primary actions | 6.7:1 (white on it) |
| `--accent-hover` | `#1a4480` | Hover state | 9.6:1 |
| `--line-strong` | `#767d85` | Control borders | 4.2:1 on white |
| `--line-hover` | `#565c65` | Control border hover | 6.7:1 |
| `--danger` | `#b50909` | Destructive actions | 7.0:1 |
| `--status` | `#1a6445` | `#status` feedback | 7.1:1 |
| warn text / surface | `#5c4a00` / `#fdf4dc` | Advisory boxes | 7.9:1 |
| chip verified | `#0a6b3f` / `#dcebe2` | Verified status chip | 5.3:1 |
| chip pending | `#4a5560` / `#eef0f2` | Pending status chip | 6.7:1 |

## Decisions

- **Monospace is the record language.** Section numbers, citation chips (`[S1]`), and
  the packet editor share `ui-monospace`. Numbers are ink, not accent: static markers
  must not compete with interactive elements.
- **Chip semantics.** Blue = category or citation. Gray = pending status.
  Green = verified. Amber = integrity warning (`MISSING SOURCE`). Text always carries
  the meaning; color never does alone.
- **One advisory color.** Amber is reserved for notices that constrain the user
  (route guidance, stale packet, review disclaimer). Purely procedural guidance keeps
  the same box because in an appeal context, procedure is caution.
- **Native widgets stay native.** Date inputs and file pickers use platform rendering
  (adapt: platform-first, zero dependencies). The file input's button is styled via
  `::file-selector-button`; browsers without the pseudo-element degrade gracefully.
- **Light only for P0.** Dark theming is out of scope; the token layer is ready for it.
- **Motion is feedback, not decoration.** 150–160 ms ease-out on hover and press,
  `@starting-style` entrance on list items, everything off under
  `prefers-reduced-motion: reduce` (verified: transitions compute to 0s).

## Rejected

- **Stepper or progress sidebar** (suggested in visual review): the workflow is not
  strictly linear — evidence, timeline, and claims are independent — and a sidebar
  rail fights the single-file offline constraint and mobile stacking. The numbered
  sections plus rules carry the sequence.
- **Pale-blue info box for route guidance**: it would need a left-border accent (a
  slop pattern) or a blue border competing with the accent language. Amber stays.
- **Webfonts and icon sets**: forbidden by the offline, dependency-free contract
  (`tests/static-audit.cjs` asserts no remote assets). System stacks only.
- **Serif display face, cream canvas, eyebrow label, "Private browser draft" badge,
  gold rule**: markers of the previous design; each is on the anti-slop list.
- **Dark mode in P0**: scope.

## Verification

- Three Node suites pass on the rebuild head (static audit: 28 form controls, labels,
  offline assets; smoke; attachments).
- Chromium: keyboard `:focus-visible` ring (3px solid ink, offset 2px) confirmed with
  real Tab presses; no horizontal overflow at 320/390 px; toolbar actions on one row
  at 1280 px; status chips aligned with adjacent buttons within 0.2 px; emulated
  reduced motion computes transitions to 0s. See BROWSER_VERIFICATION.md pass 19.
- Screenshots reviewed at 1280 and 390 px across two review rounds; the rounds
  produced the chip-state classes, the toolbar row fix, and the optical alignment
  fix recorded above.