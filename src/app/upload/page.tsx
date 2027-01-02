import Link from "next/link";
import { cookies } from "next/headers";
import { GameForm } from "@/components/game-form";
import { StoreUpdateForm } from "@/components/settings-extras";
import { LANG_COOKIE } from "@/lib/config";
import { getDict, parseLang } from "@/lib/i18n";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const dict = getDict(lang);
  const user = await getSessionUser();

  if (!user) {
    return <Gate message={dict.upload.signInFirst} dict={dict} />;
  }
  if (!user.isAdmin) {
    return <Gate message={dict.upload.notAdmin} dict={dict} />;
  }

  return (
    <div className="space-y-10">
      <header className="mx-auto max-w-3xl space-y-2">
        <h1 className="text-3xl font-extrabold text-white">{dict.upload.title}</h1>
        <p className="text-sm text-zinc-400">{dict.upload.subtitle}</p>
      </header>
      <GameForm mode="create" />
      <div className="mx-auto max-w-3xl border-t border-white/10 pt-10">
        <StoreUpdateForm />
      </div>
    </div>
  );
}

function Gate({ message, dict }: { message: string; dict: ReturnType<typeof getDict> }) {
  return (
    <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-zinc-950 p-8 text-center ring-1 ring-white/10">
      <p className="text-zinc-300">{message}</p>
      <Link href="/settings" className="inline-flex rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black">
        {dict.upload.goSettings}
      </Link>
    </div>
  );
}
