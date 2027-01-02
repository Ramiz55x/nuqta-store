"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/lang-provider";

export function ReviewForm({
  slug,
  initialRating,
  initialComment,
  hasReview,
}: {
  slug: string;
  initialRating: number;
  initialComment: string;
  hasReview: boolean;
}) {
  const { dict } = useI18n();
  const router = useRouter();
  const [rating, setRating] = useState(initialRating);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(initialComment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const t = dict.game;

  const submit = async () => {
    if (rating < 1) {
      setError("RATING_INVALID");
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/games/${encodeURIComponent(slug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "UNKNOWN");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("NETWORK");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5">
      <p className="mb-3 text-sm font-semibold text-zinc-200">{hasReview ? t.updateReview : t.writeReview}</p>
      <div className="mb-4 flex items-center gap-1" role="radiogroup" aria-label={t.yourRating}>
        {[1, 2, 3, 4, 5].map((star) => {
          const on = (hover || rating) >= star;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star}`}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(star)}
              className="p-0.5 transition active:scale-90"
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill={on ? "#facc15" : "none"} stroke={on ? "#facc15" : "#52525b"} strokeWidth="1.6" strokeLinejoin="round">
                <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
              </svg>
            </button>
          );
        })}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        placeholder={t.commentPlaceholder}
        className="min-h-24 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-white/40 focus:outline-none"
      />
      {error && <p className="mt-2 text-sm text-red-400">{dict.errors[error] ?? dict.errors.UNKNOWN}</p>}
      {saved && <p className="mt-2 text-sm text-emerald-400">✓</p>}
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-zinc-200 disabled:opacity-60"
        >
          {t.submitReview}
        </button>
      </div>
    </div>
  );
}

export function DeleteReviewButton({ id }: { id: number }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(dict.game.confirmDeleteReview)) return;
        setBusy(true);
        await fetch(`/api/reviews/${id}`, { method: "DELETE" });
        setBusy(false);
        router.refresh();
      }}
      className="text-xs font-semibold text-red-400 hover:underline disabled:opacity-60"
    >
      {dict.game.delete}
    </button>
  );
}

export function DeleteGameButton({ slug }: { slug: string }) {
  const { dict } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!window.confirm(dict.game.confirmDeleteGame)) return;
        setBusy(true);
        const res = await fetch(`/api/games/${encodeURIComponent(slug)}`, { method: "DELETE" });
        if (res.ok) router.push("/");
        else setBusy(false);
      }}
      className="rounded-full border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10 disabled:opacity-60"
    >
      {dict.game.deleteGame}
    </button>
  );
}
