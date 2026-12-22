# Browser verification record

This file records observations from a real-browser verification pass. It is evidence for the MVP release gate, not a promise. Passes 1–17 were executed on 2026-12-22 against `appeal-packet-builder.html` from a fresh clone of `main` at commit `84adb07`. Pass 18 (EML round trip) was executed the same day against identical application code on the verification branch. Pass 19 (visual system rebuild) was executed the same day against the `ui/civic-precision-redesign` branch; application behavior is unchanged from pass 18 except for presentation. Pass 20 (Night Record visual system) was executed the same day against the `ui/night-record` branch; application behavior is unchanged from pass 19 except for presentation. Pass 21 (Cua Space) was executed the same day against `main` at `d84d023` in a throwaway Cua Space on relay host mlserver02: real Firefox 162.0.1, a screen-reader data-path substitute (AT-SPI plus Orca), and a second-environment Node suite run. The Space was deleted after a sha-verified evidence download; none of David's existing Spaces were touched.

## Method

- Browser: Chromium (Linux x86_64), driven over the Chrome DevTools Protocol by an automation harness. The app was opened from a `file://` URL, as a user would open the downloaded file.
- All case data is synthetic: a 1x1 PNG, a minimal synthetic PDF, a synthetic plain-text notice, and a synthetic EML built with reserved `.example`/`.invalid` domains, created for these passes. No real platform notices, accounts, or personal data were used. The synthetic drafts were cleared from browser storage after the passes.
- `window.confirm` was overridden to auto-accept during import and regenerate passes after the native dialog behavior was observed once directly (see Finding 2). Import-with-cancel was also observed.
- Viewports were emulated (320, 390, 768 px CSS width); no physical mobile device was used.
- Environment checks: `window.isSecureContext` true (required for `crypto.subtle` attachment hashing), `localStorage` available, no external network requests observed or referenced by the standalone file.
- Pass 21 environment: a throwaway Cua Space (Ubuntu 24.04.5 container, 16 vCPU, XFCE desktop on a virtual display). Real Firefox 162.0.1 driven by geckodriver 0.37.1 and selenium; Chromium 156 with `--force-renderer-accessibility` read over AT-SPI (pyatspi); real Tab key events via xdotool; Orca as a screen-reader compatibility check; node v24.21.0 for the suites. The app file was sha-verified identical to `main` at `d84d023` before the pass.

## Passes and results

