"use client";

import { useEffect, useState } from "react";

/**
 * Resumable download manager (runs in the browser).
 *
 * - Bytes are streamed from the server and saved to IndexedDB in small parts.
 * - If the network drops, the download pauses, waits for the connection to
 *   come back, and resumes with an HTTP Range request from the exact byte
 *   where it stopped. Nothing is downloaded twice.
 * - Progress (bytes, percent, total size) is published to every subscriber.
 */

const DB_NAME = "nuqta-store";
const DB_VERSION = 1;
const PART_SIZE = 512 * 1024;
const APK_MIME = "application/vnd.android.package-archive";

export type DownloadStatus = "queued" | "downloading" | "waiting" | "error" | "done";

export type DownloadMeta = {
  slug: string;
  name: string;
  iconUrl: string;
  apkUrl: string;
  version: string;
  total: number;
  received: number;
  partCount: number;
  status: DownloadStatus;
  error?: string;
  countPending: boolean;
  startedAt: number;
  updatedAt: number;
};

export type GameInfo = {
  slug: string;
  name: string;
  iconUrl: string;
  apkUrl: string;
  version: string;
  apkSize: number;
};

type Part = { id: string; slug: string; index: number; blob: Blob };
type SavedFile = { slug: string; blob: Blob; size: number; savedAt: number };

type Runner = { abort: AbortController; cancelled: boolean; wake?: () => void };
const runners = new Map<string, Runner>();
const listeners = new Set<() => void>();

// ---------- IndexedDB helpers ----------

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const d = request.result;
        if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta", { keyPath: "slug" });
        if (!d.objectStoreNames.contains("parts")) {
          const s = d.createObjectStore("parts", { keyPath: "id" });
          s.createIndex("slug", "slug");
        }
        if (!d.objectStoreNames.contains("files")) d.createObjectStore("files", { keyPath: "slug" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

function reqToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });
}

async function getOne<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
  const tx = (await openDb()).transaction(store, "readonly");
  return reqToPromise<T | undefined>(tx.objectStore(store).get(key));
}

async function putOne(store: string, value: unknown): Promise<void> {
  const tx = (await openDb()).transaction(store, "readwrite");
  tx.objectStore(store).put(value);
  await txDone(tx);
}

async function deleteOne(store: string, key: IDBValidKey): Promise<void> {
  const tx = (await openDb()).transaction(store, "readwrite");
  tx.objectStore(store).delete(key);
  await txDone(tx);
}

async function getPartsOf(slug: string): Promise<Part[]> {
  const tx = (await openDb()).transaction("parts", "readonly");
  return reqToPromise<Part[]>(tx.objectStore("parts").index("slug").getAll(slug));
}

async function deletePartsOf(slug: string): Promise<void> {
  const parts = await getPartsOf(slug);
  if (parts.length === 0) return;
  const tx = (await openDb()).transaction("parts", "readwrite");
  const store = tx.objectStore("parts");
  for (const p of parts) store.delete(p.id);
  await txDone(tx);
}

// ---------- public state ----------

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function emit() {
  listeners.forEach((fn) => fn());
}

