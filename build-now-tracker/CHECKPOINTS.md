# Checkpoints

Honest log of the autonomous build. Each entry: what exists, how I checked it, what is weak.
Newest first. Branch: `build-now-tracker`. Plan: `../plans/build-phases-shelton.md`.

## CP9: Wetlands minutes parsed
**What was there:** 14 files in the wetlands folder, but only 9 are real meeting minutes (4 are
cancellation notices, 1 is P&Z minutes filed in the wrong folder). Three of the real ones were scans
that came out as garbage because the pages are rotated 90 degrees; a new orientation-aware OCR step
(`scripts/reocr.ts`) fixed them (e.g. 4,114 readable words from a 12-page file that had none).

**Built:** `scripts/lib/wetlands.ts` reads application headings and the commission's motions in four
wordings, with voice votes. Wetlands applications are now records in `data/shelton/wetlands.json`
(12 housing-related applications, 5 approved there), with quotes verified like every other record,
and they are linked to P&Z / ZBA records at the same street address (10 P&Z records now carry a link;
matches are unverified). They appear on the Reviews phase and on project pages, and the trace system
understands them as a record set.

**Bugs I found in my own output while doing this (all fixed, with tests, now 33 passing):**
- a street number before "Apartments" was read as a unit count ("301 Old Bridgeport Avenue
  Apartments" became 301 units);
- one application's paragraph ran into the next one's, borrowing its unit count;
- "30 apartment buildings" and "MAP 47 - LOT 75" were read as unit counts;
- the address matcher linked Oak Hill Estates (390 *Shelton* Ave) to a *Long Hill* Ave project, so
  matches now need the same street number AND street name;
- a mixed-use project (40 homes plus an office and a supermarket) was dropped as non-housing.
The housing fix also added one P&Z record that had been missed (pzc:20-02, 5 units): 96 records now.

**Honest limits:** the city posts minutes for only about 9 wetlands meetings in 6.5 years, so most
wetlands applications have no recorded outcome, and absence here says little about what the
commission did. The agendas (34) were collected but are not parsed. State (DEEP) wetlands reports
are not collected. Same-address links are a heuristic.

## CP8: Collecting the missing data sources
Asked to collect every source that was marked "not collected yet". What happened, source by source:

| Source | Result | Why |
|---|---|---|
| State permit counts (DECD, data.ct.gov) | **Collected**: all 170 towns, 1990-2025 | Open data, no login |
| Statewide parcel / CAMA records | **Collected** for Shelton: 2022, 2024, 2025, 2026 (about 16.5k parcels each) | Open data. Owner, mailing and sale-party columns deliberately not requested (private individuals). 2023 file has a different layout and was skipped |
| Inland Wetlands minutes and agendas | **Collected and parsed** (see CP9): 9 real minutes, 34 agendas (not parsed) | Same Shelton site. 2 more files are not PDFs (likely Word) and were not collected |
| Legal notices of decision | Already collected (P&Z 9, ZBA 20) | Not parsed yet |
| Court case look-up (CT Judicial Branch) | **Not collected** | The site's robots.txt disallows all automated access except legal notices. I will not scrape it. Needs a manual lookup, a records request, or a data-sharing agreement |
| Shelton permit portal (OpenGov) | **Not collected** | The portal address redirected to an unrelated status page. Needs checking in a real browser, or a records request for the application log |
| Meeting video | **Not collected** | Hosted on YouTube. Needs downloading and transcribing video: a separate, heavy job |
| Developer survey, land transfers, zoning-reader link, DEEP wetlands reports | **Not collected** | Need people (survey), the town land-records system, a join with the zoning reader output, or a request to DEEP |
| Aerial imagery / footprints | **Not collected** | Different method (image processing) |

**New in the app:** Permit and Built phase pages now show real data with traced numbers
(state permits by year; parcel homes by year built; 2020-2024 compared three ways).

**Lead found (not a conclusion):** parcel records show 278 homes built in 2025, 252 of them one
apartment parcel at 453 River Road, which matches approval 23-17 (Oct 2023) by address. The score
uses housing counts only through Dec 2024, so that building falls outside the window the sheet uses.
Caveats: the year built is assessor-entered; the address match is unverified; the window HUD will
actually use is not specified in the sources I have. Parcel records for 2020-2024 total 199 homes
against 576 net homes in the Census counts and 729 permits, which shows the parcel file lags
(especially for apartments) and cannot be treated as ground truth.

## CP7: Every number is traceable
**Built:** a provenance system. Numbers across the Portfolio, town overview, pipeline funnel,
nine phase pages, projects list, project pages and analysis tools are clickable (dotted underline).
Each opens a trace page with the equation (values filled in), its inputs (each clickable to a
deeper node), the records behind it, and full citations; every evidence page now has a copyable
citation. Score nodes bottom out in spreadsheet cells and published sources; counts bottom out in
record sets whose records each cite the minutes (application heading and decision motion); days,
continuances and units bottom out in dated minutes quotes with page, original URL and SHA-256.

**Verified by script (`npm run trace:check`):** 435 distinct clickable numbers, 868 trace pages
followed, 0 mismatches between the number shown and the traced value, 0 trace pages without a
citation, 396 evidence pages linked from traces all open and carry a citation block.

**Bugs the check caught in my own work:** "Multifamily (5+)" counted 0 on its trace page ("+" was
read as a space); several displayed values formatted differently from their trace value; zero-count
nodes had no citation. All fixed.

**Honest limits (read before relying on "every number"):**
- Not every digit on screen is traceable: dates in tables, "N of M shown" in the projects subtitle,
  evidence-index counts, page numbers and the 1-5 access ratings (my own judgment from the Phase 0
  audit) are plain text.
- A chain ending at the research team's spreadsheet stops at the spreadsheet. Its own underlying
  sources (Census address counts, HUD USPS data) are named in its column headers but I did not
  re-download them, so the numbers below the spreadsheet are unverified by me.
- Statute and bill citations (CommunityScale, NLC, Himes one-pager, Market Urbanism, CGS 8-7d via
  Justia 2015 and DEEP) are secondary or dated sources. The enacted text of Section 213 and the
  current text of 8-7d are not verified. The trace pages say so.
- The CDBG bonus proration is not reproduced (method unknown); its trace ends at the sheet cell.
- Concern counts rest on keyword matching; the trace shows every record and quote, but the
  matching itself is a heuristic.

## CP6: Bigger audit (40 projects, stratified)
Sampled 40 records (12 approved, 10 unknown, 8 denied/withdrawn, 4 open, 6 ADU/ZBA) and judged each
against the raw minutes lines (verdicts in `data/shelton/audit.json`; sheet generator
`scripts/audit-sheet.ts`). Sample is stratified, so do not read the totals as population rates.

| Verdict | Count |
|---|---|
| Correct (outcome, units, dates as far as checkable) | 27 |
| Error (at least one wrong field) | 7 |
| Unverifiable from the minutes alone | 5 |
| Uncertain (conflicting dates) | 1 |

**Errors by kind** (7 records; 24-18 had two problems): 4 outcome missed (the project was decided but shows Unknown/Open: 22-25, 22-15,
24-18, 26-04); 1 wrong decision date (26-15, a bond approval); 1 not a housing project (24-18,
a text amendment); 1 wrong units (ADU "400" from a permit number); 1 non-application counted
(an ADU discussion). **Zero wrong outcomes among the records labelled Approved, Denied or
Withdrawn**; every outcome error is a decided project shown as Unknown or Open.

**Fixed:** bond/extension motions no longer count as decisions; ADUs are 1 home; a discussion item
is no longer an ADU request; a garbled agenda-list heading hiding a text amendment now goes to the
policy list. **Not fixed:** denial wording like "Aye to deny" under a combined heading (24-18), an
applicant withdrawing only the residential component (22-15), two applications decided in one
block (26-04), and approvals referenced only later (22-25).

**So what:** about 1 in 7 "Unknown/Open" records is really decided. Approval/denial rates among
decided applications are trustworthy as far as this sample can tell; the share of applications with
no recorded decision (about a quarter) is overstated. Counts after the fixes: 95 records (was 100).

## CP5: Full corpus, ZBA, fresh audit (final state of this build session)
**Data:** 527 Shelton documents collected, 0 failed after one retry (the town's server returned
transient HTTP 500s on 11 files the first time). 270 P&Z minutes, 24 ZBA minutes, plus agendas
and legal notices. Text extracted for all; scanned files OCR'd. Built: **100 housing applications
and requests** (96 P&Z, 4 ZBA), 7 zoning text amendments, 450 events, 1,013 quotes (all verified
word for word against document text). 29 unit tests pass; production build passes; a crawl of 700
pages found no broken pages and no "NaN"/"undefined" text.

**What the Shelton data says (65 full-process applications, Jan 2020 to Aug 2026):**
- 54 (83%) reached a public hearing; 45 have a recorded decision.
- Of 45 decided: **34 approved (76%), 3 denied (7%), 8 withdrawn (18%).** Shelton rarely denies.
- **46% (25 of 54) of applications that reached a hearing were continued at least once.**
- Median 74 days from first appearance in the minutes to decision (36 applications).
- 16 applications have no decision in the minutes.
- So in the minutes data, friction shows up as continuances and withdrawals, not denials. That is a
  *hypothesis worth testing*, not a conclusion: Shelton is a Stick town with slow *growth*, and the
  likelier gap may be between approval and building (permit and completion data are not collected
  yet). I have no evidence on that gap.

**Fresh random audit (14 P&Z projects, new seed, after the CP4 fixes) plus all ZBA records:**
- 8 of 14 fully verified correct against the minutes (outcome, units, dates).
- 1 clear error: a re-subdivision of a *commercial* lot counted as housing with "3 units" (fixed,
  with a test). Not re-sampled after the fix.
- 2 could not be verified as housing from the heading alone ("type unclear").
- 4 have outcome "Unknown". Three of those are real: continued indefinitely at the applicant's
  request (fixed to show as a continuance), or the final vote is recorded under a heading without
  the application number. I did not find a wrong *outcome* among the ones that have one.
- **Read this as: decided outcomes look reliable; coverage of decisions is the weak spot (about a
  quarter of applications are "Unknown").** Sample is small (n=14), so treat any accuracy figure
  as rough.

**Known gaps (be skeptical of anything that depends on these):**
- **ZBA coverage is thin.** Only 24 ZBA minutes files are online for 2020-2026 (the board meets
  monthly, so roughly 80 would be expected), and only 4 housing items were found. Small-lot
  variances are probably under-counted. ZBA legal notices and agendas are not parsed.
- No data after the decision: appeals, permits, completions (the plan's phases 6 to 8).
- Unit counts come from the application heading; they can change before approval. Lot splits count
  lots, not homes.
- Several records can describe one building (initial approval, final plans, modifications). Final
  plans are excluded from the headline numbers; modifications are not.
- Concern detection is keyword matching (a lead generator, not a measurement).
- Durations start at the first minutes that mention an application, not the filing date.
- Only Shelton. Other towns' pages say "not built yet".
- Not checked: mobile layout, accessibility beyond basics, performance with large data.
- The score is an estimate from public data, not HUD's official run, and I did not read the
  enacted statute text.
- Process caveat: the "5 hours" is wall-clock for me; I cannot measure it precisely. I stopped
  when the data was complete, the audit was done and the build was clean.

**Suggested next steps, in order:** (1) a second, larger hand audit (30 or more projects) to get a
real accuracy number; (2) parse ZBA agendas and legal notices to fill the ZBA gap; (3) add permit
data (OpenGov portal or records request) and parcel-year comparison for phases 7 and 8; (4) repeat
for Norwalk, which has an open site and a meeting hub.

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
After the fixes I re-sampled a fresh random set; see CP5 for the result.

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
