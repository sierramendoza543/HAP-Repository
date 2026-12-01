/** Heuristics for deciding whether an application is housing, what kind, and how many homes. */
import type { ProjectType } from "../../src/lib/types.ts";

const STRONG = /residential|dwelling|apartment|in-law|accessory dwelling|\bADU\b|multi-?family|town ?house|condominium|subdivi|single[- ]family|two[- ]family|affordable housing|8-30g|\bhousing\b/i;
const UNITS_ONLY = /\b\d+\s*(?:residential\s+)?units?\b/i;
const NOT_HOUSING = /storage|self[- ]storage|hotel|medical|professional offices?|\boffices?\b|retail|restaurant|\bsign\b|gas station|car wash|warehouse|industrial|bank\b|daycare|child ?care|school|church|commercial|brewery|manufactur/i;

export function looksLikeHousing(heading: string, bodyStart: string): boolean {
  // A re-subdivision of an existing commercial lot ("creating lots 3A and 3B") is not housing.
  if (/re-?subdivi/i.test(heading) && !/residential|dwelling|apartment|town ?house|single[- ]family|\bhomes?\b|\bhouses?\b|\bR-\d|\bunits?\b/i.test(heading)) return false;
  // A stated residential count in the heading wins over commercial words (mixed-use projects).
  if (/\b\d+[\s-]*(unit|apartment|dwelling|townhouse|condominium)s?\b|multi-?\s?family/i.test(heading) && !/\bfor an? (monument |wall )?sign\b/i.test(heading)) return true;
  // A subdivision or lot split "for offices" is not housing.
  if (NOT_HOUSING.test(heading) && !/residential|dwelling|apartment|town ?house|single[- ]family|in-law|\bunits?\b/i.test(heading)) return false;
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

const WORDNUM: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

const KIND = "(?:units?|townhouses?|town ?homes?|apartments?|dwellings?|condominiums?|condos?|homes?|houses?|residences?|lots?)";
const FILL = "(?:[a-z-]+\\s+){0,3}";

/**
 * Finds a stated count of homes in the request text. Counts joined by "and" in one phrase are
 * added ("20 townhouses and 20 one-bedroom units" = 40). Otherwise the largest figure wins.
 */
export function findUnits(text: string): UnitsFound | null {
  const one = new RegExp(`(?:\\(\\s*)?(\\d{1,4})(?:\\s*\\))?[\\s-]+${FILL}${KIND}\\b`, "gi");
  const hits: Array<{ n: number; index: number; end: number }> = [];
  for (const m of text.matchAll(one)) {
    const n = Number(m[1]);
    const index = m.index ?? 0;
    const ctx = text.slice(Math.max(0, index - 6), index + m[0].length + 8);
    if (!n || n > 2000) continue;
    // "301 Old Bridgeport Avenue Apartments" is an address, not 301 apartments.
    if (/\b(road|avenue|street|drive|lane|court|parkway|boulevard|rd|ave|blvd)\b/i.test(m[0])) continue;
    // "30 apartment buildings" counts buildings, and "MAP 47 - LOT 75" is a map number.
    if (!/unit/i.test(m[0]) && /^\s*buildings\b/i.test(text.slice(index + m[0].length))) continue;
    if (/\bmap\s*$/i.test(text.slice(Math.max(0, index - 6), index))) continue;
    if (/parking|spaces|sq\.? ?ft|square|acre|feet|storage|office|bays?|\bfloor/i.test(ctx)) continue;
    if (/lots?\b/i.test(m[0]) && !/subdivi|resubdivi|lot (split|subdivision)|residential|dwelling|single[- ]family|\bhomes?\b/i.test(text)) continue;
    hits.push({ n, index, end: index + m[0].length });
  }
  if (!hits.length) {
    // Spelled-out numbers: "four dwellings", "twelve units".
    const words: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    const w = text.match(new RegExp(`\\b(${Object.keys(words).join("|")})[\\s-]+${FILL}(?:units?|townhouses?|apartments?|dwellings?|condominiums?|homes?|houses?)\\b`, "i"));
    if (w && !/parking|storage|office/i.test(w[0])) return { units: words[w[1].toLowerCase()], quote: w[0].trim() };
    const sub = text.match(/(\d{1,3})[- ]lot subdivision|subdivi\w+[^.]{0,80}?(\d{1,3}) lots/i);
    if (sub) return { units: Number(sub[1] ?? sub[2]), quote: sub[0].trim() };
    for (const [w, n] of Object.entries(WORDNUM)) {
      const m = text.match(new RegExp(`\\b${w}[- ](?:unit|family)\\b[^.]{0,60}`, "i"));
      if (m && !/parking|storage|office/i.test(m[0])) return { units: n, quote: m[0].trim() };
    }
    return null;
  }
  // Group hits joined by "and" with nothing sentence-like between them.
  let best: UnitsFound | null = null;
  for (let i = 0; i < hits.length; i++) {
    let total = hits[i].n;
    const startIdx = hits[i].index;
    let end = hits[i].end;
    while (i + 1 < hits.length && /^\s*(?:,\s*)?(?:and|plus|&)\s+(?:[a-z-]+\s+){0,3}$/i.test(text.slice(end, hits[i + 1].index))) {
      total += hits[i + 1].n;
      end = hits[i + 1].end;
      i++;
    }
    if (!best || total > best.units) best = { units: total, quote: text.slice(startIdx, end).trim() };
  }
  return best;
}

export function typeOf(heading: string, body: string, units: number | null): ProjectType {
  const h = heading.toLowerCase();
  const b = body.slice(0, 1500).toLowerCase();
  if (/in-law|accessory dwelling|\badu\b/.test(h) || /for an in-law/.test(b)) return "ADU / in-law";
  if (/subdivi/.test(h)) return "Lot split / subdivision";
  const near = `${h} ${b.slice(0, 400)}`;
  if (units !== null) return units >= 5 ? "Multifamily (5+)" : units >= 2 ? "2–4 units" : "Single-family";
  if (/multi-?family|apartment/.test(near)) return "Multifamily (5+)";
  if (/single[- ]family/.test(h)) return "Single-family";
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
