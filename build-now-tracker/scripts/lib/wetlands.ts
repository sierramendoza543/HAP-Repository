/**
 * Inland Wetlands Commission minutes. Two wordings appear:
 *  2020-2022: "Vice Chairman Wilson motioned to approve PERMIT-APPLICATION #22-03, ... Commissioner
 *             Dunford second the motion. A voice vote was taken, motion passed unanimously."
 *  2022-2023: "Motion made by Comm. Kawalautzki, seconded by Comm. Cristiano, to approve Appl. #22-12
 *             with the conditions ... On a voice vote, the Inland Wetlands Commission voted
 *             unanimously to approve the motion."
 * Everything returned is a verbatim slice of the whitespace-normalized text.
 */
import { norm } from "./segment.ts";

export interface WetlandsRequest {
  appNo: string; // "22-03"
  request: string; // the application heading and proposal, verbatim
}

export type WetlandsAction = "approved" | "denied" | "tabled" | "filed" | "hearing" | "other";

export interface WetlandsMotion {
  appNo: string;
  action: WetlandsAction;
  quote: string; // whole motion through the vote sentence
  vote: string; // the vote sentence, e.g. "motion passed unanimously."
  result: "passed" | "failed";
  index: number;
}

const APPNO = /(?:PERMIT[-\s]*APPLICATION|Permit\s+Appl(?:ication)?\.?|Appl(?:ication)?\.?)\s*#?\s*((?:20)?\d{2}-\d{2}[A-Z0-9-]*)/gi;

export function normApp(raw: string): string {
  return raw.replace(/^20(\d{2}-)/, "$1").toUpperCase();
}

export function wetlandsRequests(text: string): WetlandsRequest[] {
  const lines = text.split("\n");
  const best = new Map<string, string>();
  for (let i = 0; i < lines.length; i++) {
    const m = [...lines[i].matchAll(APPNO)][0];
    if (!m || !/^\s*(?:\d+[.)]|[A-Z][.)])?\s*(?:B\.\s*)?(?:PERMIT|Permit|Appl)/.test(lines[i])) continue;
    const para: string[] = [];
    for (let j = i; j < lines.length && lines[j].trim() !== "" && para.length < 9; j++) {
      // A new numbered or lettered application heading ends the paragraph (items are not always separated by a blank line).
      if (j > i && /^\s*(?:\d+[.)]|[A-Z][.)])\s*(?:PERMIT|Permit|Appl)/.test(lines[j])) break;
      para.push(lines[j].trim());
    }
    const p = norm(para.join(" "));
    if (!/\b(proposal|construct|create|after-the-fact|revision|subdivision|development)\b/i.test(p)) continue;
    const key = normApp(m[1]);
    if (!best.has(key) || p.length > best.get(key)!.length) best.set(key, p);
  }
  return [...best].map(([appNo, request]) => ({ appNo, request }));
}

export function classify(actionText: string): WetlandsAction {
  const a = actionText.toLowerCase();
  if (/\b(reconvene|recess|continue|close)\b.{0,25}public hearing|public hearing/.test(a)) return "hearing";
  if (/\b(adjourn|minutes|schedule|hire|staff contact|dates)\b/.test(a)) return "other";
  if (/\bden(y|ial)\b/.test(a)) return "denied";
  if (/\btable\b/.test(a)) return "tabled";
  if (/\b(approve|approval|grant)\b/.test(a)) return "approved";
  if (/\baccept\b|send .{0,40}(engineer|review)/.test(a)) return "filed";
  return "other";
}

export function wetlandsMotions(text: string): WetlandsMotion[] {
  const t = norm(text);
  const mentions: Array<{ index: number; appNo: string }> = [];
  for (const m of t.matchAll(APPNO)) mentions.push({ index: m.index ?? 0, appNo: normApp(m[1]) });
  const appBefore = (idx: number) => [...mentions].reverse().find((x) => x.index <= idx)?.appNo ?? null;

  const out: WetlandsMotion[] = [];
  const push = (index: number, quote: string, actionText: string, vote: string) => {
    const appInside = [...quote.matchAll(APPNO)][0];
    const appNo = appInside ? normApp(appInside[1]) : appBefore(index);
    if (!appNo) return;
    const action = classify(actionText);
    // Routine motions (minutes, adjourning, schedules) are not about the application.
    if (!appInside && !/\bapplication\b|\bpublic hearing\b/i.test(actionText)) return;
    if (action === "other") return;
    out.push({ appNo, action, quote, vote, result: /failed/i.test(vote) ? "failed" : "passed", index });
  };

  // Style 1 (2020-2022)
  const A = /((?:Vice Chairman|Chairman|Commissioner|Comm\.) [A-Z][a-z]+) motioned to ([^]{3,900}?)(?:A )?voice vote was taken[,;]? (motion (?:passed|failed)[^.]*\.)/g;
  for (const m of t.matchAll(A)) push(m.index ?? 0, m[0].trim(), m[2].slice(0, 160), m[3].trim());

  // Style 2 (2022-2023)
  const B = /Motion made by ((?:Comm\.|Chairman|Vice[- ]Chair\w*) ?[A-Z][a-z]+),? seconded by [^,]{2,40},? to ([^]{3,900}?)On a voice vote, the Inland Wetlands Commission voted ([^.]*\.)/g;
  for (const m of t.matchAll(B)) push(m.index ?? 0, m[0].trim(), m[2].slice(0, 160), `the Inland Wetlands Commission voted ${m[3]}`.trim());

  // Style 3 (rare): "Mr. Baia suggested that a commissioner make a motion to table Appl. #2023-01 and Chairman Zahornasky made the motion."
  const C = /motion to (table|approve|deny) (?:Permit )?Appl(?:ication)?\.? ?#? ?((?:20)?\d{2}-\d{2}[A-Z0-9-]*) and ((?:Vice[- ]Chair\w*|Chairman|Comm\.|Commissioner) ?[A-Z][a-z]+) made the motion\./gi;
  for (const m of t.matchAll(C)) out.push({ appNo: normApp(m[2]), action: classify(m[1]), quote: m[0].trim(), vote: "made the motion.", result: "passed", index: m.index ?? 0 });

  return out.sort((a, b) => a.index - b.index);
}

// ---- address matching between boards -----------------------------------------------------------

const NOT_STREET = new Set(["sq", "ft", "acres", "acre", "units", "unit", "lots", "lot", "parking", "spaces", "apartments", "apartment", "residential", "dwellings", "dwelling", "single", "family", "story", "stories", "feet", "foot", "percent", "townhouses", "condominiums", "bedroom", "building", "buildings", "and", "for", "map", "zone"]);

/** Keys like "453|river": a street number paired with the first word of the street name. */
export function addressKeys(text: string): Set<string> {
  const keys = new Set<string>();
  const re = /((?:\d{1,4}(?:\s*[\/&,-]\s*|\s+(?:&|and)\s+))*\d{1,4})\s+(?:(?:old|new|north|south|east|west|upper|lower)\s+)?([a-z]{3,})/gi;
  for (const m of text.toLowerCase().matchAll(re)) {
    const word = m[2];
    if (NOT_STREET.has(word)) continue;
    for (const n of m[1].match(/\d{1,4}/g) ?? []) if (n !== "0") keys.add(`${n}|${word}`);
  }
  return keys;
}

export function sameAddress(a: string, b: string): boolean {
  const y = addressKeys(b);
  return [...addressKeys(a)].some((k) => y.has(k));
}
