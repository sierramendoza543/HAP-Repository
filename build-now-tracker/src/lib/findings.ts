/**
 * Plain-language findings computed from the data. Every sentence is built from computed numbers,
 * and carries the project keys behind it so the UI can link to them.
 */
import type { PipelineEvent, Project } from "./types";
import { MIN_N_FOR_PERCENT, decidedShare, eventsByProject, funnel, hadHearing, isFullProcess, median, outcomeCounts, reasonTally } from "./stats";

export interface Finding {
  text: string;
  keys: string[]; // projects behind the statement
  href?: string;
  strength: "firm" | "small-sample";
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function findings(town: string, projects: Project[], events: PipelineEvent[]): Finding[] {
  const out: Finding[] = [];
  const cohort = projects.filter(isFullProcess);
  const by = eventsByProject(events);
  const f = funnel(projects, events);
  const decidedKeys = f[2].keys;
  const c = outcomeCounts(cohort);

  // 1. Outcomes of decided applications
  const share = decidedShare(c);
  if (share) {
    out.push({
      text: `${c.approved} of ${share.n} decided housing applications were approved (${pct(share.approved)}), ${c.denied} denied (${pct(share.denied)}) and ${c.withdrawn} withdrawn (${pct(share.withdrawn)}).`,
      keys: decidedKeys, href: `/town/${town}/projects`, strength: "firm",
    });
  } else if (c.approved + c.denied + c.withdrawn > 0) {
    out.push({
      text: `Only ${c.approved + c.denied + c.withdrawn} applications have a recorded decision (${c.approved} approved, ${c.denied} denied, ${c.withdrawn} withdrawn), so no percentages are shown.`,
      keys: decidedKeys, href: `/town/${town}/projects`, strength: "small-sample",
    });
  }

  // 2. Hearings and continuances
  const heard = cohort.filter((p) => hadHearing(by.get(p.key) ?? []));
  const continued = heard.filter((p) => p.continuances > 0);
  if (heard.length >= MIN_N_FOR_PERCENT) {
    out.push({
      text: `${continued.length} of ${heard.length} applications that reached a public hearing (${pct(continued.length / heard.length)}) had the hearing continued at least once.`,
      keys: continued.map((p) => p.key), href: `/town/${town}/projects`, strength: "firm",
    });
  }

  // 3. Time to decision, for applications with a hearing
  const timed = heard.filter((p) => p.daysToDecision !== null && p.daysToDecision > 0);
  const med = median(timed.map((p) => p.daysToDecision as number));
  if (med !== null && timed.length >= 5) {
    out.push({
      text: `Among ${timed.length} applications with a hearing and a recorded decision, the median time from first appearance in the minutes to decision was ${Math.round(med)} days.`,
      keys: timed.map((p) => p.key), href: `/town/${town}/analysis/duration`, strength: timed.length >= MIN_N_FOR_PERCENT ? "firm" : "small-sample",
    });
  }

  // 4. Most-cited commission concerns on denied or withdrawn projects
  const stopped = cohort.filter((p) => p.outcome === "Denied" || p.outcome === "Withdrawn");
  const tally = reasonTally(stopped).filter((t) => t.who === "commission");
  if (tally.length && stopped.length >= 3 && tally[0].projects.length >= 3) {
    const top = tally[0];
    out.push({
      text: `Among ${stopped.length} denied or withdrawn applications, “${top.code}” was the most frequently voiced commission concern (${top.projects.length} of ${stopped.length}). Concerns are detected automatically from the minutes; check the quotes.`,
      keys: top.projects, href: `/town/${town}/analysis/reasons`, strength: stopped.length >= MIN_N_FOR_PERCENT ? "firm" : "small-sample",
    });
  }

  // 5. Unknown outcomes (honesty)
  if (c.unknown > 0) {
    out.push({
      text: `${c.unknown} applications have no decision in the minutes collected, so they are left out of approval and denial rates.`,
      keys: cohort.filter((p) => p.outcome === "Unknown").map((p) => p.key), href: `/town/${town}/projects`, strength: "firm",
    });
  }
  return out;
}
