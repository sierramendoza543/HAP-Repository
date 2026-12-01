import Link from "next/link";
import { notFound } from "next/navigation";
import { traceNode, type Cite } from "@/lib/trace";
import { traceHref } from "@/lib/traceLink";
import { getTown } from "@/lib/towns";
import { PageHead } from "@/components/ui";

const KIND_LABEL: Record<Cite["kind"], string> = { document: "Source document", dataset: "Dataset", web: "Published source", method: "Method" };

function CiteBlock({ c, n, town }: { c: Cite; n: number; town: string }) {
  return (
    <div className="cite">
      <div className="sm mut">
        [{n}] {KIND_LABEL[c.kind]}
      </div>
      <div>{c.label}</div>
      {c.quote && <div className="q">“{c.quote}”</div>}
      {c.note && <div className="sm mut">{c.note}</div>}
      <div className="sm" style={{ marginTop: 4, display: "flex", gap: 14, flexWrap: "wrap" }}>
        {c.evidenceId && <Link href={`/town/${town}/evidence/${c.evidenceId}`}>Open in the document viewer (highlighted) →</Link>}
        {c.url && (
          <a href={c.url} target="_blank" rel="noopener noreferrer">
            Original source ↗
          </a>
        )}
      </div>
    </div>
  );
}

export default async function Trace({ params, searchParams }: { params: Promise<{ town: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { town } = await params;
  const q = await searchParams;
  const t = getTown(town);
  const id = q.id ?? "";
  const node = t ? traceNode(town, id) : null;
  if (!t || !node) notFound();
  const trail = (q.trail ?? "").split("§").filter(Boolean);
  const trailNodes = trail.map((tid, i) => ({ id: tid, title: traceNode(town, tid)?.title ?? tid, upTo: trail.slice(0, i) }));
  const nextTrail = [...trail, id];
  return (
    <>
      <PageHead
        crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Where this number comes from"]]}
        title={node.title}
        actions={<Link className="btn" href={`/town/${town}`}>Back to {t.name}</Link>}
      />
      {trailNodes.length > 0 && (
        <p className="sm trail" style={{ marginTop: -8 }}>
          Path:{" "}
          {trailNodes.map((x) => (
            <span key={x.id}>
              <Link href={traceHref(town, x.id, x.upTo)}>{x.title.slice(0, 50)}</Link> →{" "}
            </span>
          ))}
          <b>{node.title.slice(0, 50)}</b>
        </p>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="cb">
          <div className="sm mut">Value</div>
          <div className="big">{node.value}</div>
          {node.explain && <p style={{ marginBottom: 0 }}>{node.explain}</p>}
        </div>
      </div>

      {(node.formula || node.steps?.length) && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="ch">How it is calculated</div>
          <div className="cb">
            {node.formula && <div className="eq">{node.formula}</div>}
            {node.steps?.map((s, i) => (
              <div key={i} className="eq" style={{ background: "#fff" }}>
                {s}
              </div>
            ))}
          </div>
        </div>
      )}

      {node.inputs && node.inputs.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="ch">
            Built from <span className="r">Click a value to trace it further</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Input</th>
                <th>Value</th>
                <th>Where it comes from</th>
              </tr>
            </thead>
            <tbody>
              {node.inputs.map((i, k) => (
                <tr key={k}>
                  <td>{i.label}</td>
                  <td>{i.id ? <Link href={traceHref(town, i.id, nextTrail)}>{i.value} →</Link> : i.value}</td>
                  <td className="sm">
                    {i.id ? <span className="mut">traced further (click the value)</span> : i.cite ? (
                      <>
                        {i.cite.evidenceId ? <Link href={`/town/${town}/evidence/${i.cite.evidenceId}`}>{i.cite.evidenceId}</Link> : null}
                        {i.cite.evidenceId ? " · " : ""}
                        {i.cite.url ? (
                          <a href={i.cite.url} target="_blank" rel="noopener noreferrer">
                            source ↗
                          </a>
                        ) : (
                          <span className="mut">{i.cite.kind === "dataset" ? "spreadsheet cell (see citations)" : "see citations"}</span>
                        )}
                      </>
                    ) : (
                      <span className="mut">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {node.records && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="ch">
            Records behind this number <span className="r">{node.records.length} records · each links to its minutes</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Record</th>
                <th>Type</th>
                <th>Outcome</th>
                <th>First on record</th>
                <th>Decision</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {node.records.map((r) => (
                <tr key={r.slug}>
                  <td>
                    <Link href={`/town/${town}/projects/${r.slug}`}>{r.name}</Link>
                  </td>
                  <td>{r.type}</td>
                  <td>{r.outcome}</td>
                  <td>{r.first}</td>
                  <td>{r.decision ?? "—"}</td>
                  <td className="sm">
                    {r.evidence.map((e, i) => (
                      <span key={e.id}>
                        {i > 0 && ", "}
                        <Link href={`/town/${town}/evidence/${e.id}`}>
                          {e.id} ({e.label})
                        </Link>
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {node.caveat && (
        <div className="qbox" style={{ background: "var(--amber-l)", color: "var(--amber)" }}>
          <b>Caveat:</b> {node.caveat}
        </div>
      )}

      {node.allCitations && node.allCitations.length > 0 && (
        <details className="card" style={{ marginBottom: 16 }}>
          <summary className="ch" style={{ cursor: "pointer" }}>
            Full citation list ({node.allCitations.length} documents)
          </summary>
          <ol className="cb sm" style={{ margin: 0, paddingLeft: 36 }}>
            {node.allCitations.map((c, i) => (
              <li key={i} style={{ margin: "6px 0", wordBreak: "break-word" }}>
                {c}
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="card">
        <div className="ch">Sources and citations</div>
        <div className="cb" style={{ paddingTop: 4 }}>
          {node.cites.map((c, i) => (
            <CiteBlock key={i} c={c} n={i + 1} town={town} />
          ))}
        </div>
      </div>
    </>
  );
}
