import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import "./globals.css";
import { AppBoot } from "@/components/app-boot";
import { LangProvider } from "@/components/lang-provider";
import { BottomNav, SiteHeader } from "@/components/site-chrome";
import { DISCORD_URL, LANG_COOKIE } from "@/lib/config";
import { getDict, parseLang } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "NUQTA STORE",
  description: "Download every NUQTA Studio game and app.",
  applicationName: "NUQTA STORE",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const store = await cookies();
  const lang = parseLang(store.get(LANG_COOKIE)?.value);
  const dict = getDict(lang);

  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="dark">
      <body
        className="min-h-screen bg-black text-white antialiased pb-24 [font-family:'Segoe_UI',Tahoma,'Noto_Sans_Arabic',system-ui,sans-serif]"
      >
        <LangProvider lang={lang}>
          <Suspense fallback={null}>
            <SiteHeader />
          </Suspense>
          <main className="mx-auto min-h-[70vh] max-w-6xl px-4 pt-6 pb-10">{children}</main>
          <footer className="mx-auto max-w-6xl border-t border-white/10 px-4 py-8 text-center text-sm text-zinc-500">
            <p className="font-bold tracking-[0.18em] text-zinc-300">NUQTA STORE</p>
            <p className="mt-1">{dict.footer.rights}</p>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#5865F2] px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              {dict.footer.discord} · discord.gg/u8mPVXJzPY
            </a>
          </footer>
          <BottomNav />
          <AppBoot />
        </LangProvider>
      </body>
    </html>
  );
}
