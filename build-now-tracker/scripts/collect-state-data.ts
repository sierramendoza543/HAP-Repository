/**
 * Collects public Connecticut open data used by phases 7 and 8:
 *   - DECD "Annual Housing Permit Data By Town" (units authorized per town per year)
 *   - Statewide Parcel and CAMA data for Shelton, several years (housing-relevant columns only)
 *
 * Both come from data.ct.gov (Socrata). Owner, mailing and sale-party columns are deliberately NOT
 * requested: the tracker does not need private individuals' names or addresses.
 *
 * Usage: node --experimental-strip-types --no-warnings scripts/collect-state-data.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";

const UA = "BuildNowTracker-research/0.1 (public records; polite crawler)";
const BASE = "https://data.ct.gov";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function getJson<T>(url: string): Promise<T> {
  for (let i = 0; i < 3; i++) {
    await sleep(600);
    const res = await fetch(url, { headers: { "user-agent": UA } });
    if (res.ok) return (await res.json()) as T;
    await sleep(1500 * (i + 1));
  }
  throw new Error(`failed: ${url}`);
}

mkdirSync("data/state", { recursive: true });
mkdirSync("work/shelton/parcels", { recursive: true });

// ---- DECD permits ------------------------------------------------------------------------------
interface View {
  name: string;
  rowsUpdatedAt: number;
  columns: Array<{ fieldName: string }>;
}
const PERMITS = "stm9-38x4";
const pv = await getJson<View>(`${BASE}/api/views/${PERMITS}.json`);
const permitRows = await getJson<Array<Record<string, string>>>(`${BASE}/resource/${PERMITS}.json?$limit=500`);
const years = pv.columns.map((c) => c.fieldName).filter((f) => /^_\d{4}$/.test(f)).map((f) => f.slice(1));
const towns = permitRows.map((r) => ({
  town: r.towns,
  county: r.county,
  units: Object.fromEntries(years.map((y) => [y, r[`_${y}`] === undefined ? null : Number(r[`_${y}`])])),
}));
writeFileSync(
  "data/state/decd_permits.json",
  JSON.stringify(
    {
      source: {
        dataset: PERMITS,
        name: pv.name,
        url: `${BASE}/d/${PERMITS}`,
        api: `${BASE}/resource/${PERMITS}.json`,
        agency: "Connecticut Department of Economic and Community Development (DECD)",
        note: "Housing units authorized by building permits, by town and year. Through 2017 from the U.S. Census Bureau; from 2018 from a DECD permit survey (per the dataset description).",
        rowsUpdatedAt: new Date(pv.rowsUpdatedAt * 1000).toISOString(),
        retrieved: new Date().toISOString(),
      },
      years,
      towns,
    },
    null,
    1,
  ),
);
console.log(`permits: ${towns.length} towns, ${years[0]}-${years[years.length - 1]}`);

// ---- Parcel / CAMA (Shelton) -------------------------------------------------------------------
const PARCELS: Array<{ id: string; year: number }> = [
  { id: "i7xw-titi", year: 2022 },
  { id: "pqrn-qghw", year: 2024 },
  { id: "rny9-6ak2", year: 2025 },
  { id: "ibe8-9i3q", year: 2026 },
];
const WANT = ["pid", "location", "property_city", "state_use", "state_use_description", "number_of_units", "ayb", "eyb", "occupancy", "number_of_buildings", "land_acres", "zone"];
const meta: unknown[] = [];
for (const p of PARCELS) {
  const v = await getJson<View>(`${BASE}/api/views/${p.id}.json`);
  const have = new Set(v.columns.map((c) => c.fieldName));
  const sel = WANT.filter((c) => have.has(c));
  const rows = await getJson<Array<Record<string, string>>>(`${BASE}/resource/${p.id}.json?$select=${sel.join(",")}&$where=upper(property_city)%3D'SHELTON'&$limit=50000`);
  writeFileSync(`work/shelton/parcels/${p.year}.json`, JSON.stringify(rows));
  meta.push({ year: p.year, dataset: p.id, name: v.name, url: `${BASE}/d/${p.id}`, rows: rows.length, columns: sel, rowsUpdatedAt: new Date(v.rowsUpdatedAt * 1000).toISOString() });
  console.log(`parcels ${p.year}: ${rows.length} Shelton rows (${sel.length} columns)`);
}
writeFileSync("data/shelton/parcel-sources.json", JSON.stringify({ retrieved: new Date().toISOString(), note: "Raw rows are in work/shelton/parcels (not committed). Owner, mailing and sale-party columns were not requested.", datasets: meta }, null, 1));
