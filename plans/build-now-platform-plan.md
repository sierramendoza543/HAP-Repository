# Build Now Tracker: platform plan

**This is the current plan.** The earlier documents in `plans/` (main plan, stage map, Phase 0,
focus towns) are background research that this plan builds on.

## 1. What the platform is

A dashboard for Rep. Himes's housing team that answers three questions for each CT-4 town the
**Build Now Act** affects:

1. **Where does the town stand?** Its Build Now score, whether it gains or loses CDBG money, how
   much, and how many homes away it is from the line.
2. **Why?** Every housing project in the town, where each one stalled or failed, and the reasons
   on the record. Every number links to the source documents.
3. **What happens next?** A forecast of the town's future score, based on the projects in its
   pipeline today, plus the specific stuck projects and rules that would change the outcome.

## 2. The Build Now Act, as researched

It is Rep. Himes's bill. His office's one-pager calls it "Congressman Himes' Build Now Act". It
became Section 213 of the 21st Century ROAD to Housing Act, enacted July 11, 2026.

| Mechanism | What sources say | Sources |
|---|---|---|
| Score | **Housing Growth Improvement Rate (HGIR)** = (current growth − prior growth) ÷ (\|current\| + \|prior\|). Growth is annual housing-unit growth over two back-to-back 5-year windows. Range −1 to +1 | CommunityScale; Swift Build |
| Penalty | Below the median HGIR: CDBG cut, **10%** (NLC says "10% or less") | NLC, CommunityScale, Furth (Market Urbanism) |
| Bonus | Above the median: a share of the penalty pool, **up to 10%**. Budget-neutral | NLC, CommunityScale |
| High growth | ≥4% annual growth: protected from cuts, left out of the median | CommunityScale, Swift Build |
| Not covered | Low-cost places (rent at or below the 60th percentile AND home value below the US median), high rental vacancy, recent disasters, places without zoning power | CommunityScale, NLC, Furth |
| Timing | Starts around **FY2029**. HUD warns at-risk places, with a grace period (NLC: 2 years; Himes one-pager: 3 years) | CommunityScale, Furth, NLC, one-pager |
| Data HUD uses | Census address counts (Master Address File), which aren't public | CommunityScale |

**Where the sources conflict:** whether there is a neutral middle band around the median, the
exact penalty size, the grace period, and the disaster lookback. **Action:** pull the enacted
text of Sec. 213 from congress.gov in Phase 1 and treat it as the final word.

### Checking Erin's spreadsheet against the formula (done)

- **The score recomputes correctly.** Applying the formula to the sheet's own housing counts
  matches its "ImprovementRate" column within 0.05 for 1,174 of 1,175 places (median difference
  0.003). All 7 CT-4 towns match within 0.006.
- **The "Ineligible" label follows the low-cost rule.** "Home value below US median AND rent at or
  below the 60th percentile" reproduces it for 1,174 of 1,202 places. The other 28 look like the
  high-vacancy rule.
- **Carrot vs. Stick is one cutoff at about −0.12.** The highest Stick is −0.123 and the lowest
  Carrot (excluding high-growth places) is −0.121. That's what decides it. It isn't documented in
  the sheet, but it's consistent everywhere.
- **Conclusion:** the numbers are internally consistent and follow the law as summarized. One
  caveat: the sheet uses 2015–2024 public data, while HUD's first official run will use later
  years and non-public Census counts. So the labels are a **current snapshot**, not the final
  FY2029 result.

### What's at stake in the focus towns

Bonus/penalty amounts are from the sheet. "Homes vs. the line" is our calculation from the
sheet's numbers: how many more or fewer homes in 2020–24 would have put the town exactly at the
−0.12 cutoff.

| Town | Status | Bonus / penalty | HGIR | Homes vs. the line, 2020–24 |
|---|---|---|---|---|
| **Shelton** | **Stick** | −$19,103 | −0.204 | **~105 homes short** (built 576; needed ~681) |
| **Stamford** | Carrot | +$71,861 | −0.058 | only **~288 homes of cushion** (2,340 built) |
| Norwalk | Carrot | +$35,931 | +0.453 | ~830 cushion |
| Fairfield | Carrot | +$15,017 | +0.192 | ~233 cushion |
| Greenwich | Carrot | +$10,748 | +1.000 | safe (growth was negative before 2020) |
| Stratford | Carrot | +$4,238 | +0.523 | ~105 cushion. *Check whether it is in CT-4* |
| Bridgeport | Not covered (low cost) | — | — | baseline only |

**The two towns that matter most for the next HUD run:** Shelton, which is below the line, and
Stamford, which has the biggest bonus and a thin cushion. Stamford built fast in 2015–20, so it
has to keep up that pace to stay above the line.

## 3. What we deliver to Erin

