import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Evidence, PipelineEvent, Project, Scoreboard, SourceDocument } from "./types";

const DATA = path.join(process.cwd(), "data");

function readJson<T>(rel: string): T {
  return JSON.parse(readFileSync(path.join(DATA, rel), "utf8")) as T;
}

/** In development, re-read the files every time so rebuilt data shows up without a restart. */
const useCache = process.env.NODE_ENV === "production";

let boards: Scoreboard[] | null = null;
export function getScoreboards(): Scoreboard[] {
  if (!useCache) return readJson<Scoreboard[]>("scoreboards.json");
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

// ---- pipeline data (per town) ----------------------------------------------------------------

const cache = new Map<string, unknown>();
function townFile<T>(town: string, name: string, fallback: T): T {
  const rel = `${town}/${name}.json`;
  if (useCache && cache.has(rel)) return cache.get(rel) as T;
  const value = existsSync(path.join(DATA, rel)) ? readJson<T>(rel) : fallback;
  if (useCache) cache.set(rel, value);
  return value;
}

export const getProjects = (town: string) => townFile<Project[]>(town, "projects", []);
export const getPolicy = (town: string) => townFile<Project[]>(town, "policy", []);
export const getWetlands = (town: string) => townFile<Project[]>(town, "wetlands", []);
export const getEvents = (town: string) => townFile<PipelineEvent[]>(town, "events", []);
export const getDocuments = (town: string) => townFile<SourceDocument[]>(town, "documents", []);
export const getEvidenceList = (town: string) => townFile<Evidence[]>(town, "evidence", []);

export const projectSlug = (key: string) => key.replace(/[^a-z0-9-]+/gi, "_").replace(/^_+|_+$/g, "");

export function getProjectBySlug(town: string, slug: string): Project | undefined {
  return getProjects(town).concat(getPolicy(town), getWetlands(town)).find((p) => projectSlug(p.key) === slug);
}

/** Looks an evidence id up across towns. Evidence ids are unique per town file; the town is part of the URL. */
export function getEvidence(town: string, id: string): { evidence: Evidence; doc: SourceDocument } | undefined {
  const evidence = getEvidenceList(town).find((e) => e.id === id);
  if (!evidence) return undefined;
  const doc = getDocuments(town).find((d) => d.id === evidence.docId);
  return doc ? { evidence, doc } : undefined;
}

// ---- entitlement places (for tracing the Carrot / Stick cutoff) --------------------------------

export interface EntitlementPlace {
  row: number;
  name: string;
  state: string;
  hgir: number | null;
  label: string;
  extremelyHgr: boolean;
}
export function getEntitlementPlaces(): EntitlementPlace[] {
  return readJson<{ places: EntitlementPlace[] }>("entitlement.json").places;
}

// ---- state open data (permits) and parcel summary ----------------------------------------------

export interface DecdPermits {
  source: { dataset: string; name: string; url: string; api: string; agency: string; note: string; rowsUpdatedAt: string; retrieved: string };
  years: string[];
  towns: Array<{ town: string; county: string; units: Record<string, number | null> }>;
}
export const getDecdPermits = () => readJson<DecdPermits>("state/decd_permits.json");

export interface BuiltSummary {
  source: { dataset: string; name: string; url: string; retrieved: string; rowsUpdatedAt: string; rowsInTown: number };
  rule: string;
  byYear: Record<string, { homes: number; residentialParcels: number; apartmentParcels: number; apartmentUnits: number }>;
  apartments: Array<{ pid: string; location: string; units: number; ayb: number; zone: string }>;
}
export function getBuilt(town: string): BuiltSummary | null {
  const rel = `${town}/built-by-year.json`;
  return existsSync(path.join(DATA, rel)) ? readJson<BuiltSummary>(rel) : null;
}
