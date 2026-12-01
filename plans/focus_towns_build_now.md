# Focus towns: Build Now Act entitlement communities

Source: `Entitlement community eligibility and growth data v1115 (1).xlsx` (from Erin). Header row:
"Mercatus calculations". Two sheets: **Main data** (1,202 places nationwide) and **State
tallies**.

## What the spreadsheet is

It lists every **CDBG entitlement community** in the US: 1,202 places (cities, towns, urban
counties) that receive federal Community Development Block Grants directly. Each place is
labeled:

| Label | US count | Meaning (as the columns suggest; methodology to confirm with Erin/Mercatus) |
|---|---|---|
| **Carrot** | 307 | Would get a CDBG **bonus** (dollar amount and % given) |
| **Stick** | 294 | Would face a CDBG **penalty** (dollar amount given) |
| **Ineligible** | 601 | Neither. In CT, every Ineligible place has a median home value below the US figure in the sheet ($303,400) |

Columns, by group:
- **Growth:** housing counts from Census address data (Apr 2020, Dec 2024) and HUD/USPS
  address data (2015, 2020), with annual growth for 2015–20 and 2020–24
- **"ImprovementRate":** appears to compare 2020–24 growth with 2015–20 growth
- **Housing market:** rental vacancy, median home value, Small Area Fair Market Rent
- **Federal grants:** 2024 CDBG, HOME, ESG and HOPWA allocations

Connecticut has 23 entitlement communities: 7 Carrot, 3 Stick, 13 Ineligible.

## The CT-4 towns on the list

| Town | Label | CDBG bonus / penalty | Housing growth/yr 2015–20 → 2020–24 | Homes (Dec 2024) | Median home value | 2024 CDBG |
|---|---|---|---|---|---|---|
| **Stamford** | Carrot | **+$71,861** (7.5%) | 1.03% → 0.9% | 57,661 | $614,300 | $956,320 |
| **Norwalk** | Carrot | **+$35,931** (4.3%) | 0.26% → 0.7% | 36,993 | $535,000 | $844,001 |
| **Fairfield** | Carrot | +$15,017 | 0.32% → 0.5% | 22,296 | $738,000 | (blank) |
| **Greenwich** | Carrot | +$10,748 (1.5%) | −0.54% → 0.3% | 27,510 | $1,574,000 | $732,355 |
| **Stratford** | Carrot | +$4,238 | 0.04% → 0.1% | 20,510 | $344,200 | (blank) |
| **Shelton** | **Stick** | **−$19,103** (10% of CDBG) | 1.14% → 0.7% | 17,214 | $435,700 | $191,032 |
| **Bridgeport** | Ineligible | — | 0.004% → 0.4% | 61,598 | $252,400 | $3,202,556 |

Values are copied from the sheet. Growth rates are the sheet's own columns (2015–20 is the
*unadjusted* column). Stratford is in the repo's town list; check whether it is in Himes's
district. The other 10 CT-4 towns (Darien, Easton, Monroe, New Canaan, Redding, Ridgefield,
Trumbull, Weston, Westport, Wilton) are **not entitlement communities**, so this program
doesn't reach them directly.

**Two kinds of focus town:**
- **Shelton is the at-risk town.** Its growth slowed from 1.14% to 0.7% a year and it faces a
  penalty. This is exactly what the pipeline tool explains: *where in the process* Shelton's
  projects are stalling.
- **Stamford and Norwalk have the most to gain.** They have the biggest bonuses and the most
  housing activity, so they have the most projects to analyze. Fairfield, Greenwich and
  Stratford are smaller wins.

## What this changes in the plan

**1. New pilot pick.** It replaces the Phase 0 pick (Trumbull, Norwalk, Westport/Greenwich),
because Trumbull and Westport aren't entitlement communities.

| Pilot town | Why | Phase 0 data score | Access |
|---|---|---|---|
| **Shelton** | The only CT-4 Stick town. Most useful for showing where growth stalls | 5/10 | Open; OpenGov permits |
| **Norwalk** | Carrot, high volume, every meeting linked to YouTube | 7/10 | Open |
| **Stamford** | Largest bonus, largest city | 6/10 | **Blocks automation.** Needs a data agreement through Himes's office |

**Backups:** Greenwich (7/10, open, deep archive) or Fairfield (7/10, open), if Stamford access
doesn't come through. Trumbull stays as the method test case, since it's already done.

**2. The spreadsheet adds a final-outcome benchmark.** The pipeline tool explains *why* growth is
fast or slow. This sheet measures the growth itself and attaches dollars to it. On each town
page:
- **"Build Now status" card:** label, bonus or penalty, and growth before and after 2020, each
  linked to the spreadsheet row
- **Stage 8 (Built) check:** do our project-level completions add up to the sheet's net address
  growth? If not, we're missing projects.
- **Units-to-target number:** how many more homes a Stick town would need to become a Carrot.
  This needs the exact formula from Mercatus. Until we have it, the platform won't show it.

**3. It shows the platform can go national.** All 1,202 places use the same Census, HUD and grant
data, so every entitlement community gets a baseline page with no per-town work. That gives the
roll-out order beyond CT: the 294 Stick places first, since they have the most to lose.

## Questions for Erin

1. What exactly decides Carrot vs. Stick? The ImprovementRate ranges overlap (Carrot goes as low
   as −0.41, Stick as high as −0.12), so another factor is involved.
2. Fairfield and Stratford have a bonus but a blank 2024 CDBG amount. Why?
3. Is this version (v1115) final, or will the numbers change with the bill?
4. Can we cite the sheet publicly as "Mercatus calculations", or is it internal?
