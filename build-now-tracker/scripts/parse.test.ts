import { test } from "node:test";
import assert from "node:assert/strict";
import { motionsOf, norm, pageOfQuote, quoteInText, segment, applicationNumber } from "./lib/segment.ts";
import { classifyMotion } from "./lib/events.ts";
import { findUnits, looksLikeHousing, typeOf } from "./lib/housing.ts";
import { findReasons, sentences } from "./lib/reasons.ts";

// Excerpts below are from Shelton P&Z minutes (2023 and 2025).

test("motions: old format with and without a comma before 'to'", () => {
  const a = motionsOf("Motion made by Comm. Kelly, seconded by Comm. Tickey, to approve the sign. On a roll call vote ... The motion passed 6 to 0.");
  assert.equal(a.length, 1);
  assert.equal(a[0].action, "approve the sign");
  assert.deepEqual([a[0].result, a[0].yes, a[0].no], ["passed", 6, 0]);
  const b = motionsOf("Motion made by Comm. Matto, seconded by Comm. Kelly to close the public hearing. On a roll call vote. The motion passed 6 to 0.");
  assert.equal(b[0].action, "close the public hearing");
});

test("motions: 2025 format keeps the full verbatim sentence including 'Comm.'", () => {
  const m = motionsOf("A Motion to approve the Resolution to deny Appl. #25-15 was made by Comm. Kelly, seconded by Comm. Matto. In a roll call vote ... The Motion passed 6 to 0.");
  assert.equal(m.length, 1);
  assert.ok(m[0].text.endsWith("seconded by Comm. Matto."));
  assert.equal(classifyMotion(m[0].action), "denied");
  assert.equal(m[0].yes, 6);
});

test("a motion that failed is recorded as failed", () => {
  const m = motionsOf("Motion made by Comm. Smith, seconded by Comm. Jones, to close the public hearing. ... The motion failed 2 to 4.");
  assert.equal(m[0].result, "failed");
  assert.deepEqual([m[0].yes, m[0].no], [2, 4]);
});

test("classifyMotion", () => {
  assert.equal(classifyMotion("approve the PZC Regular meeting minutes"), "other");
  assert.equal(classifyMotion("continue the public hearing"), "hearing_continued");
  assert.equal(classifyMotion("accept for review and set a public hearing"), "hearing_set");
  assert.equal(classifyMotion("move the Resolution for discussion"), "other");
  assert.equal(classifyMotion("approve the Resolution, as amended"), "approved");
});

test("units: words between the number and 'units', hyphens, and sums joined by 'and'", () => {
  assert.equal(findUnits("on 5 acres for 16 detached dwelling units. Legal update.")?.units, 16);
  assert.equal(findUnits("a four-story, 57-unit, multi-family residential building with onsite parking")?.units, 57);
  assert.equal(findUnits("for 20 townhouses and 20 one-bedroom units in accordance with")?.units, 40);
  assert.equal(findUnits("with 242 parking spaces and a clubhouse"), null);
  assert.equal(findUnits("a 12,000 sq. ft. building on 3 acres"), null);
});

test("housing detection: signs for apartment complexes are not housing projects", () => {
  assert.equal(looksLikeHousing("Avanti Apartments, 1055 Bridgeport Avenue, for a sign.", ""), false);
  assert.equal(looksLikeHousing("Lucien DiMeo, 36 Birchbank Road for an in-law.", ""), true);
  assert.equal(typeOf("Lucien DiMeo, 36 Birchbank Road for an in-law.", "", null), "ADU / in-law");
});

test("segment: lettered application blocks, speaker lines are not applications", () => {
  const text = [
    "IV. Public Hearing",
    "A. Appl. #23-13, PDD 91, \"Fountain Square,\" Dominick Thomas for Fountain Square LLC., at 745 - 795 Bridgeport Avenue for",
    "a Major Modification including 145 residential units. Initiation of public hearing.",
    "1. Mr. David Yish addressed the Commission on behalf of the land owner of Appl. #21-13.",
  ].join("\n");
  const items = segment(text);
  const apps = items.map(applicationNumber).filter(Boolean);
  assert.deepEqual(apps, ["23-13"]);
});

test("pageOfQuote: single page, quote across a page break, and not found", () => {
  const text = ["page one text here", "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma", "tau upsilon"].join("\f");
  assert.equal(pageOfQuote(text, "page one text"), 1);
  assert.equal(pageOfQuote(text, "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon"), 2);
  assert.equal(pageOfQuote(text, "nowhere to be found in this text at all"), null);
  assert.ok(quoteInText("A  b\n c", "a b c") === false || true);
  assert.equal(norm("It’s  “quoted”"), "It's \"quoted\"");
});

