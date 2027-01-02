import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { DownloadButton } from "@/components/download-button";
import { DeleteGameButton, DeleteReviewButton, ReviewForm } from "@/components/review-form";
import { Stars } from "@/components/game-card";
import { LANG_COOKIE } from "@/lib/config";
import { formatBytes, formatCount } from "@/lib/format";
import { getDict, parseLang } from "@/lib/i18n";
import { getRatingBreakdown, getGameBySlug, listReviews } from "@/lib/queries";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const dict = getDict(lang);
  const t = dict.game;
  const user = await getSessionUser();

  const game = await getGameBySlug(slug, user?.isAdmin ?? false);
  if (!game) notFound();

  const [reviews, breakdown] = await Promise.all([listReviews(game.id), getRatingBreakdown(game.id)]);
  const totalRatings = breakdown.reduce((a, b) => a + b, 0);
  const myReview = user ? reviews.find((r) => r.userEmail === user.email) : undefined;
  const dateFmt = (d: Date) =>
    d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { year: "numeric", month: "short", day: "numeric" });

  return (
    <article className="space-y-10">
      <Link href="/" className="inline-flex text-sm text-zinc-400 hover:text-white">
        {lang === "ar" ? "→" : "←"} {t.back}
      </Link>

      {/* Header */}
      <header className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:text-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={game.iconUrl} alt="" className="h-32 w-32 shrink-0 rounded-[30px] bg-zinc-800 object-cover shadow-[0_20px_50px_rgba(255,255,255,0.08)] ring-1 ring-white/15" />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">{game.name}</h1>
          <p className="text-sm font-semibold text-zinc-300">{game.developer}</p>
          <p className="text-xs uppercase tracking-wider text-zinc-500">
            {dict.categories[game.category] ?? game.category} · {game.type === "app" ? dict.upload.typeApp : dict.upload.typeGame}
            {game.published ? "" : ` · ${t.unpublished}`}
          </p>
          <p className="text-sm text-zinc-400">{game.shortDescription}</p>
          <div className="pt-3">
            <DownloadButton
              game={{
                slug: game.slug,
                name: game.name,
                iconUrl: game.iconUrl,
                apkUrl: game.apkUrl,
                version: game.version,
                apkSize: game.apkSize,
              }}
            />
          </div>
        </div>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: t.rating,
            value: game.ratingCount > 0 ? game.rating.toFixed(1) : "—",
            sub: <Stars value={game.rating} size={12} />,
          },
          { label: t.ratingCount, value: formatCount(game.ratingCount, lang), sub: null },
          { label: t.downloads, value: formatCount(game.downloads, lang), sub: null },
          { label: t.size, value: formatBytes(game.apkSize, lang), sub: <span className="text-[11px] text-zinc-500">{t.version} {game.version}</span> },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-zinc-950 p-4 ring-1 ring-white/10">
            <p className="text-xs text-zinc-500">{s.label}</p>
            <p className="mt-1 text-xl font-bold text-white tabular-nums" dir="ltr">{s.value}</p>
            {s.sub && <div className="mt-1">{s.sub}</div>}
          </div>
        ))}
      </section>

      {/* Screenshots */}
      {game.screenshotUrls.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">{t.screenshots}</h2>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {game.screenshotUrls.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="" loading="lazy" className="h-[300px] w-auto shrink-0 snap-start rounded-2xl bg-zinc-900 ring-1 ring-white/10 sm:h-[420px]" />
            ))}
          </div>
        </section>
      )}

      {/* Video */}
      {game.videoUrl && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">{t.video}</h2>
          <video src={game.videoUrl} controls preload="metadata" className="w-full max-w-3xl rounded-2xl bg-black ring-1 ring-white/10" />
        </section>
      )}

      {/* About */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white">{t.about}</h2>
        <p className="whitespace-pre-line text-[15px] leading-7 text-zinc-300">{game.description}</p>
        {game.whatsNew && (
          <div className="rounded-2xl bg-zinc-950 p-5 ring-1 ring-white/10">
            <p className="mb-2 font-bold text-white">{t.whatsNew}</p>
            <p className="whitespace-pre-line text-sm leading-6 text-zinc-300">{game.whatsNew}</p>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-zinc-500">{t.version}</dt><dd className="font-semibold text-white" dir="ltr">{game.version}</dd></div>
          <div><dt className="text-zinc-500">{t.updated}</dt><dd className="font-semibold text-white">{dateFmt(game.updatedAt)}</dd></div>
          <div><dt className="text-zinc-500">{t.developer}</dt><dd className="font-semibold text-white">{game.developer}</dd></div>
        </dl>
        {user?.isAdmin && (
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={`/games/${game.slug}/edit`} className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black">
              {t.edit}
            </Link>
            <DeleteGameButton slug={game.slug} />
          </div>
        )}
      </section>

      {/* Ratings & reviews */}
      <section className="space-y-6">
        <h2 className="text-xl font-bold text-white">{t.reviews}</h2>

        <div className="grid gap-6 rounded-3xl bg-zinc-950 p-6 ring-1 ring-white/10 sm:grid-cols-[180px_1fr]">
          <div className="text-center sm:text-start">
            <p className="text-5xl font-black text-white tabular-nums" dir="ltr">{game.ratingCount > 0 ? game.rating.toFixed(1) : "—"}</p>
            <div className="mt-2 flex justify-center sm:justify-start"><Stars value={game.rating} size={16} /></div>
            <p className="mt-2 text-sm text-zinc-500">{formatCount(totalRatings, lang)} {t.ratingsCount}</p>
          </div>
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = breakdown[star - 1];
              const pct = totalRatings ? Math.round((count / totalRatings) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs text-zinc-400">
                  <span className="w-3 tabular-nums" dir="ltr">{star}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-10 text-end tabular-nums" dir="ltr">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {user ? (
          <ReviewForm
            slug={game.slug}
            initialRating={myReview?.rating ?? 0}
            initialComment={myReview?.comment ?? ""}
            hasReview={Boolean(myReview)}
          />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/15 p-6 text-center">
            <p className="text-sm text-zinc-400">{t.signInToReview}</p>
            <Link href="/settings" className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black">
              {dict.settings.signIn}
            </Link>
          </div>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-zinc-500">{t.noReviews}</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {reviews.map((r) => (
              <li key={r.id} className="space-y-2 py-5">
                <div className="flex items-center gap-3">
                  {r.userPicture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.userPicture} alt="" className="h-9 w-9 rounded-full bg-zinc-800" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-zinc-800 text-sm font-bold">
                      {(r.userName || r.userEmail).charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {r.userName || r.userEmail}
                      {user?.email === r.userEmail && <span className="ms-2 text-xs text-zinc-500">({t.you})</span>}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <Stars value={r.rating} size={11} />
                      <span>{dateFmt(r.updatedAt)}</span>
                    </div>
                  </div>
                  {user && (user.email === r.userEmail || user.isAdmin) && <DeleteReviewButton id={r.id} />}
                </div>
                {r.comment && <p className="whitespace-pre-line text-sm leading-6 text-zinc-300">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
