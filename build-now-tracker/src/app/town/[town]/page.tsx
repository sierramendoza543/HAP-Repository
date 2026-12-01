import { notFound } from "next/navigation";
import Link from "next/link";
import { getEntitlementMeta, getEvents, getProjects, getScoreboard } from "@/lib/data";
import { findings } from "@/lib/findings";
import { funnel } from "@/lib/stats";
import { TOWNS, getTown } from "@/lib/towns";
import { growthForHgir } from "@/lib/score";
import { int, pct, score, usd } from "@/lib/format";
import { PageHead, StatusChip } from "@/components/ui";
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
            <StatusChip status={b.status} />
          </div>
          <div className="d">{b.status === "Stick" ? "below the median growth score" : "at or above the median"}</div>
        </div>
        <div>
          <div className="k">CDBG {b.cdbgPenalty ? "penalty" : "bonus"} (per year)</div>
          <div className="v">{dollars}</div>
          <div className="d">of {usd(b.cdbg2024)} allocation (2024)</div>
        </div>
        <div>
          <div className="k">Growth score (HGIR)</div>
          <div className="v">{score(b.hgir)}</div>
          <div className="d">line at {score(b.cutoff)} · we recompute {score(b.hgirRecomputed)}</div>
        </div>
        <div>
          <div className="k">Homes vs. the line</div>
          <div className="v">{gap === null ? "n/a" : `${int(gap, true)}`}</div>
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
              <GrowthBars prior={b.growthPrior} current={b.growthCurrent} needed={needed} />
            ) : (
              <p>Growth data unavailable.</p>
            )}
            <p className="sm mut">
              Housing units went from {int(b.homes2020)} (Apr 2020) to {int(b.homes2024)} (Dec 2024). The 2015–2020 rate is the research
              team’s adjusted estimate.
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
              Check: our recomputed scores match the sheet within 0.05 for {meta.method.recomputed.within005.toLocaleString()} of{" "}
              {meta.method.recomputed.places.toLocaleString()} places.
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
                  {f.text}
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
            {b.inputs.map((i) => (
              <tr key={i.label}>
                <td>{i.label}</td>
                <td>{typeof i.value === "number" ? i.value.toLocaleString("en-US", { maximumFractionDigits: 4 }) : (i.value ?? "blank")}</td>
                <td>
                  <code>{i.cell}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="cb sm mut">
          Spreadsheet note: {meta.source.note} High-growth places (flagged in column L) are treated as bonus-eligible regardless of score.
        </div>
      </div>
      <p className="sm mut" style={{ marginTop: 12 }}>
        Growth rates here use {pct(b.growthPrior ?? NaN)}/yr (2015–2020) and {pct(b.growthCurrent ?? NaN)}/yr (2020–2024).
      </p>
    </>
  );
}
