import Link from "next/link";
import { getEntitlementMeta, getScoreboards } from "@/lib/data";
import { getTown } from "@/lib/towns";
import { int, score, usd } from "@/lib/format";
import { PageHead, StatusChip } from "@/components/ui";

export default function Portfolio() {
  const boards = getScoreboards();
  const meta = getEntitlementMeta();
  return (
    <>
      <PageHead
        crumbs={[["Portfolio"]]}
        title="Portfolio"
        sub={`Build Now Act focus towns in Connecticut's 4th District. Estimates from public data; HUD's official run will differ.`}
      />
      <div className="card">
        <div className="ch">
          Towns <span className="r">Dividing line: growth score {score(meta.method.cutoff)} (median of {meta.method.eligibleCount} eligible places nationwide)</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Town</th>
              <th>Status</th>
              <th>CDBG bonus / penalty</th>
              <th>Growth score</th>
              <th>Homes vs. the line</th>
              <th>Homes, Dec 2024</th>
              <th>Project data</th>
            </tr>
          </thead>
          <tbody>
            {boards.map((b) => {
              const t = getTown(b.town);
              return (
                <tr key={b.town}>
                  <td>
                    <Link href={`/town/${b.town}`}>{b.displayName}</Link>
                  </td>
                  <td>
                    <StatusChip status={b.status} />
                  </td>
                  <td>{b.cdbgBonus ? usd(b.cdbgBonus, true) : b.cdbgPenalty ? usd(-b.cdbgPenalty) : "n/a"}</td>
                  <td>{score(b.hgir)}</td>
                  <td>{b.homesVsLine === null ? "n/a" : `${int(b.homesVsLine, true)} homes`}</td>
                  <td>{int(b.homes2024)}</td>
                  <td>{t?.pipeline ? <span className="chip c-blue">Available</span> : <span className="chip c-gray">Not yet</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="sm mut" style={{ marginTop: 12 }}>
        Source: {meta.source.file}, sheet “{meta.source.sheet}”. {meta.source.note}
      </p>
    </>
  );
}
