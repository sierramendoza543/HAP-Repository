import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjects, projectSlug } from "@/lib/data";
import { getTown } from "@/lib/towns";
import { int } from "@/lib/format";
import { NotReady, PageHead } from "@/components/ui";
import { Num } from "@/components/Num";
import { DotFigure } from "@/components/DotFigure";

const OUT_CLASS: Record<string, string> = { Approved: "c-green", Denied: "c-red", Withdrawn: "c-amber", Open: "c-blue", Unknown: "c-gray" };
const TYPES = ["ADU / in-law", "Lot split / subdivision", "Single-family", "2–4 units", "Multifamily (5+)", "Housing, type unclear"];
const OUTCOMES = ["Approved", "Denied", "Withdrawn", "Open", "Unknown"];

export default async function Projects({ params, searchParams }: { params: Promise<{ town: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { town } = await params;
  const q = await searchParams;
  const t = getTown(town);
  if (!t) notFound();
  if (!t.pipeline) {
    return (
      <>
        <PageHead crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Projects"]]} title="Projects" />
        <NotReady what={`${t.name} projects`} checkpoint="after the Shelton pilot" />
      </>
    );
  }
  const all = getProjects(town);
  let rows = all.filter((p) => (!q.type || p.type === q.type) && (!q.outcome || p.outcome === q.outcome) && (!q.q || `${p.name} ${p.key}`.toLowerCase().includes(q.q.toLowerCase())));
  const sort = q.sort ?? "firstDate";
  const dir = q.dir === "asc" ? 1 : -1;
  rows = [...rows].sort((a, b) => {
    const av = (a as unknown as Record<string, unknown>)[sort] ?? "";
    const bv = (b as unknown as Record<string, unknown>)[sort] ?? "";
    return (typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv))) * dir;
  });
  const href = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...q, ...over })) if (v) u.set(k, v);
    const s = u.toString();
    return `/town/${town}/projects${s ? `?${s}` : ""}`;
  };
  const th = (key: string, label: string) => (
    <th>
      <Link href={href({ sort: key, dir: sort === key && dir === -1 ? "asc" : "desc" })} style={{ color: "inherit" }}>
        {label}
        {sort === key ? (dir === 1 ? " ▲" : " ▼") : ""}
      </Link>
    </th>
  );
  return (
    <>
      <PageHead crumbs={[["Portfolio", "/"], [t.name, `/town/${town}`], ["Projects"]]} title="Projects" sub={`${t.name} · ${rows.length} of ${all.length} housing applications and requests`} />
      <DotFigure town={town} />
      <div className="card">
        <div className="ctl">
          <label>
            Type
            {TYPES.map((x) => (
              <Link key={x} className={`chip ${q.type === x ? "c-blue" : "c-gray"}`} href={href({ type: q.type === x ? undefined : x })}>{x}</Link>
            ))}
          </label>
          <label>
            Outcome
            {OUTCOMES.map((x) => (
              <Link key={x} className={`chip ${q.outcome === x ? "c-blue" : "c-gray"}`} href={href({ outcome: q.outcome === x ? undefined : x })}>{x}</Link>
            ))}
          </label>
          {(q.type || q.outcome) && <Link href={`/town/${town}/projects`}>Clear filters</Link>}
        </div>
        <table>
          <thead>
            <tr>
              {th("firstDate", "First on record")}
              {th("name", "Project")}
              {th("board", "Board")}
              {th("type", "Type")}
              {th("units", "Homes")}
              {th("outcome", "Outcome")}
              {th("daysToDecision", "Days to decision")}
              {th("continuances", "Continuances")}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.key}>
                <td>{p.firstDate}</td>
                <td><Link href={`/town/${town}/projects/${projectSlug(p.key)}`}>{p.name.slice(0, 90)}</Link>{p.appNumber && <span className="mut sm"> · #{p.appNumber}</span>}</td>
                <td className="sm">{p.board === "Zoning Board of Appeals" ? "ZBA" : "P&Z"}</td>
                <td>{p.type}</td>
                <td>{p.units === null ? <span className="mut">unknown</span> : <Num town={town} id={`proj:units:${p.key}`}>{int(p.units)}</Num>}</td>
                <td><span className={`chip ${OUT_CLASS[p.outcome]}`}>{p.outcome}</span></td>
                <td>{p.daysToDecision === null ? "—" : <Num town={town} id={`proj:days:${p.key}`}>{int(p.daysToDecision)}</Num>}</td>
                <td><Num town={town} id={`proj:cont:${p.key}`}>{p.continuances}</Num></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