export async function listDownloads(): Promise<DownloadMeta[]> {
  const tx = (await openDb()).transaction("meta", "readonly");
  const all = await reqToPromise<DownloadMeta[]>(tx.objectStore("meta").getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getDownload(slug: string): Promise<DownloadMeta | null> {
  return (await getOne<DownloadMeta>("meta", slug)) ?? null;
}

async function patchMeta(slug: string, patch: Partial<DownloadMeta>): Promise<DownloadMeta | null> {
  const current = await getOne<DownloadMeta>("meta", slug);
  if (!current) return null;
  const next = { ...current, ...patch, updatedAt: Date.now() };
  await putOne("meta", next);
  emit();
  return next;
}

// ---------- transfer logic ----------

async function commitPart(meta: DownloadMeta, runner: Runner, chunks: Uint8Array[], size: number) {
  if (runner.cancelled || size === 0) return;
  const blob = new Blob(chunks as BlobPart[], { type: APK_MIME });
  const part: Part = { id: `${meta.slug}:${meta.partCount}`, slug: meta.slug, index: meta.partCount, blob };
  meta.partCount += 1;
  meta.received += blob.size;
  meta.updatedAt = Date.now();
  const tx = (await openDb()).transaction(["parts", "meta"], "readwrite");
  tx.objectStore("parts").put(part);
  tx.objectStore("meta").put({ ...meta });
  await txDone(tx);
  emit();
}

/** One HTTP attempt from the current byte offset. Returns true when the file is complete. */
async function transferOnce(meta: DownloadMeta, runner: Runner): Promise<boolean> {
  const offset = meta.received;
  const headers: Record<string, string> = offset > 0 ? { Range: `bytes=${offset}-` } : {};
  const res = await fetch(meta.apkUrl, {
    headers,
    signal: runner.abort.signal,
    cache: "no-store",
  });

  if (res.status === 416) {
    if (meta.total > 0 && meta.received >= meta.total) return true;
    await deletePartsOf(meta.slug);
    meta.received = 0;
    meta.partCount = 0;
    return false;
  }
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

  // Server ignored Range and sent the whole file: start over to avoid duplicate bytes.
  if (offset > 0 && res.status === 200) {
    await deletePartsOf(meta.slug);
    meta.received = 0;
    meta.partCount = 0;
  }

  const contentRange = res.headers.get("content-range");
  const rangeTotal = contentRange ? /\/(\d+)$/.exec(contentRange) : null;
  if (rangeTotal) {
    meta.total = Number(rangeTotal[1]);
  } else {
    const len = Number(res.headers.get("content-length") ?? 0);
    if (res.status === 200 && len > 0) meta.total = len;
  }
  meta.status = "downloading";
  meta.error = undefined;
  await putOne("meta", { ...meta, updatedAt: Date.now() });
  emit();

  const reader = res.body.getReader();
  let chunks: Uint8Array[] = [];
  let pending = 0;

  const flush = async () => {
    if (pending === 0) return;
    const toWrite = chunks;
    const size = pending;
    chunks = [];
    pending = 0;
    await commitPart(meta, runner, toWrite, size);
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (runner.cancelled) break;
      chunks.push(value);
      pending += value.byteLength;
      if (pending >= PART_SIZE) await flush();
    }
  } finally {
    // Persist whatever arrived before a failure so the next attempt continues from it.
    try {
      await flush();
    } catch {
      /* ignore: the next attempt will re-request these bytes */
    }
  }

  if (runner.cancelled) return false;
  const latest = await getOne<DownloadMeta>("meta", meta.slug);
  if (!latest) return false;
  meta.received = latest.received;
  meta.partCount = latest.partCount;
  return meta.total > 0 ? meta.received >= meta.total : true;
}

async function assembleFile(meta: DownloadMeta): Promise<void> {
  const parts = (await getPartsOf(meta.slug)).sort((a, b) => a.index - b.index);
  const blob = new Blob(
    parts.map((p) => p.blob),
    { type: APK_MIME },
  );
  const file: SavedFile = { slug: meta.slug, blob, size: blob.size, savedAt: Date.now() };
  await putOne("files", file);
  await deletePartsOf(meta.slug);
  await patchMeta(meta.slug, {
    status: "done",
    received: blob.size,
    total: blob.size,
    partCount: 0,
    error: undefined,
  });
  notifyComplete(meta.name);
}

function notifyComplete(name: string) {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const arabic = document.documentElement.lang === "ar";
      new Notification(name, {
        body: arabic ? "اكتمل التحميل وهو جاهز للتثبيت." : "Download complete and ready to install.",
        icon: "/icons/icon-192.png",
        tag: `nuqta-${name}`,
      });
    }
  } catch {
    /* notifications are optional */
  }
}

function waitForRetry(runner: Runner, failures: number): Promise<void> {
  return new Promise((resolve) => {
    const delay = Math.min(1000 * 2 ** Math.min(failures, 4), 15000);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("online", done);
      runner.wake = undefined;
      resolve();
    };
    // While offline we wait for the browser's "online" event (with a slow fallback poll).
    timer = setTimeout(done, navigator.onLine ? delay : 20000);
    window.addEventListener("online", done);
    runner.wake = done;
  });
}

