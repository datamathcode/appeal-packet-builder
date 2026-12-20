# UI source review

Checked 2026-12-20. Appeal Packet Builder is a single HTML file with vanilla JavaScript. This review selects design references and possible future dependencies; no third-party component source has been copied into the app.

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

The interface now resembles a casework desk: warm paper surfaces, deep ink and restrained teal, a serif document title, clear numbered sections, compact evidence labels, visible status and warnings, and responsive cards. Motion is limited to button feedback and disabled when reduced motion is requested. These are original styles, so the repo retains its MIT license and no paid package or build system is required.

## Next visual pass

When original-file intake lands, give each uploaded document a distinct file row with extraction state, citation ID, and original-download control. Then check the app with keyboard navigation, a screen reader, narrow mobile layouts, and actual appeal notices before claiming accessible MVP readiness.
