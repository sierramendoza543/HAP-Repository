# Housing Pipeline Tracker: where housing projects stall, and why

A plan for HAP's next tool. The zoning reader answers *what the rules say*. This tool answers
*what happens to real projects*: every proposal a town receives, every step it goes through, where
it stops, and the reasons on the record.

Status: plan only. Nothing is built yet. Items marked **(verify)** were unconfirmed when this was
written. **Phase 0 is done.** See [phase0/phase0_report.md](phase0/phase0_report.md) for what was
confirmed, the 17-town source inventory, a hand-built Trumbull 2023 pipeline and the revised
pilot pick. **Updated pilot (Build Now Act focus):** Shelton, Norwalk and Stamford; see
[focus_towns_build_now.md](focus_towns_build_now.md).

---

## 1. The lesson from the zoning reader, and how this plan avoids it

The zoning reader was hard because each town writes its zoning code differently: different
structure, different terms, different formats. An AI model had to read 17 unrelated documents
and squeeze them into one schema.

**This plan starts from data that state law already makes uniform.** Connecticut law requires
every town to produce the same kinds of records at the same steps:

| Required by state law | What it gives us | Same in every town? |
|---|---|---|
| Legal notice of each P&Z / ZBA / wetlands **decision**, published in a newspaper (CGS §8-3, §8-26, §8-28) | A near-complete list of every decision, with outcome | Yes: short, formulaic text |
| Legal notice of each **public hearing** | When hearings opened and on what | Yes |
| Meeting **minutes** within 7 days and **votes** within 48 hours (CGS §1-225) | Who voted which way, conditions, stated reasons | Mostly: the format varies but the content is required |
| Statutory **decision clocks** (CGS §8-7d: hearing opens within 65 days, closes within 35, decision within 65; limited extensions) **(verify)** | A fixed yardstick for "stalled" | Yes |
| **Appeals** to Superior Court (CGS §8-8, §8-30g) | Which denials were challenged and how they ended | Yes: one statewide court system |
| Building permits reported to **Census / DECD** | Units actually permitted, by town and year | Yes |

So the AI's job shrinks from "understand a whole zoning code" to small, repeatable tasks:
"Is this two-paragraph legal notice an approval or a denial, for how many units, at what
address?" That is much easier to do reliably, and much easier to check.

Rule carried over from the zoning reader: **every number on the site links to a verbatim quote in
a source document** (page/section + link), checked automatically. No quote, no number. The number
shows as "unconfirmed" instead.

---

## 2. What we measure: the housing pipeline

The unit of analysis is a **project**: a proposal to create one or more net new homes on one
site. Each project is a timeline of **events**, and each event sits at one stage:

```
 0. Eligibility        Is it allowed as-of-right, or does it need a special permit,
                       variance or zone change? (← zoning reader + district maps)
 1. Pre-application    Informal / pre-app review (when towns record it)
 2. Application        Filed with P&Z, ZBA, Inland Wetlands, Architectural Review, Historic
 3. Referrals          Health district / septic, WPCA sewer capacity, fire marshal,
                       state traffic (OSTA), regional planning
 4. Public hearing     Opened → continued (n times) → closed
 5. Decision           Approved · approved with conditions · approved with fewer units ·
                       denied · WITHDRAWN · expired
 6. Appeal             Filed → settled / sustained / dismissed (8-30g or standard)
 7. Building permit    Applied → issued
 8. Built              Construction start → certificate of occupancy
```

**Failures we track on purpose**, because simple "approval rate" numbers miss them:

- **Withdrawals.** Applicants often withdraw before a vote they expect to lose. In many towns this
  is probably the main way projects die, and it never shows up as a "denial".
- **Unit shrinkage.** A project proposed at 40 units and approved at 22 is a partial failure.
  Measure funnels in **units** as well as projects.
- **Endless continuances.** Hearings continued 4+ times, or decisions past the statutory clock.
- **Approved but never built.** Approval issued, no building permit or CO within N years.
- **Projects that never apply.** We can't see these directly. A proxy: as-of-right capacity
  (zoning reader) compared with what actually gets proposed.

### Stats the dashboard shows (per town, per district, compared across towns)

- Share of proposed units and projects that reach each stage (a funnel chart).
- **Where projects stop:** "In Town X, 41% of multifamily proposals since 2020 ended at the
  hearing stage, mostly by withdrawal."
- **Why:** reasons cited in denials, conditions and withdrawals, ranked. "Traffic was the most
  cited reason, in 9 of 17 denials." Two separate views: *reasons the commission put in its
  decision* and *concerns raised by the public at hearings*.
