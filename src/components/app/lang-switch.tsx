"use client";

import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

import { searchIn } from "@/modules/i18n/same-page";
import { CHOSEN_COOKIE } from "@/modules/i18n/chosen";

import { useApp, useT } from "./app-data";
import { Icon } from "@/components/book/icon";
import Link from "./link";

/** Keeps the language picked: every address opened after this one shows in it (see proxy.ts). */
export const keepLanguage = (code: string) => {
  document.cookie = `${CHOSEN_COOKIE}=${code}; path=/; max-age=31536000; samesite=lax`;
};

const still = () => () => {};

/** The language button of every header, light, with a globe so it is not read as a tab: the same page in the other language, its question mark part kept. */
export function LangSwitch({ className = "nb-hd-lang nb-tr-press" }: { className?: string }) {
  const { locale, locales } = useApp();
  const t = useT();
  const router = useRouter();
  const rest = usePathname().slice(locale.code.length + 1);
  // In the address itself too, for whoever opens it in a new tab; read again as it is pressed.
  const search = useSyncExternalStore(still, () => window.location.search, () => "");
  return locales
    .filter((l) => l.code !== locale.code)
    .map((l) => (
      <Link
        key={l.code}
        href={`/${l.code}${rest}${searchIn(search, locale.code, l.code)}`}
        hrefLang={l.code}
        className={`${className} nb-lang`}
        aria-label={t("lang.switchTo", { name: l.name })}
        title={l.name}
        onClick={(e) => {
          keepLanguage(l.code);
          if (e.metaKey || e.ctrlKey || e.shiftKey || !window.location.search) return;
          e.preventDefault();
          router.push(`/${l.code}${rest}${searchIn(window.location.search, locale.code, l.code)}`);
        }}
      >
        <Icon name="language" size={20} />
        <span lang={l.code} aria-hidden="true">
          {l.name}
        </span>
        <b aria-hidden="true">{l.code.toUpperCase()}</b>
      </Link>
    ));
}
