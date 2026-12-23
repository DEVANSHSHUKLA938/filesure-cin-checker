cat << 'EOF' > README.md
# FileSure CIN & LLPIN Checker

Client-side batch validator and diagnostic tool for Indian corporate identifiers (CIN and LLPIN) built with Next.js, TypeScript, and Tailwind CSS.

- **Repository:** https://github.com/DEVANSHSHUKLA938/filesure-cin-checker
- **Live Production URL:** https://filesure-cin-checker-beta.vercel.app
- **AI Session Logs:** `ai-chats/01-filesure-session.md`

## Key Features
- MCA21 parsing and validation engine (`src/lib/mca/parser.ts`, `src/lib/mca/constants.ts`, `src/lib/mca/types.ts`)
- Batch paste and CSV/TXT upload with client-side processing
- Batch health ring, summary stats, and character-level diagnostics
- 1-click typo auto-fix for common identifier issues
- Segment breakdown inspect drawer and CSV export

## Local Development
```bash
npm install
npm run dev