- **How long:** median days in each stage, against the statutory clock.
- **Appeals:** how often denials are appealed and who wins (especially 8-30g).
- **Zoning link:** outcomes for as-of-right projects compared with special-permit and variance
  projects. This ties the new tool to the zoning reader: "projects that needed a special permit
  were 3× more likely to fail."
- Every stat shows its **n** (sample size). Small towns may have about 20 projects in 5 years,
  so stats with small n are labeled clearly and pooled across years.

---

## 3. Data sources

Sources are grouped by how easily they scale. **Tier A** covers every CT town with no per-town
work, so every town gets a baseline on day one. Lower tiers add depth town by town.

### Tier A: statewide, structured (no per-town work)

| Source | What it gives | Stage | Notes |
|---|---|---|---|
| [DECD Annual Housing Permit Data by Town, 1990–2024](https://catalog.data.gov/dataset/annual-housing-permit-data-by-town-1990-2024) and [DECD Annual Construction Report](https://catalog.data.gov/dataset/decd-annual-construction-report-1997-2024) | Units permitted and demolished per town per year, by unit type | 7 | Census through 2017, DECD survey from 2018. Also on the [DECD housing data page](https://portal.ct.gov/decd/content/about_decd/research-and-publications/01_access-research/exports-and-housing-and-income-data) |
| **Census Building Permits Survey** (monthly, by place) | Same, monthly, every US place | 7 | Same source in every state, so it carries over directly to US expansion |
| [DOH Affordable Housing Appeals List](https://portal.ct.gov/doh/doh/programs/affordable-housing-appeals-listing) | % affordable units per town (8-30g exemption), yearly since 2002 | context | Also: 8-30g **moratorium** applications and decisions posted by DOH |
| **CT Judicial Branch case look-up** | Every land-use appeal: parties, dates, outcome, documents for e-filed cases. Affordable housing appeals have their own case type, **A05** | 6 | Statewide and uniform. Superior/Appellate/Supreme opinions add reasoning |
| **Statewide parcel + CAMA layer** (CT OPM / CT ECO) **(verify current year)** | Every parcel: units, year built, use code | 0, 8 | Compare year-over-year snapshots to detect new homes that were actually built |
| **DEEP inland wetlands activity reports**: towns must report each wetlands action to DEEP **(verify access)** | A statewide log of wetlands decisions | 2–5 | Could be a uniform statewide feed for a common bottleneck |
| CHFA / HUD LIHTC databases, DOH funding rounds | Affordable projects funded, with addresses | 1, 7 | Funded projects are a good "should have been built" list |
| National Zoning Atlas / zoning reader output | As-of-right vs. permit-required, by district | 0 | Already built |

### Tier B: same format in every town, needs light AI extraction

| Source | What it gives | Stage |
|---|---|---|
| **Legal notices of decision** (CT Insider/Hearst papers: Stamford Advocate, The Hour, Greenwich Time, Westport News; Ridgefield Press, Wilton Bulletin, etc.; many towns re-post them on their own sites) | Every decision: application #, address, outcome, conditions. **This is the backbone of the project list** | 4–5 |
| **Legal notices of hearing** | Hearing dates and applications on the agenda | 4 |
| **Agendas + minutes** (P&Z, ZBA, IWWC, ARB, Historic) | Continuances, withdrawals, votes, conditions, stated reasons | 2–5 |
| **Town 8-30j Affordable Housing Plans** | Each town's own list of planned and pipeline projects | 1 |
| **Plans of Conservation and Development** | Often cited as a reason for denial; context for reasons | 5 |

Agendas and minutes vary in format, but they are hosted on a **small number of platforms**:
CivicPlus AgendaCenter, Granicus, Legistar (which has a public API), CivicClerk, Municode
Meetings, or plain PDF folders. We write **one connector per platform, not one per town**.
Adding a town becomes a config file in most cases.

### Tier C: per-town systems, the richest data and the most work

| Source | What it gives | Notes |
|---|---|---|
| **Online permit / land-use portals** (Phase 0: 8 of 17 towns use OpenGov/ViewPoint; others use CitySquared, Accela, EnerGov, or nothing) | Application dates, status, reviews by department, permit issuance | Vendor per town still to confirm. Again: one connector per vendor |
| **Meeting video**: YouTube channels, local public-access TV, Zoom recordings | *What people actually said* at hearings | Transcribe (Whisper), split by speaker, tag concerns. The best source for "why", since minutes are often thin |
| **Application files**: staff reports, traffic studies, applicant narratives | Staff recommendation compared with the outcome | Often attached to agendas |

### Tier D: creative / outside sources (fill gaps, cross-check)

- **FOIA requests for permit and application logs.** Under CT FOIA any town must provide its
  application log as a record. This is the most reliable fallback when there is no portal. A
  request or partnership through **Rep. Himes's office** to town planners is likely faster than
  scraping, and town staff can confirm our project list (see Phase 4).
- **Local news**: CT Insider, Patch, CT Mirror, Westport Journal, Greenwich Free Press, Good
  Morning Wilton, The Ridgefield Press. Contentious projects get covered. Use these for
  timelines, quotes and cross-checking that we haven't missed a project.
- **Advocacy and industry groups**: Desegregate CT, Open Communities Alliance, Partnership for
  Strong Communities, HBRA of CT, Fairfield County's Center for Housing Opportunity. They may
  have project lists and developer contacts.
- **Developer survey / interviews**: a short structured survey of developers active in CT-4
  ("where did your last project stall?"). It's the only way to see projects that were abandoned
  before anyone applied.
- **Land records / deed transfers**: a site sold soon after a denial or withdrawal is a signal
  the project was abandoned.
- **Satellite and footprints** (HAP stage 5): NAIP imagery, Microsoft/Overture building
  footprints to confirm construction actually happened.
- **Real estate listings**: new-construction listings as a "built" signal.
- **National meeting-transcript datasets** for US expansion: e.g. the *LocalView* dataset of
  local government meeting transcripts from YouTube, Council Data Project. **(verify coverage)**
- **Commercial permit aggregators** (e.g. Shovels, BuildZoom) as a paid option for national
  scale. Price this before relying on it.

### Is there enough data? A Phase 0 test

The tool is only as good as the project list. Before building any dashboard, Phase 0 checks for
each pilot town:

1. Can we build a project list for 2020–present from decision notices + minutes?
2. Does it match the **DECD permit totals** for the same years (units approved should be at or
   above units permitted, with a lag)?
3. Does a town planner agree it's complete?

If a town fails, we either use FOIA logs or drop it from the pilot. **We pick pilot towns by
data quality, not just interest.**

---

## 4. How the pieces fit (architecture)

```
  Sources ──► Connectors ──► Raw archive ──► Extraction ──► Linking ──► Events DB ──► Stats ──► Dashboard
  (Tier A–D)  (per platform,  (every file      (small AI      (match by     (projects +    (funnels,    (reuse the
              config per      saved with hash, tasks + rules, parcel ID,    events, each   reasons,     zoning site)
              town)           date, URL)       quote required) address,     with a source  durations)
                                                               app #)       quote)
```

**Key design choices**

1. **One town = one config file**, like `data/towns/<slug>.json` today. It lists the town's
   sources and which connector handles each (`agenda: civicplus`, `permits: qscend`,
   `video: youtube:@NorwalkCT`, `notices: ctinsider`). Tier A sources need no config. Expanding
   to a new town is mostly filling in this file.
2. **A shared event schema** (`project`, `event`, `reason`, `source_quote`) that never varies by
   town. Town differences live in the connectors, not in the analysis.
3. **Linking is the hard part.** The same project appears in a hearing notice, three sets of
   minutes, a court case and a building permit, often with different spellings of the address.
   Normalize every address to a **parcel ID** using the statewide parcel layer, and use the
   application number when there is one. Matches below a confidence threshold go to a review
   queue.
4. **AI extraction is narrow and checked.** Each task reads one short document and returns
   structured fields *plus the verbatim quote* supporting each field. Code then confirms the quote
   exists in the source text (the same check the zoning site already does). Fields that fail are
   flagged, never guessed.
5. **A fixed reason codebook** (about 15–20 codes) so "most cited reason" is comparable across
   towns. Draft codes: traffic/safety, parking, density/scale, neighborhood character,
   height/bulk, wetlands/environment, stormwater/drainage, septic/sewer capacity, water supply,
   school impact, fire/emergency access, historic, architectural design, inconsistent with POCD,
   incomplete application, procedural/notice defect, 8-30g health-and-safety finding, property
   values, other. Each reason is tagged with **who** cited it (commission decision, staff, public)
   and the quote.
6. **Accuracy is measured.** Hand-code a gold set of ~100 documents from the pilot towns and
   report extraction accuracy before publishing any stat. Re-test when prompts or models change.
7. **Storage.** Raw files in object storage (or a local folder in the pilot) with content
   hashes. Events in SQLite/DuckDB for the pilot, Postgres when we expand. JSON-in-git worked for
   180 zoning variables but won't work for thousands of events.
8. **Freshness.** A scheduled job pulls new notices, agendas and court filings weekly. This is
   the same idea as the zoning site's "check for changes" button, but automatic.

### What we reuse from the zoning reader

- The **verbatim-quote verification** and PDF citation viewer (`SourceViewer`, the pdf.js
  highlight).
- **Source hashing / change detection** (`scripts/hash_sources.py`).
- The **Next.js dashboard** shell, town pages and the cross-town heatmap layout.
- **District maps / GeoJSON**: put each project on the map and tag its zoning district.
- **Zoning variables + NZA data** as the stage-0 "eligibility" layer.
- **MunicipalMCP** (Municode access) for towns whose codes and meetings sit on Municode.

---

## 5. Phases

### Phase 0: Data audit (≈2 weeks), no app work
- For **all 17 CT-4 towns**, fill in a source inventory: meeting platform, permit portal vendor,
  video availability, years of minutes online, newspaper of record, FOIA contact. Score each
  town's data completeness.
- Confirm every **(verify)** item in this plan.
- Hand-build the 2023 project list for **one** town end to end to test the method.
- Output: a source inventory sheet + pilot town recommendation.

### Phase 1: Statewide baseline (≈2–3 weeks)
- Ingest Tier A for all CT towns: DECD/Census permits, 8-30g list, court land-use appeals,
  CAMA snapshots.
- Every CT-4 town gets a baseline page: units permitted by year, demolitions, affordable %,
  appeals filed and won. This is useful even before the pipeline data exists.

### Phase 2: Pilot deep ingestion, 2–3 towns (≈6–8 weeks)
- Connectors for the pilot towns' platforms (notices, agendas/minutes, portal, video).
- Back-fill **2020–present** (5+ years gives a usable n).
- Extraction + linking + review queue. Hand-check the gold set.

**Suggested pilot mix.** Superseded by Phase 0: the pick is now Trumbull, Norwalk, and Westport
(if a data agreement is possible) or Greenwich. See the Phase 0 report. Original suggestion:
- **A city with high volume**: Norwalk or Stamford. Many applications, so stats are meaningful
  quickly.
- **An affluent suburb with a history of 8-30g fights**: Westport or Greenwich (Greenwich zoning
  work is already in progress).
- **A small, low-growth town**: Redding or Wilton (Redding zoning files are already in the repo).
  Tests whether the method works where data is thin.

### Phase 3: Analysis + dashboard (≈3–4 weeks, overlaps Phase 2)
- Funnel, reasons, durations, appeals and zoning-link views. Sample size and a source quote on
  every number.
- A **project page** for each project: a timeline of every event with links to the documents.
  Staff will use this for case lookups ("what happened to 15 Main St?").

### Phase 4: Validation with towns + Himes's office (≈2 weeks)
- Send each pilot town's project list to its planning staff to confirm or correct.
- Walk the office through it, then collect what they actually want to ask.

### Phase 5: Expansion
- **Rest of CT-4**: mostly config files, since the platform connectors already exist.
- **All of CT**: Tier A is already statewide, and the same newspapers and platforms recur.
- **Other states**: the Census permit data, legal-notice and meeting-platform connectors carry
  over. State-specific parts are the statute clocks, the court system and the affordable-housing
  law (8-30g → e.g. MA 40B, NJ Mount Laurel). Keep those in a per-state config.

---

## 6. Risks and how we handle them

| Risk | Mitigation |
|---|---|
| Newspaper notices behind paywalls (Hearst) | Towns often re-post notices on their sites; CT State Library archives; FOIA; ask the town clerk |
| Older minutes missing or scanned images | OCR; FOIA for the record; limit back-fill to years with good coverage and say so on the page |
| Permit portals block bots or need logins | FOIA/partnership exports; rate-limited, polite scraping only; never use credentials |
| Withdrawals not recorded consistently | Minutes + agenda "removed" items + absence of a decision notice → "presumed withdrawn" with a flag |
| Small n in small towns | Pool years; show n; avoid percentages below an n threshold |
| AI mis-reads | Narrow tasks, quote verification, gold-set accuracy, human review queue |
| Linking errors (same project counted twice) | Parcel-ID matching, review queue, planner validation |
| **Privacy**: residents named in hearing minutes and video | Report concerns in aggregate by reason code; don't build profiles of individual speakers; don't publish names of private residents |
| Political sensitivity: towns may push back on being ranked | Show facts with sources, not scores; give towns a chance to correct the record before publishing (Phase 4) |
| Statute changes (CT housing laws change often, e.g. 2025–26 sessions) | Statutory clocks and rules live in a dated config, not in code |

---

## 7. Questions for Himes's office

1. Should "housing project" include single-family homes and ADUs, or only 2+ unit / multifamily?
   (This changes n a lot. The suggestion is to include everything and segment by size.)
2. Is the main audience the office's own staff (case lookups, briefings) or the public?
3. Can the office help get permit and application logs from town planners directly?
4. How far back: 2020, or back to the 2017 or 2021 CT housing law changes?
5. Should the tool tie into ROAD to Housing Act benchmarks (HAP stage 4: predicting which towns
   will miss targets)? The pipeline data is the input that prediction needs.
