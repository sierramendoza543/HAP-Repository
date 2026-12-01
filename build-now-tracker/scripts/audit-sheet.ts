/**
 * Prints an audit sheet for a stratified random sample of projects: the parsed fields next to
 * every raw line in the minutes that mentions the application, so a person can judge them.
 * Usage: node --experimental-strip-types --no-warnings scripts/audit-sheet.ts [from] [to]
 */
import { readFileSync, readdirSync } from "node:fs";
import type { PipelineEvent, Project, SourceDocument } from "../src/lib/types.ts";

const P: Project[] = JSON.parse(readFileSync("data/shelton/projects.json", "utf8"));
const docs: SourceDocument[] = JSON.parse(readFileSync("data/shelton/documents.json", "utf8"));
const D = new Map(docs.map((d) => [d.id, d]));
const E: PipelineEvent[] = JSON.parse(readFileSync("data/shelton/events.json", "utf8"));
const from = Number(process.argv[2] ?? 0);
const to = Number(process.argv[3] ?? 40);

let seed = 20261201;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const bucket = (p: Project) =>
  /czc|bres|^zba/.test(p.key) ? "adu_zba" : p.outcome === "Approved" ? "approved" : p.outcome === "Unknown" ? "unknown" : p.outcome === "Withdrawn" || p.outcome === "Denied" ? "stopped" : "open";
const groups: Record<string, Project[]> = {};
for (const p of P) (groups[bucket(p)] ??= []).push(p);
const pick: Project[] = [];
for (const [k, n] of Object.entries({ approved: 12, unknown: 10, stopped: 8, open: 4, adu_zba: 6 })) {
  const g = [...(groups[k] ?? [])];
  for (let i = 0; i < n && g.length; i++) pick.push(g.splice(Math.floor(rnd() * g.length), 1)[0]);
}

const texts = new Map<string, string[]>();
for (const f of readdirSync("work/shelton/text")) {
  if (f.includes("-minutes-")) texts.set(f.replace(".txt", ""), readFileSync(`work/shelton/text/${f}`, "utf8").split("\n"));
}

pick.slice(from, to).forEach((p, i) => {
  console.log(`\n#${from + i + 1} [${bucket(p)}] ${p.key} | ${p.type} | units ${p.units} | ${p.outcome} | first ${p.firstDate} | decision ${p.decisionDate}`);
  const ev = E.filter((e) => e.projectKey === p.key);
  console.log("  parsed:", ev.map((e) => `${e.date} ${e.label}`).join(" ; ").slice(0, 380));
  const num = p.appNumber && !p.appNumber.startsWith("bres") ? p.appNumber : null;
  if (!num) return;
  const re = new RegExp(`(?:Appl?(?:ication|\\.)?\\s*#?\\s*|#)${num.replace("-", "\\s?-\\s?")}\\b`, "i");
  const hits: string[] = [];
  for (const [id, lines] of [...texts].sort()) {
    lines.forEach((l, k) => {
      if (!re.test(l)) return;
      const ctx = lines.slice(k, k + 14).join(" ").replace(/\s+/g, " ");
      const m = ctx.match(/(approv\w+|den(y|ied)\w*|withdr\w+|continu\w+|tabled?|rescind\w*)[^.]{0,80}/i);
      hits.push(`${D.get(id)?.date ?? id}: ${m ? m[0].slice(0, 90) : "(mention)"}`);
    });
  }
  console.log("  raw:", [...new Set(hits)].slice(-8).join(" | "));
});
