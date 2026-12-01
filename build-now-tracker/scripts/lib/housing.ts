/** Heuristics for deciding whether an application is housing, what kind, and how many homes. */
import type { ProjectType } from "../../src/lib/types.ts";

const STRONG = /residential|dwelling|apartment|in-law|accessory dwelling|\bADU\b|multi-?family|town ?house|condominium|subdivi|single[- ]family|two[- ]family|affordable housing|8-30g|\bhousing\b/i;
const UNITS_ONLY = /\b\d+\s*(?:residential\s+)?units?\b/i;
const NOT_HOUSING = /storage|self[- ]storage|hotel|medical office|retail|restaurant|\bsign\b|gas station|car wash|warehouse|bank\b|daycare|child ?care|school|church/i;

export function looksLikeHousing(heading: string, bodyStart: string): boolean {
  if (/\bfor an? (monument |wall |projecting )?sign\b|\bfacade\b|\bawnings?\b/i.test(heading)) return false;
  const h = `${heading} ${bodyStart}`;
  if (STRONG.test(heading)) return true;
  if (UNITS_ONLY.test(heading) && !/storage/i.test(heading)) return true;
  if (STRONG.test(bodyStart) && !NOT_HOUSING.test(heading)) return true;
  return STRONG.test(h) && UNITS_ONLY.test(h) && !NOT_HOUSING.test(heading);
}

export interface UnitsFound {
  units: number;
  quote: string; // verbatim slice that states the number
}

const WORDNUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

/** Finds a stated count of homes in the text. Returns the largest explicit "N units" style figure. */
export function findUnits(text: string): UnitsFound | null {
  const pats: RegExp[] = [
    /(\d{1,4})[- ](?:residential |dwelling |apartment |condominium |townhouse |multi-?family )?(?:units?|apartments|townhouses|dwelling units|condominiums)\b[^.]{0,80}/gi,
    /(?:construct|build|develop)\w*\s+(?:of\s+)?(?:a\s+|an\s+)?(\d{1,4})[- ]?(?:lot|home|house|unit)\b[^.]{0,60}/gi,
    /(\d{1,3})[- ]lot subdivision/gi,
    /subdivi\w+[^.]{0,80}?(\d{1,3}) lots/gi,
  ];
  let best: UnitsFound | null = null;
  for (const re of pats) {
    for (const m of text.matchAll(re)) {
      const n = Number(m[1]);
      if (!n || n > 2000) continue;
      // Skip parking, sq ft, etc.
      const ctx = text.slice(Math.max(0, (m.index ?? 0) - 25), (m.index ?? 0) + m[0].length);
      if (/parking|spaces|sq\.? ?ft|square|acre|feet|storage|office|bays?/i.test(ctx)) continue;
      const q = m[0].trim();
      if (!best || n > best.units) best = { units: n, quote: q };
    }
  }
  for (const [w, n] of Object.entries(WORDNUM)) {
    const m = text.match(new RegExp(`\\b${w}[- ](?:unit|family|lot)\\b[^.]{0,60}`, "i"));
    if (m && (!best || n > best.units) && !/parking|storage|office/i.test(m[0])) best = { units: n, quote: m[0].trim() };
  }
  return best;
}

export function typeOf(heading: string, body: string, units: number | null): ProjectType {
  const h = heading.toLowerCase();
  const b = body.slice(0, 1500).toLowerCase();
  if (/in-law|accessory dwelling|\badu\b/.test(h) || /for an in-law/.test(b)) return "ADU / in-law";
  if (/subdivi/.test(h)) return "Lot split / subdivision";
  if (units !== null) return units >= 5 ? "Multifamily (5+)" : units >= 2 ? "2–4 units" : "Single-family";
  if (/multi-?family|apartment/.test(h + b)) return "Multifamily (5+)";
  if (/single[- ]family/.test(h + b)) return "Single-family";
  return "Housing, type unclear";
}

export function addressOf(heading: string): string | null {
  const m = heading.match(/\bat\s+((?:0\s*&\s*)?\d[\d\s&,-]*[A-Za-z][^()]{2,70}?)(?=\s*(?:\(|,|\.|\bon\b|\bfor\b|\bin an?\b|$))/);
  if (m) return m[1].trim().replace(/\s+/g, " ");
  const s = heading.match(/^[^,]+,\s*(\d[\d\s&-]*[A-Za-z][^,]{2,50}?),/);
  return s ? s[1].trim() : null;
}

export function nameOf(heading: string): string | null {
  const m = heading.match(/"([^"]{3,60}?)[,.]?"/);
  return m ? m[1].trim() : null;
}
