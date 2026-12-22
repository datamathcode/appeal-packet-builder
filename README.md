# Appeal Packet Builder

**Stage: prototype (`v0.1.0` released); MVP (`P0`) in progress.** The current main branch includes early MVP work and is not a completed MVP.

The MVP scope includes decision-specific route guidance for Claude, Gemini Apps, and ChatGPT/OpenAI. The current main branch offers an initial guide linked to official instructions. MVP route testing uses published instructions and synthetic notices; volunteer notices can improve coverage after release.

Turn platform notices, correspondence, and dated events into a sourced timeline and an editable appeal packet. Designed for creators, small businesses, and advocacy groups dealing with an automated platform decision.

## What it does

- Records the decision, account reference, requested resolution, and known deadline.
- Keeps excerpts or descriptions of notices and correspondence in a numbered evidence index. The current main branch can attach a local PDF, image, text, or email original up to 750 KB to an evidence item, record its SHA-256, and include its bytes in the JSON backup.
- Links timeline events to sources and flags recollections without documentary support.
- Gives evidence persistent citation IDs and lets users review claims against cited excerpts on the current main branch.
- Offers a choice of AI-service decision types and links to the provider's published review guidance, while recording the route stated in the user's own notice.
- Records country or region, account type, prior appeal attempts, and the location of supporting excerpts in originals. Evidence can be marked as compared with the original; unverified items stay visible in the gaps list and packet.
- Generates an editable Markdown packet with a timeline, request, and evidence index.
- Saves the working draft in browser storage; exports Markdown and portable JSON.

The app offers draft text from small `.txt` and `.eml` files. It does not extract PDF text, run OCR on images, verify the factual content of evidence, or send appeals. The user must review extracted text and manually describe PDFs and images. A checksum detects changes to a backed-up original during import; it does not prove the original is authentic.

See the [feature roadmap](ROADMAP.md) for planned evidence preservation, appeal tracking, and service-specific playbooks, including Claude, Gemini Apps, and ChatGPT/OpenAI.

## Getting started

Download `appeal-packet-builder.html` and open it in a modern browser. No installation, account, server, API key, or build step is required. Add case details, evidence, and events; then select **Generate from case**. Review and edit the packet before downloading it.

To make a backup, select **Export case .json**. **Import case .json** replaces the current browser draft after confirmation. Keep that JSON private: it contains pasted evidence, account details, and any attached original files in Base64 form. Downloaded packets contain case details and evidence metadata but do not embed the original attachments. Browser storage is specific to the browser profile and can be lost when site data is cleared. Original files are stored separately from case text: bytes live in the browser's IndexedDB storage and the case draft keeps text and file metadata; Export case .json re-embeds original files, so backups stay self-contained. Each attached file is limited to 750 KB and the serialized case draft has a 2.5-million-character storage budget; export a backup before adding more evidence.

## Architecture and development

This repository has one standalone HTML file with embedded CSS and vanilla JavaScript. It uses `localStorage`, `IndexedDB`, `Blob` downloads, and the browser clipboard API where available. No external scripts or network requests are part of the app. Evidence and events use stable internal IDs. Display citations such as `[S1]` are persistent and are never reused after source removal.

| File | Purpose |
| --- | --- |
| `appeal-packet-builder.html` | Complete client-side application |
| `CHANGELOG.md` | Release history |
| `ROADMAP.md` | MVP boundary and later stages |
| `MVP_GATE.md` | Release criteria and current verification status |
| `BROWSER_VERIFICATION.md` | Real-browser verification record and reproduction steps |
| `CONTRIBUTING.md` | Contribution and safe notice-submission guide |
| `UI_RESEARCH.md` | Free UI library review and visual direction |
| `DESIGN.md` | Current visual system: direction, reference lock, tokens, decisions, rejections |
| `tests/smoke.cjs` | Citation and claim integrity smoke test |
| `tests/attachments.cjs` | Original-file backup and checksum smoke test |
| `tests/static-audit.cjs` | Form-label, offline asset, and reduced-motion checks |
| `LICENSE` | MIT license |

Run `node tests/static-audit.cjs`, `node tests/smoke.cjs`, and `node tests/attachments.cjs` for structural accessibility, citation, route-selection, source-location, and original-file backup checks. A CI workflow runs all three on pull requests and pushes to `main`. `BROWSER_VERIFICATION.md` records the 2026-12-22 Chromium passes plus the 2026-12-22 Cua Space passes 21–22 (real Firefox round trips and data-loss tests; AT-SPI screen-reader data path with Orca): keyboard reachability, attachment round trips, tamper and quota rejection, persistence, emulated mobile layout, and reduced motion, plus what remains untested (NVDA/VoiceOver speech output, physical devices, Safari; Firefox is partially covered and cannot render true 390/320 px viewports because of its ~500 px minimum window width). Manually exercise add, edit, delete, import, export, packet generation, keyboard navigation, and mobile layout before a release. The static audit is not a screen-reader test.

## Contributing

We welcome decision notices and redacted screenshots from any platform to improve route coverage, as well as bug reports and focused pull requests. Read [CONTRIBUTING.md](CONTRIBUTING.md) before sharing examples. Public GitHub issues are visible to everyone: remove personal details, account identifiers, private content, and hidden screenshot metadata first. Do not upload unredacted originals or case backups.

## License

MIT. See [LICENSE](LICENSE).
