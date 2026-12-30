"use client";

import Link from "@/components/app/link";
import { useNumbering, useApp, useT } from "@/components/app/app-data";
import { homeworkLeft, useMyClass } from "@/components/app/my-class";
import { ClassTour } from "@/components/app/tours";
import { Clay, type ClayName } from "@/components/book/clay";
import { SiteFooter } from "@/components/app/site-footer";
import { Icon } from "@/components/book/icon";
import { Coming, Tag } from "@/components/book/parts";
import type { MyClass, MyHomework } from "@/modules/classroom/mine";
import { homeworkPath, localDay, statusOf, type HomeworkStatus } from "@/modules/homework/shared";

import { ReviewBand, type Home } from "./home-parts";
import { GoBar, HomeHero } from "./home-top";
import { useDueDay } from "./homework-frame";
import { Journey, PageTiles } from "./journey-path";

/** How many pages the class's strip shows before and after the page the class is on. */
const AROUND = 3;
/** Homework already finished: only the latest ones stay in the list. */
const DONE_SHOWN = 3;

/**
 * A class student's home (the MainClass board): the page the class is on in a big card, the class and its teacher,
 * the homework set for them, the class's pages around it, then the whole book as for any learner.
 */
export function ClassHome({ home }: { home: Home }) {
  const t = useT();
  const room = useMyClass(home.studentId);
  const at = room?.page ? home.all.findIndex((p) => p.bookPage === room.page) : -1;
  const near = at < 0 ? [] : home.all.slice(Math.max(0, at - AROUND), at + AROUND + 1);
  return (
    <main className="nb-page nb-cards-home nb-home" aria-busy={room === undefined || undefined}>
      <h1 className="nb-sr-only">{t("nav.myClass")}</h1>
      <div className="nb-home-top">
        <HomeHero home={home} page={home.all[at]} tag={at < 0 ? undefined : t("home.classAt")} />
        <div className="nb-home-side">
          {room && (
            <section className="nb-card nb-side-card nb-class-card" aria-labelledby="nb-side-class">
              <span className="nb-side-icon" aria-hidden="true">
                <Clay name={room.picture} width={64} />
              </span>
              <span className="nb-side-text">
                <h2 id="nb-side-class" className="nb-h3 nb-m0">
                  {room.name}
                </h2>
                <span className="nb-muted">{t("home.classTeacher", { name: room.teacher })}</span>
              </span>
            </section>
          )}
          {/* Its place while the class is asked, so nothing jumps when it comes. */}
          {room === undefined && (
            <div className="nb-card nb-side-card">
              <Coming lines={3} />
            </div>
          )}
        </div>
      </div>
      {/* While the teacher has the class's live lesson open, the way in comes first. */}
      {room?.live && (
        <section className="nb-card nb-live-join" aria-labelledby="nb-live-join">
          <span className="nb-live-badge">
            <i aria-hidden="true" /> {t("live.badge")}
          </span>
          <h2 id="nb-live-join" className="nb-h2 nb-m0">
            {t("live.joinBand")}
          </h2>
          <Link href={t.href(`/live/${room.live}`)} className="nb-btn nb-btn-danger nb-btn-big">
            {t("live.join")}
          </Link>
        </section>
      )}
      {room && <MyHomeworkCard room={room} />}
      {room === undefined && (
        <section id="homework" className="nb-card nb-my-hw" aria-labelledby="nb-my-hw-title">
          <h2 id="nb-my-hw-title" className="nb-h2 nb-m0">
            {t("home.homework")}
          </h2>
          <Coming />
          <Coming />
        </section>
      )}
      {near.length > 0 && (
        <section className="nb-card nb-station-pages" aria-labelledby="nb-class-pages">
          <div className="nb-home-head">
            <h2 id="nb-class-pages" className="nb-h2 nb-m0">
              {t("home.classPages")}
            </h2>
            <span className="nb-muted">{t("home.classPagesHint")}</span>
          </div>
          <PageTiles home={home} pages={near} classPage={room?.page} />
        </section>
      )}
      <GoBar home={home} />
      <ReviewBand home={home} />
      <Journey home={home} />
      <SiteFooter />
      <ClassTour ready={Boolean(room)} />
    </main>
  );
}

