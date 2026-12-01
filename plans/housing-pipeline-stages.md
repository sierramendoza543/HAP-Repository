# The housing pipeline, stage by stage

How every data type fits into the life of a housing project, what can block or help a project
at each stage, and what the platform will show the housing team. This builds on the
[main plan](housing-pipeline-tracker-plan.md) and the [Phase 0 report](phase0/phase0_report.md).

**Evidence rule (applies to everything below):** every number the platform shows can be clicked
down to the list of projects behind it, and every project down to verbatim quotes in the source
documents. No source → the number is shown as "unconfirmed", never estimated.

**How to read "blockers/helpers":**
- **Seen** means observed in the Phase 0 Trumbull test, with a source quote.
- **Law** means it comes from state statute.
- **Test** means a hypothesis the platform will measure. It is not a conclusion yet.

---

## The map

```
 ┌─ POLICY TRACK (runs alongside every stage) ─────────────────────────────────────────┐
 │  moratoria · zoning text amendments · affordable housing plans · POCD · state law    │
 └──────────────────────────────────────────────────────────────────────────────────────┘
   0 RULES      1 PRE-APP     2 APPLICATION  3 REVIEWS      4 HEARING     5 DECISION    6 APPEAL     7 PERMIT     8 BUILT
   zoning code  site control  filed with     wetlands,      opened,       approved /    court        building     construction,
   (what's      (informal     P&Z, ZBA,      health/septic, continued,    denied /      challenge    permit       CO, units
   allowed)     review)       wetlands       sewer, traffic closed        withdrawn                  issued       on the ground
```

At each stage, the platform answers one question: **of the projects (and units) that reached
this stage, how many got through, how long did it take, and what stopped the rest?**

---

## Stage 0: Rules (what the zoning allows)

**Question:** Is housing allowed here as-of-right, or does it need a special permit, variance or
zone change?

| Data | Source |
|---|---|
| Zoning code, by district | Town regulations (existing zoning reader) |
| Zoning atlas metrics | National Zoning Atlas / CT Zoning Atlas |
| District maps | Town GIS (already in the repo for several towns) |

**What can block:**
- **Seen:** minimum lot sizes force infill to the ZBA. Every Trumbull new-home and lot-split
  case in 2023 needed lot-size or setback variances.
- **Test:** special-permit requirements for multifamily, parking minimums, height caps.

**What can help:**
- **Test:** as-of-right multifamily or ADUs; mixed-use overlay zones. Trumbull's one large 2023
  project used a mixed-use overlay and was approved 4–0.

**What the platform shows:**
- **% of land where 2+ units are as-of-right** (from the zoning reader)
- **Key chart:** approval rate and median days for *as-of-right vs. special permit vs.
  variance* projects. This connects the rules to real outcomes.

## Policy track (runs alongside all stages)

**Question:** What did the town change, and did it open or close the pipeline?

| Data | Source |
|---|---|
| Moratoria, text amendments | Minutes + legal notices |
| Affordable Housing Plan (CGS 8-30j, required of every town) | Town site, OPM |
| Plan of Conservation & Development | Town site |
| 8-30g affordable % | DOH yearly list |

**What can block:**
- **Seen:** Trumbull revised its moratorium on multifamily rental housing (Jan 2023, 4–1). A
  moratorium never shows up as a denial, because no one applies.

**What can help:**
- **Seen:** Trumbull streamlined its accessory apartment rules (May 2023).

**What the platform shows:**
- Policy timeline under the permit trend line
- Count of pro- vs. anti-housing text changes
- Months under moratorium

## Stage 1: Pre-application

**Question:** What gets proposed at all, and what never gets proposed?

| Data | Source |
|---|---|
| Pre-application reviews (some towns) | Minutes / agendas |
| Developer survey | Our own survey |
| Land sales after a denial | Town land records |
| Funded affordable projects | CHFA/HUD LIHTC lists |

