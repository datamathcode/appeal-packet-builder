# UI source review

Checked 2026-12-20; direction applied 2026-12-20 and rebuilt 2026-12-22 (see [DESIGN.md](DESIGN.md)). Appeal Packet Builder is a single HTML file with vanilla JavaScript. This review selects design references and possible future dependencies; no third-party component source has been copied into the app.

| Source | Free terms and stack | Fit for this product |
| --- | --- | --- |
| [BoardUI](https://www.boardui.com/license) | Free source is described as MIT; React dashboard design system. Its license page also restricts redistribution of source generally, so check the specific component's repository terms before copying into this public repo. | Useful reference for dense evidence tables and status hierarchy. No dashboard package needed today. |
| [Kobra](https://kobra.systems/pricing) | Free tier lists 11 components for personal use only; commercial use belongs to a paid tier. React, Tailwind, Base UI. | Inspiration only. Do not place free-tier source in a commercially usable MIT app without a compatible license. |
| [Arc UI](https://uiarc.dev/license) | Items marked Free are MIT; Pro items use a separate license. React with registry and build setup. | Good candidate for accessible forms if the app later migrates to React. Verify the exact item is Free before reuse. |
| [EvilCharts](https://github.com/legions-developer/evilcharts) | Open-source MIT chart components for React, shadcn, and chart libraries. | No chart is needed for one person's appeal packet. Revisit only for aggregate research views with meaningful data. |
| [Transitions.dev](https://transitions.dev/pro.html) | Free core CSS recipes and free skill; broader collection is Pro. The [gallery](https://transitions.dev/transitions/) labels individual free recipes. | Best technical fit for light feedback motion in a vanilla app. Current app uses its own CSS and respects reduced motion. |
| [beUI](https://beui.dev/about) | Free MIT React/Next components; Pro templates separate. Uses Tailwind and Motion. | Consider later for a React rewrite, not a prerequisite for evidence intake. |
| [affectUI](https://www.affectui.com/compare) | Free MIT subset and paid Pro; React 19 components for AI app surfaces. | Useful ideas for trace and approval views if human review becomes a feature; avoid adding agent-style chrome now. |
| [Bencho](https://bencho.dev/about) | Free blocks MIT and Pro blocks paid; interactive React components. | Restrained interactions may help later, but playful motion is a poor fit for a high-stakes document task. |

## Direction applied

The 2026-12-20 pass produced a casework-desk interface: warm paper surfaces, deep ink and restrained teal, a serif document title, numbered sections, and responsive cards. That direction was replaced on 2026-12-22 by a rebuild drawn from ten free design resources (civic precision). That rebuild was itself superseded the same day: three built and tested options — civic precision, Night Record, and the case file — were presented, and David chose Night Record, an engineered dark record system. DESIGN.md is the current ledger; the casework desk and civic precision are history. All styles remain original, the repo retains its MIT license, and no paid package or build system is required.

## Next visual pass

Evidence rows now carry citation IDs, extraction state, and original-download controls (done). Keyboard navigation and narrow mobile layouts are verified in Chromium (BROWSER_VERIFICATION.md), and pass 21 (2026-12-22, Cua Space) partially validated real Firefox 162.0.1 and the AT-SPI screen-reader data path with Orca. Still open before claiming accessible MVP readiness: NVDA/VoiceOver speech confirmation, physical-device mobile checks, Safari validation (Firefox is partially covered; its ~500 px minimum window width cannot render true 390/320 px viewports), and testing against actual appeal notices.
