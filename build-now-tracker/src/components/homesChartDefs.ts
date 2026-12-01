export const C = { Approved: "#2e7d32", Denied: "#c62828", Withdrawn: "#e69500", Undecided: "#b9bec4", covered: "#7fb3d5", byRight: "#7b3fa0" } as const;

export interface Def { label: string; color: string; definition: string }

export const DEFS: Record<keyof typeof C, Def> = {
  Approved: { label: "Approved", color: C.Approved, definition: "The board (P&Z or the ZBA) voted to approve the application, according to its minutes. Counted in the homes the application states, in the year of the decision." },
  Denied: { label: "Denied", color: C.Denied, definition: "The board voted to deny the application, according to its minutes. Counted in the homes the application asked for, in the year of the decision." },
  Withdrawn: { label: "Withdrawn", color: C.Withdrawn, definition: "The applicant withdrew the application before the board decided it. Counted in the homes it asked for, in the year of withdrawal." },
  Undecided: { label: "Undecided or outcome not found", color: C.Undecided, definition: "No decision appears in the minutes we collected. The application may still be pending, or it may have been decided at a meeting whose minutes are missing or were not read correctly (a hand audit found about 1 in 7 of these is actually decided). Placed in the year first heard." },
  covered: { label: "Permitted, within approved homes", color: C.covered, definition: "Homes the state counts as permitted that year, up to the number of homes approved that year. They could belong to approved projects, but we cannot confirm it: the state gives no list of individual permits, and permits often follow approvals by years." },
  byRight: { label: "Permitted beyond approvals (estimated by right)", color: C.byRight, definition: "Permitted homes left over after subtracting that year's approved homes (never below zero). We assume these went straight to a building permit with no board hearing, so this is an estimate, not a record of individual permits." },
};
