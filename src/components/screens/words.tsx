"use client";

import { useStaffReaderName } from "@/components/staff/reader-chip";
import { PageHead } from "@/components/book/parts";

import { useT } from "@/components/app/app-data";

import { Album } from "./album";
import { DueReview } from "./due-review";
import { Mistakes } from "./mistakes";
import { PracticeLinks, type WordsPart } from "./practice-parts";

/**
 * «تمريني», as on the Review board: the learner's practice in one place, in three parts — the learned words due
 * for review today (spaced review), the practice box (the words read wrong, with its review) and every word learned
 * (the album). The part is in the link (?part=practice), so each can be shared.
 */
export function Words({ part }: { part: WordsPart }) {
  const t = useT();
  const of = useStaffReaderName();
  const top = (
    <>
      <PageHead
        bare
        title={of ? t("words.practiceTitleOf", { name: of }) : t("words.practiceTitle")}
        intro={of ? t("words.practiceIntroOf", { name: of }) : t("words.practiceIntro")}
        back={{ href: t.href("/cards"), label: t("nav.cards") }}
      />
      <PracticeLinks current={part} label={t("words.show")} of={!!of} />
    </>
  );
  if (part === "learned") return <Album top={top} />;
  if (part === "practice") return <Mistakes top={top} />;
  return <DueReview top={top} />;
}
