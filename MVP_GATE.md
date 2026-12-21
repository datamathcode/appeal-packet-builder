# MVP release gate

Target: 2026-12-21 07:59 America/New_York. This checklist records observations, not promises. The `v0.1.0` tag remains a prototype until a separate MVP release is verified.

| Gate | Current evidence | State |
| --- | --- | --- |
| Original evidence can be attached and backed up | PDF, image, text, and EML files up to 750 KB; SHA-256 and Base64 in JSON; synthetic EML, PDF, and PNG backup/import tests plus tampering, oversize, and quota rollback | Partial: real-browser round trip untested |
| Excerpts and claims are traceable | Stable source IDs, exact quote match to stored excerpt, manual original location, verified-against-original flag, gap warnings | Partial: user verification is required; no independent source authentication |
| Claude, Gemini Apps, and ChatGPT/OpenAI route guide | All coded branches exercised by synthetic selection test; official guidance rechecked 2026-12-20 | Partial: synthetic notice scenarios and published route review pending; account-gated forms may remain untested |
| Backup and migration | Legacy normalization, attachment checksum rejection, storage limit rollback in smoke tests | Partial: full real-browser import/export and profile persistence untested |
| Accessibility and mobile | Static labels, descriptive list actions, live status, reduced-motion CSS; static audit passes | Partial: keyboard, screen reader, and mobile interactive pass pending |

## Release decision

Do not label the build MVP or publish an MVP release while any P0 gate is partial. A passing Node smoke test is evidence for the covered logic only. Published provider instructions and synthetic notices are the MVP route validation baseline; volunteer redacted notices will improve later coverage. Where platform forms require account access, distinguish published instructions from testing a live submission. Never submit a real appeal merely to test the app.
