import Link from "next/link";
import { notFound } from "next/navigation";
import { getBuilt, getDecdPermits, getEvents, getPolicy, getProjects, getScoreboard, getWetlands, projectSlug } from "@/lib/data";
import { int } from "@/lib/format";
import { PHASES, phaseById } from "@/lib/phases";
import { decidedShare, eventsByProject, funnel, hadHearing, histogram, isFullProcess, median, outcomeCounts, reasonTally } from "@/lib/stats";
import { getTown } from "@/lib/towns";
import { PageHead } from "@/components/ui";
import { BarList, SplitBar, YearBars } from "@/components/viz";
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
    const wet = getWetlands(town);
    const wetApproved = wet.filter((w) => w.outcome === "Approved").length;
    body = (
      <>
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="ch">Inland Wetlands Commission: housing-related permit applications <span className="r">from minutes posted on the city website</span></div>
          <div className="cb" style={{ paddingBottom: 4 }}>
            <Num town={town} id="set:cohort=wetlands">{wet.length}</Num> housing-related wetlands applications appear in the minutes; <Num town={town} id="set:cohort=wetlands&outcome=Approved">{wetApproved}</Num> were approved there. Coverage is thin: only a handful of wetlands meetings have minutes posted for 2020 to 2026, so many applications show no outcome. These are not the same applications as the P&amp;Z list; where the street address matches, the related record is linked (match unverified).
          </div>
          <table>
            <thead><tr><th>Application</th><th>First in minutes</th><th>Homes</th><th>Outcome at wetlands</th><th>Same address at P&amp;Z / ZBA</th></tr></thead>
            <tbody>
              {wet.map((w) => {
                const rel = (w.links ?? []).map((k) => getProjects(town).find((p) => p.key === k)).filter(Boolean);
                return (
                  <tr key={w.key}>
                    <td><Link href={`/town/${town}/projects/${projectSlug(w.key)}`}>{w.name.replace(/^\d+\.\s*|^[A-Z]\.\s*/, "").slice(0, 70)}</Link></td>
                    <td>{w.firstDate}</td>
                    <td>{w.units === null ? <span className="mut">unknown</span> : <Num town={town} id={`proj:units:${w.key}`}>{w.units}</Num>}</td>
                    <td>{w.outcome}</td>
                    <td className="sm">{rel.length ? rel.map((p) => <div key={p!.key}><Link href={`/town/${town}/projects/${projectSlug(p!.key)}`}>{p!.name.slice(0, 40)}</Link> · {p!.outcome}</div>) : <span className="mut">none found</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="card">
          <div className="ch">Applications where a review-type concern was voiced at the commission</div>
          <div className="cb">
            <BarList town={town} totalSpec="cohort=full" total={cohort.length} rows={merged.map((m) => ({ label: m.code, n: m.n, spec: `cohort=full&reasoncode=${m.code}` }))} />
            <p className="sm mut">Counts applications with at least one detected sentence. These are statements at P&amp;Z, not the outside agencies’ own decisions.</p>
          </div>
        </div>
      </>
    );
  } else if (t.pipeline && info.id === "permit") {
    const units = getDecdPermits().towns.find((x) => x.town === t.name)?.units ?? {};
    const yrs = Array.from({ length: 11 }, (_, k) => String(2015 + k));
    const sb = getScoreboard(town);
    const permitSum = [2020, 2021, 2022, 2023, 2024].reduce((a, y) => a + (units[String(y)] ?? 0), 0);
    const built = getBuilt(town);
    const parcelSum = built ? [2020, 2021, 2022, 2023, 2024].reduce((a, y) => a + (built.byYear[String(y)]?.homes ?? 0), 0) : 0;
    body = (
      <div className="row r11">
        <div className="card">
          <div className="ch">Homes authorized by building permits, {t.name} <span className="r">state data</span></div>
          <div className="cb">
            <YearBars town={town} rows={yrs.map((y) => ({ label: y, n: units[y] ?? 0, id: `permit:year:${y}` }))} />
            <p className="sm mut">Permits authorized, not homes completed. Town-wide totals only: they are not tied to individual approved projects.</p>
          </div>
        </div>
        <div className="card">
          <div className="ch">Three ways to count homes, 2020 to 2024</div>
          <table>
            <tbody>
              <tr><td>Homes authorized by permit (state data)</td><td style={{ textAlign: "right" }}><Num town={town} id="permit:sum:2020-2024">{int(permitSum)}</Num></td></tr>
              <tr><td>Net homes added, Apr 2020 to Dec 2024 (Census address counts, used for the score)</td><td style={{ textAlign: "right" }}>{sb ? <Num town={town} id="score:added">{int((sb.homes2024 ?? 0) - (sb.homes2020 ?? 0))}</Num> : "n/a"}</td></tr>
              <tr><td>Homes with a 2020–2024 year built (assessor parcel records)</td><td style={{ textAlign: "right" }}><Num town={town} id="built:sum:2020-2024">{int(parcelSum)}</Num></td></tr>
            </tbody>
          </table>
          <div className="cb sm mut">These measure different things and are not expected to match: permits are authorizations, the Census counts addresses (net of demolitions), and parcel records are entered by the assessor and lag, especially for apartment buildings.</div>
        </div>
      </div>
    );
  } else if (t.pipeline && info.id === "built") {
    const built = getBuilt(town);
    const yrs = Array.from({ length: 12 }, (_, k) => String(2015 + k));
    const norm = (x: string) => x.toLowerCase().replace(/\broad\b/g, "rd").replace(/\bavenue\b/g, "ave").replace(/\bstreet\b/g, "st").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    const big = built?.apartments[0];
    const h2025 = built?.byYear["2025"]?.homes ?? 0;
    body = built ? (
      <>
        <div className="row r11">
          <div className="card">
            <div className="ch">Homes built each year, from parcel records <span className="r">{t.name}</span></div>
            <div className="cb">
              <YearBars town={town} rows={yrs.map((y) => ({ label: y, n: built.byYear[y]?.homes ?? 0, id: `built:year:${y}` }))} />
              <p className="sm mut">Assessor’s “actual year built”. A lagging proxy: new apartment buildings can appear a year or more late.</p>
            </div>
          </div>
          <div className="card">
            <div className="ch">Large apartment buildings built since 2020, and the approvals they match</div>
            <table>
              <thead><tr><th>Parcel</th><th>Units</th><th>Built</th><th>Approvals at the same address (address match, unverified)</th></tr></thead>
              <tbody>
                {built.apartments.map((a) => {
                  const matches = projects.filter((p) => norm(`${p.name} ${p.address ?? ""}`).includes(norm(a.location)));
                  return (
                    <tr key={a.pid}>
                      <td>{a.location}</td>
                      <td><Num town={town} id={`built:parcel:${a.pid}`}>{a.units}</Num></td>
                      <td>{a.ayb}</td>
                      <td className="sm">{matches.length ? matches.map((m) => <div key={m.key}><Link href={`/town/${town}/projects/${projectSlug(m.key)}`}>{m.name.slice(0, 50)}</Link> · {m.outcome} {m.decisionDate ?? ""}</div>) : <span className="mut">none found</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        {big && (
          <div className="qbox" style={{ marginTop: 16 }}>
            <b>A lead worth checking:</b> parcel records show <Num town={town} id="built:year:2025">{int(h2025)}</Num> homes built in 2025, and <Num town={town} id={`built:parcel:${big.pid}`}>{big.units}</Num> of them are one apartment parcel at {big.location}. The Census-based score uses housing counts only through Dec 2024, so completions in 2025 fall outside that window. This is a lead, not a conclusion: the year built is assessor-entered, and the window HUD will use is not specified in the sources we have.
          </div>
        )}
      </>
    ) : null;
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
