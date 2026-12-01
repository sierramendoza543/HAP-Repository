import { readFileSync, writeFileSync, existsSync } from "node:fs";
import type { SourceDocument } from "../src/lib/types.ts";
import { segment } from "./lib/segment.ts";
import { eventsFromItem, isHousingCandidate, type CandidateEvent } from "./lib/events.ts";

const docs: SourceDocument[] = JSON.parse(readFileSync("data/shelton/documents.json", "utf8"));
const out: CandidateEvent[] = [];
const housingKeys = new Set<string>();
let docsRead = 0;
for (const d of docs) {
  if (d.kind !== "Minutes") continue;
  const tp = `work/shelton/text/${d.id}.txt`;
  if (!existsSync(tp)) continue;
  docsRead++;
  const key = d.id.includes("-zba-") ? "zba" : "pzc";
  for (const it of segment(readFileSync(tp, "utf8"))) {
    const ev = eventsFromItem(it, { id: d.id, date: d.date, board: d.board, key });
    if (ev.length && isHousingCandidate(it)) for (const e of ev) housingKeys.add(e.appKey);
    out.push(...ev);
  }
}
const housing = out.filter((e) => housingKeys.has(e.appKey));
writeFileSync("work/candidate-events.json", JSON.stringify(housing, null, 1));
console.log(`minutes docs read: ${docsRead}; events: ${out.length}; housing-candidate events: ${housing.length}; apps: ${housingKeys.size}`);
