import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocuments, getEvidenceList } from "@/lib/data";
import { getTown } from "@/lib/towns";
import { NotReady, PageHead } from "@/components/ui";

export default async function EvidenceIndex({ params }: { params: Promise<{ town: string }> }) {
  const { town } = await params;
  const t = getTown(town);
  if (!t) notFound();
  if (!t.pipeline) {
    return (
      <>
        <PageHead crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Evidence"]]} title="Evidence" />
        <NotReady what="Evidence" checkpoint="after the Shelton pilot" />
      </>
    );
  }
  const docs = getDocuments(town);
  const ev = getEvidenceList(town);
  const count = new Map<string, { n: number; first: string }>();
  for (const e of ev) {
    const c = count.get(e.docId) ?? { n: 0, first: e.id };
    c.n++;
    count.set(e.docId, c);
  }
  const rows = docs.filter((d) => count.has(d.id)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const unverified = ev.filter((e) => !e.verified).length;
  return (
    <>
      <PageHead crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Evidence"]]} title="Evidence" sub={`${ev.length} quotes from ${rows.length} documents · ${unverified} not found in their documents`} />
      <div className="card">
        <table>
          <thead><tr><th>Document</th><th>Date</th><th>Pages</th><th>Scan?</th><th>Quotes</th><th>First quote</th></tr></thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td>{d.title}</td>
                <td>{d.date}</td>
                <td>{d.pages}</td>
                <td>{d.ocr ? <span className="chip c-amber">OCR</span> : ""}</td>
                <td>{count.get(d.id)!.n}</td>
                <td><Link href={`/town/${town}/evidence/${count.get(d.id)!.first}`}>{count.get(d.id)!.first}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