const ORDER: HomeworkStatus[] = ["late", "waiting", "review", "done"];
const PICTURE: Record<HomeworkStatus, ClayName> = { late: "pencil", waiting: "pencil", review: "letter", done: "star" };

/** "My homework": what to do first (the nearest day first), then what was sent and what is finished. */
function MyHomeworkCard({ room }: { room: MyClass }) {
  const t = useT();
  const left = homeworkLeft(room);
  return (
    <section id="homework" className="nb-card nb-my-hw" aria-labelledby="nb-my-hw-title" data-tour="my-homework">
      <div className="nb-row">
        <h2 id="nb-my-hw-title" className="nb-h2 nb-m0">
          {t("home.homework")}
        </h2>
        {left > 0 && <Tag palette="salmon">{t("home.homeworkNew", { n: t.num(left) })}</Tag>}
      </div>
      {room.homework.length === 0 ? (
        <p className="nb-muted nb-m0">{t("home.homeworkNone")}</p>
      ) : (
        <HomeworkItems room={room} />
      )}
    </section>
  );
}

/** A student's homework in the order to do it: also what their parent sees. */
export function HomeworkItems({ room }: { room: MyClass }) {
  const today = localDay();
  const of = (s: HomeworkStatus) =>
    room.homework
      .filter((h) => statusOf(h, today) === s)
      .sort((a, b) => (s === "done" ? b.createdAt.localeCompare(a.createdAt) : a.dueOn.localeCompare(b.dueOn)));
  const rows = ORDER.flatMap((s) => (s === "done" ? of(s).slice(0, DONE_SHOWN) : of(s)).map((h) => ({ h, s })));
  return (
    <ul className="nb-plain nb-hw-items">
      {rows.map(({ h, s }) => (
        <HomeworkLine key={h.token} h={h} status={s} />
      ))}
    </ul>
  );
}

function HomeworkLine({ h, status }: { h: MyHomework; status: HomeworkStatus }) {
  const t = useT();
  const { lessons, locale } = useApp();
  const nu = useNumbering();
  const day = useDueDay();
  const todo = status === "waiting" || status === "late";
  const page = t("cards.pageName", { page: t.num(h.bookPage) });
  const title = lessons.find((l) => l.bookPage === h.bookPage)?.title;
  const doneOn = h.doneAt
    ? new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { day: "numeric", month: "long" }).format(new Date(h.doneAt))
    : null;
  const say =
    status === "review"
      ? t("home.homeworkSent")
      : status === "done"
        ? h.review === "accepted" || !doneOn
          ? t("home.homeworkAccepted")
          : t("homework.doneOn", { date: doneOn })
        : h.review === "redo"
          ? t("home.homeworkRedo")
          : t(status === "late" ? "home.homeworkLate" : "homework.dueBy", { date: day(h.dueOn) });
  const act = !todo
    ? t("home.homeworkSee")
    : h.audioMode !== "none"
      ? t("home.homeworkRecord")
      : t(h.game === "challenge" ? "home.homeworkRead" : "home.homeworkPlay");
  return (
    <li className="nb-hw-item" data-late={status === "late" ? "" : undefined}>
      <span className="nb-hw-pic" aria-hidden="true">
        <Clay name={PICTURE[status]} width={44} />
      </span>
      <span className="nb-hw-what">
        <b>
          {page}
          {title && (
            <>
              {" · "}
              <span lang="ar" className="nb-book-text">
                {title}
              </span>
            </>
          )}
        </b>
        <small>{say}</small>
      </span>
      {/* A finished challenge has nothing to open again; a sent recording can be heard. */}
      {(todo || h.audioMode !== "none") && (
        <Link
          href={homeworkPath(locale.code, h.token)}
          className={`nb-btn nb-w-auto ${todo ? "nb-btn-ok" : "nb-btn-soft"}`}
          aria-label={`${act}: ${page}`}
        >
          {todo && (
            <Icon
              name={h.audioMode !== "none" ? "mic" : "play"}
              size={20}
              colours={{ fill: "color.surface", line: "color.surface" }}
            />
          )}
          <span>{act}</span>
        </Link>
      )}
    </li>
  );
}
