import Link from "next/link";
import type { GameCard as GameCardData } from "@/lib/queries";
import { formatBytes, formatCount } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";

export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} width={size} height={size} viewBox="0 0 24 24" fill={value >= s - 0.25 ? "#facc15" : "#3f3f46"}>
          <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
        </svg>
      ))}
    </span>
  );
}

export function GameCardTile({ game, dict, lang }: { game: GameCardData; dict: Dict; lang: Lang }) {
  return (
    <Link href={`/games/${game.slug}`} className="group flex w-full min-w-0 items-center gap-3.5 rounded-2xl p-2 transition hover:bg-white/5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={game.iconUrl}
        alt=""
        loading="lazy"
        className="h-16 w-16 shrink-0 rounded-[18px] bg-zinc-800 object-cover ring-1 ring-white/10 transition group-hover:scale-[1.03]"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-white">{game.name}</p>
        <p className="truncate text-xs text-zinc-400">{game.developer}</p>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
          {game.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-zinc-300">
              {game.rating.toFixed(1)} <Stars value={game.rating} size={10} />
            </span>
          ) : (
            <span>—</span>
          )}
          <span>·</span>
          <span>{formatBytes(game.apkSize, lang)}</span>
        </div>
      </div>
    </Link>
  );
}

export function GameTile({ game, dict, lang }: { game: GameCardData; dict: Dict; lang: Lang }) {
  return (
    <Link href={`/games/${game.slug}`} className="group block w-[132px] shrink-0 sm:w-[150px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={game.iconUrl}
        alt=""
        loading="lazy"
        className="aspect-square w-full rounded-[26px] bg-zinc-800 object-cover ring-1 ring-white/10 transition group-hover:scale-[1.02]"
      />
      <p className="mt-2.5 truncate text-sm font-semibold text-white">{game.name}</p>
      <p className="truncate text-xs text-zinc-500">{dict.categories[game.category] ?? game.category}</p>
      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
        {game.ratingCount > 0 && (
          <>
            <span>{game.rating.toFixed(1)}</span>
            <Stars value={game.rating} size={9} />
            <span>·</span>
          </>
        )}
        <span>
          {formatCount(game.downloads, lang)} {dict.home.downloadsLabel}
        </span>
      </div>
    </Link>
  );
}
