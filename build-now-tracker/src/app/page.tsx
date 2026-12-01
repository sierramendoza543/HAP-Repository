import Link from "next/link";
import { getEntitlementMeta, getScoreboards } from "@/lib/data";
import { getTown } from "@/lib/towns";
import { int, score, usd } from "@/lib/format";
import { PageHead, StatusChip } from "@/components/ui";
import { Num } from "@/components/Num";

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
          Towns <span className="r">Dividing line: growth score <Num town="shelton" id="score:cutoff">{score(meta.method.cutoff)}</Num> (median of {meta.method.eligibleCount} eligible places nationwide)</span>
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
                    <Num town={b.town} id="score:status"><StatusChip status={b.status} /></Num>
                  </td>
                  <td>{b.cdbgBonus ? <Num town={b.town} id="score:bonus">{usd(b.cdbgBonus, true)}</Num> : b.cdbgPenalty ? <Num town={b.town} id="score:penalty">{usd(-b.cdbgPenalty)}</Num> : "n/a"}</td>
                  <td><Num town={b.town} id="score:hgir">{score(b.hgir)}</Num></td>
                  <td>{b.homesVsLine === null ? "n/a" : <><Num town={b.town} id="score:gap">{int(b.homesVsLine, true)}</Num> homes</>}</td>
                  <td><Num town={b.town} id="score:homes2024">{int(b.homes2024)}</Num></td>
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
