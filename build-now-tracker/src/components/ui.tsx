import Link from "next/link";
import type { ReactNode } from "react";

export function PageHead({
  crumbs,
  title,
  sub,
  actions,
}: {
  crumbs: Array<[string, string?]>;
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <>
      <div className="crumb">
        {crumbs.map(([label, href], i) => (
          <span key={label + i}>
            {i > 0 && <span> &nbsp;/&nbsp; </span>}
            {href ? <Link href={href}>{label}</Link> : label}
          </span>
        ))}
      </div>
      <div className="ph">
        <div>
          <h1>{title}</h1>
          {sub && <div className="sub">{sub}</div>}
        </div>
        {actions && <div className="act">{actions}</div>}
      </div>
    </>
  );
}

export function StatusChip({ status }: { status: string }) {
  const cls = status === "Carrot" ? "c-green" : status === "Stick" ? "c-red" : "c-gray";
  return <span className={`chip ${cls}`}>{status}</span>;
}

export function NotReady({ what, checkpoint }: { what: string; checkpoint: string }) {
  return (
    <div className="card cb">
      <b>{what}</b> is not built yet. It is planned for {checkpoint}. See <code>CHECKPOINTS.md</code>.
    </div>
  );
}
