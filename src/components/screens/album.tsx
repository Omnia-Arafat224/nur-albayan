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
import { Tag, PageHead } from "@/components/book/parts";
import { Pill } from "@/components/book/word";
import { active, dayKey } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";
import { PracticeBand, useAlbumWords } from "./practice-parts";
import { StartReading } from "./start-reading";

/** Pages shown at first, then more on request (a full album holds the whole book). */
const PAGES_AT_ONCE = 8;
/** Palettes for the pages, in turn, so the album reads as a colourful collection. */
const PALETTES = ["sky", "lime", "peach", "lavender", "mint", "yellow", "pink"];

/**
 * The words album: every word the learner has read right, page by page, so they see their library grow.
 * The newest ones (this week) can be shown on their own.
 */
/** The words read right, page by page: inside "My words", under its `top` (the page's title and its two parts). */
export function Album({ top }: { top?: ReactNode } = {}) {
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

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const since = dayKey(weekAgo);
  const fresh = ids.filter((id) => album[id].at >= since);
  const list = recent ? fresh : ids;
  const pages = [...new Set(list.map((id) => album[id].page))].sort((a, b) => a - b);

  return (
    <main className={`nb-page${top ? " nb-practice" : ""}`}>
      {top}
      {ids.length > 0 && (
        <PracticeBand tone="green" title={t("learned.title", { n: t.num(ids.length) })} lead={t("learned.lead")}>
          <Link href={t.href("/games")} className="nb-btn nb-btn-yellow nb-w-auto nb-due-go">
            <Icon name="play" size={20} colours={ON_YELLOW} /> {t("learned.play")}
          </Link>
        </PracticeBand>
      )}
      <PageHead
        level={top ? 2 : 1}
        title={of ? t("album.titleOf", { name: of }) : t("album.title")}
        intro={t("album.intro")}
        // Under "My words" its title carries this picture already.
        icon={top ? undefined : { name: "album", tone: "sky" }}
      >
        <div className="nb-row">
          <Tag palette="sky">
            <Icon name="book" size={18} tone="sky" /> {t("album.count", { n: ids.length })}
          </Tag>
          <Tag palette="lime">
            <Icon name="star" size={18} tone="lime" /> {t("album.newCount", { n: fresh.length })}
          </Tag>
        </div>
        {ids.length > 0 && (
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
        )}
      </PageHead>
      {list.length === 0 && (
        <section className="nb-card nb-friend-note">
          <Companion size={56} />
          <div className="nb-stack-sm">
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
                  <li key={id}>
                    {w ? (
                      <Pill segments={w.segments} script={w.script} card={w.card} palette={pal} size={26} />
                    ) : (
                      <span className="nb-album-wait" aria-hidden="true" />
                    )}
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
