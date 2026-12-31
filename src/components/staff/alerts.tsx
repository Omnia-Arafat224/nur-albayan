"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useAgo } from "@/components/app/ago";
import { useApp, useT } from "@/components/app/app-data";
import Link from "@/components/app/link";
import { useFloating } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { PageHead, ScrollBox } from "@/components/book/parts";
import { Button } from "@/components/book/ui";
import { pillVars } from "@/components/book/word";
import type { QuietGroup } from "@/modules/classroom/quiet";
import type { HomeworkRow } from "@/modules/homework/shared";
import { statusOf } from "@/modules/homework/shared";
import type { TeacherNotice } from "@/modules/teachers/shared";

import { markNotice, NoticeButton } from "./teacher-notices";

/**
 * What waits on the teacher: a learner's recording to hear, a message from the site's administrator, or students who
 * have not read for a week.
 */
type Alert = { key: string; at: string; unread: boolean } & (
  | { kind: "hear"; name: string; page: number }
  | { kind: "notice"; notice: TeacherNotice }
  | { kind: "quiet"; group: QuietGroup; showClass: boolean }
);

const LOOK = {
  hear: { icon: "mic", pal: "pink" },
  notice: { icon: "bulb", pal: "yellow" },
  quiet: { icon: "timer", pal: "peach" },
} as const;

/** How many the bell's list shows before "all notifications". */
const SHOWN = 5;
/** How many quiet students a notification names before "and n more". */
const NAMED = 3;
/** The moment up to which this device's recordings were marked read (a message's reading is kept by the account). */
const READ_KEY = "nur-albayan.alerts.read";
const CHANGED = "nb-alerts";

const readUpTo = () => {
  try {
    return window.localStorage.getItem(READ_KEY) ?? "";
  } catch {
    return "";
  }
};

const get = <T,>(url: string) =>
  fetch(url, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
    .catch(() => null);

/** The teacher's notifications, newest first (null while they load), and marking them all as read. */
function useAlerts() {
  const { locale } = useApp();
  const [all, setAll] = useState<Alert[] | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const again = () => setRound((n) => n + 1);
    window.addEventListener(CHANGED, again);
    return () => window.removeEventListener(CHANGED, again);
  }, []);
  useEffect(() => {
    let live = true;
    void Promise.all([
      get<TeacherNotice[]>(`/api/v1/me/notices?locale=${locale.code}`),
      get<{ homework: HomeworkRow[] }>("/api/v1/homework"),
      get<QuietGroup[]>("/api/v1/me/quiet"),
    ]).then(([notices, homework, quiet]) => {
      if (!live) return;
      const upTo = readUpTo();
      const list: Alert[] = [
        ...(notices ?? []).map((n) => ({
          kind: "notice" as const,
          key: n.id,
          at: n.sentAt,
          unread: !n.seen,
          notice: n,
        })),
        ...(homework?.homework ?? [])
          .filter((h) => h.submittedAt && statusOf(h, "") === "review")
          .map((h) => ({
            kind: "hear" as const,
            key: h.token,
            at: h.submittedAt!,
            unread: h.submittedAt! > upTo,
            name: h.studentName,
            page: h.bookPage,
          })),
        ...(quiet ?? []).map((group) => ({
          kind: "quiet" as const,
          key: `quiet-${group.classroom.id}`,
          at: group.at,
          unread: group.at > upTo,
          group,
          showClass: (quiet ?? []).length > 1,
        })),
      ];
      setAll(list.sort((a, b) => b.at.localeCompare(a.at)));
    });
    return () => {
      live = false;
    };
  }, [locale.code, round]);

  const readAll = useCallback(async () => {
    try {
      window.localStorage.setItem(READ_KEY, new Date().toISOString());
    } catch {
      /* not kept: they count as new again next time */
    }
    const fresh = (all ?? []).filter((a) => a.kind === "notice" && a.unread);
    setAll((list) => list?.map((a) => ({ ...a, unread: false })) ?? null);
    await Promise.all(fresh.map((a) => markNotice(a.key, "seen")));
    window.dispatchEvent(new Event(CHANGED));
  }, [all]);
  return { all, unread: (all ?? []).filter((a) => a.unread).length, readAll };
}

/** Where a notification leads: the quiet student's own page, or their class when they are several. */
function alertPath(alert: Alert) {
  if (alert.kind === "hear") return "/teacher/homework";
  if (alert.kind === "notice") return "/teacher/messages";
  const { classroom, students } = alert.group;
  const from = `?class=${classroom.id}`;
  return students.length === 1 ? `/teacher/students/${students[0].id}${from}` : `/teacher${from}`;
}

