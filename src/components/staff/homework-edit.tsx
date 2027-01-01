"use client";

import { useState } from "react";

import { useApp, useT } from "@/components/app/app-data";
import { Select } from "@/components/book/controls";
import { Dialog } from "@/components/book/dialog";
import { Button } from "@/components/book/ui";
import {
  HOMEWORK_GAMES,
  type HomeworkGame,
  type HomeworkRow,
} from "@/modules/homework/shared";

const url = (h: HomeworkRow) => `/api/v1/homework/${h.token}`;

/** Changes a homework already sent: whose it is, its last day and, until it is done, what is played. */
export function HomeworkEdit({
  row,
  onClose,
  onSaved,
}: {
  row: HomeworkRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useT();
  const { catalog } = useApp();
  const [name, setName] = useState(row.studentName);
  const [due, setDue] = useState(row.dueOn);
  const [game, setGame] = useState<HomeworkGame>(row.game);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const picksGame = row.audioMode === "none" && !row.doneAt;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("homework.needName"));
    if (!due) return setError(t("homework.needDay"));
    setBusy(true);
    setError("");
    const r = await fetch(url(row), {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        studentName: name.trim(),
        dueOn: due,
        ...(picksGame ? { game } : {}),
      }),
    }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return setError(t("classes.failed"));
    onClose();
    onSaved();
  };
  return (
    <Dialog
      title={t("homework.editTitle", { page: t.num(row.bookPage) })}
      icon="pen"
      onClose={onClose}
    >
      <form className="nb-stack" onSubmit={(e) => void save(e)} noValidate>
        <label className="nb-field">
          <span className="nb-label">{t("homework.studentName")}</span>
          <input
            className="nb-input"
            value={name}
            maxLength={80}
            autoComplete="off"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="nb-field">
          <span className="nb-label">{t("homework.dueOn")}</span>
          <input
            className="nb-input"
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
        {picksGame && (
          <Select
            label={t("homework.game")}
            value={game}
            onChange={(v) => setGame(v as HomeworkGame)}
            options={HOMEWORK_GAMES.map((g) => ({
              value: g,
              label:
                g === "challenge"
                  ? t("homework.gameChallenge")
                  : (catalog.games.find((x) => x.key === g)?.name ?? g),
            }))}
          />
        )}
        <p className="nb-muted nb-small nb-m0">{t("homework.sameLink")}</p>
        {error && (
          <p className="nb-error nb-m0" role="alert">
            {error}
          </p>
        )}
        <div className="nb-dialog-actions">
          <Button kind="primary" type="submit" disabled={busy}>
            {t("admin.save")}
          </Button>
          <Button kind="quiet" onClick={onClose}>
            {t("teacher.cancel")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Asks once before a homework goes, with its recordings and its link. */
export function HomeworkDelete({
  row,
  onClose,
  onDeleted,
}: {
  row: HomeworkRow;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const t = useT();
  const [state, setState] = useState<"ask" | "busy" | "failed">("ask");
  const about = { name: row.studentName, page: t.num(row.bookPage) };
  const go = async () => {
    setState("busy");
    const r = await fetch(url(row), { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return setState("failed");
    onClose();
    onDeleted();
  };
  return (
    <Dialog
      title={t("homework.delete")}
      icon="trash"
      onClose={onClose}
      actions={
        <>
          <Button kind="quiet" onClick={onClose}>
            {t("teacher.cancel")}
          </Button>
          <Button
            kind="danger"
            disabled={state === "busy"}
            onClick={() => void go()}
          >
            {t("homework.delete")}
          </Button>
        </>
      }
    >
      <p className="nb-m0">
        {t(
          row.audioMode === "none"
            ? "homework.confirmDelete"
            : "homework.confirmDeleteAudio",
          about,
        )}
      </p>
      {state === "failed" && (
        <p className="nb-error nb-m0" role="alert">
          {t("classes.failed")}
        </p>
      )}
    </Dialog>
  );
}
