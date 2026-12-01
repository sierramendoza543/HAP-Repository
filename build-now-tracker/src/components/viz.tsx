import Link from "next/link";
import type { ReactNode } from "react";
import type { Stage } from "@/lib/stats";

export const EvLink = ({ town, id, children }: { town: string; id: string; children?: ReactNode }) => (
  <Link className="ev" href={`/town/${town}/evidence/${id}`} title={`Open the source for ${id}`}>
    {children ?? id}
  </Link>
);

export function BarList({ rows, total, color }: { rows: Array<{ label: ReactNode; n: number; href?: string; note?: string }>; total: number; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div>
      {rows.map((r, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "190px 1fr 90px", gap: 12, alignItems: "center", margin: "9px 0" }}>
          <div>{r.label}</div>
          <div className="bar" style={{ height: 16 }}>
            <b style={{ width: `${(r.n / max) * 100}%`, background: color }} />
          </div>
          <div style={{ textAlign: "right" }}>
            {r.href ? <Link href={r.href}>{r.n}</Link> : r.n}
            {total > 0 && <span className="mut sm"> · {Math.round((r.n / total) * 100)}%</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SplitBar({ parts }: { parts: Array<{ label: string; n: number; color: string }> }) {
  const total = parts.reduce((a, p) => a + p.n, 0) || 1;
  return (
    <div>
      <div style={{ display: "flex", height: 30, borderRadius: 4, overflow: "hidden", margin: "6px 0 12px" }}>
        {parts.map((p) => (
          <div key={p.label} style={{ width: `${(p.n / total) * 100}%`, background: p.color }} title={`${p.label}: ${p.n}`} />
        ))}
      </div>
      {parts.map((p) => (
        <div key={p.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid #edeff1" }}>
          <span>
            <b style={{ color: p.color }}>■</b> {p.label}
          </span>
          <span>{p.n}</span>
        </div>
      ))}
    </div>
  );
}

/** Horizontal funnel: band height follows the number of applications still in the process. */
export function FunnelBand({ stages, town }: { stages: Stage[]; town: string }) {
  const total = Math.max(1, stages[0].keys.length);
  const W = 900;
  const col = W / stages.length;
  const cx = (i: number) => col * i + col / 2;
  const h = (i: number) => 8 + (stages[i].keys.length / total) * 62;
  let drop = 1;
  let dropVal = -1;
  for (let i = 1; i < stages.length; i++) {
    const d = stages[i - 1].keys.length - stages[i].keys.length;
    if (stages[i].id !== "approved" && d > dropVal) {
      dropVal = d;
      drop = i;
    }
  }
  let top = `M ${cx(0)} ${80 - h(0)}`;
  for (let i = 1; i < stages.length; i++) {
    const m = (cx(i - 1) + cx(i)) / 2;
    top += ` C ${m} ${80 - h(i - 1)}, ${m} ${80 - h(i)}, ${cx(i)} ${80 - h(i)}`;
  }
  let bot = ` L ${cx(stages.length - 1)} ${80 + h(stages.length - 1)}`;
  for (let i = stages.length - 1; i > 0; i--) {
    const m = (cx(i) + cx(i - 1)) / 2;
    bot += ` C ${m} ${80 + h(i)}, ${m} ${80 + h(i - 1)}, ${cx(i - 1)} ${80 + h(i - 1)}`;
  }
  return (
    <div>
      <svg viewBox={`0 0 ${W} 160`} preserveAspectRatio="none" style={{ width: "100%", height: 150, display: "block" }} role="img" aria-label="Applications remaining at each stage">
        <path d={`${top}${bot} Z`} fill="#aecbfa" opacity={0.8} />
        <rect x={(drop - 1) * col + col / 2} y={0} width={col} height={160} fill="#d93025" opacity={0.08} />
      </svg>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${stages.length}, 1fr)`, textAlign: "center" }}>
        {stages.map((s, i) => {
          const prev = i ? stages[i - 1].keys.length : s.keys.length;
          return (
            <div key={s.id} style={{ padding: "4px 6px" }}>
              <div className="sm mut">{s.label}</div>
              <div style={{ fontSize: 26 }}>{s.keys.length}</div>
              {i > 0 && s.id !== "decided" && (
                <div className="sm mut">{prev > 0 ? `${Math.round((s.keys.length / prev) * 100)}% of previous` : ""}</div>
              )}
              {s.id === "decided" && <div className="sm mut">decision found in minutes</div>}
              {i === drop && <div className="sm" style={{ color: "var(--red)" }}>largest drop</div>}
            </div>
          );
        })}
      </div>
      <p className="sm mut" style={{ margin: "8px 0 0" }}>
        Counts are applications; <Link href={`/town/${town}/projects`}>see the list</Link>.
      </p>
    </div>
  );
}
