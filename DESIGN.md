# Design record

Updated 2026-12-22. This file records the visual system, why it looks the way it does,
and what was deliberately rejected. It is a design ledger: change a token here first,
then in `src/index.css`.

## Direction

affectUI, exclusively. On 2026-12-22 David directed a full rebuild — "everything
exclusively affectUI, no exceptions" — of the app as a React 19 + Vite + TypeScript
application whose every control is a literal affectUI component installed from the
official registry. The Night Record era ends here, but its audited palette does not:
the dark values verified on 2026-12-22 now live in the `--aui-*` token layer that
brands the components (see Tokens). The look bar from the whole rebuild history still
applies: current, alive, calm — never a static web-2.0 form.

## Stack

- React 19.3 + Vite 8 + TypeScript 7 (strict), Vitest 5 + Testing Library.
- 23 affectUI **Free** (MIT) items, installed via the shadcn CLI with the
  `@affectui` registry alias (`npx shadcn@latest add @affectui/<item>`), classic style,
  one style for the whole app. Components live in `src/components/ui/` and are never
  edited or restyled from outside (skill rule); branding happens only through
  `--aui-*` tokens in `src/index.css`, and `<html class="dark">` activates each
  component's built-in dark styles.
- Zero runtime dependencies beyond React. Icons are inline SVG elements
  (`src/ui/icons.tsx`); no icon package, no CSS framework, no network at runtime.
- Domain logic is pure and dependency-injected (`src/lib/`), so every legacy storage
  behavior is unit-tested without a DOM (`src/lib/*.test.ts`, `src/test/idb-mock.ts`).

## Component map

| Region | affectUI items |
| --- | --- |
| Page texture | grid-background |
| Sections | card (+ CardHeader description carries the legacy muted notes) |
| Text input | text-field, text-area |
| Choice input | select, date-picker, checkbox |
| Actions | button (variants + loading), icon-button, dropdown-menu (row actions behind ⋯) |
| Confirmations | dialog (edit forms), alert-dialog (all destructive/replace confirms — `window.confirm` is gone) |
| Records | badge (status, counts), separator (row hairlines), empty-state |
| Feedback | notification-stack (replaces the legacy `#status` live region), hover-card (citation previews), tooltip |
| Raw control wrapping | form-field (the file picker: Button + hidden input + Badge) |
| Citations | app-level mono chips (`[S1]`), styled on tokens — the record language carried from Night Record |

## Tokens

Dark-only: the `:root` block in `src/index.css` **is** the dark palette. Values are the
audited 2026-12-22 set (0 WCAG fails at audit time), now expressed as `--aui-*`:

| Token | Value | Role |
| --- | --- | --- |
| `--bg` / `--sunken` | `#111113` / `#141417` | page canvas, sunken areas (app-level) |
| `--aui-surface` | `#19191b` | cards |
| `--aui-subtle` / `--aui-overlay` | `#26262a` | raised surfaces, popovers |
| `--aui-ink` | `#ededed` | primary text |
| `--aui-muted` / `--aui-placeholder` | `#a1a1a6` | secondary text, placeholders |
| `--aui-border` | `#2a2a2e` | decorative structure only |
| `--aui-border-strong` | `#6b6b75` | control borders (≥ 3:1 on bg/surface/sunken) |
| `--aui-primary` / `--aui-on-primary` | `#f4f4f5` / `#121213` | primary buttons |
| `--aui-focus` | `#7ab0ff` | focus ring |
| `--aui-info` / `-soft` | `#8ab4ff` / `#16243f` | info accent, citation-adjacent chips |
| `--aui-success` / `-soft` | `#5fc88a` / `#123020` | verified |
| `--aui-warning` / `-soft` | `#ffb35c` / `#3a2610` | pending, aging, gaps, warn boxes |
| `--aui-danger` / `-soft` | `#ff8a7a` / `#3b1c14` | destructive |
| `--aui-red` / `--aui-blue` | `#ff8a7a` / `#8ab4ff` | component aliases |
| radius / ease / shadows | affectUI default lineage | `--aui-radius*`, `--aui-ease`, `--aui-shadow-*` |

