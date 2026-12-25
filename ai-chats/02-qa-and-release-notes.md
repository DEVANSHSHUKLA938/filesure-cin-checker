# QA & Release Log (Reconstructed Notes) — FileSure CIN & LLPIN Checker

Note: This file is a reconstructed engineering and QA log (not a native platform export). For original browser exports, attach any exported threads separately.

- Repository: https://github.com/DEVANSHSHUKLA938/filesure-cin-checker
- Live URL: https://filesure-cin-checker-beta.vercel.app
- Key commits referenced: 42252e1, d54c302, 13f9376

## Build Phase Context (Earlier Sessions)
- Parser & types: CIN (21-char) and LLPIN (7-char) validation, state/ROC decoding, listing status, incorporation year, entity category.
- Auto-fix & audit: Restricted 1-click fix to TS -> TG with Undo/Redo and audit trail fields.
- UI & inspection: Batch health summary, sub-filters, duplicate vs. canonical collision inspector in ResultsView.tsx, and CSV/JSON export.

## QA & Hardening Turns (Recent Session)
- Turn 1 (Formula injection): Tested =SUM(1,1), +cmd|'/C calc'!A0, -2+3, @SUM(A1) in UI and verified apostrophe-prefixed neutralization in exported CSV (cin-llpin-decoded-9.csv).
- Turn 2 (Stress testing): Ran 6k and 16k line CSV uploads; verified 5k+ / 15k+ advisories and duplicate inspector without freezing, then cleaned /tmp and ~/Downloads stress files.
- Turn 3 (Docs & repo hygiene): Fixed stray heredoc line in README.md, added Design Decisions & Guardrails, expanded ai-chats/01-filesure-session.md, verified tests/mca-guardrails.test.mjs (3/3 passing), and pushed to main.
