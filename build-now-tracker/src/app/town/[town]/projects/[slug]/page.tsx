import Link from "next/link";
import { int } from "@/lib/format";
import { notFound } from "next/navigation";
import { getDocuments, getEvents, getEvidenceList, getPolicy, getProjectBySlug, getProjects, getWetlands, projectSlug } from "@/lib/data";
import { getTown } from "@/lib/towns";
import { PageHead } from "@/components/ui";
import { EvLink } from "@/components/viz";
import { Num } from "@/components/Num";

const OUT_CLASS: Record<string, string> = { Approved: "c-green", Denied: "c-red", Withdrawn: "c-amber", Open: "c-blue", Unknown: "c-gray" };
const STEPS = [
  ["Application", (a: string[]) => a.length > 0],
  ["Hearing opened", (a: string[]) => a.some((x) => ["hearing_opened", "hearing_session", "hearing_set", "hearing_continued"].includes(x))],
  ["Hearing closed", (a: string[]) => a.includes("hearing_closed")],
  ["Decision", (a: string[]) => a.some((x) => ["approved", "denied", "withdrawn"].includes(x))],
] as const;

export default async function ProjectPage({ params }: { params: Promise<{ town: string; slug: string }> }) {
  const { town, slug } = await params;
  const t = getTown(town);
  const p = getProjectBySlug(town, slug);
  if (!t || !p) notFound();
  const events = getEvents(town).filter((e) => e.projectKey === p.key).sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const ev = new Map(getEvidenceList(town).map((e) => [e.id, e]));
  const docs = new Map(getDocuments(town).map((d) => [d.id, d]));
  const actions = events.map((e) => e.action);
  const decisionBad = p.outcome === "Denied" || p.outcome === "Withdrawn";
  const reasonsAll = p.reasons.map((r) => ({ ...r, e: ev.get(r.evidence) })).filter((r) => r.e);
  const reasons = reasonsAll.filter((r) => r.stance !== "support");
  const supports = reasonsAll.filter((r) => r.stance === "support");
  const usedDocs = [...new Set(events.map((e) => e.docId))].map((id) => docs.get(id)).filter(Boolean);
  const everything = [...getProjects(town), ...getWetlands(town), ...getPolicy(town)];
  const related = (p.links ?? []).map((k) => everything.find((x) => x.key === k)).filter(Boolean);
  return (
    <>
      <PageHead
        crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Projects", `/town/${town}/projects`], [p.appNumber ? `#${p.appNumber}` : p.name.slice(0, 40)]]}
        title={p.name}
        sub={<><span className={`chip ${OUT_CLASS[p.outcome]}`}>{p.outcome}</span> &nbsp; {p.type} · {p.units === null ? "number of homes not stated" : <><Num town={town} id={`proj:units:${p.key}`}>{p.units}</Num> homes</>}{p.unitsEvidence && <> · {<EvLink town={town} id={p.unitsEvidence}>source</EvLink>}</>}</>}
      />
      {p.flags.length > 0 && (
        <div className="qbox" style={{ background: "var(--amber-l)", color: "var(--amber)" }}>
          <b>Caveats:</b> {p.flags.join("; ")}.
        </div>
      )}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="ch">Stage reached</div>
        <div className="cb">
          <div className="tlv">
            {STEPS.map(([label, test], i) => {
              const done = test(actions);
              const last = i === STEPS.length - 1;
              return (
                <div key={label} className={done ? (last && decisionBad ? "x" : "d") : ""}>
                  <i />
                  {label}
                </div>
              );
            })}
          </div>
          <p className="sm mut" style={{ marginBottom: 0 }}>
            {p.firstDate && <>First on record {p.firstDate}. </>}
            {p.daysToDecision !== null && <>Decision <Num town={town} id={`proj:days:${p.key}`}>{int(p.daysToDecision)} days</Num> later. </>}
            {p.hearingSessions > 0 && <><Num town={town} id={`proj:sessions:${p.key}`}>{p.hearingSessions}</Num> meeting{p.hearingSessions === 1 ? "" : "s"} with hearing activity, <Num town={town} id={`proj:cont:${p.key}`}>{p.continuances}</Num> continuance{p.continuances === 1 ? "" : "s"}.</>}
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="ch">Events <span className="r">Each row links to the exact text in the minutes</span></div>
        <table>
          <thead><tr><th>Date</th><th>What happened</th><th>Document</th><th>Evidence</th></tr></thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td>{e.date}</td>
                <td>{e.label}</td>
                <td className="sm">{docs.get(e.docId)?.title ?? e.docId}</td>
                <td className="sm">{e.evidence.map((id, i) => <span key={id}>{i > 0 && ", "}<EvLink town={town} id={id} /></span>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {related.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="ch">Related records at the same street address <span className="r">address match, not verified</span></div>
          <table>
            <tbody>
              {related.map((r) => (
                <tr key={r!.key}>
                  <td><Link href={`/town/${town}/projects/${projectSlug(r!.key)}`}>{r!.name.replace(/^\d+\.\s*|^[A-Z]\.\s*/, "").slice(0, 80)}</Link></td>
                  <td>{r!.board === "Inland Wetlands" ? "Inland Wetlands" : r!.board === "Zoning Board of Appeals" ? "ZBA" : "P&Z"}</td>
                  <td>{r!.outcome}</td>
                  <td>{r!.firstDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="row r11">
        <div className="card">
          <div className="ch">Concerns on the record <span className="r"><span className="chip c-amber">auto-detected</span></span></div>
          <div className="cb" style={{ padding: "4px 16px" }}>
            {reasons.length === 0 && <p className="mut">None detected in the minutes.</p>}
            {supports.length > 0 && <div className="sm mut" style={{ padding: "6px 0" }}>Board findings that supported approval are listed in their own card below.</div>}
            {reasons.slice(0, 12).map((r, i) => (
              <div className="li" key={i}>
                <b>{r.code}</b> <span className="sm mut">· {r.who}</span>
                <div style={{ marginTop: 6, padding: "8px 10px", background: "var(--hl)", borderRadius: 4 }}>“{r.e!.quote}”</div>
                <div className="sm" style={{ marginTop: 4 }}><EvLink town={town} id={r.evidence}>View in the minutes →</EvLink></div>
              </div>
            ))}
          </div>
        </div>
        {supports.length > 0 && (
          <div className="card">
            <div className="ch">Board findings that supported approval</div>
            <div className="cb" style={{ padding: "4px 16px" }}>
              {supports.map((r, i) => (
                <div className="li" key={i}>
                  <b>{r.code}</b>
                  <div style={{ marginTop: 6, padding: "8px 10px", background: "var(--hl)", borderRadius: 4 }}>“{r.e!.quote}”</div>
                  <div className="sm" style={{ marginTop: 4 }}><EvLink town={town} id={r.evidence}>View in the minutes →</EvLink></div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="card">
          <div className="ch">Source documents</div>
          <table>
            <tbody>
              {usedDocs.map((d) => (
                <tr key={d!.id}>
                  <td>{d!.title}<div className="sm mut">{d!.date} · {d!.pages} pages{d!.ocr ? " · scanned (text read by OCR)" : ""}</div></td>
                  <td style={{ textAlign: "right" }}><a href={d!.url} target="_blank" rel="noopener noreferrer">Original ↗</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="sm mut" style={{ marginTop: 12 }}><Link href={`/town/${town}/projects`}>← All projects</Link></p>
    </>
  );
}
