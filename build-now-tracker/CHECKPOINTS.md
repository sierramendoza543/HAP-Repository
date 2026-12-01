# Checkpoints

Honest log of the autonomous build. Each entry: what exists, how I checked it, what is weak.
Newest first. Branch: `build-now-tracker`. Plan: `../plans/build-phases-shelton.md`.

## CP1: Scoreboard with real numbers
**Built:** `scripts/lib/xlsx.ts` (dependency-free .xlsx reader), `scripts/build-scoreboard.ts`,
`src/lib/score.ts` (Build Now formula), Portfolio page and Shelton overview (real numbers, chart,
and a table tracing every input to a spreadsheet cell). 7 unit tests.

**Findings from checking the research team's sheet (worth telling Erin):**
- The sheet's rule is exact: *Carrot if score >= median score of all 601 eligible places
  (cutoff -0.1205); Stick otherwise*, with one exception: 6 places flagged "extremely high growth"
  are Carrot despite a low score (the Act protects them). Zero label mismatches after that.
- Recomputing the score from the housing counts matches the sheet within 0.05 for 1,174 of 1,175
  places. Shelton: sheet -0.204, ours -0.202.
- Shelton: Stick, -$19,103 (exactly 10% of its $191,032 CDBG), **107 homes short** of the line.
  Hand check: needs 0.87%/yr growth, got 0.73%/yr, about 110 homes. Matches.

**Checked:** `npm test` (7 pass), `tsc`, `eslint`, `next build`, and clicked through Portfolio and
the Shelton page in a browser. Fixed a label collision on the chart. Found a real edge case via a
failing test (prior growth exactly 0 makes the score a step function) and documented it.

**Weak / not done:**
- Nav links for Pipeline, phases, Projects, Analysis and Evidence 404 or show "not built yet".
- The score is an *estimate* from public data. HUD's official run will differ. The page says so.
- The 2015-2020 growth is the sheet's "adjusted" estimate; I can't verify its adjustment method.
- Formula source is a secondary summary (CommunityScale). I have not read the enacted statute text.
- The sheet is internal; `data/entitlement.json` contains its numbers. Confirm before sharing
  this repo outside the office.
- Calibri is not installed in the preview browser, so the font is a fallback.

**Next:** B2, collect Shelton's P&Z and ZBA documents.

## CP0: Scaffold
**Built:** Next.js 16 (App Router) + React 19 + TypeScript project in `build-now-tracker/`. Layout
shell (top bar, left nav with the nine phases, town switcher), global styles ported from the
prototype, shared types (`src/lib/types.ts`), town list.

**Checked:** `npm run build`, `npm run lint`, `tsc --noEmit` all pass.

**Weak / not done:** Only a placeholder home page. Nothing reads real data yet. Nav links point
to routes that do not exist yet (they 404 until B1 to B5). Have not looked at it in a browser yet.

**Next:** B1, the scoreboard with real numbers from Erin's spreadsheet.