| # | Pass | Result |
| --- | --- | --- |
| 1 | Keyboard reachability: Tab walks every visible control | Pass — all 36 visible controls focused in DOM order over one wrap; only the intentionally hidden `importFile` input is skipped (it is triggered programmatically by the Import button) |
| 2 | Keyboard activation: Enter on Generate | Pass — packet generated (865 chars) and status announced via the live region |
| 3 | Focus visibility | Pass — Tab-focused controls match `:focus-visible` and show a 3px solid outline |
| 4 | Evidence intake with PNG original | Pass — source stored with SHA-256 `c414cd0e…` matching the fixture, verified flag set, status announced |
| 5 | Evidence intake with TXT original (two-step) | Pass — first action extracted a draft excerpt into the text field without storing; second action committed the source |
| 6 | Evidence intake with PDF original + manual description | Pass — stored with SHA-256 `da978752…`; app does not claim to extract PDF text |
| 7 | Exact-quote enforcement | Pass — a claim whose quote does not appear in the selected excerpt was rejected with a status message; a matching quote was accepted |
| 8 | Packet generation content | Pass — citations `[S1]`–`[S3]`, dated timeline line, exact-excerpt quote with location, SHA-256 entries in the evidence index, user-verification flags, route label, deadline, and notice-route lines all present |
| 9 | Export → import round trip | Pass — exported case (5,979 chars, all three attachments in Base64) re-imported: refs `S1`–`S3`, hashes, verified flags, claims, events, and `nextRef` all restored; status announced |
| 10 | Citation numbering after import and deletion | Pass — a source added after import continued at `S4`; deleting `S1` left `S2`–`S4` and did not reuse `S1`; the stale-packet flag appeared |
| 11 | Tampered attachment rejected | Pass — one flipped Base64 character in a stored original was rejected; stored draft unchanged |
| 12 | Malformed JSON rejected | Pass — invalid JSON rejected; stored draft unchanged |
| 13 | Import cancel | Pass — declining the confirmation left the current draft untouched |
| 14 | Storage-quota behavior | Pass — a 2.6M-character excerpt (over the 2.5M budget) produced the "Browser storage is full" message and left the previous draft byte-identical |
| 15 | Persistence across reload | Pass — after reload the draft, sources, attachments, and packet were restored and rendered |
| 16 | Mobile layout (emulated 320/390/768 px) | Pass — no horizontal overflow at any width (`scrollWidth` equals `innerWidth`); content stacks vertically with readable labels; screenshot review found no overlap. Placeholder text truncates inside narrow inputs, which is standard browser behavior, not a layout defect |
| 17 | Reduced motion | Pass — emulated `prefers-reduced-motion: reduce` sets `scroll-behavior: auto` |
| 18 | EML original round trip | Pass — a synthetic EML (reserved `.example`/`.invalid` domains, 562 bytes) attached through the two-step draft extraction; stored SHA-256 matched the fixture; the packet cited `[S1]`, the SHA-256, and the exact excerpt; export → import restored the attachment, verified flag, claim, and event; **Download original returned a byte-identical file** (562 bytes, SHA-256 match) |
| 19 | Visual system rebuild | Pass — keyboard Tab shows the 3px solid ink `:focus-visible` ring on the first focused control; no horizontal overflow at 320/390 px; the toolbar heading sits on its own line with all five actions in one row at 1280 px; status chips align with adjacent buttons within 0.2 px; emulated `prefers-reduced-motion: reduce` computes button and list-item transitions to 0s; every chip and text pair audited ≥ 4.5:1 (DESIGN.md token table) |
| 20 | Night Record visual system | Pass — on the `ui/night-record` branch: the canvas computes to `rgb(21, 24, 29)`; keyboard Tab shows a 3px solid `rgb(138, 180, 248)` `:focus-visible` ring on the first focused control; category, pending, and verified chips render in their audited colors (`rgb(107, 163, 255)`, `rgb(168, 176, 186)`, `rgb(125, 211, 160)` on their surfaces); the packet editor computes `rgb(26, 30, 36)` with `rgb(233, 236, 239)` text; the toolbar heading sits on its own line with all five actions in one row at 1280 px; no horizontal overflow at 320/390/768 px; emulated `prefers-reduced-motion: reduce` computes button and list-item transitions to 0s; every text pair audited ≥ 4.5:1 and control borders ≥ 3:1 (DESIGN.md token table) |
| 21 | Cua Space: real Firefox 162.0.1, screen-reader data path, second environment | Pass (partial) — Firefox: all eight tokens read (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--green`, `--amber`, `--red`) identical to the DESIGN.md audit; no horizontal overflow at 1280/768 px; five toolbar actions in one row at 1280 px; a 45-key Tab walk showed a solid 3px outline on every stop across 33 unique controls; Enter on Generate announced "Packet generated. Review and edit it before sending."; a PNG-original source saved ("Original saved in this browser.") with chips in the audited colors (category `rgb(107,163,255)` on `rgb(35,40,48)`, pending `rgb(168,176,186)` on `rgb(35,40,48)`, Remove `rgb(242,139,130)`); export (1,243 bytes via Blob hook) re-imported ("Case imported."); the per-source Download original returned a byte-identical 70-byte PNG (sha256 match), extending pass 18's byte-identity proof to an image original in a second browser. Screen-reader substitute: Chromium exposed a 449-node AT-SPI tree (17 entries, 5 combo boxes, 12 spin buttons, 10 headings, 1 status-bar node); all 30 xdotool Tab stops landed on app controls with descriptive names and correct roles (for example "Platform or service" (entry), "Service" (combo box), "I checked the excerpt, date, and location against the original" (check box)); Orca ran with the app open through 20+ Tabs and stayed alive. All three Node suites also passed in the Space (node v24.21.0). Limits: Firefox enforces a ~500 px minimum window width (GUI and headless), so 390/320 px was unreachable in Firefox — no overflow was observed at its 500 px minimum; this pass substitutes the AT-SPI data path for NVDA/VoiceOver speech output and does not replace it |

## Not covered by this pass

- NVDA or VoiceOver speech output. Pass 21 verified the AT-SPI data path (tree names, roles, and a per-Tab focus trace) and Orca compatibility, but no Windows or macOS screen-reader speech was observed; the static audit and keyboard passes remain non-substitutes.
- Physical mobile devices and real touch interaction; only emulated viewports were used.
- Safari. Firefox was partially covered by pass 21 (1280/768 px layout, Tab walk, Enter activation, export/import round trip, byte-identical image download), but true 390/320 px viewports are unreachable in Firefox because it enforces a ~500 px minimum window width.
- Account-gated provider forms and real platform notices; route guidance was validated against published instructions and synthetic selections only.
- Multi-profile or cleared-site-data scenarios beyond the single reload in pass 15.

## Findings

1. **Tamper and malformed-import messages are indistinguishable.** An attachment checksum mismatch is thrown internally as `Attachment checksum mismatch`, but the import `catch` replaces it with the generic "Invalid case JSON. No changes made." A user whose backup was tampered with cannot tell that from a malformed file. Suggested follow-up: surface the specific reason while keeping the "no changes made" guarantee.
2. **Native `confirm()` dialogs block automation.** The regenerate and import-confirm dialogs pause the page until handled; DevTools-Protocol drivers must accept or override them. Not a defect; recorded so future browser automation in this repo plans for it.
3. **Status messages clear after 4 seconds.** Fast readers or automation can miss them. The region is `aria-live="polite"`, which is correct; the timing is a design trade-off worth revisiting if screen-reader passes reveal problems.

## Reproducing this pass

1. Download `appeal-packet-builder.html` from `main` and open it in Chromium from local disk.
2. Create four synthetic originals (any small PNG, a minimal PDF, a short `.txt` notice, and a short `.eml` built with reserved `.example`/`.invalid` domains) and walk passes 4–6 through the Add evidence form.
3. Walk pass 18 with the EML: attach it with an empty excerpt field to trigger the two-step draft extraction, commit it, add a claim quoting its body, generate, export, mutate the draft, re-import, and use Download original to compare the bytes against the fixture.
4. Walk passes 7–10 by adding a claim with a real and then a fake quote, generating a packet, exporting the case JSON, mutating the draft, and re-importing.
5. Walk passes 11–14 by tampering with one Base64 character in an exported original, importing malformed JSON, cancelling an import, and pasting an excerpt over 2.5M characters.
6. Walk pass 15 by reloading the page.
7. Walk passes 16–17 with device emulation at 320/390/768 px and the reduced-motion media feature.
8. Walk pass 19 on the redesign branch: Tab to the first field and read the computed outline; compare `scrollWidth` to `clientWidth` at 320 px; emulate reduced motion and read `transition-duration` on a button and a list item.
9. Walk pass 20 on the Night Record branch: read the computed canvas color; Tab to the first field and read the computed outline; add a synthetic source and read the three chip colors; compare `scrollWidth` to `clientWidth` at 320/390/768 px; emulate reduced motion and read `transition-duration` on a button and a list item.
10. Walk pass 21 in a throwaway Cua Space (canonical Linux image on a relay host): drive real Firefox with selenium and geckodriver over the desktop session for the width sweep, Tab walk, Enter activation, intake, export/import, and Download original; launch Chromium with `--force-renderer-accessibility` and read the AT-SPI tree and per-Tab focus states with pyatspi (collect all FOCUSED objects and pick the deepest control-like one); run Orca alongside as a compatibility check; run the three Node suites. Download the evidence folder (sha-verified) before deleting the Space.

Keyboard and protocol details: start at the first field and press Tab repeatedly; every visible control should receive focus before the sequence wraps. Focus rings appear only for keyboard-driven focus (`:focus-visible`).