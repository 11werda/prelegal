# prelegal
a platform for drafting common legal agreements

> **Status:** This project is a work in progress and is expected to be completed within a week.

## Mutual NDA Creator (prototype)

A dependency-free, single-page app in [`frontend/`](frontend/) that fills in the
Common Paper Mutual NDA ([`templates/Mutual-NDA-coverpage.md`](templates/Mutual-NDA-coverpage.md) +
[`templates/Mutual-NDA.md`](templates/Mutual-NDA.md)) from a form, previews it live,
and downloads it as a PDF via the browser's print dialog.

- **Run:** open `frontend/index.html` in a browser (no install or build step).
- **Test:** `cd frontend && npm test` (Node's built-in test runner, no dependencies).
