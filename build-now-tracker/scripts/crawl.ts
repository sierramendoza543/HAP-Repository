export {};
/** Crawls the running app and reports non-200 pages, broken internal links, and suspicious text. */
const BASE = process.env.BASE ?? "http://localhost:3320";
const seen = new Set<string>();
const queue = ["/", "/town/shelton", "/town/shelton/pipeline", "/town/shelton/projects", "/town/shelton/evidence", "/town/shelton/analysis/reasons"];
const bad: string[] = [];
let pages = 0;
const SKIP = /^\/(sources|_next)/;
while (queue.length && pages < 700) {
  const path = queue.shift()!;
  if (seen.has(path) || SKIP.test(path)) continue;
  seen.add(path);
  const res = await fetch(BASE + path).catch(() => null);
  if (!res || res.status !== 200) {
    bad.push(`${res?.status ?? "ERR"} ${path}`);
    continue;
  }
  pages++;
  const html = await res.text();
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
  for (const w of ["NaN", "undefined", "[object Object]", "Infinity"]) if (text.includes(w)) bad.push(`text "${w}" on ${path}`);
  for (const m of html.matchAll(/href="(\/[^"#?]*)(?:\?[^"]*)?"/g)) if (!seen.has(m[1])) queue.push(m[1].replace(/&amp;/g, "&"));
}
console.log(`crawled ${pages} pages, ${bad.length} problems`);
for (const b of [...new Set(bad)].slice(0, 30)) console.log(" ", b);
process.exit(bad.length ? 1 : 0);
