/** Shared types for the Build Now Tracker. Every factual claim carries evidence. */

export type BuildNowStatus = "Carrot" | "Stick" | "Ineligible";

/** A pointer into a source document: which file, which page, and the exact text. */
export interface Evidence {
  id: string; // e.g. "EV-0001"
  docId: string; // key into documents.json
  page: number | null; // 1-indexed page where the quote was found
  quote: string; // verbatim text from the document
  /** Did code find `quote` word-for-word in the document text? */
  verified: boolean;
}

export interface SourceDocument {
  id: string; // stable, e.g. "shelton-pzc-minutes-2023-05-10"
  town: string;
  board: Board;
  kind: "Minutes" | "Agenda" | "Legal notice" | "Dataset";
  date: string | null; // ISO yyyy-mm-dd, from the file name
  title: string;
  url: string; // original location
  sha256: string;
  pages: number;
  /** Relative path under /public if the file is mirrored for the viewer. */
  mirror: string | null;
  ocr: boolean;
}

export type Board = "Planning & Zoning Commission" | "Zoning Board of Appeals" | "Inland Wetlands" | "Dataset";

export type Phase =
  | "rules"
  | "pre"
  | "app"
  | "rev"
  | "hear"
  | "dec"
  | "appeal"
  | "permit"
  | "built";

export interface ScoreInput {
  label: string;
  value: number | string | null;
  /** Where in the source spreadsheet the number sits, e.g. "Main data!R38 col S". */
  cell: string;
}

export interface Scoreboard {
  town: string;
  displayName: string;
  status: BuildNowStatus;
  hgir: number | null; // sheet's improvement rate
  hgirRecomputed: number | null; // our own calculation from the housing counts
  cdbgBonus: number | null;
  cdbgPenalty: number | null;
  cdbg2024: number | null;
  homes2020: number | null;
  homes2024: number | null;
  growthPrior: number | null; // annualized, 2015-2020
  growthCurrent: number | null; // annualized, 2020-2024
  /** Homes added 2020-24 minus the homes that would have put the town on the cutoff. Negative = short. */
  homesVsLine: number | null;
  cutoff: number;
  inputs: ScoreInput[];
  sheet: { file: string; sheetName: string; row: number };
}
