# Admin

Question editor, bulk import, topic management, test builder, settings and stats (Phase 7).

- Every change goes through an `admin_*` database function (migration 7). It checks the role and writes `admin_audit_log` in the same transaction. Admins cannot write the tables directly.
- `actions.ts`: server actions. Each calls `requireAdmin()` first, validates with `schemas.ts`, then calls the database function.
- `queries.ts`: server-only reads (row-level security lets admins read everything).
- `errors.ts`: database error codes as plain messages.
- `import/questions.ts`: bank validation, shared with `scripts/import-questions.ts`. `csv.ts` reads CSV files (no library).
- `components/`: the editor with live preview, question list with bulk move, import form (sends 500 questions at a time), topic forms, test builder, settings form, attempts chart.

Pages are in `src/app/admin/`. Tests: `tests/db/admin.test.ts` (database rules), `tests/e2e/admin.spec.ts` (browser), plus unit tests next to the code.
