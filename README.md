# FileSure CIN & LLPIN Checker

Client-side batch validator and diagnostic tool for Indian corporate identifiers (CIN and LLPIN) built with Next.js, TypeScript, and Tailwind CSS.

- **Repository:** https://github.com/DEVANSHSHUKLA938/filesure-cin-checker
- **Live Production URL:** https://filesure-cin-checker-beta.vercel.app
- **AI Session Logs:** `ai-chats/01-filesure-session.md`

## Key Features

- MCA21 parsing and validation engine (`src/lib/mca/parser.ts`, `src/lib/mca/constants.ts`, `src/lib/mca/types.ts`)
- Batch paste and CSV/TXT upload with 100% browser-side processing
- Batch health ring, summary stats, and character-level diagnostics
- 1-click deterministic typo auto-fix (`TS -> TG`) with Undo/Redo and audit trail metadata
- Inline duplicate and canonical collision inspector (`ResultsView.tsx`)
- Segment breakdown inspect drawer and safe CSV/JSON export

## Design Decisions & Guardrails

- **Deterministic Auto-Fix Scope:** Only unambiguous state-code migrations (`TS -> TG` for Telangana) are eligible for 1-click auto-fix; future incorporation years, invalid lengths, and malformed prefixes are flagged without mutation.
- **Spreadsheet Formula-Injection Neutralization:** Exported CSV cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` are prefixed with `'` and quoted so spreadsheet clients treat them strictly as plain text.
- **Batch Size Guardrails & Non-Blocking Processing:** UTF-8 BOM and CRLF/CR line endings are normalized; batches at `5,000+` lines trigger a performance advisory and `15,000+` lines trigger a lag warning with chunked feedback.
- **Traceable Audit Trail & Collision Detection:** Every fix records `ruleId`, `beforeValue`, `afterValue`, `actor`, and deterministic timestamps, while `ResultsView` distinguishes exact line duplicates from post-fix canonical collisions.

## Automated Tests

```bash
node --test tests/mca-guardrails.test.mjs
```

## Local Development

```bash
npm install
npm run dev
```
