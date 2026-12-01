"use client";
import { useState } from "react";
import { C, DEFS } from "./homesChartDefs";

export interface YearBars {
  year: number;
  by: { Approved: number; Denied: number; Withdrawn: number; Undecided: number };
  appTotal: number;
  covered: number;
  byRight: number;
  permits: number;
}

const W = 880, H = 330, L = 58, T = 12, B = 54, R = 8;
type Key = keyof typeof C;
interface Hover { year: number; key: Key; v: number; total: number; group: "applications" | "permits"; x: number; y: number; w: number }

/** Paired stacked columns per year. Hovering a segment shows what it means and its share of its bar. */
export function HomesChart({ years }: { years: YearBars[] }) {
  const [hover, setHover] = useState<Hover | null>(null);
  const [mode, setMode] = useState<"pct" | "n">("pct");
  const pct = mode === "pct";
  const maxV = Math.max(...years.map((d) => Math.max(d.appTotal, d.permits)));
  const step = pct ? 25 : maxV > 400 ? 100 : 50;
  const top = pct ? 100 : Math.ceil(maxV / step) * step;
  /** Height value of a segment: its share of its own bar in percent mode, else the home count. */
  const sc = (v: number, total: number) => (pct ? (total > 0 ? (v / total) * 100 : 0) : v);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const gw = (W - L - R) / years.length;
  const bw = gw * 0.34;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  const move = (e: React.MouseEvent, h: Omit<Hover, "x" | "y" | "w">) => {
    const box = (e.currentTarget.closest("[data-chart]") as HTMLElement).getBoundingClientRect();
    setHover({ ...h, x: e.clientX - box.left, y: e.clientY - box.top, w: box.width });
  };

  const seg = (d: YearBars, key: Key, v: number, y0: number, y1: number, x: number, group: "applications" | "permits") => {
    const on = hover?.year === d.year && hover.key === key;
    return (
      <rect
        key={`${d.year}-${key}`}
        x={x} y={y0} width={bw} height={y1 - y0}
        fill={C[key]}
        stroke={on ? "#202124" : "none"} strokeWidth={on ? 1.6 : 0}
        onMouseMove={(e) => move(e, { year: d.year, key, v, total: group === "applications" ? d.appTotal : d.permits, group })}
        onMouseLeave={() => setHover(null)}
      />
    );
  };

  return (
    <div data-chart style={{ position: "relative" }}>
      <div role="group" aria-label="Chart scale" style={{ display: "flex", gap: 6, marginBottom: 8, fontSize: 13 }}>
        {([["pct", "Share of each bar (%)"], ["n", "Number of homes"]] as const).map(([m, l]) => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} style={{ padding: "4px 11px", borderRadius: 14, border: `1px solid ${mode === m ? "#1a73e8" : "#dadce0"}`, background: mode === m ? "#e8f0fe" : "#fff", cursor: "pointer", font: "inherit", color: "#202124" }}>{l}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Homes in applications and homes permitted by year">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e3e5e8" />
            <text x={L - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill="#5f6368">{pct ? `${t}%` : t}</text>
          </g>
        ))}
        {years.map((d, i) => {
          const xa = L + i * gw + gw * 0.12;
          const xp = xa + bw + 6;
          let acc = 0;
          const apps = (["Approved", "Denied", "Withdrawn", "Undecided"] as const).map((k) => {
            const v = d.by[k];
            const h = sc(v, d.appTotal);
            const s = { k, v, y0: y(acc + h), y1: y(acc) };
            acc += h;
            return s;
          });
          let pacc = 0;
          const per = (["covered", "byRight"] as const).map((k) => {
            const v = d[k];
            const h = sc(v, d.permits);
            const s = { k, v, y0: y(pacc + h), y1: y(pacc) };
            pacc += h;
            return s;
          });
          return (
            <g key={d.year}>
              {apps.filter((s) => s.v > 0).map((s) => seg(d, s.k, s.v, s.y0, s.y1, xa, "applications"))}
              {per.filter((s) => s.v > 0).map((s) => seg(d, s.k, s.v, s.y0, s.y1, xp, "permits"))}
              <text x={xa + bw / 2} y={y(sc(d.appTotal, d.appTotal)) - 4} fontSize={pct ? 10 : 11} textAnchor="middle" fill="#202124" pointerEvents="none">{pct ? `n=${d.appTotal}` : d.appTotal}</text>
              <text x={xp + bw / 2} y={y(sc(d.permits, d.permits)) - 4} fontSize={pct ? 10 : 11} textAnchor="middle" fill="#202124" pointerEvents="none">{pct ? `n=${d.permits}` : d.permits}</text>
              <text x={xa + bw / 2} y={H - B + 14} fontSize={10} textAnchor="middle" fill="#5f6368">Applications</text>
              <text x={xp + bw / 2} y={H - B + 14} fontSize={10} textAnchor="middle" fill="#5f6368">Permits</text>
              <text x={xa + bw + 3} y={H - B + 32} fontSize={13} fontWeight={700} textAnchor="middle" fill="#202124">{d.year}</text>
            </g>
          );
        })}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#9aa0a6" />
        <text transform={`translate(12 ${(T + H - B) / 2}) rotate(-90)`} fontSize={12} textAnchor="middle" fill="#5f6368">{pct ? "Share of the bar's homes (%)" : "Number of homes"}</text>
      </svg>
      {hover && (() => {
        const def = DEFS[hover.key];
        const pct = hover.total > 0 ? Math.round((hover.v / hover.total) * 100) : 0;
        return (
          <div
            role="tooltip"
            style={{ position: "absolute", left: hover.x + 14 + 290 > hover.w ? Math.max(0, hover.x - 14 - 290) : hover.x + 14, top: hover.y + 14, width: 290, pointerEvents: "none", zIndex: 5, background: "#fff", border: "1px solid #dadce0", borderRadius: 6, boxShadow: "0 3px 12px rgba(60,64,67,.25)", padding: "9px 11px", fontSize: 12.5, lineHeight: 1.4 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700 }}>
              <span style={{ width: 11, height: 11, borderRadius: 2, background: def.color, display: "inline-block" }} />
              {def.label}
            </div>
            <div style={{ margin: "4px 0" }}>
              <b>{hover.v.toLocaleString("en-US")}</b> homes, <b>{pct}%</b> of the {hover.total.toLocaleString("en-US")} homes in {hover.year} {hover.group}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
