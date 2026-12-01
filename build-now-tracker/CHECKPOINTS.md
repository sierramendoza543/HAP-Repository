# Checkpoints

Honest log of the autonomous build. Each entry: what exists, how I checked it, what is weak.
Newest first. Branch: `build-now-tracker`. Plan: `../plans/build-phases-shelton.md`.

## CP2: Collector and extraction pipeline (in progress)
**Built:**
- `scripts/collect-shelton.ts`: walks Shelton's year folders (Qscend CMS, plain GET), downloads P&Z
  and ZBA minutes / legal notices / agendas, extracts text, OCRs scans (parallel tesseract),
  writes `data/shelton/documents.json` with SHA-256, page count and OCR flag. Polite: one request
  at a time, about 0.7 s apart, plain research user-agent. Re-runnable. Raw files stay in
  `work/` (git-ignored).
- `scripts/lib/segment.ts`: splits minutes into agenda items and parses motions in two formats
  (2020-23 "Motion made by X, seconded by Y, to ..." and 2025 "A Motion to ... was made by X").
- `scripts/lib/events.ts`, `housing.ts`, `reasons.ts`: motion classification, housing / units /
  address detection, reason codebook (11 codes).
- `scripts/build-projects.ts`: groups by application number, builds events, projects, evidence.
  Every quote is checked against the extracted document text (0 unverified of 454).

**Where it stands (partial data: 2023-2026 P&Z minutes only, collector still running):**
73 housing projects, 5 policy items, 268 events. Examples found with real quotes: Fountain Square
(145 then 140 units, 18% affordable), Daybreak Ridge (36-unit condo, denied), 74 Todd Road
(57-unit multifamily, denied 6-0 in Oct 2025; commissioners cited location, parking, noise).

**Self-review (what a skeptical reviewer would say):**
- 35 of 73 projects have outcome "Unknown". Some are real gaps (2020-22 and ZBA not collected
  yet), some are my parser missing 2024-25 decision wording. I have not yet audited this.
- Unit counts are a regex over the heading and first paragraph. They can pick up the wrong number
  (for example 100 for Fountain Square, which was later reduced to 140 and then approved at a
  different count). Needs a manual pass.
- Reason detection is keyword matching on sentences by commissioners; it is noisy. I have not
  measured its precision yet. The UI must label it "auto-detected".
- "Evidence verified" only proves the quote is in the *extracted text*. For OCR'd scans the text
  could differ from what a human reads on the page. The PDF viewer (B6) is the real check.
- ZBA minutes are not parsed yet (different format likely).
- Fixed along the way: abbreviation-truncated headings ("F.S."), speaker paragraphs mistaken for
  applications, duplicate ADU permits (now keyed by BRES number), signs for apartment complexes.

**Next:** build the real UI on this data (B5) while collection finishes, then audit outcomes.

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
