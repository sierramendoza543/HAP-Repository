/**
 * Splits meeting-minutes text into agenda items and pulls out motions and votes.
 * Deterministic: no AI. Everything returned is a verbatim slice of the input text
 * (after whitespace normalization), so quotes can be verified by substring search.
 */

export interface Motion {
  text: string; // the sentence, e.g. "Motion made by Comm. Kelly, seconded by Comm. Tickey, to approve the sign."
  action: string; // text after "to"
  vote: string | null; // e.g. "The motion passed 6 to 0."
  result: "passed" | "failed" | null;
  yes: number | null;
  no: number | null;
}

export interface Item {
  section: string; // e.g. "Applications for Certificate of Zoning Compliance"
  number: string; // "3"
  heading: string; // first sentence/line of the item
  body: string; // whole item text, whitespace-normalized
  page: number; // 1-indexed page the item starts on
  motions: Motion[];
}

export const norm = (s: string): string =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const SECTION = /^\s*([IVXLl|!1]{1,5})[.)]\s+([A-Z][A-Za-z&',/ -]{3,80})\s*$/;
const ITEM = /^\s{0,12}(\d{1,2}|[A-Z])\.\s+(\S.*)$/;
const APPL = /\b(?:Appl?\.?|Application|Appeal|Petition)\s*(?:No\.?\s*)?#?\s*(\d{2}-\d{1,3})/i;

/** In hearing sections, numbered lines are speakers, not agenda items. */
const isHearing = (section: string) => /public hearing/i.test(section);

export function segment(text: string): Item[] {
  const pages = text.split("\f");
  const lines: Array<{ t: string; page: number }> = [];
  pages.forEach((p, i) => p.split("\n").forEach((t) => lines.push({ t, page: i + 1 })));

  const items: Item[] = [];
  let section = "";
  let cur: { number: string; page: number; section: string; parts: string[] } | null = null;
  const flush = () => {
    if (!cur) return;
    const body = norm(cur.parts.join(" "));
    items.push({
      section: cur.section,
      number: cur.number,
      heading: headingOf(body),
      body,
      page: cur.page,
      motions: motionsOf(body),
    });
    cur = null;
  };

  for (const { t, page } of lines) {
    const sec = t.match(SECTION);
    if (sec && !ITEM.test(t)) {
      flush();
      section = norm(sec[2]);
      continue;
    }
    const it = t.match(ITEM);
    if (it) {
      const isLetter = /^[A-Z]$/.test(it[1]);
      // In hearing sections only lettered lines that name an application start an item.
      const starts = isHearing(section) ? isLetter && (APPL.test(it[2]) || /^[A-Z]/.test(it[2]) && it[2].length > 40) : true;
      if (starts) {
        flush();
        cur = { number: it[1], page, section, parts: [it[2]] };
        continue;
      }
    }
    if (cur) cur.parts.push(t);
  }
  flush();
  return items;
}

export function applicationNumber(item: Item): string | null {
  // Speaker paragraphs ("Mr. X addressed the Commission ... Appl. #22-15") are not applications.
  if (/addressed the (Commission|Board)/i.test(item.heading.slice(0, 160))) return null;
  const head = item.body.slice(0, 220);
  const bres = head.match(/\bBRES-(\d{2}-\d+)/i);
  if (bres) return `bres-${bres[1]}`;
  return head.match(APPL)?.[1] ?? null;
}

const ABBREV = /(?:\b[A-Z]|LLC|L\.L\.C|Inc|Co|Corp|Jr|Sr|Mr|Ms|Mrs|Dr|St|Ave|Rd|Blvd|Dr|Appl|Apps?|No|Comm|Atty|Assoc|Ct|Ln|Pl|Hwy|Rte|vs|F\.S)$/;

/** The request line: up to the first sentence end that is not an abbreviation like "LLC." or "F.S.". */
function headingOf(body: string): string {
  for (let i = 25; i < Math.min(body.length, 420); i++) {
    if (body[i] !== "." && body[i] !== "?" && body[i] !== "!") continue;
    const before = body.slice(Math.max(0, i - 6), i);
    const next = body.slice(i + 1, i + 3);
    if (ABBREV.test(before) && /^\s?[A-Z]/.test(next + " ")) continue;
    if (/^\s*$/.test(next) || /^\s[A-Z"(]/.test(next + " ")) return body.slice(0, i + 1).trim();
  }
  return body.slice(0, 200).trim();
}

export function motionsOf(body: string): Motion[] {
  const found: Array<{ index: number; end: number; action: string; text: string }> = [];
  // Format A: "Motion made by Comm. X, seconded by Comm. Y, to approve the sign." (comma before "to" optional)
  const NAME = "(?:Comm\\.|Commissioner|Chair\\w*|Vice[- ]Chair\\w*|Alderman|Alderwoman|Mr\\.|Ms\\.|Mrs\\.)?\\s*[A-Z][A-Za-z'-]+";
  for (const m of body.matchAll(new RegExp(`Motion made by (${NAME}), seconded by (${NAME}),? to ([^]*?)(?:\\.\\s|\\.$)`, "gi"))) {
    found.push({ index: m.index ?? 0, end: (m.index ?? 0) + m[0].length, action: m[3].trim(), text: m[0].trim() });
  }
  // Format B/C: "A Motion to approve the Resolution was made by Comm. X, seconded by Comm. Y." or
  // "Motion to Approve made by Comm. X, seconded by Comm. Y."
  for (const m of body.matchAll(new RegExp(`(?:An?\\s+)?Motion to ([^]*?)\\s+(?:was\\s+)?(?:made\\s+)?by ([^,]{2,60}), seconded by (${NAME})\\.`, "gi"))) {
    found.push({ index: m.index ?? 0, end: (m.index ?? 0) + m[0].length, action: m[1].trim(), text: m[0].trim() });
  }
  found.sort((a, b) => a.index - b.index);
  return found.map((f) => {
    const tail = body.slice(f.end, f.end + 900);
    const v = tail.match(/(?:The )?Motion (passed|failed|carried)(?: unanimously)?(?: (\d+) to (\d+))?\.?/i);
    return {
      text: f.text,
      action: f.action,
      vote: v ? v[0].trim() : null,
      result: v ? (/failed/i.test(v[1]) ? ("failed" as const) : ("passed" as const)) : null,
      yes: v && v[2] ? Number(v[2]) : null,
      no: v && v[3] ? Number(v[3]) : null,
    };
  });
}

export function pageOfQuote(text: string, quote: string): number | null {
  const q = norm(quote);
  const pages = text.split("\f").map((p) => norm(p));
  // 1. The whole quote sits on one page.
  for (let i = 0; i < pages.length; i++) if (pages[i].includes(q)) return i + 1;
  // 2. The quote runs across a page break (footers and page numbers get in between): use where it starts.
  const head = q.slice(0, 60);
  for (let i = 0; i < pages.length; i++) if (pages[i].includes(head)) return i + 1;
  return null;
}

export function quoteInText(text: string, quote: string): boolean {
  return norm(text).includes(norm(quote));
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** The meeting date printed near the top of the minutes, e.g. "Wednesday, September 13, 2023". */
export function headerDate(text: string): string | null {
  const m = text.slice(0, 1500).match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(20\d{2})/i);
  if (!m) return null;
  return `${m[3]}-${String(MONTHS.indexOf(m[1].toLowerCase()) + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}
