import type { Phase } from "./types";

export type DataStatus = "live" | "partial" | "planned";

export interface PhaseInfo {
  id: Phase;
  name: string;
  question: string;
  /** Plain-language introduction shown at the top of the phase page. */
  intro: string;
  /** What the tracker measures in this phase. */
  measures: string[];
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
    intro: "The rules phase is everything that exists before anyone applies: the zoning code and the changes the town makes to it. It decides whether a home can be built outright, needs a special permit or variance, or needs the zoning changed first.",
    measures: ["Zoning text amendments that touch housing, from the commission's minutes", "Outcome of each amendment (approved, denied, still open)", "Later: share of land where multifamily is allowed outright, from the zoning reader"],
    sources: [
      { name: "Zoning regulation amendments recorded in minutes", access: 4, note: "Shelton P&Z minutes (live)" },
      { name: "Zoning code and atlas metrics", access: 4, note: "From the zoning reader (not yet linked into this app)" },
    ],
    missing: "The zoning-code layer from the zoning reader is not connected yet; only rule changes seen in the minutes are shown.",
  },
  {
    id: "pre", name: "Pre-application", status: "planned",
    question: "What gets proposed at all, and what never does?",
    intro: "Before a formal application, developers test sites, talk to staff and decide whether a project is worth filing. Projects that never get filed are invisible in town records, so this phase is the hardest to see.",
    measures: ["Not measured yet", "Planned: developer survey on where projects stalled before filing", "Planned: land sold shortly after a denial or withdrawal"],
    sources: [
      { name: "Developer survey", access: 2, note: "Own survey; response rates unknown" },
      { name: "Land transfers after a denial", access: 3, note: "Town land records" },
    ],
    missing: "Pre-application contacts are rarely recorded in minutes. This phase needs the developer survey.",
  },
  {
    id: "app", name: "Application", status: "live",
    question: "What came in: what type, how big, and which board?",
    intro: "An application is formally filed with the Planning & Zoning Commission or the Zoning Board of Appeals. This phase shows what is being proposed: how many applications, what kind of housing, and how big.",
    measures: ["Housing applications by type (multifamily, lot splits, single-family, accessory units)", "Applications by year first on record", "Homes per application where the heading states a count"],
    sources: [
      { name: "P&Z minutes and agendas", access: 4, note: "shelton-ct.gov year folders (live)" },
      { name: "Permit portal (OpenGov)", access: 3, note: "sheltonct.portal.opengov.com; public search not yet confirmed" },
    ],
  },
  {
    id: "rev", name: "Reviews", status: "partial",
    question: "Which outside review (wetlands, sewer, drainage, fire, traffic) slows or stops a project?",
    intro: "Before or during the hearing, outside reviewers (wetlands, sewer, drainage, fire, traffic) weigh in and can add conditions or stop a project. This phase looks for which reviews come up most.",
    measures: ["Housing-related Inland Wetlands permit applications found in the minutes, and their outcomes", "Applications where a drainage, wetlands, sewer, emergency-access or traffic concern was voiced at the commission", "Same-address links between wetlands applications and P&Z / ZBA records"],
    sources: [
      { name: "Concerns raised in P&Z minutes", access: 4, note: "Auto-detected sentences (live)" },
      { name: "Inland Wetlands Commission minutes", access: 3, note: "Collected and parsed. Only 9 meetings have real minutes posted for 2020 to 2026, so coverage is thin" },
      { name: "State wetlands activity reports (DEEP)", access: 2, note: "Needs a request to DEEP" },
    ],
    missing: "Wetlands coverage is thin: the city posts minutes for only a handful of meetings, so most applications show no outcome. State wetlands reports (DEEP) are not collected, and WPCA / sewer decisions are not collected.",
  },
  {
    id: "hear", name: "Hearing", status: "live",
    question: "How long does the hearing take, and what does the commission and public say?",
    intro: "The public hearing is where an application is presented, neighbors and commissioners comment, and the board can continue the hearing to a later meeting. Repeated continuances are one way a project slows down without being denied.",
    measures: ["Continuances per application that reached a hearing", "Days from first appearance in the minutes to a decision", "Meetings with hearing activity"],
    sources: [
      { name: "P&Z minutes", access: 4, note: "Hearing opened / continued / closed (live)" },
      { name: "Meeting video", access: 3, note: "Not collected; would add what the public said" },
    ],
  },
  {
    id: "dec", name: "Decision", status: "live",
    question: "Approved, reduced, denied or withdrawn, and why?",
    intro: "The board votes: approve, approve with conditions, deny, or the applicant withdraws first. This phase shows how applications end and which concerns the commissioners put on the record.",
    measures: ["Outcome of each application: approved, denied, withdrawn, open, or no decision found", "Approval, denial and withdrawal shares among decided applications (only with 10 or more)", "Commission concerns on denied or withdrawn applications"],
    sources: [
      { name: "P&Z minutes (motions and votes)", access: 4, note: "Live" },
      { name: "Legal notices of decision", access: 2, note: "Shelton posts them by year; not parsed yet" },
    ],
  },
  {
    id: "appeal", name: "Appeal", status: "planned",
    question: "Which decisions are challenged, by whom, and who wins?",
    intro: "A decision can be challenged in court by an applicant or a neighbor. Appeals can reverse a denial, delay an approval or end in a settlement.",
    measures: ["Not measured yet", "Planned: Superior Court land-use appeals, including affordable-housing appeals (case type A05)", "Planned: settlements recorded in the minutes"],
    sources: [{ name: "CT Judicial Branch case look-up", access: 3, note: "No bulk download; docket numbers sometimes appear in minutes" }],
    missing: "Court records are not collected yet.",
  },
  {
    id: "permit", name: "Permit", status: "partial",
    question: "Did approved projects actually pull building permits?",
    intro: "An approved project still needs building permits. This is where approvals either become real construction or quietly stop.",
    measures: ["Homes authorized by building permits in Shelton each year (state data)", "Permits, Census address growth and parcel records side by side for 2020 to 2024", "Not yet: permits tied to individual approved projects (the town permit portal could not be reached)"],
    sources: [
      { name: "Shelton permit portal (OpenGov)", access: 2, note: "Not collected: the portal address redirected away and could not be reached" },
      { name: "State and Census permit counts", access: 5, note: "Collected: data.ct.gov, town totals by year" },
    ],
    missing: "Permits are shown as town-wide yearly totals. They are not linked to individual approved projects, so we still cannot say how many specific approvals became permits.",
  },
  {
    id: "built", name: "Built", status: "partial",
    question: "Did the homes get built?",
    intro: "The last step: homes completed and occupied. This is the outcome the Build Now Act actually scores, which is why the earlier phases matter only if they lead here.",
    measures: ["Homes built each year according to assessor parcel records", "Large apartment buildings built since 2020, matched by address to approvals in the minutes", "Not yet: certificates of occupancy, demolitions and aerial imagery"],
    sources: [
      { name: "Statewide parcel and assessor layers", access: 5, note: "Collected for 2022, 2024, 2025 and 2026 (Shelton, housing columns only)" },
      { name: "Aerial imagery / footprints", access: 4, note: "Public" },
    ],
    missing: "Parcel year-built is a lagging proxy; certificates of occupancy, demolitions and imagery are not collected.",
  },
];

export const phaseById = (id: string) => PHASES.find((p) => p.id === id);
