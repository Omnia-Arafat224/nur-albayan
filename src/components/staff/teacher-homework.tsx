"use client";

import { HomeworkTour } from "@/components/app/tours";
import { PageHead, ScrollBox } from "@/components/book/parts";
import Link from "@/components/app/link";
import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore } from "react";

import { useApp, useNumbering, useT } from "@/components/app/app-data";
import { copyText } from "@/components/app/clipboard";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import { HomeworkDelete, HomeworkEdit } from "@/components/staff/homework-edit";
import { HomeworkReview } from "@/components/staff/homework-review";
import {
  audioEndsAt,
  homeworkPath,
  localDay,
  statusOf,
  type HomeworkRow,
  type HomeworkStatus,
} from "@/modules/homework/shared";

/**
 * Recordings waiting to be heard first, for they wait on the teacher; then late, then still waiting, then done.
 */
const ORDER: HomeworkStatus[] = ["review", "late", "waiting", "done"];
/** Each state's mark beside its heading: a warning for late, a clock for waiting, a tick for done. */
const MARK: Record<HomeworkStatus, { icon: string; tone: string }> = {
  review: { icon: "mic", tone: "salmon" },
  late: { icon: "warning", tone: "salmon" },
  waiting: { icon: "timer", tone: "yellow" },
  done: { icon: "check", tone: "lime" },
};
const noop = () => () => {};
/** How many days before its recordings are deleted a recorded homework starts to warn the teacher. */
const WARN_DAYS = 3;
/** Whole days from one calendar day (YYYY-MM-DD) to another. */
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

/**
 * Homework links grouped by state, each group under its own heading with a count: late first, then waiting, then
 * done. The waiting and late ones run by due day, the done ones newest first. Each row not yet done copies its
 * link again (a done one needs it no more).
 * `student` leaves out the learner's name, for a list that belongs to one learner.
 */
