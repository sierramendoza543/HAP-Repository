/**
 * Provenance engine. Every number shown in the app has a trace id. `traceNode(town, id)` returns:
 *  - the equation or rule that produced the number,
 *  - its inputs, each with its own trace id (so you can keep clicking down),
 *  - the records behind it (projects, each with its evidence), and
 *  - citations: documents (with page and verbatim quote), dataset cells, statutes or web sources.
 * Chains end at a document quote, a dataset cell, a cited statute or web page, or a stated method.
 *
 * Id grammar (kind:rest):
 *   score:<name>                      scoreboard numbers (hgir, gap, cutoff, penalty, ...)
 *   set:<query>                       a set of records, e.g. set:cohort=full&outcome=Approved
 *   ratio:<queryA>~~<queryB>          size of set A divided by size of set B
 *   median:days:<query>               median days to decision over a set
 *   proj:<units|days|cont|sessions>:<project key>
 *   law:8-7d, method:min-n, meta:recompute
 */
import { approvedUnits, approvedWithUnits } from "./dots";
import { getBuilt, getDecdPermits, getDocuments, getEntitlementMeta, getEntitlementPlaces, getEvents, getEvidenceList, getPolicy, getProjects, getScoreboard, getWetlands, projectSlug } from "./data";
import { CURRENT_WINDOW_YEARS, growthForHgir, median as medianOf } from "./score";
import { decided, eventsByProject, hadHearing, isFinalPlans, isFullProcess, MIN_N_FOR_PERCENT } from "./stats";
import { int, pct, score, usd } from "./format";
import { getTown } from "./towns";
import type { PipelineEvent, Project, SourceDocument } from "./types";

// ---- types -------------------------------------------------------------------------------------

export interface Cite {
  kind: "document" | "dataset" | "web" | "method";
  /** Full citation text, suitable for copying into a footnote. */
  label: string;
  url?: string;
  evidenceId?: string;
  page?: number | null;
  quote?: string;
  note?: string;
}

export interface TraceInput {
  label: string;
  value: string;
  /** Trace id of the input, if it has one. Otherwise `cite` says where it comes from. */
  id?: string;
  cite?: Cite;
}

export interface TraceRecord {
  name: string;
  slug: string;
  type: string;
  outcome: string;
  first: string | null;
  decision: string | null;
  evidence: Array<{ id: string; label: string }>;
}

export interface TraceNode {
  id: string;
  title: string;
  value: string;
  formula?: string;
  steps?: string[];
  explain?: string;
  inputs?: TraceInput[];
  records?: TraceRecord[];
  cites: Cite[];
  /** Every document citation behind the records, de-duplicated. */
  allCitations?: string[];
  caveat?: string;
}

// ---- citations ---------------------------------------------------------------------------------

