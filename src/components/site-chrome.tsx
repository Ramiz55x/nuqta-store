"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/lang-provider";

function NavIcon({ name, active }: { name: "store" | "library" | "settings"; active: boolean }) {
  const stroke = active ? "#fff" : "#8e8e98";
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "store")
    return (
      <svg {...common}>
        <path d="M4 7h16l-1.5 12.5a2 2 0 0 1-2 1.5h-9a2 2 0 0 1-2-1.5L4 7Z" />
        <path d="M9 7V5a3 3 0 0 1 6 0v2" />
      </svg>
    );
  if (name === "library")
    return (
      <svg {...common}>
        <rect x="4" y="4" width="7" height="7" rx="2" />
        <rect x="13" y="4" width="7" height="7" rx="2" />
        <rect x="4" y="13" width="7" height="7" rx="2" />
        <rect x="13" y="13" width="7" height="7" rx="2" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}

export function SiteHeader() {
  const { dict, lang, setLang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    router.push(`/?${sp.toString()}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Image src="/icons/icon-192.png" alt="" width={36} height={36} className="rounded-full" priority />
          <span className="hidden text-[15px] font-extrabold tracking-[0.18em] text-white sm:block">
            {dict.storeName}
          </span>
        </Link>

        <form onSubmit={onSearch} className="flex min-w-0 flex-1 items-center">
          <div className="flex w-full items-center gap-2 rounded-full bg-white/10 px-4 py-2 ring-1 ring-white/10 focus-within:ring-white/40">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9a9aa3" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={dict.search}
              aria-label={dict.search}
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </form>

        <button
          type="button"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          className="shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-black"
          aria-label="Change language"
        >
          {dict.langToggle}
        </button>
      </div>
      <span className="sr-only">{pathLabel(usePathname(), dict.storeName)}</span>
    </header>
  );
}

function pathLabel(_path: string, name: string) {
  return name;
}

export function BottomNav() {
  const { dict } = useI18n();
  const pathname = usePathname();
  const items = [
    { href: "/", key: "store" as const, label: dict.nav.store },
    { href: "/library", key: "library" as const, label: dict.nav.library },
    { href: "/settings", key: "settings" as const, label: dict.nav.settings },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link href={item.href} className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium">
                <NavIcon name={item.key} active={active} />
                <span className={active ? "text-white" : "text-zinc-500"}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
