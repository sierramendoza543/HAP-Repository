import { notFound } from "next/navigation";
import Link from "next/link";
import { getEntitlementMeta, getEvents, getProjects, getScoreboard } from "@/lib/data";
import { findings } from "@/lib/findings";
import { funnel } from "@/lib/stats";
import { TOWNS, getTown } from "@/lib/towns";
import { growthForHgir } from "@/lib/score";
import { int, pct, score, usd } from "@/lib/format";
import { PageHead, StatusChip } from "@/components/ui";
import { Num, Sentence } from "@/components/Num";
import GrowthBars from "@/components/GrowthBars";
import { FunnelBand } from "@/components/viz";

export function generateStaticParams() {
  return TOWNS.map((t) => ({ town: t.id }));
}

export default async function TownOverview({ params }: { params: Promise<{ town: string }> }) {
  const { town } = await params;
  const t = getTown(town);
  const b = getScoreboard(town);
  if (!t || !b) notFound();
  const meta = getEntitlementMeta();
  const needed = b.growthPrior !== null ? growthForHgir(b.growthPrior, b.cutoff) : null;
  const dollars = b.cdbgBonus ? usd(b.cdbgBonus, true) : b.cdbgPenalty ? usd(-b.cdbgPenalty) : "n/a";
  const gap = b.homesVsLine;
  const projects = t.pipeline ? getProjects(town) : [];
  const events = t.pipeline ? getEvents(town) : [];
  const fs = t.pipeline ? findings(town, projects, events).slice(0, 3) : [];
  return (
    <>
      <PageHead
        crumbs={[["Portfolio", "/"], [b.displayName]]}
        title={b.displayName}
        sub="Entitlement community · Connecticut 4th District"
        actions={
          t.pipeline ? (
            <Link className="btn pri" href={`/town/${town}/pipeline`}>
              Open pipeline
            </Link>
          ) : null
        }
      />
      <div className="scorecards">
        <div>
          <div className="k">Build Now status</div>
          <div className="v">
            <Num town={town} id="score:status">
              <StatusChip status={b.status} />
            </Num>
          </div>
          <div className="d">{b.status === "Stick" ? "below the median growth score" : "at or above the median"}</div>
        </div>
        <div>
          <div className="k">CDBG {b.cdbgPenalty ? "penalty" : "bonus"} (per year)</div>
          <div className="v">
            <Num town={town} id={b.cdbgPenalty ? "score:penalty" : "score:bonus"}>{dollars}</Num>
          </div>
          <div className="d">of <Num town={town} id="score:cdbg">{usd(b.cdbg2024)}</Num> allocation (2024)</div>
        </div>
        <div>
          <div className="k">Growth score (HGIR)</div>
          <div className="v">
            <Num town={town} id="score:hgir">{score(b.hgir)}</Num>
          </div>
          <div className="d">
            line at <Num town={town} id="score:cutoff">{score(b.cutoff)}</Num> · we recompute <Num town={town} id="score:hgir">{score(b.hgirRecomputed)}</Num>
          </div>
        </div>
        <div>
          <div className="k">Homes vs. the line</div>
          <div className="v">
            {gap === null ? "n/a" : <Num town={town} id="score:gap">{int(gap, true)}</Num>}
          </div>
          <div className="d">{gap !== null && gap < 0 ? "homes short, Apr 2020 to Dec 2024" : "homes of cushion, Apr 2020 to Dec 2024"}</div>
        </div>
      </div>

      <div className="row r2">
        <div className="card">
          <div className="ch">
            Growth: prior window vs. current window <span className="r">score = change between the two</span>
          </div>
          <div className="cb">
            {b.growthPrior !== null && b.growthCurrent !== null && needed !== null ? (
              <GrowthBars prior={b.growthPrior} current={b.growthCurrent} needed={needed} town={town} />
            ) : (
              <p>Growth data unavailable.</p>
            )}
            <p className="sm mut">
              Housing units went from <Num town={town} id="score:homes2020">{int(b.homes2020)}</Num> (Apr 2020) to <Num town={town} id="score:homes2024">{int(b.homes2024)}</Num> (Dec 2024). The 2015–2020 rate is the research
              team’s adjusted estimate. Growth: <Num town={town} id="score:gprior">{pct(b.growthPrior ?? NaN)}</Num> a year (2015–2020), <Num town={town} id="score:gcurrent">{pct(b.growthCurrent ?? NaN)}</Num> (2020–2024), <Num town={town} id="score:gneeded">{pct(needed ?? NaN)}</Num> needed to sit on the line.
            </p>
          </div>
        </div>
        <div className="card">
          <div className="ch">How to read this</div>
          <div className="cb sm">
            <p style={{ marginTop: 0 }}>
              The Act compares housing growth in the latest five years with the five before. A town at or above the national median
              gets a share of the penalty pool; a town below it loses up to 10% of its CDBG grant.
            </p>
            <p>
              <b>This is an estimate.</b> It uses public Census and HUD address counts through 2024. HUD’s first official run (around
              FY2029) will use later years and non-public Census counts.
            </p>
            <p style={{ marginBottom: 0 }}>
              Check: our recomputed scores match the sheet within 0.05 for <Num town={town} id="meta:recompute">{meta.method.recomputed.within005.toLocaleString()} of {meta.method.recomputed.places.toLocaleString()}</Num> places.
            </p>
          </div>
        </div>
      </div>

      {t.pipeline && (
        <div className="row r2" style={{ marginTop: 16 }}>
          <div className="card">
            <div className="ch">
              Why? Where housing applications stop <span className="r"><Link href={`/town/${town}/pipeline`}>Open the full pipeline →</Link></span>
            </div>
            <div className="cb">
              <FunnelBand stages={funnel(projects, events)} town={town} />
            </div>
          </div>
          <div className="card">
            <div className="ch">What the data says</div>
            <div className="cb" style={{ padding: "4px 16px" }}>
              {fs.map((f, i) => (
                <div className="li" key={i}>
                  <Sentence town={town} parts={f.parts} />
                </div>
              ))}
              <p className="sm mut" style={{ marginBottom: 0 }}>
                From the commission’s minutes. These counts describe applications, not completed homes, so they are not directly comparable with the growth numbers above.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <div className="ch">
          Where each number comes from <span className="r">{b.sheet.file}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Input</th>
              <th>Value</th>
              <th>Source cell</th>
            </tr>
          </thead>
          <tbody>
            {b.inputs.map((i, k) => {
              const ids0 = ["homes2020", "homes2024", "adj1520", "hgir", "status", "bonus", "penalty", "cdbg", "homevalue", "vacancy"];
              const fmt: Record<string, (n: number) => string> = { homes2020: int, homes2024: int, adj1520: (n) => n.toFixed(2), hgir: (n) => score(n), bonus: usd, penalty: usd, cdbg: usd, homevalue: usd, vacancy: (n) => `${n}%` };
              const text = typeof i.value === "number" ? (fmt[ids0[k]] ?? String)(i.value) : (i.value ?? "blank");
              const ids = ["homes2020", "homes2024", "adj1520", "hgir", "status", "bonus", "penalty", "cdbg", "homevalue", "vacancy"];
              const linkable = i.value !== null && i.value !== "" && !(ids[k] === "bonus" && !b.cdbgBonus) && !(ids[k] === "penalty" && !b.cdbgPenalty);
              return (
              <tr key={i.label}>
                <td>{i.label}</td>
                <td>{linkable ? <Num town={town} id={`score:${ids[k]}`}>{text}</Num> : text}</td>
                <td>
                  <code>{i.cell}</code>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        <div className="cb sm mut">
          Spreadsheet note: {meta.source.note} High-growth places (flagged in column L) are treated as bonus-eligible regardless of score.
        </div>
      </div>
      <p className="sm mut" style={{ marginTop: 12 }}>Click any number on this page to see its equation, its inputs and its source.</p>
    </>
  );
}