const TOWN_NAME: Record<string, string> = { shelton: "City of Shelton, Connecticut" };
const MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
export function fmtDate(iso: string | null): string {
  if (!iso) return "date unknown";
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function citeDocument(doc: SourceDocument, page: number | null): string {
  const kind = doc.kind === "Minutes" ? "Meeting Minutes" : doc.kind;
  return `${TOWN_NAME[doc.town] ?? doc.town}, ${doc.board}. ${kind}, ${fmtDate(doc.date)}${page ? `, p. ${page}` : ""}. “${doc.title}.” ${doc.url} (retrieved from the city website; SHA-256 ${doc.sha256.slice(0, 12)}…).`;
}

function evidenceCite(town: string, id: string): Cite | null {
  const e = getEvidenceList(town).find((x) => x.id === id);
  if (!e) return null;
  const doc = getDocuments(town).find((d) => d.id === e.docId);
  if (!doc) return null;
  return { kind: "document", label: citeDocument(doc, e.page), url: doc.url, evidenceId: id, page: e.page, quote: e.quote, note: e.verified ? "Quote found word for word in the document text." : "Quote NOT found in the document text." };
}

const WEB = {
  communityscale: { kind: "web" as const, label: "CommunityScale, “Build Now Act (CDBG Bonus vs. Penalty),” https://docs.communityscale.io/docs/build-now-act (secondary summary of Section 213; not the statute text).", url: "https://docs.communityscale.io/docs/build-now-act" },
  nlc: { kind: "web" as const, label: "National League of Cities, “21st Century ROAD to Housing Act FAQs,” https://www.nlc.org/resource/21st-century-road-to-housing-act-faqs/ (secondary summary; says reductions are limited to 10% or less).", url: "https://www.nlc.org/resource/21st-century-road-to-housing-act-faqs/" },
  himes: { kind: "web" as const, label: "Rep. Jim Himes, “Build Now Act” one-pager (June 2026), https://himes.house.gov/wp-content/uploads/2026/06/Build-Now-One_Pager.pdf.", url: "https://himes.house.gov/wp-content/uploads/2026/06/Build-Now-One_Pager.pdf" },
  furth: { kind: "web" as const, label: "Salim Furth, “Build Now Act math & map,” Market Urbanism, Aug. 26, 2026, https://marketurbanism.com/2026/08/26/build-now-act-math-map/.", url: "https://marketurbanism.com/2026/08/26/build-now-act-math-map/" },
  justia87d: { kind: "web" as const, label: "Conn. Gen. Stat. § 8-7d (2015 text), https://law.justia.com/codes/connecticut/2015/title-8/chapter-124/section-8-7d/. The current statute text has not been re-checked.", url: "https://law.justia.com/codes/connecticut/2015/title-8/chapter-124/section-8-7d/" },
  deep87d: { kind: "web" as const, label: "CT DEEP, 2015 legislation handout (quotes the §8-7d deadlines), https://portal.ct.gov/-/media/deep/water/wetlands/2015legislationhandoutpdf.pdf.", url: "https://portal.ct.gov/-/media/deep/water/wetlands/2015legislationhandoutpdf.pdf" },
};

const SHEET_GROUPS: Record<string, string> = {
  homes2020: "Sheet column group “Current Period: Current Address Count (Census)”.",
  homes2024: "Sheet column group “Current Period: Current Address Count (Census)”.",
  adj1520: "Derived in the sheet from the “Prior Period: HUD Aggregated USPS Address data” columns, scaled to match the 2020 Census count.",
  hgir: "Sheet column group “Mercatus calculations”.",
  label: "Sheet column group “Mercatus calculations”.",
  cdbg: "Sheet column group “HUD data” (2024 allocation).",
};

function sheetCite(board: NonNullable<ReturnType<typeof getScoreboard>>, inputIndex: number, group: keyof typeof SHEET_GROUPS): Cite {
  const i = board.inputs[inputIndex];
  return {
    kind: "dataset",
    label: `Research-team spreadsheet “${board.sheet.file}”, sheet “${board.sheet.sheetName}”, cell ${i.cell.split("!")[1]} (row ${board.sheet.row}, ${board.displayName}). ${i.label}: ${i.value}.`,
    note: `${SHEET_GROUPS[group]} The sheet is internal; its underlying public sources (Census, HUD, ACS) are named in its column headers.`,
  };
}

// ---- sets --------------------------------------------------------------------------------------

export function parseQuery(q: string): URLSearchParams {
  return new URLSearchParams(q.replace(/\+/g, "%2B"));
}

export function members(town: string, spec: URLSearchParams): Project[] {
  const cohort = spec.get("cohort") ?? "full";
  let list = cohort === "policy" ? getPolicy(town) : cohort === "wetlands" ? getWetlands(town) : getProjects(town);
  if (cohort === "full") list = list.filter(isFullProcess);
  else if (cohort === "adu") list = list.filter((p) => p.type === "ADU / in-law");
  else if (cohort === "final") list = list.filter(isFinalPlans);
  const by = eventsByProject(getEvents(town));
  if (spec.get("hearing") === "1") list = list.filter((p) => hadHearing(by.get(p.key) ?? []));
  if (spec.get("decided") === "1") list = list.filter(decided);
  const outcome = spec.get("outcome");
  if (outcome) list = list.filter((p) => outcome.split(",").includes(p.outcome));
  const type = spec.get("type");
  if (type) list = list.filter((p) => p.type === type);
  const year = spec.get("year");
  if (year) list = list.filter((p) => (p.firstDate ?? "").startsWith(year));
  const cont = spec.get("cont");
  if (cont !== null) list = list.filter((p) => (cont === "3" ? p.continuances >= 3 : p.continuances === Number(cont)));
  const contmin = spec.get("contmin");
  if (contmin) list = list.filter((p) => p.continuances >= Number(contmin));
  const days = spec.get("days");
  if (days) {
    const [lo, hi] = days.split("-");
    list = list.filter((p) => p.daysToDecision !== null && p.daysToDecision > 0 && p.daysToDecision >= Number(lo) && (hi === "" || hi === undefined || p.daysToDecision < Number(hi)));
  }
  const reason = spec.get("reason");
  if (reason) {
    const [code, who] = reason.split("|");
    list = list.filter((p) => p.reasons.some((r) => r.code === code && r.who === who && r.stance !== "support"));
  }
  const reasoncode = spec.get("reasoncode");
  if (reasoncode) list = list.filter((p) => p.reasons.some((r) => r.code === reasoncode && r.stance !== "support"));
  return list;
}

const COHORT_TEXT: Record<string, string> = {
  full: "full-process applications (all housing applications and requests except accessory-unit / in-law requests and final-plan records)",
  all: "all housing applications and requests on record",
  adu: "accessory-unit / in-law requests",
  final: "final-plan records (second approvals for buildings already approved)",
  policy: "housing-related zoning text amendments",
  wetlands: "housing-related Inland Wetlands Commission permit applications (from the minutes posted online)",
};

export function describeSpec(spec: URLSearchParams): string {
  const parts = [`Among ${COHORT_TEXT[spec.get("cohort") ?? "full"]}`];
  if (spec.get("hearing") === "1") parts.push("that reached a public hearing");
  if (spec.get("decided") === "1") parts.push("with a recorded decision (approved, denied or withdrawn)");
  if (spec.get("outcome")) parts.push(`with outcome ${spec.get("outcome")!.split(",").join(" or ")}`);
  if (spec.get("type")) parts.push(`of type “${spec.get("type")}”`);
  if (spec.get("year")) parts.push(`first on record in ${spec.get("year")}`);
  if (spec.get("cont") !== null) parts.push(`with ${spec.get("cont") === "3" ? "3 or more" : spec.get("cont")} continuance(s)`);
  if (spec.get("contmin")) parts.push(`with at least ${spec.get("contmin")} continuance(s)`);
  if (spec.get("days")) {
    const [lo, hi] = spec.get("days")!.split("-");
    parts.push(hi ? `decided between ${Number(lo) || 1} and ${Number(hi) - 1} days after first appearing` : `decided at least ${Number(lo) || 1} day(s) after first appearing`);
  }
  if (spec.get("reason")) parts.push(`with a ${spec.get("reason")!.split("|")[1]} concern coded “${spec.get("reason")!.split("|")[0]}”`);
  if (spec.get("reasoncode")) parts.push(`with a concern coded “${spec.get("reasoncode")}” (any speaker)`);
  return parts.join(", ");
}

function recordsFor(town: string, list: Project[]): TraceRecord[] {
  const evs = getEvents(town);
  const byProject = eventsByProject(evs);
  return list.map((p) => {
    const es = byProject.get(p.key) ?? [];
    const decisive = [...es].reverse().find((e) => ["approved", "denied", "withdrawn"].includes(e.action));
    const ids: Array<{ id: string; label: string }> = [];
    if (es[0]?.evidence[0]) ids.push({ id: es[0].evidence[0], label: "application" });
    if (decisive?.evidence.length) ids.push({ id: decisive.evidence[decisive.evidence.length > 1 ? 1 : 0], label: "decision" });
    return { name: p.name.slice(0, 80), slug: projectSlug(p.key), type: p.type, outcome: p.outcome, first: p.firstDate, decision: p.decisionDate, evidence: ids };
  });
}

function allCitationsFor(town: string, list: Project[]): string[] {
  const evs = eventsByProject(getEvents(town));
  const out = new Set<string>();
  for (const p of list) {
    const es = evs.get(p.key) ?? [];
    const decisive = [...es].reverse().find((e) => ["approved", "denied", "withdrawn"].includes(e.action));
    for (const id of [es[0]?.evidence[0], decisive?.evidence[decisive.evidence.length > 1 ? 1 : 0]]) {
      const c = id ? evidenceCite(town, id) : null;
      if (c) out.add(`${c.label} [${id}]`);
    }
  }
  return [...out].sort();
}

function sourceCitesForRecords(town: string, list: Project[]): Cite[] {
  // Cite the documents behind a record set: the first-appearance document of up to 3 records, then a pointer to the rest.
  const evs = eventsByProject(getEvents(town));
  const out: Cite[] = [];
  for (const p of list.slice(0, 3)) {
    const id = evs.get(p.key)?.[0]?.evidence[0];
    const c = id ? evidenceCite(town, id) : null;
    if (c) out.push(c);
  }
  out.push({ kind: "method", label: `All ${list.length} records are listed above. Each record links to the minutes passages (application heading and decision motion) it was built from; open any record, then any evidence link, for the quote, page and original document.` });
  return out;
}

// ---- nodes -------------------------------------------------------------------------------------

export function traceNode(town: string, id: string): TraceNode | null {
  const i = id.indexOf(":");
  if (i < 0) return null;
  const kind = id.slice(0, i);
  const rest = id.slice(i + 1);
  switch (kind) {
    case "score":
      return scoreNode(town, rest);
    case "set":
      return setNode(town, id, rest);
    case "ratio":
      return ratioNode(town, id, rest);
    case "median":
      return medianNode(town, id, rest);
    case "proj":
      return projNode(town, id, rest);
    case "permit":
      return permitNode(town, id, rest);
    case "built":
      return builtNode(town, id, rest);
    case "law":
      return rest === "8-7d" ? lawNode(id) : null;
    case "method":
      return rest === "min-n" ? minNNode(id) : null;
    case "meta":
      return rest === "recompute" ? recomputeNode(id) : null;
    default:
      return null;
  }
}

function lawNode(id: string): TraceNode {
  return {
    id, title: "Connecticut statutory hearing deadlines (CGS § 8-7d)", value: "65 days to open the hearing, 35 to close it and 65 to decide",
    explain: "A hearing on an application generally must begin within 65 days of receipt, be completed within 35 days after it starts, and the decision must be made within 65 days after the hearing closes. The applicant may consent to extensions totalling no more than 65 days.",
    caveat: "Quoted from the 2015 statute text and a DEEP handout. The current statute has not been re-checked and sections of Title 8 are amended often.",
    cites: [WEB.justia87d, WEB.deep87d],
  };
}

function minNNode(id: string): TraceNode {
  return {
    id, title: `Why percentages need at least ${MIN_N_FOR_PERCENT} cases`, value: String(MIN_N_FOR_PERCENT),
    explain: `A percentage of a handful of cases is misleading ("1 of 3" is 33%). The tracker therefore shows percentages for decided applications only when there are at least ${MIN_N_FOR_PERCENT}; below that it shows counts.`,
    caveat: "This is a design choice made for this tracker, not a statutory or published standard.",
    cites: [{ kind: "method", label: "Tracker rule MIN_N_FOR_PERCENT = 10, defined in src/lib/stats.ts of this repository." }],
  };
}

function recomputeNode(id: string): TraceNode {
  const m = getEntitlementMeta().method;
  return {
    id, title: "How closely our recomputed growth scores match the research team's sheet", value: `${m.recomputed.within005.toLocaleString()} of ${m.recomputed.places.toLocaleString()} within 0.05`,
    formula: "for every place: | HGIR recomputed from housing counts − HGIR in the sheet | < 0.05",
    explain: `For each of the ${m.recomputed.places.toLocaleString()} places with complete data, scripts/build-scoreboard.ts recomputes the score from the Census address counts and the 2015–2020 growth estimate and compares it with the score the sheet publishes. Median difference ${m.recomputed.medianAbsDiff.toFixed(4)}, largest ${m.recomputed.maxAbsDiff.toFixed(4)}.`,
    cites: [{ kind: "dataset", label: `Research-team spreadsheet “${getEntitlementMeta().source.file}”, sheet “Main data”, all rows with complete data.` }, { kind: "method", label: "Computed by scripts/build-scoreboard.ts using src/lib/score.ts." }, WEB.communityscale],
  };
}

function scoreNode(town: string, name: string): TraceNode | null {
  const b = getScoreboard(town);
  if (!b) return null;
  const id = `score:${name}`;
  const meta = getEntitlementMeta();
  const gPrior = b.growthPrior;
  const gCurrent = b.growthCurrent;
  const years = CURRENT_WINDOW_YEARS;
  const cutoff = b.cutoff;
  const need = gPrior !== null ? growthForHgir(gPrior, cutoff) : null;
  const leaf = (label: string, idx: number, group: keyof typeof SHEET_GROUPS, fmt: (n: number) => string): TraceNode => ({
    id, title: `${label} (${b.displayName})`, value: typeof b.inputs[idx].value === "number" ? fmt(b.inputs[idx].value as number) : String(b.inputs[idx].value ?? "blank"),
    explain: "Taken directly from the research team's spreadsheet; not computed here.", cites: [sheetCite(b, idx, group)],
  });
  switch (name) {
    case "homes2020": return leaf("Housing units, April 2020", 0, "homes2020", int);
    case "homes2024": return leaf("Housing units, December 2024", 1, "homes2024", int);
    case "adj1520": return leaf("Adjusted growth 2015–2020, homes per year", 2, "adj1520", (n) => n.toFixed(2));
    case "cdbg": return leaf("CDBG allocation, 2024", 7, "cdbg", usd);
    case "homevalue": return leaf("Median home value", 8, "cdbg", usd);
    case "vacancy": return leaf("Rental vacancy rate (%)", 9, "cdbg", (n) => `${n}%`);
    case "status": {
      const eligible = meta.method.eligibleCount;
      return {
        id, title: `Build Now status (${b.displayName})`, value: b.status,
        formula: `Carrot if HGIR ≥ cutoff (or flagged extremely high growth); Stick otherwise`,
        steps: [`HGIR = ${score(b.hgir)}`, `Cutoff = ${score(cutoff)} (median of ${eligible} eligible places)`, `${score(b.hgir)} ${b.hgir !== null && b.hgir >= cutoff ? "≥" : "<"} ${score(cutoff)} → ${b.status}`],
        inputs: [{ label: "Growth score (HGIR)", value: score(b.hgir), id: "score:hgir" }, { label: "Cutoff", value: score(cutoff), id: "score:cutoff" }, { label: "Label as published in the sheet", value: b.status, cite: sheetCite(b, 4, "label") }],
        cites: [sheetCite(b, 4, "label"), WEB.communityscale, WEB.nlc],
        caveat: "Labels are an estimate from public data through 2024. HUD's official run (around FY2029) will use later years and non-public Census counts.",
      };
    }
    case "hgir": {
      const rec = b.hgirRecomputed;
      return {
        id, title: `Growth score, HGIR (${b.displayName})`, value: score(b.hgir),
        formula: "HGIR = (G_current − G_prior) ÷ ( |G_current| + |G_prior| )",
        steps: [
          gCurrent !== null && gPrior !== null ? `HGIR = (${pct(gCurrent, 3)} − ${pct(gPrior, 3)}) ÷ (|${pct(gCurrent, 3)}| + |${pct(gPrior, 3)}|)` : "inputs unavailable",
          `We recompute ${score(rec)}; the sheet publishes ${score(b.hgir)} (difference ${rec !== null && b.hgir !== null ? Math.abs(rec - b.hgir).toFixed(3) : "n/a"}).`,
          "The value shown is the sheet's published score. Our recomputation is a cross-check.",
        ],
        inputs: [
          { label: "G_current: annual growth, Apr 2020 to Dec 2024", value: pct(gCurrent, 3), id: "score:gcurrent" },
          { label: "G_prior: annual growth, 2015 to 2020", value: pct(gPrior, 3), id: "score:gprior" },
          { label: "HGIR as published in the sheet", value: score(b.hgir), cite: sheetCite(b, 3, "hgir") },
        ],
        cites: [sheetCite(b, 3, "hgir"), WEB.communityscale, WEB.himes],
        caveat: "The formula comes from a secondary summary (CommunityScale), not the enacted text of Section 213.",
      };
    }
    case "added":
      return {
        id, title: `Homes added, Apr 2020 to Dec 2024 (${b.displayName})`, value: int((b.homes2024 ?? 0) - (b.homes2020 ?? 0)),
        formula: "homes added = H_2024 − H_2020",
        steps: [`= ${int(b.homes2024)} − ${int(b.homes2020)}`, `= ${int((b.homes2024 ?? 0) - (b.homes2020 ?? 0))}`],
        inputs: [{ label: "H_2020", value: int(b.homes2020), id: "score:homes2020" }, { label: "H_2024", value: int(b.homes2024), id: "score:homes2024" }],
        cites: [sheetCite(b, 0, "homes2020"), sheetCite(b, 1, "homes2024")],
        caveat: "Net change in Census address counts, so it already nets out demolitions and counts homes when an address exists.",
      };
    case "gcurrent":
      return {
        id, title: `Annual housing growth, Apr 2020 to Dec 2024 (${b.displayName})`, value: pct(gCurrent),
        formula: `G_current = ( H_2024 ÷ H_2020 ) ^ ( 1 ÷ ${years.toFixed(3)} ) − 1`,
        steps: [`= ( ${int(b.homes2024)} ÷ ${int(b.homes2020)} ) ^ ( 1 ÷ ${years.toFixed(3)} ) − 1`, `= ${pct(gCurrent, 3)} per year`],
        inputs: [{ label: "H_2020: housing units, April 2020", value: int(b.homes2020), id: "score:homes2020" }, { label: "H_2024: housing units, December 2024", value: int(b.homes2024), id: "score:homes2024" }, { label: "Years between the two counts", value: years.toFixed(3), id: "score:years" }],
        cites: [sheetCite(b, 0, "homes2020"), sheetCite(b, 1, "homes2024")],
      };
    case "gprior":
      return {
        id, title: `Annual housing growth, 2015 to 2020 (${b.displayName})`, value: pct(gPrior),
        formula: "G_prior = adjusted homes added per year (2015–2020) ÷ H_2020",
        steps: [`= ${b.inputs[2].value} ÷ ${int(b.homes2020)}`, `= ${pct(gPrior, 3)} per year`],
        inputs: [{ label: "Adjusted growth, homes per year", value: String(b.inputs[2].value), id: "score:adj1520" }, { label: "H_2020: housing units, April 2020", value: int(b.homes2020), id: "score:homes2020" }],
        cites: [sheetCite(b, 2, "adj1520"), sheetCite(b, 0, "homes2020")],
        caveat: "The 2015–2020 figure is the research team's adjusted estimate from HUD USPS address data; the adjustment method is not documented in the sheet.",
      };
    case "years":
      return { id, title: "Years between the two Census address counts", value: CURRENT_WINDOW_YEARS.toFixed(3), explain: "April 2020 to December 2024 is 4 years and 8 months = 4.667 years. The sheet's own annual growth figures are annualized over the same period.", cites: [{ kind: "method", label: "CURRENT_WINDOW_YEARS = 4 + 8/12 in src/lib/score.ts; dates from the sheet's column headers “Housing 2020Apr” and “Housing 2024Dec”." }] };
    case "cutoff": {
      const places = getEntitlementPlaces().filter((p) => p.label === "Carrot" || p.label === "Stick").sort((a, c) => (a.hgir ?? 0) - (c.hgir ?? 0));
      const mid = Math.floor(places.length / 2);
      const near = places.slice(Math.max(0, mid - 3), mid + 4);
      return {
        id, title: "Carrot / Stick dividing line (cutoff)", value: score(cutoff),
        formula: "cutoff = median( HGIR of every eligible place )",
        steps: [`${meta.method.eligibleCount} eligible places (labelled Carrot or Stick), sorted by HGIR`, `The middle value (place ${mid + 1} of ${places.length}) is ${score(places[mid].hgir)}: ${places[mid].name}, ${places[mid].state}`, `Places at or above it are Carrot; below it Stick. ${meta.method.highGrowthExceptions} extremely-high-growth places are Carrot regardless.`],
        inputs: near.map((p, k) => ({ label: `${p.name}, ${p.state} (rank ${Math.max(0, mid - 3) + k + 1}, ${p.label})`, value: score(p.hgir), cite: { kind: "dataset" as const, label: `Research-team spreadsheet “${meta.source.file}”, sheet “Main data”, cell J${p.row} (${p.name}, ${p.state}).` } })),
        cites: [{ kind: "dataset", label: `Research-team spreadsheet “${meta.source.file}”, sheet “Main data”, HGIR column for all ${places.length} eligible places.` }, { kind: "method", label: "Computed by scripts/build-scoreboard.ts. The rule (Carrot at or above the median of all eligible places) matches all 601 labels in the sheet." }, WEB.communityscale, WEB.nlc],
        caveat: "Sources disagree on whether extremely-high-growth places are left out of the median (NLC) or included (CommunityScale). The sheet's labels fit the version that includes them.",
      };
    }
    case "gneeded":
      return {
        id, title: `Growth needed to sit exactly on the line (${b.displayName})`, value: pct(need),
        formula: "solve HGIR(G, G_prior) = cutoff for G:  G = (G_prior + cutoff·|G_prior|) ÷ (1 − cutoff)",
        steps: gPrior !== null ? [`= (${pct(gPrior, 3)} + ${score(cutoff)} × ${pct(Math.abs(gPrior), 3)}) ÷ (1 − (${score(cutoff)}))`, `= ${pct(need, 3)} per year`] : [],
        inputs: [{ label: "G_prior", value: pct(gPrior, 3), id: "score:gprior" }, { label: "cutoff", value: score(cutoff), id: "score:cutoff" }],
        cites: [{ kind: "method", label: "Algebraic inverse of the HGIR formula, implemented as growthForHgir() in src/lib/score.ts and unit tested." }, WEB.communityscale],
      };
    case "gap": {
      const needed = b.homes2020 !== null && need !== null ? b.homes2020 * Math.pow(1 + need, years) : null;
      return {
        id, title: `Homes versus the line (${b.displayName})`, value: `${int(b.homesVsLine, true)} homes`,
        formula: "gap = H_2024 − H_2020 × ( 1 + G_needed ) ^ years",
        steps: needed !== null ? [`Homes needed by Dec 2024 to sit on the line = ${int(b.homes2020)} × (1 + ${pct(need, 3)}) ^ ${years.toFixed(3)} = ${int(needed)}`, `Gap = ${int(b.homes2024)} − ${int(needed)} = ${int(b.homesVsLine, true)}`, b.homesVsLine !== null && b.homesVsLine < 0 ? "Negative: fewer homes than needed." : "Positive: a cushion above the line."] : [],
        inputs: [{ label: "H_2020", value: int(b.homes2020), id: "score:homes2020" }, { label: "H_2024", value: int(b.homes2024), id: "score:homes2024" }, { label: "G_needed", value: pct(need, 3), id: "score:gneeded" }, { label: "years", value: years.toFixed(3), id: "score:years" }],
        cites: [sheetCite(b, 0, "homes2020"), sheetCite(b, 1, "homes2024"), { kind: "method", label: "homesVersusLine() in src/lib/score.ts, unit tested." }],
        caveat: "An estimate for the 2020–2024 window using public data. HUD's official run will use a later window.",
      };
    }
    case "penalty": {
      const alloc = b.cdbg2024;
      const pen = b.cdbgPenalty;
      if (!pen) return null;
      return {
        id, title: `CDBG penalty (${b.displayName})`, value: usd(-pen),
        formula: "penalty = 10% × 2024 CDBG allocation",
        steps: [`= 10% × ${usd(alloc)}`, `= ${usd(alloc !== null ? alloc * 0.1 : null)} (sheet shows ${usd(pen)})`],
        inputs: [{ label: "CDBG allocation, 2024", value: usd(alloc), id: "score:cdbg" }, { label: "Penalty as published in the sheet", value: usd(pen), cite: sheetCite(b, 6, "hgir") }, { label: "Penalty rate for places below the median", value: "10%", cite: WEB.nlc }],
        cites: [sheetCite(b, 6, "hgir"), sheetCite(b, 7, "cdbg"), WEB.nlc, WEB.communityscale, WEB.himes],
        caveat: "Sources differ: NLC says reductions are limited to “10% or less”; others say a flat 10%.",
      };
    }
    case "bonus": {
      const bon = b.cdbgBonus;
      if (!bon) return null;
      return {
        id, title: `CDBG bonus (${b.displayName})`, value: usd(bon, true),
        explain: "Places at or above the median share the pool of penalties from places below it, up to 10% of their own allocation. How the pool is prorated is not specified in the sources we found, so we do not recompute it; the value is taken from the sheet.",
        inputs: [{ label: "Bonus as published in the sheet", value: usd(bon), cite: sheetCite(b, 5, "hgir") }, { label: "CDBG allocation, 2024", value: usd(b.cdbg2024), id: "score:cdbg" }],
        cites: [sheetCite(b, 5, "hgir"), WEB.nlc, WEB.communityscale],
        caveat: "The proration method is unconfirmed.",
      };
    }
    default:
      return null;
  }
}

/** A short noun phrase for a record set, used in titles and the breadcrumb path. */
function shortSpec(spec: URLSearchParams): string {
  const bits: string[] = [];
  if (spec.get("outcome")) bits.push(spec.get("outcome")!.split(",").join("/").toLowerCase());
  if (spec.get("type")) bits.push(spec.get("type")!);
  if (spec.get("year")) bits.push(`first seen ${spec.get("year")}`);
  if (spec.get("hearing") === "1") bits.push("reached a hearing");
  if (spec.get("decided") === "1") bits.push("decided");
  if (spec.get("cont") !== null) bits.push(`${spec.get("cont") === "3" ? "3+" : spec.get("cont")} continuances`);
  if (spec.get("contmin")) bits.push("continued at least once");
  if (spec.get("days")) bits.push("with a decision");
  if (spec.get("reason")) bits.push(`concern: ${spec.get("reason")!.split("|")[0]}`);
  if (spec.get("reasoncode")) bits.push(`concern: ${spec.get("reasoncode")}`);
  const cohort = spec.get("cohort") ?? "full";
  const noun = cohort === "adu" ? "accessory-unit requests" : cohort === "final" ? "final-plan records" : cohort === "policy" ? "zoning text amendments" : cohort === "wetlands" ? "wetlands applications" : cohort === "all" ? "records" : "applications";
  return `${noun}${bits.length ? ` (${bits.join(", ")})` : ""}`;
}

function setNode(town: string, id: string, q: string): TraceNode {
  const spec = parseQuery(q);
  const list = members(town, spec);
  return {
    id, title: `${list.length} ${shortSpec(spec)}`, value: String(list.length),
    formula: "count of records that meet every condition below",
    steps: [describeSpec(spec)],
    explain: "Each record is one application (one application number). The records are built from the commission's and the board's own minutes; open a record for its timeline and quotes.",
    records: recordsFor(town, list),
    allCitations: allCitationsFor(town, list),
    cites: sourceCitesForRecords(town, list),
    inputs: spec.get("cohort") !== "policy" ? [{ label: `Percentages need at least ${MIN_N_FOR_PERCENT} cases`, value: String(MIN_N_FOR_PERCENT), id: "method:min-n" }] : undefined,
    caveat: "Outcome “Unknown” means no decision was found in the minutes collected; the decision may exist elsewhere. A 40-project hand audit found about 1 in 7 Unknown/Open records is actually decided.",
  };
}

function ratioNode(town: string, id: string, rest: string): TraceNode | null {
  const [a, b] = rest.split("~~");
  if (!a || !b) return null;
  const na = members(town, parseQuery(a)).length;
  const nb = members(town, parseQuery(b)).length;
  const v = nb ? na / nb : NaN;
  return {
    id, title: "Share", value: nb ? `${Math.round(v * 100)}%` : "n/a",
    formula: "share = (records in A) ÷ (records in B)",
    steps: [`= ${na} ÷ ${nb}`, `= ${nb ? (v * 100).toFixed(1) : "n/a"}%, shown rounded to the nearest whole percent`],
    inputs: [{ label: `A: ${describeSpec(parseQuery(a))}`, value: String(na), id: `set:${a}` }, { label: `B: ${describeSpec(parseQuery(b))}`, value: String(nb), id: `set:${b}` }],
    cites: [{ kind: "method", label: "Counts come from the record sets linked above; each record cites the minutes it was built from." }],
  };
}

function medianNode(town: string, id: string, rest: string): TraceNode | null {
  const q = rest.replace(/^days:/, "");
  const list = members(town, parseQuery(q)).filter((p) => p.daysToDecision !== null && p.daysToDecision > 0);
  const vals = list.map((p) => p.daysToDecision as number);
  const m = medianOf(vals);
  const sorted = [...list].sort((x, y) => (x.daysToDecision as number) - (y.daysToDecision as number));
  return {
    id, title: "Median days from first appearance to decision", value: m === null ? "n/a" : `${Math.round(m)} days`,
    formula: "median = middle value of the sorted list of days (average of the two middle values if the count is even)",
    steps: [`${vals.length} applications, sorted from ${sorted[0]?.daysToDecision ?? "n/a"} to ${sorted[sorted.length - 1]?.daysToDecision ?? "n/a"} days`, `Middle: ${m === null ? "n/a" : Math.round(m)} days`],
    inputs: sorted.map((p) => ({ label: p.name.slice(0, 70), value: `${p.daysToDecision} days`, id: `proj:days:${p.key}` })),
    cites: [{ kind: "method", label: "Each application's days are traced to two dated minutes passages on its own page (click any row)." }],
    caveat: "Days start at the first minutes that mention the application, which can be later than the actual filing date.",
  };
}

function projNode(town: string, id: string, rest: string): TraceNode | null {
  const [what, ...k] = rest.split(":");
  const key = k.join(":");
  const p = getProjects(town).concat(getPolicy(town), getWetlands(town)).find((x) => x.key === key);
  if (!p) return null;
  const events = getEvents(town).filter((e) => e.projectKey === p.key);
  const evCites = (e: PipelineEvent) => e.evidence.map((x) => evidenceCite(town, x)).filter(Boolean) as Cite[];
  if (what === "units") {
    const c = p.unitsEvidence ? evidenceCite(town, p.unitsEvidence) : null;
    return {
      id, title: `Homes: ${p.name.slice(0, 70)}`, value: p.units === null ? "not stated" : String(p.units),
      formula: p.type === "ADU / in-law" ? "an accessory-unit / in-law request is one home" : p.type === "Lot split / subdivision" ? "number of lots stated in the application heading" : "number of homes stated in the application heading",
      explain: p.units === null ? "No home count appears in the application text, so none is shown." : "Read from the words of the application as printed in the minutes (quote below). Lot splits count lots.",
      cites: c ? [c] : [{ kind: "method", label: p.type === "ADU / in-law" ? "Each accessory-unit request is counted as one home by rule (scripts/build-projects.ts)." : "No quote: the minutes do not state a count." }],
      caveat: "Counts are as proposed in the heading. The approved size can differ, and one building can have several records (initial approval, final plans, modifications).",
    };
  }
  if (what === "days") {
    const first = events.find((e) => e.date === p.firstDate);
    const dec = events.find((e) => e.date === p.decisionDate && ["approved", "denied", "withdrawn"].includes(e.action));
    return {
      id, title: `Days to decision: ${p.name.slice(0, 60)}`, value: p.daysToDecision === null ? "n/a" : `${int(p.daysToDecision)} days`,
      formula: "days = decision date − first date on record",
      steps: [`= ${fmtDate(p.decisionDate)} − ${fmtDate(p.firstDate)}`, `= ${p.daysToDecision ?? "n/a"} days`],
      inputs: [
        { label: `First on record: ${first?.label ?? ""}`, value: fmtDate(p.firstDate), cite: first ? evCites(first)[0] : undefined },
        { label: `Decision: ${dec?.label ?? ""}`, value: fmtDate(p.decisionDate), cite: dec ? (evCites(dec).find((c) => c.quote && /otion|voted/.test(c.quote)) ?? evCites(dec)[0]) : undefined },
      ],
      cites: [...(first ? evCites(first).slice(0, 1) : []), ...(dec ? evCites(dec).slice(0, 2) : [])],
      caveat: "The meeting date is the date printed in the minutes header (file names are not trusted).",
    };
  }
  if (what === "cont" || what === "sessions") {
    const list = events.filter((e) => (what === "cont" ? e.action === "hearing_continued" : ["hearing_opened", "hearing_session", "hearing_continued", "hearing_closed"].includes(e.action)));
    return {
      id, title: `${what === "cont" ? "Continuances" : "Meetings with hearing activity"}: ${p.name.slice(0, 60)}`, value: String(what === "cont" ? p.continuances : p.hearingSessions),
      formula: what === "cont" ? "count of motions to continue the hearing (or accept a continuance request)" : "count of distinct meeting dates with hearing activity",
      inputs: list.map((e) => ({ label: `${fmtDate(e.date)}: ${e.label}`, value: "1", cite: evCites(e).find((c) => c.quote && /otion|CONTINUED/i.test(c.quote)) ?? evCites(e)[0] })),
      cites: [
        ...list.slice(0, 4).flatMap((e) => evCites(e).slice(0, 1)),
        ...(list.length === 0 ? [...(events[0] ? evCites(events[0]).slice(0, 1) : []), { kind: "method" as const, label: `No ${what === "cont" ? "continuance" : "hearing meeting"} appears in the minutes for this application, so the count is 0. The quote above is the application heading the record was built from.` }] : []),
      ],
    };
  }
  return null;
}

// ---- state data: permits and parcels -------------------------------------------------------------

function permitCite(town: string, year: string): Cite {
  const d = getDecdPermits();
  const name = getTown(town)?.name ?? town;
  return {
    kind: "dataset",
    label: `Connecticut Department of Economic and Community Development, “${d.source.name},” data.ct.gov dataset ${d.source.dataset}, row “${name}”, column ${year}. ${d.source.url} (data last updated ${d.source.rowsUpdatedAt.slice(0, 10)}; retrieved ${d.source.retrieved.slice(0, 10)}).`,
    url: d.source.url,
    note: d.source.note,
  };
}

function townPermits(town: string): Record<string, number | null> | null {
  const name = getTown(town)?.name;
  return getDecdPermits().towns.find((t) => t.town === name)?.units ?? null;
}

function permitNode(town: string, id: string, rest: string): TraceNode | null {
  const units = townPermits(town);
  if (!units) return null;
  const name = getTown(town)?.name ?? town;
  const [kind, arg] = rest.split(":");
  if (kind === "year") {
    return {
      id, title: `Housing units authorized by permit, ${arg} (${name})`, value: int(units[arg]),
      explain: "Homes (units) authorized by building permits in the year, as reported by the town to the state. This counts permits issued, not homes completed.",
      inputs: [],
      cites: [permitCite(town, arg), { kind: "method", label: `Open-data API row: ${getDecdPermits().source.api}?towns=${name}` }],
      caveat: "Through 2017 these figures come from the U.S. Census Bureau; from 2018 from a DECD permit survey. The series is town-reported and can be revised.",
    };
  }
  if (kind === "approvedunits") {
    const list = approvedWithUnits(town, Number(arg));
    const total = list.reduce((a, p) => a + (p.units ?? 0), 0);
    return {
      id, title: `Homes in applications approved in ${arg} (${name})`, value: int(total),
      formula: "sum of the stated number of homes in each full-process application approved in the year",
      steps: [list.length ? `= ${list.map((p) => int(p.units)).join(" + ")}` : "= no approved application with a stated home count", `= ${int(total)}`],
      explain: "Each record is an application approved by P&Z or the ZBA in that year whose minutes state a number of homes. Applications with no stated count are left out, and final-plan records and accessory-unit requests are not included.",
      records: recordsFor(town, list), allCitations: allCitationsFor(town, list), cites: sourceCitesForRecords(town, list),
      caveat: "Counts homes in approvals, which are not permits or completions.",
    };
  }
  if (kind === "byright") {
    const P = units[arg] ?? 0;
    const A = approvedUnits(town, Number(arg));
    const R = Math.max(0, P - A);
    return {
      id, title: `Estimated by-right homes permitted in ${arg} (${name})`, value: int(R),
      formula: "by-right estimate = max(0, homes permitted − homes in applications approved that year)",
      steps: [`= max(0, ${int(P)} − ${int(A)})`, `= ${int(R)}`],
      explain: "Homes that were permitted but are not covered by that year's approvals are assumed to have gone straight to a building permit without a discretionary hearing. This is a rough estimate, not a record of individual permits.",
      inputs: [{ label: `Homes permitted in ${arg}`, value: int(P), id: `permit:year:${arg}` }, { label: `Homes in applications approved in ${arg}`, value: int(A), id: `permit:approvedunits:${arg}` }],
      cites: [{ kind: "method", label: "Computed by the platform from the two inputs above; no source document states this number." }],
      caveat: "Approvals usually come months or years before permits, so one year's figure can be too high or too low. The estimate is floored at zero, so a year with more approved homes than permits shows none even if some by-right homes were permitted.",
    };
  }
  if (kind === "sum") {
    const [a, b] = arg.split("-").map(Number);
    const ys = Array.from({ length: b - a + 1 }, (_, k) => String(a + k));
    const total = ys.reduce((s, y) => s + (units[y] ?? 0), 0);
    return {
      id, title: `Housing units authorized by permit, ${a} to ${b} (${name})`, value: int(total),
      formula: `sum of yearly permit totals, ${a} through ${b}`,
      steps: [`= ${ys.map((y) => int(units[y])).join(" + ")}`, `= ${int(total)}`],
      inputs: ys.map((y) => ({ label: y, value: int(units[y]), id: `permit:year:${y}` })),
      cites: [permitCite(town, `${a}–${b}`)],
      caveat: "Permits authorized are not homes built; some are never built and some completions lag by years.",
    };
  }
  return null;
}

function parcelQueryUrl(dataset: string, where: string): string {
  return `https://data.ct.gov/resource/${dataset}.json?$select=pid,location,state_use,number_of_units,ayb&$where=${encodeURIComponent(where)}`;
}

function builtCite(town: string, year: string, extra?: string): Cite {
  const b = getBuilt(town)!;
  const where = `upper(property_city)='SHELTON' AND state_use in('100','800') AND ayb like '${year}%'`;
  return {
    kind: "dataset",
    label: `Connecticut Office of Policy and Management / CT GIS Office, “${b.source.name},” data.ct.gov dataset ${b.source.dataset}, Shelton parcels with state use 100 or 800 and actual year built ${year}${extra ? `, ${extra}` : ""}. ${b.source.url} (data last updated ${b.source.rowsUpdatedAt.slice(0, 10)}; retrieved ${b.source.retrieved.slice(0, 10)}). Reproduce: ${parcelQueryUrl(b.source.dataset, where)}`,
    url: parcelQueryUrl(b.source.dataset, where),
    note: "Owner, mailing and sale-party fields were not collected.",
  };
}

function builtNode(town: string, id: string, rest: string): TraceNode | null {
  const b = getBuilt(town);
  if (!b) return null;
  const [kind, ...r] = rest.split(":");
  const arg = r.join(":");
  const caveat = "Assessor-based proxy, not a certificate-of-occupancy count: the year built is entered by the assessor and new buildings, especially multi-unit ones, can appear late. Earlier years may be revised upward in later parcel files.";
  if (kind === "year") {
    const y = b.byYear[arg];
    if (!y) return null;
    return {
      id, title: `Homes built in ${arg}, from parcel records (Shelton)`, value: int(y.homes),
      formula: "homes = residential parcels (1 each) + units on apartment parcels",
      steps: [`= ${int(y.residentialParcels)} residential parcels + ${int(y.apartmentUnits)} apartment units (${y.apartmentParcels} apartment parcels)`, `= ${int(y.homes)}`],
      explain: b.rule, cites: [builtCite(town, arg), { kind: "method", label: "Summarized by scripts/build-parcel-summary.ts from the downloaded parcel file." }], caveat,
    };
  }
  if (kind === "sum") {
    const [a, c] = arg.split("-").map(Number);
    const ys = Array.from({ length: c - a + 1 }, (_, k) => String(a + k));
    const total = ys.reduce((s, y) => s + (b.byYear[y]?.homes ?? 0), 0);
    return {
      id, title: `Homes built ${a} to ${c}, from parcel records (Shelton)`, value: int(total),
      formula: `sum of homes built per year, ${a} through ${c}`, steps: [`= ${ys.map((y) => int(b.byYear[y]?.homes ?? 0)).join(" + ")}`, `= ${int(total)}`],
      inputs: ys.map((y) => ({ label: y, value: int(b.byYear[y]?.homes ?? 0), id: `built:year:${y}` })),
      cites: [builtCite(town, `${a}–${c}`)], caveat,
    };
  }
  if (kind === "parcel") {
    const p = b.apartments.find((x) => x.pid === arg);
    if (!p) return null;
    const where = `upper(property_city)='SHELTON' AND location='${p.location}'`;
    return {
      id, title: `Apartment parcel: ${p.location} (${p.units} units, built ${p.ayb})`, value: `${p.units} units`,
      explain: `One apartment parcel (state use 800) in the ${b.source.name} file with ${p.units} stated units and actual year built ${p.ayb}; zoning ${p.zone}.`,
      cites: [{ kind: "dataset", label: `Connecticut OPM / CT GIS Office, “${b.source.name},” data.ct.gov dataset ${b.source.dataset}, parcel ${p.pid.replace(/\s+/g, " ")}, ${p.location}: number_of_units ${p.units}, ayb ${p.ayb}. ${b.source.url} (retrieved ${b.source.retrieved.slice(0, 10)}). Reproduce: ${parcelQueryUrl(b.source.dataset, where)}`, url: parcelQueryUrl(b.source.dataset, where) }],
      caveat,
    };
  }
  return null;
}

// ---- walking the graph (used by tests) ---------------------------------------------------------

export function children(node: TraceNode): string[] {
  return (node.inputs ?? []).map((i) => i.id).filter(Boolean) as string[];
}