async function runDownload(slug: string) {
  if (runners.has(slug) || typeof window === "undefined") return;
  const runner: Runner = { abort: new AbortController(), cancelled: false };
  runners.set(slug, runner);
  let failures = 0;

  try {
    while (!runner.cancelled) {
      const meta = await getOne<DownloadMeta>("meta", slug);
      if (!meta || meta.status === "done") break;

      if (meta.countPending && navigator.onLine) {
        try {
          const r = await fetch(`/api/games/${encodeURIComponent(slug)}/download`, { method: "POST" });
          if (r.ok) await patchMeta(slug, { countPending: false });
        } catch {
          /* retried on next attempt */
        }
      }

      try {
        const complete = await transferOnce({ ...meta }, runner);
        if (runner.cancelled) break;
        if (complete) {
          const latest = await getOne<DownloadMeta>("meta", slug);
          if (latest) await assembleFile(latest);
          break;
        }
        failures += 1;
      } catch (err) {
        if (runner.cancelled || (err instanceof DOMException && err.name === "AbortError")) break;
        failures += 1;
        await patchMeta(slug, {
          status: navigator.onLine ? "error" : "waiting",
          error: err instanceof Error ? err.message : String(err),
        });
      }

      if (runner.cancelled) break;
      await new Promise<void>((resolve) => void waitForRetry(runner, failures).then(resolve));
    }
  } finally {
    if (runners.get(slug) === runner) runners.delete(slug);
  }
}

// ---------- actions used by the UI ----------

export async function startDownload(game: GameInfo): Promise<void> {
  const existing = await getOne<DownloadMeta>("meta", game.slug);
  if (existing) {
    if (existing.status !== "done") await resumeDownload(game.slug);
    return;
  }
  const now = Date.now();
  const meta: DownloadMeta = {
    slug: game.slug,
    name: game.name,
    iconUrl: game.iconUrl,
    apkUrl: game.apkUrl,
    version: game.version,
    total: game.apkSize,
    received: 0,
    partCount: 0,
    status: "queued",
    countPending: true,
    startedAt: now,
    updatedAt: now,
  };
  await putOne("meta", meta);
  emit();
  void runDownload(game.slug);
}

export async function resumeDownload(slug: string): Promise<void> {
  const meta = await getOne<DownloadMeta>("meta", slug);
  if (!meta || meta.status === "done" || runners.has(slug)) return;
  await patchMeta(slug, { status: "queued" });
  void runDownload(slug);
}

export async function resumeAllDownloads(): Promise<void> {
  const all = await listDownloads();
  for (const d of all) if (d.status !== "done") void resumeDownload(d.slug);
}

/** Cancels an active download (or removes a finished one) and deletes its data. */
export async function removeDownload(slug: string): Promise<void> {
  const runner = runners.get(slug);
  if (runner) {
    runner.cancelled = true;
    runner.abort.abort();
    runner.wake?.();
  }
  await deletePartsOf(slug);
  await deleteOne("files", slug);
  await deleteOne("meta", slug);
  emit();
}

/** Hands the finished APK to the browser/OS so the user can install it. */
export async function saveFinishedApk(slug: string): Promise<boolean> {
  const file = await getOne<SavedFile>("files", slug);
  const meta = await getOne<DownloadMeta>("meta", slug);
  if (!file || !meta) return false;
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}.apk`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof Notification === "undefined") return "unsupported";
  if (Notification.permission === "default") return Notification.requestPermission();
  return Notification.permission;
}

// ---------- React hooks ----------

export function useDownloads(): DownloadMeta[] {
  const [list, setList] = useState<DownloadMeta[]>([]);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      listDownloads()
        .then((l) => alive && setList(l))
        .catch(() => undefined);
    };
    refresh();
    const unsubscribe = subscribe(refresh);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);
  return list;
}

export function useDownload(slug: string): DownloadMeta | null {
  const list = useDownloads();
  return list.find((d) => d.slug === slug) ?? null;
}
