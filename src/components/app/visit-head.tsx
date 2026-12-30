"use client";

import Link from "@/components/app/link";
import { useApp } from "@/components/app/app-data";
import { tokenVar } from "@/components/book/word";

import { Brand } from "./header";

/**
 * The light header of the pages opened without the book's own bar (the front page, a homework's link): the book's
 * colours, its name, the other languages (`path`: this page's address after the language), and what the page adds.
 */
export function VisitHead({
  home,
  path = "",
  start,
  children,
}: {
  /** Where the book's name leads. */
  home: string;
  path?: string;
  start?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { locale, locales } = useApp();
  return (
    <header className="nb-visit-head">
      <span className="nb-visit-strip" aria-hidden="true">
        {["magenta", "red", "teal", "blue"].map((c) => (
          <i key={c} style={{ background: tokenVar(`color.${c}`) }} />
        ))}
      </span>
      <div className="nb-visit-bar">
        <Brand href={home} />
        {start}
        {locales
          .filter((l) => l.code !== locale.code)
          .map((l) => (
            <Link key={l.code} href={`/${l.code}${path}`} lang={l.code} hrefLang={l.code} className="nb-visit-link">
              {l.name}
            </Link>
          ))}
        {children}
      </div>
    </header>
  );
}
