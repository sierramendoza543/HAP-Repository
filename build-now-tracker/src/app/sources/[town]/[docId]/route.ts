import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { getDocuments } from "@/lib/data";

/**
 * Serves a collected source PDF from work/<town>/raw/. These files are not committed to git
 * (they are large public records); run `npm run collect:<town>` to download them. If a file is
 * missing (for example on the deployed site), the server fetches the same public record from the
 * town's own website and passes it through, so the viewer can still highlight the quote.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ town: string; docId: string }> }) {
  const { town, docId } = await params;
  if (!/^[a-z0-9-]+$/.test(town) || !/^[a-z0-9-]+$/.test(docId)) return new Response("Bad request", { status: 400 });
  const file = path.join(process.cwd(), "work", town, "raw", `${docId}.pdf`);
  if (existsSync(file)) {
    return new Response(new Uint8Array(readFileSync(file)), {
      headers: { "content-type": "application/pdf", "cache-control": "public, max-age=3600" },
    });
  }
  const doc = getDocuments(town).find((d) => d.id === docId);
  if (doc) {
    try {
      const u = new URL(doc.url);
      // Only fetch from the town's own site, never from an arbitrary address.
      if (u.protocol === "https:" && u.hostname.endsWith(".gov")) {
        const res = await fetch(u, { next: { revalidate: 86400 } });
        if (res.ok && (res.headers.get("content-type") ?? "").includes("pdf")) {
          return new Response(res.body, { headers: { "content-type": "application/pdf", "cache-control": "public, max-age=86400" } });
        }
      }
    } catch {
      // fall through to the redirect
    }
    return Response.redirect(doc.url, 302);
  }
  return new Response("Not found", { status: 404 });
}
