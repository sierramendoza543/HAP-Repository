import type { Phase } from "./types";

export type DataStatus = "live" | "partial" | "planned";

export interface PhaseInfo {
  id: Phase;
  name: string;
  question: string;
  status: DataStatus;
  /** What the tracker uses (or will use) for this phase, with how easy each source is to get (5 = easiest). */
  sources: Array<{ name: string; access: number; note: string }>;
  /** Shown when the phase has no data yet. */
  missing?: string;
}

export const PHASES: PhaseInfo[] = [
  {
    id: "rules", name: "Rules", status: "partial",
    question: "Is housing allowed here outright, or does it need a permit, variance or zone change?",
    sources: [
      { name: "Zoning regulation amendments recorded in minutes", access: 4, note: "Shelton P&Z minutes (live)" },
      { name: "Zoning code and atlas metrics", access: 4, note: "From the zoning reader (not yet linked into this app)" },
    ],
    missing: "The zoning-code layer from the zoning reader is not connected yet; only rule changes seen in the minutes are shown.",
  },
  {
    id: "pre", name: "Pre-application", status: "planned",
    question: "What gets proposed at all, and what never does?",
    sources: [
      { name: "Developer survey", access: 2, note: "Own survey; response rates unknown" },
      { name: "Land transfers after a denial", access: 3, note: "Town land records" },
    ],
    missing: "Pre-application contacts are rarely recorded in minutes. This phase needs the developer survey.",
  },
  {
    id: "app", name: "Application", status: "live",
    question: "What came in: what type, how big, and which board?",
    sources: [
      { name: "P&Z minutes and agendas", access: 4, note: "shelton-ct.gov year folders (live)" },
      { name: "Permit portal (OpenGov)", access: 3, note: "sheltonct.portal.opengov.com; public search not yet confirmed" },
    ],
  },
  {
    id: "rev", name: "Reviews", status: "partial",
    question: "Which outside review (wetlands, sewer, drainage, fire, traffic) slows or stops a project?",
    sources: [
      { name: "Concerns raised in P&Z minutes", access: 4, note: "Auto-detected sentences (live)" },
      { name: "Inland Wetlands Commission minutes", access: 4, note: "Same site; not collected yet" },
      { name: "State wetlands activity reports (DEEP)", access: 2, note: "Needs a request to DEEP" },
    ],
    missing: "Wetlands and WPCA decisions are not collected yet; only review-type concerns voiced at P&Z are shown.",
  },
  {
    id: "hear", name: "Hearing", status: "live",
    question: "How long does the hearing take, and what does the commission and public say?",
    sources: [
      { name: "P&Z minutes", access: 4, note: "Hearing opened / continued / closed (live)" },
      { name: "Meeting video", access: 3, note: "Not collected; would add what the public said" },
    ],
  },
  {
    id: "dec", name: "Decision", status: "live",
    question: "Approved, reduced, denied or withdrawn, and why?",
    sources: [
      { name: "P&Z minutes (motions and votes)", access: 4, note: "Live" },
      { name: "Legal notices of decision", access: 2, note: "Shelton posts them by year; not parsed yet" },
    ],
  },
  {
    id: "appeal", name: "Appeal", status: "planned",
    question: "Which decisions are challenged, by whom, and who wins?",
    sources: [{ name: "CT Judicial Branch case look-up", access: 3, note: "No bulk download; docket numbers sometimes appear in minutes" }],
    missing: "Court records are not collected yet.",
  },
  {
    id: "permit", name: "Permit", status: "planned",
    question: "Did approved projects actually pull building permits?",
    sources: [
      { name: "Shelton permit portal (OpenGov)", access: 3, note: "BRES-numbered permits appear in minutes for ADUs" },
      { name: "State and Census permit counts", access: 5, note: "data.ct.gov; town totals only" },
    ],
    missing: "Permit records are not collected yet, so we cannot say how many approvals became permits.",
  },
  {
    id: "built", name: "Built", status: "planned",
    question: "Did the homes get built?",
    sources: [
      { name: "Statewide parcel and assessor layers", access: 5, note: "Compare years to detect new homes" },
      { name: "Aerial imagery / footprints", access: 4, note: "Public" },
    ],
    missing: "Completion data is not collected yet.",
  },
];

export const phaseById = (id: string) => PHASES.find((p) => p.id === id);
