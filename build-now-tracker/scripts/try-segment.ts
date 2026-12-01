import { readFileSync, readdirSync } from "node:fs";
import { segment, applicationNumber } from "./lib/segment.ts";
const dir = "work/shelton/text";
const files = readdirSync(dir).filter((f) => f.startsWith("shelton-pzc-minutes-2023")).sort();
for (const f of files) {
  const items = segment(readFileSync(`${dir}/${f}`, "utf8"));
  console.log("==", f, items.length, "items");
  for (const it of items.slice(0, 12)) console.log(`  [${it.section}] ${it.number}. app=${applicationNumber(it) ?? "-"} p${it.page}: ${it.heading.slice(0, 100)} | m=${it.motions.length} ${it.motions.map((m) => m.action.slice(0, 40) + ":" + (m.result ?? "?")).join(" ; ")}`);
}
