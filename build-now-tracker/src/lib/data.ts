import { readFileSync } from "node:fs";
import path from "node:path";
import type { Scoreboard } from "./types";

const DATA = path.join(process.cwd(), "data");

function readJson<T>(rel: string): T {
  return JSON.parse(readFileSync(path.join(DATA, rel), "utf8")) as T;
}

let boards: Scoreboard[] | null = null;
export function getScoreboards(): Scoreboard[] {
  return (boards ??= readJson<Scoreboard[]>("scoreboards.json"));
}
export function getScoreboard(town: string): Scoreboard | undefined {
  return getScoreboards().find((b) => b.town === town);
}

export interface EntitlementMeta {
  source: { file: string; sheet: string; note: string };
  method: {
    cutoff: number;
    rule: string;
    highGrowthExceptions: number;
    eligibleCount: number;
    labelMismatches: number;
    recomputed: { places: number; maxAbsDiff: number; medianAbsDiff: number; within005: number };
  };
}
export function getEntitlementMeta(): EntitlementMeta {
  const raw = readJson<EntitlementMeta & { places: unknown }>("entitlement.json");
  return { source: raw.source, method: raw.method };
}
