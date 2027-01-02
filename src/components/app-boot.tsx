"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/lang-provider";
import { resumeAllDownloads } from "@/lib/downloader";

type VersionInfo = { versionCode: number; versionName: string; apkUrl: string | null; notes: string };

/**
 * Runs on every page:
 * 1) resumes unfinished downloads (after a reload, reconnect, or app reopen)
 * 2) if this store is the Android app, compares its build version with the
 *    latest published version and shows an update banner.
 */
export function AppBoot() {
  const { dict } = useI18n();
  const [update, setUpdate] = useState<VersionInfo | null>(null);

  useEffect(() => {
    void resumeAllDownloads();
    const onOnline = () => void resumeAllDownloads();
    window.addEventListener("online", onOnline);

    const match = /NuqtaStore\/(\d+)/.exec(navigator.userAgent);
    if (match) {
      const installedCode = Number(match[1]);
      fetch("/api/app/version", { cache: "no-store" })
        .then((r) => r.json() as Promise<VersionInfo>)
        .then((info) => {
          if (info.versionCode > installedCode && info.apkUrl) setUpdate(info);
        })
        .catch(() => undefined);
    }
    return () => window.removeEventListener("online", onOnline);
  }, []);

  if (!update) return null;
  return (
    <div className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-zinc-900 p-4 shadow-2xl ring-1 ring-white/15">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-white">{dict.update.title}</p>
        <p className="truncate text-xs text-zinc-400">
          {dict.update.body} {update.versionName && `(${update.versionName})`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setUpdate(null)}
        className="rounded-full px-3 py-2 text-xs font-semibold text-zinc-300"
      >
        {dict.update.later}
      </button>
      <a
        href={update.apkUrl ?? "#"}
        className="rounded-full bg-white px-4 py-2 text-xs font-bold text-black"
      >
        {dict.update.now}
      </a>
    </div>
  );
}
