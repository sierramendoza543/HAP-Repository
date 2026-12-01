import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvents, getPolicy, getProjects, projectSlug } from "@/lib/data";
import { PHASES, phaseById } from "@/lib/phases";
import { decidedShare, eventsByProject, funnel, hadHearing, histogram, isFullProcess, median, outcomeCounts, reasonTally } from "@/lib/stats";
import { getTown } from "@/lib/towns";
import { PageHead } from "@/components/ui";
import { BarList, SplitBar } from "@/components/viz";
import { Num } from "@/components/Num";
import { ratioId, setId } from "@/lib/traceLink";
import type { Project } from "@/lib/types";

export function generateStaticParams() {
  return PHASES.map((p) => ({ town: "shelton", phase: p.id }));
}

const STATUS = { live: ["Data collected", "c-green"], partial: ["Partly collected", "c-amber"], planned: ["Not collected yet", "c-gray"] } as const;

export default async function PhasePage({ params }: { params: Promise<{ town: string; phase: string }> }) {
  const { town, phase } = await params;
  const t = getTown(town);
  const info = phaseById(phase);
  if (!t || !info) notFound();
  const idx = PHASES.findIndex((p) => p.id === info.id);
  const prev = PHASES[idx - 1];
  const next = PHASES[idx + 1];
  const projects = t.pipeline ? getProjects(town) : [];
  const events = t.pipeline ? getEvents(town) : [];
  const cohort = projects.filter(isFullProcess);
  const by = eventsByProject(events);
  const [statusLabel, statusClass] = STATUS[info.status];

  let body: React.ReactNode = null;
  if (t.pipeline && info.id === "app") {
    const types = new Map<string, Project[]>();
    for (const p of projects) (types.get(p.type) ?? types.set(p.type, []).get(p.type)!).push(p);
    const years = new Map<string, number>();
    for (const p of cohort) years.set((p.firstDate ?? "").slice(0, 4), (years.get((p.firstDate ?? "").slice(0, 4)) ?? 0) + 1);
    body = (
      <div className="row r11">
        <div className="card">
          <div className="ch">Applications by type</div>
          <div className="cb">
            <BarList town={town} totalSpec="cohort=all" total={projects.length} rows={[...types].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => ({ label: k, n: v.length, spec: `cohort=all&type=${k}` }))} />
          </div>
        </div>
        <div className="card">
          <div className="ch">Applications by year first on record</div>
          <div className="cb">
            <BarList town={town} totalSpec="cohort=full" total={cohort.length} rows={[...years].sort().map(([y, n]) => ({ label: y, n, spec: `cohort=full&year=${y}` }))} />
            <p className="sm mut">The first year of the collection may be incomplete.</p>
          </div>
        </div>
      </div>
    );
  } else if (t.pipeline && info.id === "hear") {
    const heard = cohort.filter((p) => hadHearing(by.get(p.key) ?? []));
    const conts = [0, 1, 2, 3].map((n) => heard.filter((p) => (n === 3 ? p.continuances >= 3 : p.continuances === n)));
    const days = heard.filter((p) => p.daysToDecision !== null && p.daysToDecision > 0);
    const h = histogram(days.map((p) => p.daysToDecision as number), [30, 60, 90, 120, 180, 270]);
    const labels = ["<30 d", "30–59", "60–89", "90–119", "120–179", "180–269", "270+"];
    body = (
      <div className="row r11">
        <div className="card">
          <div className="ch">Continuances per application that reached a hearing</div>
          <div className="cb">
            <BarList town={town} totalSpec="cohort=full&hearing=1" total={heard.length} rows={conts.map((v, i) => ({ label: i === 3 ? "3 or more" : `${i} continuance${i === 1 ? "" : "s"}`, n: v.length, spec: `cohort=full&hearing=1&cont=${i}` }))} />
          </div>
        </div>
        <div className="card">
          <div className="ch">Days from first appearance to decision</div>
          <div className="cb">
            <BarList town={town} totalSpec="cohort=full&hearing=1&days=0-" total={days.length} rows={labels.map((l, i) => ({ label: l, n: h[i], spec: `cohort=full&hearing=1&days=${[0, 30, 60, 90, 120, 180, 270][i]}-${[30, 60, 90, 120, 180, 270, ""][i]}` }))} />
            <p className="sm mut">
              <Num town={town} id={setId("cohort=full&hearing=1&days=0-")}>{days.length}</Num> applications; median <Num town={town} id="median:days:cohort=full&hearing=1&days=0-">{median(days.map((p) => p.daysToDecision as number)) ?? "n/a"} days</Num>. Measured from the first minutes that mention the
              application, which can be later than the actual filing date.
            </p>
          </div>
        </div>
      </div>
    );
  } else if (t.pipeline && info.id === "dec") {
    const c = outcomeCounts(cohort);
    const share = decidedShare(c);
    const stopped = cohort.filter((p) => p.outcome === "Denied" || p.outcome === "Withdrawn");
    const tally = reasonTally(stopped).filter((x) => x.who === "commission").slice(0, 6);
    const f = funnel(projects, events);
    body = (
      <div className="row r11">
        <div className="card">
          <div className="ch">Outcomes (<Num town={town} id={setId("cohort=full")}>{cohort.length}</Num> applications)</div>
          <div className="cb">
            <SplitBar town={town} parts={[{ label: "Approved", n: c.approved, color: "#34a853", spec: "cohort=full&outcome=Approved" }, { label: "Denied", n: c.denied, color: "#ea4335", spec: "cohort=full&outcome=Denied" }, { label: "Withdrawn", n: c.withdrawn, color: "#fbbc04", spec: "cohort=full&outcome=Withdrawn" }, { label: "Still open", n: c.open, color: "#4285f4", spec: "cohort=full&outcome=Open" }, { label: "No decision in minutes", n: c.unknown, color: "#bdc1c6", spec: "cohort=full&outcome=Unknown" }]} />
            <p className="sm mut">
              {share ? (
                <>
                  Of <Num town={town} id={setId("cohort=full&decided=1")}>{share.n}</Num> decided: <Num town={town} id={ratioId("cohort=full&outcome=Approved", "cohort=full&decided=1")}>{Math.round(share.approved * 100)}%</Num> approved, <Num town={town} id={ratioId("cohort=full&outcome=Denied", "cohort=full&decided=1")}>{Math.round(share.denied * 100)}%</Num> denied, <Num town={town} id={ratioId("cohort=full&outcome=Withdrawn", "cohort=full&decided=1")}>{Math.round(share.withdrawn * 100)}%</Num> withdrawn.
                </>
              ) : (
                <>
                  Only <Num town={town} id={setId("cohort=full&decided=1")}>{f[2].keys.length}</Num> decided, below the <Num town={town} id="method:min-n">10</Num> needed to show percentages.
                </>
              )}
            </p>
          </div>
        </div>
        <div className="card">
          <div className="ch">Commission concerns on denied or withdrawn applications</div>
          <div className="cb">
            {tally.length ? <BarList town={town} totalSpec="cohort=full&outcome=Denied,Withdrawn" total={stopped.length} rows={tally.map((x) => ({ label: x.code, n: x.projects.length, spec: `cohort=full&outcome=Denied,Withdrawn&reason=${x.code}|commission` }))} /> : <p>No concerns detected.</p>}
            <p className="sm mut">Auto-detected from commissioners’ statements in the minutes. Open a project to read the quotes.</p>
          </div>
        </div>
      </div>
    );
  } else if (t.pipeline && info.id === "rules") {
    const policy = getPolicy(town);
    body = (
      <div className="card">
        <div className="ch">Housing-related zoning text amendments seen in the minutes</div>
        {policy.length ? (
          <table>
            <thead><tr><th>Amendment</th><th>First seen</th><th>Outcome</th></tr></thead>
            <tbody>
              {policy.map((p) => (
                <tr key={p.key}>
                  <td><Link href={`/town/${town}/projects/${projectSlug(p.key)}`}>{p.name.slice(0, 120)}</Link></td>
                  <td>{p.firstDate}</td>
                  <td>{p.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="cb">None detected.</div>}
      </div>
    );
  } else if (t.pipeline && info.id === "rev") {
    const codes = ["Drainage / stormwater", "Wetlands / environment", "Sewer / water capacity", "Emergency services / schools", "Traffic / road safety"];
    const tally = reasonTally(cohort).filter((x) => codes.includes(x.code));
    const merged = codes.map((c) => ({ code: c, n: new Set(tally.filter((x) => x.code === c).flatMap((x) => x.projects)).size }));
    body = (
      <div className="card">
        <div className="ch">Applications where a review-type concern was voiced at the commission</div>
        <div className="cb">
          <BarList town={town} totalSpec="cohort=full" total={cohort.length} rows={merged.map((m) => ({ label: m.code, n: m.n, spec: `cohort=full&reasoncode=${m.code}` }))} />
          <p className="sm mut">Counts applications with at least one detected sentence. These are statements at P&amp;Z, not the outside agencies’ own decisions.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHead
        crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Pipeline", `/town/${town}/pipeline`], [info.name]]}
        title={info.name}
        sub={`${t.name} · phase ${idx + 1} of ${PHASES.length}`}
        actions={
          <>
            {prev ? <Link className="btn" href={`/town/${town}/phase/${prev.id}`}>← {prev.name}</Link> : null}
            {next ? <Link className="btn pri" href={`/town/${town}/phase/${next.id}`}>{next.name} →</Link> : null}
          </>
        }
      />
      <div className="stp">
        {PHASES.map((p) => (
          <Link key={p.id} href={`/town/${town}/phase/${p.id}`} className={p.id === info.id ? "on" : ""}>
            {p.name}
          </Link>
        ))}
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="ch">
          About this phase <span className="r"><span className={`chip ${statusClass}`}>{statusLabel}</span></span>
        </div>
        <div className="cb">
          <p style={{ margin: "0 0 10px" }}>{info.intro}</p>
          <p style={{ margin: "0 0 6px" }}>
            <b>Question it answers:</b> {info.question}
          </p>
          <div className="sm mut" style={{ marginTop: 8 }}>What the tracker measures here</div>
          <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>
            {info.measures.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
      {body}
      {info.missing && (
        <div className="card cb" style={{ margin: "16px 0" }}>
          <b>Not yet available:</b> {info.missing}
        </div>
      )}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="ch">Data for this phase</div>
        <table>
          <thead><tr><th>Source</th><th>Ease of access (5 = easiest)</th><th>Status</th></tr></thead>
          <tbody>
            {info.sources.map((s) => (
              <tr key={s.name}>
                <td>{s.name}</td>
                <td><span className="meter">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= s.access ? "on" : ""} />)}</span></td>
                <td className="sm mut">{s.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sm mut" style={{ marginTop: 12 }}>
        Every project has its own page with the minutes quotes behind each event.
      </p>
    </>
  );
}
