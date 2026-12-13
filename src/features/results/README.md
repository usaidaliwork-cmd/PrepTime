# Results

Result page, review page, history, topic progress and dashboard analytics (Phase 6).

- `queries.ts`: server-only reads. Answers come only from `get_attempt_review`, which refuses while a test is running.
- `analysis.ts`: pure rules for weak/strong, topic status, trend and time (unit tested in `analysis.test.ts`).
- `actions.ts`: `startFocusPracticeAction`, behind every "Practice" button.
- `format.ts`: dates in Pakistan time.
- `components/`: small display pieces (`bits.tsx`), the dashboard chart (`ProgressChart.tsx`, plain SVG with a table view), the sortable topic list (`ProgressTable.tsx`) and the practice button.

Pages live in `src/app/results/`, `src/app/history/`, `src/app/progress/` and `src/app/dashboard/`.
