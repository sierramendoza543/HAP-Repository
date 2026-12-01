/**
 * Collects Shelton's Planning & Zoning Commission and Zoning Board of Appeals documents.
 *
 * Shelton's site (Qscend CMS) lists documents by year folder through plain GET requests:
 *   /Home/Documents?dirId=<folder>&mainDirId=<archive root>
 * We walk Year -> (Minutes | Legal Notices | Agendas), download each PDF, extract text with
 * pdftotext (OCR with tesseract when a file is a scan), and write a manifest.
 *
 * Raw files and text go to work/shelton/ (git-ignored). The manifest goes to data/shelton/.
 * Polite: one request at a time, ~700 ms apart, plain research user-agent. Re-runnable.
 *
 * Usage: node scripts/collect-shelton.ts [firstYear] [lastYear]
 */
import { createHash } from "node:crypto";
import { execFileSync, execFile } from "node:child_process";
import { promisify } from "node:util";
import { cpus } from "node:os";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { SourceDocument } from "../src/lib/types.ts";

const BASE = "https://shelton-ct.gov";
const UA = "BuildNowTracker-research/0.1 (public records; polite crawler)";
const FIRST = Number(process.argv[2] ?? 2020);
const LAST = Number(process.argv[3] ?? 2026);

const BOARDS = [
  { key: "pzc", board: "Planning & Zoning Commission" as const, page: "/p/planning-and-zoning-commission" },
  { key: "zba", board: "Zoning Board of Appeals" as const, page: "/p/zoning-board-of-appeals" },
  { key: "iwc", board: "Inland Wetlands" as const, page: "/p/inland-wetlands-commission-meetings-agendas" },
];
const ONLY = process.argv[4]; // optional: collect a single board key, e.g. "iwc"

const RAW = "work/shelton/raw";
const TEXT = "work/shelton/text";
mkdirSync(RAW, { recursive: true });
mkdirSync(TEXT, { recursive: true });
mkdirSync("data/shelton", { recursive: true });

const execFileP = promisify(execFile);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function fetchRetry(url: string, tries = 3): Promise<Response> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    await sleep(700);
    try {
      const res = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow" });
      if (res.ok) return res;
      last = new Error(`${res.status} ${url}`);
    } catch (e) {
      last = e;
    }
    await sleep(1500 * (i + 1));
  }
  throw last;
}
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

interface Listing {
  folders: Array<{ id: string; name: string }>;
  files: Array<{ docId: string; name: string }>;
}
function parseListing(html: string): Listing {
  const folders = [...html.matchAll(/<li data-directory="([0-9a-f-]{36})"><button[^>]*>(?:<i[^>]*><\/i>)?\s*([^<]+?)\s*<\/button>/g)].map((m) => ({
    id: m[1],
    name: decode(m[2]),
  }));
  const files = [...html.matchAll(/<a href="\/Home\/DownloadDocument\?docId=([0-9a-f-]{36})"[^>]*>([^<]+)<\/a>/g)].map((m) => ({
    docId: m[1],
    name: decode(m[2]).trim(),
  }));
  return { folders, files };
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
function parseDate(name: string): string | null {
  const a = name.match(/^(\d{2})(\d{2})(\d{4})/);
  if (a) return `${a[3]}-${a[1]}-${a[2]}`;
  const b = name.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/i);
  if (b) return `${b[3]}-${String(MONTHS.indexOf(b[1].toLowerCase()) + 1).padStart(2, "0")}-${b[2].padStart(2, "0")}`;
  return null;
}
function kindOf(name: string, folder: string): SourceDocument["kind"] {
  const s = `${name} ${folder}`.toLowerCase();
  if (/legal notice/.test(name.toLowerCase())) return "Legal notice";
  if (/agenda/.test(name.toLowerCase())) return "Agenda";
  if (/minutes/.test(name.toLowerCase())) return "Minutes";
  if (/legal/.test(s)) return "Legal notice";
  if (/agenda/.test(s)) return "Agenda";
  return "Minutes";
}

function pdfPages(file: string): number {
  const out = execFileSync("pdfinfo", [file], { encoding: "utf8" });
  return Number(out.match(/^Pages:\s+(\d+)/m)?.[1] ?? 0);
}
const words = (t: string) => (t.match(/\S+/g) ?? []).length;

