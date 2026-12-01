# Phase 0 report: data audit (Nov 29, 2026)

Phase 0 of [the housing pipeline tracker plan](../housing-pipeline-tracker-plan.md). Three
questions: (1) are the plan's assumptions about data true, (2) what does each town publish, and
(3) can we actually rebuild a town's housing pipeline from public records?

Files in this folder:
- [source_inventory.csv](source_inventory.csv): all 17 towns, with platform, archive depth,
  video, permit portal, automated access, a score out of 10, and evidence links.
- [trumbull_2023_pipeline.csv](trumbull_2023_pipeline.csv): Trumbull's 2023 housing pipeline,
  rebuilt by hand. 22 events, each with a source link and a verbatim quote. All 22 quotes are
  checked automatically against the minutes text.

## 1. The answer: yes, with two caveats

The Trumbull test shows that public minutes are enough to rebuild a town's housing pipeline and
find where projects stall. It also turned up stall points that a plain approval rate would
hide (section 4). Two caveats:

1. **Minutes alone don't always give unit counts.** The largest 2023 Trumbull project has no
   unit count anywhere in the minutes. Unit counts need the application file, the legal notice
   or the building permit.
2. **6 of 17 town websites block scripted access** (Akamai or similar). This includes
   Westport and Stamford, two of the richest sources. We won't work around bot protection. For
   those towns we need a data agreement, human-paced collection, or another source (newspaper
   notices, FOIA, DECD).

## 2. The plan's "(verify)" items

