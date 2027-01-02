import "server-only";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { STORAGE_DIR } from "@/lib/config";

const MIME_BY_EXT: Record<string, string> = {
  ".apk": "application/vnd.android.package-archive",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".json": "application/json",
};

export function mimeFor(file: string): string {
  return MIME_BY_EXT[path.extname(file).toLowerCase()] ?? "application/octet-stream";
}

/** Resolve a storage-relative path, refusing anything that escapes STORAGE_DIR. */
export function resolveStoragePath(relativePath: string): string | null {
  const normalized = path.normalize(relativePath).replace(/^([/\\])+/, "");
  if (!normalized || normalized.startsWith("..") || path.isAbsolute(normalized)) return null;
  const full = path.resolve(STORAGE_DIR, normalized);
  if (full !== STORAGE_DIR && !full.startsWith(STORAGE_DIR + path.sep)) return null;
  return full;
}

/** Stream a web File to disk without loading it all into memory. */
export async function saveFile(file: File, relativePath: string): Promise<number> {
  const full = resolveStoragePath(relativePath);
  if (!full) throw new Error("Invalid storage path");
  await fs.promises.mkdir(path.dirname(full), { recursive: true });
  const tmp = `${full}.${process.pid}.${Date.now()}.tmp`;
  const source = Readable.fromWeb(file.stream() as unknown as import("node:stream/web").ReadableStream);
  await pipeline(source, fs.createWriteStream(tmp));
  await fs.promises.rename(tmp, full);
  const stat = await fs.promises.stat(full);
  return stat.size;
}

export async function deleteStorageFile(relativePath: string | null | undefined): Promise<void> {
  if (!relativePath) return;
  const full = resolveStoragePath(relativePath);
  if (!full) return;
  await fs.promises.rm(full, { force: true });
}

export async function deleteStorageDir(relativeDir: string): Promise<void> {
  const full = resolveStoragePath(relativeDir);
  if (!full) return;
  await fs.promises.rm(full, { recursive: true, force: true });
}

export function extOf(file: File): string {
  return path.extname(file.name).toLowerCase();
}
