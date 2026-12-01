import { yearDots } from "@/lib/dots";
import { Num } from "./Num";
import { ChartLegend } from "./ChartLegend";
import { HomesChart } from "./HomesChart";
import { DEFS } from "./homesChartDefs";
import { int } from "@/lib/format";

/** Paired stacked columns per year: homes in applications (by outcome) beside homes permitted (state count). */
export function DotFigure({ town }: { town: string }) {
  const years = yearDots(town).map((y) => {
    const by = { Approved: 0, Denied: 0, Withdrawn: 0, Undecided: 0 };
    let noCount = 0;
    for (const p of y.projects) {
      if (p.units === null) { noCount++; continue; }
      by[p.outcome === "Approved" || p.outcome === "Denied" || p.outcome === "Withdrawn" ? p.outcome : "Undecided"] += p.units;
    }
    return { ...y, by, noCount, appTotal: by.Approved + by.Denied + by.Withdrawn + by.Undecided };
  });
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="ch">Homes in board applications beside homes permitted <span className="r">by year · hover a segment for details</span></div>
      <div className="cb">
        <p className="sm" style={{ marginTop: 0 }}>
          For each year, the left bar covers homes in applications that went to P&amp;Z or the ZBA (placed in the year decided, or first heard if undecided) and splits them by outcome. The right bar covers homes permitted that year according to the state; the purple part is what the approvals cannot account for, which we treat as an estimate of by-right homes. Every bar is scaled to 100% of its own total, so years with more homes are not drawn taller; the n= above each bar is that year&rsquo;s total number of homes. Switch to counts to see the raw sizes.
        </p>
        <HomesChart years={years.map((d) => ({ year: d.year, by: d.by, appTotal: d.appTotal, covered: d.covered, byRight: d.byRight, permits: d.permits }))} />
        <ChartLegend items={Object.values(DEFS)} />
        <table>
          <thead>
            <tr><th>Year</th><th>Homes permitted (state)</th><th>Homes in approved applications</th><th>Estimated by right</th><th>No home count (not drawn)</th></tr>
          </thead>
          <tbody>
            {years.map((d) => (
              <tr key={d.year}>
                <td>{d.year}</td>
                <td><Num town={town} id={`permit:year:${d.year}`}>{int(d.permits)}</Num></td>
                <td><Num town={town} id={`permit:approvedunits:${d.year}`}>{int(d.approved)}</Num></td>
                <td><Num town={town} id={`permit:byright:${d.year}`}>{int(d.byRight)}</Num></td>
                <td>{d.noCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sm mut" style={{ marginBottom: 0 }}>
          Individual by-right permits are not in the data: the state publishes only a yearly total, so the purple part is an estimate (permits minus approved homes, never below zero), and approvals often come years before permits. Building permits are rarely denied, so denials appear only as applications. Accessory-unit requests and final-plan records are left out to avoid double counting. 2026 is omitted because the state count is not yet published.
        </p>
      </div>
    </div>
  );
}
