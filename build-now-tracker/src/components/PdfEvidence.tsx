"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  pdfUrl: string;
  quote: string;
  page: number | null;
  scanned: boolean;
}

interface TextItem {
  str: string;
  transform: number[];
  width?: number;
}

/** Lowercase, strip whitespace and punctuation, remember where each kept character came from. */
function compact(s: string): { text: string; map: number[] } {
  const map: number[] = [];
  let text = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (/[^a-z0-9]/i.test(c)) continue;
    text += c.toLowerCase();
    map.push(i);
  }
  return { text, map };
}

function findInItems(items: TextItem[], quote: string): [number, number] | null {
  const needleFull = compact(quote).text;
  if (needleFull.length < 8) return null;
  let text = "";
  const spans: Array<{ start: number; end: number }> = [];
  for (const it of items) {
    const start = text.length;
    text += it.str + " ";
    spans.push({ start, end: start + it.str.length });
  }
  const hay = compact(text);
  for (const needle of [needleFull, needleFull.slice(0, 60), needleFull.slice(0, 30)]) {
    if (needle.length < 12) continue;
    const idx = hay.text.indexOf(needle);
    if (idx < 0) continue;
    const a = hay.map[idx];
    const b = hay.map[idx + needle.length - 1] + 1;
    let first = -1;
    let last = -1;
    spans.forEach((s, k) => {
      if (s.start < b && s.end > a) {
        if (first < 0) first = k;
        last = k;
      }
    });
    if (first >= 0) return [first, last];
  }
  return null;
}

export default function PdfEvidence({ pdfUrl, quote, page, scanned }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ status: "loading" | "highlighted" | "page-only" | "error"; page: number; count: number; message?: string }>({
    status: "loading",
    page: page ?? 1,
    count: 0,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const doc = await pdfjs.getDocument(pdfUrl).promise;
        if (cancelled) return;

        // Search the recorded page first, then the others (page numbers from OCR text can be off by one).
        const order = [page ?? 1, ...Array.from({ length: doc.numPages }, (_, i) => i + 1).filter((n) => n !== (page ?? 1))];
        let target = Math.min(Math.max(page ?? 1, 1), doc.numPages);
        let range: [number, number] | null = null;
        if (!scanned) {
          for (const n of order) {
            if (n > doc.numPages) continue;
            const pg = await doc.getPage(n);
            const items = (await pg.getTextContent()).items as unknown as TextItem[];
            const r = findInItems(items, quote);
            if (r) {
              target = n;
              range = r;
              break;
            }
          }
        }

        const pg = await doc.getPage(target);
        const base = pg.getViewport({ scale: 1 });
        const avail = (wrapRef.current?.clientWidth ?? 800) - 40;
        const viewport = pg.getViewport({ scale: Math.min(2, Math.max(0.5, avail / base.width)) });
        const canvas = canvasRef.current!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await pg.render({ canvasContext: canvas.getContext("2d")!, viewport, canvas }).promise;

        const layer = layerRef.current!;
        layer.innerHTML = "";
        layer.style.width = `${viewport.width}px`;
        layer.style.height = `${viewport.height}px`;
        const content = await pg.getTextContent();
        content.items.forEach((raw: unknown, i: number) => {
          const it = raw as TextItem;
          if (!it.str.trim()) return;
          const tx = pdfjs.Util.transform(viewport.transform, it.transform);
          const h = Math.hypot(tx[2], tx[3]);
          const span = document.createElement("span");
          span.textContent = it.str;
          Object.assign(span.style, { position: "absolute", left: `${tx[4]}px`, top: `${tx[5] - h}px`, fontSize: `${h}px`, lineHeight: "1", height: `${h * 1.05}px`, width: it.width ? `${it.width * viewport.scale}px` : "auto", overflow: "hidden", whiteSpace: "pre", color: "transparent" });
          if (range && i >= range[0] && i <= range[1]) {
            span.style.background = "rgba(255, 214, 0, 0.55)";
            span.dataset.hit = "1";
          }
          layer.appendChild(span);
        });
        if (cancelled) return;
        setState({
          status: range ? "highlighted" : "page-only",
          page: target,
          count: doc.numPages,
          message: range ? undefined : scanned ? "This file is a scan with no text layer, so the quote cannot be highlighted automatically. Compare the quote on the right with the page." : "The exact text was not found on this page. Compare the quote with the page.",
        });
        requestAnimationFrame(() => layer.querySelector("span[data-hit='1']")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      } catch (e) {
        console.error(e);
        if (!cancelled) setState({ status: "error", page: page ?? 1, count: 0, message: "The PDF could not be opened here. Use “Open original” instead." });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl, quote, page, scanned]);

  return (
    <div>
      <div className="vbar">
        {state.status === "loading" && "Opening the document and searching for the quote…"}
        {state.status === "highlighted" && <>Page {state.page} of {state.count} · quote highlighted</>}
        {state.status === "page-only" && <>Page {state.page} of {state.count} · <span style={{ color: "var(--amber)" }}>{state.message}</span></>}
        {state.status === "error" && <span style={{ color: "var(--red)" }}>{state.message}</span>}
      </div>
      <div className="viewer" style={{ overflow: "auto" }} ref={wrapRef}>
        <div style={{ position: "relative", display: "inline-block", background: "#fff", boxShadow: "0 1px 3px rgba(60,64,67,.3)" }}>
          <canvas ref={canvasRef} style={{ display: "block" }} />
          <div ref={layerRef} style={{ position: "absolute", inset: 0, transformOrigin: "0 0" }} />
        </div>
      </div>
    </div>
  );
}
