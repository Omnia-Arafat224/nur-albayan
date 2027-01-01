"use client";

import { PageHead } from "@/components/book/parts";
import Link from "@/components/app/link";

import { useMe } from "@/components/app/account";
import { useApp, useT } from "@/components/app/app-data";
import { HOME } from "@/components/app/header";
import { Icon } from "@/components/book/icon";

/** A page the site does not have: said in the reader's language, with the way back to the lessons. */
export default function NotFound() {
  const t = useT();
  const { catalog } = useApp();
  const { me, ready } = useMe();
  // A visitor who cannot open the cards without an account is shown the front page instead.
  const out =
    catalog.settings["guests.lessons"] === false &&
    ready &&
    !me?.viewer &&
    !me?.student;
  return (
    <main className="nb-page">
      <PageHead
        title={t("notFound.title")}
        intro={t(out ? "notFound.visitor" : "notFound.text")}
        className="nb-center"
      >
        <div className="nb-row nb-center nb-wrap">
          {out ? (
            <>
              <Link
                href={t.href(HOME)}
                className="nb-btn nb-btn-primary nb-w-auto"
              >
                {t("notFound.home")}
              </Link>
              <Link
                href={t.href("/sign-in")}
                className="nb-btn nb-btn-soft nb-w-auto"
              >
                {t("signIn.title")}
              </Link>
            </>
          ) : (
            <>
              <Link
                href={t.href("/cards")}
                className="nb-btn nb-btn-ok nb-w-auto"
              >
                <Icon
                  name="cards"
                  size={22}
                  colours={{ fill: "color.surface", line: "color.surface" }}
                />{" "}
                {t("nav.cards")}
              </Link>
              <Link
                href={t.href("/games")}
                className="nb-btn nb-btn-soft nb-w-auto"
              >
                {t("nav.games")}
              </Link>
            </>
          )}
        </div>
      </PageHead>
    </main>
  );
}
