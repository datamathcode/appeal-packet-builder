# Contributing

Appeal Packet Builder welcomes bug reports, accessibility feedback, code, and examples of platform decision notices or screenshots. Examples from Claude, Gemini, and ChatGPT are especially useful for checking the MVP routes; notices from other platforms help shape later playbooks. You may also describe the flow without sharing an image.

## Share a redacted notice

Open a GitHub issue with the platform, decision type, approximate date, region, the appeal link or instructions shown, and what happened when you followed them. Paste only the wording needed to understand the route. If you attach a screenshot, make a new flattened image with redactions permanently applied, then inspect that image at full size before uploading. Cropping alone may leave sensitive context; opaque boxes in an editable document may be removable.

Remove names, handles, email addresses, phone numbers, account or case IDs, addresses, payment details, private messages, third-party identities, and any content you do not want public. Check filenames, browser tabs, notifications, QR codes, URLs with tokens, and image metadata. Never post passwords, one-time codes, session tokens, unredacted notices, full case JSON backups, or originals containing other people's information. Public issues and their attachments can be copied and indexed. If you cannot safely redact an example, submit a text description instead.

Suggested issue format:

```text
Platform and product:
Decision type (warning, suspension, removal, etc.):
Approximate notice date and region:
Appeal route or deadline stated in the notice:
What was confusing or blocked:
Official help URL, if available:
Redacted excerpt or screenshot (optional):
```

We may summarize contributed examples in tests or documentation without retaining identifying material. A volunteer notice shows one route at one time; maintainers should corroborate changing rules against official provider guidance and mark unknowns rather than infer eligibility or deadlines. Do not submit an appeal on someone else's behalf through this project.

## Code and documentation

Open an issue for a user problem or submit a focused pull request. Run `npm ci`, then `npm run build` and `npm test` — the Vitest suite includes the contrast gate (`src/contrast.test.ts`). The built app must make no network requests; keep evidence in the user's browser unless they explicitly export it, and preserve visible distinctions between a notice, a recollection, and an inference. UI changes must use the installed affectUI components: never edit `src/components/ui/` or restyle an item from outside — brand only through the `--aui-*` tokens in `src/index.css` (see [DESIGN.md](DESIGN.md)). Do not imply legal advice or a guaranteed outcome.

## Route guidance re-validation

`tools/revalidate-guides.mjs` re-checks each provider guidance URL in `src/lib/guides.ts` — HTTP status, redirect target, and a SHA-256 fingerprint of the extracted visible text — and compares the results against the committed baseline in `tools/guide-snapshots.json`. The app itself never fetches remotely; this is repo tooling only (zero dependencies, Node ≥ 18).

- `node tools/revalidate-guides.mjs` — compare live pages against the baseline. Exit 0 when clean, 1 on any finding (broken link, content drift, redirect drift, URL change, missing or stale baseline, fetch error), 2 on tooling error. `--json` for machine-readable output.
- `node tools/revalidate-guides.mjs --update-snapshots` — refresh the baseline; it writes only when every link checks out. Snapshot and `checked`-date updates land through a reviewed pull request, never a direct push to `main` (issue #16).
- Fingerprinting uses extracted visible text plus the sorted, fragment-stripped set of `href` link targets in the visible markup (script, style, and comment content is removed before extraction), with runs of 16+ digits collapsed to `#`: raw help-center HTML carries per-request session tokens, and page chrome carries internal ids as long digit strings inside visible text (measured 2026-12-22: 19–20 digits on Google's help center), which would report drift on every run. The threshold sits above the E.164 maximum of 15 digits, so phone numbers stay verbatim, and real guidance edits — words, dates, link destinations, emails, phone numbers — still change the fingerprint. Link-destination stability across requests was verified by two-fetch probes on all three provider pages (2026-12-22).
