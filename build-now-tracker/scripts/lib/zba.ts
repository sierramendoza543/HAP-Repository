/**
 * Zoning Board of Appeals minutes are verbatim transcripts. What we can read reliably:
 *  - the request, read aloud as "#0626-04, 0 Waverly Road, ... for the following 2 variances ..."
 *  - the decision: "upon motion made by X and seconded by Y, the Board unanimously voted that
 *    'In the application #0626-04, ... were approved'"
 *  - the board's stated findings ("Inasmuch as ...")
 *  - "(HEARING CONTINUED UNTIL NEXT MEETING)" markers
 * Application numbers are MMYY-NN (month and year of the hearing, then a sequence number).
 */
import { norm } from "./segment.ts";

export interface ZbaRequest {
  appNo: string; // "0626-04"
  request: string; // verbatim paragraph (normalized whitespace)
}
export interface ZbaDecision {
  appNo: string;
  verb: "approved" | "denied" | "withdrawn" | "tabled" | "other";
  quote: string; // from "upon motion made" through the verb, verbatim
  vote: string; // e.g. "the Board unanimously voted"
  findings: string[]; // "Inasmuch as ..." sentences that follow
}

const APPNO = /#\s?(\d{4})\s?-\s?(\d{2})\b/;
const fmt = (a: string, b: string) => `${a}-${b}`;

export function zbaRequests(text: string): ZbaRequest[] {
  const lines = text.split("\n");
  const best = new Map<string, string>();
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].trim().match(/^#\s?(\d{4})\s?-\s?(\d{2})\b/);
    if (!m) continue;
    const para: string[] = [];
    for (let j = i; j < lines.length && lines[j].trim() !== "" && para.length < 8; j++) para.push(lines[j].trim());
    const p = norm(para.join(" "));
    if (!/\b(variances?|appeals?|special|exceptions?|certificates?|permits?)\b/i.test(p)) continue;
    const key = fmt(m[1], m[2]);
    if (!best.has(key) || p.length > best.get(key)!.length) best.set(key, p);
  }
  return [...best].map(([appNo, request]) => ({ appNo, request }));
}

export function zbaDecisions(text: string): ZbaDecision[] {
  const t = norm(text);
  const out: ZbaDecision[] = [];
  const re = /upon motion made by (.{3,90}?) and seconded by (.{3,90}?), the Board ((?:unanimously )?voted|by a vote of [^,]{1,40}voted) that "?In the application #?\s?(\d{4})\s?-\s?(\d{2})(.{0,1100}?)\b(?:were|was|is|are)\s+(approved|denied|granted|withdrawn|tabled|continued|rejected)\b[^.]{0,60}\./gi;
  for (const m of t.matchAll(re)) {
    const verbRaw = m[7].toLowerCase();
    const verb: ZbaDecision["verb"] = verbRaw === "approved" || verbRaw === "granted" ? "approved" : verbRaw === "denied" || verbRaw === "rejected" ? "denied" : verbRaw === "withdrawn" ? "withdrawn" : verbRaw === "tabled" ? "tabled" : "other";
    const after = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 1800);
    const findings = [...after.matchAll(/Inasmuch as [^;]{20,400}?[;.]/g)].slice(0, 5).map((x) => x[0]);
    out.push({ appNo: fmt(m[4], m[5]), verb, quote: m[0].trim(), vote: `the Board ${m[3]}`, findings });
  }
  return out;
}

export function zbaContinued(text: string): string[] {
  const out: string[] = [];
  let current: string | null = null;
  for (const line of text.split("\n")) {
    const m = line.match(APPNO);
    if (m) current = fmt(m[1], m[2]);
    if (/\(\s*HEARING CONTINUED/i.test(line) && current && !out.includes(current)) out.push(current);
  }
  return out;
}

/** Variances and appeals that bear on creating homes (new houses, lots, accessory units), not additions or garages. */
export function zbaLooksLikeHousing(request: string): boolean {
  const housing = /subdivi|(new|single[- ]family|two[- ]family|multi-?family)\s+(home|house|dwelling|residence)|single[- ]family residence|dwelling|apartment|in-law|accessory (apartment|dwelling)|\bunits?\b|create (a |an |two |three )?(new )?lots?|lot frontage|lot square|lot area/i;
  const notHousing = /\b(addition|deck|pool|garage|shed|fence|sign|porch|dormer|patio|retaining wall|gazebo)\b/i;
  if (!housing.test(request)) return false;
  // "to construct an additional garage" is not housing, but "single-family residence subdivision" is.
  return !(notHousing.test(request) && !/subdivi|new (home|house|dwelling)|create .{0,12}lots?|two[- ]family|dwelling unit|apartment|in-law/i.test(request));
}
