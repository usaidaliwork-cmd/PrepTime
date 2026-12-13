# NET Prep Practice

Practice website for the NUST Entry Test (Engineering). The full specification is in [PROJECT.md](PROJECT.md).

## Run it on your computer

1. Install [Node.js](https://nodejs.org) (LTS) and [Git](https://git-scm.com).
2. Copy `.env.example` to `.env.local` and fill in your Supabase values (see the comments in the file).
3. In a terminal in this folder:

```
npm install
npm run dev
```

Then open http://localhost:3000.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the site locally with live reload |
| `npm run build` | Build the production version (also type-checks) |
| `npm run lint` | Check the code for common mistakes |
| `npm run typecheck` | Check TypeScript types |
| `npm test` | Run unit tests (Vitest) |
| `npm run test:e2e` | Run browser tests (Playwright) |
| `npm run test:security` | Security test against the real Supabase project |
| `npm run import:questions` | Check the question bank and print a report (changes nothing) |
| `npm run import:questions -- --apply` | Import the question bank into Supabase (safe to re-run) |
| `npx supabase db push --remote` | Apply new database migrations to Supabase |

## Folder layout

```
src/app/            pages and routes (Next.js App Router)
src/components/     shared UI: ui/ (Button, Card, ...) and layout/ (header, footer)
src/features/       code grouped by feature: auth, tests, results, admin (payments later)
src/lib/            helpers: env checks, Supabase clients, site config
src/app/globals.css THEME CONFIG: all colors, fonts and spacing live here
supabase/migrations SQL migrations (Phase 2)
scripts/            one-off scripts such as the question importer (Phase 3)
tests/e2e/          Playwright browser tests
data/               the question bank (read-only source data)
```
