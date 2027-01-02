"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useI18n } from "@/components/lang-provider";
import { GAME_CATEGORIES, MAX_SCREENSHOTS } from "@/lib/config";
import { formatBytes } from "@/lib/format";

export type GameFormInitial = {
  slug: string;
  name: string;
  developer: string;
  type: string;
  category: string;
  shortDescription: string;
  description: string;
  whatsNew: string;
  version: string;
  packageName: string;
  published: boolean;
  iconUrl: string;
  screenshotUrls: string[];
  videoUrl: string | null;
  apkSize: number;
};

type Props = { mode: "create" } | { mode: "edit"; initial: GameFormInitial };

export function GameForm(props: Props) {
  const { dict, lang } = useI18n();
  const router = useRouter();
  const t = dict.upload;
  const initial = props.mode === "edit" ? props.initial : null;
  const isEdit = props.mode === "edit";

  const [name, setName] = useState(initial?.name ?? "");
  const [developer, setDeveloper] = useState(initial?.developer ?? "NUQTA Studio");
  const [type, setType] = useState(initial?.type ?? "game");
  const [category, setCategory] = useState(initial?.category ?? "casual");
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [whatsNew, setWhatsNew] = useState(initial?.whatsNew ?? "");
  const [version, setVersion] = useState(initial?.version ?? "1.0.0");
  const [packageName, setPackageName] = useState(initial?.packageName ?? "");
  const [published, setPublished] = useState(initial?.published ?? true);
  const [removeVideo, setRemoveVideo] = useState(false);

  const [apk, setApk] = useState<File | null>(null);
  const [icon, setIcon] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [shots, setShots] = useState<File[]>([]);

  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const iconPreview = useMemo(() => (icon ? URL.createObjectURL(icon) : null), [icon]);
  const shotPreviews = useMemo(() => shots.map((s) => URL.createObjectURL(s)), [shots]);

  const onShots = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_SCREENSHOTS);
    setShots(files);
    if ((e.target.files?.length ?? 0) > MAX_SCREENSHOTS) setError("SCREENSHOTS_TOO_MANY");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!isEdit && (!apk || !icon || shots.length < 1)) {
      setError(!apk ? "APK_REQUIRED" : !icon ? "ICON_REQUIRED" : "SCREENSHOTS_REQUIRED");
      return;
    }

    const fd = new FormData();
    fd.set("name", name);
    fd.set("developer", developer);
    fd.set("type", type);
    fd.set("category", category);
    fd.set("shortDescription", shortDescription);
    fd.set("description", description);
    fd.set("whatsNew", whatsNew);
    fd.set("version", version);
    fd.set("packageName", packageName);
    if (isEdit) {
      fd.set("published", published ? "1" : "0");
      fd.set("removeVideo", removeVideo ? "1" : "0");
    }
    if (apk) fd.set("apk", apk);
    if (icon) fd.set("icon", icon);
    if (video) fd.set("video", video);
    for (const s of shots) fd.append("screenshots", s);

    const xhr = new XMLHttpRequest();
    xhr.open(isEdit ? "PATCH" : "POST", isEdit ? `/api/games/${initial!.slug}` : "/api/games");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onerror = () => {
      setProgress(null);
      setError("NETWORK");
    };
    xhr.onload = () => {
      setProgress(null);
      let body: { slug?: string; error?: string } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        setSuccess(true);
        const slug = body.slug ?? initial?.slug;
        setTimeout(() => router.push(slug ? `/games/${slug}` : "/"), 600);
      } else {
        setError(body.error ?? "UNKNOWN");
      }
    };
    setProgress(0);
    xhr.send(fd);
  };

  const errMsg = error ? dict.errors[error] ?? dict.errors.UNKNOWN : null;
  const inputCls =
    "w-full rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none";
  const labelCls = "mb-1.5 block text-sm font-semibold text-zinc-300";
  const fileCls =
    "block w-full cursor-pointer rounded-xl border border-dashed border-white/20 bg-zinc-900/60 px-4 py-4 text-sm text-zinc-400 file:me-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-bold file:text-black hover:border-white/40";

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={labelCls}>{t.name} *</label>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
        </div>
        <div>
          <label className={labelCls}>{t.developer}</label>
          <input className={inputCls} value={developer} onChange={(e) => setDeveloper(e.target.value)} maxLength={60} />
        </div>
        <div>
          <label className={labelCls}>{t.version}</label>
          <input className={inputCls} value={version} onChange={(e) => setVersion(e.target.value)} maxLength={20} dir="ltr" />
        </div>
        <div>
          <label className={labelCls}>{t.type}</label>
          <select className={inputCls} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="game">{t.typeGame}</option>
            <option value="app">{t.typeApp}</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>{t.category}</label>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {GAME_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {dict.categories[c]}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>{t.packageName}</label>
          <input className={inputCls} value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="com.nuqta.mygame" dir="ltr" maxLength={120} />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>{t.shortDescription} *</label>
          <input className={inputCls} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} maxLength={120} required />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>{t.description} *</label>
          <textarea className={`${inputCls} min-h-36`} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={4000} required />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>{t.whatsNew}</label>
          <textarea className={`${inputCls} min-h-20`} value={whatsNew} onChange={(e) => setWhatsNew(e.target.value)} maxLength={1000} />
        </div>
      </div>

      <div className="space-y-5 rounded-3xl border border-white/10 bg-zinc-950 p-5">
        <div>
          <label className={labelCls}>{t.apk} {!isEdit && "*"}</label>
          <input type="file" accept=".apk,application/vnd.android.package-archive" className={fileCls} onChange={(e) => setApk(e.target.files?.[0] ?? null)} />
          <p className="mt-1.5 text-xs text-zinc-500">{isEdit ? t.replaceHint : t.apkHint}{apk && ` · ${formatBytes(apk.size, lang)}`}</p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[22px] bg-zinc-800 ring-1 ring-white/10">
            {(iconPreview || initial?.iconUrl) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={iconPreview ?? initial!.iconUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="flex-1">
            <label className={labelCls}>{t.icon} {!isEdit && "*"}</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" className={fileCls} onChange={(e) => setIcon(e.target.files?.[0] ?? null)} />
            <p className="mt-1.5 text-xs text-zinc-500">{isEdit ? t.replaceHint : t.iconHint}</p>
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.screenshots} {!isEdit && "*"}</label>
          <input type="file" multiple accept="image/png,image/jpeg,image/webp" className={fileCls} onChange={onShots} />
          <p className="mt-1.5 text-xs text-zinc-500">
            {t.screenshotsHint} · {shots.length} {t.selected}
          </p>
          {(shotPreviews.length > 0 || (isEdit && initial?.screenshotUrls.length)) && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
              {(shotPreviews.length ? shotPreviews : initial!.screenshotUrls).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="h-36 w-auto shrink-0 rounded-xl ring-1 ring-white/10" />
              ))}
            </div>
          )}
        </div>

        <div>
          <label className={labelCls}>{t.video}</label>
          <input type="file" accept="video/mp4,video/webm,video/quicktime" className={fileCls} onChange={(e) => setVideo(e.target.files?.[0] ?? null)} />
          <p className="mt-1.5 text-xs text-zinc-500">{t.videoHint}</p>
          {isEdit && initial?.videoUrl && (
            <label className="mt-2 flex items-center gap-2 text-sm text-zinc-300">
              <input type="checkbox" checked={removeVideo} onChange={(e) => setRemoveVideo(e.target.checked)} />
              {t.removeVideo}
            </label>
          )}
        </div>

        {isEdit && (
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            {t.published}
          </label>
        )}
      </div>

      {errMsg && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{errMsg}</p>}
      {success && <p className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{t.uploadDone}</p>}

      {progress !== null && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-zinc-300">
            <span>{t.uploading}</span>
            <span className="tabular-nums" dir="ltr">{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-white transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={progress !== null}
        className="h-12 w-full rounded-full bg-white text-base font-bold text-black transition hover:bg-zinc-200 disabled:opacity-60"
      >
        {isEdit ? t.saveChanges : t.submit}
      </button>
    </form>
  );
}