export function HomeworkGroups({
  rows,
  student,
  level = 2,
  onSaid,
}: {
  rows: HomeworkRow[];
  student?: boolean;
  level?: 2 | 3;
  onSaid: (text: string) => void;
}) {
  const t = useT();
  const { locale, catalog } = useApp();
  const router = useRouter();
  const [hearing, setHearing] = useState<HomeworkRow | null>(null);
  const [changing, setChanging] = useState<{ row: HomeworkRow; to: "edit" | "delete" } | null>(null);
  const kindName = (h: HomeworkRow) =>
    h.audioMode !== "none"
      ? t(`homework.kind.${h.audioMode}`) +
        (h.review === "redo" && !h.submittedAt ? ` · ${t("homework.redoAsked")}` : "")
      : h.game === "challenge"
        ? t("homework.gameChallenge")
        : (catalog.games.find((x) => x.key === h.game)?.name ?? h.game);
  const nu = useNumbering();
  // "Late" depends on the teacher's own day, known only in the browser (the server may be in another time zone).
  const today = useSyncExternalStore(noop, localDay, () => null);
  const day = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { dateStyle: "medium" });
  const time = new Intl.DateTimeFormat(`${locale.code}-u-nu-${nu}`, { dateStyle: "medium", timeStyle: "short" });
  const dayName = (d: string) => day.format(new Date(`${d}T12:00:00`));
  const copy = async (h: HomeworkRow) => {
    const ok = await copyText(window.location.origin + homeworkPath(locale.code, h.token));
    onSaid(t(ok ? "homework.copiedFor" : "homework.copyFailed", { name: h.studentName, page: t.num(h.bookPage) }));
  };
  const state = (h: HomeworkRow): HomeworkStatus =>
    // Before the teacher's day is known nothing is late yet.
    statusOf(h, today ?? "");
  /** Recorded homework: a warning when its recordings are deleted soon, or a note once they are gone. */
  const daysLeft = (h: HomeworkRow) =>
    h.audioMode === "none" || !today ? null : daysBetween(today, localDay(audioEndsAt(h.createdAt)));
  const audioNote = (h: HomeworkRow) => {
    const left = daysLeft(h);
    if (left === null) return null;
    const end = localDay(audioEndsAt(h.createdAt));
    if (left <= 0) return t("homework.audioGone");
    return left <= WARN_DAYS ? t("homework.audioEndsIn", { date: dayName(end) }) : null;
  };
  const H = level === 2 ? "h2" : "h3";
  const id = useId();

  return (
    <>
      {ORDER.map((status) => {
        const group = rows
          .filter((h) => state(h) === status)
          .sort((a, b) =>
            status === "done" ? (b.doneAt ?? "").localeCompare(a.doneAt ?? "") : a.dueOn.localeCompare(b.dueOn),
          );
        if (group.length === 0) return null;
        const title = t(`homework.group.${status}`, { n: t.num(group.length) });
        return (
          <div key={status} className={`nb-stack nb-hw-group nb-hw-${status}`}>
            <H className={level === 2 ? "nb-h2 nb-m0" : "nb-h3 nb-m0"} id={`${id}-${status}`}>
              <Icon name={MARK[status].icon} size={26} tone={MARK[status].tone} /> {title}
            </H>
            {/* The heading names the list, so the screen reader does not say it twice. */}
            <ScrollBox label={title}>
              <ul className="nb-plain nb-hw-items" aria-labelledby={`${id}-${status}`}>
                {group.map((h) => {
                  const about = { name: h.studentName, page: t.num(h.bookPage) };
                  return (
                    <li key={h.token} className="nb-hw-item">
                      <Link
                        href={t.href(`/cards/${h.bookPage}`)}
                        className="nb-hw-page"
                        aria-label={t("cards.pageName", { page: t.num(h.bookPage) })}
                      >
                        <small aria-hidden="true">{t("homework.colPage")}</small>
                        <b aria-hidden="true">{t.num(h.bookPage)}</b>
                      </Link>
                      <span className="nb-hw-what">
                        <b>{student ? kindName(h) : h.studentName}</b>
                        <small>
                          {!student && `${kindName(h)} · `}
                          {status === "done" && h.doneAt
                            ? t("homework.doneOn", { date: time.format(new Date(h.doneAt)) })
                            : t("homework.dueBy", { date: dayName(h.dueOn) })}
                        </small>
                        {audioNote(h) && (
                          <small className="nb-hw-audio-end">
                            <Icon name="warning" size={16} tone="salmon" /> {audioNote(h)}
                          </small>
                        )}
                      </span>
                      {status === "review" ? (
                        <button
                          type="button"
                          className="nb-btn nb-btn-primary nb-w-auto"
                          aria-label={t("homework.hearFor", about)}
                          onClick={() => setHearing(h)}
                        >
                          {t("homework.hear")}
                        </button>
                      ) : status === "done" ? (
                        h.audioMode !== "none" && (
                          <button
                            type="button"
                            className="nb-btn nb-btn-soft nb-w-auto"
                            aria-label={t("homework.hearFor", about)}
                            onClick={() => setHearing(h)}
                          >
                            {t("homework.result")}
                          </button>
                        )
                      ) : (daysLeft(h) ?? 1) <= 0 ? null : (
                        <button
                          type="button"
                          className="nb-btn nb-btn-soft nb-w-auto"
                          aria-label={t("homework.copyFor", about)}
                          onClick={() => void copy(h)}
                        >
                          {t("homework.copy")}
                        </button>
                      )}
                      <span className="nb-hw-tools nb-no-print nb-adult">
                        <button
                          type="button"
                          className="nb-row-edit nb-tr-press"
                          aria-label={t("homework.editFor", about)}
                          title={t("homework.edit")}
                          onClick={() => setChanging({ row: h, to: "edit" })}
                        >
                          <Icon name="pen" size={22} />
                        </button>
                        <button
                          type="button"
                          className="nb-row-delete nb-tr-press"
                          aria-label={t("homework.deleteFor", about)}
                          title={t("homework.delete")}
                          onClick={() => setChanging({ row: h, to: "delete" })}
                        >
                          <Icon name="trash" size={22} />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </ScrollBox>
          </div>
        );
      })}
      {changing?.to === "edit" && (
        <HomeworkEdit
          row={changing.row}
          onClose={() => setChanging(null)}
          onSaved={() => {
            onSaid(t("homework.saved"));
            router.refresh();
          }}
        />
      )}
      {changing?.to === "delete" && (
        <HomeworkDelete
          row={changing.row}
          onClose={() => setChanging(null)}
          onDeleted={() => {
            onSaid(t("homework.deleted", { name: changing.row.studentName, page: t.num(changing.row.bookPage) }));
            router.refresh();
          }}
        />
      )}
      {hearing && <HomeworkReview row={hearing} onClose={() => setHearing(null)} onSaved={() => router.refresh()} />}
    </>
  );
}

/**
 * Every homework link the teacher made, grouped by whether it is late, waiting or done (said in words). A new one is
 * made from its page in the book ("Assign as homework").
 */
export function TeacherHomework({ rows }: { rows: HomeworkRow[] }) {
  const t = useT();
  const [said, setSaid] = useState("");
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("homework.pageTitle")}
        intro={t("homework.intro")}
        side={
          <Button kind="primary" href={t.href("/cards")}>
            {t("homework.newFrom")}
          </Button>
        }
      >
        <p className="nb-muted nb-m0" role="status">
          {said}
        </p>
      </PageHead>
      <section className="nb-stack-lg" data-tour="hw-list">
        {rows.length === 0 ? (
          <p className="nb-note">{t("homework.none")}</p>
        ) : (
          <HomeworkGroups rows={rows} onSaid={setSaid} />
        )}
      </section>
      <HomeworkTour />
    </div>
  );
}
