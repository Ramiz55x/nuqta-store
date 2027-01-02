import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { GameForm } from "@/components/game-form";
import { LANG_COOKIE } from "@/lib/config";
import { getDict, parseLang } from "@/lib/i18n";
import { getGameBySlug } from "@/lib/queries";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditGamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const dict = getDict(lang);
  const user = await getSessionUser();

  if (!user?.isAdmin) {
    return (
      <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-zinc-950 p-8 text-center ring-1 ring-white/10">
        <p className="text-zinc-300">{user ? dict.upload.notAdmin : dict.upload.signInFirst}</p>
        <Link href="/settings" className="inline-flex rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black">
          {dict.upload.goSettings}
        </Link>
      </div>
    );
  }

  const game = await getGameBySlug(slug, true);
  if (!game) notFound();

  return (
    <div className="space-y-8">
      <header className="mx-auto max-w-3xl space-y-2">
        <Link href={`/games/${game.slug}`} className="text-sm text-zinc-400 hover:text-white">
          {lang === "ar" ? "→" : "←"} {game.name}
        </Link>
        <h1 className="text-3xl font-extrabold text-white">{dict.upload.editTitle}</h1>
      </header>
      <GameForm
        mode="edit"
        initial={{
          slug: game.slug,
          name: game.name,
          developer: game.developer,
          type: game.type,
          category: game.category,
          shortDescription: game.shortDescription,
          description: game.description,
          whatsNew: game.whatsNew,
          version: game.version,
          packageName: game.packageName,
          published: game.published,
          iconUrl: game.iconUrl,
          screenshotUrls: game.screenshotUrls,
          videoUrl: game.videoUrl,
          apkSize: game.apkSize,
        }}
      />
    </div>
  );
}
