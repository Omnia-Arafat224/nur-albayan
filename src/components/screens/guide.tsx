"use client";

import { PageHead } from "@/components/book/parts";
import { useToolUse } from "@/components/app/usage";
import { Fragment, useState } from "react";

import { useT } from "@/components/app/app-data";
import { Clay, type ClayName } from "@/components/book/clay";
import { SearchField, Tabs } from "@/components/book/controls";
import type { Block, Heading, Inline, List } from "@/modules/guide/markdown";
import { matchesSearch } from "@/modules/i18n/search";

/** Common questions of a teacher, a student or a parent, in the page's language (seed/guide/questions.json). */
export type Questions = { for: "teacher" | "student" | "parent"; items: { q: string; a: string }[] };

/** Who each part is for, as the TGuide board draws them. */
const PICTURE: Record<Questions["for"], ClayName> = { teacher: "pencil", student: "sheep", parent: "house" };

const PANEL = "nb-guide-panel";

/**
 * The guide (the Guide and TGuide boards): short answers for a teacher, a student and a parent, found by tab or by search, and
 * under the teacher's the whole written guide (seed/guide/<locale>.md) with its contents list.
 */
export function Guide({
  blocks,
  questions,
  lang,
  dir,
}: {
  blocks: Block[];
  questions: Questions[];
  lang: string;
  dir: "rtl" | "ltr";
}) {
  useToolUse("guide");
  const t = useT();
  const [who, setWho] = useState<Questions["for"]>("teacher");
  const [find, setFind] = useState("");
  const looking = find.trim() !== "";
  // A search looks through everyone's questions; without one, the tab's own are shown.
  const shown = questions
    .filter((g) => looking || g.for === who)
    .flatMap((g) => g.items.filter((x) => !looking || matchesSearch(`${x.q} ${x.a}`, find)).map((x) => ({ ...x, of: g.for })));
  const sections = blocks.filter((b): b is Heading => b.kind === "heading" && b.level === 2);
  const [title, ...rest] = blocks[0]?.kind === "heading" && blocks[0].level === 1 ? blocks : [null, ...blocks];
  return (
    <main className="nb-page nb-guide" lang={lang} dir={dir}>
      <section className="nb-guide-top" aria-labelledby="nb-guide-title">
        <div className="nb-guide-top-text">
          <h1 className="nb-h1 nb-m0" id="nb-guide-title">
            {looking ? t("guide.name") : t("guide.nameFor", { who: t(`guide.for.${who}`) })}
          </h1>
          <p className="nb-m0">{t("guide.intro")}</p>
          <SearchField label={t("guide.search")} clearLabel={t("guide.clear")} value={find} onChange={setFind} />
        </div>
        <Clay name="giraffe" width={130} />
      </section>
      <div className="nb-guide-who">
        <Tabs
          label={t("guide.for")}
          tabs={questions.map((g) => g.for)}
          value={who}
          onChange={(v) => {
            setWho(v);
            setFind("");
          }}
          name={(v) => (
            <>
              <Clay name={PICTURE[v]} width={48} />
              {t(`guide.for.${v}`)}
            </>
          )}
          panel={PANEL}
        />
      </div>
      <section id={PANEL} role="tabpanel" aria-labelledby={`nb-tab-${who}`} className="nb-guide-qs">
        {shown.map((x, i) => (
          <details key={`${x.of}-${x.q}`} className="nb-card nb-guide-q" open={i === 0 && !looking}>
            <summary>
              <span>{x.q}</span>
              {looking && <span className="nb-guide-of">{t(`guide.for.${x.of}`)}</span>}
            </summary>
            <p className="nb-m0">{x.a}</p>
          </details>
        ))}
        <p className={shown.length ? "nb-sr-only" : "nb-card nb-muted nb-center nb-m0"} role="status">
          {looking ? (shown.length ? t("guide.found", { n: t.num(shown.length) }) : t("guide.none")) : ""}
        </p>
      </section>
      {who === "teacher" && !looking && <FullGuide title={title} rest={rest} sections={sections} />}
    </main>
  );
}

/** The whole written guide, with its contents list. */
function FullGuide({
  title,
  rest,
  sections,
}: {
  title: Block | null;
  rest: (Block | null)[];
  sections: Heading[];
}) {
  const t = useT();
  return (
    <>
      <PageHead
        level={2}
        title={title && title.kind === "heading" ? <Runs content={title.content} /> : t("guide.title")}
      >
        {sections.length > 0 && (
          <nav aria-label={t("guide.contents")} className="nb-guide-toc">
            <h3 className="nb-h3 nb-m0" id="nb-guide-contents" tabIndex={-1}>
              {t("guide.contents")}
            </h3>
            <ol className="nb-guide-toc-list">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>
                    <Runs content={s.content} />
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </PageHead>
      <article className="nb-card nb-guide-body">
        {rest.map((b, i) =>
          b ? (
            <Fragment key={i}>
              {/* A long guide: before each section after the first, a way back up to the contents. */}
              {sections.length > 0 && b.kind === "heading" && b.level === 2 && b !== sections[0] && (
                <p className="nb-guide-up">
                  <a href="#nb-guide-contents">↑ {t("guide.toContents")}</a>
                </p>
              )}
              <BlockView block={b} />
            </Fragment>
          ) : null,
        )}
      </article>
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "heading": {
      const H = (["h1", "h2", "h3", "h4"] as const)[block.level - 1];
      return (
        <H id={block.id} className={`nb-guide-h${block.level}`} tabIndex={-1}>
          <Runs content={block.content} />
        </H>
      );
    }
    case "paragraph":
      return (
        <p>
          <Runs content={block.content} />
        </p>
      );
    case "rule":
      return <hr className="nb-guide-rule" />;
    case "list":
      return <ListView list={block} />;
  }
}

function ListView({ list }: { list: List }) {
  const items = list.items.map((it, i) => (
    <li key={i}>
      <Runs content={it.content} />
      {it.children.map((c, j) => (
        <ListView key={j} list={c} />
      ))}
    </li>
  ));
  return list.ordered ? <ol start={list.start}>{items}</ol> : <ul>{items}</ul>;
}

function Runs({ content }: { content: Inline[] }) {
  return content.map((c, i) =>
    c.kind === "strong" ? (
      <strong key={i}>{c.text}</strong>
    ) : c.kind === "em" ? (
      <em key={i}>{c.text}</em>
    ) : c.kind === "code" ? (
      <code key={i}>{c.text}</code>
    ) : (
      c.text
    ),
  );
}