async function extract(file: string, textPath: string, pages: number, id: string): Promise<{ ocr: boolean; words: number }> {
  let text = execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  let ocr = false;
  if (words(text) < 40 * Math.max(pages, 1)) {
    // Looks like a scan: rasterize and OCR pages in parallel, keeping form feeds as page breaks.
    ocr = true;
    const tmp = `${TEXT}/_ocr_${id}`;
    mkdirSync(tmp, { recursive: true });
    execFileSync("pdftoppm", ["-r", "200", "-png", file, `${tmp}/p`]);
    const pngs = execFileSync("ls", [tmp], { encoding: "utf8" }).split("\n").filter((f) => f.endsWith(".png")).sort();
    const out: string[] = new Array(pngs.length).fill("");
    let next = 0;
    const workers = Array.from({ length: Math.max(2, cpus().length - 1) }, async () => {
      while (next < pngs.length) {
        const i = next++;
        const r = await execFileP("tesseract", [`${tmp}/${pngs[i]}`, "-", "--psm", "6"], { maxBuffer: 16 * 1024 * 1024, env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
        out[i] = r.stdout;
      }
    });
    await Promise.all(workers);
    text = out.join("\f");
    execFileSync("rm", ["-rf", tmp]);
  }
  writeFileSync(textPath, text);
  return { ocr, words: words(text) };
}

async function main() {
  const manifestPath = "data/shelton/documents.json";
  const manifest: SourceDocument[] = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : [];
  const byId = new Map(manifest.map((d) => [d.id, d]));
  const seenDocIds = new Set(manifest.map((d) => d.url.split("docId=")[1]));
  const failures: string[] = [];
  let added = 0;

  for (const b of BOARDS) {
    if (ONLY && b.key !== ONLY) continue;
    const page = await (await fetchRetry(BASE + b.page)).text();
    const mainId = page.match(/id="mainDid"[^>]*value="([0-9a-f-]{36})"/)?.[1];
    if (!mainId) throw new Error(`No archive root found for ${b.board}`);
    const years = [...page.matchAll(/<li data-directory="([0-9a-f-]{36})"><button[^>]*>(?:<i[^>]*><\/i>)?\s*(\d{4})\s*<\/button>/g)]
      .map((m) => ({ id: m[1], year: Number(m[2]) }))
      .filter((y) => y.year >= FIRST && y.year <= LAST);
    console.log(`${b.board}: archive ${mainId}, years ${years.map((y) => y.year).join(", ")}`);

    const walk = async (dirId: string, folderName: string, depth: number): Promise<Array<{ docId: string; name: string; folder: string }>> => {
      const html = await (await fetchRetry(`${BASE}/Home/Documents?dirId=${dirId}&mainDirId=${mainId}`)).text();
      const l = parseListing(html);
      const out = l.files.map((f) => ({ ...f, folder: folderName }));
      if (depth < 3) for (const f of l.folders) out.push(...(await walk(f.id, f.name, depth + 1)));
      return out;
    };

    for (const y of years) {
      const files = await walk(y.id, String(y.year), 0);
      console.log(`  ${y.year}: ${files.length} files listed`);
      for (const f of files) {
        if (seenDocIds.has(f.docId)) continue;
        try {
          const kind = kindOf(f.name, f.folder);
          const date = parseDate(f.name);
          let id = `shelton-${b.key}-${kind === "Legal notice" ? "notice" : kind.toLowerCase()}-${date ?? f.docId.slice(0, 8)}`;
          for (let n = 2; byId.has(id); n++) id = `${id.replace(/-\d+$/, "")}-${n}`;
          const url = `${BASE}/Home/DownloadDocument?docId=${f.docId}`;
          const res = await fetchRetry(url);
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.subarray(0, 4).toString() !== "%PDF") throw new Error(`not a PDF (${buf.length} bytes)`);
          const rawPath = `${RAW}/${id}.pdf`;
          writeFileSync(rawPath, buf);
          const pages = pdfPages(rawPath);
          const ex = await extract(rawPath, `${TEXT}/${id}.txt`, pages, id);
          const doc: SourceDocument = {
            id, town: "shelton", board: b.board, kind, date, title: f.name, url,
            sha256: createHash("sha256").update(buf).digest("hex"), pages, mirror: null, ocr: ex.ocr, words: ex.words,
          };
          manifest.push(doc);
          byId.set(id, doc);
          seenDocIds.add(f.docId);
          added++;
          if (added % 10 === 0) {
            writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
            console.log(`    saved ${manifest.length} documents so far`);
          }
        } catch (e) {
          failures.push(`${b.key} ${f.name}: ${(e as Error).message}`);
          console.log(`    FAILED ${f.name}: ${(e as Error).message}`);
        }
      }
    }
  }
  manifest.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || a.id.localeCompare(b.id));
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
  writeFileSync("work/shelton/failures.txt", failures.join("\n"));
  console.log(`done: ${added} new, ${manifest.length} total, ${failures.length} failed`);
}
main();
