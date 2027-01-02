"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/components/lang-provider";
import { formatBytes } from "@/lib/format";
import {
  removeDownload,
  requestNotificationPermission,
  resumeAllDownloads,
  saveFinishedApk,
  useDownloads,
} from "@/lib/downloader";

export default function LibraryPage() {
  const { dict, lang } = useI18n();
  const downloads = useDownloads();
  const [notif, setNotif] = useState<string>(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );
  const t = dict.library;
  const g = dict.game;

  const active = downloads.filter((d) => d.status !== "done");
  const finished = downloads.filter((d) => d.status === "done");

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">{t.title}</h1>
          <p className="mt-1 text-sm text-zinc-400">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {active.length > 0 && (
            <button type="button" onClick={() => void resumeAllDownloads()} className="rounded-full bg-white px-4 py-2 text-xs font-bold text-black">
              {t.resumeAll}
            </button>
          )}
          {notif !== "granted" && notif !== "unsupported" && notif !== "denied" && (
            <button
              type="button"
              onClick={async () => setNotif(await requestNotificationPermission())}
              className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white"
            >
              {t.enableNotifications}
            </button>
          )}
        </div>
      </header>

      {downloads.length === 0 && (
        <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center">
          <p className="text-zinc-400">{t.empty}</p>
          <Link href="/" className="mt-4 inline-flex rounded-full bg-white px-5 py-2 text-sm font-bold text-black">
            {t.browse}
          </Link>
        </div>
      )}

      {active.length > 0 && (
        <section className="space-y-3">
          {active.map((d) => {
            const percent = d.total > 0 ? Math.min(100, Math.floor((d.received / d.total) * 100)) : 0;
            const label =
              d.status === "waiting" ? g.waiting : d.status === "error" ? g.error : d.status === "queued" ? g.queued : `${g.downloading} ${percent}%`;
            return (
              <div key={d.slug} className="rounded-2xl bg-zinc-950 p-4 ring-1 ring-white/10">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.iconUrl} alt="" className="h-12 w-12 rounded-2xl bg-zinc-800 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white">{d.name}</p>
                    <p className={`text-xs ${d.status === "downloading" ? "text-zinc-400" : "text-amber-300"}`}>{label}</p>
                  </div>
                  <button type="button" onClick={() => void removeDownload(d.slug)} className="rounded-full px-3 py-1.5 text-sm font-semibold text-red-400 hover:bg-red-500/10">
                    {g.cancel}
                  </button>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full ${d.status === "waiting" || d.status === "error" ? "bg-amber-400" : "bg-white"}`} style={{ width: `${percent}%` }} />
                </div>
                <p className="mt-2 text-xs tabular-nums text-zinc-500" dir="ltr">
                  {formatBytes(d.received, lang)} {g.of} {formatBytes(d.total, lang)} · {percent}%
                </p>
              </div>
            );
          })}
        </section>
      )}

      {finished.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{t.statusDone}</h2>
          {finished.map((d) => (
            <div key={d.slug} className="flex items-center gap-3 rounded-2xl bg-zinc-950 p-4 ring-1 ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.iconUrl} alt="" className="h-12 w-12 rounded-2xl bg-zinc-800 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{d.name}</p>
                <p className="text-xs text-zinc-500" dir="ltr">
                  {formatBytes(d.total, lang)} · v{d.version}
                </p>
              </div>
              <button type="button" onClick={() => void saveFinishedApk(d.slug)} className="rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-black">
                {g.install}
              </button>
              <button type="button" onClick={() => void removeDownload(d.slug)} className="rounded-full border border-white/20 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10">
                {g.removeFromDevice}
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
