/**
 * Re-OCRs scanned PDFs page by page, detecting each page's orientation first (some scans are
 * rotated 90 degrees and come out as garbage without it). Updates the text file and the manifest.
 * Needs: pdftoppm (poppler), tesseract, and macOS `sips` or ImageMagick `convert` for rotation.
 *
 * Usage: node --experimental-strip-types --no-warnings scripts/reocr.ts <doc id> [<doc id> ...]
 */
import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { promisify } from "node:util";
import type { SourceDocument } from "../src/lib/types.ts";

const run = promisify(execFile);
const ids = process.argv.slice(2);
if (!ids.length) {
  console.error("Usage: reocr.ts <doc id> ...");
  process.exit(1);
}
const manifestPath = "data/shelton/documents.json";
const manifest: SourceDocument[] = JSON.parse(readFileSync(manifestPath, "utf8"));
const words = (t: string) => (t.match(/[A-Za-z]{3,}/g) ?? []).length;

let hasConvert = true;
try {
  execFileSync("convert", ["-version"], { stdio: "ignore" });
} catch {
  hasConvert = false;
}

async function ocrPage(png: string): Promise<string> {
  let angle = 0;
  try {
    const osd = await run("tesseract", [png, "-", "--psm", "0"], { env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
    const m = osd.stdout.match(/Rotate:\s*(\d+)/);
    angle = m ? Number(m[1]) : 0;
  } catch {
    angle = 0; // OSD can fail on near-blank pages; fall back to upright
  }
  let target = png;
  if (angle) {
    target = png.replace(/\.png$/, `-r${angle}.png`);
    if (hasConvert) await run("convert", [png, "-rotate", String(angle), target]);
    else await run("sips", ["-r", String(angle), png, "--out", target]);
  }
  const r = await run("tesseract", [target, "-", "--psm", "6"], { maxBuffer: 16 * 1024 * 1024, env: { ...process.env, OMP_THREAD_LIMIT: "1" } });
  return r.stdout;
}

for (const id of ids) {
  const doc = manifest.find((d) => d.id === id);
  if (!doc) {
    console.error(`unknown doc ${id}`);
    continue;
  }
  const tmp = `work/shelton/text/_reocr_${id}`;
  mkdirSync(tmp, { recursive: true });
  execFileSync("pdftoppm", ["-r", "200", "-png", `work/shelton/raw/${id}.pdf`, `${tmp}/p`]);
  const pngs = readdirSync(tmp).filter((f) => /^p-\d+\.png$/.test(f)).sort();
  const out: string[] = new Array(pngs.length).fill("");
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.max(2, cpus().length - 1) }, async () => {
      while (next < pngs.length) {
        const i = next++;
        out[i] = await ocrPage(`${tmp}/${pngs[i]}`);
      }
    }),
  );
  const text = out.join("\f");
  writeFileSync(`work/shelton/text/${id}.txt`, text);
  rmSync(tmp, { recursive: true, force: true });
  doc.words = (text.match(/\S+/g) ?? []).length;
  doc.ocr = true;
  console.log(`${id}: ${pngs.length} pages, ${words(text)} real words, ${doc.words} tokens`);
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
