# Appeal Packet Builder

**Stage: prototype (`v0.1.0` released); MVP (`P0`) in progress.** The repository is mid-rebuild: the application is now a React app built entirely from [affectUI](https://www.affectui.com) Free components (issue #23); the previous single-file version was removed once the React app passed browser verification (its verification history is in [BROWSER_VERIFICATION.md](BROWSER_VERIFICATION.md)). The MVP is not complete — see [MVP_GATE.md](MVP_GATE.md).

The MVP scope includes decision-specific route guidance for Claude, Gemini Apps, and ChatGPT/OpenAI. The route table is linked to official instructions. MVP route testing uses published instructions and synthetic notices; volunteer notices can improve coverage after release.

Turn platform notices, correspondence, and dated events into a sourced timeline and an editable appeal packet. Designed for creators, small businesses, and advocacy groups dealing with an automated platform decision.

## What it does

- Records the decision, account reference, requested resolution, and known deadline.
- Keeps excerpts or descriptions of notices and correspondence in a numbered evidence index. Original files up to 750 KB (PDF, image, text, or email) attach to an evidence item; each is hashed with SHA-256, stored in the browser's IndexedDB, and re-embedded into JSON backups on export.
- Links timeline events to sources and flags recollections without documentary support.
- Gives evidence persistent citation IDs and lets users review claims against cited excerpts. Citation previews appear on hover.
- Offers a choice of AI-service decision types and links to the provider's published review guidance, while recording the route stated in the user's own notice. Guidance shows its checked date, its age, and an aging warning past 180 days.
- Records country or region, account type, prior appeal attempts, and the location of supporting excerpts in originals. Evidence can be marked as compared with the original; unverified items stay visible in the gaps list and packet.
- Generates an editable Markdown packet with a timeline, request, and evidence index.
- Saves the working draft in browser storage; exports Markdown and portable JSON. Every destructive or replacing action asks first, in a real dialog.

The app offers draft text from small `.txt` and `.eml` files. It does not extract PDF text, run OCR on images, verify the factual content of evidence, or send appeals. The user must review extracted text and manually describe PDFs and images. A checksum detects changes to a backed-up original during import; it does not prove the original is authentic.

See the [feature roadmap](ROADMAP.md) for planned evidence preservation, appeal tracking, and service-specific playbooks, including Claude, Gemini Apps, and ChatGPT/OpenAI.

## Getting started

The app is a static build — no account, server, or API key:

```bash
npm ci
npm run dev        # development server
# or
npm run build && npm run preview   # production build, served locally
```

Add case details, evidence, and events; then select **Generate from case**. Review and edit the packet before downloading it.

To make a backup, select **Export case .json**. **Import case .json** replaces the current browser draft after confirmation. Keep that JSON private: it contains pasted evidence, account details, and any attached original files in Base64 form. Downloaded packets contain case details and evidence metadata but do not embed the original attachments. Browser storage is specific to the browser profile and can be lost when site data is cleared. Original files are stored separately from case text: bytes live in IndexedDB and the case draft keeps text and file metadata; Export re-embeds original bytes, so backups stay self-contained. Each attached file is limited to 750 KB and the serialized case draft has a 2.5-million-character storage budget; export a backup before adding more evidence.

## Architecture and development

React 19 + Vite + TypeScript (strict). Every control is a literal [affectUI](https://www.affectui.com) Free (MIT) component installed from the official registry into `src/components/ui/` — 23 items, never edited or restyled from outside; branding happens only through the `--aui-*` token layer in `src/index.css`. The built app makes no network requests and ships no external scripts. Domain logic is pure and dependency-injected in `src/lib/`, so the hybrid-storage contract, citation rules, route table, and packet template are unit-tested without a DOM. Evidence and events use stable internal IDs; display citations such as `[S1]` are persistent and never reused after source removal.

| File | Purpose |
| --- | --- |
| `src/App.tsx` | State hub: case data, notice stack, the action surface |
| `src/sections/` | The seven sections, wired to affectUI components |
| `src/components/ui/` | Installed affectUI components (do not edit) |
| `src/components/ui/NOTICE.md` | Upstream MIT notice for the vendored affectUI components (© 2026 Florian Höller (adfects)) |
| `src/lib/` | Pure domain logic: storage flow, validation, guides, packet |
| `src/contrast.test.ts` | Palette contrast gate + token coverage |
| `CHANGELOG.md` | Release history |
| `ROADMAP.md` | MVP boundary and later stages |
| `MVP_GATE.md` | Release criteria and current verification status |
| `BROWSER_VERIFICATION.md` | Real-browser verification record (passes 1–22 = legacy app; passes 23–24 = React stack) |
| `CONTRIBUTING.md` | Contribution and safe notice-submission guide |
| `UI_RESEARCH.md` | UI library review and visual direction |
| `DESIGN.md` | Design ledger: direction, component map, tokens, decisions |
| `LICENSE` | MIT license |

Run the suite and the type-checked build:

```bash
npm ci
npm run build   # tsc -b && vite build
npm test        # 120 Vitest tests, including the contrast gate and the guidance-revalidation tool tests
```

CI runs the same three steps on pull requests and pushes to `main`. The legacy single-file app and its node suites were removed after the React rebuild passed browser verification (issue #23). `BROWSER_VERIFICATION.md` records the Chromium and Cua Space passes 1–22 against the legacy single-file app: keyboard reachability, attachment round trips, tamper and quota rejection, persistence, emulated mobile layout, and reduced motion, plus what remains untested (NVDA/VoiceOver speech output, physical devices, Safari; Firefox is partially covered and cannot render true 390/320 px viewports because of its ~500 px minimum window width). Browser verification of the React rebuild is recorded in passes 23–24 (pass 23: Cua Space, Chromium 156 — 69 checks plus 16 computed contrast pairs; pass 24: forced-colors, which found and led to the fix for invisible text-input focus rings, issue #27). Manually exercise add, edit, delete, import, export, packet generation, keyboard navigation, and mobile layout before a release. The contrast gate is not a screen-reader test.

## Contributing

We welcome decision notices and redacted screenshots from any platform to improve route coverage, as well as bug reports and focused pull requests. Read [CONTRIBUTING.md](CONTRIBUTING.md) before sharing examples. Public GitHub issues are visible to everyone: remove personal details, account identifiers, private content, and hidden screenshot metadata first. Do not upload unredacted originals or case backups.

## License

MIT. See [LICENSE](LICENSE).