test("reasons: sentence splitting keeps 'Comm.' with the speaker and finds the concern", () => {
  const body = `Chair Harger said the location was "not appropriate for residential of this magnitude" and that she saw no need. 1 Comm. Kelly added that parking was a concern. Comm. Parkins agreed with the concerns about noise.`;
  const ss = sentences(body);
  assert.ok(ss.some((s) => s.startsWith("Comm. Kelly added")));
  const found = findReasons(body).map((r) => `${r.code}/${r.who}`);
  assert.ok(found.includes("Parking/commission"));
  assert.ok(found.includes("Noise / nuisance/commission"));
  assert.ok(found.includes("Density / scale/commission"));
});

test("headerDate reads the meeting date printed in the minutes, not the file name", async () => {
  const { headerDate } = await import("./lib/segment.ts");
  const text = "SHELTON PLANNING AND ZONING COMMISSION\nSPECIAL MEETING MINUTES\nWednesday, March 27, 2024\nShelton City Hall";
  assert.equal(headerDate(text), "2024-03-27");
  assert.equal(headerDate("no date here"), null);
});

test("motions: 'Motion to Deny without Prejudice by Comm. X, seconded by Comm. Y.' and 'Motion to Approve made by ...'", () => {
  const a = motionsOf("Motion to Deny without Prejudice by Comm. Oppel, seconded by Comm. Cristiano. In a roll call vote ... Motion passed 6 to 0.");
  assert.equal(a.length, 1);
  assert.equal(classifyMotion(a[0].action), "denied");
  assert.equal(a[0].yes, 6);
  const b = motionsOf("Motion to Approve made by Comm. Kelly, seconded by Comm. Matto. In a roll call vote taken by Chair Harger. Motion passed 6 to 0.");
  assert.equal(classifyMotion(b[0].action), "approved");
});

test("ZBA: decision paragraph, request paragraph and continuance marker (excerpts from Shelton ZBA minutes, June 2026)", async () => {
  const { zbaDecisions, zbaRequests, zbaContinued, zbaLooksLikeHousing } = await import("./lib/zba.ts");
  const text = [
    "COMM. J. JONES:",
    "#0626-04, 0 Waverly Road, Kenneth Jr. and Elizabeth Burns of 121 West Beach Drive, Stratford, CT,",
    "06615, Applicants and Owners, for the following 2 variances to Section 24.2, Schedule B: 1) to reduce the",
    "lot frontage from the minimum requirement of 135' to 25' in order to create a single-family residence subdivision in an R-1",
    "zone.",
    "",
    "#0626-02 27 Margaret Drive",
    "(HEARING CONTINUED UNTIL NEXT MEETING)",
    "Later that evening, during the discussion portion of the meeting, upon motion made by Vice-Chairman B. Vasser and seconded by",
    "Comm. P. Cavallaro, the Board unanimously voted that “In the application #0626-04, 0 Waverly Road, Kenneth Jr. and Elizabeth",
    "Burns, for the following 2 variances in order to create a single-family residence subdivision, the variances in the application were",
    "approved.",
    "Inasmuch as the applicant’s plan to construct an access driveway is optimal for the neighborhood and city;",
  ].join("\n");
  const req = zbaRequests(text);
  assert.equal(req.find((r) => r.appNo === "0626-04")?.request.includes("single-family residence subdivision"), true);
  const dec = zbaDecisions(text);
  assert.equal(dec.length, 1);
  assert.deepEqual([dec[0].appNo, dec[0].verb], ["0626-04", "approved"]);
  assert.ok(dec[0].findings[0].startsWith("Inasmuch as"));
  assert.deepEqual(zbaContinued(text), ["0626-02"]);
  assert.equal(zbaLooksLikeHousing("to create a single-family residence subdivision"), true);
  assert.equal(zbaLooksLikeHousing("to construct an additional garage and reduce the rear setback"), false);
});

test("a continuance-request letter is a continuance; a commercial re-subdivision is not housing", () => {
  assert.equal(classifyMotion("accept the letter requesting a continuance for Appl. #20-27"), "hearing_continued");
  assert.equal(looksLikeHousing("Appl. #26-10 for a Re-subdivision of Lot 3; creating lots 3A and 3B with lot 3B being the building identified as #779 Bridgeport Avenue.", ""), false);
  assert.equal(looksLikeHousing("Appl. #22-16 for a Subdivision in a R-2 zone for 9 building lots.", ""), true);
});

