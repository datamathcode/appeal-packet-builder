# Appeal Packet Builder roadmap

Updated 2026-12-20. This is a product plan, not a statement that all listed features exist. The starting point is the [v0.1.0 browser app](README.md): manually pasted evidence, sourced events, an editable Markdown packet, and local JSON backup.

## Product promise

Help a person preserve a defensible record, identify the next available review step, and prepare a concise, checkable submission. The user remains in control of factual claims and submission. Do not infer that an automated decision occurred unless the notice or platform confirms it.

## What users still need

| Need | Current gap | Product response | Priority |
| --- | --- | --- | --- |
| Preserve the original notice | Pasted excerpts lose context, attachments, and authenticity | Attach original files locally; retain filename, date, hash, and exact quoted span | P0 |
| Know what to do next | Platform routes differ by decision and account type | Decision-type intake and a dated, source-linked route guide with manual override | P0 |
| Avoid missing a deadline | A date field alone offers no origin or warning | Record deadline source, time zone, confidence, and user-controlled reminders | P0 |
| Make an argument grounded in records | Timeline citations do not link each assertion to evidence | Claim-to-source matrix with unsupported, contradictory, and missing-evidence flags | P0 |
| Fit the actual appeal channel | Long Markdown may not fit a short form | Short form response, full packet, and attachment checklist; user-editable character limits | P1 |
| Track what was sent and what came back | Current app ends at export | Submission log, confirmation ID, response log, appeal attempts, outcome, next-step prompts | P1 |
| Protect a sensitive case | Browser storage and plaintext JSON are fragile | Explicit retention controls, encrypted portable backups, clear threat model, no default cloud sync | P1 |
| Get help without losing control | Advocacy groups need review and redaction | Redacted review copy, comment resolution, roles, and consent-based sharing | P2 |
| Compare many cases | Advocates may need pattern detection | Opt-in, de-identified case taxonomy and aggregate reporting | P3 |

## Delivery sequence

### P0 — Trustworthy case foundation

1. **Case model and citations.** Separate original source, excerpt, event, claim, decision, and submission. Assign persistent source IDs; citations remain stable after deletion or reordering. Store source location and quote spans. A removed source leaves a visible broken citation until repaired.
2. **Local document intake.** Accept PDF, email (`.eml`), images, and text as original attachments. Extract text on-device when feasible, show extraction uncertainty, and require the user to confirm dates and quotations. Allow manual entry when extraction fails. Treat source contents as data, never instructions.
3. **Claim review.** Provide a table of claim, supporting source, exact excerpt, confidence, counterevidence, and requested correction. Flag unsupported statements and date conflicts without silently rewriting them. Generation uses confirmed claims and clearly labels the user's interpretation.
4. **Decision and route triage.** Ask platform, decision type, account type, location, notice date, and prior appeal status. Display an official source link, checked date, and applicability notes for each route; permit “unknown” and manual override. Never calculate a deadline from a platform rule without showing its source and applicable conditions.
5. **Accessibility and reliability.** Keyboard and screen-reader pass, mobile workflow, import migration, export round-trip checks, and end-to-end tests for citation integrity and data loss.

**P0 exit criteria:** A user can import originals, verify extracts, link each material claim to a stable source, see unresolved gaps, and export a packet and evidence index without losing data in a backup round trip.

### P1 — Complete an appeal cycle

1. **Submission variants.** Generate a short form response and a detailed packet from the same reviewed claims. Show character count, redaction preview, attachment list, and copy-ready fields. No automatic submission.
2. **Deadlines and attempts.** Capture the notice's exact wording, received time, time zone, calculated date, uncertainty, and each submission attempt. Local reminders require an explicit user opt-in and a tested delivery mechanism; otherwise supply calendar export.
3. **Response and follow-up.** Save confirmation, platform response, requested additional evidence, and final outcome. Compare the response to the submitted claims and identify unanswered points for the user's review.
4. **Privacy controls.** Encrypted backup with a user-held passphrase, optional redaction of identifiers in review copies, clear-all verification, and a documented recovery limitation. Test on shared-device and lost-passphrase scenarios.

**P1 exit criteria:** A user can prepare a channel-appropriate response, record proof of submission, follow a response, and recover an encrypted case backup. No claim of delivery unless delivery is confirmed.

### P2 — Guided workflows and collaboration

- Start with two narrowly scoped playbooks, selected after user interviews, such as YouTube channel termination and Etsy permanent seller suspension. Each includes eligibility, official appeal path, deadlines and attempt limits where applicable, evidence checklist, policy revision date, and owner for maintenance. Platform pages can change; stale playbooks are disabled or marked unverified.
- Add consent-based advocate review with a redacted copy, comments, changes, and revocable access. This requires a separate security design and backend decision before implementation.
- Add multilingual drafting with source text alongside translations and a required human review of critical dates, policy terms, and quoted language.

**P2 exit criteria:** Playbooks pass periodic link and policy review; collaborators can see only the case data explicitly shared with them.

### P3 — Research and systemic redress

- With separate, informed opt-in, collect minimal de-identified outcome data to study recurring failure patterns. Publish methodology, missing-data limits, and deletion process before any dashboard.
- Explore an advocacy export that groups cases by platform, decision category, and outcome without exposing individual records. Do not promise legal eligibility or success predictions.

## Validation before expanding scope

Interview 6–10 people across creators, small sellers, and advocates about their last appeal. Ask them to show a redacted notice, the exact form they faced, and what they tried; do not collect originals unnecessarily. Observe whether they can finish a packet using v0.1.0. Measure time to first sourced claim, percentage of claims supported, completion of a usable short form, and whether they retain proof of submission. Pick the first two playbooks from observed demand, not platform popularity alone.

## Risks and product constraints

- **Policy drift:** platform rules, eligibility, deadlines, and appeal links require source URLs, checked dates, and explicit uncertainty. Do not silently update a case's deadline.
- **False authority:** distinguish exact quotations, user assertions, app suggestions, and verified procedural guidance. The app is an organizer, not legal representation or a success guarantee.
- **Sensitive evidence:** default to local processing and data minimization; document storage and sharing before adding accounts, OCR services, or AI APIs.
- **Adversarial content:** emails and files may contain malicious instructions. Imported content must never control the application's behavior or a future AI assistant's instructions.
- **Scope:** chargebacks, copyright counter-notices, employment, housing, and government benefit appeals have distinct legal and procedural stakes. Treat them as separate researched products, not generic platform templates.

## Research basis

These sources motivate the roadmap, not a universal rule engine. Recheck them when implementing a playbook.

- [YouTube channel or account terminations](https://support.google.com/youtube/answer/2802168): termination appeal route, stated appeal window and attempt limits, status in Studio, and separate copyright counter-notification route.
- [TikTok content violations and bans](https://support.tiktok.com/en/safety-hc/account-and-user-safety/content-violations-and-bans): notifications, appeals, strikes, and data access after a ban.
- [Etsy permanent suspension appeals](https://help.etsy.com/hc/en-us/articles/6298920789271-How-to-File-an-Appeal-for-a-Permanently-Suspended-Account): distinct temporary/permanent routes, stated appeal window, corrective actions, and supporting documents.
- [Meta ad review policy](https://business-auth.facebook.com/business/ads/review-policy-guidelines): review via Business Support Home for certain business restrictions.
- [EU Digital Services Act, Articles 17, 20, and 21](https://eur-lex.europa.eu/eli/reg/2022/2065): reasons, internal complaint handling, and eligible out-of-court settlement routes subject to the regulation's scope.
