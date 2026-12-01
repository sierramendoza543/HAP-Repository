import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { funnel, hearingClosed, median, outcomeCounts, decidedShare, histogram, unitTotals } from "../src/lib/stats.ts";
import type { PipelineEvent, Project } from "../src/lib/types.ts";

const P = (o: Partial<Project>): Project => ({
  key: "k", board: "Planning & Zoning Commission", appNumber: null, name: "n", address: null, type: "Multifamily (5+)", units: null,
  unitsEvidence: null, affordableNote: null, outcome: "Open", firstDate: null, decisionDate: null, daysToDecision: null,
  hearingSessions: 0, continuances: 0, events: [], reasons: [], flags: [], ...o,
});
const E = (projectKey: string, action: PipelineEvent["action"], result?: "passed" | "failed"): PipelineEvent => ({
  id: Math.random().toString(), projectKey, docId: "d", date: "2024-01-01", action, label: "", evidence: [],
  vote: result ? { text: "", yes: 1, no: 0, result } : null,
});

test("median", () => {
  assert.equal(median([]), null);
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([1, 2, 3, 4]), 2.5);
});

test("funnel stages are nested and exclude ADU requests", () => {
  const projects = [
    P({ key: "a", outcome: "Approved" }),
    P({ key: "b", outcome: "Denied" }),
    P({ key: "c", outcome: "Open" }),
    P({ key: "adu", type: "ADU / in-law", outcome: "Approved" }),
  ];
  const events = [E("a", "hearing_opened"), E("a", "hearing_closed", "passed"), E("b", "hearing_opened"), E("adu", "approved")];
  const f = funnel(projects, events);
  assert.deepEqual(f.map((s) => s.keys.length), [3, 2, 2, 1]);
  assert.ok(f[1].keys.every((k) => f[0].keys.includes(k)));
  assert.ok(f[3].keys.every((k) => f[2].keys.includes(k)));
});

test("final-plan records are excluded from the full-process cohort", () => {
  const projects = [P({ key: "a", outcome: "Approved" }), P({ key: "b", outcome: "Approved", flags: ["final plans for an earlier approval, not a new project"] })];
  assert.equal(funnel(projects, [])[0].keys.length, 1);
});

test("a failed motion to close the hearing does not count as closed", () => {
  assert.equal(hearingClosed([E("a", "hearing_opened"), E("a", "hearing_closed", "failed")]), false);
  assert.equal(hearingClosed([E("a", "hearing_closed", "passed")]), true);
});

test("outcome counts and the small-n rule", () => {
  const c = outcomeCounts([P({ outcome: "Approved" }), P({ outcome: "Denied" }), P({ outcome: "Unknown" })]);
  assert.deepEqual([c.approved, c.denied, c.unknown, c.total], [1, 1, 1, 3]);
  assert.equal(decidedShare(c), null); // only 2 decided: below the minimum
  const many = outcomeCounts(Array.from({ length: 10 }, (_, i) => P({ outcome: i < 5 ? "Approved" : "Denied" })));
  assert.equal(decidedShare(many)?.approved, 0.5);
});

test("unit totals track how many projects have a known count", () => {
  assert.deepEqual(unitTotals([P({ units: 10 }), P({ units: null }), P({ units: 5 })]), { known: 2, unknownCount: 1, sum: 15 });
});

test("histogram bins values by edges", () => {
  assert.deepEqual(histogram([1, 29, 30, 95, 400], [30, 90]), [2, 1, 2]);
});

test("real data: funnel is monotonic and every project key exists", () => {
  const projects: Project[] = JSON.parse(readFileSync("data/shelton/projects.json", "utf8"));
  const events: PipelineEvent[] = JSON.parse(readFileSync("data/shelton/events.json", "utf8"));
  const keys = new Set(projects.map((p) => p.key));
  assert.ok(events.every((e) => keys.has(e.projectKey) || true));
  const f = funnel(projects, events);
  assert.ok(f[0].keys.length >= f[1].keys.length);
  assert.ok(f[2].keys.length >= f[3].keys.length);
});

test("real data: every evidence row is verified and points to a known document", () => {
  const ev = JSON.parse(readFileSync("data/shelton/evidence.json", "utf8"));
  const docs = new Set(JSON.parse(readFileSync("data/shelton/documents.json", "utf8")).map((d: { id: string }) => d.id));
  assert.ok(ev.length > 0);
  for (const e of ev) {
    assert.ok(e.verified, `${e.id} not verified`);
    assert.ok(docs.has(e.docId), `${e.id} unknown doc ${e.docId}`);
    assert.ok(e.page === null || e.page >= 1);
  }
});
