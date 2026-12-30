"use client";

import { usePathname, useRouter } from "next/navigation";

import { CHOSEN_COOKIE } from "@/modules/i18n/chosen";

import { useApp, useT } from "./app-data";
import Link from "./link";

/** Keeps the language picked: every address opened after this one shows in it (see proxy.ts). */
export const keepLanguage = (code: string) => {
  document.cookie = `${CHOSEN_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
};

/** The language button of every header: the same page in the other language, its question mark part kept. */
export function LangSwitch({ className = "nb-hd-lang nb-tr-press" }: { className?: string }) {
  const { locale, locales } = useApp();
  const t = useT();
  const router = useRouter();
  const rest = usePathname().slice(locale.code.length + 1);
  return locales
    .filter((l) => l.code !== locale.code)
    .map((l) => (
      <Link
        key={l.code}
        href={`/${l.code}${rest}`}
        hrefLang={l.code}
        className={`${className} nb-lang`}
        aria-label={t("lang.switchTo", { name: l.name })}
        title={l.name}
        onClick={(e) => {
          keepLanguage(l.code);
          if (e.metaKey || e.ctrlKey || e.shiftKey || !window.location.search) return;
          e.preventDefault();
          router.push(`/${l.code}${rest}${window.location.search}`);
        }}
      >
        <span lang={l.code} aria-hidden="true">
          {l.name}
        </span>
        <b aria-hidden="true">{l.code.toUpperCase()}</b>
      </Link>
    ));
}
