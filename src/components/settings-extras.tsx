"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/lang-provider";

export function LangSwitch() {
  const { lang, setLang, dict } = useI18n();
  const options = [
    { code: "ar" as const, label: dict.settings.arabic },
    { code: "en" as const, label: dict.settings.english },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white/5 p-1.5">
      {options.map((o) => (
        <button
          key={o.code}
          type="button"
          onClick={() => setLang(o.code)}
          aria-pressed={lang === o.code}
          className={`rounded-xl py-2.5 text-sm font-bold transition ${
            lang === o.code ? "bg-white text-black" : "text-zinc-300 hover:bg-white/10"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Admin only: publish a new build of the NUQTA STORE Android app. */
export function StoreUpdateForm() {
  const { dict } = useI18n();
  const router = useRouter();
  const t = dict.upload;
  const [apk, setApk] = useState<File | null>(null);
  const [versionCode, setVersionCode] = useState("");
  const [versionName, setVersionName] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!apk) {
      setMessage({ ok: false, text: dict.errors.APK_REQUIRED_STORE });
      return;
    }
    setBusy(true);
    setMessage(null);
    const fd = new FormData();
    fd.set("apk", apk);
    fd.set("versionCode", versionCode);
    fd.set("versionName", versionName);
    fd.set("notes", notes);
    try {
      const res = await fetch("/api/app/version", { method: "POST", body: fd });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        setMessage({ ok: true, text: dict.upload.storeDone });
        router.refresh();
      } else {
        setMessage({ ok: false, text: dict.errors[body.error ?? "UNKNOWN"] ?? dict.errors.UNKNOWN });
      }
    } catch {
      setMessage({ ok: false, text: dict.errors.NETWORK });
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none";

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="text-xl font-bold text-white">{t.storeTitle}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-zinc-300">{t.storeVersionCode}</label>
          <input className={inputCls} inputMode="numeric" value={versionCode} onChange={(e) => setVersionCode(e.target.value)} required dir="ltr" />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-zinc-300">{t.storeVersionName}</label>
          <input className={inputCls} value={versionName} onChange={(e) => setVersionName(e.target.value)} dir="ltr" />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-semibold text-zinc-300">{t.storeApk} *</label>
          <input
            type="file"
            accept=".apk,application/vnd.android.package-archive"
            onChange={(e) => setApk(e.target.files?.[0] ?? null)}
            className="block w-full rounded-xl border border-dashed border-white/20 bg-zinc-900/60 px-4 py-4 text-sm text-zinc-400 file:me-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:font-bold file:text-black"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-semibold text-zinc-300">{t.storeNotes}</label>
          <textarea className={`${inputCls} min-h-20`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
        </div>
      </div>
      {message && (
        <p className={`rounded-xl px-4 py-3 text-sm ${message.ok ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={busy} className="h-11 rounded-full bg-white px-8 text-sm font-bold text-black disabled:opacity-60">
        {t.submit}
      </button>
    </form>
  );
}
