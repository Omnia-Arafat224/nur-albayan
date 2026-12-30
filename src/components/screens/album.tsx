"use client";

import { useStaffReaderName } from "@/components/staff/reader-chip";
import { useToolUse } from "@/components/app/usage";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import Link from "@/components/app/link";
import { useApp, useT } from "@/components/app/app-data";
import { Companion } from "@/components/app/farida";
import { Seg } from "@/components/book/controls";
import { Icon, ON_YELLOW } from "@/components/book/icon";
import { Kpis } from "@/components/book/parts";
import { Pill } from "@/components/book/word";
import { active, addedSince } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";
import { PracticeBand, useAlbumWords } from "./practice-parts";
import { StartReading } from "./start-reading";

/** Pages shown at first, then more on request (a full album holds the whole book). */
const PAGES_AT_ONCE = 8;
/** Palettes for the pages, in turn, so the album reads as a colourful collection. */
const PALETTES = ["sky", "lime", "peach", "lavender", "mint", "yellow", "pink"];

/**
 * The words album: every word the learner has read right, page by page, so they see their library grow, with this
 * week's marked as new and shown on their own when asked. Inside "My practice", under its `top`.
 */
export function Album({ top }: { top: ReactNode }) {
  useToolUse("album");
  const { lessons } = useApp();
  const t = useT();
  const me = active(useDevice());
  const of = useStaffReaderName();
  const [recent, setRecent] = useState(false);
  const [shown, setShown] = useState(PAGES_AT_ONCE);
  const [firstNew, setFirstNew] = useState<number | null>(null);
  const newHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (firstNew !== null) newHeading.current?.focus();
  }, [firstNew, shown]);
  const album = useMemo(() => me?.album ?? {}, [me?.album]);
  const ids = Object.keys(album);
  const words = useAlbumWords(ids);

  const fresh = me ? addedSince(me) : [];
  const isNew = new Set(fresh);
  const list = recent ? fresh : ids;
  const pages = [...new Set(list.map((id) => album[id].page))].sort((a, b) => a - b);

  return (
    <main className="nb-page nb-practice">
      {top}
      {ids.length > 0 && (
        <PracticeBand tone="green" title={t("learned.title", { n: t.num(ids.length) })} lead={t("learned.lead")}>
          <Link href={t.href("/games")} className="nb-btn nb-btn-yellow nb-w-auto nb-due-go">
            <Icon name="play" size={20} colours={ON_YELLOW} /> {t("learned.play")}
          </Link>
        </PracticeBand>
      )}
      <section className="nb-album-head" aria-labelledby="nb-album-title">
        <h2 className="nb-h2 nb-m0" id="nb-album-title">
          {of ? t("album.titleOf", { name: of }) : t("album.title")}
        </h2>
        <p className="nb-muted nb-m0">{t("album.intro")}</p>
        {ids.length > 0 && (
          <>
            <Kpis
              items={[
                { icon: "album", pal: "mint", value: t.num(ids.length), label: t("album.inIt") },
                { icon: "star", pal: "yellow", value: t.num(fresh.length), label: t("album.freshWeek") },
              ]}
            />
            <Seg
              label={t("album.show")}
              value={recent ? "recent" : "all"}
              options={[
                { value: "all", label: t("album.all") },
                { value: "recent", label: t("album.recent") },
              ]}
              onChange={(v) => {
                setRecent(v === "recent");
                setShown(PAGES_AT_ONCE);
                setFirstNew(null);
              }}
            />
          </>
        )}
      </section>
      {list.length === 0 && (
        <section className="nb-card nb-friend-note">
          <Companion size={56} />
          <div className="nb-stack-sm">
            {!ids.length && <b>{t("album.before")}</b>}
            <p className="nb-muted nb-m0">
              {of
                ? t(ids.length ? "album.noneRecentOf" : "album.emptyOf", { name: of })
                : t(ids.length ? "album.noneRecent" : "album.empty")}
            </p>
            <StartReading />
          </div>
        </section>
      )}
      {pages.slice(0, shown).map((page, i) => {
        // The first page that "show more pages" brought, which takes the focus so a screen reader goes on from there.
        const first = i === firstNew;
        const l = lessons.find((x) => x.bookPage === page);
        const here = list.filter((id) => album[id].page === page);
        const pal = PALETTES[i % PALETTES.length];
        return (
          <section key={page} className="nb-card nb-anim-rise">
            <div className="nb-spread">
              <h2 className="nb-h2" ref={first ? newHeading : undefined} tabIndex={first ? -1 : undefined}>
                {t("cards.pageName", { page })}
                {l && (
                  <span className="nb-muted nb-album-sub" lang="ar">
                    {" · "}
                    <span className="nb-book-text">{l.title}</span>
                  </span>
                )}
              </h2>
              <span className="nb-muted">{t("album.count", { n: here.length })}</span>
            </div>
            <ul className="nb-album nb-plain">
              {here.map((id) => {
                const w = words.get(id);
                return (
                  <li key={id} data-new={isNew.has(id) || undefined}>
                    {w ? (
                      <Pill segments={w.segments} script={w.script} card={w.card} palette={pal} size={26} />
                    ) : (
                      <span className="nb-album-wait" aria-hidden="true" />
                    )}
                    {isNew.has(id) && <span className="nb-album-new">{t("album.new")}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {pages.length > shown && (
        <button
          type="button"
          className="nb-btn nb-btn-soft"
          onClick={() => {
            setFirstNew(shown);
            setShown(shown + PAGES_AT_ONCE);
          }}
        >
          {t("album.more", { n: pages.length - shown })}
        </button>
      )}
    </main>
  );
}
