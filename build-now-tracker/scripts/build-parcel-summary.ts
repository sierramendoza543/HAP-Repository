/**
 * Summarizes the Shelton parcel files (work/shelton/parcels/<year>.json, collected by
 * collect-state-data.ts) into data/shelton/built-by-year.json:
 *   - homes by assessor "actual year built" (ayb), from the most recent parcel file
 *   - the larger apartment parcels built recently, so they can be matched to approvals
 *
 * Rule for "homes": a residential parcel (state use 100) counts 1; an apartment parcel (state use
 * 800) counts its stated number of units, or 1 if no count is stated. Condominiums are separate
 * residential parcels, one per unit. This is an assessor-based proxy, not a certificate-of-occupancy
 * count: the year built is entered by the assessor and can lag.
 *
 * Usage: node --experimental-strip-types --no-warnings scripts/build-parcel-summary.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

interface Parcel {
  pid: string;
  location: string;
  state_use: string;
  number_of_units?: string;
  ayb?: string;
  zone?: string;
}
const LATEST = 2026;
const meta = JSON.parse(readFileSync("data/shelton/parcel-sources.json", "utf8"));
const rows: Parcel[] = JSON.parse(readFileSync(`work/shelton/parcels/${LATEST}.json`, "utf8"));
const ds = meta.datasets.find((d: { year: number }) => d.year === LATEST);

const byYear: Record<string, { homes: number; residentialParcels: number; apartmentParcels: number; apartmentUnits: number }> = {};
const apartments: Array<{ pid: string; location: string; units: number; ayb: number; zone: string }> = [];
for (const r of rows) {
  if (r.state_use !== "100" && r.state_use !== "800") continue;
  const year = Math.floor(Number(r.ayb ?? 0));
  if (!year || year < 2010 || year > LATEST) continue;
  const y = (byYear[year] ??= { homes: 0, residentialParcels: 0, apartmentParcels: 0, apartmentUnits: 0 });
  if (r.state_use === "100") {
    y.homes += 1;
    y.residentialParcels += 1;
  } else {
    const units = Math.max(1, Math.round(Number(r.number_of_units ?? 0)));
    y.homes += units;
    y.apartmentParcels += 1;
    y.apartmentUnits += units;
    if (year >= 2020 && Number(r.number_of_units ?? 0) >= 5) apartments.push({ pid: r.pid, location: r.location, units, ayb: year, zone: r.zone ?? "" });
  }
}
apartments.sort((a, b) => b.ayb - a.ayb || b.units - a.units);

writeFileSync(
  "data/shelton/built-by-year.json",
  JSON.stringify(
    {
      source: { dataset: ds.dataset, name: ds.name, url: ds.url, retrieved: meta.retrieved, rowsUpdatedAt: ds.rowsUpdatedAt, rowsInTown: ds.rows },
      rule: "Residential parcel (state use 100) = 1 home; apartment parcel (state use 800) = its stated units, or 1 if none stated. Year = assessor's actual year built (ayb).",
      byYear,
      apartments,
    },
    null,
    1,
  ),
);
const y = (n: number) => byYear[n]?.homes ?? 0;
console.log("homes by year built:", Object.fromEntries([2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((n) => [n, y(n)])));
console.log("2020-2024 sum:", [2020, 2021, 2022, 2023, 2024].reduce((a, n) => a + y(n), 0), "| apartments built since 2020 with 5+ units:", apartments.length);
