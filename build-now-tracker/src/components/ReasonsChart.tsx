"use client";
import { useState } from "react";
import { C } from "./homesChartDefs";

export type Group = "Approved" | "Denied" | "Withdrawn";
export interface ReasonRow { code: string; definition: string; counts: Record<Group, number> }

const GROUPS: Group[] = ["Approved", "Denied", "Withdrawn"];
const MIN_N = 10;
const W = 880, L = 232, R = 24, T = 10, B = 52, BAR = 11, ROW = BAR * 3 + 16;

const GROUP_DEF: Record<Group, string> = {
  Approved: "Applications the board approved. The bar counts those where someone voiced the reason at a meeting, even though the board went on to approve.",
  Denied: "Applications the board denied. The bar counts those where someone voiced the reason at a meeting before the denial.",
  Withdrawn: "Applications the applicant withdrew before a decision. The bar counts those where someone voiced the reason at a meeting before the withdrawal.",
};

type Tip = { kind: "bar"; group: Group; code: string; n: number; total: number; x: number; y: number; w: number } | { kind: "reason"; code: string; definition: string; x: number; y: number; w: number };

/** Grouped bars: for each reason, one bar per outcome, for the selected voice (commission, public or staff). */
export function ReasonsChart({ rows, totals, who }: { rows: ReasonRow[]; totals: Record<Group, number>; who: string }) {
  const [mode, setMode] = useState<"n" | "pct">("n");
  const [tip, setTip] = useState<Tip | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const pct = mode === "pct";
  const val = (g: Group, n: number) => (pct ? (totals[g] > 0 ? (n / totals[g]) * 100 : 0) : n);
  const maxV = Math.max(1, ...rows.flatMap((r) => GROUPS.map((g) => val(g, r.counts[g]))));
  const step = pct ? (maxV > 60 ? 25 : 10) : maxV > 20 ? 5 : maxV > 10 ? 2 : 1;
  const top = Math.ceil(maxV / step) * step;
  const H = T + rows.length * ROW + B;
  const x = (v: number) => L + ((W - L - R) * v) / top;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  const where = (e: React.MouseEvent) => {
    const box = (e.currentTarget.closest("[data-chart]") as HTMLElement).getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top, w: box.width };
  };

  const axisX = pct ? "Share of that outcome's applications (%)" : "Number of applications";
  const defs: Array<{ id: string; label: string; color?: string; definition: string }> = [
    ...GROUPS.map((g) => ({ id: g, label: `${g} (${totals[g]})`, color: C[g], definition: GROUP_DEF[g] })),
    { id: "x", label: `Horizontal axis: ${axisX}`, definition: pct ? `For each outcome, the share of its applications in which at least one ${who} sentence matched the reason. Each outcome is scaled to its own total, so groups of different sizes can be compared. Outcomes with fewer than ${MIN_N} applications are drawn lighter because their percentages swing on a single case.` : `The number of applications in which at least one ${who} sentence matched the reason. An application counts once per reason, however many times it was raised.` },
    { id: "y", label: "Vertical axis: Reason voiced", definition: "The kind of concern, assigned by matching keywords in sentences of the minutes spoken by the selected voice (commission, public or staff). The detection is automatic and imperfect, so read the quotes below the chart. Hover a reason to see which words it looks for." },
  ];
  const cur = defs.find((d) => d.id === open);

  return (
    <div data-chart style={{ position: "relative" }}>
      <div role="group" aria-label="Chart scale" style={{ display: "flex", gap: 6, marginBottom: 8, fontSize: 13 }}>
        {([["n", "Number of applications"], ["pct", "Share of each outcome (%)"]] as const).map(([m, l]) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} style={{ padding: "4px 11px", borderRadius: 14, border: `1px solid ${mode === m ? "#1a73e8" : "#dadce0"}`, background: mode === m ? "#e8f0fe" : "#fff", cursor: "pointer", font: "inherit", color: "#202124" }}>{l}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={`Reasons voiced by the ${who}, by outcome`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="#e3e5e8" />
            <text x={x(t)} y={H - B + 15} fontSize={11} textAnchor="middle" fill="#5f6368">{pct ? `${t}%` : t}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y0 = T + i * ROW + 4;
          return (
            <g key={r.code}>
              <text
                x={L - 10} y={y0 + (BAR * 3) / 2 + 4} fontSize={12} textAnchor="end" fill="#202124" style={{ cursor: "help" }}
                onMouseMove={(e) => setTip({ kind: "reason", code: r.code, definition: r.definition, ...where(e) })}
                onMouseLeave={() => setTip(null)}
              >{r.code}</text>
              {GROUPS.map((g, k) => {
                const n = r.counts[g];
                const small = pct && totals[g] < MIN_N;
                const on = tip?.kind === "bar" && tip.code === r.code && tip.group === g;
                return (
                  <g key={g}>
                    <rect x={L} y={y0 + k * BAR} width={Math.max(0, x(val(g, n)) - L)} height={BAR - 1.5} fill={C[g]} opacity={small ? 0.4 : 1} stroke={on ? "#202124" : "none"} strokeWidth={on ? 1.4 : 0} />
                    {/* wide invisible target so zero-length and short bars can still be hovered */}
                    <rect
                      x={L} y={y0 + k * BAR} width={W - L - R} height={BAR - 1.5} fill="transparent"
                      onMouseMove={(e) => setTip({ kind: "bar", group: g, code: r.code, n, total: totals[g], ...where(e) })}
                      onMouseLeave={() => setTip(null)}
                    />
                    {n > 0 && <text x={x(val(g, n)) + 4} y={y0 + k * BAR + BAR - 2.5} fontSize={9.5} fill="#5f6368" pointerEvents="none">{pct ? `${Math.round(val(g, n))}%` : n}</text>}
                  </g>
                );
              })}
            </g>
          );
        })}
        <line x1={L} x2={L} y1={T} y2={H - B} stroke="#9aa0a6" />
        <text x={L + (W - L - R) / 2} y={H - 8} fontSize={12} textAnchor="middle" fill="#5f6368">{axisX}</text>
      </svg>
      {tip && (
        <div role="tooltip" style={{ position: "absolute", left: tip.x + 14 + 270 > tip.w ? Math.max(0, tip.x - 14 - 270) : tip.x + 14, top: tip.y + 14, width: 270, pointerEvents: "none", zIndex: 5, background: "#fff", border: "1px solid #dadce0", borderRadius: 6, boxShadow: "0 3px 12px rgba(60,64,67,.25)", padding: "9px 11px", fontSize: 12.5, lineHeight: 1.4 }}>
          {tip.kind === "bar" ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
                <span style={{ width: 11, height: 11, borderRadius: 2, background: C[tip.group], display: "inline-block" }} />
                {tip.group}
              </div>
              <div style={{ margin: "4px 0 0" }}>
                {tip.code}: <b>{tip.n}</b> of {tip.total} applications{tip.total > 0 && <> (<b>{Math.round((tip.n / tip.total) * 100)}%</b>)</>}
              </div>
              {tip.total < MIN_N && <div style={{ color: "#b06000", marginTop: 4 }}>Only {tip.total} {tip.group.toLowerCase()} applications: treat the percentage with caution.</div>}
            </>
          ) : (
            <>
              <div style={{ fontWeight: 700 }}>{tip.code}</div>
              <div style={{ color: "#5f6368", marginTop: 3 }}>{tip.definition}</div>
            </>
          )}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 10px", fontSize: 13, margin: "8px 0 0" }}>
        {defs.map((d) => (
          <button key={d.id} type="button" onClick={() => setOpen(open === d.id ? null : d.id)} aria-expanded={open === d.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 9px", borderRadius: 14, border: `1px solid ${open === d.id ? "#1a73e8" : "#dadce0"}`, background: open === d.id ? "#e8f0fe" : "#fff", cursor: "pointer", font: "inherit", color: "#202124" }}>
            {d.color && <svg width={12} height={12} aria-hidden="true"><rect width={12} height={12} rx={2} fill={d.color} /></svg>}
            {d.label}
          </button>
        ))}
      </div>
      <div className="sm" style={{ marginTop: 8, minHeight: 20, color: cur ? "#202124" : "#5f6368" }} aria-live="polite">
        {cur ? <><b>{cur.label}.</b> {cur.definition}</> : "Click a key or axis label to see what it means."}
      </div>
    </div>
  );
}
