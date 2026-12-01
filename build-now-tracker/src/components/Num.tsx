import Link from "next/link";
import type { ReactNode } from "react";
import { traceHref } from "@/lib/traceLink";

/** A number you can click to see exactly where it comes from. */
export function Num({ town, id, children }: { town: string; id: string; children: ReactNode }) {
  return (
    <Link className="tr" href={traceHref(town, id)} title="Where does this number come from?">
      {children}
    </Link>
  );
}

/** Renders a sentence whose numbers are traceable. */
export function Sentence({ town, parts }: { town: string; parts: Array<string | { t: string; id: string }> }) {
  return (
    <>
      {parts.map((p, i) => (typeof p === "string" ? <span key={i}>{p}</span> : <Num key={i} town={town} id={p.id}>{p.t}</Num>))}
    </>
  );
}