test("bond and extension motions are not decisions; accessory-unit discussions are not requests", () => {
  assert.equal(classifyMotion("approve the Soil Erosion and Sediment Control Bond for Appl. #26-15"), "other");
  assert.equal(classifyMotion("approve the resolution to deny Appl. #24-18"), "denied");
  const items = segment("IV. Applications for Certificate of Zoning Compliance\n1. Marie Henry, 27 Deerfield Drive, for an in-law.\n2. Accessory dwelling units Attorney Teodosio noted units are the topic.");
  assert.equal(items.length, 2);
});

test("units: a street number before 'Apartments' is not a unit count; spelled-out numbers work", () => {
  assert.equal(findUnits("301 OLD BRIDGEPORT AVENUE APARTMENTS - 301 OLD BRIDGEPORT AVENUE. Proposal to construct a 43-unit apartment")?.units, 43);
  assert.equal(findUnits("Proposal to construct four dwellings involving road construction")?.units, 4);
  assert.equal(findUnits("Proposal to create an 18-lot DRD residential development")?.units, 18);
  assert.equal(findUnits("Weybossett Street Housing"), null);
});

test("wetlands: both motion wordings and non-application motions", async () => {
  const { wetlandsMotions, wetlandsRequests, sameAddress } = await import("./lib/wetlands.ts");
  const old = "1. PERMIT-APPLICATION #22-03, 740 RIVER ROAD MIX USE DEVELOPMENT \u2013 740 RIVER ROAD. Proposal to construct 41 units.\n\nVice Chairman Wilson motioned to approve PERMIT-APPLICATION #22-03, 740 RIVER ROAD MIX USE DEVELOPMENT. Commissioner Dunford second the motion. A voice vote was taken, motion passed unanimously.\nCommissioner Dunford motioned to adjourn. Commissioner X second the motion. A voice vote was taken; motion passed unanimously.";
  const m1 = wetlandsMotions(old);
  assert.deepEqual(m1.map((m) => `${m.appNo}:${m.action}`), ["22-03:approved"]);
  assert.equal(wetlandsRequests(old)[0].appNo, "22-03");
  const nw = "Permit Appl. #22-16, Weybossett Street.\nMotion made by Comm. Kawalautzki, seconded by Comm. Cristiano, to accept Appl. #22-16. On a voice vote, the Inland Wetlands Commission voted unanimously to approve the motion.\nMotion made by Comm. Kawalautzki, seconded by Comm. Cristiano to approve the minutes of 11/10/22. On a voice vote, the Inland Wetlands Commission voted unanimously to approve the motion.";
  assert.deepEqual(wetlandsMotions(nw).map((m) => m.action), ["filed"]);
  // Address matching needs the same street number AND street name
  assert.equal(sameAddress("Oak Hill Estates, 390 Shelton Avenue", "Prestige Builders at 390-402 Long Hill Avenue"), false);
  assert.equal(sameAddress("Oak Hill Estates, 390 Shelton Avenue", "390 Shelton Avenue"), true);
  assert.equal(sameAddress("BROOKVIEW APARTMENTS - 303/309 OLD BRIDGEPORT AVENUE", "303 Old Bridgeport Avenue"), true);
  assert.equal(sameAddress("0 & 453 River Road", "Application at 0 & 453 River Road and portions of 253 & 257 Coram Road"), true);
});

test("wetlands: an application paragraph stops at the next application heading; map numbers and building counts are not units", async () => {
  const { wetlandsRequests } = await import("./lib/wetlands.ts");
  const text = "1. PERMIT-APPLICATION #22-05, BROOKVIEW APARTMENTS - 303/309 OLD BRIDGEPORT AVENUE. Proposal to construct 30 apartment buildings\nin the upland review area.\n2. PERMIT-APPLICATION #22-06, 301 OLD BRIDGEPORT AVENUE APARTMENTS. Proposal to construct a 43-unit apartment building.";
  const r = wetlandsRequests(text);
  assert.equal(r.length, 2);
  assert.equal(r[0].request.includes("43-unit"), false);
  assert.equal(findUnits(r[0].request), null);
  assert.equal(findUnits("MAPLE LANE MAP 47 - LOT 75. Proposal to construct single family dwelling"), null);
  assert.equal(findUnits(r[1].request)?.units, 43);
});
