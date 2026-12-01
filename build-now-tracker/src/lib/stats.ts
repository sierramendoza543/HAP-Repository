/**
 * Pipeline statistics, computed from projects and events. Pure functions: easy to test, and every
 * figure can be traced back to the list of projects that produced it (`keys`).
 */
import type { PipelineEvent, Project } from "./types";

export const MIN_N_FOR_PERCENT = 10;

export interface Stage {
  id: "filed" | "hearing" | "decided" | "approved";
  label: string;
  keys: string[];
}

const HEARING = new Set(["hearing_opened", "hearing_session", "hearing_continued", "hearing_closed", "hearing_set"]);

export function eventsByProject(events: PipelineEvent[]): Map<string, PipelineEvent[]> {
  const m = new Map<string, PipelineEvent[]>();
  for (const e of events) (m.get(e.projectKey) ?? m.set(e.projectKey, []).get(e.projectKey)!).push(e);
  return m;
}

export const hadHearing = (evs: PipelineEvent[]) => evs.some((e) => HEARING.has(e.action));
export const hearingClosed = (evs: PipelineEvent[]) => evs.some((e) => e.action === "hearing_closed" && e.vote?.result !== "failed");
export const decided = (p: Project) => p.outcome === "Approved" || p.outcome === "Denied" || p.outcome === "Withdrawn";

/** Final-plan records are a second approval for a building the commission already approved. */
export const isFinalPlans = (p: Project) => p.flags.some((f) => f.startsWith("final plans"));

/**
 * Applications that seek a new approval through the hearing process. Excludes ADU / in-law requests
 * (approved administratively at meetings) and final-plan records (already approved earlier).
 */
export const isFullProcess = (p: Project) => p.type !== "ADU / in-law" && !isFinalPlans(p);

export function funnel(projects: Project[], events: PipelineEvent[]): Stage[] {
  const by = eventsByProject(events);
  const cohort = projects.filter(isFullProcess);
  const keys = (f: (p: Project, evs: PipelineEvent[]) => boolean) => cohort.filter((p) => f(p, by.get(p.key) ?? [])).map((p) => p.key);
  return [
    { id: "filed", label: "Application on record", keys: cohort.map((p) => p.key) },
    { id: "hearing", label: "Public hearing held", keys: keys((_, e) => hadHearing(e)) },
    { id: "decided", label: "Decision recorded", keys: keys((p) => decided(p)) },
    { id: "approved", label: "Approved", keys: keys((p) => p.outcome === "Approved") },
  ];
}

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export interface OutcomeCounts {
  approved: number;
  denied: number;
  withdrawn: number;
  open: number;
  unknown: number;
  total: number;
}
export function outcomeCounts(projects: Project[]): OutcomeCounts {
  const c: OutcomeCounts = { approved: 0, denied: 0, withdrawn: 0, open: 0, unknown: 0, total: projects.length };
  for (const p of projects) {
    if (p.outcome === "Approved") c.approved++;
    else if (p.outcome === "Denied") c.denied++;
    else if (p.outcome === "Withdrawn") c.withdrawn++;
    else if (p.outcome === "Open") c.open++;
    else c.unknown++;
  }
  return c;
}

/** Share of decided projects that ended in each outcome. Returns null when too few to state a percentage. */
export function decidedShare(c: OutcomeCounts): { approved: number; denied: number; withdrawn: number; n: number } | null {
  const n = c.approved + c.denied + c.withdrawn;
  if (n < MIN_N_FOR_PERCENT) return null;
  return { approved: c.approved / n, denied: c.denied / n, withdrawn: c.withdrawn / n, n };
}

export function unitTotals(projects: Project[]): { known: number; unknownCount: number; sum: number } {
  let sum = 0;
  let known = 0;
  for (const p of projects) {
    if (p.units === null) continue;
    sum += p.units;
    known++;
  }
  return { known, unknownCount: projects.length - known, sum };
}

export interface ReasonTally {
  code: string;
  who: "commission" | "public" | "staff";
  projects: string[]; // distinct project keys
  evidence: string[];
}
export function reasonTally(projects: Project[]): ReasonTally[] {
  const m = new Map<string, ReasonTally>();
  for (const p of projects) {
    for (const r of p.reasons) {
      if (r.stance === "support") continue;
      const k = `${r.code}|${r.who}`;
      const t = m.get(k) ?? { code: r.code, who: r.who, projects: [], evidence: [] };
      if (!t.projects.includes(p.key)) t.projects.push(p.key);
      t.evidence.push(r.evidence);
      m.set(k, t);
    }
  }
  return [...m.values()].sort((a, b) => b.projects.length - a.projects.length);
}

export function histogram(values: number[], edges: number[]): number[] {
  const out = new Array(edges.length + 1).fill(0);
  for (const v of values) {
    let i = 0;
    while (i < edges.length && v >= edges[i]) i++;
    out[i]++;
  }
  return out;
}
