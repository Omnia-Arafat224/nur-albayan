"use client";

import Link from "@/components/app/link";
import { useState, useSyncExternalStore } from "react";

import { useT } from "@/components/app/app-data";
import { START_KEY } from "@/components/app/tour";
import { Icon } from "@/components/book/icon";

/** The steps a new teacher's dashboard lists: what each is, and where to do it (none: right here). */
const STEPS = [
  { key: "student", href: null, icon: "profile" },
  { key: "read", href: "/cards", icon: "book" },
  { key: "game", href: "/games", icon: "cards" },
  { key: "tools", href: "/cards", icon: "tools" },
  { key: "homework", href: "/cards", icon: "certificate" },
] as const;
type Step = (typeof STEPS)[number]["key"];

// What this device remembers (a game tried, the tools opened, a homework sent, the list hidden), as one string so the
// screen redraws when any of it changes.
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
};
function snapshot(): string {
  try {
    return ["game", "tools", "homework", "hidden"]
      .map((k) => (window.localStorage.getItem(START_KEY + k) ? k : ""))
      .join(",");
  } catch {
    return "hidden";
  }
}

/**
 * "Start here" on a new teacher's dashboard: five first steps that tick themselves as they are done (students added
 * and pages read come from the dashboard's own figures; the rest from this device). It stands folded on one line with how many are done, and unfolds when pressed (open from
 * the start for a teacher with no student yet). The teacher hides it when they like; it comes back with the tours (settings).
 */
export function StartHere({ students, read }: { students: boolean; read: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(!students);
  const kept = useSyncExternalStore(subscribe, snapshot, () => "hidden").split(",");
  if (kept.includes("hidden")) return null;
  const done: Record<Step, boolean> = {
    student: students,
    read,
    game: kept.includes("game"),
    tools: kept.includes("tools"),
    homework: kept.includes("homework"),
  };
  const n = STEPS.filter((s) => done[s.key]).length;
  const hide = () => {
    try {
      window.localStorage.setItem(`${START_KEY}hidden`, "1");
    } catch {
      /* not kept: it shows again next time */
    }
    for (const l of listeners) l();
  };
  const next = STEPS.find((s) => !done[s.key])?.key;
  return (
    <section
      className="nb-start nb-anim-rise nb-adult nb-no-print"
      data-open={open ? "" : undefined}
      aria-labelledby="nb-start-title"
    >
      <h2 className="nb-m0">
        <button
          type="button"
          className="nb-start-head"
          aria-expanded={open}
          aria-controls="nb-start-body"
          onClick={() => setOpen(!open)}
        >
          <span className="nb-start-flag" aria-hidden="true">
            <Icon name="flag" size={24} />
          </span>
          <span className="nb-start-words">
            <b id="nb-start-title">
              {t("start.title")} · {t("start.count", { n: t.num(n), total: t.num(STEPS.length) })}
            </b>
            <small>{t("start.intro")}</small>
          </span>
          <span className="nb-start-chev" aria-hidden="true" />
        </button>
      </h2>
      <div id="nb-start-body" className="nb-stack" hidden={!open}>
        <span className="nb-start-bar" aria-hidden="true">
          <i style={{ inlineSize: `${(n / STEPS.length) * 100}%` }} />
        </span>
        <ol className="nb-start-list">
          {STEPS.map((s, i) => (
            <li key={s.key} className={done[s.key] ? "done" : undefined}>
              <span className="nb-start-n" aria-hidden="true">
                {done[s.key] ? <Icon name="check" size={20} tone="lime" /> : t.num(i + 1)}
              </span>
              <span className="nb-start-icon" aria-hidden="true">
                <Icon name={s.icon} size={24} />
              </span>
              <span className="nb-start-words">
                <b>{t(`start.${s.key}`)}</b>
                <span className="nb-sr-only">
                  {t("a11y.sep")}
                  {t(done[s.key] ? "start.isDone" : "start.isLeft")}
                </span>
                {!done[s.key] && <small>{t(`start.${s.key}Hint`)}</small>}
              </span>
              {done[s.key] ? (
                <span className="nb-start-done" aria-hidden="true">
                  {t("start.isDone")}
                </span>
              ) : (
                s.href && (
                  <Link
                    href={t.href(s.href)}
                    className={`nb-btn ${s.key === next ? "nb-btn-yellow" : "nb-btn-soft"} nb-w-auto`}
                    aria-label={t("start.goTo", { step: t(`start.${s.key}`) })}
                  >
                    {t("start.go")}
                  </Link>
                )
              )}
            </li>
          ))}
        </ol>
        {n === STEPS.length && <p className="nb-start-all">{t("start.allDone")}</p>}
        <button type="button" className="nb-btn nb-btn-quiet nb-w-auto nb-self-start" onClick={hide}>
          {t("start.hide")}
        </button>
      </div>
    </section>
  );
}
