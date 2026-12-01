/**
 * Reads the research team's entitlement-community spreadsheet and writes:
 *   data/entitlement.json   every place, with the columns we use and the source row
 *   data/scoreboards.json   one scoreboard per focus town, with a traced input list
 *
 * Usage: node --experimental-strip-types scripts/build-scoreboard.ts "<path to .xlsx>"
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";
import { readXlsx, colLetters } from "./lib/xlsx.ts";
import { annualizedGrowth, hgir, homesVersusLine, median, CURRENT_WINDOW_YEARS } from "../src/lib/score.ts";
import type { Scoreboard } from "../src/lib/types.ts";

const path = process.argv[2];
if (!path) {
  console.error('Usage: build-scoreboard.ts "<xlsx path>"');
  process.exit(1);
}

const sheets = readXlsx(path);
const main = sheets.find((s) => s.name === "Main data");
if (!main) throw new Error("Sheet 'Main data' not found");

// Row 2 holds the column names (row 1 holds group titles).
const header = (main.rows[1] ?? []).map((h) => (h ?? "").replace(/\s+/g, " ").trim());
const col = (name: string): number => {
  const i = header.findIndex((h) => h === name || h.startsWith(name));
  if (i < 0) throw new Error(`Column not found: ${name}`);
  return i;
};
const C = {
  name: col("Name"),
  state: col("State"),
  hgir: col("ImprovementRate_symm"),
  label: col("Carrot_Stick"),
  extremelyHgr: col("ExtremelyHGR"),
  bonus: col("CDBG bonus"),
  bonusPct: col("Bonus %"),
  penalty: col("CDBG penalty"),
  h2020: col("Housing 2020Apr"),
  h2024: col("Housing 2024Dec"),
  adj1520: col("Adjusted annual growth, 2015-2020"),
  vacancy: col("rentalvacancy"),
  homeValue: col("homevalue"),
  cdbg: col("CDBG (2024)"),
};
const num = (v: string | undefined): number | null => {
  if (v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

interface Place {
  row: number;
  name: string;
  state: string;
  hgir: number | null;
  label: string;
  extremelyHgr: boolean;
  bonus: number | null;
  bonusPct: number | null;
  penalty: number | null;
  homes2020: number | null;
  homes2024: number | null;
  adjAnnualGrowth1520: number | null;
  rentalVacancy: number | null;
  homeValue: number | null;
  cdbg2024: number | null;
}

const places: Place[] = [];
for (let r = 2; r < main.rows.length; r++) {
  const row = main.rows[r];
  if (!row || !row[C.name]) continue;
  places.push({
    row: r + 1,
    name: row[C.name],
    state: row[C.state],
    hgir: num(row[C.hgir]),
    label: row[C.label] ?? "",
    extremelyHgr: row[C.extremelyHgr] === "1",
    bonus: num(row[C.bonus]),
    bonusPct: num(row[C.bonusPct]),
    penalty: num(row[C.penalty]),
    homes2020: num(row[C.h2020]),
    homes2024: num(row[C.h2024]),
    adjAnnualGrowth1520: num(row[C.adj1520]),
    rentalVacancy: num(row[C.vacancy]),
    homeValue: num(row[C.homeValue]),
    cdbg2024: num(row[C.cdbg]),
  });
}

// The dividing line: Carrot if HGIR >= median HGIR of all eligible (Carrot or Stick) places.
const eligible = places.filter((p) => p.label === "Carrot" || p.label === "Stick");
const cutoff = median(eligible.map((p) => p.hgir as number));
const ruleSaysCarrot = (p: Place) => (p.hgir as number) >= cutoff || p.extremelyHgr;
const labelMismatches = eligible.filter((p) => ruleSaysCarrot(p) !== (p.label === "Carrot"));
const highGrowthExceptions = eligible.filter((p) => p.extremelyHgr && (p.hgir as number) < cutoff).length;

// Recompute every score from the housing counts and compare with the sheet.
const diffs: number[] = [];
for (const p of places) {
  if (p.hgir === null || !p.homes2020 || !p.homes2024 || p.adjAnnualGrowth1520 === null) continue;
  const gc = annualizedGrowth(p.homes2020, p.homes2024, CURRENT_WINDOW_YEARS);
  const gp = p.adjAnnualGrowth1520 / p.homes2020;
  diffs.push(Math.abs(hgir(gc, gp) - p.hgir));
}

mkdirSync("data", { recursive: true });
writeFileSync(
  "data/entitlement.json",
  JSON.stringify(
    {
      source: { file: basename(path), sheet: "Main data", note: "Mercatus calculations, per the research team's v1115 sheet. Internal; confirm before sharing outside the office." },
      method: {
        cutoff,
        rule: "Carrot if HGIR >= median HGIR of all eligible (Carrot or Stick) places, or if the place is flagged extremely high growth; otherwise Stick.",
        highGrowthExceptions,
        eligibleCount: eligible.length,
        labelMismatches: labelMismatches.length,
        recomputed: { places: diffs.length, maxAbsDiff: Math.max(...diffs), medianAbsDiff: median(diffs), within005: diffs.filter((d) => d < 0.05).length },
      },
      places,
    },
    null,
    1,
  ),
);

// Focus-town scoreboards.
const FOCUS: Array<{ id: string; sheetName: string; state: string; display: string }> = [
  { id: "shelton", sheetName: "Shelton", state: "CT", display: "Shelton" },
  { id: "stamford", sheetName: "Stamford", state: "CT", display: "Stamford" },
  { id: "norwalk", sheetName: "Norwalk", state: "CT", display: "Norwalk" },
  { id: "fairfield", sheetName: "Fairfield", state: "CT", display: "Fairfield" },
  { id: "greenwich", sheetName: "Greenwich", state: "CT", display: "Greenwich" },
];
const boards: Scoreboard[] = FOCUS.map((f) => {
  const p = places.find((x) => x.name === f.sheetName && x.state === f.state);
  if (!p) throw new Error(`Place not found: ${f.sheetName}`);
  const gPrior = p.adjAnnualGrowth1520 !== null && p.homes2020 ? p.adjAnnualGrowth1520 / p.homes2020 : null;
  const gCurrent = p.homes2020 && p.homes2024 ? annualizedGrowth(p.homes2020, p.homes2024, CURRENT_WINDOW_YEARS) : null;
  const sheetRef = (i: number) => `Main data!${colLetters(i)}${p.row}`;
  return {
    town: f.id,
    displayName: f.display,
    status: p.label as Scoreboard["status"],
    hgir: p.hgir,
    hgirRecomputed: gPrior !== null && gCurrent !== null ? hgir(gCurrent, gPrior) : null,
    cdbgBonus: p.bonus,
    cdbgPenalty: p.penalty,
    cdbg2024: p.cdbg2024,
    homes2020: p.homes2020,
    homes2024: p.homes2024,
    growthPrior: gPrior,
    growthCurrent: gCurrent,
    homesVsLine:
      gPrior !== null && p.homes2020 && p.homes2024
        ? homesVersusLine({ homesStart: p.homes2020, homesEnd: p.homes2024, gPrior, cutoff })
        : null,
    cutoff,
    inputs: [
      { label: "Housing units, Apr 2020 (Census address count)", value: p.homes2020, cell: sheetRef(C.h2020) },
      { label: "Housing units, Dec 2024 (Census address count)", value: p.homes2024, cell: sheetRef(C.h2024) },
      { label: "Adjusted annual growth 2015-2020 (homes per year)", value: p.adjAnnualGrowth1520, cell: sheetRef(C.adj1520) },
      { label: "Growth improvement rate (HGIR) as published in the sheet", value: p.hgir, cell: sheetRef(C.hgir) },
      { label: "Carrot / Stick label", value: p.label, cell: sheetRef(C.label) },
      { label: "CDBG bonus ($)", value: p.bonus, cell: sheetRef(C.bonus) },
      { label: "CDBG penalty ($)", value: p.penalty, cell: sheetRef(C.penalty) },
      { label: "CDBG allocation 2024 ($)", value: p.cdbg2024, cell: sheetRef(C.cdbg) },
      { label: "Median home value ($)", value: p.homeValue, cell: sheetRef(C.homeValue) },
      { label: "Rental vacancy (%)", value: p.rentalVacancy, cell: sheetRef(C.vacancy) },
    ],
    sheet: { file: basename(path), sheetName: "Main data", row: p.row },
  };
});
writeFileSync("data/scoreboards.json", JSON.stringify(boards, null, 1));

console.log(`places: ${places.length}, eligible: ${eligible.length}, cutoff: ${cutoff.toFixed(6)}`);
console.log(`label mismatches vs median rule: ${labelMismatches.length}`);
console.log(`recompute: n=${diffs.length}, median |diff|=${median(diffs).toFixed(4)}, max=${Math.max(...diffs).toFixed(4)}, within 0.05: ${diffs.filter((d) => d < 0.05).length}`);
for (const b of boards) console.log(b.displayName, b.status, "hgir", b.hgir?.toFixed(3), "recomputed", b.hgirRecomputed?.toFixed(3), "homesVsLine", b.homesVsLine?.toFixed(0));