| # | Deliverable | Format | When (weeks from start) |
|---|---|---|---|
| D1 | **Build Now Scoreboard:** status, dollars, HGIR, homes vs. the line for the 7 towns; plus a memo on the spreadsheet check and the formula | Dashboard page + 2-page PDF memo | Week 2 |
| D2 | **Town baseline pages:** permits 1990–2024, demolitions, new homes from parcel data, court appeals, 8-30g status | Dashboard pages | Week 4 |
| D3 | **Pipeline reports: Shelton + Norwalk.** Every housing project 2020–present, the funnel, where they stall, top reasons. All evidence-linked | Dashboard + PDF brief per town | Week 9 |
| D4 | **Pipeline reports: Fairfield, Greenwich, Stamford.** Stamford depends on access. Plus a cross-town comparison | Dashboard + briefs | Week 11 |
| D5 | **Forecast + action brief per town:** projected score range for the next HUD run, and the projects and rules that would move it | Dashboard + 1-page brief per town | Week 13 |
| D6 | **Monthly refresh:** new decisions, permits and alerts (e.g. "a 120-unit Shelton project was just continued for the third time") | Automatic dashboard update + email summary | Monthly from week 13 |
| — | **Data request letters** for Himes's office to send: Stamford data access, town application logs since 2020, the DEEP wetlands data | Drafted letters | Week 1 |

## 4. Phases

Each phase lists **what we build**, **how (mechanism / model)**, **what data**, and **how easy
the data is to get** (5 = public, download it today; 1 = need a request or a partner).

### Phase 1: Build Now Scoreboard (weeks 1–2) → D1

| Step | Mechanism | Data | Access |
|---|---|---|---|
| Load and check the sheet | Python, no AI. Recompute the HGIR and labels; flag any mismatch | Erin's spreadsheet | 5 (have it) |
| Pin down the law | Read Sec. 213 enacted text; encode the rules in one config file | congress.gov statute text | 5 |
| Homes vs. the line | Python: solve the formula for the growth that hits the cutoff | Sheet's housing counts | 5 |
| Refresh the inputs | Python pulls the same public series the sheet used | Census address counts, HUD/USPS address data, ACS (rent vacancy, home value), HUD rent data, HUD CDBG allocations | 5 |

No AI in this phase: it's arithmetic, and it has to be exactly reproducible.

### Phase 2: Statewide baseline (weeks 2–4) → D2

| Step | Mechanism | Data | Access |
|---|---|---|---|
| Permits + demolitions | Python download | DECD permit + construction reports (data.ct.gov); Census permit survey | 5 |
| New homes on the ground | Python + geospatial join: compare the 2023, 2024 and 2025 parcel layers; count parcels whose unit count went up | CT statewide parcel + assessor layer (public domain) | 5 |
| Court appeals | Scripted, rate-limited lookups by town name and case type | CT Judicial Branch case look-up | 3 (no bulk download) |
| Wetlands decisions | Request from DEEP; load their export | DEEP inland wetlands activity reports (one form per decision, online since Feb 2026) | 2 (needs request) |
| Affordable % | Python download | DOH 8-30g list | 5 |

### Phase 3: Project pipeline (weeks 3–9) → D3, D4

Towns in order: **Shelton → Norwalk → Greenwich → Fairfield → Stamford** (once access is
agreed).