/** One notification: what kind it is, what happened and when; a dot and a word say it is new. */
function AlertRow({ alert, full = false, onGo }: { alert: Alert; full?: boolean; onGo?: () => void }) {
  const t = useT();
  const { locale } = useApp();
  const { ago } = useAgo();
  const look = LOOK[alert.kind];
  const quietNames = ({ students }: QuietGroup) => {
    // One more than the limit is named too: "and 1 more" would be no shorter than the name.
    const named = students.length > NAMED + 1 ? students.slice(0, NAMED) : students;
    const more = students.length - named.length;
    return new Intl.ListFormat(locale.code).format([
      ...named.map((x) => x.name),
      ...(more ? [t("alerts.quietMore", { n: t.num(more) })] : []),
    ]);
  };
  const text =
    alert.kind === "hear" ? (
      t("alerts.hear", { name: alert.name, page: t.num(alert.page) })
    ) : alert.kind === "quiet" ? (
      t("alerts.quiet", { names: quietNames(alert.group) })
    ) : (
      <span dir="auto">{alert.notice.body}</span>
    );
  const inner = (
    <>
      <span className="nb-alert-icon" style={pillVars(look.pal)} aria-hidden="true">
        <Icon name={look.icon} size={22} />
      </span>
      <span className="nb-alert-text">
        <b>{text}</b>
        <small>
          {alert.kind === "notice" && `${t("notices.fromAdmin")} · `}
          {alert.kind === "quiet" && alert.showClass && `${alert.group.classroom.name} · `}
          {ago(alert.at, true)}
        </small>
      </span>
      {alert.unread && (
        <span className="nb-alert-dot">
          <span className="nb-sr-only">{t("alerts.new")}</span>
        </span>
      )}
    </>
  );
  // On the full page a message shows whole, with its own button; in the bell's list the row leads to that page.
  if (alert.kind === "notice" && full)
    return (
      <div className="nb-alert" data-full="" data-new={alert.unread || undefined}>
        {inner}
        <NoticeButton n={alert.notice} className="nb-btn nb-btn-soft nb-w-auto" />
      </div>
    );
  return (
    <Link
      href={t.href(alertPath(alert))}
      className="nb-alert nb-tr-state"
      data-new={alert.unread || undefined}
      onClick={onGo}
    >
      {inner}
    </Link>
  );
}

/** The bell in the dashboard's header: how many notifications are new, and the latest of them in a small window. */
export function AlertsBell() {
  const t = useT();
  const id = useId();
  const { all, unread, readAll } = useAlerts();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const place = useFloating(
    open,
    () => setOpen(false),
    box,
    button,
    panel,
    (r) => {
      const width = Math.min(400, window.innerWidth - 16);
      return { width, left: Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8) };
    },
    { room: 240, tallest: 520 },
  );
  const placed = place.top !== undefined || place.bottom !== undefined;
  useEffect(() => {
    if (open && placed) panel.current?.focus({ preventScroll: true });
  }, [open, placed]);
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  return (
    <div ref={box} className="nb-bell-box">
      <button
        ref={button}
        type="button"
        className="nb-bell nb-tr-press"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread ? t("alerts.bellNew", { n: t.num(unread) }) : t("alerts.title")}
        title={t("alerts.title")}
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" size={24} />
        {unread > 0 && (
          <b className="nb-bell-count" aria-hidden="true">
            {unread > 9 ? `${t.num(9)}+` : t.num(unread)}
          </b>
        )}
      </button>
      {open &&
        createPortal(
          <div
            ref={panel}
            className="nb-dropdown-menu nb-menu-float nb-scroll nb-anim-pop nb-alerts-pop"
            role="dialog"
            aria-labelledby={id}
            tabIndex={-1}
            style={place}
            onKeyDown={(e) => {
              if (e.key !== "Escape") return;
              e.stopPropagation();
              close();
            }}
            // Tabbing out of the last button leaves the window: it closes behind the reader.
            onBlur={(e) => {
              if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
            }}
          >
            <div className="nb-spread nb-center-y">
              <h2 className="nb-h3 nb-m0" id={id}>
                {t("alerts.title")}
              </h2>
              {unread > 0 && (
                <button type="button" className="nb-alerts-read" onClick={() => void readAll()}>
                  {t("alerts.readAll")}
                </button>
              )}
            </div>
            {all?.length ? (
              <ul className="nb-plain nb-alerts">
                {all.slice(0, SHOWN).map((a) => (
                  <li key={a.key}>
                    <AlertRow alert={a} onGo={() => setOpen(false)} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="nb-muted nb-m0" role="status">
                {t(all ? "alerts.none" : "alerts.loading")}
              </p>
            )}
            {Boolean(all?.length) && (
              <Link href={t.href("/teacher/messages")} className="nb-alerts-all" onClick={() => setOpen(false)}>
                {t("alerts.all")}
              </Link>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

/** Every notification, under today, yesterday and earlier. */
export function TeacherAlerts() {
  const t = useT();
  const { all, unread, readAll } = useAlerts();
  const { days } = useAgo();
  const groups = [
    { key: "today", rows: (all ?? []).filter((a) => days(a.at) <= 0) },
    { key: "yesterday", rows: (all ?? []).filter((a) => days(a.at) === 1) },
    { key: "earlier", rows: (all ?? []).filter((a) => days(a.at) > 1) },
  ].filter((g) => g.rows.length);
  return (
    <div className="nb-stack-lg">
      <PageHead
        bare
        title={t("alerts.title")}
        intro={t("alerts.intro")}
        side={unread > 0 ? <Button onClick={() => void readAll()}>{t("alerts.readAll")}</Button> : undefined}
      />
      {groups.map((g) => (
        <section key={g.key} className="nb-stack" aria-labelledby={`nb-alerts-${g.key}`}>
          <h2 className="nb-h3 nb-m0" id={`nb-alerts-${g.key}`}>
            {t(`alerts.${g.key}`)}
          </h2>
          <ScrollBox label={t(`alerts.${g.key}`)}>
            <ul className="nb-plain nb-alerts nb-alerts-page">
              {g.rows.map((a) => (
                <li key={a.key}>
                  <AlertRow alert={a} full />
                </li>
              ))}
            </ul>
          </ScrollBox>
        </section>
      ))}
      {!groups.length && (
        <p className="nb-note" role="status">
          {t(all ? "alerts.none" : "alerts.loading")}
        </p>
      )}
    </div>
  );
}
