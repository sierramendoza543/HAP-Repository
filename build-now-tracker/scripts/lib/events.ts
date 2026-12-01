/**
 * Turns segmented minutes into candidate events. Deterministic: classification is by keyword on
 * the motion sentence. Every event carries verbatim quotes that are checked against the text.
 */
import { applicationNumber, motionsOf, norm, type Item } from "./segment.ts";

export type Action =
  | "filed" // accepted for review
  | "hearing_set"
  | "hearing_continued"
  | "hearing_opened" // public hearing opened (no motion needed)
  | "hearing_session" // hearing discussed again without a motion
  | "hearing_closed"
  | "approved"
  | "denied"
  | "withdrawn"
  | "tabled"
  | "other";

export function classifyMotion(action: string): Action {
  const a = action.toLowerCase();
  if (/minutes/.test(a)) return "other";
  if (/\b(bond|release|extension|as-?built|performance|erosion|effective date|fee in lieu)\b/.test(a) && !/\b(deny|denial)\b/.test(a)) return "other";
  if (/withdraw/.test(a)) return "withdrawn";
  if (/move the resolution for discussion/.test(a)) return "other";
  if (/\b(deny|denial|disapprove)/.test(a)) return "denied";
  if (/close the public hearing|close the hearing/.test(a)) return "hearing_closed";
  if (/(letter|request)\w*[^.]{0,40}continuance|continuance[^.]{0,40}(letter|request)/.test(a)) return "hearing_continued";
  if (/continue the public hearing|continue the hearing|continue (this|the) (application|hearing)/.test(a)) return "hearing_continued";
  if (/accept for review/.test(a) && /(set|schedule).*(public )?hearing/.test(a)) return "hearing_set";
  if (/accept for review/.test(a)) return "filed";
  if (/(set|schedule).*(public )?hearing/.test(a)) return "hearing_set";
  if (/\btable\b|\bpostpone/.test(a)) return "tabled";
  if (/\bapprove\b|\bapproval\b|\bgrant\b/.test(a) && !/rescind/.test(a)) return "approved";
  return "other";
}

export interface CandidateEvent {
  docId: string;
  date: string | null;
  board: string;
  appKey: string; // "pzc:23-13" or "pzc:czc:2023-09-13:36 birchbank road"
  appNumber: string | null;
  heading: string; // verbatim (normalized) heading quote
  action: Action;
  motionText: string;
  voteText: string | null;
  result: "passed" | "failed" | null;
  yes: number | null;
  no: number | null;
  page: number;
  section: string;
}

const HOUSING = /residential|dwelling|apartment|in-law|housing|multi-?family|town ?house|condominium|subdivi|resubdivi|\bunits?\b|single[- ]family|two[- ]family|affordable|\bPDD\b|8-30g|accessory/i;

export function isHousingCandidate(it: Item): boolean {
  return HOUSING.test(it.heading) || HOUSING.test(it.body.slice(0, 1500));
}

const slug = (s: string) => norm(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 60);

export function eventsFromItem(it: Item, doc: { id: string; date: string | null; board: string; key: string }): CandidateEvent[] {
  const appNumber = applicationNumber(it);
  // Items without an application number are only kept when they look like a zoning-compliance request.
  // Without an application number, keep only accessory-unit / in-law requests (the housing ones).
  const czc = /\bfor an? (in-law|accessory|apartment)|accessory dwelling|\bADU\b/i.test(it.heading) && /\b\d{1,4}\s+[A-Z][A-Za-z]+/.test(it.heading) && !/\b(noted|presented|discussed|explained|stated|asked)\b/i.test(it.heading.slice(0, 120));
  if (!appNumber && !czc) return [];
  if (/^minutes for approval/i.test(it.heading)) return [];
  const appKey = appNumber ? `${doc.key}:${appNumber}` : `${doc.key}:czc:${doc.date}:${slug(it.heading)}`;
  const base = { docId: doc.id, date: doc.date, board: doc.board, appKey, appNumber, heading: it.heading, page: it.page, section: it.section };
  const ms = motionsOf(it.body);
  if (ms.length === 0) {
    // No motion: the hearing opened, resumed, or the item was only discussed.
    const opened = /initiation of (the )?public hearing|opened the public hearing|public hearing (was )?opened/i.test(it.body.slice(0, 1200));
    const hearing = /public hearing/i.test(it.section) || /continuation of/i.test(it.heading) || /public hearing/i.test(it.body.slice(0, 600));
    const action: Action = opened ? "hearing_opened" : hearing ? "hearing_session" : "other";
    return [{ ...base, action, motionText: "", voteText: null, result: null, yes: null, no: null }];
  }
  return ms.map((m) => ({ ...base, action: classifyMotion(m.action), motionText: m.text, voteText: m.vote, result: m.result, yes: m.yes, no: m.no }));
}
