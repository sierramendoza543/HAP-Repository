/**
 * Plain-language findings computed from the data. Every sentence is built from computed numbers,
 * and every number in it carries a trace id so it can be clicked down to its sources.
 */
import type { PipelineEvent, Project } from "./types";
import { MIN_N_FOR_PERCENT, decidedShare, eventsByProject, funnel, hadHearing, isFullProcess, median, outcomeCounts, reasonTally } from "./stats";
import { SET, ratioId, setId } from "./traceLink";

/** A piece of a sentence: plain text, or a number with a trace id. */
export type Part = string | { t: string; id: string };

export interface Finding {
  parts: Part[];
  text: string;
  keys: string[]; // projects behind the statement
  href?: string;
  strength: "firm" | "small-sample";
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const mk = (parts: Part[], rest: Omit<Finding, "parts" | "text">): Finding => ({
  parts,
  text: parts.map((p) => (typeof p === "string" ? p : p.t)).join(""),
  ...rest,
});
const n = (t: string | number, id: string): Part => ({ t: String(t), id });

export function findings(town: string, projects: Project[], events: PipelineEvent[]): Finding[] {
  const out: Finding[] = [];
  const cohort = projects.filter(isFullProcess);
  const by = eventsByProject(events);
  const f = funnel(projects, events);
  const decidedKeys = f[2].keys;
  const c = outcomeCounts(cohort);
  const DEC = SET.decided;

  // 1. Outcomes of decided applications
  const share = decidedShare(c);
  if (share) {
    out.push(
      mk(
        [
          n(c.approved, setId(SET.approved)), " of ", n(share.n, setId(DEC)), " decided housing applications were approved (",
          n(pct(share.approved), ratioId(SET.approved, DEC)), "), ",
          n(c.denied, setId("cohort=full&outcome=Denied")), " denied (", n(pct(share.denied), ratioId("cohort=full&outcome=Denied", DEC)), ") and ",
          n(c.withdrawn, setId("cohort=full&outcome=Withdrawn")), " withdrawn (", n(pct(share.withdrawn), ratioId("cohort=full&outcome=Withdrawn", DEC)), ").",
        ],
        { keys: decidedKeys, href: `/town/${town}/projects`, strength: "firm" },
      ),
    );
  } else if (c.approved + c.denied + c.withdrawn > 0) {
    out.push(
      mk(
        ["Only ", n(c.approved + c.denied + c.withdrawn, setId(DEC)), " applications have a recorded decision (", n(c.approved, setId(SET.approved)), " approved, ", n(c.denied, setId("cohort=full&outcome=Denied")), " denied, ", n(c.withdrawn, setId("cohort=full&outcome=Withdrawn")), " withdrawn), so no percentages are shown (", n("why", "method:min-n"), ")."],
        { keys: decidedKeys, href: `/town/${town}/projects`, strength: "small-sample" },
      ),
    );
  }

  // 2. Hearings and continuances
  const heard = cohort.filter((p) => hadHearing(by.get(p.key) ?? []));
  const continued = heard.filter((p) => p.continuances > 0);
  if (heard.length >= MIN_N_FOR_PERCENT) {
    const CONT = "cohort=full&hearing=1&contmin=1";
    out.push(
      mk([n(continued.length, setId(CONT)), " of ", n(heard.length, setId(SET.hearing)), " applications that reached a public hearing (", n(pct(continued.length / heard.length), ratioId(CONT, SET.hearing)), ") had the hearing continued at least once."], {
        keys: continued.map((p) => p.key), href: `/town/${town}/projects`, strength: "firm",
      }),
    );
  }

  // 3. Time to decision, for applications with a hearing
  const timed = heard.filter((p) => p.daysToDecision !== null && p.daysToDecision > 0);
  const med = median(timed.map((p) => p.daysToDecision as number));
  const TIMED = "cohort=full&hearing=1&days=0-";
  if (med !== null && timed.length >= 5) {
    out.push(
      mk(["Among ", n(timed.length, setId(TIMED)), " applications with a hearing and a recorded decision, the median time from first appearance in the minutes to decision was ", n(`${Math.round(med)} days`, `median:days:${TIMED}`), "."], {
        keys: timed.map((p) => p.key), href: `/town/${town}/analysis/duration`, strength: timed.length >= MIN_N_FOR_PERCENT ? "firm" : "small-sample",
      }),
    );
  }

  // 4. Most-cited commission concerns on denied or withdrawn projects
  const stopped = cohort.filter((p) => p.outcome === "Denied" || p.outcome === "Withdrawn");
  const tally = reasonTally(stopped).filter((t) => t.who === "commission");
  if (tally.length && stopped.length >= 3 && tally[0].projects.length >= 3) {
    const top = tally[0];
    const STOP = "cohort=full&outcome=Denied,Withdrawn";
    out.push(
      mk(["Among ", n(stopped.length, setId(STOP)), " denied or withdrawn applications, “", top.code, "” was the most frequently voiced commission concern (", n(top.projects.length, setId(`${STOP}&reason=${top.code}|commission`)), " of ", n(stopped.length, setId(STOP)), "). Concerns are detected automatically from the minutes; check the quotes."], {
        keys: top.projects, href: `/town/${town}/analysis/reasons`, strength: stopped.length >= MIN_N_FOR_PERCENT ? "firm" : "small-sample",
      }),
    );
  }

  // 5. Unknown outcomes (honesty)
  if (c.unknown > 0) {
    out.push(
      mk([n(c.unknown, setId("cohort=full&outcome=Unknown")), " applications have no decision in the minutes collected, so they are left out of approval and denial rates."], {
        keys: cohort.filter((p) => p.outcome === "Unknown").map((p) => p.key), href: `/town/${town}/projects`, strength: "firm",
      }),
    );
  }
  return out;
}
