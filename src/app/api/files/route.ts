import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { type NextRequest } from "next/server";
import { mimeFor, resolveStoragePath } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Serves stored files (APKs, icons, screenshots, videos) with HTTP Range support.
 * Usage: /api/files?p=games/<slug>/app.apk[&dl=1]
 * Range support is what makes resumable downloads possible: a client that lost
 * its connection can ask for "bytes=N-" and continue from where it stopped.
 */
export async function GET(req: NextRequest) {
  const relative = req.nextUrl.searchParams.get("p") ?? "";
  const full = resolveStoragePath(relative);
  if (!full) return new Response("Not found", { status: 404 });

  let size: number;
  try {
    const stat = await fs.promises.stat(full);
    if (!stat.isFile()) return new Response("Not found", { status: 404 });
    size = stat.size;
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const segments = relative.split("/");
  const contentType = mimeFor(full);
  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=300",
  };

  if (req.nextUrl.searchParams.get("dl") === "1") {
    const isApk = path.extname(full).toLowerCase() === ".apk";
    const name = isApk && segments[0] === "games" && segments[1] ? `${segments[1]}.apk` : path.basename(full);
    headers["Content-Disposition"] = `attachment; filename="${name.replace(/"/g, "")}"`;
  }

  const range = req.headers.get("range");
  let start = 0;
  let end = size - 1;
  let status = 200;

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (match[1] === "" && match[2] === "")) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    if (match[1] === "") {
      // Suffix range: last N bytes.
      const suffix = Number(match[2]);
      start = Math.max(0, size - suffix);
    } else {
      start = Number(match[1]);
      end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
    }
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }

  headers["Content-Length"] = String(end - start + 1);
  if (req.method === "HEAD") return new Response(null, { status, headers });

  const stream = Readable.toWeb(fs.createReadStream(full, { start, end })) as unknown as NodeWebReadableStream;
  return new Response(stream as unknown as BodyInit, { status, headers });
}