| Step | Mechanism | Data | Access |
|---|---|---|---|
| 1. Collect documents | One collector per website platform (Qscend, CivicPlus, Revize, Granicus). Polite and rate-limited; never works around bot blocks. Each file saved with date, URL and hash | P&Z, ZBA and wetlands agendas + minutes 2020–present; legal notices of decision; staff reports where attached | 4 (Shelton, Norwalk, Greenwich, Fairfield are open; Stamford blocks automation, so 1 until there is an agreement) |
| 2. Text from scans | OCR (tesseract; worked on Trumbull's scanned minutes) | Scanned minutes | — |
| 3. Find the housing items | **Claude Opus 5.5** classifies each agenda item: housing or not, project type | Item text | — |
| 4. Pull the facts | **Claude Opus 5.5** with **structured output** (fixed JSON schema): address, board, file number, units, stage, event, date, outcome, vote, reason codes, and a **verbatim quote for every field** | Item text | — |
| 5. Check the quotes | Python, no AI: every quote must appear in the source text, or the field is marked "unconfirmed" | — | — |
| 6. Link into projects | Python: standardize addresses, match to the parcel ID in the state layer, key by town + board + file number. **Claude Opus 5.5** only for ambiguous matches; anything below threshold goes to a person | Parcel layer | 5 |
| 7. Permit status | One connector per permit vendor: OpenGov/ViewPoint (Shelton, Stamford), CitySquared (Fairfield, Greenwich). Norwalk has no portal, so use DECD + a records request | Permit portals | 3 (public search without login still to confirm) |
| 8. Accuracy gate | Hand-check 100 items per town before publishing. Target ≥95% of fields correct | Gold set we build | — |

### Phase 4: Analysis: where and why (weeks 8–11) → D3, D4

| Step | Mechanism | Data | Access |
|---|---|---|---|
| Funnel, stage times, withdrawal rate, unit retention, appeal rate | SQL / Python, no AI | Pipeline database | — |
| Reasons for denials and conditions | **Claude Opus 5.5** assigns codes from a fixed list of ~20 reasons, with a quote. A person checks a sample | Minutes, notices | 4 |
| What the public said | Open-source speech-to-text (e.g. Whisper) turns video into transcripts; **Claude Opus 5.5** codes concerns by reason, in aggregate only, never naming residents | Meeting video: Norwalk and Fairfield on YouTube, Greenwich/Shelton not found yet | 3 |
| Rules vs. outcomes | Python: join projects to zoning districts (zoning reader output) | Zoning reader data | 5 (already built) |
| Writing the town briefs | **Claude Opus 5.5** drafts from the computed numbers only. Every sentence must cite a number or project in the database. A person edits | Pipeline database | — |

### Phase 5: Forecast and "what would move the needle" (weeks 10–13) → D5

| Step | Mechanism | Data | Access |
|---|---|---|---|
| Stage odds and timing | Python statistics from each town's own history: the share of projects that move from each stage to the next, and how long each stage takes. Small-n towns borrow from the pooled 5-town average | Pipeline database | — |
| Projected homes | Simulation: run every project now in the pipeline forward thousands of times → a range of homes completed per year | Pipeline + permits | — |
| Projected score | Python: plug the projected homes into the HGIR formula → chance of being a Carrot or a Stick in the next HUD run | Phase 1 formula + Census counts | 5 |
| "What would move it" | Same simulation with specific stuck projects unstuck, e.g. "if the 3 Shelton projects continued past 90 days were decided, P(Carrot) goes from X% to Y%" | Same | — |

We deliberately use a simple, transparent model, not a black-box AI forecast. There are too few
projects per town for anything fancier, and staff need to be able to explain the numbers.

### Phase 6: Refresh and expansion (week 13 onward) → D6

- **Monthly job:** collect new documents, then run the extraction, quote checks and linking
  again; recompute scores; send an alert email.
- **Next:** the other 16 CT entitlement communities (the statewide data from Phase 2 already
  covers them). Then nationally: the Phase 1 scoreboard works for all 1,202 places right away,
  and the pipeline layer gets added town by town, starting with the 294 penalty places.

## 5. AI models and costs

**Default model for every AI step: Claude Opus 5.5** (`claude-opus-5-5`).
- **Structured output:** `output_config.format` with a JSON schema, so every extraction comes back
  in the same shape.
- **Batch API:** extraction isn't time-sensitive, so documents run through the Message Batches API
  at **50% of normal price**.
- **Prompt caching:** the long fixed instructions (schema, reason list, examples) are cached across
  thousands of items.
- **Our own quote check, not the API's citations feature:** citations can't be combined with
  structured output, so the Python step 5 above does that job.
- **Cheaper models are an option to test, not the default:**
  - Claude Haiku 5.5 for step 3 (sorting out housing items)
  - Claude Sonnet 5.5 for bulk extraction

  We'd switch only if they score the same on the 100-item hand-checked set. That's your call
  once we have the numbers.

**Not AI:** score math, statistics, quote checks, address/parcel matching (except ambiguous
cases), and the forecast. Anything that must be exactly reproducible is plain code.

## 6. Data access for each focus town

From the Phase 0 inventory.

| Town | Minutes online | Archive depth | Video | Permit portal | Automated access | Plan |
|---|---|---|---|---|---|---|
| Shelton | Yes (Qscend site) | Not yet checked | Not found | OpenGov | Open | Pipeline first |
| Norwalk | Yes (meeting hub + YouTube) | Hub from 2025; older on city site | YouTube | None | Open | Pipeline; permits via DECD + records request |
| Greenwich | Yes (AgendaCenter) | 2018+ confirmed | Not found | CitySquared | Open | Pipeline |
| Fairfield | Yes (Revize) | Not yet checked | YouTube | CitySquared | Open | Pipeline |
| Stamford | Yes (PDFs with application numbers) | 2022+ seen | Granicus | ViewPoint/OpenGov | **Blocked** | Needs a data agreement via Himes's office |
| Stratford | Yes | Not yet checked | YouTube | ViewPoint/OpenGov | Blocked | Scoreboard only until district is confirmed |
| Bridgeport | Yes | Not yet checked | YouTube | EnerGov | Open | Baseline only (not covered by the act) |

## 7. Open items

1. Pull the enacted Sec. 213 text to settle the conflicts: middle band, penalty size, grace
   period.
2. Confirm Stratford's district.
3. Stamford data access, through Himes's office.
4. Confirm the permit portals allow public search without logging in.
5. Find the earliest year of Shelton's and Fairfield's minutes archives.

## Sources

- [Himes one-pager (June 2026)](https://himes.house.gov/wp-content/uploads/2026/06/Build-Now-One_Pager.pdf)
- [CommunityScale: Build Now Act](https://docs.communityscale.io/docs/build-now-act)
- [NLC ROAD to Housing FAQs](https://www.nlc.org/resource/21st-century-road-to-housing-act-faqs/)
- [Salim Furth, "Build Now Act math & map"](https://marketurbanism.com/2026/08/26/build-now-act-math-map/)
- [Swift Build implementation guide](https://www.swiftbuild.ai/guides/road-to-housing-act-local-government)
- [Stateline (July 2026)](https://stateline.org/2026/07/24/landmark-federal-housing-law-tries-new-ways-to-boost-local-building/)