**Blockers and helpers:**
- **Test:** how much housing the zoning allows vs. what actually gets proposed (the "never
  applied" gap).

**What the platform shows:**
- Proposals per year per 1,000 homes, compared across towns
- Survey: "where did your last project stall"

**Coverage:** weakest stage. Pre-application meetings are recorded inconsistently.

## Stage 2: Application filed

**Question:** What came in: type, size, which board?

| Data | Source |
|---|---|
| Agendas + minutes | Town sites |
| Legal notice of hearing | Newspapers, sometimes town sites |
| Application records | Permit portals (where they exist) |
| Pending-applications pages | e.g. New Canaan |

**Blockers and helpers:**
- **Test:** applications rejected as incomplete; long gaps between filing and first hearing.

**What the platform shows:**
- Applications by type and size (ADU / 1 unit / 2–4 / 5+ / 8-30g)
- Share that need the ZBA vs. P&Z only

## Stage 3: Reviews and referrals

**Question:** Which outside review slows or stops a project?

| Data | Source |
|---|---|
| Wetlands decisions | DEEP activity reports (statewide form) + wetlands commission minutes |
| Health/septic, sewer capacity, fire, traffic, regional referrals | Mostly *mentioned* in minutes and staff reports |
| Engineering comments | Minutes (Trumbull includes them for every item) |

**Blockers and helpers:**
- **Test:** wetlands, sewer capacity and septic as hidden blockers in small towns; state traffic
  review for large projects.

**What the platform shows:**
- Which review each project went through
- Days added per review
- Projects stopped at a review

## Stage 4: Public hearing

**Question:** How long does the hearing take, and what does the public say?

| Data | Source |
|---|---|
| Hearing opened / continued / closed | Minutes |
| Hearing notices | Legal notices |
| What was said | Meeting video → transcript |
| Public comment summaries | Minutes |

**What can block:**
- **Seen:** repeated continuances. 110 Porters Hill was continued 3 times at the ZBA and took
  231 days from first hearing to final approval, for 2 new lots.
- **Seen:** applicants waiving the statutory clock (91 Evelyn).
- **Law:** CGS §8-7d deadlines are 65 days to open, 35 days to close and 65 days to decide.
  The platform can flag any project that runs past them.

**What can help:**
- **Seen:** applicants revising plans after meeting neighbors (91 Evelyn was approved on the
  second try).

**What the platform shows:**
- Median days in hearing, measured against the statutory clock
- Number of continuances per project
- **Public concern chart:** top concerns raised, by reason code

## Stage 5: Decision

**Question:** Approved, cut down, denied or withdrawn, and why?

| Data | Source |
|---|---|
| Decision + vote | Minutes |
| Legal notice of decision (required by statute) | Newspapers / town sites |
| Wetlands decisions | DEEP reports |

**What can block:**
- **Law, seen:** the ZBA needs 4 of 5 votes (CGS §8-7). 91 Evelyn won 3–2 and was denied.
- **Seen:** "neighborhood character" and lot-size consistency. Both 544 Booth Hill denials
  cited them.
- **Seen:** withdrawal before a vote (10 Walnut Ave).

**What can help:**
- **Test:** staff recommends approval; project includes affordable units.

**What the platform shows:**
- **Funnel by projects AND units**
- Withdrawal rate
- Unit retention (units approved ÷ units proposed)
- **Top reasons cited by the commission** (kept separate from public concerns)
- Vote margins

## Stage 6: Appeal

**Question:** Which decisions get challenged, by whom, and who wins?

| Data | Source |
|---|---|
| Court cases (type A05 = affordable housing appeal) | CT Judicial Branch case lookup |
| Settlements | Minutes (e.g. Trumbull, CV-23-6119988-S) |
| Court opinions | Judicial Branch / Justia |

**Blockers and helpers:**
- **Seen:** neighbors appealing an *approval*. Trumbull 22-23 was settled in 2023.
- **Law:** under 8-30g the town carries the burden of proof, which helps affordable projects.

**What the platform shows:**
- Appeal rate
- Outcomes (sustained / dismissed / settled)
- Months in court
- Appeals by neighbors vs. by developers

## Stage 7: Building permit

**Question:** Did approved projects actually pull permits?

| Data | Source |
|---|---|
| Permit records | Permit portals (OpenGov/ViewPoint, Accela, EnerGov, CitySquared) |
| Units permitted per town per year | DECD permit data; Census Building Permits Survey |

**Blockers and helpers:**
- **Test:** approved projects that never get permits (financing, costs, conditions).

**What the platform shows:**
- **Approved-but-not-permitted rate**
- Time from approval to permit
- Approved units vs. DECD-permitted units, year by year

## Stage 8: Built

**Question:** Did the homes get built?

| Data | Source |
|---|---|
| Certificate of occupancy | Building dept / FOIA |
| New units on a parcel | Statewide parcel + assessor layer, compared year to year |
| New structures | Building footprints / aerial imagery (HAP stage 5) |
| Demolitions | DECD demolition data |

**What the platform shows:**
- Net new units (built minus demolished)
- Years from application to completion
- Map of built vs. stalled projects

---

## Scores and visuals for the housing team

**One headline number per town, always shown with its parts:**

**Housing Process Friction Score (0–100).** A weighted mix of:
- withdrawal + denial rate
- median days from application to decision
- % of proposals needing a variance or special permit
- unit retention
- appeal rate
- approved-but-not-built rate

Each part is shown next to the score, and each part clicks down to its projects. The score is
for comparing towns; the parts are for action.

**Visuals:**
1. **Funnel / Sankey per town:** projects and units flowing through stages 2→8, with drop-offs
   labeled by reason.
2. **Stage-time bars:** median days per stage, with the statutory clock drawn as a line.
3. **Reasons chart:** top blockers, split into *commission decision* vs. *public comment* vs.
   *staff*.
4. **Town × stage heatmap:** where each town loses the most projects.
5. **Project timeline:** for any one project, every event in order with document links.
6. **Map:** projects colored by outcome, over the zoning districts.
7. **Rules vs. outcomes:** as-of-right vs. special permit vs. variance success rates.
8. **Trend:** approvals vs. DECD permits by year, with policy events marked.

**Small-number rule:** a percentage needs at least 10 projects behind it. Below that, the
platform shows counts ("2 of 3") and pools years.

---

## Every data type: coverage, structure, and how easy it is for Claude

**Coverage** is how many towns have it: of the 17 CT-4 towns in the repo, of CT's 169, and
nationally.

**Similarity** is how alike the data's format is from town to town.

**Ease** is rated 1–5 (5 = easiest) separately for *getting* the data (access) and for
*reading* it once we have it (extraction by Claude).

| Data type | Stages | Coverage: 17 CT-4 / 169 CT / US | How similar across towns | Access | Extraction | Notes |
|---|---|---|---|---|---|---|
| **DECD / Census permits** | 7 | 17 / 169 / all US places (Census) | Identical (one CSV) | 5 | 5 | Town totals only, not projects. Our check that we haven't missed projects |
| **Statewide parcels + assessor data** | 0, 8 | 17 / 169 (assessor data for all but 1) / most states have their own | Same layer, but towns don't all follow the schema | 5 | 4 | The key for linking records by parcel ID |
| **8-30g affordable %** | Policy | 17 / 169 / CT-only (other states have their own laws) | Identical | 5 | 5 | |
| **DEEP wetlands reports** | 3, 5 | 17 / 169 (required) / CT-only | Identical state form | 2 (request to DEEP) | 5 | Best uniform decision source if DEEP shares it |
| **Court cases** | 6 | 17 / 169 / every state has courts, different systems | Same system statewide | 3 (case lookup, no bulk download) | 4 | |
| **Legal notices of decision** | 4, 5 | 17 / 169 (required by law) / required in every state | Very similar: short, formulaic | 2 (newspapers often paywalled; some towns post) | 5 | Easiest to read; hardest to get in bulk |
| **Minutes + agendas** | 1–6 | 17 online (Phase 0) / 169 required by FOI law / required everywhere | Same content, different layouts; some are scans | 4 (11 of 17 open to automation; the 6 blocked need a data agreement or FOIA) | 4 (Trumbull test: 22/22 events quote-verified) | **The backbone.** Archive depth varies: Westport 1999+, Greenwich/Trumbull 2018+, Norwalk hub 2025+ |
| **Zoning code** | 0 | 17 / 169 / all | Very different per town | 4 | 2 | The zoning reader lesson. Reuse its output, don't redo it |
| **Affordable Housing Plans / POCD** | Policy | 17 / 169 required (some late; Trumbull's came about a year after the due date) / varies | Similar topics, free-form text | 4 | 3 | |
| **Permit portals** | 2, 7 | 12 of 17 have one (8 OpenGov/ViewPoint, 2 CitySquared, 1 Accela, 1 EnerGov) / many / many | Same *within* a vendor | 3 (login rules unconfirmed) | 4 | One connector per vendor |
| **Meeting video** | 4 | 14 of 17 have some / many / many (LocalView: 1,012 places) | Different hosts, same content | 3 | 3 | Needs transcription. Best source for public concerns |
| **Staff reports / application files** | 2–5 | Some towns attach them / varies / varies | Very different | 2 | 3 | Fills unit counts the minutes leave out |
| **Certificates of occupancy** | 8 | Not published statewide / — / varies | Different | 1 (FOIA) | 4 | Use parcel changes + imagery instead |
| **Aerial imagery / footprints** | 8 | All / all / all | Identical | 4 | 2 (needs image models, not text) | HAP stage 5 |
| **Developer survey** | 1 | Our own | Same (we design it) | 2 (response rates) | 5 | The only window into "never applied" |
| **LIHTC / CHFA funded projects** | 1, 7 | All / all / all (HUD) | Identical | 5 | 5 | |

**Bottom line:**
- **Available for any town with no per-town setup:** permits, parcels, 8-30g list, courts,
  wetlands reports (once DEEP shares them), and legal notices.
- **Available for any town with light setup (a config file):** minutes and agendas. This is
  where the stage-by-stage detail comes from, and the Trumbull test shows Claude reads them
  reliably.
- **Nice to have where it exists:** permit portals, video, staff reports.
- **The hard part is access, not reading.** Six CT-4 towns block automation, and newspaper
  notices are often paywalled. Those are solved by asking (Himes's office, FOIA, DEEP), not by
  more code.
