"use client";

import { useT } from "@/components/app/app-data";
import Link from "@/components/app/link";
import { SiteFooter } from "@/components/app/site-footer";
import { Clay, type ClayName } from "@/components/book/clay";
import { Icon } from "@/components/book/icon";
import { LinkCard } from "@/components/book/ui";
import { Pill } from "@/components/book/word";
import type { Word } from "@/modules/content/service";

type Unit = { slug: string; name: string; text: string; pic: string };

/** One part of a unit as the book divides it: its rules, some of its words, and its pages. */
export type LearnPart = {
  title: string;
  rules: string[];
  words: Word[];
  pages: { page: number; tag: string | null }[];
};

const COLOURS = ["yellow", "sky", "pink", "mint"];

function Top({ title, intro, pic }: { title: string; intro: string; pic: string }) {
  return (
    <section className="nb-guide-top" aria-labelledby="nb-learn-title">
      <div className="nb-guide-top-text">
        <h1 className="nb-h1 nb-m0" id="nb-learn-title">
          {title}
        </h1>
        <p className="nb-m0">{intro}</p>
      </div>
      <Clay name={pic as ClayName} width={130} />
    </section>
  );
}

function Units({ units, label }: { units: Unit[]; label: string }) {
  const t = useT();
  return (
    <nav aria-label={label} className="nb-learn-units">
      {units.map((u) => (
        <LinkCard key={u.slug} href={t.href(`/learn/${u.slug}`)} icon="book" title={u.name} />
      ))}
    </nav>
  );
}

/** What the book is, its lessons in order, and what parents ask: the page a search for the book's name should find. */
export function LearnIndex({
  title,
  intro,
  units,
  questions,
}: {
  title: string;
  intro: string;
  units: Unit[];
  questions: { q: string; a: string }[];
}) {
  const t = useT();
  return (
    <main className="nb-page nb-guide">
      <Top title={title} intro={intro} pic="giraffe" />
      <Units units={units} label={t("learn.link")} />
      <section className="nb-guide-qs" aria-labelledby="nb-learn-asked">
        <h2 className="nb-h2" id="nb-learn-asked">
          {t("learn.questions")}
        </h2>
        {questions.map((x, i) => (
          <details key={x.q} className="nb-card nb-guide-q" open={i === 0}>
            <summary>
              <span>{x.q}</span>
            </summary>
            <p className="nb-m0">{x.a}</p>
          </details>
        ))}
      </section>
      <SiteFooter visitor />
    </main>
  );
}

/** One unit of the book for whoever looks for its subject: the rule, words that show it, and the pages to read. */
export function LearnUnitPage({
  unit,
  parts,
  others,
  games,
}: {
  unit: Unit & { title: string; intro: string };
  parts: LearnPart[];
  others: Unit[];
  /** Whether the games are open to whoever reads this. */
  games: boolean;
}) {
  const t = useT();
  return (
    <main className="nb-page nb-guide">
      <Top title={unit.title} intro={unit.intro} pic={unit.pic} />
      {parts.map((p, i) => (
        <article key={p.title} className="nb-card nb-learn-part">
          <h2 className="nb-h2">{p.title}</h2>
          {p.rules.map((r) => (
            <p key={r} className="nb-m0">
              {r}
            </p>
          ))}
          {p.words.length > 0 && (
            <ul className="nb-plain nb-learn-words" aria-label={t("learn.words")}>
              {p.words.map((w) => (
                <li key={w.id}>
                  <Pill segments={w.segments} script={w.script} palette={COLOURS[i % COLOURS.length]} size={26} />
                </li>
              ))}
            </ul>
          )}
          <h3 className="nb-h3 nb-m0">{t("learn.pages")}</h3>
          <ul className="nb-plain nb-learn-pages">
            {p.pages.map((x) => (
              <li key={x.page}>
                <Link href={t.href(`/cards/${x.page}`)} className="nb-btn nb-btn-soft">
                  {t("learn.page", { page: t.num(x.page) })}
                  {x.tag && <span className="nb-muted">{x.tag}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </article>
      ))}
      {games && (
        <Link href={t.href("/games")} className="nb-btn nb-btn-primary nb-w-auto nb-self-start">
          <Icon name="star" size={22} tone="yellow" /> {t("learn.play")}
        </Link>
      )}
      <h2 className="nb-h2">{t("learn.more")}</h2>
      <Units units={others} label={t("learn.more")} />
      <SiteFooter visitor />
    </main>
  );
}
