import { getDecdPermits, getProjects } from "./data";
import { getTown } from "./towns";
import { isFullProcess } from "./stats";
import type { Project } from "./types";

export const DOT_YEARS = [2020, 2021, 2022, 2023, 2024, 2025];

/** Full-process applications approved in a year (by decision date) that state how many homes they hold. */
export function approvedWithUnits(town: string, year: number): Project[] {
  return getProjects(town).filter((p) => isFullProcess(p) && p.outcome === "Approved" && p.units !== null && (p.decisionDate ?? "").startsWith(String(year)));
}

export const approvedUnits = (town: string, year: number) => approvedWithUnits(town, year).reduce((a, p) => a + (p.units ?? 0), 0);

export function townPermitUnits(town: string): Record<string, number | null> {
  const name = getTown(town)?.name ?? town;
  return getDecdPermits().towns.find((t) => t.town === name)?.units ?? {};
}

export interface YearDots {
  year: number;
  /** Applications that went to a board, placed in the year they were decided (or first heard if undecided). */
  projects: Project[];
  permits: number;
  approved: number;
  covered: number;
  byRight: number;
}

export function yearDots(town: string): YearDots[] {
  const units = townPermitUnits(town);
  const all = getProjects(town).filter(isFullProcess);
  return DOT_YEARS.map((year) => {
    const decidedThisYear = (p: Project) => (p.outcome === "Approved" || p.outcome === "Denied" || p.outcome === "Withdrawn") && (p.decisionDate ?? "").startsWith(String(year));
    const undecidedThisYear = (p: Project) => !(p.outcome === "Approved" || p.outcome === "Denied" || p.outcome === "Withdrawn") && (p.firstDate ?? "").startsWith(String(year));
    const permits = units[String(year)] ?? 0;
    const approved = approvedUnits(town, year);
    return { year, projects: all.filter((p) => decidedThisYear(p) || undecidedThisYear(p)), permits, approved, covered: Math.min(permits, approved), byRight: Math.max(0, permits - approved) };
  });
}
