# MVP release gate

Target: 2026-12-21 07:59 America/New_York. This checklist records observations, not promises. The `v0.1.0` tag remains a prototype until a separate MVP release is verified.

| Gate | Current evidence | State |
| --- | --- | --- |
| Original evidence can be attached and backed up | PDF, image, text, and EML files up to 750 KB; SHA-256 and Base64 in JSON; synthetic EML, PDF, and PNG backup/import tests plus tampering, oversize, and quota rollback; 2026-12-22 Chromium round trips for PNG, TXT, and PDF originals passed, and the EML round trip including a byte-identical Download original passed (BROWSER_VERIFICATION.md passes 4–6, 9, 11, 18) | Partial: cross-browser untested |
| Excerpts and claims are traceable | Stable source IDs, exact quote match to stored excerpt, manual original location, verified-against-original flag, gap warnings; 2026-12-22 Chromium pass confirmed exact-quote enforcement, citation numbering after delete, and broken-citation visibility (BROWSER_VERIFICATION.md passes 7, 10) | Partial: user verification is required; no independent source authentication |
| Claude, Gemini Apps, and ChatGPT/OpenAI route guide | All coded branches exercised by synthetic selection test; official guidance rechecked 2026-12-20 and link-checked live 2026-12-22; 2026-12-22 Chromium pass confirmed route label and guidance link render in the packet (BROWSER_VERIFICATION.md pass 8) | Partial: synthetic notice scenarios and published route review pending; account-gated forms may remain untested |
| Backup and migration | Legacy normalization, attachment checksum rejection, storage limit rollback in smoke tests; 2026-12-22 Chromium export/import round trip, tampered and malformed rejection, import cancel, quota message with intact draft, and reload persistence passed (BROWSER_VERIFICATION.md passes 9–15) | Partial: cross-browser and multi-profile persistence untested |
| Accessibility and mobile | Static labels, descriptive list actions, live status, reduced-motion CSS; static audit passes; 2026-12-22 Chromium pass confirmed full keyboard reachability, Enter activation, visible focus rings, reduced-motion behavior, and no horizontal overflow at 320/390/768 px (BROWSER_VERIFICATION.md passes 1–3, 16–17) | Partial: screen reader and physical-device mobile passes pending |

## Release decision

Do not label the build MVP or publish an MVP release while any P0 gate is partial. A passing Node smoke test is evidence for the covered logic only. Published provider instructions and synthetic notices are the MVP route validation baseline; volunteer redacted notices will improve later coverage. Where platform forms require account access, distinguish published instructions from testing a live submission. Never submit a real appeal merely to test the app.
