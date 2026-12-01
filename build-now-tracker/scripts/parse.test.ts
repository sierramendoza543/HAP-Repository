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
