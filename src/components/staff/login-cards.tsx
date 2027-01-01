"use client";

import { useState } from "react";

import { useT } from "@/components/app/app-data";
import { Avatar } from "@/components/app/header";
import Link from "@/components/app/link";
import { Switch } from "@/components/book/controls";
import { Icon } from "@/components/book/icon";
import { PageHead, PrintSheet } from "@/components/book/parts";
import { Button } from "@/components/book/ui";
import type { Login } from "@/modules/classroom/logins";

import { ClassPicker } from "./class-picker";

type Room = { id: string; name: string; joinCode: string; own?: boolean };
type Student = {
  id: string;
  name: string;
  username: string | null;
  avatar: { kind: string; value: string };
  colorTokenKey: string;
};

/** How many cards one A4 sheet holds: two across, five down. */
const PER_SHEET = 10;

/**
 * Printing the students' login cards: who to print (one is fine), whether to give them new PINs, and the sheet as it
 * will come out of the printer. A kept PIN cannot be read, so a card has a new PIN or an empty line for it.
 */
export function LoginCards({
  classes,
  current,
  students,
  pick,
}: {
  classes: { id: string; name: string; students: number; own?: boolean }[];
  /** The student whose card was asked for, picked already. */
  pick?: string;
  current: Room | null;
  students: Student[];
}) {
  const t = useT();
  const [picked, setPicked] = useState<string[]>(students.filter((s) => s.id === pick).map((s) => s.id));
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  // The cards as the server gave them, printed as soon as they are on the page.
  const [ready, setReady] = useState<Login[] | null>(null);

  if (!current)
    return (
      <PageHead title={t("logins.title")} intro={t("teacher.noClass")}>
        <Link href={t.href("/teacher/classes")} className="nb-btn nb-btn-primary nb-w-auto nb-self-start">
          {t("classes.manage")}
        </Link>
      </PageHead>
    );

  const print = async (ids: string[]) => {
    setBusy(true);
    setError(false);
    const r = await fetch(`/api/v1/classrooms/${current.id}/logins`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ students: ids, fresh }),
    }).catch(() => null);
    const cards = r?.ok ? ((await r.json().catch(() => null)) as Login[] | null) : null;
    setBusy(false);
    if (!cards) return setError(true);
    setReady(cards);
  };
  const every = picked.length === students.length;
  const chosen = students.filter((s) => picked.includes(s.id));
  const preview = chosen.slice(0, PER_SHEET).map((s) => ({ ...s, pin: null }));
  const sheets = Math.ceil(chosen.length / PER_SHEET);

  return (
    <div className="nb-stack-lg">
      <div className="nb-my-head">
        <div className="nb-grow">
          <h1 className="nb-h1 nb-m0">{t("logins.title")}</h1>
          <p className="nb-sub nb-m0">{t("logins.intro")}</p>
        </div>
        <ClassPicker classes={classes} current={current.id} />
        <Button kind="primary" icon="print" disabled={!chosen.length || busy} onClick={() => void print(picked)}>
          {chosen.length ? t("logins.print", { n: t.num(chosen.length) }) : t("logins.printNone")}
        </Button>
      </div>
      {error && (
        <p className="nb-error nb-m0" role="alert">
          {t("report.failed")}
        </p>
      )}
      {students.length === 0 ? (
        <p className="nb-note">{t("teacher.noStudents")}</p>
      ) : (
        <div className="nb-logins">
          <section className="nb-card nb-stack" aria-labelledby="nb-logins-who">
            <div className="nb-spread nb-center-y">
              <h2 className="nb-h2 nb-m0" id="nb-logins-who">
                {t("staff.students")}
              </h2>
              <span className="nb-muted nb-small" role="status">
                {t("logins.count", { n: t.num(chosen.length), total: t.num(students.length) })}
              </span>
            </div>
            <Button onClick={() => setPicked(every ? [] : students.map((s) => s.id))}>
              {t(every ? "logins.none" : "logins.all")}
            </Button>
            <ul className="nb-plain nb-logins-list">
              {students.map((s) => (
                <li key={s.id} data-on={picked.includes(s.id) ? "" : undefined}>
                  <label className="nb-check">
                    <input
                      type="checkbox"
                      checked={picked.includes(s.id)}
                      onChange={(e) =>
                        setPicked((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))
                      }
                    />
                    <Avatar profile={s} />
                    <span>{s.name}</span>
                  </label>
                  <button
                    type="button"
                    className="nb-logins-one nb-tr-press"
                    disabled={busy}
                    aria-label={t("logins.printOne", { name: s.name })}
                    title={t("logins.printOne", { name: s.name })}
                    onClick={() => void print([s.id])}
                  >
                    <Icon name="print" size={22} />
                  </button>
                </li>
              ))}
            </ul>
            <Switch
              label={t("logins.fresh")}
              hint={t(fresh ? "logins.freshOn" : "logins.freshOff")}
              checked={fresh}
              onChange={setFresh}
            />
          </section>
          <section className="nb-logins-desk" aria-label={t("logins.preview")}>
            <p className="nb-spread nb-m0">
              <b>{t("logins.preview")}</b>
              {sheets > 0 && <span>{t("logins.sheets", { n: t.num(sheets) })}</span>}
            </p>
            <div className="nb-logins-paper" data-empty={preview.length ? undefined : ""}>
              {preview.length ? (
                <Cards room={current} cards={preview} fresh={fresh} />
              ) : (
                <p className="nb-logins-empty">{t("logins.pickFirst")}</p>
              )}
            </div>
          </section>
        </div>
      )}
      {ready && (
        <PrintSheet onDone={() => setReady(null)}>
          <Cards room={current} cards={ready} />
        </PrintSheet>
      )}
    </div>
  );
}

/** The cards themselves, on the preview and on paper alike. */
function Cards({
  room,
  cards,
  fresh = false,
}: {
  room: Room;
  cards: { id: string; name: string; username: string | null; pin: string | null }[];
  /** The preview of cards whose new PINs are made on printing. */
  fresh?: boolean;
}) {
  const t = useT();
  return (
    <ul className="nb-plain nb-logins-cards">
      {cards.map((c) => (
        <li key={c.id}>
          <p className="nb-m0">
            <b className="nb-logins-brand">{t("brand.name")}</b> {!room.own && <bdi>{room.name}</bdi>}
          </p>
          <strong>{c.name}</strong>
          <dl>
            <dt>{t(room.own ? "logins.code" : "classes.code")}</dt>
            <dd dir="ltr">{room.joinCode}</dd>
            <dt>{t("logins.username")}</dt>
            <dd dir="ltr">{c.username ?? t("logins.onPrint")}</dd>
            <dt>{t("logins.pin")}</dt>
            <dd dir="ltr">{c.pin ?? (fresh ? t("logins.onPrint") : <i className="nb-logins-line" />)}</dd>
          </dl>
        </li>
      ))}
    </ul>
  );
}
