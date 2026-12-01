import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocuments, getEvents, getEvidenceList, getProjects, projectSlug } from "@/lib/data";
import { reasonDefinition } from "@/lib/reasonDefs";
import { ReasonsChart } from "@/components/ReasonsChart";
import { C } from "@/components/homesChartDefs";
import { eventsByProject, hadHearing, histogram, isFullProcess, median, outcomeCounts, reasonTally } from "@/lib/stats";
import { getTown } from "@/lib/towns";
import { NotReady, PageHead } from "@/components/ui";
import { BarList, EvLink } from "@/components/viz";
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
    const who = (["commission", "public", "staff"] as const).find((w) => w === q.who) ?? "commission";
    const GROUPS = ["Approved", "Denied", "Withdrawn"] as const;
    const pools = Object.fromEntries(GROUPS.map((g) => [g, cohort.filter((p) => p.outcome === g)])) as Record<(typeof GROUPS)[number], Project[]>;
    const tallies = Object.fromEntries(GROUPS.map((g) => [g, reasonTally(pools[g]).filter((x) => x.who === who)])) as Record<(typeof GROUPS)[number], ReturnType<typeof reasonTally>>;
    const codes = [...new Set(GROUPS.flatMap((g) => tallies[g].map((x) => x.code)))];
    const countOf = (g: (typeof GROUPS)[number], code: string) => tallies[g].find((x) => x.code === code)?.projects.length ?? 0;
    const rows = codes
      .map((code) => ({ code, definition: reasonDefinition(code), counts: { Approved: countOf("Approved", code), Denied: countOf("Denied", code), Withdrawn: countOf("Withdrawn", code) } }))
      .sort((a, b) => b.counts.Approved + b.counts.Denied + b.counts.Withdrawn - (a.counts.Approved + a.counts.Denied + a.counts.Withdrawn));
    const totals = { Approved: pools.Approved.length, Denied: pools.Denied.length, Withdrawn: pools.Withdrawn.length };
    const evMap = new Map(getEvidenceList(town).map((e) => [e.id, e]));
    const docMap = new Map(getDocuments(town).map((d) => [d.id, d]));
    const quoteOrder = ["Denied", "Withdrawn", "Approved"] as const;
    const quotesFor = (code: string) => {
      const out: Array<{ project: Project; ev: NonNullable<ReturnType<typeof evMap.get>> }> = [];
      const seen = new Set<string>();
      for (const g of quoteOrder) {
        for (const p of pools[g]) {
          for (const r of p.reasons) {
            if (r.code !== code || r.who !== who || r.stance === "support" || seen.has(r.evidence)) continue;
            const ev = evMap.get(r.evidence);
            if (!ev) continue;
            seen.add(r.evidence);
            out.push({ project: p, ev });
          }
        }
      }
      return out;
    };
    const href = (w: string) => `/town/${town}/analysis/reasons?who=${w}`;
    const OUTCOME_COLOR = { Approved: C.Approved, Denied: C.Denied, Withdrawn: C.Withdrawn } as const;
    content = (
      <>
        <div className="ch">Reasons explorer <span className="r"><span className="chip c-amber">auto-detected from minutes</span></span></div>
        <div className="ctl">
          <label>Who voiced it
            {(["commission", "public", "staff"] as const).map((w) => <Link key={w} className={`chip ${who === w ? "c-blue" : "c-gray"}`} href={href(w)}>{w}</Link>)}
          </label>
        </div>
        <div className="cb">
          {rows.length === 0 ? (
            <p className="mut">Nothing detected for this voice.</p>
          ) : (
            <ReasonsChart rows={rows} totals={totals} who={who} />
          )}
          <p className="sm mut" style={{ marginTop: 12 }}>
            Each bar counts applications with at least one matching sentence from the {who}, split by how the application ended. Applications with no decision found, still open, or with no stated outcome are not drawn. Keyword matching is imperfect, so read the quotes below before relying on a number.
          </p>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>Reason</th>{GROUPS.map((g) => <th key={g}>{g} (of <Num town={town} id={`set:cohort=full&outcome=${g}`}>{totals[g]}</Num>)</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code}>
                  <td>{r.code}</td>
                  {GROUPS.map((g) => <td key={g}>{r.counts[g] > 0 ? <Num town={town} id={`set:cohort=full&outcome=${g}&reason=${r.code}|${who}`}>{r.counts[g]}</Num> : 0}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > 0 && (
          <div className="cb" style={{ borderTop: "1px solid #e3e5e8" }}>
            <h3 style={{ margin: "4px 0 2px", fontSize: 15 }}>What was actually said ({who})</h3>
            <p className="sm mut" style={{ marginTop: 0 }}>Verbatim sentences from the minutes, grouped by reason. The colored tag shows how that application ended. Open a quote to see it highlighted in the source PDF.</p>
            {rows.map((r) => {
              const qs = quotesFor(r.code);
              return (
                <details key={r.code} open style={{ margin: "10px 0" }}>
                  <summary style={{ cursor: "pointer", fontWeight: 700 }}>{r.code} <span className="mut sm" style={{ fontWeight: 400 }}>· {qs.length} {qs.length === 1 ? "quote" : "quotes"}</span></summary>
                  <div style={{ padding: "6px 0 6px 4px" }}>
                    {qs.map(({ project, ev }) => {
                      const doc = docMap.get(ev.docId);
                      const g = project.outcome as keyof typeof OUTCOME_COLOR;
                      return (
                        <blockquote key={ev.id} style={{ margin: "8px 0", padding: "6px 12px", borderLeft: `3px solid ${OUTCOME_COLOR[g]}`, background: "#f8f9fa" }}>
                          <div>“{ev.quote}”</div>
                          <div className="sm mut" style={{ marginTop: 4 }}>
                            <span className="chip" style={{ background: OUTCOME_COLOR[g], color: "#fff" }}>{project.outcome}</span>{" "}
                            <Link href={`/town/${town}/projects/${projectSlug(project.key)}`}>{project.name.slice(0, 70)}</Link>
                            {" · "}
                            {doc?.date ?? "date unknown"}{ev.page ? `, page ${ev.page}` : ""}
                            {" · "}
                            <EvLink town={town} id={ev.id}>Open source</EvLink>
                          </div>
                        </blockquote>
                      );
                    })}
                  </div>
                </details>
              );
            })}
          </div>
        )}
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
