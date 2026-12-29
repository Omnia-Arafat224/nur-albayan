"use client";

import Link from "@/components/app/link";
import { useStaffReaderName } from "@/components/staff/reader-chip";
import { PageHead } from "@/components/book/parts";

import { useT } from "@/components/app/app-data";
import { Icon } from "@/components/book/icon";
import { pillVars } from "@/components/book/word";
import { active, dueWords, openMistakes } from "@/modules/progress/local";
import { useDevice } from "@/modules/progress/store";

import { Album } from "./album";
import { DueReview } from "./due-review";
import { Mistakes } from "./mistakes";

export type WordsPart = "due" | "practice" | "learned";

const PARTS: { part: WordsPart; key: string; icon: string; pal: string }[] = [
  { part: "due", key: "Due", icon: "review", pal: "yellow" },
  { part: "practice", key: "Box", icon: "box", pal: "pink" },
  { part: "learned", key: "Words", icon: "album", pal: "mint" },
];

/**
 * «تمريني», as on the Review board: the learner's practice in one place, in three parts — the learned words due
 * for review today (spaced review), the practice box (the words read wrong, with its review) and every word learned
 * (the album). The part is in the link (?part=practice), so each can be shared.
 */
export function Words({ part }: { part: WordsPart }) {
  const t = useT();
  const me = active(useDevice());
  const of = useStaffReaderName();
  const count = {
    due: me ? dueWords(me).length : 0,
    practice: me ? openMistakes(me).length : 0,
    learned: Object.keys(me?.album ?? {}).length,
  };
  const top = (
    <>
      <PageHead
        bare
        title={of ? t("words.practiceTitleOf", { name: of }) : t("words.practiceTitle")}
        intro={t("words.practiceIntro")}
        back={{ href: t.href("/cards"), label: t("nav.cards") }}
      />
      <nav className="nb-practice-tabs nb-anim-rise" aria-label={t("words.show")}>
        {PARTS.map((p) => (
          <Link
            key={p.part}
            href={t.href(p.part === "due" ? "/words" : `/words?part=${p.part}`)}
            className="nb-practice-tab nb-tr-press"
            aria-current={p.part === part ? "page" : undefined}
            scroll={false}
            style={pillVars(p.pal)}
          >
            <span className="nb-practice-tab-pic" aria-hidden="true">
              <Icon name={p.icon} size={30} tone={p.pal} />
            </span>
            <span className="nb-practice-tab-text">
              <b>{t(`words.tab${p.key}`)}</b>
              <span>{t(`words.tab${p.key}Hint`)}</span>
            </span>
            <span className="nb-practice-tab-n">{t.num(count[p.part])}</span>
          </Link>
        ))}
      </nav>
    </>
  );
  if (part === "learned") return <Album top={top} />;
  if (part === "practice") return <Mistakes top={top} />;
  return <DueReview top={top} />;
}
