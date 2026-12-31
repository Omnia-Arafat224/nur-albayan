"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useT } from "@/components/app/app-data";
import Link from "@/components/app/link";
import { Shower } from "@/components/book/effect";
import { Clay } from "@/components/book/clay";
import { SearchField } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { Icon } from "@/components/book/icon";
import { Button } from "@/components/book/ui";
import { ScrollBox } from "@/components/book/parts";
import type { ClassCard } from "@/modules/classroom/cards";
import { CLASS_PICTURES, type ClassPicture } from "@/modules/classroom/pictures";
import { matchesSearch } from "@/modules/i18n/search";

import { ClassCode } from "./class-code";

/** The colour behind each class picture. */
const TINT: Record<ClassPicture, string> = {
  camel: "peach",
  fish: "sky",
  butterfly: "pink",
  dove: "lavender",
  sheep: "mint",
};

/**
 * A teacher's classes as cards: each with its picture, its code, what it needs today and the way into it. A new one
 * is made in a window that ends on the code to give the students; renaming, changing the picture and archiving (its
 * students and progress stay) are in the card's own window.
 */
export function TeacherClasses({ classes }: { classes: ClassCard[] }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [making, setMaking] = useState(false);
  const [editing, setEditing] = useState<ClassCard | null>(null);
  const shown = classes.filter((c) => matchesSearch(`${c.name} ${c.joinCode}`, query));

  return (
    <div className="nb-stack-lg">
      <div className="nb-my-head">
        <div className="nb-grow">
          <h1 className="nb-h1 nb-m0">{t("classes.mine")}</h1>
          <p className="nb-sub nb-m0">{t("classes.intro")}</p>
        </div>
        {classes.length > 1 && (
          <div className="nb-my-search">
            <SearchField
              label={t("classes.search")}
              clearLabel={t("classes.clearSearch")}
              value={query}
              onChange={setQuery}
            />
          </div>
        )}
        <Button kind="primary" onClick={() => setMaking(true)}>
          {t("classes.newPlus")}
        </Button>
      </div>
      {!classes.length ? (
        <p className="nb-note">{t("teacher.noClass")}</p>
      ) : shown.length ? (
        <ScrollBox label={t("staff.classes")}>
          <ul className="nb-plain nb-classes">
            {shown.map((c) => (
              <li key={c.id} className="nb-class nb-anim-rise">
                <div className={`nb-class-top nb-class-${TINT[c.picture]}`}>
                  <Clay name={c.picture} width={74} />
                  <div>
                    <h2 className="nb-h2 nb-m0">{c.name}</h2>
                    <span>{t("teacher.nStudents", { n: t.num(c.students) })}</span>
                  </div>
                  <button
                    type="button"
                    className="nb-class-edit nb-tr-press"
                    aria-label={t("classes.editFor", { name: c.name })}
                    title={t("classes.edit")}
                    onClick={() => setEditing(c)}
                  >
                    <Icon name="settings" size={22} />
                  </button>
                </div>
                <div className="nb-class-body">
                  <ClassCode code={c.joinCode} boxes />
                  <dl className="nb-class-stats">
                    <div>
                      <dt>{t("classes.readToday")}</dt>
                      <dd>{t.num(c.readToday)}</dd>
                    </div>
                    <div>
                      <dt>{t("classes.hardWords")}</dt>
                      <dd>{t.num(c.hardWords)}</dd>
                    </div>
                    <div data-waiting={c.toHear > 0 || undefined}>
                      <dt>{t("classes.toHear")}</dt>
                      <dd>{t.num(c.toHear)}</dd>
                    </div>
                  </dl>
                  <div className="nb-class-go">
                    <Link href={`${t.href("/teacher")}?class=${c.id}`} className="nb-btn nb-btn-primary">
                      {t("classes.open")}
                      <span className="nb-sr-only">{c.name}</span>
                    </Link>
                    <Link
                      href={`${t.href("/teacher/login-cards")}?class=${c.id}`}
                      className="nb-btn nb-btn-soft nb-w-auto"
                      aria-label={`${t("logins.title")}: ${c.name}`}
                    >
                      <Icon name="print" size={20} /> {t("classes.cards")}
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </ScrollBox>
      ) : (
        <p className="nb-muted nb-m0" role="status">
          {t("classes.noMatch", { query: query.trim() })}
        </p>
      )}
      {making && <NewClass onClose={() => setMaking(false)} />}
      {editing && <EditClass room={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

/** The picture a class wears, picked from the clay animals. */
function PicturePicker({ value, onChange }: { value: ClassPicture; onChange: (p: ClassPicture) => void }) {
  const t = useT();
  return (
    <fieldset className="nb-class-pics">
      <legend className="nb-label">{t("classes.picture")}</legend>
      {CLASS_PICTURES.map((p) => (
        <label key={p} title={t(`classes.picture.${p}`)}>
          <input
            type="radio"
            name="class-picture"
            className="nb-sr-only"
            aria-label={t(`classes.picture.${p}`)}
            checked={p === value}
            onChange={() => onChange(p)}
          />
          <Clay name={p} width={46} />
        </label>
      ))}
    </fieldset>
  );
}

function NewClass({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState("");
  const [picture, setPicture] = useState<ClassPicture>("dove");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<{ id: string; joinCode: string } | null>(null);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("classes.needName"));
    setBusy(true);
    setError(null);
    const r = await fetch("/api/v1/classrooms", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, picture }),
    }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return setError(t("classes.failed"));
    setMade((await r.json()) as { id: string; joinCode: string });
    router.refresh();
  };
  if (made)
    return (
      <Dialog title={t("classes.ready")} onClose={onClose}>
        <Shower />
        <Clay name={picture} width={110} className="nb-self-center" />
        <p className="nb-m0">{t("classes.readyCode")}</p>
        <ClassCode code={made.joinCode} boxes />
        <div className="nb-dialog-actions">
          <Button kind="yellow" onClick={() => router.push(`${t.href("/teacher")}?class=${made.id}`)}>
            {t("classes.addNow")}
          </Button>
          <Button kind="quiet" onClick={onClose}>
            {t("classes.later")}
          </Button>
        </div>
      </Dialog>
    );
  return (
    <Dialog title={t("classes.new")} onClose={onClose}>
      <form className="nb-stack nb-class-form" onSubmit={create} noValidate>
        <Clay name="house" width={64} className="nb-self-center" />
        <label className="nb-field">
          <span className="nb-label">{t("classes.name")}</span>
          <input
            className="nb-input"
            value={name}
            maxLength={60}
            autoFocus
            aria-invalid={error === t("classes.needName") || undefined}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <PicturePicker value={picture} onChange={setPicture} />
        <p className="nb-muted nb-small nb-m0">{t("classes.codeAfter")}</p>
        {error && (
          <p className="nb-error nb-m0" role="alert">
            {error}
          </p>
        )}
        <div className="nb-dialog-actions">
          <Button kind="primary" type="submit" disabled={busy}>
            {t("classes.create")}
          </Button>
          <Button kind="quiet" onClick={onClose}>
            {t("teacher.cancel")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** A class's name, picture and archiving (asked once more first). */
function EditClass({ room, onClose }: { room: ClassCard; onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState(room.name);
  const [picture, setPicture] = useState(room.picture);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const patch = async (data: { name?: string; picture?: ClassPicture; archived?: boolean }) => {
    setError(null);
    const r = await fetch(`/api/v1/classrooms/${room.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => null);
    if (!r?.ok) return setError(t("classes.failed"));
    onClose();
    router.refresh();
  };
  return (
    <Dialog title={t("classes.edit")} onClose={onClose}>
      <form
        className="nb-stack nb-class-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return setError(t("classes.needName"));
          void patch({ name: name.trim(), picture });
        }}
      >
        <label className="nb-field">
          <span className="nb-label">{t("classes.name")}</span>
          <input className="nb-input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <PicturePicker value={picture} onChange={setPicture} />
        {error && (
          <p className="nb-error nb-m0" role="alert">
            {error}
          </p>
        )}
        {asking ? (
          <div className="nb-stack-sm" role="group" aria-labelledby="nb-archive-ask">
            <p className="nb-m0" id="nb-archive-ask">
              {t("classes.confirmArchive", { name: room.name })}
            </p>
            <div className="nb-dialog-actions">
              <button
                type="button"
                className="nb-btn nb-btn-again"
                autoFocus
                aria-describedby="nb-archive-ask"
                onClick={() => void patch({ archived: true })}
              >
                {t("classes.archive")}
              </button>
              <Button kind="quiet" onClick={() => setAsking(false)}>
                {t("teacher.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="nb-dialog-actions">
            <Button kind="primary" type="submit">
              {t("admin.save")}
            </Button>
            <button type="button" className="nb-btn nb-btn-quiet nb-btn-risk" onClick={() => setAsking(true)}>
              {t("classes.archive")}
            </button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
