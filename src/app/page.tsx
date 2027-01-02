import Link from "next/link";
import { cookies } from "next/headers";
import { GameCardTile, GameTile } from "@/components/game-card";
import { GAME_CATEGORIES, LANG_COOKIE } from "@/lib/config";
import { getSessionUser } from "@/lib/session";
import { getDict, parseLang } from "@/lib/i18n";
import { listGames, SORT_OPTIONS, TYPE_OPTIONS, type SortOption, type TypeOption } from "@/lib/queries";

export const dynamic = "force-dynamic";

type SP = { q?: string; type?: string; category?: string; sort?: string };

export default async function HomePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const dict = getDict(lang);
  const user = await getSessionUser();

  const q = (sp.q ?? "").trim();
  const sort: SortOption = (SORT_OPTIONS as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as SortOption) : "popular";
  const type: TypeOption = (TYPE_OPTIONS as readonly string[]).includes(sp.type ?? "") ? (sp.type as TypeOption) : "all";
  const category = (GAME_CATEGORIES as readonly string[]).includes(sp.category ?? "") ? sp.category : undefined;
  const filtered = Boolean(q || category || type !== "all" || sp.sort);

  const list = await listGames({ q, type, category, sort, limit: filtered ? 200 : 60 });

  const href = (o: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged: SP = { q, type, category, sort: sp.sort, ...o };
    for (const [k, v] of Object.entries(merged)) {
      if (v && !(k === "type" && v === "all")) p.set(k, v);
    }
    const s = p.toString();
    return s ? `/?${s}` : "/";
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
      active ? "bg-white text-black" : "bg-white/10 text-zinc-200 hover:bg-white/20"
    }`;

  const typeLabels: Record<TypeOption, string> = { all: dict.home.all, game: dict.home.games, app: dict.home.apps };
  const sortLabels: Record<SortOption, string> = {
    popular: dict.home.popular,
    least: dict.home.least,
    rating: dict.home.rating,
    newest: dict.home.newest,
    name: dict.home.name,
  };

  const featured = !filtered ? list[0] : undefined;
  const topCharts = !filtered ? list.slice(0, 10) : [];
  const newest = !filtered ? [...list].sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 10) : [];

  return (
    <div className="space-y-9">
      {/* Filters */}
      <section className="space-y-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {TYPE_OPTIONS.map((t) => (
            <Link key={t} href={href({ type: t })} className={chip(type === t)}>
              {typeLabels[t]}
            </Link>
          ))}
          {user?.isAdmin && (
            <Link href="/upload" className="shrink-0 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold text-white">
              + {dict.home.addGame}
            </Link>
          )}
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {(SORT_OPTIONS as readonly SortOption[]).map((s) => (
            <Link key={s} href={href({ sort: s })} className={chip(sp.sort === s || (!sp.sort && s === "popular"))}>
              {sortLabels[s]}
            </Link>
          ))}
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {GAME_CATEGORIES.map((c) => (
            <Link key={c} href={href({ category: category === c ? undefined : c })} className={chip(category === c)}>
              {dict.categories[c]}
            </Link>
          ))}
        </div>
      </section>

      {/* Hero */}
      {featured && (
        <Link
          href={`/games/${featured.slug}`}
          className="group relative block overflow-hidden rounded-[32px] bg-zinc-900 ring-1 ring-white/10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={featured.screenshotUrls[0] ?? featured.iconUrl}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-md transition duration-700 group-hover:scale-125"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
          <div className="relative flex min-h-[260px] flex-col justify-end gap-4 p-6 sm:min-h-[320px] sm:flex-row sm:items-end sm:p-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featured.iconUrl} alt="" className="h-24 w-24 rounded-[26px] object-cover ring-1 ring-white/20 sm:h-32 sm:w-32" />
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-300">{dict.home.featured}</p>
              <h2 className="mt-1 text-3xl font-extrabold text-white sm:text-5xl">{featured.name}</h2>
              <p className="mt-2 line-clamp-2 max-w-xl text-sm text-zinc-300">{featured.shortDescription}</p>
              <span className="mt-4 inline-flex rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black">
                {dict.home.install}
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* Top charts */}
      {topCharts.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">{dict.home.topCharts}</h2>
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
            {topCharts.map((g) => (
              <GameTile key={g.id} game={g} dict={dict} lang={lang} />
            ))}
          </div>
        </section>
      )}

      {/* New releases */}
      {newest.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">{dict.home.newReleases}</h2>
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
            {newest.map((g) => (
              <GameTile key={g.id} game={g} dict={dict} lang={lang} />
            ))}
          </div>
        </section>
      )}

      {/* Results grid */}
      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-white">
            {q ? `${dict.home.resultsFor} “${q}”` : dict.home.allItems}
          </h2>
          <span className="text-sm text-zinc-500">
            {list.length} {dict.home.results}
          </span>
        </div>

        {list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center">
            <p className="text-zinc-400">{dict.home.empty}</p>
            {filtered && (
              <Link href="/" className="mt-4 inline-flex rounded-full bg-white px-5 py-2 text-sm font-bold text-black">
                {dict.home.clearFilters}
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-1 md:grid-cols-2 lg:grid-cols-3">
            {list.map((g) => (
              <GameCardTile key={g.id} game={g} dict={dict} lang={lang} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
