"use client";

import Link from "@/components/app/link";
import { useT } from "@/components/app/app-data";
import { Icon } from "@/components/book/icon";

import credits from "../../../seed/credits.json";
import { CONTACT_ICON, type Contact } from "./contacts";

/**
 * The foot of the front page and of the book's index, one quiet line under a thin rule: the dedication, the team, and
 * how to reach us (`contact` in seed/credits.json). The dedication (ui_messages book.dua, editable in the admin texts)
 * is signed by the sheikh who first built the interactive pages; it is the same Arabic line in every language, and an
 * empty text hides it. A visitor also finds the games to try on the front page, and the guide, here.
 */
export function SiteFooter({ visitor = false }: { visitor?: boolean }) {
  const t = useT();
  const dua = t.has("book.dua") ? t("book.dua").trim() : "";
  return (
    <footer className="nb-foot">
      {dua && (
        <p className="nb-dua" dir="rtl" lang="ar">
          {dua} <span className="nb-dua-by">— {credits.duaBy}</span>
        </p>
      )}
      {visitor && (
        <Link href={t.href("#try")} className="nb-foot-team">
          {t("try.link")}
        </Link>
      )}
      {/* The light header leaves the guide out on a phone. */}
      {visitor && (
        <Link href={t.href("/guide")} className="nb-foot-team">
          {t("entry.guide")}
        </Link>
      )}
      <Link href={t.href("/credits")} className="nb-foot-team">
        {t("credits.title")}
      </Link>
      <ul className="nb-plain" aria-label={t("footer.contact")}>
        {(credits.contact as Contact[]).map((c) => (
          <li key={c.href}>
            <a
              href={c.href}
              className="nb-tr-press"
              title={c.label}
              aria-label={`${t(`credits.contact.${c.kind}`)}: ${c.label}`}
              target={c.href.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
            >
              <Icon name={CONTACT_ICON[c.kind]} size={22} />
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
