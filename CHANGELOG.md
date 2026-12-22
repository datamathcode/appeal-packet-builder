# Changelog

## Unreleased — P0 MVP work

### Changed

- Rebuilt the visual system on affectUI's design language (David, 2026-12-22: "current, alive and new"; Path A — design reference only, no affectUI code or dependencies): deep tray with elevated cards, sticky blurred header, drifting grid texture, soft-tone pill record chips with a live pulse on the pending state, light-gradient primary action with edge light, staggered entrance and hover/press motion gated by prefers-reduced-motion, color-scheme dark native widgets. New palette audited: every text pair ≥ 4.5:1, control borders and focus ≥ 3:1; the new tests/contrast.cjs enforces it in CI. DESIGN.md ledger rewritten first per house rule.
- Moved original evidence storage to hybrid mode (issue #17): original file bytes are now stored in IndexedDB keyed by source id with SHA-256 verification, while the localStorage case JSON keeps text and file metadata only — the 2.5-million-character budget now measures the serialized case draft (text and file metadata; original bytes are excluded). Existing drafts migrate automatically on load (idempotent); exported backups remain self-contained because export re-embeds bytes; download and export refuse with a specific message when stored bytes are missing; source deletion removes the stored original and reports partial failure when the delete cannot complete; a failed import save restores overwritten originals instead of losing them; the addSource quota rollback deletes the partially written record; clearing the draft empties both stores and reports partial failure when the IndexedDB clear cannot complete. Without IndexedDB the app falls back to the previous single-JSON storage. Drafts saved by this version cannot be imported by older app versions; exported JSON backups stay portable. The test harness gained an in-memory IndexedDB mock; the attachment suite now covers hybrid save, migration and idempotency, export re-embedding, missing-bytes refusal, and orphan cleanup.
- Added the route-guidance aging indicator and the manual-excerpt workflow guidance (2026-12-22 decision batch): each provider guide carries an explicit checked date, the route view shows the checked date with its age, guidance older than 180 days shows an aging warning, the section intro no longer hardcodes a date, the evidence intake explains that PDFs and images cannot be extracted offline, and attaching a PDF or image without an excerpt now points to the manual workflow. Tests cover the data-driven checked date and the manual-workflow hint. Relates to #16 (part A) and #18.
- Recorded pass 22 in BROWSER_VERIFICATION.md and updated the MVP_GATE.md, ROADMAP.md, and README.md evidence lines: a second throwaway Cua Space verified Firefox byte-identical round trips for TXT, EML, and PDF originals (completing all four types with pass 21's PNG), two-step draft extraction, a cleared-site-data import with packet citations, and five corrupted-import rejections each with a specific reason and a byte-identical draft. No application change; all three suites pass.
- Recorded pass 21 in BROWSER_VERIFICATION.md and updated the MVP_GATE.md evidence lines: a throwaway Cua Space verified real Firefox 162.0.1 (tokens, overflow, Tab walk, Enter activation, export/import, byte-identical image Download original), the AT-SPI screen-reader data path with Orca, and a second-environment Node suite run. No application change; all three suites pass.
- Replaced the civic-precision layout with the Night Record visual system ([DESIGN.md](DESIGN.md)): layered dark-slate surfaces, hairline structure, monospace record language, and a single blue reserved for links, primary actions, focus, and category chips. Selected by David from three built and tested options (civic precision, Night Record, case file) on 2026-12-22. No behavior change; all three test suites pass; the dark palette was re-audited at ≥ 4.5:1 for text and ≥ 3:1 for control borders, and a Chromium pass re-verified focus, chips, overflow, and reduced motion (BROWSER_VERIFICATION.md pass 20).
- Rebuilt the visual system as a civic-precision document layout ([DESIGN.md](DESIGN.md)): a continuous white page with structural rules, monospace record markers for section numbers and citations, semantic chip states (pending, verified, warning), a WCAG-audited palette, and 150–160 ms motion with a reduced-motion kill switch. Removed the eyebrow label, "Private browser draft" badge, cream canvas, and serif display face. No behavior change; all three test suites pass.
- Import failures now state the specific reason — invalid case JSON, invalid case structure, attachment checksum mismatch, or invalid attachment — while keeping the "No changes made" guarantee. Previously every failure showed the same generic message (issue #5).

### Added

- A CI workflow that runs the three Node test suites on pull requests and pushes to `main`.
- `BROWSER_VERIFICATION.md`: a real-browser (Chromium) verification record covering keyboard reachability, attachment intake, export/import round trips, tamper and quota rejection, persistence, emulated mobile layout, and reduced motion, with findings and reproduction steps. Pass 18 adds the EML original round trip, including a byte-identical Download original.
- Persistent evidence citation identifiers, claim-to-source entries, and warnings for missing sources or mismatched quotations.
- A smoke test for citation behavior after source removal.
- Initial Claude, Gemini Apps, and ChatGPT/OpenAI decision-route guidance with official references and notice-specific override.
- Small original-file attachments for evidence with SHA-256 checksums, text/email draft extraction, download, and checksum-checked JSON restore.
- Case context and manual location references for original evidence and claim excerpts; descriptive labels for repeated list actions.
- A static audit for form labels, offline assets, status announcements, and reduced-motion support.
- Evidence verification flags that distinguish user-compared excerpts from unchecked records in the gaps list and packet.

## [0.1.0] - 2026-12-20

### Added

- Standalone browser app for recording platform decisions, evidence, and dated events.
- Source-linked timeline with explicit unverified recollections and an evidence-gap review.
- Editable appeal packet with Markdown download and clipboard copy.
- Local browser draft storage and JSON backup and restore.

[0.1.0]: https://github.com/datamathcode/appeal-packet-builder/releases/tag/v0.1.0
