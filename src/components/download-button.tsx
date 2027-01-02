"use client";

import { useState } from "react";
import { useI18n } from "@/components/lang-provider";
import { formatBytes } from "@/lib/format";
import {
  removeDownload,
  saveFinishedApk,
  startDownload,
  useDownload,
  type GameInfo,
} from "@/lib/downloader";

export function DownloadButton({ game }: { game: GameInfo }) {
  const { dict, lang } = useI18n();
  const meta = useDownload(game.slug);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const t = dict.game;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch {
      setMessage(dict.errors.UNKNOWN);
    } finally {
      setBusy(false);
    }
  };

  const sizeText = formatBytes(game.apkSize, lang);

  // Not downloaded yet
  if (!meta) {
    return (
      <div className="flex flex-col items-stretch gap-2 sm:items-start">
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => startDownload(game))}
          className="inline-flex h-11 min-w-[180px] items-center justify-center gap-2 rounded-full bg-white px-8 text-[15px] font-bold text-black shadow-[0_0_24px_rgba(255,255,255,0.18)] transition hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v11" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 20h14" />
          </svg>
          {t.downloadStart} · {sizeText}
        </button>
        {message && <p className="text-xs text-red-400">{message}</p>}
      </div>
    );
  }

  // Finished: ready to install
  if (meta.status === "done") {
    return (
      <div className="flex flex-col items-stretch gap-2 sm:items-start">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => saveFinishedApk(game.slug))}
            className="inline-flex h-11 min-w-[180px] items-center justify-center rounded-full bg-emerald-500 px-8 text-[15px] font-bold text-black transition hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-60"
          >
            {t.install}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => removeDownload(game.slug))}
            className="h-11 rounded-full border border-white/20 px-5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60"
          >
            {t.removeFromDevice}
          </button>
        </div>
        <p className="text-xs text-zinc-400">{t.installHint}</p>
      </div>
    );
  }

  // In progress / waiting / error
  const percent = meta.total > 0 ? Math.min(100, Math.floor((meta.received / meta.total) * 100)) : 0;
  const statusLabel =
    meta.status === "waiting"
      ? t.waiting
      : meta.status === "error"
        ? t.error
        : meta.status === "queued"
          ? t.queued
          : `${t.downloading} ${percent}%`;

  return (
    <div className="w-full max-w-md space-y-2.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className={meta.status === "downloading" ? "font-semibold text-white" : "font-semibold text-amber-300"}>
          {statusLabel}
        </span>
        <span className="tabular-nums text-zinc-400" dir="ltr">
          {formatBytes(meta.received, lang)} {t.of} {formatBytes(meta.total, lang)}
        </span>
      </div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            meta.status === "waiting" || meta.status === "error" ? "bg-amber-400" : "bg-white"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs tabular-nums text-zinc-400" dir="ltr">{percent}%</span>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => removeDownload(game.slug))}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-60"
        >
          {t.cancel}
        </button>
      </div>
    </div>
  );
}
