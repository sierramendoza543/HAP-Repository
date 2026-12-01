# Build Now Tracker (pilot: Shelton, CT)

Shows where housing applications stall in a town, and why, with every number linked to a quote in
a source document. Built for the Build Now Act (Section 213 of the 21st Century ROAD to Housing
Act) focus towns in Connecticut's 4th District. Today it has real data for **Shelton** only.

## Run it

```bash
npm install
npm run dev          # http://localhost:3320
npm test             # scoring math, statistics, parser tests
npm run build        # production build (also type-checks)
```

## What is real, and where it comes from

| Page | Data | Source |
|---|---|---|
| Portfolio, town overview | Build Now status, score, grant change, homes vs. the line | The research team's entitlement spreadsheet (`data/entitlement.json`, built by `scripts/build-scoreboard.ts`). Score math in `src/lib/score.ts`. |
| Pipeline, phases, projects, analysis, evidence | Shelton Planning & Zoning Commission applications, hearings, votes, concerns | Minutes posted at shelton-ct.gov, collected by `scripts/collect-shelton.ts` and parsed by `scripts/build-projects.ts` |

Also collected: state permit counts, Shelton parcel records (`npm run collect:state`), wetlands minutes (parsed; coverage is thin).
Not built yet: wetlands agendas, appeals (court data cannot be scraped), project-level permits, other towns.

## Rebuilding the data

```bash
npm run build:scoreboard -- "<path to the .xlsx>"   # scoreboards
npm run collect:shelton -- 2020 2026                 # download minutes (polite, resumable, OCRs scans)
npm run build:projects                               # events, projects, evidence
npm run crawl                                        # with `npm run dev` running: checks every page
```

The collector needs `pdftotext`, `pdfinfo`, `pdftoppm` (poppler) and `tesseract` on the PATH.
Downloaded PDFs go in `work/` (git-ignored, large). The evidence viewer serves them from there; if
a file is missing it redirects to the original on shelton-ct.gov.

## How the evidence guarantee works

Every event, unit count and "concern" stores a verbatim quote. `build-projects.ts` checks that each
quote appears word for word in the document's extracted text and records the page. The evidence
page then opens the real PDF and highlights it. For scanned PDFs the text comes from OCR, so the
viewer shows the page but cannot highlight; compare by eye.

## Click any number to see where it comes from

Numbers with a dotted underline open a **trace page** (`/town/shelton/trace?id=...`). It shows the
exact equation with the values plugged in, the inputs (each clickable and traced further), the
records behind it, and full citations. Chains end at one of: a verbatim quote in a source document
(with page, original URL, file hash and a highlighted-viewer link), a cell in the research team's
spreadsheet, a cited statute or published source, or a stated tracker rule. Trace ids are built in
`src/lib/trace.ts`; `npm run trace:check` (with `npm run dev` running) verifies that every
clickable number equals the value on its trace page and that every trace page cites a source.

## Known limits

- Concerns are detected by keyword matching on commissioners' sentences. Treat them as leads.
- Unit counts are read from the application heading; they can differ from the final approved size.
- Durations run from the first minutes that mention an application, not the filing date.
- Several records can belong to one building (initial approval, final plans, modifications).
- The score is an estimate from public data, not HUD's official calculation.

See `CHECKPOINTS.md` for the build log and self-review.
