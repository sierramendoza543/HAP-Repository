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
  /** ISO yyyy-mm-dd. The meeting date printed in the document header wins over the file name. */
  date: string | null;
  dateFromName?: string | null;
  dateSource?: "header" | "filename";
  title: string;
  url: string; // original location
  sha256: string;
  pages: number;
  /** Relative path under /public if the file is mirrored for the viewer. */
  mirror: string | null;
  ocr: boolean;
  /** Words of extracted text (a near-zero count on a long file means a scan that needs OCR). */
  words: number;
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

// ---------------------------------------------------------------------------------------------
// Pipeline data
// ---------------------------------------------------------------------------------------------

export type EventAction =
  | "filed"
  | "hearing_set"
  | "hearing_opened"
  | "hearing_session"
  | "hearing_continued"
  | "hearing_closed"
  | "approved"
  | "denied"
  | "withdrawn"
  | "tabled"
  | "other";

export interface PipelineEvent {
  id: string; // "EV-00123"
  projectKey: string;
  docId: string;
  date: string | null;
  action: EventAction;
  /** One-line description shown in timelines. */
  label: string;
  /** Evidence rows backing this event (heading, motion, vote). */
  evidence: string[];
  vote: { text: string; yes: number | null; no: number | null; result: "passed" | "failed" } | null;
}

export type ProjectType = "ADU / in-law" | "Lot split / subdivision" | "Single-family" | "2–4 units" | "Multifamily (5+)" | "Housing, type unclear";
export type Outcome = "Approved" | "Denied" | "Withdrawn" | "Open" | "Unknown";

export interface ReasonQuote {
  code: string; // from the reason codebook
  who: "commission" | "public" | "staff";
  evidence: string; // evidence id
  /** "support" marks a board finding that supported approval (for example a stated hardship). Default is a concern. */
  stance?: "concern" | "support";
}

export interface Project {
  key: string; // "pzc:23-13"
  board: Board;
  appNumber: string | null;
  name: string; // short human label, e.g. 'Fountain Square, 745-795 Bridgeport Avenue'
  address: string | null;
  type: ProjectType;
  units: number | null;
  unitsEvidence: string | null; // evidence id
  affordableNote: string | null;
  outcome: Outcome;
  firstDate: string | null;
  decisionDate: string | null;
  daysToDecision: number | null;
  hearingSessions: number; // meetings at which the hearing was opened, continued or resumed
  continuances: number;
  events: string[]; // event ids, in date order
  reasons: ReasonQuote[];
  flags: string[]; // honest caveats, e.g. "no unit count in minutes"
  /** Related records on other boards, matched by street address (unverified). */
  links?: string[];
}
