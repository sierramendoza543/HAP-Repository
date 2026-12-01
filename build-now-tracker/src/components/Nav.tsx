"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getTown } from "@/lib/towns";

const ICON = {
  dash: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  city: "M15 11V5l-3-3-3 3v2H3v14h18V11h-6zm-8 8H5v-2h2v2zm0-4H5v-2h2v2zm0-4H5V9h2v2zm6 8h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V9h2v2zm0-4h-2V5h2v2zm6 12h-2v-2h2v2zm0-4h-2v-2h2v2z",
  tl: "M3 17h4v-4H3v4zm7 0h4V7h-4v10zm7 0h4V3h-4v14z",
  tbl: "M3 3v18h18V3H3zm8 16H5v-6h6v6zm0-8H5V5h6v6zm8 8h-6v-6h6v6zm0-8h-6V5h6v6z",
  an: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z",
  doc: "M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z",
} as const;

export const PHASES = [
  { id: "rules", name: "Rules" },
  { id: "pre", name: "Pre-application" },
  { id: "app", name: "Application" },
  { id: "rev", name: "Reviews" },
  { id: "hear", name: "Hearing" },
  { id: "dec", name: "Decision" },
  { id: "appeal", name: "Appeal" },
  { id: "permit", name: "Permit" },
  { id: "built", name: "Built" },
] as const;

function Item({ href, icon, label, active, sub }: { href: string; icon?: keyof typeof ICON; label: string; active: boolean; sub?: boolean }) {
  return (
    <Link href={href} className={`${active ? "on" : ""} ${sub ? "s" : ""}`}>
      {icon ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={ICON[icon]} />
        </svg>
      ) : (
        <i />
      )}
      {label}
    </Link>
  );
}

export default function Nav() {
  const path = usePathname();
  const town = path.match(/^\/town\/([^/]+)/)?.[1] ?? "shelton";
  const townName = getTown(town)?.name ?? "Town";
  const base = `/town/${town}`;
  const is = (p: string) => path === p;
  return (
    <nav id="nav" aria-label="Main">
      <div className="grp">Overview</div>
      <Item href="/" icon="dash" label="Portfolio" active={is("/")} />
      <div className="grp">{townName}</div>
      <Item href={base} icon="city" label="Town overview" active={is(base)} />
      <Item href={`${base}/pipeline`} icon="tl" label="Pipeline" active={is(`${base}/pipeline`)} />
      {PHASES.map((p) => (
        <Item key={p.id} href={`${base}/phase/${p.id}`} label={p.name} active={is(`${base}/phase/${p.id}`)} sub />
      ))}
      <Item href={`${base}/projects`} icon="tbl" label="Projects" active={path.startsWith(`${base}/projects`)} />
      <Item href={`${base}/analysis`} icon="an" label="Analysis tools" active={path.startsWith(`${base}/analysis`)} />
      <div className="grp">Reference</div>
      <Item href={`${base}/evidence`} icon="doc" label="Evidence" active={path.startsWith(`${base}/evidence`)} />
    </nav>
  );
}
