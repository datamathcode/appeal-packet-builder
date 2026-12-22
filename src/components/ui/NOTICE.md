# Third-party component notice

The 23 `.tsx` files in this directory are vendored copies of free (MIT)
components from **affectUI** (https://www.affectui.com), installed on
2026-12-22 with the shadcn CLI (`npx shadcn@latest add @affectui/<item>`)
from the official registry endpoints `https://www.affectui.com/r/<item>.json`.
They are kept byte-identical to the registry and are never edited or restyled
from outside the components themselves (see DESIGN.md for the design rules).

Vendored items: badge, button, card, checkbox, date-picker, dialog,
dropdown-menu, empty-state, form-field, grid-background, hover-card,
icon-button, kbd, notification-stack, progress-tracker, scroll-area, select,
separator, switch, text-area, text-field, tips-panel, tooltip.

The upstream registry metadata (`license`, `author`, and `copyright` fields,
null as checked on 2026-12-22) publishes no per-component copyright string.
The notice is taken from the upstream project LICENSE —
https://github.com/flohoeller/affectui/blob/main/LICENSE, verified directly on
2026-12-22: the affectUI Free components are MIT licensed, copyright held by
Florian Höller (adfects). The full permission notice is reproduced below, as
the MIT License requires it to accompany copies or substantial portions.

The remainder of this repository is © DMC Labs under the MIT License — see the
root `LICENSE`.

---

MIT License

Copyright (c) 2026 Florian Höller (adfects)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.