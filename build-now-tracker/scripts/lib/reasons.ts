/** Reason codebook and sentence-level detector. Auto-detected, so the UI labels it as such. */
export const REASONS: Array<{ code: string; re: RegExp }> = [
  { code: "Parking", re: /\bparking\b/i },
  { code: "Traffic / road safety", re: /traffic|road safety|sight ?line|intersection|congestion|speed/i },
  { code: "Density / scale", re: /density|magnitude|too (large|big|tall|many)|\bscale\b|\bheight\b|massing|overdevelop|intensity/i },
  { code: "Neighborhood character", re: /character of the (neighborhood|area|street)|out of character|not appropriate|wrong place|compatib|neighborhood/i },
  { code: "Wetlands / environment", re: /wetland|watercourse|flood|environmental|habitat|tree/i },
  { code: "Drainage / stormwater", re: /drainage|stormwater|storm water|runoff|erosion|retention/i },
  { code: "Sewer / water capacity", re: /sewer|\bWPCA\b|water supply|water pressure|septic/i },
  { code: "Emergency services / schools", re: /school|emergency|fire (department|marshal|truck)|police|ambulance/i },
  { code: "Consistency with plan / regulations", re: /plan of conservation|\bPOCD\b|not consistent|inconsistent|consistent with|zoning regulations|comprehensive plan/i },
  { code: "Affordable housing", re: /affordable|8-30g|\bAMI\b/i },
  { code: "Incomplete or procedural", re: /incomplete|missing|not submitted|insufficient|statutory|time ?frame|notice/i },
];

export function sentences(body: string): string[] {
  return body.split(/(?<=[.!?])\s+(?=[A-Z"])/).map((s) => s.trim()).filter((s) => s.length > 30 && s.length < 600);
}

export type Who = "commission" | "public" | "staff";
const PUBLIC_START = /^(Mr\.|Ms\.|Mrs\.|Attorney|Alderman|Alderwoman|Dr\.|Residents?)\b/;
const COMM_START = /^(Comm\.|Commissioner|Chair|Chairwoman|Chairman|Vice[- ]Chair|The Commission)\b/;
const STAFF_START = /^(Mr\. Rossetti|Ms\. Castro|Ms\. Pe|Staff|The City Engineer|Mr\. Pe)/;
const NEGATIVE = /concern|oppos|against|not appropriate|wrong|struggl|problem|issue|too |unable|cannot|denied|deny|inadequate|insufficient|impact/i;

export interface FoundReason {
  code: string;
  who: Who;
  sentence: string;
}

/** Reasons voiced against (or conditions placed on) a project in a block of minutes text. */
export function findReasons(body: string): FoundReason[] {
  const out: FoundReason[] = [];
  const seen = new Set<string>();
  for (const s of sentences(body)) {
    let who: Who | null = null;
    if (STAFF_START.test(s)) who = "staff";
    else if (COMM_START.test(s)) who = "commission";
    else if (PUBLIC_START.test(s)) who = "public";
    if (!who || !NEGATIVE.test(s)) continue;
    for (const r of REASONS) {
      if (r.re.test(s) && !seen.has(r.code + s)) {
        seen.add(r.code + s);
        out.push({ code: r.code, who, sentence: s });
      }
    }
  }
  return out;
}
