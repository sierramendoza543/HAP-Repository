# Checkpoints

Honest log of the autonomous build. Each entry: what exists, how I checked it, what is weak.
Newest first. Branch: `build-now-tracker`. Plan: `../plans/build-phases-shelton.md`.

## CP4: Audit-driven fixes
I audited my own output the way a reviewer would: sampled 27 projects (two random draws) and
checked outcome, units and dates against the minutes text. **First draw (12 projects) and second
draw (15 projects) found real errors; I fixed them and added regression tests (27 tests pass).**

| Problem found | Why | Fix |
|---|---|---|
| A decision date in 2027 | File name typo (`03272027` for March 27, 2024) | The date printed in the minutes header now wins over the file name. 37 of ~170 minutes differed from their file names; one "2024-01-22" file is really the 2025 meeting. |
| A 96-unit conversion (25-16) shown as "Unknown" | Third motion wording: "Motion to Approve made by Comm. X, seconded by Y." | Parser now handles four wordings (incl. "Motion to Deny without Prejudice by ..."). |
| 24-34 (56-unit 8-30g application) "Unknown" | Same cause | Now correctly Denied without prejudice, 2025-08-13 (commission said it was moot: it had already approved 16 single-family homes on the parcel). |
| A lot split "for medical and professional offices" counted as housing | Housing test ran on every meeting's heading, and a truncated heading slipped through | Judged on the application's first, fullest heading; office/commercial words now exclude. |
| Missing unit counts for "six (6) lot Subdivision", "4 single family lots" | Regex did not handle parentheses or lots | Fixed, with tests. |
| Text amendments counted as projects | "text change" wording not covered | Routed to the policy list. |
| Approval rate inflated | Final site plans for an earlier approval are approved the same night and count as a second "application" | Excluded from the headline funnel; flagged on their project page; listed on the Pipeline page. |
| Pages showed stale numbers | My data layer cached JSON in memory in dev | Cache only in production. |

**Honest accuracy statement (from the 27-project hand audit, before these fixes):** roughly 1 in 5
sampled projects had at least one wrong field (outcome, units, or whether it is housing at all).
After the fixes I re-checked the specific failures but have **not** re-sampled a fresh random
set, so I do not yet have a clean accuracy number. That is the next audit.

**Still weak:** about 20% of projects still have no decision in the minutes (unknown whether that
is a parser miss or the decision falling outside the collected period); the final-plan filter is a
text rule, not a judgement; ZBA not parsed.

## CP3: Real UI on real data, with a working evidence viewer
**Built:** Pipeline page (funnel computed from the data), nine phase pages (live charts for
Application, Hearing, Decision, Rules, Reviews; honest "not collected yet" for the rest), Projects
list (filters, sorting) and project pages (stage strip, event timeline, auto-detected concerns,
source documents), Analysis tools (reasons explorer, time to decision, outcomes by type), Evidence
index and an in-browser PDF viewer that opens the real minutes at the right page and highlights
the quote. PDFs are served from `work/` by a route handler (not committed: 50 MB+).
24 unit tests pass (scoring math, statistics, parsing built from real minutes excerpts).

**Bugs I found by looking at my own output and fixed:**
- Funnel showed "Hearing closed 25" then "Decision 42" (looked like growth). Dropped the unreliable
  stage; the funnel is now Application → Hearing → Decision → Approved.
- "Concerns on the record" was empty for 74 Todd Road even though the minutes quote commissioners
  at length. Cause: my regex used `\b` after "Comm." (never matches) and page numbers glued
  sentences. Fixed; that project now has 11 detected concerns.
- Evidence page numbers were wrong when a quote crossed a page break (said 1, was 3). Fixed.
- Unit counts missed "16 detached dwelling units" and "57-unit". Fixed, with tests.
- PDF highlight overlay was misaligned when the page was CSS-scaled. Now rendered at container width.

**Checked in a browser:** pipeline, project page, evidence viewer on a text PDF (highlights the
right paragraph) and on a scanned PDF (shows the page, says it cannot highlight a scan).

**Weak / not done (be skeptical of these):**
- Concern detection is keyword matching. It is a *lead generator*, not a measurement. Example of
  a mislabel: a concern about an adjacent recycling plant is tagged "Density / scale" because the
  sentence also says "high-density residential". I have not measured precision yet.
- Outcome "Unknown" is still large; some are real gaps (older years, ZBA), some may be parser misses.
- Durations are measured from first appearance in the minutes, not the filing date.
- ZBA minutes are not parsed. ADU / in-law items are counted separately and excluded from the funnel.
- Appeal, Permit and Built phases have no data (court, OpenGov and parcel data not collected).
- No pagination or search yet; fine at ~100 projects, not at thousands.
- Mobile layout not checked.

**Next:** finish the collection (2020-2022 and ZBA), audit a sample of projects by hand against the
PDFs, and write up measured accuracy.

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
