"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import Link from "@/components/app/link";
import { useApp, useT } from "@/components/app/app-data";
import { EffortLog } from "@/components/app/effort";
import { Avatar } from "@/components/app/header";
import { useInBrowser } from "@/components/app/in-browser";
import { ProgressCompare } from "@/components/app/records";
import { useSkillLevel } from "@/components/app/skill-level";
import { deleteReader } from "@/components/app/sync";
import { Clay } from "@/components/book/clay";
import { Dialog } from "@/components/book/dialog";
import { Icon } from "@/components/book/icon";
import { PageHead } from "@/components/book/parts";
import { arrowIn, Button, LinkCard, Panel } from "@/components/book/ui";
import { pillVars } from "@/components/book/word";
import { DeleteStudent } from "@/components/staff/delete-student";
import { EditStudent } from "@/components/staff/edit-student";
import { useHome } from "@/components/screens/home-parts";
import { isDone } from "@/components/screens/journey";
import { type LocalProfile, streakOf, totalStars } from "@/modules/progress/local";

import { refreshLinked, useLinkedChild } from "./children";
import { FromTeacher, PracticeBox } from "./parts";

/** How many of the words to practise the child's page shows. */
const WORDS = 18;

/** Everything about one child (the ParentChild board): the one picked on "My readers". */
export function ParentChild() {
  const home = useHome();
  const t = useT();
  // The device is read in the browser only: until then nobody is said to be missing.
  const inBrowser = useInBrowser();
  if (!inBrowser) return <div aria-busy="true" />;
  if (home.me) return <Child key={home.me.id} me={home.me} />;
  return (
    <PageHead title={t("reader.needTitleChild")} intro={t("reader.needIntroChild")}>
      <Button href={t.href("/parent")} className="nb-w-auto nb-self-start">
        {t("parent.title")}
      </Button>
    </PageHead>
  );
}

function Child({ me }: { me: LocalProfile }) {
  const t = useT();
  const { lessons } = useApp();
  const router = useRouter();
  const home = useHome();
  const linked = useLinkedChild(me);
  const level = useSkillLevel(me).current;
  const done = lessons.filter((l) => isDone(me, l.bookPage)).length;
  const page = home.next ?? lessons[0];
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const pictures = [
    { clay: "house", pal: "sky", value: done, label: "parent.pages" },
    { clay: "star", pal: "yellow", value: totalStars(me), label: "parent.stars" },
    { clay: "candle", pal: "pink", value: streakOf(me), label: "parent.streak" },
  ] as const;
  const unlink = async () => {
    if (!linked || !(await deleteReader(linked.studentId))) return setFailed(true);
    void refreshLinked();
    router.push(t.href("/parent"));
  };
  return (
    <div className="nb-stack-lg">
      <section className="nb-hero" aria-labelledby="nb-child-name">
        <Link href={t.href("/parent")} className="nb-hero-back nb-tr-press" aria-label={t("parent.back")}>
          <Icon name="back" size={22} colours={arrowIn("color.action.ink")} />
        </Link>
        <Avatar big profile={me} />
        <div className="nb-hero-who">
          <h1 className="nb-h1 nb-m0" id="nb-child-name">
            {me.name}
          </h1>
          <p className="nb-m0">
            {t(level.key)}
            {linked?.class && ` · ${t("parent.inClass", { name: linked.class.name })}`}
          </p>
        </div>
        <Button
          kind="yellow"
          icon="play"
          href={t.href(home.pagePath(page?.bookPage ?? 1))}
          className="nb-w-auto nb-parent-read"
        >
          {t("parent.readNow")}
        </Button>
      </section>
      <ul className="nb-plain nb-pic-stats nb-pic-three">
        {pictures.map((p) => (
          <li key={p.label} style={pillVars(p.pal)}>
            <Clay name={p.clay} width={58} />
            <span>
              <b>{t.num(p.value)}</b>
              <span>{t(p.label)}</span>
            </span>
          </li>
        ))}
      </ul>
      <Panel
        title={t("parent.where")}
        headId="nb-parent-where"
        side={
          <span className="nb-muted">
            {t("parent.whereCount", { done: t.num(done), total: t.num(lessons.length) })}
          </span>
        }
      >
        <ol className="nb-plain nb-squares">
          {lessons.map((l) => {
            const read = isDone(me, l.bookPage);
            const here = page?.bookPage === l.bookPage;
            return (
              <li key={l.bookPage}>
                <Link
                  href={t.href(`/cards/${l.bookPage}`)}
                  data-done={read ? "" : undefined}
                  data-here={here ? "" : undefined}
                  aria-current={here ? "step" : undefined}
                  aria-label={`${t("cards.pageName", { page: t.num(l.bookPage) })}${read ? ` · ${t("home.legendDone")}` : here ? ` · ${t("home.hereNow")}` : ""}`}
                  title={l.title}
                >
                  {t.num(l.bookPage)}
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="nb-squares-key" aria-hidden="true">
          <span data-done="">{t("home.legendDone")}</span>
          <span data-here="">{t("home.hereNow")}</span>
          <span>{t("home.legendNot")}</span>
        </p>
      </Panel>
      {page && (
        <LinkCard
          href={t.href(home.pagePath(page.bookPage))}
          icon="book"
          title={t("parent.lesson", { page: t.num(page.bookPage) })}
          hint={t("parent.lessonText", { title: page.title })}
          tint="color.pill.lavender.fill"
        />
      )}
      <div className="nb-parent-two">
        <PracticeBox child={me} most={WORDS} />
        <FromTeacher linked={linked} full />
      </div>
      <EffortLog me={me} ofChild />
      {me.log.length > 0 && <ProgressCompare log={me.log} />}
      {me.link && !linked && (
        <div className="nb-row nb-wrap">
          <EditStudent word student={{ id: me.link.studentId, name: me.name }} />
          <DeleteStudent
            word
            child
            student={{ id: me.link.studentId, name: me.name }}
            onDone={() => router.push(t.href("/parent"))}
          />
        </div>
      )}
      {linked && (
        <button type="button" className="nb-btn nb-btn-quiet nb-w-auto nb-self-start" onClick={() => setAsking(true)}>
          {t("parent.unlink")}
        </button>
      )}
      {asking && (
        <Dialog
          title={t("parent.unlink")}
          onClose={() => setAsking(false)}
          actions={
            <>
              <Button kind="danger" onClick={() => void unlink()}>
                {t("parent.unlinkDo")}
              </Button>
              <Button kind="quiet" onClick={() => setAsking(false)}>
                {t("teacher.cancel")}
              </Button>
            </>
          }
        >
          <p className="nb-m0">{t("parent.unlinkAsk", { name: me.name })}</p>
          {failed && (
            <p className="nb-error nb-m0" role="alert">
              {t("parent.unlinkFailed")}
            </p>
          )}
        </Dialog>
      )}
    </div>
  );
}
