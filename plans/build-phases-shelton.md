# Building the Build Now Tracker for Shelton

**Town: Shelton, CT** (the one Stick town in CT-4, so the most important to explain).
Chosen because its website has a clean folder API: every year since 2004 has Minutes, Legal
Notices and Agendas for the Planning & Zoning Commission, and the files are plain PDFs. Greenwich
publishes agendas only, which don't record outcomes.

**Stack:** Next.js (App Router) + React + TypeScript. Data is plain JSON in git (same approach as
the zoning site), built by Node/TypeScript scripts. No database for the pilot.

**Rules I'm holding myself to**
- Every number on screen links to a verbatim quote in a source document. No quote → shown as
  "unconfirmed", never guessed. Quotes are checked by code against the extracted document text.
- Real data only in the product. Placeholders live only in the prototype.
- Checkpoint = commit on branch `build-now-tracker` + an honest entry in
  `build-now-tracker/CHECKPOINTS.md` (what works, what's weak, what I'd fix next).
- I review each checkpoint as a skeptical human reviewer would: run it, click through it, test it
  against the source documents, and write down what's wrong before moving on.

## Build phases (time-boxed to about 5 hours)

| # | Phase | Output | Time | Self-check at the checkpoint |
|---|---|---|---|---|
| B0 | Scaffold | Next.js + TS app, types, JSON data layer, layout shell, lint/typecheck/build pass | 0:30 | Builds clean; every route renders |
| B1 | Scoreboard (real numbers) | Shelton Build Now status, score, dollars, homes vs. the line, each input traced to Erin's sheet row | 0:40 | Recompute score independently; compare to sheet |
| B2 | Collect documents | Script that lists and downloads Shelton P&Z + ZBA minutes, legal notices and agendas (2020 on), extracts text, OCRs scans; manifest with hashes | 0:50 | File counts match the website listing; no empty texts |
| B3 | Extract projects | Housing-related agenda items → structured events (address, type, units, stage, outcome, vote, reason), each with a verbatim quote checked against the text | 1:10 | Quote check passes 100%; hand-audit a sample against the PDFs |
| B4 | Link and measure | Group events into projects; compute funnel, days per phase, withdrawal/denial rates, reasons | 0:40 | Spot-check three projects end to end; sanity-check the totals |
| B5 | Real UI | Overview, pipeline, phase pages, projects, project detail, analysis tools, all reading real JSON | 0:50 | Click every link; no placeholder text left |
| B6 | Evidence viewer | In-browser PDF viewer that opens the source page and highlights the quote | 0:30 | Every evidence link lands on the right highlighted text |
| B7 | QA and write-up | Tests for the scoring math and quote checks, full build, final self-review, README | 0:30 | Fresh clone can run it |

## What "done" looks like for Shelton
- A scoreboard that matches the formula and Erin's sheet.
- A project list covering Shelton P&Z (and ZBA if time allows) from 2020, with every project's
  timeline and a source quote behind every event.
- Funnel and phase pages showing where Shelton's projects stall and why, with the sample size
  stated and small-number rules applied.
- Known gaps listed honestly (for example: unit counts missing from minutes, scanned pages,
  years not covered).
