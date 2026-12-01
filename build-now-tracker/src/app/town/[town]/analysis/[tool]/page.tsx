import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvents, getProjects, projectSlug } from "@/lib/data";
import { eventsByProject, hadHearing, histogram, isFullProcess, median, outcomeCounts, reasonTally } from "@/lib/stats";
import { getTown } from "@/lib/towns";
import { NotReady, PageHead } from "@/components/ui";
import { BarList } from "@/components/viz";
import { Num } from "@/components/Num";
import type { Project } from "@/lib/types";

const TOOLS = [
  ["reasons", "Reasons explorer"],
  ["duration", "Time to decision"],
  ["outcomes", "Outcomes by type"],
] as const;

export default async function AnalysisTool({ params, searchParams }: { params: Promise<{ town: string; tool: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { town, tool } = await params;
  const q = await searchParams;
  const t = getTown(town);
  if (!t || !TOOLS.some(([k]) => k === tool)) notFound();
  const head = (
    <PageHead crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Analysis"]]} title="Analysis tools" sub={`${t.name} · explore the data behind the findings`} />
  );
  if (!t.pipeline) {
    return (
      <>
        {head}
        <NotReady what="Analysis" checkpoint="after the Shelton pilot" />
      </>
    );
  }
  const all = getProjects(town);
  const events = getEvents(town);
  const cohort = all.filter(isFullProcess);
  const by = eventsByProject(events);
  let content: React.ReactNode = null;

  if (tool === "reasons") {
    const who = (q.who as "commission" | "public" | "staff") ?? "commission";
    const outcome = q.outcome;
    const pool = cohort.filter((p) => !outcome || p.outcome === outcome);
    const poolSpec = `cohort=full${outcome ? `&outcome=${outcome}` : ""}`;
    const tally = reasonTally(pool).filter((x) => x.who === who);
    const href = (o: Record<string, string | undefined>) => {
      const u = new URLSearchParams();
      for (const [k, v] of Object.entries({ who, outcome, ...o })) if (v) u.set(k, v);
      return `/town/${town}/analysis/reasons?${u.toString()}`;
    };
    const byKey = new Map(all.map((p) => [p.key, p]));
    content = (
      <>
        <div className="ch">Reasons explorer <span className="r"><span className="chip c-amber">auto-detected from minutes</span></span></div>
        <div className="ctl">
          <label>Who voiced it
            {(["commission", "public", "staff"] as const).map((w) => <Link key={w} className={`chip ${who === w ? "c-blue" : "c-gray"}`} href={href({ who: w })}>{w}</Link>)}
          </label>
          <label>Applications
            {[undefined, "Denied", "Withdrawn", "Approved"].map((o) => <Link key={o ?? "all"} className={`chip ${outcome === o ? "c-blue" : "c-gray"}`} href={href({ outcome: o })}>{o ?? "all"}</Link>)}
          </label>
        </div>
        <div className="cb">
          {tally.length === 0 && <p className="mut">Nothing detected for this selection.</p>}
          {tally.map((x) => (
            <details key={x.code} style={{ margin: "8px 0" }}>
              <summary style={{ cursor: "pointer", display: "grid", gridTemplateColumns: "230px 1fr 110px", gap: 12, alignItems: "center" }}>
                <span>{x.code}</span>
                <span className="bar" style={{ height: 14 }}><b style={{ width: `${(x.projects.length / Math.max(1, pool.length)) * 100}%` }} /></span>
                <span style={{ textAlign: "right" }}>
                  <Num town={town} id={`set:${poolSpec}&reason=${x.code}|${who}`}>{x.projects.length}</Num> of <Num town={town} id={`set:${poolSpec}`}>{pool.length}</Num>
                </span>
              </summary>
              <div style={{ padding: "8px 0 8px 12px" }}>
                {x.projects.map((k) => { const p = byKey.get(k) as Project; return <div key={k}><Link href={`/town/${town}/projects/${projectSlug(k)}`}>{p.name.slice(0, 90)}</Link> <span className="mut sm">· {p.outcome}</span></div>; })}
              </div>
            </details>
          ))}
          <p className="sm mut" style={{ marginTop: 14 }}>Counts are applications with at least one matching sentence. Keyword matching is imperfect: open a project to read the quotes before relying on a number.</p>
        </div>
      </>
    );
  } else if (tool === "duration") {
    const heard = cohort.filter((p) => hadHearing(by.get(p.key) ?? []) && p.daysToDecision !== null && p.daysToDecision > 0);
    const edges = [30, 60, 90, 120, 180, 270, 365];
    const h = histogram(heard.map((p) => p.daysToDecision as number), edges);
    const labels = ["<30 days", "30–59", "60–89", "90–119", "120–179", "180–269", "270–364", "365+"];
    const med = median(heard.map((p) => p.daysToDecision as number));
    content = (
      <>
        <div className="ch">Time to decision <span className="r"><Num town={town} id="set:cohort=full&hearing=1&days=0-">{heard.length}</Num> applications with a hearing and a recorded decision</span></div>
        <div className="cb">
          <BarList town={town} totalSpec="cohort=full&hearing=1&days=0-" total={heard.length} rows={labels.map((l, i) => ({ label: l, n: h[i], spec: `cohort=full&hearing=1&days=${[0, 30, 60, 90, 120, 180, 270, 365][i]}-${[30, 60, 90, 120, 180, 270, 365, ""][i]}` }))} />
          <p className="sm mut">Median <Num town={town} id="median:days:cohort=full&hearing=1&days=0-">{med === null ? "n/a" : `${Math.round(med)} days`}</Num>. Days run from the first minutes mentioning the application, which can be later than the filing date. Connecticut’s statutory clock is <Num town={town} id="law:8-7d">65 days to open the hearing, 35 to close it and 65 to decide</Num> (CGS §8-7d), with extensions the applicant may consent to; confirm the current text before relying on it.</p>
        </div>
      </>
    );
  } else {
    const types = [...new Set(all.map((p) => p.type))];
    content = (
      <>
        <div className="ch">Outcomes by type</div>
        <table>
          <thead><tr><th>Type</th><th>Applications</th><th>Approved</th><th>Denied</th><th>Withdrawn</th><th>Open</th><th>No decision found</th></tr></thead>
          <tbody>
            {types.map((ty) => {
              const c = outcomeCounts(all.filter((p) => p.type === ty));
              return <tr key={ty}><td><Link href={`/town/${town}/projects?type=${encodeURIComponent(ty)}`}>{ty}</Link></td><td><Num town={town} id={`set:cohort=all&type=${ty}`}>{c.total}</Num></td><td><Num town={town} id={`set:cohort=all&type=${ty}&outcome=Approved`}>{c.approved}</Num></td><td><Num town={town} id={`set:cohort=all&type=${ty}&outcome=Denied`}>{c.denied}</Num></td><td><Num town={town} id={`set:cohort=all&type=${ty}&outcome=Withdrawn`}>{c.withdrawn}</Num></td><td><Num town={town} id={`set:cohort=all&type=${ty}&outcome=Open`}>{c.open}</Num></td><td><Num town={town} id={`set:cohort=all&type=${ty}&outcome=Unknown`}>{c.unknown}</Num></td></tr>;
            })}
          </tbody>
        </table>
        <div className="cb sm mut">Counts only: with this few applications per type, percentages would mislead.</div>
      </>
    );
  }
  return (
    <>
      {head}
      <div className="tools">
        <div className="card tl">{TOOLS.map(([k, l]) => <Link key={k} href={`/town/${town}/analysis/${k}`} className={tool === k ? "on" : ""}>{l}</Link>)}</div>
        <div className="card">{content}</div>
      </div>
    </>
  );
}
