/**
 * Minimal .xlsx reader (no dependencies): unzip with node:zlib, parse the sheet XML.
 * Enough for flat data tables. Not a general spreadsheet library.
 */
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

function unzip(buf: Buffer): Map<string, Buffer> {
  // Find the End Of Central Directory record.
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a zip file");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map<string, Buffer>();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Bad central directory");
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const lhNameLen = buf.readUInt16LE(localOff + 26);
    const lhExtraLen = buf.readUInt16LE(localOff + 28);
    const start = localOff + 30 + lhNameLen + lhExtraLen;
    const raw = buf.subarray(start, start + csize);
    files.set(name, method === 0 ? raw : inflateRawSync(raw));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const decode = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

function colIndex(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + ch.charCodeAt(0) - 64;
  return n - 1;
}

export function colLetters(index: number): string {
  let s = "";
  let n = index + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export interface Sheet {
  name: string;
  /** rows[rowNumber - 1][colIndex]; row numbers match what the spreadsheet shows. */
  rows: string[][];
}

export function readXlsx(path: string): Sheet[] {
  const files = unzip(readFileSync(path));
  const text = (name: string) => files.get(name)?.toString("utf8") ?? "";

  const shared: string[] = [];
  for (const m of text("xl/sharedStrings.xml").matchAll(/<si>(.*?)<\/si>/gs)) {
    shared.push(decode([...m[1].matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join("")));
  }

  const wb = text("xl/workbook.xml");
  const rels = text("xl/_rels/workbook.xml.rels");
  const relTarget = new Map<string, string>();
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = m[0].match(/Id="([^"]+)"/)?.[1];
    const target = m[0].match(/Target="([^"]+)"/)?.[1];
    if (id && target) relTarget.set(id, target);
  }

  const sheets: Sheet[] = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = decode(m[0].match(/name="([^"]*)"/)?.[1] ?? "");
    const rid = m[0].match(/r:id="([^"]+)"/)?.[1] ?? "";
    let target = relTarget.get(rid) ?? "";
    target = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
    const xml = text(target);
    const rows: string[][] = [];
    for (const r of xml.matchAll(/<row\b[^>]*?\br="(\d+)"[^>]*?(?:\/>|>(.*?)<\/row>)/gs)) {
      const rowNo = Number(r[1]);
      const cells: string[] = [];
      for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
        const ref = c[1].match(/\br="([A-Z]+)\d+"/);
        if (!ref) continue;
        const type = c[1].match(/\bt="([^"]+)"/)?.[1];
        const v = c[2]?.match(/<v>(.*?)<\/v>/s)?.[1];
        let val = "";
        if (type === "s" && v !== undefined) val = shared[Number(v)] ?? "";
        else if (type === "inlineStr") val = decode([...(c[2] ?? "").matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((t) => t[1]).join(""));
        else if (v !== undefined) val = decode(v);
        cells[colIndex(ref[1])] = val;
      }
      rows[rowNo - 1] = cells;
    }
    sheets.push({ name, rows });
  }
  return sheets;
}