Contrast is enforced by `src/contrast.test.ts` (runs with the suite): 23 text pairs
≥ 4.5:1, 5 border/focus pairs ≥ 3:1, plus a coverage assertion that every `--aui-*`
token the installed components reference is defined — the palette cannot drift
silently. **Composite hover/state pairs** (Blancbot's PR #22 finding) are computed
inside component styles and cannot be resolved statically; they were verified as
computed styles in the browser pass (BROWSER_VERIFICATION.md, pass 23: 16/16 pairs,
all ≥ 4.5:1).

## Decisions

- **affectUI exclusivity.** Every control that has an affectUI item uses the literal
  installed item. No hand-built equivalents, no restyling items from outside, no
  Tailwind wrappers — branding only through tokens.
- **Free items only.** David's 2026-12-22 call: no Pro purchase, no `AFFECTUI_TOKEN`,
  no MCP server. Pro gaps are disclosed once (below) and covered with free
  assemblies. Pricing: https://www.affectui.com/pricing.
- **Dark-only.** One palette, no toggle; the token layer keeps a future light theme a
  value swap.
- **`window.confirm` and `prompt` are gone.** Every confirmation is an
  alert-dialog with the legacy question verbatim; edits open a real dialog form
  (the legacy app used three stacked `prompt()` calls).
- **One badge per row** (skill rule): the verification state carries the color;
  ref/type/date are quiet chips and text.
- **Row actions live behind one ⋯ dropdown-menu** (Edit / Download original /
  Remove-danger) — the affectUI pattern for actions on one thing.
- **The notice stack replaces the legacy status region**, with severity badges:
  success auto-dismiss, errors and partial failures persist until dismissed.
- **Motion stays as the items ship it** — reduced-motion support is built into every
  affectUI item; the app adds none of its own.

### Pro gaps, disclosed (free substitutes used)

| Pro item | Free substitute here |
| --- | --- |
| dropzone | form-field + Button + hidden input + Badge (Evidence file row) |
| toaster | notification-stack |
| data-table | card rows with separator hairlines |
| app-shell screens | assembled page (this app is one page) |
| stepper-form | not forced; the gaps list carries pre-submission review |
| command-menu | not needed at this size |

## Rejected

- **Night Record (2026-12-22):** the engineered dark record system — its palette is
  carried into the token layer, its chrome is replaced by affectUI items. Chosen by
  David from three built options; superseded by the exclusivity rebuild the same day.
- **Civic precision / the case file:** built, tested, rejected (see decision log).
- **Path A — single-file "Affect Console" (PR #22, branch `ui/affect-console`):**
  hand-built CSS on affectUI's design language. Closed unmerged as superseded by
  Path B. Blancbot's review findings (composite hover contrast, stale docs) were
  carried into issue #23 and are addressed here: the contrast gate covers token
  pairs statically and composites in the browser pass; the docs are rewritten.
- **Kobra free tier / BoardUI / beUI / Bencho:** license or fit issues — see
  UI_RESEARCH.md.
- **Stepper or progress sidebar:** the workflow is not strictly linear; numbered
  sections + hairlines carry the sequence (carried from the Night Record ledger).
- **Icon packages:** inline SVG keeps the dependency count at React alone.

## Verification

- 119 Vitest tests: the ported logic contract (route table, fixed-clock aging, validateFile, normalize/cite/gaps, packet template, the 23-scenario hybrid storage suite plus the failed-save and import round-trip paths from the PR #24 review), the app boot test (seven sections, legacy copy, gaps, empty states, packet accessible name, notification live region), the contrast gate above, and the guidance-revalidation tool tests (table parsing, comparison findings, fingerprint stability and sensitivity, link destinations, fetch-error path). `tsc -b` + `vite build` green. CI runs install → build → test on PRs and pushes. The vendored components carry their upstream MIT notice — © 2026 Florian Höller (adfects), per the flohoeller/affectui LICENSE — in `src/components/ui/NOTICE.md`.
- Passes 1–22 in BROWSER_VERIFICATION.md verified the **legacy single-file app**
  (removed with the issue #23 acceptance once the React app passed browser
  verification). They are not evidence for this stack. **Pass 23** verified the
  React app in a real browser — 69 checks plus 16 computed hover/state contrast
  pairs: IndexedDB round trips, tamper/quota rejection, layout at 320/390/768 px,
  keyboard walk, reduced motion, hover-card and date-picker surfaces (PR #26).
  **Pass 24** verified forced-colors behavior — it found keyboard focus invisible
  on text inputs in high-contrast mode and the app-level fix restores rings on
  14/14 Tab stops (issue #27).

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
- **2026-12-22:** Path A — the audited palette re-expressed as affectUI's design
  language inside the single file, with a 30-pair contrast gate (branch
  `ui/affect-console`, PR #22). Reviewed CHANGES_REQUESTED (composite hover pair),
  closed unmerged as superseded.
- **2026-12-22:** Path B — David: "I want everything to be exclusively affectUI, no
  exceptions… break the contract if necessary." React 19 + Vite + TS rebuild on 23
  installed affectUI Free items (issue #23, branch `feat/affectui-react`); the
  offline/single-file contract is lifted, the legacy app moves to `legacy/`, and the
  audited palette becomes the `--aui-*` token layer. Free-only confirmed the same
  day: no Pro, no token, no MCP.