| Item | Result | Source |
|---|---|---|
| CGS §8-7d clocks: hearing opens within 65 days of receipt, closes within 35 days, decision within 65 days after the hearing closes; total applicant-consented extensions capped at 65 days | **Confirmed** against quoted statute text (2015 version); recheck the current text before using it in the product | [Justia §8-7d](https://law.justia.com/codes/connecticut/2015/title-8/chapter-124/section-8-7d/), [DEEP 2015 legislation handout](https://portal.ct.gov/-/media/deep/water/wetlands/2015legislationhandoutpdf.pdf) |
| DEEP wetlands activity reports | **Confirmed, and better than expected.** Every municipal wetlands agency must file one form per action (CGS §22a-39(m), RCSA §22a-39-14). Withdrawn applications are excluded. DEEP launched an online, GIS-connected form in Feb 2026. This is a statewide feed of wetlands decisions. Next step: ask DEEP for the data | [DEEP status & trends page](https://portal.ct.gov/deep/water/inland-wetlands/inland-wetlands-and-watercourse--status-and-trends), [form template](https://portal.ct.gov/-/media/deep/water/wetlands/siwwarf-pdf-template.pdf), [2025 CEQ report](https://portal.ct.gov/ceq/ar-25-gold/2025-ceq-annual-report-ebook/land---preserved-land/wetlands) |
| Statewide parcel + CAMA layer | **Confirmed.** 2025 layer, CC0 public domain. Geometry for all 169 towns, assessor data for all but one. Yearly layers back to at least 2024, so snapshots can be compared year to year | [2025 layer](https://catalog.data.gov/dataset/connecticut-cama-and-parcel-layer-2025), [CT GIS Office](https://portal.ct.gov/datapolicy/gis-office/parcel-and-cama) |
| LocalView meeting-transcript dataset | **Exists**: 139,616 meeting videos from 1,012 places (2023 paper). CT town coverage not yet checked | [Nature Scientific Data](https://www.nature.com/articles/s41597-023-02044-y) |
| DECD permits by town | **Confirmed**: 1990–2024 on data.ct.gov; demolitions and unit types in the construction report | [permits](https://catalog.data.gov/dataset/annual-housing-permit-data-by-town-1990-2024), [construction report](https://catalog.data.gov/dataset/decd-annual-construction-report-1997-2024) |
| Court appeals | **Confirmed**: affordable housing appeals have their own case type, A05. Trumbull's minutes cite a docket number directly (CV-23-6119988-S), so the court record can be linked straight to the project | [CT Law Library](https://jud.ct.gov/LawLib/LawLibNews/Posts/Post.aspx?Id=5351) |
| Legal notices in newspapers | Still required for towns. Bills to allow posting on town websites instead were pending in 2026, so this could change. **Westport already posts its Legal Notices of Decision online** | [OLR 2026-R-0033](https://prdext2.cga.ct.gov/2026/rpt/pdf/2026-R-0033.pdf) |

## 3. What the 17 towns publish

**The finding that matters most for expansion: towns use only a few vendors.**

| Vendor | Towns | What it means |
|---|---|---|
| **OpenGov / ViewPoint Cloud** (permits) | Darien, Stamford, Stratford (ViewPoint URLs); Monroe, New Canaan, Ridgefield, Shelton, Wilton (OpenGov URLs) | **8 of 17 towns on one permit platform.** One connector covers half the district. Still to check: whether record search works without logging in |
| CivicPlus AgendaCenter (agendas/minutes) | Greenwich, Trumbull, Easton (Darien and Norwalk use CivicPlus sites with other meeting tools) | Same URL scheme everywhere, so one scraper. Greenwich and Trumbull archives go back to at least 2018 |
| Granicus (websites) | Stamford, Westport, Weston, Wilton | All four block scripted requests |
| CitySquared (permits) | Fairfield, Greenwich | |
| Other permit systems | Bridgeport (Tyler EnerGov), Westport (Accela) | Both are common nationally, so worth building for US scale |
| No online permit portal found | Norwalk, Redding, Weston, Easton, Trumbull | Use DECD totals + FOIA application logs |

Video exists in some form in 14 towns (YouTube, Vimeo, Champ, Granicus, Zoom links). It was not
found for Greenwich, Trumbull or Shelton.

### Scores (out of 10)

Five points, 0–2 each: minutes online, archive depth, video, permit portal, automated access.
Anything not yet checked scores 0, so low scores partly mean "not yet checked".

| Score | Towns |
|---|---|
| 8 | Westport, Darien |
| 7 | Bridgeport, Norwalk, Greenwich, New Canaan, Fairfield |
| 6 | Trumbull, Stamford, Monroe, Ridgefield |
| 5 | Shelton, Easton, Stratford |
| 2–4 | Wilton (4), Weston (3), Redding (2) |

## 4. The Trumbull 2023 test

Source: all 21 P&Z and ZBA minutes Trumbull posted for 2023. 5 of the 21 were scanned images and
needed OCR. Every row in the CSV links to the minutes file and quotes it word for word.

**What we found: 9 housing projects + 1 court appeal + 3 town-wide policy actions**

| Outcome | Projects |
|---|---|
| Approved | 6: Main St mixed-use (Trumbull/Monroe line), 18 Botsford ADU, 110 Porters Hill 3-lot subdivision, Marshall Ave new home, 17 Tamarack ADU, 91 Evelyn ADU (on the second try) |
| Denied | 1: 544 Booth Hill lot split (**denied twice**, May and December) |
| Withdrawn | 1: 10 Walnut Ave, new home on an undersized lot |
| Unknown | 1: 4833 Madison Ave ADU. Continued to June 21, then never appears in the minutes again |

**Where small housing stalls in Trumbull: the variance stage (ZBA)**
- Every new home or lot split on a small lot needed variances, because the zones require ½- or
  1-acre lots. That puts ordinary infill housing in front of the ZBA.
- **The ZBA needs 4 of 5 votes** (CGS §8-7). In March, 91 Evelyn St won a 3–2 majority and was
  still denied. It was approved in August only after it was made smaller: 154 days later.
- **110 Porters Hill Rd** was continued 3 times at the ZBA, then went to P&Z. From the first
  hearing in these records (Mar 1) to final approval (Oct 18) was **231 days** for 2 new lots.
- **Reasons cited in denials:** neighborhood character (both 544 Booth Hill denials), lot size
  consistency ("Sweetbriar is entirely comprised of 1-acre lots"), no hardship shown, and
  neighbor views/mass and a feared apartment (91 Evelyn). These fit the plan's reason codebook.

**A stall point at the policy level:** in January, P&Z revised Trumbull's **moratorium on
multi-family residential rental housing** (4–1). A moratorium never appears as a denied project,
because nobody applies. **The plan needs a "policy events" track next to the project funnel.**

**Data problems we hit (and how to handle each)**

| Problem | Fix |
|---|---|
| P&Z and ZBA both number files "23-NN", so "23-12" is two different applications | Project ID = town + board + file number; link across boards by parcel |
| Largest project has no unit count in the minutes | Pull unit counts from application files, notices or permits |
| 5 of 21 minutes are scanned images | OCR step (tesseract worked fine) |
| Missing months (no P&Z minutes for Mar/Jul/Sep; no ZBA for Feb/Jul/Sep) | Check agendas for cancellations before calling a month missing |
| Items that disappear after a continuance (4833 Madison Ave) | A "lost" status; follow up with town staff |
| Minutes contradict each other: the Aug 2 minutes call 91 Evelyn's earlier denial "2022", but the record is Mar 1, 2023 | Trust the primary record for that date; flag conflicts for review |

## 5. Pilot recommendation

| Pick | Why | Risk |
|---|---|---|
| **Trumbull** | Open archive back to 2018+, method proven end to end, mid-size town with a multifamily moratorium and a lot of ZBA activity | No permit portal or video → use DECD + FOIA for permits |
| **Norwalk** | City volume, open access, YouTube linked for every meeting | Meeting hub only starts in 2025; no permit portal |
| **Westport** *(if a data agreement is possible)*, else **Greenwich** | Westport has the best records: minutes back to 1999, decision notices posted, Accela, Champ video. Greenwich is open with a deep archive and the repo's zoning work | Westport blocks scripted access, so it needs the town's or Himes's office's help |

Changes from the plan's first suggestion: Redding drops out (score 2). Stamford waits for a data
agreement, like Westport.

## 6. What's still open

1. Can OpenGov/ViewPoint, Accela and EnerGov portals be searched without logging in? This
   decides whether one connector really covers 8 towns.
2. Ask DEEP for the wetlands activity data (2026 online form), by town.
3. Check LocalView coverage for the 17 towns.
4. Archive depth for the towns marked "Not yet checked".
5. **For Himes's office:** would they ask Westport and Stamford for data access (or a feed), and
   ask all pilot towns for 2020–present application logs?
6. The plan's question 1 still stands. Trumbull shows that ADUs and single-lot infill are most of
   a town's housing activity. Excluding them would leave very little data.
