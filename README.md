# Appeal Packet Builder

**Stage: prototype (`v0.1.0` released); MVP (`P0`) in progress.** The current main branch includes early MVP work and is not a completed MVP.

The MVP scope includes decision-specific route guidance for Claude, Gemini Apps, and ChatGPT/OpenAI. The current main branch offers an initial official-source-linked guide; it still needs validation against real redacted notices before the MVP gate is met.

Turn platform notices, correspondence, and dated events into a sourced timeline and an editable appeal packet. Designed for creators, small businesses, and advocacy groups dealing with an automated platform decision.

## What it does

- Records the decision, account reference, requested resolution, and known deadline.
- Keeps excerpts or descriptions of notices and correspondence in a numbered evidence index.
- Links timeline events to sources and flags recollections without documentary support.
- Gives evidence persistent citation IDs and lets users review claims against cited excerpts on the current main branch.
- Offers a choice of AI-service decision types and links to the provider's published review guidance, while recording the route stated in the user's own notice.
- Generates an editable Markdown packet with a timeline, request, and evidence index.
- Saves the working draft in browser storage; exports Markdown and portable JSON.

The app does not read uploaded PDFs or emails, verify evidence, look up platform policy, or send appeals. The user pastes the relevant excerpts and checks the packet against original documents.

See the [feature roadmap](ROADMAP.md) for planned evidence preservation, appeal tracking, and service-specific playbooks, including Claude, Gemini Apps, and ChatGPT/OpenAI.

## Getting started

Download `appeal-packet-builder.html` and open it in a modern browser. No installation, account, server, API key, or build step is required. Add case details, evidence, and events; then select **Generate from case**. Review and edit the packet before downloading it.

To make a backup, select **Export case .json**. **Import case .json** replaces the current browser draft after confirmation. Keep that JSON private: it contains the pasted evidence and account reference. Downloaded packets also contain case details. Browser storage is specific to the browser profile and can be lost when site data is cleared.

## Architecture and development

This repository has one standalone HTML file with embedded CSS and vanilla JavaScript. It uses `localStorage`, `Blob` downloads, and the browser clipboard API where available. No external scripts or network requests are part of the app. Evidence and events use stable internal IDs. Display citations such as `[S1]` are persistent and are never reused after source removal.

| File | Purpose |
| --- | --- |
| `appeal-packet-builder.html` | Complete client-side application |
| `CHANGELOG.md` | Release history |
| `ROADMAP.md` | MVP boundary and later stages |
| `UI_RESEARCH.md` | Free UI library review and visual direction |
| `tests/smoke.cjs` | Citation and claim integrity smoke test |
| `LICENSE` | MIT license |

Run `node tests/smoke.cjs` for the claim and citation integrity check. Manually exercise add, edit, delete, import, export, packet generation, and mobile layout before a release. Browser automation remains to be added.

## Contributing

Open an issue describing the user problem or submit a focused pull request. Keep factual claims tied to visible evidence, make unverified recollections explicit, and avoid implying that the app provides legal advice or guarantees a platform outcome. Preserve a workflow that works offline and does not transmit private case records.

## License

MIT. See [LICENSE](LICENSE).
