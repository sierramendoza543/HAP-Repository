/**
 * Builds the Shelton pipeline data from collected minutes:
 *   data/shelton/evidence.json  verbatim quotes, each checked against the document text
 *   data/shelton/events.json    one event per motion or hearing mention
 *   data/shelton/projects.json  one project per application, with stage dates and reasons
 *
 * Usage: node --experimental-strip-types --no-warnings scripts/build-projects.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Evidence, EventAction, Outcome, PipelineEvent, Project, ReasonQuote, SourceDocument } from "../src/lib/types.ts";
import { headerDate, norm, pageOfQuote, quoteInText, segment, type Item } from "./lib/segment.ts";
import { eventsFromItem, type CandidateEvent } from "./lib/events.ts";
import { addressOf, findUnits, looksLikeHousing, nameOf, typeOf } from "./lib/housing.ts";
import { findReasons } from "./lib/reasons.ts";
import { zbaContinued, zbaDecisions, zbaLooksLikeHousing, zbaRequests } from "./lib/zba.ts";
import { sameAddress, wetlandsMotions, wetlandsRequests } from "./lib/wetlands.ts";

interface Annotation {
  housing?: boolean; // force in or out
  type?: Project["type"];
  units?: number | null;
  unitsQuote?: string;
  name?: string;
  note?: string;
}
const annPath = "data/shelton/annotations.json";
const ann: Record<string, Annotation> = existsSync(annPath) ? JSON.parse(readFileSync(annPath, "utf8")) : {};

const docs: SourceDocument[] = JSON.parse(readFileSync("data/shelton/documents.json", "utf8"));
// The date printed in the minutes beats the file name (file names contain typos, e.g. 03272027 for March 27, 2024).
let dateFixes = 0;
for (const d of docs) {
  const tp = `work/shelton/text/${d.id}.txt`;
  if (!existsSync(tp)) continue;
  if (d.dateFromName === undefined) d.dateFromName = d.date;
  const h = d.kind === "Minutes" ? headerDate(readFileSync(tp, "utf8")) : null;
  if (h && h !== d.date) dateFixes++;
  if (h) {
    d.date = h;
    d.dateSource = "header";
  } else {
    d.date = d.dateFromName ?? null;
    d.dateSource = "filename";
  }
}
writeFileSync("data/shelton/documents.json", JSON.stringify(docs, null, 1));
console.log(`document dates taken from the header and different from the file name: ${dateFixes}`);
const docById = new Map(docs.map((d) => [d.id, d]));
const textCache = new Map<string, string>();
const textOf = (id: string) => {
  if (!textCache.has(id)) textCache.set(id, readFileSync(`work/shelton/text/${id}.txt`, "utf8"));
  return textCache.get(id)!;
};

// ---- evidence registry -------------------------------------------------------------------------
const evidence: Evidence[] = [];
const evIndex = new Map<string, string>();
function ev(docId: string, quote: string): string | null {
  const q = norm(quote);
  if (q.length < 8) return null;
  const k = `${docId}|${q}`;
  const hit = evIndex.get(k);
  if (hit) return hit;
  const text = textOf(docId);
  const verified = quoteInText(text, q);
  const id = `EV-${String(evidence.length + 1).padStart(5, "0")}`;
  evidence.push({ id, docId, page: verified ? pageOfQuote(text, q) : null, quote: q, verified });
  evIndex.set(k, id);
  return id;
}

// ---- gather blocks -----------------------------------------------------------------------------
interface Block {
  docId: string;
  date: string;
  item: Item;
  events: CandidateEvent[];
}
const groups = new Map<string, Block[]>();
for (const d of docs) {
  if (d.kind !== "Minutes" || !d.date || !d.id.includes("-pzc-") || !existsSync(`work/shelton/text/${d.id}.txt`)) continue;
  const key = "pzc";
  for (const item of segment(textOf(d.id))) {
    const events = eventsFromItem(item, { id: d.id, date: d.date, board: d.board, key });
    if (!events.length) continue;
    const appKey = events[0].appKey;
    (groups.get(appKey) ?? groups.set(appKey, []).get(appKey)!).push({ docId: d.id, date: d.date, item, events });
  }
}

// ---- ZBA transcripts: requests, decisions, continuances ---------------------------------------
const zbaFindings = new Map<string, Array<{ docId: string; quote: string; verb: string }>>();
for (const d of docs) {
  if (d.kind !== "Minutes" || !d.date || !d.id.includes("-zba-") || !existsSync(`work/shelton/text/${d.id}.txt`)) continue;
  const text = textOf(d.id);
  const reqs = new Map(zbaRequests(text).map((r) => [r.appNo, r.request]));
  const decs = zbaDecisions(text);
  const cont = zbaContinued(text);
  const nos = new Set([...reqs.keys(), ...decs.map((x) => x.appNo), ...cont]);
  for (const appNo of nos) {
    const dec = decs.find((x) => x.appNo === appNo);
    const request = reqs.get(appNo) ?? (dec ? norm(dec.quote.replace(/^.*?In the application/i, "In the application")) : "");
    if (!zbaLooksLikeHousing(request)) continue;
    const appKey = `zba:${appNo}`;
    const base = { docId: d.id, date: d.date, board: d.board, appKey, appNumber: appNo, heading: request, page: 1, section: "ZBA" };
    const events: CandidateEvent[] = [{ ...base, action: "hearing_session", motionText: "", voteText: null, result: null, yes: null, no: null }];
    if (cont.includes(appNo)) events.push({ ...base, action: "hearing_continued", motionText: "(HEARING CONTINUED UNTIL NEXT MEETING)", voteText: null, result: "passed", yes: null, no: null });
    if (dec) {
      events.push({ ...base, action: dec.verb === "other" || dec.verb === "tabled" ? "tabled" : dec.verb, motionText: dec.quote, voteText: dec.vote, result: "passed", yes: null, no: null });
      for (const f of dec.findings) (zbaFindings.get(appKey) ?? zbaFindings.set(appKey, []).get(appKey)!).push({ docId: d.id, quote: f, verb: dec.verb });
    }
    const item: Item = { section: "ZBA", number: "", heading: request, body: `${request} ${dec ? dec.quote : ""}`, page: 1, motions: [] };
    (groups.get(appKey) ?? groups.set(appKey, []).get(appKey)!).push({ docId: d.id, date: d.date, item, events });
  }
}

// ---- Inland Wetlands minutes: applications, commission motions, voice votes ----------------------
const IWC_ACTION: Record<string, CandidateEvent["action"]> = { approved: "approved", denied: "denied", tabled: "tabled", filed: "filed", hearing: "hearing_session", other: "other" };
for (const d of docs) {
  if (d.kind !== "Minutes" || !d.date || !d.id.includes("-iwc-") || d.words < 300 || !existsSync(`work/shelton/text/${d.id}.txt`)) continue;
  const text = textOf(d.id);
  const reqs = new Map(wetlandsRequests(text).map((r) => [r.appNo, r.request]));
  const mos = wetlandsMotions(text);
  const nos = new Set([...reqs.keys(), ...mos.map((m) => m.appNo)]);
  for (const appNo of nos) {
    const own = mos.filter((m) => m.appNo === appNo);
    const request = reqs.get(appNo) ?? (own[0] ? own[0].quote.slice(0, 260) : "");
    if (!request) continue;
    const appKey = `iwc:${appNo}`;
    const base = { docId: d.id, date: d.date, board: d.board, appKey, appNumber: appNo, heading: request, page: 1, section: "IWC" };
    const events: CandidateEvent[] = [{ ...base, action: "other", motionText: "", voteText: null, result: null, yes: null, no: null }];
    for (const m of own) events.push({ ...base, action: IWC_ACTION[m.action], motionText: m.quote, voteText: m.vote, result: m.result, yes: null, no: null });
    const item: Item = { section: "IWC", number: "", heading: request, body: `${request} ${own.map((m) => m.quote).join(" ")}`, page: 1, motions: [] };
    (groups.get(appKey) ?? groups.set(appKey, []).get(appKey)!).push({ docId: d.id, date: d.date, item, events });
  }
}

// ---- build projects ----------------------------------------------------------------------------
const LABEL: Record<EventAction, string> = {
  filed: "Accepted for review", hearing_set: "Accepted for review; hearing scheduled", hearing_opened: "Public hearing opened",
  hearing_session: "Public hearing resumed", hearing_continued: "Hearing continued", hearing_closed: "Hearing closed",
  approved: "Approved", denied: "Denied", withdrawn: "Withdrawn", tabled: "Tabled", other: "Discussed",
};
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

const projects: Project[] = [];
const policy: Project[] = [];
const wetlands: Project[] = [];
const events: PipelineEvent[] = [];
let evCount = 0;
const lastDocDate = docs.reduce((m, d) => (d.date && d.date > m ? d.date : m), "0000");

for (const [key, blocks] of groups) {
  const isIwc = key.startsWith("iwc:");
  blocks.sort((a, b) => a.date.localeCompare(b.date));
  const a = ann[key] ?? {};
  const first = blocks.find((b) => !/^continuation of/i.test(b.item.heading)) ?? blocks[0];
  if (/^applications for certificate of zoning compliance/i.test(first.item.heading)) continue;
  const quickUnits = findUnits(`${first.item.heading} ${first.item.body.slice(0, 1800)}`);
  const textAmendmentAnywhere = blocks.some((b) => /text (amendment|change)/i.test(b.item.body.slice(0, 350)));
  const isPolicy = (textAmendmentAnywhere && /^appl(ication|\.)\s*#[\d-]+,?\s+[A-Z]\.\s+appl/i.test(first.item.heading)) || !quickUnits && !addressOf(first.item.heading) && !/affordable district/i.test(first.item.heading) && /^proposal of|text (amendment|change)|\bamend\w*\b[^.]{0,80}\bregulations\b|\bregulations\b[^.]{0,80}\bamend/i.test(first.item.heading);
  const HOUSING_POLICY = /accessory|dwelling|residential|affordable|housing|multi-?family|apartment|in-law|8-30g|density|lot size|\bunits?\b/i;
  const housing = a.housing ?? (isPolicy ? HOUSING_POLICY.test(`${first.item.heading} ${first.item.body.slice(0, 1200)}`) : looksLikeHousing(first.item.heading, first.item.body.slice(0, 1500)));
  if (!housing) continue;
  const board = docById.get(first.docId)!.board;
  const appNumber = first.events[0].appNumber;

  // Units: stated in the heading or early body text of the first appearance, else any appearance.
  let unitsEv: string | null = null;
  let units: number | null = null;
  if (a.units !== undefined) {
    units = a.units;
    if (a.unitsQuote) unitsEv = ev(first.docId, a.unitsQuote);
  } else {
    for (const b of [first, ...blocks]) {
      const f = findUnits(`${b.item.heading} ${b.item.body.slice(0, 1800)}`);
      if (f) {
        units = f.units;
        unitsEv = ev(b.docId, f.quote);
        break;
      }
    }
  }
  const type = a.type ?? typeOf(first.item.heading, first.item.body, units);
  if (type === "ADU / in-law") {
    units = 1;
    unitsEv = null;
  }
  const address = addressOf(first.item.heading);
  const name = a.name ?? [nameOf(first.item.heading), address].filter(Boolean).join(", ") ?? first.item.heading.slice(0, 60);

  // Events
  const evIds: string[] = [];
  const seenEv = new Set<string>();
  for (const b of blocks) {
    for (const ce of b.events) {
      const dedupe = `${ce.date}|${ce.action}|${ce.motionText}`;
      if (seenEv.has(dedupe)) continue;
      seenEv.add(dedupe);
      const evidenceIds = [ev(b.docId, b.item.heading), ce.motionText ? ev(b.docId, ce.motionText) : null, ce.voteText ? ev(b.docId, ce.voteText) : null].filter(Boolean) as string[];
      const pe: PipelineEvent = {
        id: `E-${String(++evCount).padStart(5, "0")}`,
        projectKey: key,
        docId: b.docId,
        date: ce.date,
        action: ce.action as EventAction,
        label: LABEL[ce.action as EventAction] + (ce.yes !== null ? ` (${ce.yes}–${ce.no})` : "") + (ce.result === "failed" ? " — motion failed" : ""),
        evidence: evidenceIds,
        vote: ce.voteText && ce.result ? { text: ce.voteText, yes: ce.yes, no: ce.no, result: ce.result } : null,
      };
      events.push(pe);
      evIds.push(pe.id);
    }
  }
  const mine = events.filter((e) => e.projectKey === key);

  // Outcome
  const decisive = [...mine].reverse().find(
    (e) => (e.action === "approved" && e.vote?.result !== "failed") || (e.action === "denied" && e.vote?.result === "passed") || e.action === "withdrawn" || (e.action === "approved" && e.vote?.result === "failed"),
  );
  let outcome: Outcome = "Open";
  const flags: string[] = [];
  if (decisive) {
    outcome = decisive.action === "approved" && decisive.vote?.result !== "failed" ? "Approved" : decisive.action === "withdrawn" ? "Withdrawn" : "Denied";
    if (decisive.action === "approved" && decisive.vote?.result === "failed") flags.push("motion to approve failed");
  }
  const lastEvent = mine[mine.length - 1];
  if (outcome === "Open" && lastEvent?.date && days(lastEvent.date, lastDocDate) > 400) {
    outcome = "Unknown";
    flags.push("no decision found in the minutes collected");
  }
  if (units === null) flags.push("no unit count found in minutes");
  if (/\bfinal\b.{0,30}\bplans?\b/i.test(first.item.heading)) flags.push("final plans for an earlier approval, not a new project");
  if (/modification of (an )?approved|major modification|minor modification|amendment to the statement/i.test(first.item.heading)) flags.push("modification of an earlier approval");
  if (/^(appl(ication|\.)?\s*#)/i.test(name || "") && !address) flags.push("application heading could not be parsed; details may be wrong");
  if (a.note) flags.push(a.note);

  // Dates
  const dates = mine.map((e) => e.date).filter(Boolean) as string[];
  const firstDate = dates[0] ?? null;
  const decisionDate = decisive?.date ?? null;
  const hearingDates = new Set(mine.filter((e) => ["hearing_opened", "hearing_session", "hearing_continued", "hearing_closed"].includes(e.action)).map((e) => e.date));

  // Reasons: auto-detected sentences from the deliberation text, plus the ZBA's own stated findings
  const reasons: ReasonQuote[] = [];
  const seenReason = new Set<string>();
  for (const f of zbaFindings.get(key) ?? []) {
    const id = ev(f.docId, f.quote);
    if (!id) continue;
    const code = /hardship|oddly|unique|topograph|undersized|nonconforming|pre-?existing|shape/i.test(f.quote) ? "Hardship / unique lot condition" : /harmony|character|neighborhood|compatible|enhance|property values/i.test(f.quote) ? "Consistent with the neighborhood" : "Other board finding";
    reasons.push({ code, who: "commission", evidence: id, stance: f.verb === "denied" ? "concern" : "support" });
  }
  for (const b of blocks) {
    for (const r of findReasons(b.item.body)) {
      const id = ev(b.docId, r.sentence);
      if (!id || seenReason.has(id + r.code)) continue;
      seenReason.add(id + r.code);
      reasons.push({ code: r.code, who: r.who, evidence: id });
    }
  }

  (isIwc ? wetlands : isPolicy ? policy : projects).push({
    key, board, appNumber, name: name || first.item.heading.slice(0, 80), address, type, units, unitsEvidence: unitsEv,
    affordableNote: null, outcome, firstDate, decisionDate,
    daysToDecision: firstDate && decisionDate ? days(firstDate, decisionDate) : null,
    hearingSessions: hearingDates.size, continuances: mine.filter((e) => e.action === "hearing_continued").length,
    events: mine.map((e) => e.id), reasons: reasons.slice(0, 40), flags,
  });
}
projects.sort((x, y) => (x.firstDate ?? "").localeCompare(y.firstDate ?? ""));
policy.sort((x, y) => (x.firstDate ?? "").localeCompare(y.firstDate ?? ""));

writeFileSync("data/shelton/evidence.json", JSON.stringify(evidence, null, 1));
writeFileSync("data/shelton/events.json", JSON.stringify(events, null, 1));
// Link wetlands applications to P&Z / ZBA projects at the same street address (unverified match).
wetlands.sort((x, y) => (x.firstDate ?? "").localeCompare(y.firstDate ?? ""));
for (const w of wetlands) {
  for (const p of projects) {
    if (sameAddress(`${w.name} ${w.address ?? ""}`, `${p.name} ${p.address ?? ""}`)) {
      (w.links ??= []).push(p.key);
      (p.links ??= []).push(w.key);
    }
  }
}
writeFileSync("data/shelton/projects.json", JSON.stringify(projects, null, 1));
writeFileSync("data/shelton/wetlands.json", JSON.stringify(wetlands, null, 1));
writeFileSync("data/shelton/policy.json", JSON.stringify(policy, null, 1));

const bad = evidence.filter((e) => !e.verified).length;
const out: Record<string, number> = {};
for (const p of projects) out[p.outcome] = (out[p.outcome] ?? 0) + 1;
console.log(`wetlands applications: ${wetlands.length}; policy items: ${policy.length}; projects: ${projects.length}, events: ${events.length}, evidence: ${evidence.length} (unverified: ${bad})`);
console.log("outcomes:", out);
