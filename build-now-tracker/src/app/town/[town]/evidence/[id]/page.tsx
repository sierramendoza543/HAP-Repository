import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvents, getEvidence, getEvidenceList, getProjects, projectSlug } from "@/lib/data";
import { getTown } from "@/lib/towns";
import { PageHead } from "@/components/ui";
import PdfEvidence from "@/components/PdfEvidence";
import { citeDocument } from "@/lib/trace";

export default async function EvidencePage({ params }: { params: Promise<{ town: string; id: string }> }) {
  const { town, id } = await params;
  const t = getTown(town);
  const hit = getEvidence(town, id);
  if (!t || !hit) notFound();
  const { evidence: e, doc } = hit;
  const events = getEvents(town).filter((ev) => ev.evidence.includes(id));
  const keys = [...new Set(events.map((ev) => ev.projectKey))];
  const projects = getProjects(town);
  const usedBy = keys.map((k) => projects.find((p) => p.key === k)).filter(Boolean);
  const cited = projects.filter((p) => p.reasons.some((r) => r.evidence === id) || p.unitsEvidence === id);
  const sameDoc = getEvidenceList(town).filter((x) => x.docId === doc.id && x.id !== id).slice(0, 12);
  return (
    <>
      <PageHead
        crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Evidence", `/town/${town}/evidence`], [id]]}
        title={doc.title}
        sub={`${doc.board} · ${doc.kind} · ${doc.date ?? "date unknown"}`}
        actions={<a className="btn pri" href={doc.url} target="_blank" rel="noopener noreferrer">Open original ↗</a>}
      />
      <div className="evw">
        <div className="card cl">
          <div className="ch">Also on this document</div>
          {sameDoc.length === 0 && <div className="cb mut sm">No other quotes recorded.</div>}
          {sameDoc.map((x) => (
            <Link key={x.id} href={`/town/${town}/evidence/${x.id}`}>
              <b>{x.id}</b> · p. {x.page ?? "?"}
              <div className="sm mut">{x.quote.slice(0, 90)}…</div>
            </Link>
          ))}
        </div>
        <div className="card" style={{ display: "flex", flexDirection: "column" }}>
          <PdfEvidence pdfUrl={`/sources/${town}/${doc.id}`} quote={e.quote} page={e.page} scanned={doc.ocr} />
        </div>
        <div className="card">
          <div className="ch">Details</div>
          <div className="cb sm">
            <div className="mut">Quote (exact text)</div>
            <blockquote style={{ margin: "6px 0 14px", padding: "8px 10px", background: "var(--hl)", borderRadius: 4 }}>“{e.quote}”</blockquote>
            <div className="mut">Quote check</div>
            <div style={{ marginBottom: 14 }}>
              <span className={`chip ${e.verified ? "c-green" : "c-red"}`}>{e.verified ? "Exact match" : "Not found"}</span>{" "}
              <span className="mut">{e.verified ? `found word for word in the document text${doc.ocr ? " (text read by OCR from a scan)" : ""}` : "quote not found in document text"}</span>
            </div>
            <div className="mut">Location</div>
            <div style={{ marginBottom: 14 }}>Page {e.page ?? "unknown"} of {doc.pages}</div>
            <div className="mut">File</div>
            <div style={{ marginBottom: 14, wordBreak: "break-all" }}>SHA-256 {doc.sha256.slice(0, 16)}…</div>
            <div className="mut">Cite this</div>
            <div className="cite" style={{ marginBottom: 14, wordBreak: "break-word" }}>
              {citeDocument(doc, e.page)}
              <div className="sm" style={{ marginTop: 6 }}>
                <a href={doc.url} target="_blank" rel="noopener noreferrer">Original document ↗</a>
              </div>
            </div>
            <div className="mut">Used by</div>
            <div>
              {[...usedBy, ...cited].filter((p, i, a) => a.indexOf(p) === i).map((p) => (
                <div key={p!.key}><Link href={`/town/${town}/projects/${projectSlug(p!.key)}`}>{p!.name.slice(0, 60)}</Link></div>
              ))}
              {usedBy.length + cited.length === 0 && <span className="mut">No project page links here yet.</span>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
