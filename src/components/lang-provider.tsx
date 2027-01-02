"use client";

import { createContext, useCallback, useContext, useMemo, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getDict, type Dict, type Lang } from "@/lib/i18n";

type LangContextValue = {
  lang: Lang;
  dict: Dict;
  setLang: (lang: Lang) => void;
  isPending: boolean;
};

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const setLang = useCallback(
    (next: Lang) => {
      document.cookie = `nuqta_lang=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      startTransition(() => router.refresh());
    },
    [router],
  );

  const value = useMemo(
    () => ({ lang, dict: getDict(lang), setLang, isPending }),
    [lang, setLang, isPending],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useI18n(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useI18n must be used inside LangProvider");
  return ctx;
}
