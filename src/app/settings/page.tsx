import Link from "next/link";
import { cookies } from "next/headers";
import { LangSwitch } from "@/components/settings-extras";
import { DISCORD_URL, LANG_COOKIE } from "@/lib/config";
import { getDict, parseLang } from "@/lib/i18n";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const AUTH_MESSAGES: Record<string, string> = {
  ok: "authOk",
  failed: "authFailed",
  invalid_state: "authState",
  unverified_account: "authUnverified",
  token_failed: "authToken",
  not_configured: "notConfigured",
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const sp = await searchParams;
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const dict = getDict(lang);
  const t = dict.settings;
  const user = await getSessionUser();
  const configured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  const authKey = sp.auth && AUTH_MESSAGES[sp.auth];
  const authText = authKey ? (t as Record<string, string>)[authKey] : null;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-3xl font-extrabold text-white">{t.title}</h1>

      {authText && (
        <p className={`rounded-xl px-4 py-3 text-sm ${sp.auth === "ok" ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-200"}`}>
          {authText}
        </p>
      )}

      {/* Account */}
      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{t.account}</h2>
        <div className="rounded-3xl bg-zinc-950 p-6 ring-1 ring-white/10">
          {user ? (
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {user.picture ? (
                <img src={user.picture} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full bg-zinc-800" />
              ) : (
                <span className="grid h-16 w-16 place-items-center rounded-full bg-zinc-800 text-2xl font-bold">
                  {(user.name || user.email).charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold text-white">{user.name}</p>
                <p className="truncate text-sm text-zinc-400" dir="ltr">{user.email}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  {t.signedInAs}{user.isAdmin && <span className="ms-2 rounded-full bg-white px-2 py-0.5 font-bold text-black">{t.admin}</span>}
                </p>
              </div>
              <form action="/api/auth/logout" method="post">
                <button type="submit" className="rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10">
                  {t.signOut}
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-2 text-center">
              <p className="text-sm text-zinc-400">{t.notSignedIn} {t.chooseAccount}</p>
              {configured ? (
                <a href="/api/auth/google" className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-bold text-black shadow-lg transition hover:bg-zinc-200">
                  <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.5 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.4 28.8A14.5 14.5 0 0 1 9.5 24c0-1.7.3-3.3.9-4.8l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-4.2-13.6-9.9l-7.8 6C6.5 42.6 14.6 48 24 48z" /></svg>
                  {t.signIn}
                </a>
              ) : (
                <p className="rounded-xl bg-amber-500/10 px-4 py-3 text-xs leading-5 text-amber-200">{t.notConfigured}</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Admin */}
      {user?.isAdmin && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{t.adminTools}</h2>
          <Link href="/upload" className="flex items-center justify-between rounded-3xl bg-zinc-950 p-5 ring-1 ring-white/10 transition hover:bg-zinc-900">
            <span className="font-semibold text-white">{t.addGame}</span>
            <span className="text-zinc-500">{lang === "ar" ? "←" : "→"}</span>
          </Link>
        </section>
      )}

      {/* Preferences */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{t.language}</h2>
        <LangSwitch />
      </section>

      {/* Community */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">NUQTA</h2>
        <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-3xl bg-[#5865F2] p-5 text-white transition hover:brightness-110">
          <span>
            <span className="block font-bold">{t.discord}</span>
            <span className="text-sm text-white/80">{t.discordDesc}</span>
          </span>
          <span>→</span>
        </a>
      </section>

      {/* About */}
      <section className="space-y-2 rounded-3xl bg-zinc-950 p-6 ring-1 ring-white/10">
        <h2 className="font-bold text-white">{t.about}</h2>
        <p className="text-sm leading-6 text-zinc-400">{t.aboutDesc}</p>
        <p className="pt-2 text-xs text-zinc-600" dir="ltr">{t.version} 1.0.0 · NUQTA STORE</p>
      </section>
    </div>
  );
}
