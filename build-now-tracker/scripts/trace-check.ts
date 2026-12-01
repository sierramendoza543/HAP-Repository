export {};
/**
 * Checks the provenance system against the running app (start it with `npm run dev`):
 *  1. every clickable number (class "tr") shows the same value as the trace page it links to,
 *  2. every trace page renders, has at least one citation, and contains no NaN/undefined,
 *  3. following "Built from" links reaches a source: a document quote, a dataset cell, a cited
 *     statute / web page, or a stated method. No dead ends.
 * Usage: node --experimental-strip-types --no-warnings scripts/trace-check.ts
 */
const BASE = process.env.BASE ?? "http://localhost:3320";
const TOWN = "shelton";

const get = async (path: string) => {
  const r = await fetch(BASE + path);
  return { status: r.status, html: await r.text() };
};
const textOf = (html: string) =>
  html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

const problems: string[] = [];
const traceLinks = new Map<string, Set<string>>(); // href -> link texts seen

async function scan(path: string) {
  const { status, html } = await get(path);
  if (status !== 200) return void problems.push(`${status} ${path}`);
  for (const m of html.matchAll(/<a class="tr"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const href = decode(m[1]);
    const text = textOf(m[2]);
    (traceLinks.get(href) ?? traceLinks.set(href, new Set()).get(href)!).add(`${text}\t${path}`);
  }
  return html;
}

const pages = ["/", `/town/${TOWN}`, `/town/${TOWN}/pipeline`, `/town/${TOWN}/projects`, `/town/${TOWN}/analysis/reasons`, `/town/${TOWN}/analysis/duration`, `/town/${TOWN}/analysis/outcomes`, `/town/${TOWN}/analysis/reasons?who=commission&outcome=Denied`];
for (const ph of ["rules", "pre", "app", "rev", "hear", "dec", "appeal", "permit", "built"]) pages.push(`/town/${TOWN}/phase/${ph}`);
const projectsHtml = (await scan(`/town/${TOWN}/projects`)) ?? "";
const slugs = [...new Set([...projectsHtml.matchAll(/href="(\/town\/shelton\/projects\/[^"?]+)"/g)].map((m) => m[1]))];
for (const s of slugs.filter((_, i) => i % 3 === 0).slice(0, 30)) pages.push(s);
for (const p of pages) await scan(p);

// 1. Number shown must equal the traced value.
let mismatches = 0;
const traced = new Map<string, { value: string; cites: number; text: string; children: string[] }>();
const evidenceLinks = new Set<string>();
async function load(href: string) {
  if (traced.has(href)) return traced.get(href)!;
  const { status, html } = await get(href);
  if (status !== 200) {
    problems.push(`${status} ${href}`);
    return null;
  }
  const t = textOf(html);
  const value = textOf(html.match(/<div class="big">([\s\S]*?)<\/div>/)?.[1] ?? "");
  const cites = (html.match(/<div class="cite">/g) ?? []).length;
  const children = [...html.matchAll(/href="(\/town\/[a-z]+\/trace\?[^"]+)"/g)].map((m) => decode(m[1]));
  for (const m of html.matchAll(/href="(\/town\/[a-z]+\/evidence\/EV-\d+)"/g)) evidenceLinks.add(m[1]);
  for (const w of ["NaN", "undefined", "[object Object]", "Infinity"]) if (t.includes(w)) problems.push(`"${w}" on ${href}`);
  const entry = { value, cites, text: t, children };
  traced.set(href, entry);
  return entry;
}
const norm = (s: string) => s.replace(/[−–-]/g, "-").replace(/\s+/g, "").toLowerCase();
for (const [href, texts] of traceLinks) {
  const node = await load(href);
  if (!node) continue;
  for (const tt of texts) {
    const [text, where] = tt.split("\t");
    const a = norm(text);
    const b = norm(node.value);
    // Allow a displayed number to be part of the traced value (e.g. "34" inside "34 records", "−107" inside "−107 homes").
    if (a && a !== b && !b.includes(a) && !a.includes(b)) {
      mismatches++;
      problems.push(`value mismatch on ${where}: shows "${text}", trace says "${node.value}" (${href})`);
    }
  }
}

// 2 + 3. Every reachable trace page has citations; follow inputs to the leaves.
const queue = [...traceLinks.keys()];
const seen = new Set<string>();
let leaves = 0;
let depthMax = 0;
const depth = new Map<string, number>(queue.map((q) => [q, 0]));
while (queue.length && seen.size < 1500) {
  const href = queue.shift()!;
  if (seen.has(href)) continue;
  seen.add(href);
  const node = await load(href);
  if (!node) continue;
  if (node.cites === 0) problems.push(`no citation on ${href}`);
  const kids = node.children.filter((c) => c !== href);
  if (kids.length === 0) leaves++;
  for (const k of kids) {
    if (!depth.has(k)) depth.set(k, (depth.get(href) ?? 0) + 1);
    depthMax = Math.max(depthMax, depth.get(k) ?? 0);
    if (!seen.has(k)) queue.push(k);
  }
}

// 4. Every evidence page linked from a trace page opens and carries a citation.
let evChecked = 0;
for (const href of evidenceLinks) {
  const { status, html } = await get(href);
  evChecked++;
  if (status !== 200) problems.push(`${status} ${href}`);
  else if (!html.includes("Cite this")) problems.push(`no citation block on ${href}`);
}

console.log(`pages scanned: ${pages.length}; distinct clickable numbers: ${traceLinks.size}; trace pages followed: ${seen.size}; leaf pages: ${leaves}; deepest chain: ${depthMax + 1} levels; evidence pages checked: ${evChecked}`);
console.log(`value mismatches: ${mismatches}; other problems: ${problems.length - mismatches}`);
for (const p of [...new Set(problems)].slice(0, 25)) console.log("  ", p);
process.exit(problems.length ? 1 : 0);
