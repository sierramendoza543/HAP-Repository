/** Builds links to trace pages. Safe to import from client and server code. */
export function traceHref(town: string, id: string, trail: string[] = []): string {
  const u = new URLSearchParams({ id });
  if (trail.length) u.set("trail", trail.join("§"));
  return `/town/${town}/trace?${u.toString()}`;
}

/** Trace ids for the record sets used across the app. */
export const SET = {
  filed: "cohort=full",
  hearing: "cohort=full&hearing=1",
  decided: "cohort=full&decided=1",
  approved: "cohort=full&outcome=Approved",
} as const;

export const setId = (q: string) => `set:${q}`;
export const ratioId = (a: string, b: string) => `ratio:${a}~~${b}`;
