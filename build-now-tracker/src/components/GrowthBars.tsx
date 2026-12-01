import Link from "next/link";
import { pct } from "@/lib/format";
import { traceHref } from "@/lib/traceLink";

/** Annualized growth in the prior and current windows, with the growth needed to sit on the line. */
export default function GrowthBars({ prior, current, needed, town }: { prior: number; current: number; needed: number; town: string }) {
  const max = Math.max(Math.abs(prior), Math.abs(current), Math.abs(needed), 0.001) * 1.25;
  const H = 150;
  const y0 = 170; // baseline for zero
  const h = (v: number) => (Math.abs(v) / max) * H;
  const bar = (v: number) => (v >= 0 ? y0 - h(v) : y0);
  const yNeed = needed >= 0 ? y0 - h(needed) : y0 + h(needed);
  return (
    <svg viewBox="0 0 560 262" className="sl" role="img" aria-label="Annual housing growth: prior five years versus current period">
      <line x1="40" y1={y0} x2="540" y2={y0} stroke="#dadce0" />
      <rect x="110" y={bar(prior)} width="90" height={Math.max(h(prior), 1)} fill="#aecbfa" />
      <rect x="300" y={bar(current)} width="90" height={Math.max(h(current), 1)} fill="#1a73e8" />
      <line x1="40" y1={yNeed} x2="540" y2={yNeed} stroke="#d93025" strokeDasharray="5 4" />
      <text x="155" y="228" textAnchor="middle" fontSize="13" fill="#5f6368">
        2015–2020
      </text>
      <text x="345" y="228" textAnchor="middle" fontSize="13" fill="#5f6368">
        2020–2024
      </text>
      <Link href={traceHref(town, "score:gprior")}>
        <text x="155" y={bar(prior) + (prior >= 0 ? 20 : -8)} textAnchor="middle" fontSize="13" fill="#174ea6" textDecoration="underline" style={{ cursor: "pointer" }}>
          {pct(prior)}/yr
        </text>
      </Link>
      <Link href={traceHref(town, "score:gcurrent")}>
        <text x="345" y={bar(current) + (current >= 0 ? 20 : -8)} textAnchor="middle" fontSize="13" fill="#fff" textDecoration="underline" style={{ cursor: "pointer" }}>
          {pct(current)}/yr
        </text>
      </Link>
      <line x1="40" y1="246" x2="70" y2="246" stroke="#d93025" strokeDasharray="5 4" />
      <Link href={traceHref(town, "score:gneeded")}>
        <text x="78" y="250" fontSize="12" fill="#5f6368" textDecoration="underline" style={{ cursor: "pointer" }}>
          growth needed to sit exactly on the line: {pct(needed)}/yr
        </text>
      </Link>
    </svg>
  );
}
