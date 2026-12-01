/**
 * Build Now Act scoring math (Section 213, 21st Century ROAD to Housing Act).
 *
 * HGIR = (Gcurrent - Gprior) / (|Gcurrent| + |Gprior|), ranging from -1 to +1, where G is
 * annualized housing-unit growth over two back-to-back five-year windows.
 * Source for the formula: CommunityScale, https://docs.communityscale.io/docs/build-now-act
 * (a secondary summary; HUD's official run uses Census Master Address File counts that are not
 * public, so values computed here are an estimate, not HUD's result).
 */

/** Years between the Census address counts used in the research team's sheet (Apr 2020 to Dec 2024). */
export const CURRENT_WINDOW_YEARS = 4 + 8 / 12; // 4.667 years

export function annualizedGrowth(start: number, end: number, years: number): number {
  if (start <= 0 || years <= 0) return NaN;
  return Math.pow(end / start, 1 / years) - 1;
}

export function hgir(gCurrent: number, gPrior: number): number {
  const d = Math.abs(gCurrent) + Math.abs(gPrior);
  return d === 0 ? 0 : (gCurrent - gPrior) / d;
}

/**
 * The current-window growth rate that produces exactly `target` as the HGIR, given prior growth.
 * HGIR is increasing in gCurrent, so the solution is unique, with one degenerate case: when
 * gPrior is exactly 0 the score is -1, 0 or +1 (a step), so no growth rate gives an in-between
 * target. We return 0, the growth at which the score stops being negative.
 */
export function growthForHgir(gPrior: number, target: number): number {
  const rhs = gPrior + target * Math.abs(gPrior);
  const nonNegative = rhs / (1 - target); // solution if it is >= 0
  if (nonNegative >= 0) return nonNegative;
  return rhs / (1 + target);
}

/**
 * Homes the town gained in the current window minus the homes it would have needed to land exactly
 * on `cutoff`. Positive = cushion above the line; negative = short of it.
 */
export function homesVersusLine(args: {
  homesStart: number;
  homesEnd: number;
  gPrior: number;
  cutoff: number;
  years?: number;
}): number {
  const years = args.years ?? CURRENT_WINDOW_YEARS;
  const gNeeded = growthForHgir(args.gPrior, args.cutoff);
  const homesNeeded = args.homesStart * Math.pow(1 + gNeeded, years);
  return args.homesEnd - homesNeeded;
}

/** Median of a list of numbers (average of the two middle values for even counts). */
export function median(xs: number[]): number {
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
